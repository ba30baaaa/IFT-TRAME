"use server";

import { and, eq, notExists, sql } from "drizzle-orm";
import { db } from "@/db";
import { events, eventReports } from "@/db/schema";
import { assertCommunityAccess, requireRole } from "@/lib/auth-server";
import { eventSchema } from "@/lib/validations/events";
import { identifier } from "@/lib/validations/shared";
import { auditedMutationSql } from "@/server/audit";
import { BusinessError, result } from "@/server/result";
import { venueConflicts } from "@/server/venue-conflicts";
import { revalidateDashboard } from "@/server/revalidate-dashboard";
import { assertEventUploads } from "@/server/storage/event-upload-access";

// Les deux actions traversent la même interface ; le verrou couvre vérification + écriture.
async function writeEvent(input: unknown, inputId?: string) {
  const { user: actor } = await requireRole(["admin_institut", "responsable_communaute"]);
  const data = eventSchema.parse(input);
  assertCommunityAccess(actor, data.communityId);
  await assertEventUploads(actor, [data.coverImageUrl, data.flyerUrl], inputId);
  if (data.coverImageUrl && !/\.(jpg|png|webp)$/.test(data.coverImageUrl)) throw new BusinessError("VALIDATION", "Une image est requise pour la couverture.");
  const id = inputId ? identifier.parse(inputId) : crypto.randomUUID();
  const permitted = actor.role === "admin_institut" ? undefined : eq(events.communityId, actor.communityId ?? "");
  if (inputId && data.status !== "termine") {
    const [current] = await db.select({ status: events.status }).from(events).where(eq(events.id, id));
    if (current?.status === "termine") {
      const [validated] = await db.select({ id: eventReports.id }).from(eventReports)
        .where(and(eq(eventReports.eventId, id), eq(eventReports.isValidatedByIft, true))).limit(1);
      if (validated) throw new BusinessError("VALIDATION", "Cet événement est doté d’un bilan validé par l’IFT : il ne peut pas être reclassé tant que ce bilan est validé.");
    }
  }
  const validatedGuard = inputId && data.status !== "termine"
    ? notExists(sql`SELECT 1 FROM events e JOIN event_reports r ON r.event_id = e.id WHERE e.id = ${id} AND e.status = 'termine' AND r.is_validated_by_ift = true`)
    : sql`true`;
  const available = and(data.status === "annule" ? sql`true` : notExists(venueConflicts({ ...data, excludeEventId: inputId ? id : undefined })), validatedGuard);
  const mutation = inputId
    ? db.update(events).set(data).where(and(eq(events.id, id), permitted, available)).returning({ id: events.id }).getSQL()
    : sql`INSERT INTO events (id, title, slug, description, community_id, organizer_id, event_type,
        venue, start_date, end_date, status, is_public, expected_participants, supports_urls,
        location, cover_image_url, flyer_url, collaborative_notes, notion_page_url)
      SELECT ${id}, ${data.title}, ${data.slug}, ${data.description}, ${data.communityId}, ${actor.id},
        ${data.eventType}::event_type, ${data.venue}, ${data.startDate.toISOString()}::timestamptz,
        ${data.endDate.toISOString()}::timestamptz, ${data.status}::event_status, ${data.isPublic},
        ${data.expectedParticipants}, ${JSON.stringify(data.supportsUrls)}::jsonb,
        ${data.location ?? null}, ${data.coverImageUrl ?? null}, ${data.flyerUrl ?? null},
        ${data.collaborativeNotes ?? null}, ${data.notionPageUrl ?? null}
      WHERE ${available} RETURNING id`;
  const [, response] = await db.batch([
    // Verrou transactionnel DB, partagé entre toutes les instances ; aucun verrou JS local.
    db.execute(sql`LOCK TABLE events IN SHARE ROW EXCLUSIVE MODE`),
    db.execute<{ id: string }>(auditedMutationSql(actor, {
      action: inputId ? "modification" : "creation", entityType: "event",
    }, mutation)),
  ]);
  const changed = response.rows[0];
  if (!changed) throw new BusinessError("CONFLICT_OR_FORBIDDEN", "Créneau déjà occupé, événement introuvable ou accès interdit. Aucune modification effectuée.");
  revalidateDashboard();
  return changed;
}

export async function createEvent(input: unknown) { return result(() => writeEvent(input)); }
export async function updateEvent(id: string, input: unknown) { return result(() => writeEvent(input, identifier.parse(id))); }

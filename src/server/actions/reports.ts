"use server";

import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { eventReports, events } from "@/db/schema";
import { assertAdminInstitut, assertCommunityAccess, requireRole } from "@/lib/auth-server";
import { eventReportSchema } from "@/lib/validations/reports";
import { identifier } from "@/lib/validations/shared";
import { writeReportWithRag } from "@/server/report-rag";
import { BusinessError, requireFound, result } from "@/server/result";
import { assertUploadBinding } from "@/server/storage/upload-access";

export async function submitEventReport(input: unknown) {
  return result(async () => {
    const { user: actor } = await requireRole(["admin_institut", "responsable_communaute"]);
    const data = eventReportSchema.parse(input);
    const [event] = await db.select({ communityId: events.communityId, status: events.status })
      .from(events).where(eq(events.id, data.eventId)).limit(1);
    const current = requireFound(event);
    assertCommunityAccess(actor, current.communityId);
    if (current.status !== "termine") throw new BusinessError("EVENT_NOT_FINISHED", "Le bilan nécessite un événement terminé.");
    const [existing] = await db.select({ id: eventReports.id }).from(eventReports).where(eq(eventReports.eventId, data.eventId)).limit(1);
    if (data.coverImageKey) await assertUploadBinding(actor, data.coverImageKey, { entityType: "report", entityId: existing?.id, usage: "cover" });
    if (data.documentKey) await assertUploadBinding(actor, data.documentKey, { entityType: "report", entityId: existing?.id, usage: "document" });
    const mutation = db.insert(eventReports).values({
      ...data, id: crypto.randomUUID(), communityId: current.communityId,
      isValidatedByIft: false, validatedById: null, validatedAt: null,
    }).onConflictDoUpdate({
      target: eventReports.eventId,
      set: { ...data, communityId: current.communityId, isValidatedByIft: false, validatedById: null, validatedAt: null },
      // Nouvelle soumission = nouvelle validation nécessaire, jamais de validation héritée.
      setWhere: eq(eventReports.communityId, current.communityId),
    }).returning();
    return writeReportWithRag(actor, "soumission_bilan", mutation);
  });
}

export async function validateEventReport(inputId: string) {
  return result(async () => {
    const { user: actor } = await assertAdminInstitut();
    const id = identifier.parse(inputId);
    const mutation = db.update(eventReports).set({
      isValidatedByIft: true, validatedById: actor.id, validatedAt: new Date(),
    }).where(and(eq(eventReports.id, id), sql`EXISTS (
      SELECT 1 FROM events WHERE events.id = ${eventReports.eventId} AND events.status = 'termine'
    )`)).returning();
    return writeReportWithRag(actor, "validation_bilan", mutation);
  });
}

import "server-only";
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { communities, eventReports } from "@/db/schema";
import { requireRole } from "@/lib/auth-server";
import { venueConflictSchema } from "@/lib/validations/events";
import { getAllEvents, detectVenueConflict } from "@/server/queries/events";
import { getAllConventions } from "@/server/queries/conventions";
import { getGlobalImpactKpis } from "@/server/queries/reports";
import { BusinessError, type Result } from "@/server/result";
import { venueConflicts, type VenuePeriod } from "@/server/venue-conflicts";

export function unwrap<T>(value: Result<T>): T {
  if (!value.ok) throw new BusinessError(value.error.code, value.error.message);
  return value.data;
}

export async function upcomingEvents(confirmedOnly = false) {
  const rows = unwrap(await getAllEvents({ upcoming: true, confirmedOnly }));
  const now = Date.now();
  return rows.filter((event) => event.startDate.getTime() >= now &&
    (confirmedOnly ? event.status === "confirme" : ["planifie", "confirme"].includes(event.status)))
    .map(({ id, title, description, venue, startDate, endDate, status }) =>
      ({ id, title, description, venue, startDate, endDate, status }));
}

export async function occupiedVenueSlots(period: VenuePeriod) {
  await requireRole(["admin_institut", "responsable_communaute"]);
  return venueConflicts(venueConflictSchema.parse(period)).orderBy(sql`1`).limit(100);
}

export async function checkVenueConflict(period: VenuePeriod) {
  return unwrap(await detectVenueConflict(period));
}

export async function communityActivity() {
  const { user: actor } = await requireRole(["admin_institut", "responsable_communaute"]);
  // « Récent » = 90 jours glissants ; pas de coordonnées privées dans les preuves.
  return db.select({ id: communities.id, title: communities.name, status: communities.partnershipStatus,
    recentEventCount: sql<number>`(SELECT count(*)::integer FROM events e
      WHERE e.community_id = ${communities.id} AND e.status <> 'annule'
      AND e.start_date >= now() - interval '90 days' AND e.start_date < now())`,
    plannedEventCount: sql<number>`(SELECT count(*)::integer FROM events e
      WHERE e.community_id = ${communities.id} AND e.status IN ('planifie', 'confirme') AND e.start_date >= now())`,
  }).from(communities).where(actor.role === "admin_institut" ? undefined : eq(communities.id, actor.communityId ?? ""))
    .orderBy(communities.id).limit(100);
}

export async function conventionDeadlines() {
  return unwrap(await getAllConventions(true))
    .map(({ id, title, partnerName, endDate, daysRemaining, renewalAlertDays, iftCommitments, partnerCommitments }) =>
      ({ id, title, partnerName, endDate, daysRemaining, renewalAlertDays, iftCommitments, partnerCommitments,
        needsRenewal: daysRemaining <= renewalAlertDays }));
}

export async function validatedYouthImpact() {
  const { user: actor } = await requireRole(["admin_institut", "responsable_communaute"]);
  const [kpis, reports] = await Promise.all([
    getGlobalImpactKpis(),
    db.select({ id: eventReports.id, title: sql<string>`'Bilan jeunesse validé'`,
      eventId: eventReports.eventId, totalParticipants: eventReports.totalParticipants,
      mainThemes: eventReports.mainThemes, keyOutcomes: eventReports.keyOutcomes,
      difficultiesFaced: eventReports.difficultiesFaced, recommendations: eventReports.recommendations,
      validatedAt: eventReports.validatedAt,
    }).from(eventReports).where(and(eq(eventReports.isValidatedByIft, true),
      actor.role === "admin_institut" ? undefined : eq(eventReports.communityId, actor.communityId ?? "")))
      .orderBy(desc(eventReports.validatedAt)).limit(10),
  ]);
  return { kpis: unwrap(kpis), reports };
}

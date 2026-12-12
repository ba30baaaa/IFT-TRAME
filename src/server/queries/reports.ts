import "server-only";
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { eventReports } from "@/db/schema";
import { requireRole } from "@/lib/auth-server";
import { result } from "@/server/result";

export async function getEventReports() {
  return result(async () => {
    const { user: actor } = await requireRole(["admin_institut", "responsable_communaute"]);
    return db.select().from(eventReports)
      .where(actor.role === "admin_institut" ? undefined : eq(eventReports.communityId, actor.communityId ?? ""))
      .orderBy(desc(eventReports.createdAt)).limit(100);
  });
}

export async function getGlobalImpactKpis() {
  return result(async () => {
    const { user: actor } = await requireRole(["admin_institut", "responsable_communaute"]);
    // Totaux de participations, pas de personnes uniques ; bilans validés uniquement.
    const [kpis] = await db.select({
      reportsCount: sql<number>`count(*)::integer`,
      totalParticipants: sql<number>`coalesce(sum(${eventReports.totalParticipants}), 0)::double precision`,
      womenCount: sql<number>`coalesce(sum(${eventReports.womenCount}), 0)::double precision`,
      menCount: sql<number>`coalesce(sum(${eventReports.menCount}), 0)::double precision`,
      ageUnder18Count: sql<number>`coalesce(sum(${eventReports.ageUnder18Count}), 0)::double precision`,
      age18To25Count: sql<number>`coalesce(sum(${eventReports.age18To25Count}), 0)::double precision`,
      age26To35Count: sql<number>`coalesce(sum(${eventReports.age26To35Count}), 0)::double precision`,
      ageOver35Count: sql<number>`coalesce(sum(${eventReports.ageOver35Count}), 0)::double precision`,
    }).from(eventReports).where(and(eq(eventReports.isValidatedByIft, true),
      actor.role === "admin_institut" ? undefined : eq(eventReports.communityId, actor.communityId ?? "")));
    return kpis;
  });
}

import "server-only";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, communities, eventReports, events, ragDocuments, user } from "@/db/schema";
import { assertAdminInstitut, requireRole } from "@/lib/auth-server";
import { getAllConventions } from "./conventions";
import { getGlobalImpactKpis } from "./reports";
import { unwrap } from "@/server/ai/facts";
import { logAuditEvent } from "@/server/audit";
import { calendarMonths } from "@/lib/dashboard-insights";

export async function getDashboardData() {
  const { user: actor } = await requireRole(["admin_institut", "responsable_communaute"]);
  const admin = actor.role === "admin_institut";
  const scope = actor.communityId ?? "";
  const [eventRows, communityRows, reports, kpis, monthly, people] = await Promise.all([
    db.select().from(events).where(admin ? undefined : eq(events.communityId, scope)).orderBy(desc(events.startDate)),
    db.select().from(communities).where(admin ? undefined : eq(communities.id, scope)).orderBy(asc(communities.name)),
    db.select().from(eventReports).where(admin ? undefined : eq(eventReports.communityId, scope)).orderBy(desc(eventReports.createdAt)),
    getGlobalImpactKpis(),
    db.select({ month: sql<string>`to_char(${events.startDate} AT TIME ZONE 'Africa/Lome', 'YYYY-MM')`,
      total: sql<number>`sum(${eventReports.totalParticipants})::double precision`,
    }).from(eventReports).innerJoin(events, eq(events.id, eventReports.eventId))
      .where(and(eq(eventReports.isValidatedByIft, true), admin ? undefined : eq(eventReports.communityId, scope)))
      .groupBy(sql`to_char(${events.startDate} AT TIME ZONE 'Africa/Lome', 'YYYY-MM')`).orderBy(sql`1`),
    db.select({ id: user.id, name: user.name, role: user.role, communityId: user.communityId }).from(user)
      .where(admin ? undefined : eq(user.communityId, scope)).orderBy(asc(user.id)),
  ]);
  // Aucune requête sur conventions, RAG, utilisateurs ou audit avant le contrôle admin.
  const restricted = admin ? await getAdminDashboardData() : null;
  return { actor: { id: actor.id, name: actor.name, email: actor.email, role: actor.role, communityId: actor.communityId },
    events: eventRows, communities: communityRows, reports, kpis: unwrap(kpis), monthly: calendarMonths(monthly, new Date()), people, restricted };
}

async function getAdminDashboardData() {
  const { user: actor } = await assertAdminInstitut();
  await logAuditEvent(actor, { action: "consultation", entityType: "dashboard_admin" });
  const [conventions, documents, users, audit] = await Promise.all([
    getAllConventions(),
    db.select({ id: ragDocuments.id, sourceType: ragDocuments.sourceType, sourceId: ragDocuments.sourceId,
      title: ragDocuments.title, content: ragDocuments.content, isValidated: ragDocuments.isValidated, documentKey: ragDocuments.documentKey,
    }).from(ragDocuments).orderBy(desc(ragDocuments.createdAt)),
    db.select({ id: user.id, name: user.name, email: user.email, role: user.role, communityId: user.communityId, jobTitle: user.jobTitle, bio: user.bio })
      .from(user).orderBy(asc(user.name)),
    db.select({ id: auditLogs.id, actorId: auditLogs.actorId, actorRole: auditLogs.actorRole,
      action: auditLogs.action, entityType: auditLogs.entityType, entityId: auditLogs.entityId, createdAt: auditLogs.createdAt,
    }).from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(300),
  ]);
  return { conventions: unwrap(conventions), documents, users, audit };
}

export type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;

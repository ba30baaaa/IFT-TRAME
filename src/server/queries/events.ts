import "server-only";
import { and, asc, eq, gte, ne } from "drizzle-orm";
import { db } from "@/db";
import { communities, events } from "@/db/schema";
import { requireRole } from "@/lib/auth-server";
import { venueConflictSchema } from "@/lib/validations/events";
import { result } from "@/server/result";
import { venueConflicts } from "@/server/venue-conflicts";

export async function getPublicUpcomingEvents(options: { confirmedOnly?: boolean } = {}) {
  return result(() => {
    const query = db.select({
    id: events.id, title: events.title, slug: events.slug, description: events.description,
    eventType: events.eventType, venue: events.venue, startDate: events.startDate, endDate: events.endDate,
    status: events.status, communityName: communities.name, communitySlug: communities.slug,
  }).from(events).innerJoin(communities, eq(events.communityId, communities.id))
    .where(and(eq(events.isPublic, true), eq(communities.isPublic, true), eq(communities.partnershipStatus, "active"),
      options.confirmedOnly ? eq(events.status, "confirme") : ne(events.status, "annule"),
      gte(options.confirmedOnly ? events.startDate : events.endDate, new Date())))
    .orderBy(asc(events.startDate));
    // La vitrine compte toute la programmation confirmée, sans plafond artificiel.
    return options.confirmedOnly ? query : query.limit(100);
  });
}

export async function getAllEvents(options: { upcoming?: boolean; confirmedOnly?: boolean } = {}) {
  return result(async () => {
    const { user: actor } = await requireRole(["admin_institut", "responsable_communaute"]);
    return db.select().from(events).where(and(
      actor.role === "admin_institut" ? undefined : eq(events.communityId, actor.communityId ?? ""),
      options.upcoming ? gte(events.startDate, new Date()) : undefined,
      options.upcoming ? ne(events.status, "annule") : undefined,
      options.upcoming ? ne(events.status, "termine") : undefined,
      options.confirmedOnly ? eq(events.status, "confirme") : undefined,
    ))
      .orderBy(asc(events.startDate)).limit(100);
  });
}

export async function detectVenueConflict(input: unknown) {
  return result(async () => {
    await requireRole(["admin_institut", "responsable_communaute"]);
    const data = venueConflictSchema.parse(input);
    // Ne révèle aucun titre, organisateur, communauté ni document d'un événement privé.
    const [conflict] = await venueConflicts(data).limit(1);
    return { hasConflict: !!conflict, occupiedPeriod: conflict ?? null };
  });
}

import "server-only";
import { and, eq, gt, lt, ne } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { events } from "@/db/schema";

const booked = alias(events, "booked_events");
export type VenuePeriod = { venue: string; startDate: Date; endDate: Date; excludeEventId?: string };

export function venueConflicts(period: VenuePeriod) {
  return db.select({ startDate: booked.startDate, endDate: booked.endDate }).from(booked)
    .where(and(eq(booked.venue, period.venue), ne(booked.status, "annule"),
      lt(booked.startDate, period.endDate), gt(booked.endDate, period.startDate),
      period.excludeEventId ? ne(booked.id, period.excludeEventId) : undefined));
}

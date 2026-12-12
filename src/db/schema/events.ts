import { sql } from "drizzle-orm";
import { boolean, check, index, integer, jsonb, pgEnum, pgTable, text, unique } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { communities } from "./communities";
import { id, instant, timestamps } from "./shared";

export const eventTypeEnum = pgEnum("event_type", [
  "atelier", "meetup", "formation", "conference", "hackathon",
]);
export const eventStatusEnum = pgEnum("event_status", ["planifie", "confirme", "termine", "annule"]);

export const events = pgTable("events", {
  id: id(),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull(),
  communityId: text("community_id").notNull().references(() => communities.id, { onDelete: "restrict" }),
  organizerId: text("organizer_id").notNull().references(() => user.id, { onDelete: "restrict" }),
  eventType: eventTypeEnum("event_type").notNull(),
  venue: text("venue").notNull(),
  location: text("location"),
  coverImageUrl: text("cover_image_url"),
  flyerUrl: text("flyer_url"),
  collaborativeNotes: text("collaborative_notes"),
  notionPageUrl: text("notion_page_url"),
  startDate: instant("start_date").notNull(),
  endDate: instant("end_date").notNull(),
  status: eventStatusEnum("status").notNull().default("planifie"),
  isPublic: boolean("is_public").notNull().default(false),
  expectedParticipants: integer("expected_participants").notNull().default(0),
  supportsUrls: jsonb("supports_urls").$type<string[]>().notNull().default([]),
  ...timestamps(),
}, (t) => [
  index("idx_events_title_trgm").using("gin", t.title.op("gin_trgm_ops")),
  index("events_venue_dates_idx").on(t.venue, t.startDate, t.endDate),
  index("events_community_idx").on(t.communityId),
  index("events_organizer_idx").on(t.organizerId),
  index("events_public_status_date_idx").on(t.isPublic, t.status, t.startDate),
  unique("events_id_community_unique").on(t.id, t.communityId),
  check("events_date_order", sql`${t.endDate} > ${t.startDate}`),
  check("events_participants_nonnegative", sql`${t.expectedParticipants} >= 0`),
  check("events_supports_array", sql`jsonb_typeof(${t.supportsUrls}) = 'array' AND NOT jsonb_path_exists(${t.supportsUrls}, '$[*] ? (@.type() != "string")')`),
]);

export type Event = typeof events.$inferSelect;
export type NewEvent = typeof events.$inferInsert;

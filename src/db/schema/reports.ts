import { sql } from "drizzle-orm";
import { boolean, check, foreignKey, index, integer, jsonb, pgTable, text } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { communities } from "./communities";
import { events } from "./events";
import { id, instant, timestamps } from "./shared";

export const eventReports = pgTable("event_reports", {
  id: id(),
  eventId: text("event_id").notNull().unique().references(() => events.id, { onDelete: "restrict" }),
  communityId: text("community_id").notNull().references(() => communities.id, { onDelete: "restrict" }),
  totalParticipants: integer("total_participants").notNull(),
  womenCount: integer("women_count").notNull().default(0),
  menCount: integer("men_count").notNull().default(0),
  ageUnder18Count: integer("age_under_18_count").notNull().default(0),
  age18To25Count: integer("age_18_to_25_count").notNull().default(0),
  age26To35Count: integer("age_26_to_35_count").notNull().default(0),
  ageOver35Count: integer("age_over_35_count").notNull().default(0),
  mainThemes: jsonb("main_themes").$type<string[]>().notNull().default([]),
  keyOutcomes: text("key_outcomes").notNull(),
  difficultiesFaced: text("difficulties_faced").notNull(),
  recommendations: text("recommendations").notNull(),
  coverImageKey: text("cover_image_key"),
  documentKey: text("document_key"),
  isValidatedByIft: boolean("is_validated_by_ift").notNull().default(false),
  validatedById: text("validated_by_id").references(() => user.id, { onDelete: "restrict" }),
  validatedAt: instant("validated_at"),
  ...timestamps(),
}, (t) => [
  foreignKey({
    name: "reports_event_community_fk",
    columns: [t.eventId, t.communityId],
    foreignColumns: [events.id, events.communityId],
  }).onDelete("restrict"),
  index("reports_community_created_idx").on(t.communityId, t.createdAt),
  index("reports_validator_idx").on(t.validatedById),
  index("reports_validation_idx").on(t.isValidatedByIft),
  check("reports_nonnegative", sql`${t.totalParticipants} >= 0 AND ${t.womenCount} >= 0 AND ${t.menCount} >= 0 AND ${t.ageUnder18Count} >= 0 AND ${t.age18To25Count} >= 0 AND ${t.age26To35Count} >= 0 AND ${t.ageOver35Count} >= 0`),
  // Totaux partiels autorisés : ne pas forcer une déclaration individuelle de genre/âge.
  check("reports_gender_total", sql`${t.womenCount}::bigint + ${t.menCount} <= ${t.totalParticipants}`),
  check("reports_age_total", sql`${t.ageUnder18Count}::bigint + ${t.age18To25Count} + ${t.age26To35Count} + ${t.ageOver35Count} <= ${t.totalParticipants}`),
  check("reports_validation_consistency", sql`(${t.isValidatedByIft} AND ${t.validatedById} IS NOT NULL AND ${t.validatedAt} IS NOT NULL) OR (NOT ${t.isValidatedByIft} AND ${t.validatedById} IS NULL AND ${t.validatedAt} IS NULL)`),
  check("reports_themes_array", sql`jsonb_typeof(${t.mainThemes}) = 'array' AND NOT jsonb_path_exists(${t.mainThemes}, '$[*] ? (@.type() != "string")')`),
]);

export type EventReport = typeof eventReports.$inferSelect;
export type NewEventReport = typeof eventReports.$inferInsert;

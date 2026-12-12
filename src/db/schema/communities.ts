import { sql } from "drizzle-orm";
import { boolean, check, index, integer, pgEnum, pgTable, text } from "drizzle-orm/pg-core";
import { id, timestamps } from "./shared";

export const partnershipStatusEnum = pgEnum("partnership_status", [
  "active", "en_cours", "suspendue", "archivee",
]);

export const communities = pgTable("communities", {
  id: id(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull(),
  logoKey: text("logo_key"),
  coverImageKey: text("cover_image_key"),
  domain: text("domain").notNull(),
  referentName: text("referent_name").notNull(),
  referentEmail: text("referent_email").notNull(),
  referentPhone: text("referent_phone"),
  publicContactEmail: text("public_contact_email"),
  websiteUrl: text("website_url"),
  partnershipStatus: partnershipStatusEnum("partnership_status").notNull().default("en_cours"),
  membersCountEstimate: integer("members_count_estimate").notNull().default(0),
  isPublic: boolean("is_public").notNull().default(false),
  ...timestamps(),
}, (t) => [
  index("communities_public_status_idx").on(t.isPublic, t.partnershipStatus),
  index("communities_domain_idx").on(t.domain),
  check("communities_members_nonnegative", sql`${t.membersCountEstimate} >= 0`),
]);

export type Community = typeof communities.$inferSelect;
export type NewCommunity = typeof communities.$inferInsert;

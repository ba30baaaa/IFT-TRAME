import { sql } from "drizzle-orm";
import { check, index, integer, pgEnum, pgTable, text } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { communities } from "./communities";
import { id, instant, timestamps } from "./shared";

export const conventionTypeEnum = pgEnum("convention_type", [
  "convention_annuelle", "accord_partenariat", "grand_rendez_vous", "protocole",
]);
export const conventionStatusEnum = pgEnum("convention_status", [
  "brouillon", "active", "a_renouveler", "expiree",
]);

// Réservé aux contrôles serveur admin_institut ; un enum ne constitue pas une autorisation.
export const conventions = pgTable("conventions", {
  id: id(),
  title: text("title").notNull(),
  referenceCode: text("reference_code").notNull().unique(),
  communityId: text("community_id").references(() => communities.id, { onDelete: "restrict" }),
  partnerName: text("partner_name").notNull(),
  type: conventionTypeEnum("type").notNull(),
  status: conventionStatusEnum("status").notNull().default("brouillon"),
  signedDate: instant("signed_date"),
  startDate: instant("start_date").notNull(),
  endDate: instant("end_date").notNull(),
  iftCommitments: text("ift_commitments").notNull(),
  partnerCommitments: text("partner_commitments").notNull(),
  materialOrFinancialScope: text("material_or_financial_scope").notNull(),
  documentUrl: text("document_url"),
  description: text("description"),
  documentKey: text("document_key"),
  renewalAlertDays: integer("renewal_alert_days").notNull().default(30),
  createdById: text("created_by_id").notNull().references(() => user.id, { onDelete: "restrict" }),
  ...timestamps(),
}, (t) => [
  index("conventions_community_idx").on(t.communityId),
  index("conventions_creator_idx").on(t.createdById),
  index("conventions_status_end_idx").on(t.status, t.endDate),
  check("conventions_date_order", sql`${t.endDate} > ${t.startDate}`),
  check("conventions_signed_order", sql`${t.signedDate} IS NULL OR ${t.signedDate} <= ${t.endDate}`),
  check("conventions_alert_nonnegative", sql`${t.renewalAlertDays} >= 0`),
]);

export type Convention = typeof conventions.$inferSelect;
export type NewConvention = typeof conventions.$inferInsert;

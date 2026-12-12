import { sql } from "drizzle-orm";
import { boolean, check, index, pgEnum, pgTable, text, uniqueIndex } from "drizzle-orm/pg-core";
import { communities } from "./communities";
import { id, instant, timestamps } from "./shared";

export const roleEnum = pgEnum("user_role", [
  "admin_institut", "responsable_communaute", "visiteur_public",
]);

// Noms de propriétés attendus par l'adaptateur Drizzle de Better Auth.
export const user = pgTable("user", {
  id: id(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  jobTitle: text("job_title"),
  bio: text("bio"),
  role: roleEnum("role").notNull().default("visiteur_public"),
  communityId: text("community_id").references(() => communities.id, { onDelete: "restrict" }),
  consentGiven: boolean("consent_given").notNull().default(false),
  consentDate: instant("consent_date"),
  ...timestamps(),
}, (t) => [
  uniqueIndex("user_email_normalized_idx").on(sql`lower(${t.email})`),
  index("user_community_idx").on(t.communityId),
  index("user_role_idx").on(t.role),
  check("user_responsable_community", sql`${t.role} <> 'responsable_communaute' OR ${t.communityId} IS NOT NULL`),
  check("user_consent_consistency", sql`(${t.consentGiven} AND ${t.consentDate} IS NOT NULL) OR (NOT ${t.consentGiven} AND ${t.consentDate} IS NULL)`),
]);

export const session = pgTable("session", {
  id: id(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  expiresAt: instant("expires_at").notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  ...timestamps(),
}, (t) => [
  index("session_user_idx").on(t.userId),
  index("session_expiry_idx").on(t.expiresAt),
]);

export const account = pgTable("account", {
  id: id(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: instant("access_token_expires_at"),
  refreshTokenExpiresAt: instant("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  ...timestamps(),
}, (t) => [
  index("account_user_idx").on(t.userId),
  uniqueIndex("account_provider_identity_idx").on(t.providerId, t.accountId),
]);

export const verification = pgTable("verification", {
  id: id(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: instant("expires_at").notNull(),
  ...timestamps(),
}, (t) => [
  index("verification_identifier_idx").on(t.identifier),
  index("verification_expiry_idx").on(t.expiresAt),
]);

export type User = typeof user.$inferSelect;
export type NewUser = typeof user.$inferInsert;
export type Session = typeof session.$inferSelect;
export type NewSession = typeof session.$inferInsert;
export type Account = typeof account.$inferSelect;
export type NewAccount = typeof account.$inferInsert;
export type Verification = typeof verification.$inferSelect;
export type NewVerification = typeof verification.$inferInsert;

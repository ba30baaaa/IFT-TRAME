import { sql } from "drizzle-orm";
import { boolean, check, index, jsonb, pgEnum, pgTable, text, uniqueIndex, vector } from "drizzle-orm/pg-core";
import { roleEnum, user } from "./auth";
import { id, instant } from "./shared";

export const sourceTypeEnum = pgEnum("rag_source_type", [
  "bilan_evenement", "convention", "fiche_communaute", "note_cadrage",
]);

export const ragDocuments = pgTable("rag_documents", {
  id: id(),
  sourceType: sourceTypeEnum("source_type").notNull(),
  // Référence polymorphe : existence, accès et suppression à gérer côté serveur.
  sourceId: text("source_id").notNull(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  documentKey: text("document_key"),
  metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
  // Extension vector à activer avant les tables ; NULL tant que l'indexation IA n'a pas eu lieu.
  embedding: vector("embedding", { dimensions: 768 }),
  isValidated: boolean("is_validated").notNull().default(false),
  createdAt: instant("created_at").notNull().defaultNow(),
}, (t) => [
  index("idx_rag_documents_fts_fr").using("gin", sql`to_tsvector('french', coalesce(${t.title}, '') || ' ' || coalesce(${t.content}, ''))`),
  index("idx_rag_documents_title_trgm").using("gin", t.title.op("gin_trgm_ops")),
  uniqueIndex("rag_source_unique_idx").on(t.sourceType, t.sourceId),
  index("rag_validated_source_idx").on(t.isValidated, t.sourceType),
  check("rag_metadata_object", sql`jsonb_typeof(${t.metadata}) = 'object'`),
]);

export const auditLogs = pgTable("audit_logs", {
  id: id(),
  actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
  actorRole: roleEnum("actor_role"),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id"),
  details: jsonb("details").$type<Record<string, unknown>>().notNull().default({}),
  ipHash: text("ip_hash"),
  createdAt: instant("created_at").notNull().defaultNow(),
}, (t) => [
  index("audit_actor_created_idx").on(t.actorId, t.createdAt),
  index("audit_entity_created_idx").on(t.entityType, t.entityId, t.createdAt),
  index("audit_created_idx").on(t.createdAt),
  index("audit_action_idx").on(t.action),
  check("audit_details_object", sql`jsonb_typeof(${t.details}) = 'object'`),
]);

export type RagDocument = typeof ragDocuments.$inferSelect;
export type NewRagDocument = typeof ragDocuments.$inferInsert;
export type AuditLog = typeof auditLogs.$inferSelect;
export type NewAuditLog = typeof auditLogs.$inferInsert;

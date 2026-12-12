"use server";

import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { communities, conventions, eventReports, events, ragDocuments, user } from "@/db/schema";
import { assertAdminInstitut, requireRole } from "@/lib/auth-server";
import { deletionSchema, ragDocumentSchema, userAccessSchema, userProfileSchema } from "@/lib/validations/dashboard";
import { assertUploadBinding } from "@/server/storage/upload-access";
import { identifier } from "@/lib/validations/shared";
import { auditedMutation } from "@/server/audit";
import { BusinessError, requireFound, result } from "@/server/result";
import { revalidateDashboard } from "@/server/revalidate-dashboard";

export async function deleteDashboardEntity(input: unknown) {
  return result(async () => {
    const { user: actor } = await requireRole(["admin_institut", "responsable_communaute"]);
    const { entity, id } = deletionSchema.parse(input);
    if (entity === "community" || entity === "convention") await assertAdminInstitut();
    const scope = actor.communityId ?? "";
    const admin = actor.role === "admin_institut";
    const mutation = entity === "event"
      ? db.delete(events).where(and(eq(events.id, id), admin ? undefined : eq(events.communityId, scope))).returning({ id: events.id })
      : entity === "community" ? db.delete(communities).where(eq(communities.id, id)).returning({ id: communities.id })
      : entity === "convention" ? db.delete(conventions).where(eq(conventions.id, id)).returning({ id: conventions.id })
      : db.delete(eventReports).where(and(eq(eventReports.id, id), admin ? undefined : eq(eventReports.communityId, scope))).returning({ id: eventReports.id });
    // Les FK restrictives préservent les événements avec bilan et les communautés liées.
    // Le RAG lié devient inutilisable dans la même instruction que la suppression auditée.
    const response = await db.execute<{ id: string }>(sql`WITH removed AS (
      ${mutation.getSQL()}
    ), logged AS (
      INSERT INTO audit_logs (id, actor_id, actor_role, action, entity_type, entity_id, details)
      SELECT ${crypto.randomUUID()}, ${actor.id}, ${actor.role}::user_role, 'suppression', ${entity}, id, '{}'::jsonb
      FROM removed RETURNING id
    ), purged AS (
      DELETE FROM rag_documents WHERE source_id IN (SELECT id FROM removed)
      AND source_type = ${entity === "event" ? "note_cadrage" : entity === "community" ? "fiche_communaute" : entity === "convention" ? "convention" : "bilan_evenement"}::rag_source_type
      RETURNING id
    ) SELECT id FROM removed`);
    const changed = requireFound(response.rows[0]);
    revalidateDashboard();
    return changed;
  });
}

export async function updateUserAccess(input: unknown) {
  return result(async () => {
    const { user: actor } = await assertAdminInstitut();
    const data = userAccessSchema.parse(input);
    // Empêche l'auto-révocation et la perte du dernier accès d'administration.
    if (actor.id === data.id) throw new BusinessError("FORBIDDEN", "Votre propre rôle ne peut pas être modifié ici.");
    if (data.communityId) requireFound((await db.select({ id: communities.id }).from(communities)
      .where(eq(communities.id, data.communityId)).limit(1))[0]);
    const communityId = data.role === "responsable_communaute" ? data.communityId : null;
    const mutation = db.update(user).set({ role: data.role, communityId }).where(eq(user.id, data.id)).returning({ id: user.id });
    const response = await db.execute<{ id: string }>(sql`WITH changed_access AS (
      ${mutation.getSQL()}
    ), logged AS (
      INSERT INTO audit_logs (id, actor_id, actor_role, action, entity_type, entity_id, details)
      SELECT ${crypto.randomUUID()}, ${actor.id}, ${actor.role}::user_role, 'modification_droits', 'user', id, '{}'::jsonb
      FROM changed_access RETURNING id
    ), revoked AS (DELETE FROM session WHERE user_id IN (SELECT id FROM changed_access) RETURNING id)
    SELECT id FROM changed_access`);
    const changed = requireFound(response.rows[0]);
    revalidateDashboard();
    return changed;
  });
}

async function assertSource(sourceType: string, sourceId: string) {
  const table = sourceType === "convention" ? conventions : sourceType === "fiche_communaute" ? communities
    : sourceType === "bilan_evenement" ? eventReports : events;
  requireFound((await db.select({ id: table.id }).from(table).where(eq(table.id, sourceId)).limit(1))[0]);
  if (sourceType === "bilan_evenement") {
    requireFound((await db.select({ id: eventReports.id }).from(eventReports)
      .where(and(eq(eventReports.id, sourceId), eq(eventReports.isValidatedByIft, true))).limit(1))[0]);
  }
}

export async function addRagDocument(input: unknown) {
  return result(async () => {
    const { user: actor } = await assertAdminInstitut();
    const data = ragDocumentSchema.parse(input);
    await assertSource(data.sourceType, data.sourceId);
    if (data.documentKey) await assertUploadBinding(actor, data.documentKey, { entityType: "rag_document", usage: "document" });
    return auditedMutation(actor, { action: "ajout_document", entityType: "rag_document" },
      db.insert(ragDocuments).values({ ...data, isValidated: false, embedding: null,
        metadata: data.sourceType === "note_cadrage" ? { eventId: data.sourceId } : {} }).returning({ id: ragDocuments.id }));
  });
}

export async function updateUserProfile(input: unknown) {
  return result(async () => {
    const { user: actor } = await assertAdminInstitut();
    const { id, ...data } = userProfileSchema.parse(input);
    return auditedMutation(actor, { action: "modification_profil", entityType: "user" },
      db.update(user).set(data).where(eq(user.id, id)).returning({ id: user.id }));
  });
}

export async function updateRagDocument(inputId: string, input: unknown) {
  return result(async () => {
    const { user: actor } = await assertAdminInstitut();
    const id = identifier.parse(inputId);
    const data = ragDocumentSchema.parse(input);
    const row = requireFound((await db.select().from(ragDocuments).where(eq(ragDocuments.id, id)).limit(1))[0]);
    if (row.sourceType !== data.sourceType || row.sourceId !== data.sourceId) throw new BusinessError("FORBIDDEN", "La source d’un document existant ne peut pas être remplacée.");
    await assertSource(row.sourceType, row.sourceId);
    if (data.documentKey) await assertUploadBinding(actor, data.documentKey, { entityType: "rag_document", entityId: id, usage: "document" });
    return auditedMutation(actor, { action: "modification_document", entityType: "rag_document" },
      db.update(ragDocuments).set({ ...data, isValidated: false, embedding: null }).where(eq(ragDocuments.id, id)).returning({ id: ragDocuments.id }));
  });
}

export async function validateRagDocument(inputId: string) {
  return result(async () => {
    const { user: actor } = await assertAdminInstitut();
    const id = identifier.parse(inputId);
    const document = requireFound((await db.select({ sourceId: ragDocuments.sourceId, sourceType: ragDocuments.sourceType })
      .from(ragDocuments).where(eq(ragDocuments.id, id)).limit(1))[0]);
    await assertSource(document.sourceType, document.sourceId);
    return auditedMutation(actor, { action: "validation_document", entityType: "rag_document" },
      db.update(ragDocuments).set({ isValidated: true }).where(eq(ragDocuments.id, id)).returning({ id: ragDocuments.id }));
  });
}

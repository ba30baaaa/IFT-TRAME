import "server-only";
import { db } from "@/db";
import { auditLogs } from "@/db/schema";
import type { Role } from "@/lib/validations/shared";
import { sql, type SQLWrapper } from "drizzle-orm";
import { requireFound } from "./result";
import { revalidateDashboard } from "./revalidate-dashboard";

export type Actor = { id: string; role: Role; communityId?: string | null };
type AuditEvent = { action: string; entityType: string; entityId?: string; details?: Record<string, unknown> };

// Construit également une écriture intégrable au même batch que la mutation métier.
export function auditInsert(actor: Actor, event: AuditEvent) {
  return db.insert(auditLogs).values({
    actorId: actor.id, actorRole: actor.role, ...event,
  });
}
export async function logAuditEvent(actor: Actor, event: AuditEvent) {
  await auditInsert(actor, event);
}

// Le CTE lie l'audit à la mutation : ni écriture sans audit, ni faux succès si zéro ligne.
// La mutation doit retourner exclusivement sa clé sous le nom SQL « id ».
export function auditedMutationSql(actor: Actor, event: AuditEvent, mutation: SQLWrapper) {
  return sql`WITH changed AS (${mutation.getSQL()}), logged AS (
    INSERT INTO audit_logs (id, actor_id, actor_role, action, entity_type, entity_id, details)
    SELECT ${crypto.randomUUID()}, ${actor.id}, ${actor.role}::user_role,
      ${event.action}, ${event.entityType}, changed.id, ${JSON.stringify(event.details ?? {})}::jsonb
    FROM changed RETURNING entity_id
  ), invalidated AS (
    UPDATE rag_documents SET is_validated = false, embedding = NULL
    WHERE (${event.entityType} = 'convention' AND source_type = 'convention'
        AND source_id IN (SELECT id FROM changed))
      OR (${event.entityType} = 'community' AND source_type = 'fiche_communaute'
        AND source_id IN (SELECT id FROM changed))
      OR (${event.entityType} = 'event' AND source_type = 'note_cadrage'
        AND metadata->>'eventId' IN (SELECT id FROM changed))
    RETURNING id
  ) SELECT id FROM changed`;
}

export async function auditedMutation(actor: Actor, event: AuditEvent, mutation: SQLWrapper) {
  const response = await db.execute<{ id: string }>(auditedMutationSql(actor, event, mutation));
  const changed = requireFound(response.rows[0]);
  revalidateDashboard();
  return changed;
}

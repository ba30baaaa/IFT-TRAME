import "server-only";
import { sql, type SQLWrapper } from "drizzle-orm";
import { db } from "@/db";
import type { Actor } from "./audit";
import { requireFound } from "./result";
import { revalidateDashboard } from "./revalidate-dashboard";

// Bilan, document RAG et audit dans une seule instruction, y compris en cas de re-soumission.
// La mutation retourne toutes les colonnes SQL de event_reports.
export async function writeReportWithRag(actor: Actor, action: string, mutation: SQLWrapper) {
  const response = await db.execute<{ id: string }>(sql`WITH changed AS (${mutation.getSQL()}), synced AS (
    INSERT INTO rag_documents (id, source_type, source_id, title, content, metadata, is_validated, embedding)
    SELECT 'rag-report-' || id, 'bilan_evenement', id, 'Bilan jeunesse agrégé',
      jsonb_build_object(
        'totalParticipants', total_participants, 'womenCount', women_count, 'menCount', men_count,
        'ageUnder18Count', age_under_18_count, 'age18To25Count', age_18_to_25_count,
        'age26To35Count', age_26_to_35_count, 'ageOver35Count', age_over_35_count,
        'mainThemes', main_themes, 'keyOutcomes', key_outcomes,
        'difficultiesFaced', difficulties_faced, 'recommendations', recommendations
      )::text,
      jsonb_build_object('eventId', event_id, 'communityId', community_id), is_validated_by_ift, NULL
    FROM changed
    ON CONFLICT (source_type, source_id) DO UPDATE SET title = EXCLUDED.title,
      content = EXCLUDED.content, metadata = EXCLUDED.metadata,
      is_validated = EXCLUDED.is_validated, embedding = NULL
    RETURNING source_id
  ) INSERT INTO audit_logs (id, actor_id, actor_role, action, entity_type, entity_id, details)
    SELECT ${crypto.randomUUID()}, ${actor.id}, ${actor.role}::user_role,
      ${action}, 'event_report', source_id, '{}'::jsonb FROM synced RETURNING entity_id AS id`);
  const changed = requireFound(response.rows[0]);
  revalidateDashboard();
  return changed;
}

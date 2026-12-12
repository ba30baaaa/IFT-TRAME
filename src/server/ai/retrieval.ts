import "server-only";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { assertAdminInstitut } from "@/lib/auth-server";
import type { Citation } from "@/lib/validations/ai";

export type RetrievedDocument = Citation & { snippet: string; score: number };
export interface DocumentRetriever {
  search(query: string, options?: { includeRestrictedConventions?: boolean; limit?: number }): Promise<RetrievedDocument[]>;
}

const searchSchema = z.strictObject({
  query: z.string().trim().min(1).max(12000),
  includeRestrictedConventions: z.boolean().default(false), limit: z.number().int().min(1).max(20).default(8),
});

export async function searchKnowledgeBase(query: string, options: { includeRestrictedConventions?: boolean; limit?: number } = {}): Promise<RetrievedDocument[]> {
  const input = searchSchema.parse({ query, ...options });
  const { user: actor } = await assertAdminInstitut();
  if (input.includeRestrictedConventions) await assertAdminInstitut();
  const words = input.query.match(/[\p{L}\p{N}]+/gu)?.slice(0, 24) ?? [];
  if (!words.length) return [];
  const loose = words.join(" OR ");
  const wordArray = sql`ARRAY[${sql.join(words.map((word) => sql`${word}`), sql`, `)}]::text[]`;
  // Les paramètres sont liés ; les mots seuls forment la requête OR, sans opérateur injecté.
  const response = await db.execute<RetrievedDocument>(sql`
    WITH q AS (SELECT websearch_to_tsquery('french', ${input.query}) AS strict,
      websearch_to_tsquery('french', ${loose}) AS loose)
    SELECT d.id, d.title, d.source_type AS "sourceType", d.source_id AS "sourceId",
      left(ts_headline('french', d.content, q.loose,
        'StartSel=[, StopSel=], MaxWords=100, MinWords=25, MaxFragments=2'), 1800) AS snippet,
      (ts_rank_cd(to_tsvector('french', coalesce(d.title, '') || ' ' || coalesce(d.content, '')), q.strict) * 2
        + ts_rank_cd(to_tsvector('french', coalesce(d.title, '') || ' ' || coalesce(d.content, '')), q.loose)
        + word_similarity(${input.query}, d.title))::double precision AS score,
      CASE d.source_type WHEN 'convention' THEN '/dashboard?section=conventions'
        WHEN 'fiche_communaute' THEN '/dashboard?section=communities'
        WHEN 'bilan_evenement' THEN '/dashboard?section=reports' ELSE '/dashboard?section=events' END
        || '?id=' || replace(replace(replace(d.source_id, '%', '%25'), '&', '%26'), '#', '%23') AS "referenceUrl"
    FROM rag_documents d CROSS JOIN q
    WHERE d.is_validated = true
      AND (${input.includeRestrictedConventions} OR d.source_type <> 'convention')
      AND (
        (d.source_type = 'convention' AND ${input.includeRestrictedConventions}
          AND EXISTS (SELECT 1 FROM conventions c WHERE c.id = d.source_id))
        OR (d.source_type = 'bilan_evenement' AND EXISTS (SELECT 1 FROM event_reports r
          WHERE r.id = d.source_id AND r.is_validated_by_ift = true
          AND (${actor.role === "admin_institut"} OR r.community_id = ${actor.communityId ?? ""})))
        OR (d.source_type = 'fiche_communaute' AND EXISTS (SELECT 1 FROM communities c
          WHERE c.id = d.source_id AND (${actor.role === "admin_institut"} OR c.id = ${actor.communityId ?? ""})))
        OR (d.source_type = 'note_cadrage' AND EXISTS (SELECT 1 FROM events e
          WHERE e.id = d.metadata->>'eventId' AND (${actor.role === "admin_institut"} OR e.community_id = ${actor.communityId ?? ""})))
      )
      AND (to_tsvector('french', coalesce(d.title, '') || ' ' || coalesce(d.content, '')) @@ q.strict
        OR to_tsvector('french', coalesce(d.title, '') || ' ' || coalesce(d.content, '')) @@ q.loose
        OR ${input.query} <% d.title
        OR EXISTS (SELECT 1 FROM unnest(${wordArray}) AS w(word)
          WHERE d.title ILIKE '%' || w.word || '%' OR word_similarity(w.word, d.title) >= 0.35))
    ORDER BY score DESC, d.id LIMIT ${input.limit}`);
  return response.rows.map((row) => ({ ...row, score: Number(row.score),
    referenceUrl: `${row.sourceType === "convention" ? "/dashboard?section=conventions" : row.sourceType === "fiche_communaute" ? "/dashboard?section=communities" : row.sourceType === "bilan_evenement" ? "/dashboard?section=reports" : "/dashboard?section=events"}&id=${encodeURIComponent(row.sourceId ?? "")}` }));
}

export const postgresDocumentRetriever: DocumentRetriever = { search: searchKnowledgeBase };
export { upcomingEvents, occupiedVenueSlots, communityActivity, conventionDeadlines, validatedYouthImpact } from "./facts";

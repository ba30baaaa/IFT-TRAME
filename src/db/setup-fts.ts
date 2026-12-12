import "dotenv/config";
import { sql } from "drizzle-orm";

async function setup() {
  const { db } = await import("./index");
  await db.execute(sql`CREATE EXTENSION IF NOT EXISTS pg_trgm`);
  await db.execute(sql`CREATE INDEX IF NOT EXISTS idx_rag_documents_fts_fr ON rag_documents
    USING GIN (to_tsvector('french', coalesce(title, '') || ' ' || coalesce(content, '')))`);
  await db.execute(sql`CREATE INDEX IF NOT EXISTS idx_rag_documents_title_trgm
    ON rag_documents USING GIN (title gin_trgm_ops)`);
  await db.execute(sql`CREATE INDEX IF NOT EXISTS idx_events_title_trgm
    ON events USING GIN (title gin_trgm_ops)`);
  console.info("Extension pg_trgm et trois index GIN disponibles.");
}

setup().catch(() => {
  console.error("Initialisation Full-Text impossible. Vérifier la connexion Neon, les tables et les droits.");
  process.exitCode = 1;
});

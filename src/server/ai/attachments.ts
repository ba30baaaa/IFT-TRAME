import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { communities, conventions, eventReports } from "@/db/schema";
import { assertAdminInstitut } from "@/lib/auth-server";
import type { z } from "zod";
import { aiRequestSchema } from "@/lib/validations/ai";
import { requireFound, BusinessError } from "@/server/result";
import { factCitation } from "./agents/types";

export async function resolveAttachments(items: z.infer<typeof aiRequestSchema>["attachments"]) {
  await assertAdminInstitut();
  return Promise.all(items.map(async (item) => {
    if (item.type === "convention") {
      const row = requireFound((await db.select({ id: conventions.id, title: conventions.title, partnerName: conventions.partnerName, status: conventions.status, iftCommitments: conventions.iftCommitments, partnerCommitments: conventions.partnerCommitments }).from(conventions).where(eq(conventions.id, item.id)).limit(1))[0]);
      return { record: row, source: factCitation(row.id, row.title, "convention", "/dashboard?section=conventions") };
    }
    if (item.type === "community") {
      const row = requireFound((await db.select({ id: communities.id, name: communities.name, description: communities.description, domain: communities.domain, partnershipStatus: communities.partnershipStatus }).from(communities).where(eq(communities.id, item.id)).limit(1))[0]);
      return { record: row, source: factCitation(row.id, row.name, "fiche_communaute", "/dashboard?section=communities") };
    }
    const row = requireFound((await db.select({ id: eventReports.id, eventId: eventReports.eventId, keyOutcomes: eventReports.keyOutcomes, mainThemes: eventReports.mainThemes, isValidatedByIft: eventReports.isValidatedByIft }).from(eventReports).where(eq(eventReports.id, item.id)).limit(1))[0]);
    if (!row.isValidatedByIft) throw new BusinessError("UNVALIDATED", "Seuls les comptes rendus validés peuvent être joints à l’agent.");
    return { record: row, source: factCitation(row.id, "Compte rendu validé", "bilan_evenement", "/dashboard?section=reports") };
  }));
}

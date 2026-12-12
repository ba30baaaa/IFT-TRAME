import "server-only";
import { assertAdminInstitut } from "@/lib/auth-server";
import { conventionDeadlines } from "../facts";
import { factCitation, type Agent } from "./types";

export const conventionsAgent: Agent = async (query, retriever) => {
  await assertAdminInstitut();
  const [conventions, documents] = await Promise.all([
    conventionDeadlines(), retriever.search(query, { includeRestrictedConventions: true }),
  ]);
  return {
    instructions: "Synthétise les engagements IFT et partenaires des conventions actives ou à renouveler. Mets en évidence needsRenewal, calculé par le serveur (daysRemaining <= renewalAlertDays), y compris les échéances déjà dépassées. Ne recalcule aucun délai.",
    facts: { conventions, documents },
    sources: [...conventions.map((row) => factCitation(row.id, row.title, "convention", "/dashboard?section=conventions")), ...documents],
    missingInfo: [],
  };
};

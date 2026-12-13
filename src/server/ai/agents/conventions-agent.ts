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
    instructions: "Assistant actif : Conventions. Périmètre : engagements IFT et partenaires, conventions actives ou à renouveler et échéances. Signale les renouvellements indiqués par needsRenewal, calculé par le serveur (daysRemaining <= renewalAlertDays), y compris les échéances dépassées. Ne recalcule aucun délai et n’affiche pas les noms des champs techniques.",
    facts: { conventions, documents },
    sources: [...conventions.map((row) => factCitation(row.id, row.title, "convention", "/dashboard?section=conventions")), ...documents],
    missingInfo: [],
  };
};

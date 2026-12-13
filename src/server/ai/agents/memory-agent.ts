import "server-only";
import { validatedYouthImpact } from "../facts";
import { factCitation, impactKpiCitation, type Agent } from "./types";

export const memoryAgent: Agent = async (query, retriever) => {
  const [impact, documents] = await Promise.all([validatedYouthImpact(), retriever.search(query)]);
  return {
    instructions: "Assistant actif : Mémoire & Impact. Périmètre : bilans jeunesse validés, participations, thèmes, résultats et enseignements. Cite les preuves uniquement dans citations. Distingue participations et personnes uniques en langage simple. Si les archives ne permettent pas de répondre, indique « À confirmer » et les lacunes ; n’extrapole pas les totaux.",
    facts: { impact, documents },
    sources: [impactKpiCitation, ...impact.reports.map((row) => factCitation(row.id, row.title, "bilan_evenement", "/dashboard?section=reports")), ...documents],
    missingInfo: documents.length ? [] : ["Aucune archive documentaire pertinente retrouvée pour cette question."],
  };
};

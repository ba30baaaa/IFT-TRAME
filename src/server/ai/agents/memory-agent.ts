import "server-only";
import { validatedYouthImpact } from "../facts";
import { factCitation, impactKpiCitation, type Agent } from "./types";

export const memoryAgent: Agent = async (query, retriever) => {
  const [impact, documents] = await Promise.all([validatedYouthImpact(), retriever.search(query)]);
  return {
    instructions: "Réponds sur les bilans jeunesse validés et activités IFT. Cite systématiquement les preuves fournies. Distingue participations et personnes uniques. Si les archives ne permettent pas de répondre, indique explicitement « À confirmer » et les lacunes ; n’extrapole pas les totaux.",
    facts: { impact, documents },
    sources: [impactKpiCitation, ...impact.reports.map((row) => factCitation(row.id, row.title, "bilan_evenement", "/dashboard?section=reports")), ...documents],
    missingInfo: documents.length ? [] : ["Aucune archive documentaire pertinente retrouvée pour cette question."],
  };
};

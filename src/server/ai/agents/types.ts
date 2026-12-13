import "server-only";
import type { AiResponse, Citation } from "@/lib/validations/ai";
import type { DocumentRetriever } from "../retrieval";

export type AgentEvidence = {
  instructions: string;
  facts: unknown;
  sources: Citation[];
  missingInfo: string[];
  finalize?: (response: AiResponse) => Promise<AiResponse>;
};
export type Agent = (query: string, retriever: DocumentRetriever) => Promise<AgentEvidence>;

export function factCitation(id: string, title: string, sourceType: string, path: string): Citation {
  return { id: `${sourceType}:${id}`, title, sourceType, sourceId: id, referenceUrl: `${path}?id=${encodeURIComponent(id)}` };
}

export const impactKpiCitation: Citation = {
  id: "sql:bilans-valides", title: "Participations des bilans validés",
  sourceType: "bilan_evenement", sourceId: null, referenceUrl: "/dashboard?section=reports",
};

export const archiveLimitations = [
  "Archives potentiellement incomplètes ; recherche documentaire limitée aux 8 meilleurs résultats et à des extraits de 1 800 caractères.",
  "Listes d’événements et de communautés limitées à 100 fiches ; derniers bilans limités à 10. Les totaux couvrent tous les bilans validés autorisés : une même personne peut être comptée à plusieurs activités.",
];

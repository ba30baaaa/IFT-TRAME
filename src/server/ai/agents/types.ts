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
  id: "sql:bilans-valides", title: "KPIs SQL des bilans validés autorisés",
  sourceType: "bilan_evenement", sourceId: null, referenceUrl: "/dashboard?section=reports",
};

export const archiveLimitations = [
  "Archives potentiellement incomplètes ; recherche documentaire limitée aux 8 meilleurs résultats et à des extraits de 1 800 caractères.",
  "Listes d’événements, communautés et conventions limitées à 100 fiches ; derniers bilans limités à 10. Les KPIs SQL couvrent tous les bilans validés autorisés, sans dédoublonnage des personnes.",
];

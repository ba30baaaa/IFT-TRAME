import "server-only";
import { communityActivity } from "../facts";
import { factCitation, type Agent } from "./types";

export const communityAgent: Agent = async (query, retriever) => {
  const [activity, documents] = await Promise.all([communityActivity(), retriever.search(query)]);
  const facts = activity.map((row) => ({ ...row, inactive: row.recentEventCount === 0 && row.plannedEventCount === 0 }));
  return {
    instructions: "Assistant actif : Communautés. Périmètre : activité des communautés et statut de partenariat, à distinguer. Récent signifie 90 jours glissants. Sans activité récente signifie recentEventCount égal à zéro ; inactive signifie aucun événement récent ni planifié. Explique ces distinctions sans afficher les noms des champs. Pour les communautés inactives, propose une relance institutionnelle courte, sans envoi ni mutation.",
    facts: { activity: facts, documents },
    sources: [...facts.map((row) => factCitation(row.id, row.title, "fiche_communaute", "/dashboard?section=communities")), ...documents],
    missingInfo: ["L’absence d’événement enregistré ne prouve pas l’absence d’activité hors plateforme."],
  };
};

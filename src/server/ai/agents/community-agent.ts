import "server-only";
import { communityActivity } from "../facts";
import { factCitation, type Agent } from "./types";

export const communityAgent: Agent = async (query, retriever) => {
  const [activity, documents] = await Promise.all([communityActivity(), retriever.search(query)]);
  const facts = activity.map((row) => ({ ...row, inactive: row.recentEventCount === 0 && row.plannedEventCount === 0 }));
  return {
    instructions: "Analyse les communautés actives/inactives et leur statut de partenariat distinctement. Récent signifie 90 jours glissants. Pour celles sans événement récent ni planifié, propose une relance institutionnelle, sans envoi ni mutation.",
    facts: { activity: facts, documents },
    sources: [...facts.map((row) => factCitation(row.id, row.title, "fiche_communaute", "/dashboard?section=communities")), ...documents],
    missingInfo: ["L’absence d’événement enregistré ne prouve pas l’absence d’activité hors plateforme."],
  };
};

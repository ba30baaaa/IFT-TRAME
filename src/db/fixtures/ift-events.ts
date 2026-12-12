import type { NewCommunity, NewEvent, NewRagDocument } from "../schema";
import { demoIds } from "./communities";

// Programmation fournie par l'IFT ; Africa/Lome = UTC en décembre 2026.
export const iftCommunity: NewCommunity = {
  id: "ift-programmation", name: "Institut Français du Togo", slug: "institut-francais-du-togo",
  description: "Programmation institutionnelle de l'Institut Français du Togo à Lomé.",
  domain: "Culture, jeunesse et numérique", referentName: "Administration IFT",
  referentEmail: "admin@ift-togo.org", partnershipStatus: "active", isPublic: true,
};

const programming = [
  {
    id: "ift-2026-alumni-cadets", slug: "ift-alumni-cadets-2026-12-18",
    title: "Rencontre d'Échanges et de Mentorat : « Alumni & Cadets »",
    eventType: "conference", venue: "Espace Partenarial Togo-France (IFT)",
    startDate: new Date("2026-12-18T15:00:00Z"), endDate: new Date("2026-12-18T17:00:00Z"),
    description: "Journée d'échanges entre diplômés de l'Université de Kara en activité et étudiants sous le thème « Bâtir son réseau et réussir son parcours après l'université » : panels de discussion, ateliers de mentorat, conseils d'orientation et networking.",
  },
  {
    id: "ift-2026-tech-meet-up", slug: "ift-tech-meet-up-ia-2026-12-19",
    title: "TECH MEET UP : Innover avec l'Intelligence Artificielle",
    eventType: "meetup", venue: "Médiathèque IFT",
    startDate: new Date("2026-12-19T15:00:00Z"), endDate: new Date("2026-12-19T18:00:00Z"),
    description: "Demi-journée d'immersion ouverte aux profils techniques, créatifs, étudiants et porteurs de projet : panorama des outils IA, IA et programmation (accélérer le développement, déboguer efficacement), IA et créativité, session d'échanges et networking local.",
  },
  {
    id: "ift-2026-projections-noel", slug: "ift-projections-jeunesse-noel-2026-12-16",
    title: "Projections Jeunesse : Contes et Courts-métrages de Noël",
    eventType: "atelier", venue: "Médiathèque IFT",
    startDate: new Date("2026-12-16T15:30:00Z"), endDate: new Date("2026-12-16T18:00:00Z"),
    description: "Séance de projection jeune public à la Médiathèque IFT autour de trois courts-métrages (Um Presente Especial, Deweneti, Arbres de Noël).",
  },
] satisfies Omit<NewEvent, "communityId" | "organizerId">[];

export const iftEvents: NewEvent[] = programming.map((event) => ({
  ...event, communityId: iftCommunity.id!, organizerId: demoIds.admin,
  status: "confirme", isPublic: true,
}));

export const iftDocuments: NewRagDocument[] = iftEvents.map((event) => ({
  id: `rag-${event.id}`, sourceType: "note_cadrage", sourceId: event.id!, title: event.title,
  content: `${event.title}\n${event.description}\nLieu : ${event.venue}.\nDu ${event.startDate.toISOString()} au ${event.endDate.toISOString()} (Africa/Lome).`,
  metadata: { eventId: event.id, communityId: iftCommunity.id, source: "Programmation fournie par l'IFT", timezone: "Africa/Lome" },
  // La confirmation d'un événement n'est pas une validation éditoriale RAG.
  isValidated: false, embedding: null,
}));

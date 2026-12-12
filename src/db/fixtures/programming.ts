import type { NewConvention, NewEvent } from "../schema";
import { demoIds } from "./communities";

// Lomé : UTC toute l'année. Dates relatives au premier lancement du seed.
export function demoDate(base: Date, dayOffset: number, hour = 9, minute = 0) {
  const date = new Date(base);
  date.setUTCHours(hour, minute, 0, 0);
  date.setUTCDate(date.getUTCDate() + dayOffset);
  return date;
}

export function programmingFixtures(base: Date) {
  const at = (day: number, hour = 9, minute = 0) => demoDate(base, day, hour, minute);
  const eventBase = {
    organizerId: demoIds.admin, isPublic: true, supportsUrls: [],
  } satisfies Partial<NewEvent>;
  const events: NewEvent[] = [
    {
      ...eventBase, id: "demo-event-python", title: "Premiers pas en Python à Lomé", slug: "premiers-pas-python-lome",
      description: "Atelier pratique sur les données ouvertes, avec exercices utilisables hors ligne.",
      communityId: demoIds.communities[0], organizerId: demoIds.referent, eventType: "atelier",
      venue: "Médiathèque IFT", startDate: at(-21), endDate: at(-21, 12), status: "termine", expectedParticipants: 40,
    },
    {
      ...eventBase, id: "demo-event-web", title: "Construire un site accessible", slug: "site-accessible-lome",
      description: "Formation à l'accessibilité et aux interfaces adaptées aux connexions limitées.",
      communityId: demoIds.communities[1], eventType: "formation", venue: "Salle Polyvalente IFT",
      startDate: at(-14), endDate: at(-14, 13), status: "termine", expectedParticipants: 50,
    },
    {
      ...eventBase, id: "demo-event-cyber", title: "Protéger ses comptes au quotidien", slug: "proteger-comptes-lome",
      description: "Conférence de sensibilisation à la sécurité numérique pour les étudiants.",
      communityId: demoIds.communities[2], eventType: "conference", venue: "Auditorium IFT",
      startDate: at(-7, 14), endDate: at(-7, 17), status: "termine", expectedParticipants: 60,
    },
    {
      ...eventBase, id: "demo-event-data", title: "Données et projets citoyens", slug: "donnees-projets-citoyens",
      description: "Rencontre de préparation de projets numériques pour la jeunesse togolaise.",
      communityId: demoIds.communities[0], organizerId: demoIds.referent, eventType: "meetup",
      venue: "Salle Polyvalente IFT", startDate: at(3), endDate: at(3, 11), status: "confirme", expectedParticipants: 35,
    },
    {
      ...eventBase, id: "demo-event-mobile", title: "Applications mobiles sobres", slug: "applications-mobiles-sobres",
      description: "Créneau proche du meetup : avancer le début à 10 h 30 pour tester un conflit de salle.",
      communityId: demoIds.communities[1], eventType: "atelier", venue: "Salle Polyvalente IFT",
      startDate: at(3, 11, 30), endDate: at(3, 14), status: "confirme", expectedParticipants: 30,
    },
    {
      ...eventBase, id: "demo-event-hackathon", title: "Prototyper pour la jeunesse", slug: "prototyper-jeunesse",
      description: "Journée de prototypage sur les besoins des jeunes de Lomé.",
      communityId: demoIds.communities[1], eventType: "hackathon", venue: "Auditorium IFT",
      startDate: at(5), endDate: at(5, 18), status: "planifie", expectedParticipants: 80,
    },
  ];
  const conventionBase = {
    createdById: demoIds.admin, signedDate: at(-90), startDate: at(-60), renewalAlertDays: 30,
    iftCommitments: "Mise à disposition d'une salle et relais de communication après validation.",
    partnerCommitments: "Mobilisation des intervenants et remise de bilans agrégés.",
    materialOrFinancialScope: "Appui matériel ; aucun engagement financier dans ce jeu fictif.",
  } satisfies Partial<NewConvention>;
  const conventions: NewConvention[] = [
    {
      ...conventionBase, id: "demo-convention-data", title: "Programme annuel Python et données",
      referenceCode: "DEMO-IFT-DATA-001", communityId: demoIds.communities[0], partnerName: "Lomé Python & Data",
      type: "convention_annuelle", status: "active", endDate: at(180),
    },
    {
      ...conventionBase, id: "demo-convention-web", title: "Ateliers web et mobile",
      referenceCode: "DEMO-IFT-WEB-002", communityId: demoIds.communities[1], partnerName: "Togo Web & Mobile Builders",
      type: "accord_partenariat", status: "active", endDate: at(12),
    },
    {
      ...conventionBase, id: "demo-convention-cyber", title: "Sensibilisation à la cybersécurité",
      referenceCode: "DEMO-IFT-CYBER-003", communityId: demoIds.communities[2], partnerName: "CyberSec Lomé",
      type: "protocole", status: "a_renouveler", endDate: at(7),
    },
  ];
  return { events, conventions };
}

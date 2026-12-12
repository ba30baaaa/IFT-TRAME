import type { NewEventReport, NewRagDocument } from "../schema";
import { demoIds } from "./communities";
import { demoDate } from "./programming";

export function reportFixtures(base: Date) {
  const reportBase = {
    isValidatedByIft: true, validatedById: demoIds.admin,
    difficultiesFaced: "Connexion intermittente ; supports légers distribués en amont.",
    recommendations: "Prévoir des exercices hors ligne et renforcer le mentorat des débutants.",
  } satisfies Partial<NewEventReport>;
  const reports: NewEventReport[] = [
    {
      ...reportBase, id: "demo-report-python", eventId: "demo-event-python", communityId: demoIds.communities[0],
      totalParticipants: 36, womenCount: 16, menCount: 20,
      ageUnder18Count: 4, age18To25Count: 22, age26To35Count: 8, ageOver35Count: 2,
      mainThemes: ["Python", "Données ouvertes"],
      keyOutcomes: "Six groupes ont produit une première analyse de données locales.", validatedAt: demoDate(base, -20),
    },
    {
      ...reportBase, id: "demo-report-web", eventId: "demo-event-web", communityId: demoIds.communities[1],
      totalParticipants: 44, womenCount: 20, menCount: 24,
      ageUnder18Count: 6, age18To25Count: 26, age26To35Count: 10, ageOver35Count: 2,
      mainThemes: ["Accessibilité", "Web sobre"],
      keyOutcomes: "Huit prototypes de pages accessibles ont été présentés.", validatedAt: demoDate(base, -13),
    },
    {
      ...reportBase, id: "demo-report-cyber", eventId: "demo-event-cyber", communityId: demoIds.communities[2],
      totalParticipants: 52, womenCount: 24, menCount: 28,
      ageUnder18Count: 8, age18To25Count: 30, age26To35Count: 10, ageOver35Count: 4,
      mainThemes: ["Hygiène numérique", "Protection des comptes"],
      keyOutcomes: "Une fiche pratique de sécurisation des comptes a été diffusée.", validatedAt: demoDate(base, -6),
    },
  ];
  const documents: NewRagDocument[] = reports.map((report) => ({
    id: `rag-${report.id}`, sourceType: "bilan_evenement", sourceId: report.id!,
    title: `Bilan jeunesse : ${report.mainThemes?.join(" et ")}`,
    content: [
      "Données fictives de démonstration, bilan agrégé validé.",
      `Participation : ${report.totalParticipants} personnes, dont ${report.womenCount} femmes et ${report.menCount} hommes.`,
      `Tranches d'âge : moins de 18 ans ${report.ageUnder18Count} ; 18–25 ans ${report.age18To25Count} ; 26–35 ans ${report.age26To35Count} ; plus de 35 ans ${report.ageOver35Count}.`,
      report.keyOutcomes, report.difficultiesFaced, report.recommendations,
    ].join("\n"),
    metadata: { communityId: report.communityId, eventId: report.eventId, demonstration: true },
    isValidated: true,
    // Pas de faux vecteurs : la Phase 2 produira les embeddings de dimension 768.
    embedding: null,
  }));
  return { reports, documents };
}

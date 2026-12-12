import { contracts, type Field } from "./form-contracts";

export type DetailKind = "community" | "report" | "convention";
export const sectionKind = { communities: "community", reports: "report", conventions: "convention" } as const;
type Step = { title: string; keys: string[]; media?: boolean };
export const registrySteps: Record<DetailKind, Step[]> = {
  community: [
    { title: "Identité de la communauté", keys: ["name", "slug", "domain", "description"] },
    { title: "Contacts privés", keys: ["referentName", "referentEmail", "referentPhone"] },
    { title: "Présence publique", keys: ["publicContactEmail", "websiteUrl", "isPublic"] },
    { title: "Partenariat et identité visuelle", keys: ["partnershipStatus", "membersCountEstimate"], media: true },
  ],
  report: [
    { title: "Activité et participations", keys: ["eventId", "totalParticipants", "womenCount", "menCount"] },
    { title: "Répartition par âge", keys: ["ageUnder18Count", "age18To25Count", "age26To35Count", "ageOver35Count"] },
    { title: "Acquis et enseignements", keys: ["keyOutcomes", "mainThemes", "difficultiesFaced", "recommendations"] },
    { title: "Illustration et récapitulatif", keys: [], media: true },
  ],
  convention: [
    { title: "Partenaire et référence", keys: ["title", "partnerName", "referenceCode", "communityId"] },
    { title: "Cadre de la convention", keys: ["description", "type", "status"] },
    { title: "Validité et échéance", keys: ["signedDate", "startDate", "endDate", "renewalAlertDays"] },
    { title: "Engagements réciproques", keys: ["iftCommitments", "partnerCommitments", "materialOrFinancialScope"] },
    { title: "Document signé", keys: ["documentUrl"], media: true },
  ],
};
export function registryFields(kind: DetailKind): Field[] {
  return [...contracts[kind].fields, ...(kind === "convention" ? [{ key: "description", label: "Résumé éditorial", type: "textarea" as const, nullable: true }] : [])];
}
export const mediaFields = {
  community: [{ key: "logoKey", label: "Logo de la communauté", usage: "logo" }, { key: "coverImageKey", label: "Couverture", usage: "cover" }],
  report: [{ key: "coverImageKey", label: "Photo d’illustration", usage: "cover" }, { key: "documentKey", label: "Récapitulatif PDF ou image", usage: "document" }],
  convention: [{ key: "documentKey", label: "PDF signé", usage: "document" }],
} as const;

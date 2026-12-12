import { eventSchema } from "@/lib/validations/events";
import { communitySchema } from "@/lib/validations/communities";
import { eventReportSchema } from "@/lib/validations/reports";
import { conventionSchema } from "@/lib/validations/conventions";
import { ragDocumentSchema, userAccessSchema } from "@/lib/validations/dashboard";

export type FormKind = "event" | "community" | "report" | "convention" | "document" | "user";
export type Field = { key: string; label: string; type?: "number" | "textarea" | "checkbox" | "date" | "email" | "array"; options?: readonly string[]; nullable?: boolean };
const field = (key: string, label: string, type?: Field["type"]): Field => ({ key, label, type });
const select = (key: string, label: string, options: readonly string[]): Field => ({ key, label, options });
const period = [field("startDate", "Début (heure de Lomé)", "date"), field("endDate", "Fin (heure de Lomé)", "date")];
export const contracts = {
  event: { title: "Événement", schema: eventSchema, fields: [
    field("title", "Titre"), field("slug", "Identifiant public (slug)"), field("description", "Description", "textarea"), field("communityId", "Communauté"),
    select("eventType", "Catégorie", ["atelier", "meetup", "formation", "conference", "hackathon"]), field("venue", "Salle / lieu précis"), ...period,
    select("status", "Statut", ["planifie", "confirme", "termine", "annule"]), field("isPublic", "Publier sur la vitrine", "checkbox"),
    field("expectedParticipants", "Participation attendue", "number"), field("supportsUrls", "Liens des supports (un par ligne)", "array"),
  ] },
  community: { title: "Communauté", schema: communitySchema, fields: [
    field("name", "Nom"), field("slug", "Identifiant public (slug)"), field("description", "Description", "textarea"), field("domain", "Thématique"),
    field("referentName", "Contact référent"), field("referentEmail", "Email privé du référent", "email"),
    { ...field("referentPhone", "Téléphone privé"), nullable: true }, { ...field("publicContactEmail", "Email public", "email"), nullable: true },
    { ...field("websiteUrl", "Site internet"), nullable: true }, select("partnershipStatus", "Partenariat", ["active", "en_cours", "suspendue", "archivee"]),
    field("membersCountEstimate", "Membres estimés", "number"), field("isPublic", "Fiche publique", "checkbox"),
  ] },
  report: { title: "Compte rendu", schema: eventReportSchema, fields: [field("eventId", "Événement terminé"),
    ...[["totalParticipants", "Participations totales"], ["womenCount", "Femmes"], ["menCount", "Hommes"], ["ageUnder18Count", "Moins de 18 ans"],
      ["age18To25Count", "18–25 ans"], ["age26To35Count", "26–35 ans"], ["ageOver35Count", "Plus de 35 ans"]].map(([key, label]) => field(key, label, "number")),
    field("mainThemes", "Thèmes / points clés (un par ligne)", "array"), field("keyOutcomes", "Synthèse qualitative", "textarea"),
    field("difficultiesFaced", "Difficultés", "textarea"), field("recommendations", "Recommandations", "textarea"),
  ] },
  convention: { title: "Convention", schema: conventionSchema, fields: [field("title", "Titre"), field("referenceCode", "Référence"),
    { ...field("communityId", "Communauté (facultative)"), nullable: true }, field("partnerName", "Partenaire"),
    select("type", "Type", ["convention_annuelle", "accord_partenariat", "grand_rendez_vous", "protocole"]),
    select("status", "Statut", ["brouillon", "active", "a_renouveler", "expiree"]), { ...field("signedDate", "Signature", "date"), nullable: true }, ...period,
    field("iftCommitments", "Engagements IFT", "textarea"), field("partnerCommitments", "Engagements partenaire", "textarea"),
    field("materialOrFinancialScope", "Périmètre matériel / financier", "textarea"), { ...field("documentUrl", "Lien privé du document"), nullable: true },
    field("renewalAlertDays", "Alerte avant échéance (jours)", "number"),
  ] },
  document: { title: "Document RAG", schema: ragDocumentSchema, fields: [select("sourceType", "Type de source", ["bilan_evenement", "convention", "fiche_communaute", "note_cadrage"]),
    field("sourceId", "Identifiant de la source existante"), field("title", "Titre"), field("content", "Contenu de référence", "textarea")] },
  user: { title: "Droits utilisateur", schema: userAccessSchema, fields: [field("id", "Identifiant du compte"),
    select("role", "Rôle", ["admin_institut", "responsable_communaute", "visiteur_public"]), { ...field("communityId", "Communauté"), nullable: true }] },
} satisfies Record<FormKind, { title: string; schema: unknown; fields: Field[] }>;

export const labels: Record<string, string> = {
  planifie: "Planifié", confirme: "Confirmé", termine: "Terminé", annule: "Annulé", active: "Active", en_cours: "En cours", suspendue: "Suspendue", archivee: "Archivée",
  brouillon: "Brouillon", a_renouveler: "À renouveler", expiree: "Expirée", atelier: "Atelier", meetup: "Rencontre", formation: "Formation", conference: "Conférence", hackathon: "Hackathon",
  admin_institut: "Admin Institut", responsable_communaute: "Responsable Communauté", visiteur_public: "Visiteur public",
  convention_annuelle: "Convention annuelle", accord_partenariat: "Accord de partenariat", grand_rendez_vous: "Grand rendez-vous", protocole: "Protocole",
  bilan_evenement: "Bilan d’événement", convention: "Convention", fiche_communaute: "Fiche communauté", note_cadrage: "Note de cadrage",
};

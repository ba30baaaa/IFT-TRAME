import type { DashboardSection } from "./validations/dashboard";

export type GuideRole = "admin_institut" | "responsable_communaute";
export type MenuGuide = { title: string; action: string; flow: string };
export const WELCOME_AUTO_ADVANCE_MS = 12_000;
export const MENU_AUTO_DISMISS_MS = 10_000;
export const guideSections: Record<GuideRole, readonly DashboardSection[]> = {
  admin_institut: ["overview", "events", "communities", "reports", "conventions", "agents", "users", "audit"],
  responsable_communaute: ["overview", "events", "communities", "reports"],
};

export function welcomeSteps(role: GuideRole) {
  return [
    { title: "Indicateurs en haut", text: "Touchez ou survolez un chiffre en haut pour ouvrir son graphique détaillé." },
    { title: role === "admin_institut" ? "Question directe au centre" : "Suivi communauté", text: role === "admin_institut"
      ? "Écrivez au centre, la réponse s’ouvre dans un tiroir à droite."
      : "Prochain événement et bilans en attente s’affichent au centre de votre espace." },
  ] as const;
}

export function menuBadge(guide: MenuGuide) {
  return `REPÈRE · ${guide.title.toLocaleUpperCase("fr")}`;
}

const common: Record<DashboardSection, MenuGuide> = {
  overview: {
    title: "Vue d’ensemble",
    action: "Suivez participations validées, échéances et activité récente, puis exportez la synthèse.",
    flow: "Neon : event_reports · Validés pour indicateurs, rien sur /",
  },
  events: {
    title: "Événements",
    action: "Préparez dates, lieu et supports de chaque événement, puis suivez son statut.",
    flow: "Neon : events + uploads · Visible sur / si public",
  },
  communities: {
    title: "Communautés",
    action: "Tenez à jour présentation, domaine, référent et statut de chaque partenaire IFT.",
    flow: "Neon : communities + uploads · Visible sur / si public",
  },
  reports: {
    title: "Comptes rendus",
    action: "Consultez bilans terminés, participations et résultats, puis validez-les pour les indicateurs officiels.",
    flow: "Neon : event_reports · Validé pour indicateurs et IA",
  },
  conventions: {
    title: "Conventions",
    action: "Suivez accords signés, engagements réciproques et dates de renouvellement confidentielles.",
    flow: "Neon : conventions + uploads · Jamais sur /",
  },
  agents: {
    title: "Agents IA",
    action: "Interrogez les données IFT validées et vérifiez toujours les sources citées.",
    flow: "Neon : rag_documents validés · Jamais sur /",
  },
  users: {
    title: "Utilisateurs & rôles",
    action: "Consultez profils, puis modifiez séparément informations et droits d’accès.",
    flow: "Neon : users · Aucun envoi, jamais sur /",
  },
  audit: {
    title: "Journal d’audit",
    action: "Consultez les traces récentes : action, auteur, date et dossier concerné.",
    flow: "Neon : audit_logs · Lecture seule, jamais sur /",
  },
};

const referent: Partial<Record<DashboardSection, MenuGuide>> = {
  overview: {
    title: common.overview.title,
    action: "Suivez participations validées de votre communauté et ses prochaines activités.",
    flow: "Neon : vos event_reports · Validés pour indicateurs",
  },
  events: {
    ...common.events,
    action: "Préparez événements de votre communauté : dates, lieu, supports et statut.",
    flow: "Neon : events + uploads · Visible sur / si public",
  },
  communities: {
    title: common.communities.title,
    action: "Consultez votre fiche et son partenariat ; demandez toute correction à l’Institut.",
    flow: "Neon : communities · Lecture seule, visible sur / si public",
  },
  reports: {
    ...common.reports,
    action: "Renseignez participations et résultats ; l’Institut valide avant les indicateurs.",
    flow: "Neon : event_reports · Validation IFT requise",
  },
};

export function menuGuide(role: GuideRole, section: DashboardSection): MenuGuide | null {
  if (!guideSections[role].includes(section)) return null;
  return role === "admin_institut" ? common[section] : referent[section] ?? null;
}

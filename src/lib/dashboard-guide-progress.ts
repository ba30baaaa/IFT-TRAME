import { z } from "zod";
import { dashboardSections, type DashboardSection } from "./validations/dashboard";
import { guideSections, type GuideRole } from "./dashboard-guides";

const progressSchema = z.strictObject({
  role: z.enum(["admin_institut", "responsable_communaute"]),
  welcome: z.enum(["pending", "complete", "skipped"]),
  step: z.number().int().min(0).max(2),
  acknowledged: z.array(z.enum(dashboardSections)).max(8),
});
export type GuideProgress = z.infer<typeof progressSchema>;
export const guideStorageKey = (userId: string) => `ift-trame:dashboard-guides:v1:${userId}`;
export function initialGuideProgress(role: GuideRole): GuideProgress {
  return { role, welcome: "pending", step: 0, acknowledged: [] };
}
export function readGuideProgress(value: string | null, role: GuideRole): GuideProgress {
  try {
    const parsed = progressSchema.safeParse(value ? JSON.parse(value) : null);
    if (!parsed.success) return initialGuideProgress(role);
    const previous = parsed.data;
    return { ...previous, role, acknowledged: previous.acknowledged.filter((section) => guideSections[role].includes(section)),
    };
  } catch { return initialGuideProgress(role); }
}

/** Masquage de session uniquement : jamais sérialisé dans localStorage. */
export type GuideSessionDismissal = { welcomeDismissed: boolean; menus: DashboardSection[] };
export function emptySessionDismissal(): GuideSessionDismissal {
  return { welcomeDismissed: false, menus: [] };
}
export function dismissWelcomeForSession(session: GuideSessionDismissal): GuideSessionDismissal {
  return { ...session, welcomeDismissed: true };
}
export function dismissMenuForSession(session: GuideSessionDismissal, section: DashboardSection): GuideSessionDismissal {
  return session.menus.includes(section) ? session : { ...session, menus: [...session.menus, section] };
}
export function clearSessionDismissal(session: GuideSessionDismissal, target?: DashboardSection): GuideSessionDismissal {
  if (target === undefined) return emptySessionDismissal();
  return { ...session, menus: session.menus.filter((item) => item !== target) };
}
/** Règle 3 : changer de menu pendant l’accueil masque l’accueil pour la session. */
export function sessionAfterSectionChange(
  session: GuideSessionDismissal,
  previous: DashboardSection,
  next: DashboardSection,
  welcomeVisible: boolean,
): GuideSessionDismissal {
  return welcomeVisible && previous !== next ? dismissWelcomeForSession(session) : session;
}
/** Acquittements définitifs, seuls à persister dans GuideProgress. */
export function acknowledgeMenuProgress(progress: GuideProgress, section: DashboardSection): GuideProgress {
  return { ...progress, acknowledged: [...new Set([...progress.acknowledged, section])] };
}
export function completeWelcomeProgress(progress: GuideProgress): GuideProgress {
  return { ...progress, welcome: "complete" };
}
// À appeler avant d'afficher : la carte active reste gérée séparément en mémoire.
export function markGuideViewed(progress: GuideProgress, target: "welcome" | DashboardSection): GuideProgress {
  return target === "welcome" ? completeWelcomeProgress(progress) : acknowledgeMenuProgress(progress, target);
}
export function skipAllGuidesProgress(progress: GuideProgress): GuideProgress {
  return { ...progress, welcome: "skipped" };
}
export function isWelcomeVisible(progress: GuideProgress, session: GuideSessionDismissal): boolean {
  return progress.welcome === "pending" && !session.welcomeDismissed;
}
export function isMenuVisible(
  progress: GuideProgress,
  session: GuideSessionDismissal,
  section: DashboardSection,
  manual: boolean,
): boolean {
  if (session.menus.includes(section)) return false;
  if (isWelcomeVisible(progress, session)) return false;
  return manual || (progress.welcome !== "skipped" && !progress.acknowledged.includes(section));
}

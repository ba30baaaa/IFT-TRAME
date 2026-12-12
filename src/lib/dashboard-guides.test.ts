import { strict as assert } from "node:assert";
import { test } from "node:test";
import {
  MENU_AUTO_DISMISS_MS, WELCOME_AUTO_ADVANCE_MS, guideSections, menuBadge, menuGuide, welcomeSteps,
} from "./dashboard-guides";
import {
  acknowledgeMenuProgress, clearSessionDismissal, completeWelcomeProgress, dismissMenuForSession,
  dismissWelcomeForSession, emptySessionDismissal, guideStorageKey, initialGuideProgress,
  isMenuVisible, isWelcomeVisible, markGuideViewed, readGuideProgress, sessionAfterSectionChange, skipAllGuidesProgress,
} from "./dashboard-guide-progress";
import { communityPublication, isEventPublished } from "./publication";

const words = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

test("micro-cartes : accueil en 2 messages courts adaptés aux deux rôles", () => {
  assert.equal(WELCOME_AUTO_ADVANCE_MS, 12_000);
  assert.equal(MENU_AUTO_DISMISS_MS, 10_000);
  for (const role of ["admin_institut", "responsable_communaute"] as const) {
    const steps = welcomeSteps(role);
    assert.equal(steps.length, 2);
    for (const step of steps) {
      assert.ok(words(step.title) >= 2 && words(step.title) <= 5, step.title);
      assert.ok(words(step.text) <= 12, `${role} · ${step.text} (${words(step.text)})`);
    }
    assert.equal(steps[0].title, "Indicateurs en haut");
    assert.match(steps[0].text, /Touchez ou survolez un chiffre en haut pour ouvrir son graphique détaillé/);
  }
  assert.equal(welcomeSteps("admin_institut")[1].title, "Question directe au centre");
  assert.match(welcomeSteps("admin_institut")[1].text, /Écrivez au centre, la réponse s’ouvre dans un tiroir à droite/);
  assert.equal(welcomeSteps("responsable_communaute")[1].title, "Suivi communauté");
  assert.match(welcomeSteps("responsable_communaute")[1].text, /Prochain événement et bilans en attente s’affichent au centre/);
});

test("repères par menu : deux lignes synthétiques, badge et périmètre par rôle", () => {
  for (const role of ["admin_institut", "responsable_communaute"] as const) {
    for (const section of guideSections.admin_institut) {
      const content = menuGuide(role, section);
      assert.equal(!!content, guideSections[role].includes(section));
      if (!content) continue;
      assert.ok(words(content.action) >= 8 && words(content.action) <= 12, `${role}.${section} · ${content.action} (${words(content.action)})`);
      assert.match(content.flow, /^Neon : .+ · /);
      assert.match(menuBadge(content), new RegExp(`^REPÈRE · ${content.title.toLocaleUpperCase("fr").replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`));
      assert.doesNotMatch(JSON.stringify(content), /[\p{Extended_Pictographic}]/u);
    }
  }
  assert.equal(guideSections.responsable_communaute.length, 4);
  assert.match(menuGuide("admin_institut", "events")!.flow, /events \+ uploads · Visible sur \/ si public/);
  assert.match(menuGuide("admin_institut", "conventions")!.flow, /Jamais sur \//);
});

test("progression : clé par compte, données absentes ou corrompues et bornes strictes", () => {
  const initial = initialGuideProgress("admin_institut");
  assert.equal(guideStorageKey("compte-a"), "ift-trame:dashboard-guides:v1:compte-a");
  assert.notEqual(guideStorageKey("compte-a"), guideStorageKey("compte-b"));
  for (const value of [null, "invalide", "{}", JSON.stringify({ ...initial, step: 3 }), JSON.stringify({ ...initial, secret: "interdit" })]) {
    assert.deepEqual(readGuideProgress(value, "admin_institut"), initial);
  }
});

test("acquittement définitif vs masquage de session : seul le premier persiste", () => {
  const progress = initialGuideProgress("admin_institut");
  // Fermeture automatique / clic ailleurs : session seule, le stockage reste « pending ».
  const session = dismissMenuForSession(dismissWelcomeForSession(emptySessionDismissal()), "events");
  assert.equal(isWelcomeVisible(progress, session), false);
  assert.equal(isMenuVisible(progress, session, "events", false), false);
  assert.equal(progress.welcome, "pending");
  assert.deepEqual(progress.acknowledged, []);
  assert.equal(readGuideProgress(JSON.stringify(progress), "admin_institut").welcome, "pending");
  // Réouverture explicite depuis « ? Guide » : la session est effacée.
  assert.equal(isWelcomeVisible(progress, clearSessionDismissal(session)), true);
  // Clic « Compris ✓ » ou « Tout passer » : acquittement définitif relu après rechargement.
  const acknowledged = acknowledgeMenuProgress(completeWelcomeProgress(progress), "events");
  const reloaded = readGuideProgress(JSON.stringify(acknowledged), "admin_institut");
  assert.equal(reloaded.welcome, "complete");
  assert.deepEqual(reloaded.acknowledged, ["events"]);
  assert.equal(isMenuVisible(reloaded, emptySessionDismissal(), "events", false), false);
  assert.equal(readGuideProgress(JSON.stringify(skipAllGuidesProgress(progress)), "admin_institut").welcome, "skipped");
  assert.equal(isMenuVisible(skipAllGuidesProgress(progress), emptySessionDismissal(), "events", false), false);
});

test("changement de menu pendant l’accueil : interruption de session, repère du nouveau menu", () => {
  const progress = initialGuideProgress("responsable_communaute");
  const session = emptySessionDismissal();
  assert.equal(sessionAfterSectionChange(session, "overview", "overview", true), session);
  const interrupted = sessionAfterSectionChange(session, "overview", "events", isWelcomeVisible(progress, session));
  assert.equal(isWelcomeVisible(progress, interrupted), false);
  assert.equal(progress.welcome, "pending"); // non persistant
  assert.equal(isMenuVisible(progress, interrupted, "events", false), true);
  // Sans accueil visible, le changement ne masque rien d’autre.
  assert.deepEqual(sessionAfterSectionChange(session, "overview", "events", false), session);
});

test("réinitialisation : retour à l’accueil initial, guides de session effacés", () => {
  const role = "admin_institut" as const;
  const stored = skipAllGuidesProgress(acknowledgeMenuProgress(initialGuideProgress(role), "users"));
  assert.equal(initialGuideProgress(role).welcome, "pending");
  assert.deepEqual(readGuideProgress(null, role), initialGuideProgress(role));
  assert.notDeepEqual(readGuideProgress(JSON.stringify(stored), role), initialGuideProgress(role));
  const session = dismissMenuForSession(dismissWelcomeForSession(emptySessionDismissal()), "events");
  assert.deepEqual(clearSessionDismissal(session), emptySessionDismissal());
  assert.deepEqual(clearSessionDismissal(session, "events").menus, []);
  assert.equal(clearSessionDismissal(session, "events").welcomeDismissed, true);
});

test("progression : Tout passer persiste même après changement de rôle sans guide interdit", () => {
  const skipped = { ...initialGuideProgress("admin_institut"), welcome: "skipped", acknowledged: ["events", "users"] };
  assert.equal(readGuideProgress(JSON.stringify(skipped), "admin_institut").welcome, "skipped");
  const changed = readGuideProgress(JSON.stringify(skipped), "responsable_communaute");
  assert.equal(changed.welcome, "skipped");
  assert.equal(changed.step, 0);
  assert.deepEqual(changed.acknowledged, ["events"]);
});

test("première vue : expiration ou clic extérieur ne permettent aucune réapparition après F5", () => {
  const role = "admin_institut" as const;
  const shown = markGuideViewed(markGuideViewed(initialGuideProgress(role), "welcome"), "events");
  // Le stockage est déjà définitif avant le minuteur ou le premier clic extérieur.
  for (const close of ["expiration", "extérieur", "changement de menu", "Compris"]) {
    const reloaded = readGuideProgress(JSON.stringify(shown), role);
    assert.equal(isWelcomeVisible(reloaded, emptySessionDismissal()), false, close);
    assert.equal(isMenuVisible(reloaded, emptySessionDismissal(), "events", false), false, close);
  }
  // Seule une ouverture volontaire via Guide ignore le marqueur persistant.
  assert.equal(isMenuVisible(shown, emptySessionDismissal(), "events", true), true);
  const reset = markGuideViewed(initialGuideProgress(role), "welcome");
  assert.deepEqual(reset.acknowledged, []);
  assert.equal(readGuideProgress(JSON.stringify(reset), role).welcome, "complete");
});

test("archiver force la dépublication sans modifier l’objet reçu ni republier une communauté privée", () => {
  const archived = { partnershipStatus: "archivee", isPublic: true, name: "Partenaire" };
  assert.equal(communityPublication(archived).isPublic, false);
  assert.equal(archived.isPublic, true);
  assert.equal(communityPublication({ partnershipStatus: "active", isPublic: false }).isPublic, false);
});

test("badge vitrine : événement confirmé à venir et communauté publique active exclusivement", () => {
  const now = Date.parse("2026-12-12T10:00:00Z");
  const event = { isPublic: true, status: "confirme", startDate: new Date(now + 1) };
  const community = { isPublic: true, partnershipStatus: "active" };
  assert.equal(isEventPublished(event, community, now), true);
  assert.equal(isEventPublished({ ...event, startDate: new Date(now) }, community, now), true);
  assert.equal(isEventPublished({ ...event, startDate: new Date(now - 1) }, community, now), false);
  assert.equal(isEventPublished({ ...event, isPublic: false }, community, now), false);
  for (const status of ["planifie", "termine", "annule"]) assert.equal(isEventPublished({ ...event, status }, community, now), false);
  for (const partnershipStatus of ["archivee", "suspendue", "en_cours"]) assert.equal(isEventPublished(event, { ...community, partnershipStatus }, now), false);
});

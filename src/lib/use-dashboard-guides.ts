"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { DashboardSection } from "./validations/dashboard";
import { guideSections, type GuideRole } from "./dashboard-guides";
import {
  acknowledgeMenuProgress, clearSessionDismissal, completeWelcomeProgress, dismissMenuForSession,
  dismissWelcomeForSession, emptySessionDismissal, guideStorageKey, initialGuideProgress,
  isMenuVisible, markGuideViewed, readGuideProgress,
  skipAllGuidesProgress, type GuideProgress, type GuideSessionDismissal,
} from "./dashboard-guide-progress";

type SessionState = { identity: string; value: GuideSessionDismissal };

export function useDashboardGuides(userId: string, role: GuideRole, section: DashboardSection) {
  const identity = `${userId}:${role}`;
  const [loaded, setLoaded] = useState<{ identity: string; progress: GuideProgress } | null>(null);
  const [sessionState, setSessionState] = useState<SessionState | null>(null);
  const [manual, setManual] = useState<{ identity: string; section: DashboardSection; revision: number } | null>(null);
  const [visible, setVisible] = useState<{ identity: string; welcome: boolean; menu: DashboardSection | null } | null>(null);
  const sectionRef = useRef(section);
  useEffect(() => { sectionRef.current = section; }, [section]);
  const revision = useRef(0);
  const current = useRef(loaded);
  const previousSection = useRef<DashboardSection | null>(null);
  const initialized = useRef<string | null>(null);
  const ready = loaded?.identity === identity;
  const progress = ready ? loaded.progress : null;
  const session: GuideSessionDismissal = sessionState?.identity === identity ? sessionState.value : emptySessionDismissal();

  const setSession = useCallback((value: GuideSessionDismissal) => {
    setSessionState({ identity, value });
  }, [identity]);

  const update = useCallback((change: (progress: GuideProgress) => GuideProgress) => {
    const value = current.current;
    if (value?.identity !== identity) return;
    const next = { identity, progress: change(value.progress) };
    current.current = next; setLoaded(next);
    try { window.localStorage.setItem(guideStorageKey(userId), JSON.stringify(next.progress)); } catch { /* Progression en mémoire. */ }
  }, [identity, userId]);

  useEffect(() => {
    const key = guideStorageKey(userId);
    const load = (value: string | null, automatic = false) => {
      const stored = readGuideProgress(value, role);
      const welcome = automatic && stored.welcome === "pending";
      const target = sectionRef.current;
      const menu = automatic && !welcome && guideSections[role].includes(target) && isMenuVisible(stored, emptySessionDismissal(), target, false) ? target : null;
      const progress = welcome ? markGuideViewed(stored, "welcome") : menu ? markGuideViewed(stored, menu) : stored;
      const next = { identity, progress };
      setVisible({ identity, welcome, menu });
      if (automatic) try { window.localStorage.setItem(key, JSON.stringify(progress)); } catch { /* Progression en mémoire. */ }
      current.current = next; setLoaded(next); setManual(null); setSessionState(null);
    };
    if (initialized.current !== identity) {
      initialized.current = identity;
      try { load(window.localStorage.getItem(key), true); } catch { load(null, true); }
    }
    const sync = (event: StorageEvent) => {
      if (event.key !== key && event.key !== null) return;
      try { if (event.storageArea !== window.localStorage) return; } catch { return; }
      load(event.key === null ? null : event.newValue);
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [identity, userId, role]);

  // La visibilité courante est indépendante des marqueurs déjà persistés.
  useEffect(() => {
    const previous = previousSection.current;
    previousSection.current = section;
    if (!previous || previous === section || !progress) return;
    const menu = guideSections[role].includes(section) && isMenuVisible(progress, emptySessionDismissal(), section, false) ? section : null;
    setVisible({ identity, welcome: false, menu });
    if (menu) update((value) => acknowledgeMenuProgress(value, menu));
  }, [identity, progress, section, role, update]);

  const dismissWelcomeForCurrentSession = useCallback(() => {
    setVisible((value) => value ? { ...value, welcome: false } : value);
    setSessionState((currentSession) => {
      const value = currentSession?.identity === identity ? currentSession.value : emptySessionDismissal();
      return { identity, value: dismissWelcomeForSession(value) };
    });
  }, [identity]);
  const dismissMenuForCurrentSession = useCallback((target: DashboardSection) => {
    setVisible((value) => value ? { ...value, menu: null } : value);
    setManual(null);
    setSessionState((currentSession) => {
      const value = currentSession?.identity === identity ? currentSession.value : emptySessionDismissal();
      return { identity, value: dismissMenuForSession(value, target) };
    });
  }, [identity]);
  const dismissForInteraction = useCallback(() => {
    setVisible((value) => value ? { ...value, welcome: false, menu: null } : value);
    setManual(null);
    setSessionState((currentSession) => {
      const value = currentSession?.identity === identity ? currentSession.value : emptySessionDismissal();
      const dismissed = dismissMenuForSession(dismissWelcomeForSession(value), section);
      return { identity, value: dismissed };
    });
  }, [identity, section]);

  const welcomeOpen = visible?.identity === identity && visible.welcome;
  const manualMenu = manual?.identity === identity && manual.section === section;
  const menuOpen = visible?.identity === identity && visible.menu === section;
  // Règle 2 : premier geste ailleurs (recherche, filtre, +, tiroir) ferme la carte.
  useEffect(() => {
    if (!welcomeOpen && !menuOpen) return;
    const outside = (target: EventTarget | null) =>
      !(target instanceof Element && target.closest("[data-dashboard-guide-card]"));
    const onPointer = (event: PointerEvent) => { if (outside(event.target)) dismissForInteraction(); };
    const onFocus = (event: FocusEvent) => { if (outside(event.target)) dismissForInteraction(); };
    document.addEventListener("pointerdown", onPointer, true);
    document.addEventListener("focusin", onFocus, true);
    return () => {
      document.removeEventListener("pointerdown", onPointer, true);
      document.removeEventListener("focusin", onFocus, true);
    };
  }, [welcomeOpen, menuOpen, dismissForInteraction]);

  return {
    ready, welcomeOpen, welcomeStep: progress?.step ?? 0,
    menuOpen, manualMenu,
    menuRevision: manual?.identity === identity ? manual.revision : 0,
    nextWelcomeStep: () => update((value) => ({ ...value, step: Math.min(2, value.step + 1) })),
    completeWelcome: () => { dismissWelcomeForCurrentSession(); update(completeWelcomeProgress); },
    skipAllGuides: () => { setVisible(null); setManual(null); setSession(emptySessionDismissal()); update(skipAllGuidesProgress); },
    acknowledgeMenu: (target: DashboardSection) => {
      if (!guideSections[role].includes(target)) return;
      setManual(null); update((value) => acknowledgeMenuProgress(value, target));
      setVisible((value) => value ? { ...value, menu: null } : value);
    },
    dismissWelcomeForSession: dismissWelcomeForCurrentSession,
    dismissMenuForSession: dismissMenuForCurrentSession,
    dismissForInteraction,
    reopenWelcome: () => {
      setManual(null); setSession(emptySessionDismissal());
      update((value) => ({ ...value, welcome: "complete", step: 0 }));
      setVisible({ identity, welcome: true, menu: null });
    },
    reopenMenuGuide: (target: DashboardSection) => {
      if (!ready || !guideSections[role].includes(target)) return;
      setSession(clearSessionDismissal(session, target));
      update((value) => acknowledgeMenuProgress(completeWelcomeProgress(value), target));
      setVisible({ identity, welcome: false, menu: target });
      setManual({ identity, section: target, revision: ++revision.current });
    },
    resetAllGuides: () => {
      if (!ready) return;
      setManual(null); setSession(emptySessionDismissal());
      const next = { identity, progress: completeWelcomeProgress(initialGuideProgress(role)) };
      setVisible({ identity, welcome: true, menu: null });
      current.current = next; setLoaded(next);
      try { window.localStorage.setItem(guideStorageKey(userId), JSON.stringify(next.progress)); } catch { /* Réinitialisation locale en mémoire. */ }
    },
  };
}

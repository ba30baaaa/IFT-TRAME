"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { CircleHelp, X } from "lucide-react";
import {
  MENU_AUTO_DISMISS_MS, WELCOME_AUTO_ADVANCE_MS, menuBadge, menuGuide, welcomeSteps, type GuideRole,
} from "@/lib/dashboard-guides";
import type { DashboardSection } from "@/lib/validations/dashboard";
import type { useDashboardGuides } from "@/lib/use-dashboard-guides";

type Guides = ReturnType<typeof useDashboardGuides>;
const cardClass = "fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] inset-x-3 z-40 md:inset-x-auto md:bottom-5 md:right-5 md:w-[296px] md:max-w-[calc(100vw-2.5rem)] rounded-2xl border border-[#0E0E0E]/15 border-l-4 border-l-[#1E4D6B] bg-white p-3.5 shadow-lg";
const primaryClass = "bg-[#1E4D6B] text-white rounded-lg px-3 py-1.5 text-xs font-medium max-md:min-h-[44px] max-md:px-4";

function GuideCard({ badge, title, durationMs, onExpire, children, footer }: {
  badge: string; title: string; durationMs: number; onExpire: () => void; children: ReactNode; footer: ReactNode;
}) {
  const id = useId(), expire = useRef(onExpire);
  useEffect(() => { expire.current = onExpire; }, [onExpire]);
  const [paused, setPaused] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [remaining, setRemaining] = useState(durationMs);
  const remainingRef = useRef(durationMs);
  useEffect(() => {
    if (paused || leaving) return;
    const timer = window.setInterval(() => {
      remainingRef.current = Math.max(0, remainingRef.current - 100);
      setRemaining(remainingRef.current);
      if (remainingRef.current === 0) setLeaving(true);
    }, 100);
    return () => window.clearInterval(timer);
  }, [paused, leaving]);
  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => expire.current(), 250);
    return () => window.clearTimeout(timer);
  }, [leaving]);
  const progress = Math.round((1 - remaining / durationMs) * 100);
  return <section aria-labelledby={id} data-dashboard-guide-card="true"
    className={`${cardClass} motion-safe:transition motion-safe:duration-200 ${leaving ? "pointer-events-none translate-y-1 opacity-0" : "opacity-100"}`}
    onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
    onFocus={() => setPaused(true)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false); }}>
    <div className="mb-2 flex items-center justify-between gap-2">
      <p className="text-[11px] font-medium tracking-wide text-[#0E0E0E]/60">{badge}</p>
    </div>
    <div aria-hidden="true" className="mb-2.5 h-0.5 w-full bg-[#1E4D6B]/15">
      <div className="h-0.5 bg-[#1E4D6B]" style={{ width: `${progress}%` }} />
    </div>
    <h2 id={id} className="text-sm font-semibold text-[#0E0E0E]">{title}</h2>
    <div className="mt-1">{children}</div>
    <div className="mt-3 flex items-center justify-between gap-2">{footer}</div>
  </section>;
}

export function WelcomeGuide({ guides, role }: { guides: Guides; role: GuideRole }) {
  const steps = welcomeSteps(role);
  const index = Math.min(guides.welcomeStep, steps.length - 1);
  const step = steps[index];
  const last = index === steps.length - 1;
  return <GuideCard
    badge={`${String(index + 1).padStart(2, "0")}/${String(steps.length).padStart(2, "0")}`}
    title={step.title} durationMs={WELCOME_AUTO_ADVANCE_MS}
    onExpire={() => { if (last) guides.dismissWelcomeForSession(); else guides.nextWelcomeStep(); }}
    footer={<>
      <button type="button" className="inline-flex items-center text-xs font-medium text-[#0E0E0E]/70 underline decoration-[#0E0E0E]/30 underline-offset-2 max-md:min-h-[44px] max-md:px-2"
        onClick={guides.skipAllGuides}>Tout passer</button>
      <button type="button" className={primaryClass}
        onClick={last ? guides.completeWelcome : guides.nextWelcomeStep}>{last ? "OK" : "Suivant →"}</button>
    </>}>
    <p className="text-xs text-[#0E0E0E]/75 leading-snug">{step.text}</p>
  </GuideCard>;
}

export function MenuGuide({ guides, role, section }: { guides: Guides; role: GuideRole; section: DashboardSection }) {
  const content = menuGuide(role, section);
  if (!content) return null;
  return <GuideCard
    badge={menuBadge(content)} title={content.title} durationMs={MENU_AUTO_DISMISS_MS}
    onExpire={() => guides.dismissMenuForSession(section)}
    footer={<><span aria-hidden="true" /><button type="button" className={primaryClass}
      onClick={() => guides.acknowledgeMenu(section)}>Compris</button></>}>
    <p className="text-xs text-[#0E0E0E]/75 leading-snug">{content.action}</p>
    <p className="mt-2 inline-block bg-[#F4F3EF] text-[#1E4D6B] rounded-lg px-2.5 py-1.5 text-[11px] font-medium">{content.flow}</p>
  </GuideCard>;
}

export function GuideTrigger({ guides, section }: { guides: Guides; section: DashboardSection }) {
  const [open, setOpen] = useState(false), id = useId();
  const trigger = useRef<HTMLButtonElement>(null), panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector<HTMLButtonElement>("button")?.focus();
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") { event.preventDefault(); setOpen(false); trigger.current?.focus(); } };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [open]);
  function act(action: () => void) { setOpen(false); trigger.current?.focus(); action(); }
  return <div className="relative" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
    <button ref={trigger} disabled={!guides.ready} className="dash-button min-h-11! min-w-11!" aria-label="Ouvrir le guide du dashboard" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}><CircleHelp size={18} aria-hidden="true" /><span className="hidden sm:inline">Guide</span></button>
    {open && <div ref={panel} id={id} role="region" aria-label="Guide du dashboard" className="absolute right-0 z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] space-y-3 border border-[#0E0E0E]/25 bg-white p-4 shadow-lg">
      <div className="flex items-center justify-between gap-2"><h2 className="font-semibold">Guide du dashboard</h2><button className="dash-icon" aria-label="Fermer le guide" onClick={() => act(() => undefined)}><X size={18} aria-hidden="true" /></button></div>
      <button className="dash-button w-full" onClick={() => act(() => guides.reopenMenuGuide(section))}>Comprendre ce menu</button>
      <button className="dash-button w-full" onClick={() => act(guides.reopenWelcome)}>Revoir l’accueil</button>
      <button className="dash-button w-full" onClick={() => act(guides.resetAllGuides)}>Réinitialiser tous les guides</button>
      <p className="text-sm leading-relaxed">La réinitialisation concerne uniquement vos guides sur ce navigateur. Elle ne modifie aucune donnée IFT.</p>
    </div>}
  </div>;
}

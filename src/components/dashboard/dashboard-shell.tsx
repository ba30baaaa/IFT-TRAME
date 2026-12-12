"use client";

import Link from "next/link";
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { Activity, Bell, BookOpen, Bot, CalendarDays, ExternalLink, FileSignature, LayoutDashboard, LogOut, Menu, Plus, Search, ShieldCheck, Users, X } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { signOutUser } from "@/server/actions/auth-actions";
import { PublicDialog } from "@/components/public/public-dialog";
import type { DashboardData } from "@/server/queries/dashboard";
import type { DashboardSection } from "@/lib/validations/dashboard";
import type { FormKind } from "./form-contracts";
import { UserAvatar } from "./user-avatar";

export type NavigationItem = { section: DashboardSection; label: string; count?: number };
const icons = { overview: LayoutDashboard, events: CalendarDays, communities: Users, reports: BookOpen, conventions: FileSignature, agents: Bot, users: ShieldCheck, audit: Activity };

export function DashboardShell({ data, navigation, section, onNavigate, search, onSearch, onCreate, children, guide }: {
  data: DashboardData; navigation: NavigationItem[]; section: DashboardSection; onNavigate: (section: DashboardSection) => void;
  search: string; onSearch: (value: string) => void; onCreate: (kind: FormKind) => void; children: ReactNode; guide?: ReactNode;
}) {
  const [mobile, setMobile] = useState(false);
  const [quick, setQuick] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [leaving, setLeaving] = useState(false);
  const [mobileSearch, setMobileSearch] = useState(false);
  const mobileSearchInput = useRef<HTMLInputElement>(null);
  useEffect(() => { if (mobileSearch) mobileSearchInput.current?.focus(); }, [mobileSearch]);
  const mobileDialog = useRef<HTMLDialogElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!mobile) return;
    const dialog = mobileDialog.current;
    const trigger = menuButton.current;
    const previousOverflow = document.body.style.overflow;
    dialog?.showModal();
    document.body.style.overflow = "hidden";
    const desktop = window.matchMedia("(min-width: 768px)");
    const closeOnDesktop = () => { if (desktop.matches) setMobile(false); };
    desktop.addEventListener("change", closeOnDesktop);
    return () => {
      dialog?.close();
      document.body.style.overflow = previousOverflow;
      desktop.removeEventListener("change", closeOnDesktop);
      trigger?.focus();
    };
  }, [mobile]);
  const admin = data.actor.role === "admin_institut";
  const pendingReports = data.events.filter((event) => event.status === "termine" && !data.reports.some((report) => report.eventId === event.id));
  const deadlines = data.restricted?.conventions.filter((item) => item.hasRenewalAlert) ?? [];
  const alerts = admin ? deadlines.map((item) => item.daysRemaining < 0 ? `${item.title} : échéance dépassée` : `${item.title} : ${item.daysRemaining} jours`) : pendingReports.map((item) => `Bilan à saisir : ${item.title}`);
  async function logout() {
    setLeaving(true); setLogoutError("");
    try {
      const result = await signOutUser();
      if (!result.ok) { setLogoutError(result.error.message); return; }
      await authClient.signOut();
      window.location.replace("/ift-trame");
    } catch { setLogoutError("Déconnexion non confirmée. Réessayez."); }
    finally { setLeaving(false); }
  }
  const role = admin ? "Admin Institut" : "Responsable Communauté";
  function links(expanded: boolean) {
    if (!expanded) return <>
      <div className="dash-rail-brand" aria-label="IFT-TRAME"><span className="font-display text-2xl">IFT<span className="dash-reveal">-TRAME</span></span></div>
      <button type="button" className="dash-rail-quick" aria-label="Création rapide" onClick={() => setQuick(true)}><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#C6D8FF] text-[#0E0E0E]"><Plus className="size-5" aria-hidden="true" /></span><span className="dash-reveal text-[#F4F3EF]">Création rapide</span></button>
      <nav aria-label="Modules de gestion" className="dash-rail-modules">
        {navigation.map((item, index) => { const Icon = icons[item.section]; return <Fragment key={item.section}>
          {index === 4 && <div className="dash-rail-divider" role="separator" />}
          <button type="button" title={item.label} aria-label={item.label} aria-current={section === item.section ? "page" : undefined} className={`dash-rail-row ${section === item.section ? "bg-[#C6D8FF] text-[#0E0E0E]" : "text-[#F4F3EF]"}`} onClick={(event) => { onNavigate(item.section); if (event.detail) event.currentTarget.blur(); }}>
            <span className="dash-rail-icon"><Icon className="size-5 shrink-0" aria-hidden="true" /></span><span className="dash-reveal dash-rail-label">{item.label}{item.count !== undefined && <span className="ml-auto whitespace-nowrap font-mono-ui text-xs">{item.count}</span>}</span>
          </button>
        </Fragment>; })}
      </nav>
      <div className="dash-rail-bottom"><p className="dash-rail-role"><span className="dash-reveal">{role}</span></p>
        <Link href="/" title="Voir la vitrine" aria-label="Voir la vitrine" className="dash-rail-row"><span className="dash-rail-icon"><ExternalLink className="size-5 shrink-0" aria-hidden="true" /></span><span className="dash-reveal dash-rail-label">Voir la vitrine ↗</span></Link>
        <button type="button" title="Déconnexion" aria-label="Déconnexion" disabled={leaving} onClick={logout} className="dash-rail-row"><span className="dash-rail-icon"><LogOut className="size-5 shrink-0" aria-hidden="true" /></span><span className="dash-reveal dash-rail-label">Déconnexion</span></button>
      </div>
    </>;
    return <>
      <div className={`flex shrink-0 items-center gap-3 overflow-hidden ${expanded ? "mb-2 h-12" : "px-3"}`} aria-label="IFT-TRAME">
        <span className="whitespace-nowrap font-display text-2xl">IFT<span className={expanded ? "" : "dash-reveal"}>-TRAME</span></span>
        {expanded && <button type="button" autoFocus aria-label="Fermer le menu" className="dash-icon ml-auto" onClick={() => setMobile(false)}><X size={20} aria-hidden="true" /></button>}
      </div>
      {expanded && <p className="mb-4 w-fit rounded-full border border-white/25 px-3 py-2 font-mono-ui text-xs">{role}</p>}
      <button className={`${expanded ? "mb-3" : "mx-2"} flex min-h-11 shrink-0 items-center gap-3 overflow-hidden rounded-full bg-[#C6D8FF] px-3 text-[#0E0E0E]`} onClick={() => { setMobile(false); setQuick(true); }} aria-label="Création rapide">
        <Plus className="size-5 shrink-0" aria-hidden="true" /><span className={expanded ? "whitespace-nowrap" : "dash-reveal whitespace-nowrap"}>Création rapide</span>
      </button>
      <nav aria-label="Modules de gestion" className="dash-rail-nav flex-1 px-2">
        {navigation.map((item) => { const Icon = icons[item.section]; return <button key={item.section} title={item.label} aria-current={section === item.section ? "page" : undefined}
          onClick={(event) => { onNavigate(item.section); setMobile(false); if (event.detail) event.currentTarget.blur(); }} className={`flex min-h-11 w-full items-center gap-3 overflow-hidden rounded-lg px-3 text-left text-sm ${section === item.section ? "bg-[#C6D8FF] text-[#0E0E0E]" : "hover:bg-white/10"}`}>
          <Icon className="size-5 shrink-0" aria-hidden="true" /><span className={`${expanded ? "flex-1" : "dash-reveal dash-rail-label"} flex min-w-0 items-center justify-between gap-2 whitespace-nowrap`}>{item.label}{item.count !== undefined && <span className="font-mono-ui text-xs">{item.count}</span>}</span>
        </button>; })}
      </nav>
      <div className={`${expanded ? "mt-1 py-1.5" : ""} shrink-0 border-t border-white/20 px-2`}>
        <p className={`${expanded ? "" : "dash-reveal"} whitespace-nowrap px-3 font-mono-ui text-xs`}>{role}</p>
        <Link href="/" className="flex min-h-11 items-center gap-3 overflow-hidden px-3 text-sm" title="Voir la vitrine"><ExternalLink className="size-5 shrink-0" aria-hidden="true" /><span className={expanded ? "whitespace-nowrap" : "dash-reveal whitespace-nowrap"}>Voir la vitrine</span></Link>
        <button onClick={logout} disabled={leaving} className="flex min-h-11 w-full items-center gap-3 overflow-hidden px-3 text-sm" title="Déconnexion"><LogOut className="size-5 shrink-0" aria-hidden="true" /><span className={expanded ? "" : "dash-reveal"}>Déconnexion</span></button>
      </div>
    </>;
  }
  return <div className="dashboard-ui min-h-dvh bg-[#F4F3EF] text-[#0E0E0E]">
    <a href="#dashboard-content" className="public-skip-link">Aller au contenu</a>
    <aside className="dash-sidebar group/rail fixed top-3 bottom-3 left-3 z-50 hidden flex-col justify-between overflow-hidden rounded-2xl bg-[#0E0E0E] text-[#F4F3EF] shadow-2xl motion-reduce:transition-none md:flex">{links(false)}</aside>
    <header className="sticky top-0 z-40 border-b border-[#0E0E0E]/10 bg-[#F4F3EF] md:hidden">
      <div className="flex min-h-14 items-center justify-between gap-2 px-3">
        <div className="flex min-w-0 items-center gap-2">
          <button ref={menuButton} type="button" aria-label="Ouvrir le menu" aria-haspopup="dialog" aria-expanded={mobile} aria-controls={mobile ? "dashboard-mobile-menu" : undefined} className="dash-icon min-h-[44px] min-w-[44px]" onClick={() => setMobile(true)}><Menu size={22} aria-hidden="true" /></button>
          <span className="whitespace-nowrap font-display text-xl">IFT<span className="sr-only">-TRAME</span></span>
        </div>
        <div className="flex items-center gap-1">
          <button type="button" aria-label={mobileSearch ? "Fermer la recherche" : "Ouvrir la recherche"} aria-expanded={mobileSearch} className="dash-icon min-h-[44px] min-w-[44px]" onClick={() => setMobileSearch(!mobileSearch)}><Search size={20} aria-hidden="true" /></button>
          {guide}
          <details className="relative"><summary className="dash-icon relative min-h-[44px] min-w-[44px] cursor-pointer rounded-full border border-[#0E0E0E]/15 bg-white" aria-label={`Alertes : ${alerts.length}`}><Bell size={20} aria-hidden="true" />{alerts.length > 0 && <span className="absolute -top-1 -right-1 rounded-full bg-[#1E4D6B] px-1.5 text-[10px] text-[#F4F3EF]">{alerts.length}</span>}</summary>
            <div className="dash-popover"><h2 className="font-semibold">Alertes</h2>{alerts.length ? alerts.map((alert) => <p key={alert} className="mt-3 text-sm">{alert}</p>) : <p className="mt-3 text-sm">Aucune alerte.</p>}</div>
          </details>
          <button aria-label="Mon profil et le menu" className="dash-icon min-h-[44px] min-w-[44px]" onClick={() => setMobile(true)}><UserAvatar person={data.actor} /></button>
        </div>
      </div>
      {mobileSearch && <div className="flex items-center gap-2 px-3 pb-3">
        <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-full border border-[#0E0E0E]/15 bg-white px-3.5"><Search size={16} className="shrink-0" aria-hidden="true" /><span className="sr-only">Recherche globale</span>
          <input ref={mobileSearchInput} type="search" value={search} onChange={(event) => onSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Escape") setMobileSearch(false); }} placeholder="Rechercher..." enterKeyHint="search" className="h-11 w-full min-w-0 bg-transparent text-base" /></label>
        <button type="button" aria-label="Fermer la recherche" className="dash-icon min-h-[44px] min-w-[44px]" onClick={() => setMobileSearch(false)}><X size={20} aria-hidden="true" /></button>
      </div>}
    </header>
    {mobile && <dialog ref={mobileDialog} id="dashboard-mobile-menu" aria-label="Navigation IFT-TRAME" className="dashboard-ui dash-mobile-menu fixed inset-0 z-50 m-0 h-dvh max-h-none w-full max-w-none border-0 bg-transparent p-0 md:hidden" onCancel={(event) => { event.preventDefault(); setMobile(false); }} onClick={(event) => { if (event.target === event.currentTarget) setMobile(false); }}>
      <div className="dash-mobile-panel flex h-full w-[280px] max-w-[82vw] flex-col justify-between bg-[#0E0E0E] p-5 text-[#F4F3EF] shadow-2xl">{links(true)}</div>
    </dialog>}
    <div className="min-w-0 md:pl-[88px]">
      <div className="flex min-h-14 flex-wrap items-center gap-3 border-b border-[#0E0E0E]/10 px-4 py-2 max-md:hidden sm:px-8">
        <label className="flex h-9 min-w-0 max-w-xs flex-1 items-center gap-2 rounded-full border border-[#0E0E0E]/15 bg-white px-3.5 sm:max-w-sm"><Search size={16} className="shrink-0" aria-hidden="true" /><span className="sr-only">Recherche globale</span>
          <input type="search" value={search} onChange={(event) => onSearch(event.target.value)} placeholder="Rechercher…" className="h-9 w-full min-w-0 bg-transparent text-sm" /></label>
        <div className="ml-auto flex items-center gap-3">
          {guide}
          <details className="relative"><summary className="dash-icon relative cursor-pointer rounded-full border border-[#0E0E0E]/15 bg-white" aria-label={`Alertes : ${alerts.length}`}><Bell size={20} aria-hidden="true" />{alerts.length > 0 && <span className="absolute -top-1 -right-1 rounded-full bg-[#1E4D6B] px-1.5 text-[10px] text-[#F4F3EF]">{alerts.length}</span>}</summary>
            <div className="dash-popover"><h2 className="font-semibold">Alertes</h2>{alerts.length ? alerts.map((alert) => <p key={alert} className="mt-3 text-sm">{alert}</p>) : <p className="mt-3 text-sm">Aucune alerte.</p>}</div>
          </details>
          <details className="relative hidden md:block"><summary className="dash-icon cursor-pointer rounded-full" aria-label="Mon profil"><UserAvatar person={data.actor} /></summary>
            <div className="dash-popover space-y-3"><p className="font-mono-ui text-xs">{role}</p><p>{data.actor.name}</p><p className="break-all text-sm">{data.actor.email}</p>
              {!admin && <p className="text-sm">{data.communities.find((item) => item.id === data.actor.communityId)?.name}</p>}
              <button onClick={logout} disabled={leaving} className="dash-button">Se déconnecter</button></div>
          </details>
        </div>
      </div>
      {logoutError && <p role="alert" className="px-4 py-3">{logoutError}</p>}
      <main id="dashboard-content" className="mx-auto max-w-[1600px] px-4 pt-7 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-8 md:py-10">{children}</main>
    </div>
    {quick && <PublicDialog title="Création rapide" onClose={() => setQuick(false)}><div className="flex flex-wrap gap-3">{(["event", "report", ...(admin ? ["convention" as const] : [])] as const).map((kind) => <button key={kind} className="dash-button" onClick={() => { setQuick(false); onCreate(kind); }}>{kind === "event" ? "Événement" : kind === "report" ? "Compte rendu" : "Convention"}</button>)}</div></PublicDialog>}
  </div>;
}

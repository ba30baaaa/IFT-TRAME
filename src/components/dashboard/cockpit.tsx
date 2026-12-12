"use client";

import { useEffect, useRef, useState } from "react";
import type { DashboardData } from "@/server/queries/dashboard";
import type { DashboardSection } from "@/lib/validations/dashboard";
import { exportImpact } from "@/server/actions/impact-export";
import { labels, type FormKind } from "./form-contracts";
import { KpiStrip, formatDate } from "./cockpit-charts";
import { AgentConversationDrawer, type AgentKind } from "./agent-drawer";
import { AgentComposer, type AgentAttachment } from "./agent-composer";
import { useAgentConversation } from "./use-agent-conversation";

export { formatDate };

export function Cockpit({ data, onCreate, onNavigate, onOpenEntity, onAgentDrawerOpenChange }: {
  data: DashboardData; onCreate: (kind: FormKind) => void; onNavigate: (section: DashboardSection) => void;
  onOpenEntity?: (section: DashboardSection, id: string) => void;
  onAgentDrawerOpenChange?: (open: boolean) => void;
}) {
  const admin = !!data.restricted;
  const [exportMessage, setExportMessage] = useState("");
  const [exporting, setExporting] = useState(false);
  const exportLock = useRef(false);
  const [agent, setAgent] = useState<AgentKind>("memory");
  const [attached, setAttached] = useState<AgentAttachment[]>([]);
  const [query, setQuery] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { turns, pending, send } = useAgentConversation();
  const [sessionAttached, setSessionAttached] = useState<AgentAttachment[]>([]);

  const total = data.kpis.totalParticipants;
  const youth = data.kpis.ageUnder18Count + data.kpis.age18To25Count;
  const youthPct = total ? Math.round(youth / total * 100) : 0;
  const activeCommunities = data.communities.filter((item) => item.partnershipStatus === "active").length;
  const conventions = data.restricted?.conventions ?? [];
  const activeConventions = conventions.filter((item) => item.effectiveStatus === "active").length;
  const conventionAlert = conventions.filter((item) => item.hasRenewalAlert || item.effectiveStatus === "a_renouveler").length;
  const missingEvents = data.events.filter((event) => event.status === "termine" && !data.reports.some((report) => report.eventId === event.id));
  const awaitingValidation = data.reports.filter((report) => !report.isValidatedByIft).length;
  const nextEvent = data.events.filter((event) => event.startDate > new Date() && ["planifie", "confirme"].includes(event.status))
    .sort((a, b) => a.startDate.getTime() - b.startDate.getTime())[0];
  const upcomingEvents = data.events.filter((event) => event.startDate > new Date() && ["planifie", "confirme"].includes(event.status))
    .sort((a, b) => a.startDate.getTime() - b.startDate.getTime()).slice(0, 3);
  const reportByEvent = new Map(data.reports.map((report) => [report.eventId, report]));
  const awaitingReports = data.reports.filter((report) => !report.isValidatedByIft).slice(0, 2);
  const deadlineConventions = conventions.filter((item) => item.hasRenewalAlert || item.effectiveStatus === "a_renouveler")
    .sort((a, b) => a.daysRemaining - b.daysRemaining).slice(0, 2);
  const recentAudit = data.restricted?.audit.slice(0, 3) ?? [];
  const followUpEvents = data.events.filter((event) => event.status === "termine" && (!reportByEvent.has(event.id) || !reportByEvent.get(event.id)?.isValidatedByIft))
    .sort((a, b) => b.startDate.getTime() - a.startDate.getTime()).slice(0, 3);
  const myCommunity = data.communities[0];
  const communityName = (id: string) => data.communities.find((item) => item.id === id)?.name ?? "Communauté";

  useEffect(() => { onAgentDrawerOpenChange?.(drawerOpen); }, [drawerOpen, onAgentDrawerOpenChange]);

  async function download() {
    if (exportLock.current) return;
    exportLock.current = true; setExporting(true); setExportMessage("Préparation de l’export…");
    try {
      const response = await exportImpact();
      if (!response.ok) { setExportMessage(response.error.message); return; }
      const url = URL.createObjectURL(new Blob(["\ufeff", response.data], { type: "text/csv;charset=utf-8" }));
      const link = document.createElement("a"); link.href = url; link.download = "ift-impact-jeunesse.csv"; link.click(); URL.revokeObjectURL(url);
      setExportMessage("Export préparé.");
    } catch { setExportMessage("Export indisponible. Réessayez."); }
    finally { exportLock.current = false; setExporting(false); }
  }

  const choices: AgentAttachment[] | undefined = data.restricted ? [...data.restricted.conventions.map((item) => ({ type: "convention" as const, id: item.id, title: item.title })), ...data.communities.map((item) => ({ type: "community" as const, id: item.id, title: item.name })), ...data.reports.filter((item) => item.isValidatedByIft).map((item) => ({ type: "report" as const, id: item.id, title: data.events.find((event) => event.id === item.eventId)?.title ?? "Compte rendu validé" }))] : undefined;
  async function ask(text: string, sources: AgentAttachment[] = []) {
    if (!text.trim()) return;
    setDrawerOpen(true);
    await send(agent, text, sources);
  }
  const go = (target: DashboardSection, id?: string) => { if (id && onOpenEntity) onOpenEntity(target, id); else onNavigate(target); };

  const pill = "inline-flex min-h-[44px] items-center rounded-full border border-[#0E0E0E]/15 bg-white px-3 py-1.5 text-xs font-medium text-[#1E4D6B]";

  return <div className="pt-7 sm:pt-8 md:pt-4">
    <KpiStrip data={data} onExport={download} exporting={exporting}
      derived={{ youthPct, activeCommunities, conventionAlert, activeConventions, missingCount: missingEvents.length, missingEvents }} />
    {exportMessage && <p role="status" className="mt-2 text-sm">{exportMessage}</p>}

    <section className="mx-auto my-14 max-w-2xl px-4 sm:px-6" aria-label={admin ? "Question aux Agents IA" : "Suivi de ma communauté"}>
      <p className="mb-5 text-center text-lg font-semibold tracking-tight text-[#0E0E0E] sm:text-2xl">Qu’allons-nous faire aujourd’hui ?</p>
      {admin ? <AgentComposer agent={agent} onAgentChange={setAgent} query={query} onQueryChange={setQuery} attached={attached} onAttachedChange={setAttached} choices={choices} onAddDocument={() => onCreate("document")} pending={pending} placeholder="Poser une question aux données IFT..." onSubmit={() => { setSessionAttached(attached); void ask(query, attached); setQuery(""); setAttached([]); }} /> : <div className="rounded-2xl border border-[#0E0E0E]/15 bg-white p-5 shadow-sm">
        <p className="text-sm text-[#0E0E0E]/75">{nextEvent ? <>Prochain événement : <strong className="font-semibold text-[#0E0E0E]">{nextEvent.title}</strong> · {formatDate(nextEvent.startDate)} · {nextEvent.venue}</> : "Aucun événement à venir."}</p>
        <p className="mt-1 text-sm text-[#0E0E0E]/75">{missingEvents.length ? `${missingEvents.length} bilan(s) en attente de saisie.` : "Aucun bilan en attente."}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className="dash-primary" onClick={() => onNavigate("reports")}>Comptes rendus →</button>
          {missingEvents.length > 0 && <button type="button" className="dash-button" onClick={() => onCreate("report")}>Saisir un bilan</button>}
        </div>
      </div>}
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {admin && awaitingValidation > 0 && <button type="button" className={pill} onClick={() => onNavigate("reports")}>{awaitingValidation} bilans à valider</button>}
        {admin && conventionAlert > 0 && <button type="button" className={pill} onClick={() => onNavigate("conventions")}>{conventionAlert} conventions à échéance</button>}
        {!admin && missingEvents.length > 0 && <button type="button" className={pill} onClick={() => onNavigate("reports")}>{missingEvents.length} bilans à soumettre</button>}
      </div>
    </section>

    <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
      <section className="min-w-0 rounded-2xl border border-[#0E0E0E]/12 bg-white p-5" aria-label="Prochains événements">
        <h2 className="text-sm font-semibold">Prochains événements</h2>
        {upcomingEvents.length ? <ul className="mt-3 space-y-2.5">{upcomingEvents.map((event) => <li key={event.id}>
          <button type="button" onClick={() => go("events", event.id)} className="flex min-h-[44px] w-full flex-col justify-center rounded-lg text-left focus-visible:outline-2 focus-visible:outline-[#1E4D6B]">
            <span className="block text-sm font-medium">{event.title}</span>
            <span className="mt-0.5 block text-xs text-[#0E0E0E]/65">{formatDate(event.startDate)}{admin ? ` · ${communityName(event.communityId)}` : ""} · {event.venue}</span>
          </button>
        </li>)}</ul> : <p className="mt-3 text-sm text-[#0E0E0E]/70">Aucun événement à venir.</p>}
      </section>

      {admin ? <section className="min-w-0 rounded-2xl border border-[#0E0E0E]/12 bg-white p-5" aria-label="À valider et échéances">
        <h2 className="text-sm font-semibold">À valider &amp; Échéances</h2>
        {awaitingReports.length > 0 || deadlineConventions.length > 0 ? <>
          {awaitingReports.length > 0 && <div className="mt-3">
            <p className="text-xs font-medium text-[#0E0E0E]/60">Bilans en attente de validation ({awaitingValidation})</p>
            <ul className="mt-1.5 space-y-1 text-sm">{awaitingReports.map((report) => <li key={report.id}><button type="button" onClick={() => go("reports", report.id)} className="inline-flex min-h-[44px] w-full items-center rounded-lg text-left focus-visible:outline-2 focus-visible:outline-[#1E4D6B]"><span className="truncate">{data.events.find((event) => event.id === report.eventId)?.title ?? "Compte rendu"}</span></button></li>)}</ul>
            <button type="button" onClick={() => onNavigate("reports")} className="mt-2 inline-flex min-h-[44px] items-center text-sm font-medium text-[#1E4D6B] underline underline-offset-4">Comptes rendus →</button>
          </div>}
          {deadlineConventions.length > 0 && <div className="mt-4">
            <p className="text-xs font-medium text-[#0E0E0E]/60">Conventions à échéance ({conventionAlert})</p>
            <ul className="mt-1.5 space-y-1 text-sm">{deadlineConventions.map((item) => <li key={item.id}><button type="button" onClick={() => go("conventions", item.id)} className="inline-flex min-h-[44px] w-full items-center rounded-lg text-left focus-visible:outline-2 focus-visible:outline-[#1E4D6B]"><span className="truncate">{item.title} · {item.daysRemaining < 0 ? "échue" : `J-${item.daysRemaining}`}</span></button></li>)}</ul>
            <button type="button" onClick={() => onNavigate("conventions")} className="mt-2 inline-flex min-h-[44px] items-center text-sm font-medium text-[#1E4D6B] underline underline-offset-4">Conventions →</button>
          </div>}
        </> : <p className="mt-3 text-sm text-[#0E0E0E]/70">Aucune validation en attente, aucune échéance proche.</p>}
      </section> : <section className="min-w-0 rounded-2xl border border-[#0E0E0E]/12 bg-white p-5" aria-label="Bilans à suivre">
        <h2 className="text-sm font-semibold">Bilans à suivre</h2>
        {followUpEvents.length ? <>
          <ul className="mt-3 space-y-2.5">{followUpEvents.map((event) => <li key={event.id}>
            <button type="button" onClick={() => go("reports", reportByEvent.get(event.id)?.id ?? event.id)} className="flex min-h-[44px] w-full flex-col justify-center rounded-lg text-left focus-visible:outline-2 focus-visible:outline-[#1E4D6B]">
              <span className="block text-sm font-medium">{event.title}</span>
              <span className="mt-0.5 block text-xs text-[#0E0E0E]/65">{formatDate(event.startDate)} · {reportByEvent.has(event.id) ? "Bilan en attente de validation" : "Sans bilan"}</span>
            </button>
          </li>)}</ul>
          <button type="button" onClick={() => onNavigate("reports")} className="mt-3 inline-flex min-h-[44px] items-center text-sm font-medium text-[#1E4D6B] underline underline-offset-4">Comptes rendus →</button>
        </> : <p className="mt-3 text-sm text-[#0E0E0E]/70">Tous les bilans sont transmis et validés.</p>}
      </section>}

      {admin ? <section className="min-w-0 rounded-2xl border border-[#0E0E0E]/12 bg-white p-5" aria-label="Activité récente">
        <h2 className="text-sm font-semibold">Activité récente</h2>
        {recentAudit.length ? <ul className="mt-3 space-y-2.5">{recentAudit.map((log) => <li key={log.id}>
          <span className="block text-sm">{log.action.replaceAll("_", " ")} · {log.entityType}</span>
          <span className="mt-0.5 block text-xs text-[#0E0E0E]/65">{formatDate(log.createdAt)}</span>
        </li>)}</ul> : <p className="mt-3 text-sm text-[#0E0E0E]/70">Aucune activité récente.</p>}
        <button type="button" onClick={() => onNavigate("audit")} className="mt-3 inline-flex min-h-[44px] items-center text-sm font-medium text-[#1E4D6B] underline underline-offset-4">Journal d’audit →</button>
      </section> : <section className="min-w-0 rounded-2xl border border-[#0E0E0E]/12 bg-white p-5" aria-label="Ma communauté">
        <h2 className="text-sm font-semibold">Ma communauté</h2>
        {myCommunity ? <>
          <p className="mt-3 text-sm font-medium">{myCommunity.name}</p>
          <p className="mt-1 text-sm text-[#0E0E0E]/70">Statut : {labels[myCommunity.partnershipStatus] ?? myCommunity.partnershipStatus}</p>
          <p className="mt-1 text-sm text-[#0E0E0E]/70">Référent : {myCommunity.referentName}</p>
          <button type="button" onClick={() => go("communities", myCommunity.id)} className="mt-3 inline-flex min-h-[44px] items-center text-sm font-medium text-[#1E4D6B] underline underline-offset-4">Ma fiche →</button>
        </> : <p className="mt-3 text-sm text-[#0E0E0E]/70">Aucune communauté rattachée.</p>}
      </section>}
    </div>

    {drawerOpen && <AgentConversationDrawer agent={agent} turns={turns} pending={pending} attached={sessionAttached} onAttachedChange={setSessionAttached}
      onAsk={(text) => void ask(text, sessionAttached)} onClose={() => { setDrawerOpen(false); setSessionAttached([]); }}
      onOpenFull={() => { setDrawerOpen(false); setSessionAttached([]); onNavigate("agents"); }} />}
  </div>;
}

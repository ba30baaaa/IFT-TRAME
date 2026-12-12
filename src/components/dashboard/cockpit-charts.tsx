"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import type { DashboardData } from "@/server/queries/dashboard";

export const formatDate = (date: Date) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeZone: "Africa/Lome" }).format(date);

type KpiKind = "participations" | "jeunes" | "communautes" | "conventions" | "bilans";
type Point = { label: string; value: number };
type MonthRange = "actifs" | "3" | "12";

const formatNumber = (value: number) => new Intl.NumberFormat("fr-FR").format(Math.round(value));
const anchors = [
  "lg:left-0",
  "lg:left-1/2 lg:-translate-x-1/2",
  "lg:left-1/2 lg:-translate-x-1/2",
  "lg:right-0",
];

function Sparkline({ points }: { points: Point[] }) {
  const values = points.map((point) => point.value);
  const max = Math.max(1, ...values);
  const width = 72, height = 24;
  const coords = values.map((value, index) => `${values.length === 1 ? width / 2 : index * (width / (values.length - 1))},${height - 2 - (value / max) * (height - 5)}`).join(" ");
  return <svg viewBox={`0 0 ${width} ${height}`} className="h-6 w-[72px] shrink-0" aria-hidden="true" preserveAspectRatio="none">
    <polyline points={coords} fill="none" stroke="#1E4D6B" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
  </svg>;
}

function AreaChart({ points }: { points: Point[] }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const width = 560, height = 180, padX = 28, padTop = 18, padBottom = 28;
  const max = Math.max(1, ...points.map((point) => point.value));
  const x = (index: number) => padX + (points.length === 1 ? (width - padX * 2) / 2 : index * ((width - padX * 2) / (points.length - 1)));
  const y = (value: number) => padTop + (1 - value / max) * (height - padTop - padBottom);
  const line = points.map((point, index) => `${index === 0 ? "M" : "L"}${x(index)},${y(point.value)}`).join(" ");
  const area = `${line} L${x(points.length - 1)},${height - padBottom} L${x(0)},${height - padBottom} Z`;
  const active = hovered !== null ? points[hovered] : points[points.length - 1];
  return <div>
    <p className="mb-2 text-sm" aria-live="polite">{active ? <><span className="font-semibold">{active.label}</span> · {formatNumber(active.value)} participations</> : "Aucune donnée sur la période"}</p>
    {points.length ? <svg viewBox={`0 0 ${width} ${height}`} className="w-full" role="img" aria-label={`Courbe des participations validées : ${points.map((point) => `${point.label} ${point.value}`).join(", ")}`}>
      <path d={area} fill="#C6D8FF" opacity="0.55" />
      <path d={line} fill="none" stroke="#1E4D6B" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {points.map((point, index) => <g key={`${point.label}-${index}`}>
        <circle cx={x(index)} cy={y(point.value)} r={hovered === index ? 6 : 3.5} fill="#1E4D6B" tabIndex={0} role="button" aria-label={`${point.label} : ${point.value}`}
          onMouseEnter={() => setHovered(index)} onFocus={() => setHovered(index)} onMouseLeave={() => setHovered(null)} onBlur={() => setHovered(null)} className="cursor-pointer outline-none" />
        <title>{point.label} : {formatNumber(point.value)}</title>
      </g>)}
      {points.map((point, index) => (points.length <= 6 || index % 3 === 0 || index === points.length - 1) &&
        <text key={point.label} x={x(index)} y={height - 8} textAnchor="middle" fontSize="11" fill="#0E0E0E" opacity="0.65">{point.label}</text>)}
    </svg> : <p className="py-8 text-sm text-[#0E0E0E]/70">Aucun mois actif sur la période.</p>}
  </div>;
}

function Bars({ points, total }: { points: Point[]; total: number }) {
  const max = Math.max(1, ...points.map((point) => point.value));
  return <ul className="space-y-3">{points.map((point) => <li key={point.label}>
    <div className="flex items-baseline justify-between gap-3 text-sm"><span>{point.label}</span><span className="font-mono-ui tabular-nums">{formatNumber(point.value)}{total > 0 && point.value > 0 ? ` · ${Math.round(point.value / total * 100)} %` : ""}</span></div>
    <div aria-hidden="true" className="mt-1 h-2.5 rounded-full bg-[#0E0E0E]/10"><span className="block h-full rounded-full bg-[#1E4D6B]" style={{ width: `${point.value / max * 100}%` }} /></div>
  </li>)}</ul>;
}

export function KpiStrip({ data, derived, onExport, exporting }: {
  data: DashboardData;
  derived: { youthPct: number; activeCommunities: number; conventionAlert: number; activeConventions: number; missingCount: number; missingEvents: DashboardData["events"] };
  onExport?: () => void; exporting?: boolean;
}) {
  const [openKind, setOpenKind] = useState<KpiKind | null>(null);
  const [pinned, setPinned] = useState<KpiKind | null>(null);
  const [range, setRange] = useState<MonthRange>("actifs");
  const zone = useRef<HTMLDivElement>(null);
  const admin = !!data.restricted;
  const total = data.kpis.totalParticipants;
  const youth = data.kpis.ageUnder18Count + data.kpis.age18To25Count;
  const activeMonths = data.monthly.filter((item) => item.total > 0);
  const monthlyPoints: Point[] = (range === "actifs" ? (activeMonths.length ? activeMonths : data.monthly.slice(-3)) : range === "3" ? data.monthly.slice(-3) : data.monthly)
    .map((item) => ({ label: item.month, value: item.total }));
  const closeTimer = useRef<number | undefined>(undefined);
  const cancelClose = useCallback(() => { if (closeTimer.current !== undefined) { window.clearTimeout(closeTimer.current); closeTimer.current = undefined; } }, []);
  const closeAll = useCallback(() => { cancelClose(); setOpenKind(null); setPinned(null); }, [cancelClose]);
  const scheduleClose = (kind: KpiKind) => {
    if (pinned === kind) return;
    cancelClose();
    closeTimer.current = window.setTimeout(() => { setOpenKind((current) => current === kind ? null : current); closeTimer.current = undefined; }, 180);
  };
  useEffect(() => () => cancelClose(), [cancelClose]);
  useEffect(() => {
    if (!openKind) return;
    const onPointer = (event: PointerEvent) => { if (zone.current && !zone.current.contains(event.target as Node)) closeAll(); };
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") closeAll(); };
    document.addEventListener("pointerdown", onPointer, true);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onPointer, true); document.removeEventListener("keydown", onKey); };
  }, [openKind, closeAll]);
  const alertPastille = (count: number) => <span aria-label={`${count} en alerte`} className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-[#1E4D6B] text-[10px] font-semibold text-white">{count}</span>;
  const kpis: { kind: KpiKind; label: string; value: string; extra?: ReactNode }[] = [
    { kind: "participations", label: "Participations validées", value: formatNumber(total), extra: <Sparkline points={activeMonths.map((item) => ({ label: item.month, value: item.total }))} /> },
    { kind: "jeunes", label: "Part Jeunes (< 26 ans)", value: `${derived.youthPct} %`, extra: <span aria-hidden="true" className="inline-block h-2 w-16 shrink-0 rounded-full bg-[#0E0E0E]/10"><span className="block h-full rounded-full bg-[#1E4D6B]" style={{ width: `${derived.youthPct}%` }} /></span> },
    { kind: "communautes", label: "Communautés actives", value: String(derived.activeCommunities), extra: <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-[#1E4D6B]" /> },
    admin
      ? { kind: "conventions" as const, label: "Conventions suivies", value: String(derived.activeConventions), extra: derived.conventionAlert > 0 ? alertPastille(derived.conventionAlert) : undefined }
      : { kind: "bilans" as const, label: "Bilans à soumettre", value: String(derived.missingCount), extra: derived.missingCount > 0 ? alertPastille(derived.missingCount) : undefined },
  ];
  const domains = Object.entries(data.communities.filter((item) => item.partnershipStatus === "active").reduce<Record<string, number>>((acc, item) => ({ ...acc, [item.domain]: (acc[item.domain] ?? 0) + 1 }), {}))
    .map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value).slice(0, 6);
  const detail = openKind && <>
    {openKind === "participations" && <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Période affichée" className="flex flex-wrap gap-1.5">
          {([["actifs", "Mois actifs"], ["3", "3 derniers mois"], ["12", "12 mois"]] as [MonthRange, string][]).map(([value, label]) =>
            <button key={value} type="button" aria-pressed={range === value} onClick={() => setRange(value)} className={`rounded-lg px-2.5 py-1.5 text-xs font-medium max-lg:min-h-[44px] max-lg:px-3.5 ${range === value ? "bg-[#1E4D6B] text-white" : "border border-[#0E0E0E]/15 text-[#0E0E0E]/75"}`}>{label}</button>)}
        </div>
        {onExport && <button type="button" className="dash-button max-lg:min-h-[44px]" disabled={exporting} onClick={onExport}>{exporting ? "Préparation…" : "Exporter la synthèse"}</button>}
      </div>
      <AreaChart key={range} points={monthlyPoints} />
      <p className="mt-3 text-xs text-[#0E0E0E]/65">Périmètre : participations cumulées des bilans validés IFT, par mois d’événement. Une valeur à 0 indique l’absence de participation déclarée, pas nécessairement l’absence d’activité.</p>
    </>}
    {openKind === "jeunes" && <>
      <h3 className="mb-4 text-sm font-semibold">Répartition par tranche d’âge</h3>
      <Bars total={total} points={[
        { label: "Moins de 18 ans", value: data.kpis.ageUnder18Count },
        { label: "18 à 25 ans", value: data.kpis.age18To25Count },
        { label: "26 à 35 ans", value: data.kpis.age26To35Count },
        { label: "Plus de 35 ans", value: data.kpis.ageOver35Count },
      ]} />
      <p className="mt-3 text-xs text-[#0E0E0E]/65">Part Jeunes : {formatNumber(youth)} participations sur {formatNumber(total)} déclarées dans les bilans validés. Âges partiellement renseignés, participations non dédoublonnées.</p>
    </>}
    {openKind === "communautes" && <>
      <h3 className="mb-4 text-sm font-semibold">Communautés actives par domaine</h3>
      {domains.length ? <Bars total={derived.activeCommunities} points={domains} /> : <p className="text-sm text-[#0E0E0E]/70">Aucune communauté active.</p>}
      <p className="mt-3 text-xs text-[#0E0E0E]/65">Périmètre : {derived.activeCommunities} partenariat(s) actif(s) sur {data.communities.length} communauté(s) affichée(s).</p>
    </>}
    {openKind === "conventions" && data.restricted && <>
      <h3 className="mb-4 text-sm font-semibold">Validité des conventions suivies</h3>
      <Bars total={data.restricted.conventions.length} points={[
        { label: "Actives", value: data.restricted.conventions.filter((item) => item.effectiveStatus === "active").length },
        { label: "À renouveler", value: data.restricted.conventions.filter((item) => item.effectiveStatus === "a_renouveler").length },
        { label: "Expirées", value: data.restricted.conventions.filter((item) => item.effectiveStatus === "expiree").length },
        { label: "Brouillons", value: data.restricted.conventions.filter((item) => item.effectiveStatus === "brouillon").length },
      ]} />
      <p className="mt-3 text-xs text-[#0E0E0E]/65">Statuts effectifs à ce jour, échéances incluses. Une convention peut couvrir plusieurs thématiques.</p>
    </>}
    {openKind === "bilans" && <>
      <h3 className="mb-3 text-sm font-semibold">Événements terminés sans bilan</h3>
      {derived.missingEvents.length ? <ul className="space-y-2 text-sm">{derived.missingEvents.slice(0, 6).map((event) => <li key={event.id} className="flex flex-wrap justify-between gap-2"><span>{event.title}</span><time className="text-xs text-[#0E0E0E]/65">{formatDate(event.startDate)}</time></li>)}</ul>
        : <p className="text-sm text-[#0E0E0E]/70">Tous les événements terminés ont un bilan.</p>}
    </>}
  </>;
  return <div ref={zone} className="relative">
    <div className="flex gap-5 overflow-x-auto border-b border-[#0E0E0E]/10 pb-4 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:grid lg:grid-cols-4 lg:gap-6 lg:overflow-visible lg:pb-5" role="group" aria-label="Indicateurs clés">
      {kpis.map((kpi, index) => <div key={kpi.kind} className="relative min-w-[148px] shrink-0 lg:min-w-0" onMouseLeave={() => scheduleClose(kpi.kind)}>
        <button type="button" aria-expanded={openKind === kpi.kind} aria-haspopup="true"
          onMouseEnter={() => { cancelClose(); setOpenKind(kpi.kind); }} onFocus={() => { cancelClose(); setOpenKind(kpi.kind); }}
          onClick={() => { cancelClose(); const pinnedOpen = pinned === kpi.kind && openKind === kpi.kind; setOpenKind(pinnedOpen ? null : kpi.kind); setPinned(pinnedOpen ? null : kpi.kind); }}
          className={`w-full rounded-sm text-left focus-visible:outline-2 focus-visible:outline-[#1E4D6B] ${openKind === kpi.kind ? "max-lg:rounded-xl max-lg:bg-white/80 max-lg:px-2.5 max-lg:py-1.5 max-lg:ring-1 max-lg:ring-[#1E4D6B]/30" : ""}`}>
          <span className="block text-xs text-[#0E0E0E]/60">{kpi.label}</span>
          <span className="mt-1 flex items-center gap-2.5"><span className="text-2xl font-bold text-[#0E0E0E]">{kpi.value}</span>{kpi.extra}</span>
        </button>
        {openKind === kpi.kind && <div className={`absolute top-full z-30 hidden w-[420px] pt-3 lg:block ${anchors[index]}`} role="region" aria-label={`Détail · ${kpi.label}`} onMouseEnter={cancelClose}>
          <div className="rounded-2xl border border-[#0E0E0E]/15 bg-white p-5 shadow-xl">{detail}</div>
        </div>}
      </div>)}
    </div>
    {openKind && <div className="mt-3 w-full max-w-full rounded-2xl border border-[#0E0E0E]/15 bg-white p-5 shadow-xl lg:hidden" role="region" aria-label={`Détail · ${kpis.find((item) => item.kind === openKind)?.label}`}>
      <div className="mb-1 flex justify-end"><button type="button" aria-label="Fermer le graphique" className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full" onClick={closeAll}><X size={20} aria-hidden="true" /></button></div>
      {detail}
    </div>}
  </div>;
}

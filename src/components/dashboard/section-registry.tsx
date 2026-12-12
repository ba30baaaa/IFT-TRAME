"use client";

import { useState } from "react";
import type { DashboardData } from "@/server/queries/dashboard";
import { RegistryDetail, type RegistryRecord } from "./registry-detail";
import { RegistryEditor } from "./registry-editor";
import { RegistryVisual, useRegistryMedia } from "./registry-media";
import { UserAvatar } from "./user-avatar";
import { labels } from "./form-contracts";
import { formatDate } from "./cockpit";
import { sectionKind } from "./registry-contracts";

type Section = keyof typeof sectionKind;
const titles = { communities: "Communautés", reports: "Comptes rendus", conventions: "Conventions" };
function referent(data: DashboardData, id: string) {
  const community = data.communities.find((item) => item.id === id);
  return data.people.find((person) => person.communityId === id && person.role === "responsable_communaute" && person.name === community?.referentName)
    ?? { id: `community-${id}`, name: community?.referentName ?? "Référent non renseigné", role: "responsable_communaute" };
}
function SectionCard({ record, data, onOpen }: { record: RegistryRecord; data: DashboardData; onOpen: () => void }) {
  const { row, kind } = record;
  const keys = record.kind === "community" ? [record.row.coverImageKey, record.row.logoKey] : record.kind === "report" ? [record.row.coverImageKey] : [];
  const media = useRegistryMedia(kind, row.id, keys);
  const event = record.kind === "report" ? data.events.find((item) => item.id === record.row.eventId) : undefined;
  const title = record.kind === "community" ? record.row.name : record.kind === "convention" ? record.row.title : event?.title ?? "Compte rendu";
  const communityId = kind === "community" ? row.id : row.communityId;
  const person = communityId ? referent(data, communityId) : null;
  return <article className="dash-card flex min-w-0 flex-col gap-5 [overflow-wrap:anywhere]">
    {record.kind === "community" && <RegistryVisual url={media.cover ?? media.logo} title={title} />}
    {record.kind === "report" && record.row.coverImageKey && <RegistryVisual url={media.cover} title={title} />}
    <div className="flex flex-wrap items-start justify-between gap-3"><h2 className="min-w-0 flex-1 text-xl font-semibold">{title}</h2><span className="border border-[#0E0E0E]/30 px-2 py-1 text-xs">{record.kind === "community" ? labels[record.row.partnershipStatus] : record.kind === "convention" ? labels[record.row.effectiveStatus] : record.row.isValidatedByIft ? "Validé IFT" : "En attente de validation"}</span></div>
    {record.kind === "community" && <><p className="text-sm">{record.row.domain}</p>{person && <div className="flex items-center gap-3"><UserAvatar person={person} size={36} /><p className="text-sm">{person.name}<span className="block text-xs">Référent principal</span></p></div>}<p className="line-clamp-3 text-sm leading-relaxed">{record.row.description}</p></>}
    {record.kind === "report" && <><p className="text-sm">{event ? formatDate(event.startDate) : "Date non renseignée"}</p>{person && <div className="flex items-center gap-3"><UserAvatar person={person} size={36} /><div className="text-sm"><p>{data.communities.find((item) => item.id === record.row.communityId)?.name}</p><p className="text-xs">{person.name}</p></div></div>}<p className="font-display text-3xl">{record.row.totalParticipants}<span className="ml-2 font-sans text-sm">participations</span></p><p className="line-clamp-3 text-sm leading-relaxed">{record.row.keyOutcomes}</p></>}
    {record.kind === "convention" && <><p className="text-sm">{record.row.partnerName} · {record.row.referenceCode}</p><p className="line-clamp-3 text-sm leading-relaxed">{record.row.description || "Résumé éditorial non renseigné."}</p><p className="text-sm">Du {formatDate(record.row.startDate)} au {formatDate(record.row.endDate)}</p>{record.row.hasRenewalAlert && <p className="border-l-4 border-[#1E4D6B] pl-3 text-sm">{record.row.daysRemaining < 0 ? "Échéance dépassée" : `Échéance dans ${record.row.daysRemaining} jours`} · alerte configurée à {record.row.renewalAlertDays} jours</p>}<p className="text-xs">{record.row.documentKey || record.row.documentUrl ? "Document signé disponible" : "Document signé non renseigné"}</p></>}
    <button className="dash-button mt-auto self-start" onClick={onOpen}>Voir les détails →</button>
  </article>;
}
export function SectionRegistry({ section, data, search, selectedId }: { section: Section; data: DashboardData; search: string; selectedId?: string }) {
  const [status, setStatus] = useState(""), [community, setCommunity] = useState(""), [opened, setOpened] = useState<string | null>(null), [creating, setCreating] = useState(false);
  const admin = data.actor.role === "admin_institut";
  if (section === "conventions" && !admin) return <p>Cette section est réservée à l’Institut.</p>;
  const records: RegistryRecord[] = section === "communities" ? data.communities.map((row) => ({ kind: "community", row })) : section === "reports" ? data.reports.map((row) => ({ kind: "report", row })) : (data.restricted?.conventions ?? []).map((row) => ({ kind: "convention", row }));
  const statusOf = (record: RegistryRecord) => record.kind === "community" ? record.row.partnershipStatus : record.kind === "convention" ? record.row.effectiveStatus : record.row.isValidatedByIft ? "valide" : "attente";
  const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr");
  const filtered = records.filter((record) => {
    const event = record.kind === "report" ? data.events.find((item) => item.id === record.row.eventId) : undefined;
    const text = record.kind === "community" ? `${record.row.name} ${record.row.domain} ${record.row.description}` : record.kind === "convention" ? `${record.row.title} ${record.row.partnerName} ${record.row.referenceCode} ${record.row.description ?? ""}` : `${event?.title ?? ""} ${record.row.keyOutcomes} ${record.row.mainThemes.join(" ")} ${data.communities.find((item) => item.id === record.row.communityId)?.name ?? ""}`;
    return (!selectedId || record.row.id === selectedId) && normalize(text).includes(normalize(search)) && (!status || statusOf(record) === status) && (!community || (record.kind !== "community" && record.row.communityId === community));
  });
  const active = records.find((record) => record.row.id === opened);
  return <div className="min-w-0 space-y-6"><div className="flex flex-wrap items-start justify-between gap-4"><h1 className="font-display text-4xl">{titles[section]}</h1>{(admin || section === "reports") && <button className="dash-primary" onClick={() => setCreating(true)}>Créer {section === "communities" ? "une communauté" : section === "reports" ? "un compte rendu" : "une convention"}</button>}</div>
    {section === "communities" && !admin && <p className="text-sm">Votre fiche est en lecture seule. Contactez l’Institut pour toute correction.</p>}
    <div className="flex flex-wrap gap-3"><label className="min-w-0 flex-1 text-sm">Statut<select className="dash-input mt-2 text-base" value={status} onChange={(event) => setStatus(event.target.value)}><option value="">Tous</option>{[...new Set(records.map(statusOf))].map((value) => <option key={value} value={value}>{value === "valide" ? "Validé IFT" : value === "attente" ? "En attente de validation" : labels[value]}</option>)}</select></label>{admin && section !== "communities" && <label className="min-w-0 flex-1 text-sm">Communauté<select className="dash-input mt-2 text-base" value={community} onChange={(event) => setCommunity(event.target.value)}><option value="">Toutes</option>{data.communities.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}</div>
    <p role="status" className="text-sm">{filtered.length} résultat{filtered.length > 1 ? "s" : ""}</p>{!filtered.length && <p className="dash-card">Aucun élément ne correspond à vos filtres.</p>}
    <div className="grid min-w-0 gap-6 xl:grid-cols-2">{filtered.map((record) => <SectionCard key={record.row.id} record={record} data={data} onOpen={() => setOpened(record.row.id)} />)}</div>
    {active && <RegistryDetail record={active} data={data} onClose={() => setOpened(null)} />}{creating && <RegistryEditor kind={sectionKind[section]} data={data} onClose={() => setCreating(false)} />}
  </div>;
}

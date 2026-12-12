"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { DashboardData } from "@/server/queries/dashboard";
import type { DashboardSection } from "@/lib/validations/dashboard";
import { deleteDashboardEntity } from "@/server/actions/dashboard";
import { validateEventReport } from "@/server/actions/reports";
import { labels, type FormKind } from "./form-contracts";
import { formatDate } from "./cockpit";
import { PublicDialog } from "@/components/public/public-dialog";
import { UserAvatar, communityPerson } from "./user-avatar";
import { EventsRegistry } from "./events-registry";
import { SectionRegistry } from "./section-registry";
import { UsersRegistry } from "./users-registry";

type RegistrySection = Exclude<DashboardSection, "overview" | "agents">;
const titles = { events: "Événements", communities: "Communautés", reports: "Comptes rendus", conventions: "Conventions", users: "Utilisateurs & rôles", audit: "Journal d’audit" };
const kinds = { events: "event", communities: "community", reports: "report", conventions: "convention", users: "user" } as const;
export function Registry({ section, data, search, selectedId, onEdit }: { section: RegistrySection; data: DashboardData; search: string; selectedId?: string; onEdit: (kind: FormKind, row?: Record<string, unknown>) => void }) {
  if (section === "users") return <UsersRegistry data={data} search={search} selectedId={selectedId} />;
  if (section === "communities" || section === "reports" || section === "conventions") return <SectionRegistry key={section} section={section} data={data} search={search} selectedId={selectedId} />;
  return <LegacyRegistry section={section} data={data} search={search} selectedId={selectedId} onEdit={onEdit} />;
}
function LegacyRegistry({ section, data, search, selectedId, onEdit }: { section: RegistrySection; data: DashboardData; search: string; selectedId?: string; onEdit: (kind: FormKind, row?: Record<string, unknown>) => void }) {
  const [status, setStatus] = useState("");
  const category = "";
  const [community, setCommunity] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [deletion, setDeletion] = useState<{ id: string; title: string } | null>(null);
  const router = useRouter();
  const admin = !!data.restricted;
  const communityName = (id: string | null) => data.communities.find((item) => item.id === id)?.name ?? "Sans communauté";
  const rows = section === "events" ? data.events.map((item) => ({ ...item, displayTitle: item.title }))
    : section === "communities" ? data.communities.map((item) => ({ ...item, displayTitle: item.name }))
    : section === "reports" ? data.reports.map((item) => ({ ...item, displayTitle: data.events.find((event) => event.id === item.eventId)?.title ?? item.eventId }))
    : section === "conventions" ? (data.restricted?.conventions ?? []).map((item) => ({ ...item, displayTitle: item.title }))
    : section === "users" ? (data.restricted?.users ?? []).map((item) => ({ ...item, displayTitle: item.name }))
    : (data.restricted?.audit ?? []).map((item) => ({ ...item, displayTitle: `${item.action.replaceAll("_", " ")} · ${item.entityType}` }));
  const records: Record<string, unknown>[] = rows;
  const filtered = records.filter((row) => {
    const text = Object.entries(row).filter(([key]) => !["supportsUrls", "documentUrl"].includes(key)).map(([, value]) => String(value ?? "")).join(" ").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr");
    const query = search.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr");
    return (!selectedId || row.id === selectedId) && text.includes(query)
      && (!status || (section === "audit" ? row.action : section === "reports" ? row.isValidatedByIft ? "valide" : "attente" : row.status ?? row.partnershipStatus ?? row.role) === status)
      && (!category || row.eventType === category) && (!community || row.communityId === community);
  });
  const statuses = [...new Set(records.map((row) => String(section === "audit" ? row.action : section === "reports" ? row.isValidatedByIft ? "valide" : "attente" : row.status ?? row.partnershipStatus ?? row.role ?? "")))].filter(Boolean);
  async function remove() {
    if (!deletion || section === "audit" || section === "users") return;
    setPending(true); setMessage("");
    try {
      const entity = section === "reports" ? "event_report" : kinds[section];
      const response = await deleteDashboardEntity({ entity, id: deletion.id });
      if (!response.ok) setMessage(`${response.error.message} Une communauté liée ou un événement avec bilan ne peut pas être supprimé.`);
      else { setDeletion(null); setMessage("Suppression enregistrée."); router.refresh(); }
    } catch { setMessage("Suppression non confirmée. Réessayez."); } finally { setPending(false); }
  }
  async function validate(id: string) {
    setPending(true);
    try { const response = await validateEventReport(id); setMessage(response.ok ? "Bilan validé ; indicateurs recalculés." : response.error.message); if (response.ok) router.refresh(); }
    catch { setMessage("Validation non confirmée."); } finally { setPending(false); }
  }
  const canEdit = section !== "audit" && (section !== "communities" || admin);
  if (section === "events") return <EventsRegistry data={data} search={search} selectedId={selectedId} />;
  return <div className="space-y-6"><div className="flex flex-wrap items-start justify-between gap-6"><h1 className="font-display text-4xl">{titles[section]}</h1>
    {canEdit && section !== "users" && <button className="dash-primary" onClick={() => onEdit(kinds[section])}>+ {section === "reports" ? "Compte rendu" : section === "communities" ? "Communauté" : section === "conventions" ? "Convention" : "Événement"}</button>}</div>
    {section === "users" && <p className="max-w-prose text-sm">Plusieurs responsables peuvent être rattachés à la même communauté. Chaque responsable reste limité à une communauté. Une modification révoque ses sessions actives.</p>}
    {section === "audit" && <p className="text-sm">300 dernières entrées. Journal en lecture seule, sans secrets ni contenu documentaire.</p>}
    {section === "communities" && !admin && <p className="text-sm">Votre fiche est en lecture seule. Contactez l’Institut pour toute correction.</p>}
    <div className="flex flex-wrap gap-3"><label className="min-w-0 flex-1 text-sm">{section === "audit" ? "Action" : "Statut / rôle"}<select value={status} onChange={(event) => setStatus(event.target.value)} className="dash-input mt-2"><option value="">Tous</option>{statuses.map((item) => <option key={item} value={item}>{item === "valide" ? "Validé" : item === "attente" ? "En attente" : labels[item] ?? item.replaceAll("_", " ")}</option>)}</select></label>
      {admin && ["events", "reports", "users", "conventions"].includes(section) && <label className="min-w-0 flex-1 text-sm">Communauté<select value={community} onChange={(event) => setCommunity(event.target.value)} className="dash-input mt-2"><option value="">Toutes</option>{data.communities.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
    </div>
    <p role="status" className="text-sm">{message || `${filtered.length} résultat${filtered.length > 1 ? "s" : ""}`}</p>
    {!filtered.length && <p className="dash-card">Aucun élément ne correspond à vos filtres.</p>}
    <div className="grid min-w-0 gap-6 xl:grid-cols-2">{filtered.map((row) => {
      const id = String(row.id);
      return <article id={id} key={id} className="dash-card min-w-0 [overflow-wrap:anywhere]">
        <div className="flex flex-wrap items-start justify-between gap-3">{["events", "communities", "audit", "users"].includes(section) && <UserAvatar person={section === "audit" ? data.people.find((person) => person.id === row.actorId) ?? { id: String(row.actorId ?? "systeme"), name: "Acteur archivé", role: String(row.actorRole) } : section === "users" ? { id, name: String(row.name), role: String(row.role) } : communityPerson(data, section === "communities" ? id : String(row.communityId))} size={36} />}<h2 className="min-w-0 flex-1 font-semibold">{String(row.displayTitle)}</h2>
          {(row.status || row.partnershipStatus || row.role) ? <span className="border border-[#0E0E0E]/30 px-2 py-1 font-mono-ui text-xs">{labels[String(row.effectiveStatus ?? row.status ?? row.partnershipStatus ?? row.role)]}</span> : null}</div>
        {section === "communities" && <><p className="mt-3 text-sm">{String(row.domain)} · {String(row.membersCountEstimate)} membres estimés</p><p className="mt-3 text-sm">{String(row.description)}</p><p className="mt-3 text-sm">Référent : {String(row.referentName)}<br />Contact privé : {String(row.referentEmail)}</p><p className="mt-2 text-sm">Contact public : {String(row.publicContactEmail ?? "Non renseigné")}</p></>}
        {section === "reports" && <><p className="mt-3 text-sm">{String(row.totalParticipants)} participations · {String(row.womenCount)} femmes · {Number(row.ageUnder18Count) + Number(row.age18To25Count)} jeunes de moins de 26 ans</p><p className="mt-3 text-sm">{String(row.keyOutcomes)}</p><p className="mt-3 font-mono-ui text-xs">{row.isValidatedByIft ? "Validé par l’IFT" : "Validation IFT en attente"}</p>{admin && !row.isValidatedByIft && <button disabled={pending} className="dash-button mt-4" onClick={() => validate(id)}>Valider le bilan</button>}</>}
        {section === "conventions" && <><p className="mt-3 text-sm">{String(row.referenceCode)} · {String(row.partnerName)}</p><p className="mt-3 text-sm">Du {formatDate(row.startDate as Date)} au {formatDate(row.endDate as Date)}</p>{Boolean(row.hasRenewalAlert) && <p className="mt-3 border-l-4 border-[#1E4D6B] pl-3 text-sm">{Number(row.daysRemaining) < 0 ? "Échéance dépassée" : `Échéance dans ${row.daysRemaining} jours`} · alerte configurée à {String(row.renewalAlertDays)} jours</p>}
          <details className="mt-3"><summary className="min-h-11 cursor-pointer py-3 text-sm">Engagements et périmètre</summary><p className="text-sm leading-relaxed">IFT : {String(row.iftCommitments)}<br />Partenaire : {String(row.partnerCommitments)}<br />Périmètre : {String(row.materialOrFinancialScope)}</p></details></>}
        {section === "users" && <><p className="mt-3 break-all text-sm">{String(row.email)}</p><p className="mt-3 text-sm">{communityName(row.communityId as string | null)}</p></>}
        {section === "audit" && <><p className="mt-3 text-xs">{formatDate(row.createdAt as Date)} · {String(row.actorRole ?? "Système")}</p><p className="mt-3 text-xs">Acteur : {String(row.actorId ?? "Non renseigné")}<br />Entité : {String(row.entityId ?? "Sans identifiant")}</p></>}
        <p className="mt-4 font-mono-ui text-[11px]">ID : {id}</p>
        {canEdit && <div className="mt-5 flex flex-wrap gap-2"><button className="dash-button" onClick={() => onEdit(kinds[section], row)} disabled={section === "users" && id === data.actor.id}>Modifier</button>
          {section !== "users" && <button className="dash-button" onClick={() => setDeletion({ id, title: String(row.displayTitle) })}>Supprimer</button>}</div>}
      </article>;
    })}</div>
    {deletion && <PublicDialog title="Confirmer la suppression" onClose={() => { if (!pending) setDeletion(null); }}><p>Supprimer « {deletion.title} » ? Cette action est définitive et sera journalisée. Les éléments liés peuvent empêcher la suppression.</p><div className="mt-5 flex flex-wrap gap-3"><button className="dash-primary" disabled={pending} onClick={remove}>{pending ? "Suppression…" : "Supprimer définitivement"}</button><button className="dash-button" disabled={pending} onClick={() => setDeletion(null)}>Annuler</button></div>{message && <p role="alert" className="mt-4 text-sm">{message}</p>}</PublicDialog>}
  </div>;
}

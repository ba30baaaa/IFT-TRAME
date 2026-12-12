"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { DashboardData } from "@/server/queries/dashboard";
import { deleteDashboardEntity } from "@/server/actions/dashboard";
import { validateEventReport } from "@/server/actions/reports";
import { archiveCommunity } from "@/server/actions/communities";
import { DashboardDrawer } from "./dashboard-drawer";
import { RegistryEditor } from "./registry-editor";
import { RegistryVisual, useRegistryMedia } from "./registry-media";
import { UserAvatar } from "./user-avatar";
import { labels } from "./form-contracts";
import { formatDate } from "./cockpit";

export type RegistryRecord = { kind: "community"; row: DashboardData["communities"][number] } | { kind: "report"; row: DashboardData["reports"][number] } | { kind: "convention"; row: NonNullable<DashboardData["restricted"]>["conventions"][number] };
export function Narrative({ title, children }: { title: string; children: ReactNode }) {
  return <section className="space-y-2"><h3 className="font-semibold">{title}</h3><div className="whitespace-pre-wrap text-sm leading-relaxed">{children || "Non renseigné"}</div></section>;
}
export function RegistryDetail({ record, data, onClose }: { record: RegistryRecord; data: DashboardData; onClose: () => void }) {
  const { kind, row } = record;
  const [editing, setEditing] = useState(false), [confirm, setConfirm] = useState<"delete" | "archive" | null>(null), [typed, setTyped] = useState("");
  const [pending, setPending] = useState(false), [message, setMessage] = useState("");
  const router = useRouter(), admin = data.actor.role === "admin_institut";
  const permitted = admin || (kind === "report" && data.actor.role === "responsable_communaute" && data.actor.communityId === row.communityId);
  const event = kind === "report" ? data.events.find((item) => item.id === record.row.eventId) : undefined;
  const title = record.kind === "community" ? record.row.name : record.kind === "convention" ? record.row.title : event?.title ?? "Compte rendu";
  const keys = record.kind === "community" ? [record.row.coverImageKey, record.row.logoKey] : record.kind === "report" ? [record.row.coverImageKey, record.row.documentKey] : [record.row.documentKey];
  const media = useRegistryMedia(kind, row.id, keys);
  async function mutate(action: "delete" | "archive" | "validate") {
    if (pending) return;
    setPending(true); setMessage("");
    try {
      const response = action === "validate" ? await validateEventReport(row.id) : action === "archive" ? await archiveCommunity(row.id) : await deleteDashboardEntity({ entity: kind === "report" ? "event_report" : kind, id: row.id });
      if (!response.ok) { setMessage(`${response.error.message}${action === "delete" ? " Les éléments liés peuvent empêcher la suppression." : ""}`); return; }
      setConfirm(null); setTyped(""); router.refresh();
      if (action === "delete") onClose(); else setMessage(action === "archive" ? "Communauté archivée." : "Bilan validé par l’IFT ; indicateurs recalculés.");
    } catch { setMessage("Opération non confirmée. Réessayez."); } finally { setPending(false); }
  }
  if (editing) return <RegistryEditor kind={kind} data={data} row={row} onClose={() => setEditing(false)} />;
  const document = media.document ?? (record.kind === "convention" && /^https?:\/\//i.test(record.row.documentUrl ?? "") ? record.row.documentUrl : null);
  return <DashboardDrawer wide title={title} onClose={() => { if (!pending) onClose(); }}><div className="min-w-0 space-y-7 [overflow-wrap:anywhere]">
    {permitted && <button className="dash-button" onClick={() => setEditing(true)} disabled={pending}>Modifier {kind === "report" ? "le bilan" : kind === "community" ? "la communauté" : "la convention"}</button>}
    {media.error && <p role="alert" className="text-sm">{media.error}</p>}
    {(record.kind === "community" || (record.kind === "report" && record.row.coverImageKey)) && <RegistryVisual url={media.cover} title={title} />}
    {record.kind === "community" && <>
      {record.row.logoKey && <RegistryVisual logo url={media.logo} title={title} />}
      <p className="text-sm">{record.row.domain} · {labels[record.row.partnershipStatus]} · {record.row.membersCountEstimate} membres estimés</p>
      <Narrative title="Présentation">{record.row.description}</Narrative>
      <Narrative title="Contacts publics"><p>Visibilité de la fiche : {record.row.isPublic ? "Publique" : "Interne"}</p><p>Email : {record.row.publicContactEmail ?? "Non renseigné"}</p>{record.row.websiteUrl && <a className="inline-flex min-h-11 items-center underline" href={record.row.websiteUrl} target="_blank" rel="noopener noreferrer">Consulter le site internet</a>}</Narrative>
      <Narrative title="Contacts privés — équipe interne"><p>{record.row.referentName}</p><p>{record.row.referentEmail}</p><p>{record.row.referentPhone ?? "Téléphone non renseigné"}</p></Narrative>
      <section className="space-y-3"><h3 className="font-semibold">Responsables rattachés</h3>{data.people.filter((person) => person.communityId === row.id && person.role === "responsable_communaute").map((person) => <div className="flex items-center gap-3" key={person.id}><UserAvatar person={person} size={36} /><span className="text-sm">{person.name}</span></div>)}{!data.people.some((person) => person.communityId === row.id && person.role === "responsable_communaute") && <p className="text-sm">Aucun compte responsable rattaché.</p>}<p className="text-xs">Contact référent principal de la fiche : {record.row.referentName}.</p></section>
    </>}
    {record.kind === "report" && <>
      <p className="text-sm">{event ? formatDate(event.startDate) : "Date non renseignée"} · {data.communities.find((item) => item.id === record.row.communityId)?.name}</p>
      <p className="font-semibold">{record.row.isValidatedByIft ? "Validé IFT" : "En attente de validation"}</p>
      <dl className="grid grid-cols-1 gap-4 border-y border-[#0E0E0E]/15 py-5 sm:grid-cols-2">{[["Participations", record.row.totalParticipants], ["Femmes", record.row.womenCount], ["Hommes", record.row.menCount], ["Jeunes de moins de 26 ans", record.row.ageUnder18Count + record.row.age18To25Count], ["Moins de 18 ans", record.row.ageUnder18Count], ["18–25 ans", record.row.age18To25Count], ["26–35 ans", record.row.age26To35Count], ["Plus de 35 ans", record.row.ageOver35Count]].map(([label, value]) => <div key={label}><dt className="text-sm">{label}</dt><dd className="font-display text-2xl">{value}</dd></div>)}</dl>
      <Narrative title="Synthèse des acquis">{record.row.keyOutcomes}</Narrative><Narrative title="Thèmes principaux">{record.row.mainThemes.join("\n")}</Narrative><Narrative title="Difficultés rencontrées">{record.row.difficultiesFaced}</Narrative><Narrative title="Recommandations">{record.row.recommendations}</Narrative>
      {admin && !record.row.isValidatedByIft && <section className="space-y-3 border-t border-[#0E0E0E]/15 pt-5"><p className="text-sm">Après lecture, confirmer la validation de ce bilan et son utilisation dans les indicateurs IFT.</p><button className="dash-primary" disabled={pending} onClick={() => mutate("validate")}>Valider le bilan IFT</button></section>}
    </>}
    {record.kind === "convention" && <>
      <p className="text-sm">{record.row.partnerName} · {record.row.referenceCode} · {labels[record.row.effectiveStatus]}</p>
      <Narrative title="Résumé éditorial">{record.row.description}</Narrative><Narrative title="Engagements IFT">{record.row.iftCommitments}</Narrative><Narrative title="Engagements partenaire">{record.row.partnerCommitments}</Narrative><Narrative title="Périmètre matériel et financier">{record.row.materialOrFinancialScope}</Narrative>
      <Narrative title="Dates et délai d’alerte"><p>Signature : {record.row.signedDate ? formatDate(record.row.signedDate) : "Non renseignée"}</p><p>Validité : du {formatDate(record.row.startDate)} au {formatDate(record.row.endDate)}</p><p>Alerte : {record.row.renewalAlertDays} jours avant échéance</p></Narrative>
    </>}
    {(record.kind === "report" || record.kind === "convention") && <section className="space-y-3"><h3 className="font-semibold">{kind === "convention" ? "Document signé" : "Document récapitulatif"}</h3>{document ? <a className="dash-button inline-flex min-h-11 items-center" href={document} target="_blank" rel="noopener noreferrer">Ouvrir le document</a> : <p className="text-sm">{record.row.documentKey ? "Lien en cours de chargement ou indisponible." : "Aucun document associé."}</p>}<p className="text-xs">Le document s’ouvre dans un nouvel onglet ; le téléchargement dépend du lecteur utilisé.</p></section>}
    {message && <p role="status" className="border-l-4 border-[#1E4D6B] p-3 text-sm">{message}</p>}
    {permitted && <section className="space-y-4 border-t-2 border-[#0E0E0E] pt-6"><h3 className="font-semibold">Zone de danger</h3><p className="text-sm">La suppression est définitive et journalisée. Les fichiers sont conservés ; les éléments liés peuvent empêcher la suppression.</p>
      {!confirm ? <div className="flex flex-wrap gap-3">{record.kind === "community" && record.row.partnershipStatus !== "archivee" && <button className="dash-button" disabled={pending} onClick={() => setConfirm("archive")}>Archiver la communauté</button>}<button className="dash-button" disabled={pending} onClick={() => setConfirm("delete")}>Supprimer</button></div>
        : <div className="space-y-4"><label className="block text-sm">Pour confirmer {confirm === "archive" ? "l’archivage" : "la suppression"}, saisissez « {title} ».<input className="dash-input mt-2 text-base" value={typed} autoComplete="off" onChange={(event) => setTyped(event.target.value)} disabled={pending} /></label><div className="flex flex-wrap gap-3"><button className="dash-primary" disabled={pending || typed !== title} onClick={() => mutate(confirm)}>{pending ? "Traitement…" : confirm === "archive" ? "Confirmer l’archivage" : "Supprimer définitivement"}</button><button className="dash-button" disabled={pending} onClick={() => { setConfirm(null); setTyped(""); }}>Annuler</button></div></div>}
    </section>}
  </div></DashboardDrawer>;
}

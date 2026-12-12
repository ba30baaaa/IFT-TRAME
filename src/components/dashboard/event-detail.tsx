"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { DashboardData } from "@/server/queries/dashboard";
import { deleteDashboardEntity } from "@/server/actions/dashboard";
import { DashboardDrawer } from "./dashboard-drawer";
import { EventEditor } from "./event-editor";
import { EventVisual, eventTime, useEventMedia } from "./event-visual";
import { UserAvatar, communityPerson } from "./user-avatar";
import { notionPageUrlSchema } from "@/lib/validations/events";

export function EventDetail({ row, data, onClose }: { row: DashboardData["events"][number]; data: DashboardData; onClose: () => void }) {
  const [editing, setEditing] = useState(false), [confirm, setConfirm] = useState(false), [pending, setPending] = useState(false);
  const [typed, setTyped] = useState(""), [message, setMessage] = useState("");
  const router = useRouter();
  const media = useEventMedia(row.id, row.coverImageUrl, row.flyerUrl);
  const community = data.communities.find((item) => item.id === row.communityId);
  const permitted = data.actor.role === "admin_institut" || (data.actor.role === "responsable_communaute" && data.actor.communityId === row.communityId);
  const notion = notionPageUrlSchema.safeParse(row.notionPageUrl);
  async function remove() {
    if (typed !== row.title || pending) return;
    setPending(true);
    try { const response = await deleteDashboardEntity({ entity: "event", id: row.id });
      if (!response.ok) { setMessage(`${response.error.message} Un événement avec bilan ne peut pas être supprimé.`); return; }
      router.refresh(); onClose();
    } catch { setMessage("Suppression non confirmée. Réessayez."); } finally { setPending(false); }
  }
  if (editing) return <EventEditor data={data} row={row} onClose={() => { setEditing(false); onClose(); }} />;
  return <DashboardDrawer wide title="Détails de l’événement" onClose={() => { if (!pending) onClose(); }}>
    <div className="space-y-6"><EventVisual url={media.cover} community={community?.name ?? "Communauté"} />
      <div className="flex flex-wrap items-start justify-between gap-4"><h3 className="font-display text-3xl">{row.title}</h3>{permitted && <button className="dash-button" onClick={() => setEditing(true)}>Modifier</button>}</div>
      <div className="flex items-center gap-3"><UserAvatar person={communityPerson(data, row.communityId)} /><span>{community?.name}</span></div>
      <p className="text-sm">{new Date(row.startDate).toLocaleDateString("fr-TG", { timeZone: "Africa/Lome", dateStyle: "full" })}<br />{eventTime(row.startDate)} – {eventTime(row.endDate)} · {row.location || row.venue}</p>
      <p className="whitespace-pre-wrap break-words text-sm leading-7">{row.description || "Description à compléter."}</p>
      {media.flyer && <a href={media.flyer} target="_blank" rel="noopener noreferrer" className="dash-button">Télécharger le flyer</a>}
      <section className="space-y-4 rounded-xl border border-[#1E4D6B]/25 bg-[#C6D8FF]/25 p-5"><h3 className="font-display text-2xl">Notes collaboratives & Notion</h3><p className="whitespace-pre-wrap break-words text-sm leading-7">{row.collaborativeNotes || "Ajoutez le conducteur de séance et les besoins techniques via Modifier."}</p><p className="text-xs">Lien Notion disponible · API non configurée</p>{notion.success ? <a className="dash-button" href={notion.data} target="_blank" rel="noopener noreferrer">Ouvrir dans Notion ↗</a> : <p className="text-sm">Collez le lien de la page collaborative dans le mode Modifier.</p>}</section>
      {permitted && <section className="space-y-4 border-t border-[#0E0E0E]/25 pt-6"><h3 className="font-semibold">Zone de suppression</h3><p className="text-sm">Action définitive et journalisée. Les fichiers sont conservés pour éviter de supprimer un document partagé.</p>{!confirm ? <button className="dash-button" onClick={() => setConfirm(true)}>Supprimer l’événement</button> : <div className="space-y-4"><label className="grid gap-2 text-sm">Pour confirmer, recopiez le titre : « {row.title} »<input className="dash-input" value={typed} onChange={(event) => setTyped(event.target.value)} /></label><div className="flex flex-wrap gap-3"><button className="dash-primary" disabled={pending || typed !== row.title} onClick={remove}>{pending ? "Suppression…" : "Supprimer définitivement"}</button><button className="dash-button" disabled={pending} onClick={() => { setConfirm(false); setTyped(""); }}>Annuler</button></div></div>}{message && <p role="alert" className="text-sm">{message}</p>}</section>}
    </div>
  </DashboardDrawer>;
}

"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { DashboardData } from "@/server/queries/dashboard";
import { eventSchema } from "@/lib/validations/events";
import { createEvent, updateEvent } from "@/server/actions/events";
import { DashboardDrawer } from "./dashboard-drawer";
import { EventUpload } from "./event-upload";

type EventRow = DashboardData["events"][number];
export function EventEditor({ data, row, onClose }: { data: DashboardData; row?: EventRow; onClose: () => void }) {
  const [step, setStep] = useState(0), [pending, setPending] = useState(false), [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState("");
  const [cover, setCover] = useState(row?.coverImageUrl ?? null), [flyer, setFlyer] = useState(row?.flyerUrl ?? null);
  const [coverBusy, setCoverBusy] = useState(false), [flyerBusy, setFlyerBusy] = useState(false);
  const router = useRouter();
  const busy = pending || coverBusy || flyerBusy;
  const admin = data.actor.role === "admin_institut";
  const close = () => { if (!busy && (!dirty || window.confirm("Abandonner les modifications non enregistrées ?"))) onClose(); };
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return;
    const form = new FormData(event.currentTarget);
    const text = (key: string) => String(form.get(key) ?? "");
    const title = text("title");
    const parsed = eventSchema.safeParse({ title, slug: row?.slug ?? title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 120),
      communityId: admin ? text("communityId") : data.actor.communityId,
      startDate: new Date(`${text("startDate")}:00Z`), endDate: new Date(`${text("endDate")}:00Z`),
      venue: text("location"), location: text("location"), description: text("description"), eventType: text("eventType"), status: text("status"), isPublic: form.has("isPublic"),
      expectedParticipants: row?.expectedParticipants ?? 0, supportsUrls: row?.supportsUrls ?? [],
      coverImageUrl: cover, flyerUrl: flyer, collaborativeNotes: text("collaborativeNotes"), notionPageUrl: text("notionPageUrl") || null });
    if (!parsed.success) { setMessage(parsed.error.issues.map((issue) => `${issue.path.join(".")} : ${issue.message}`).join(" · ")); return; }
    setPending(true); setMessage("");
    try { const response = row ? await updateEvent(row.id, parsed.data) : await createEvent(parsed.data);
      if (!response.ok) { setMessage(response.error.message); return; }
      router.refresh(); onClose();
    } catch { setMessage("Enregistrement non confirmé. Vos saisies sont conservées."); } finally { setPending(false); }
  }
  const input = (name: string, label: string, value: string, type = "text") => <label className="grid gap-2 text-sm">{label}<input name={name} defaultValue={value} type={type} className="dash-input" /></label>;
  return <DashboardDrawer wide title={row ? "Modifier l’événement" : "Nouvel événement"} onClose={close}>
    <form noValidate onSubmit={submit} onChange={() => setDirty(true)} className="space-y-6">
      <p className="font-mono-ui text-xs">Étape {step + 1} / 4 · { ["L’essentiel", "Contexte & publication", "Visuels & flyer", "Notes collaboratives & Notion"][step]}</p>
      <p className="text-sm">Horaires de Lomé (UTC). Les modifications sont journalisées.</p>
      <fieldset disabled={busy} hidden={step !== 0} className={step !== 0 ? "hidden" : "grid gap-6"}>
        {input("title", "Titre", row?.title ?? "")}
        <label className="grid gap-2 text-sm">Communauté<select name="communityId" disabled={!admin} defaultValue={row?.communityId ?? data.actor.communityId ?? data.communities[0]?.id} className="dash-input">{data.communities.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        {input("startDate", "Début", row ? new Date(row.startDate).toISOString().slice(0, 16) : "", "datetime-local")}
        {input("endDate", "Fin", row ? new Date(row.endDate).toISOString().slice(0, 16) : "", "datetime-local")}
      </fieldset>
      <fieldset disabled={busy} hidden={step !== 1} className={step !== 1 ? "hidden" : "grid gap-6"}>
        {input("location", "Salle / lieu précis à l’IFT Lomé", row?.location ?? row?.venue ?? "Institut français du Togo")}
        <label className="grid gap-2 text-sm">Description complète<textarea name="description" defaultValue={row?.description ?? ""} rows={5} className="dash-input" /></label>
        <div className="grid gap-4 sm:grid-cols-2"><label className="grid gap-2 text-sm">Catégorie<select className="dash-input" name="eventType" defaultValue={row?.eventType ?? "atelier"}>{["atelier", "meetup", "formation", "conference", "hackathon"].map((item) => <option key={item} value={item}>{item === "conference" ? "Conférence" : item}</option>)}</select></label><label className="grid gap-2 text-sm">Statut<select className="dash-input" name="status" defaultValue={row?.status ?? "planifie"}><option value="planifie">Planifié</option><option value="confirme">Confirmé</option><option value="termine">Terminé</option><option value="annule">Annulé</option></select></label></div>
        <label className="flex min-h-11 items-center gap-3 text-sm"><input name="isPublic" type="checkbox" defaultChecked={row?.isPublic} className="size-5 accent-[#1E4D6B]" />Publier sur la vitrine (après confirmation)</label>
      </fieldset>
      <div hidden={step !== 2} className={step !== 2 ? "hidden" : "space-y-6"}><EventUpload label="Visuel de couverture 16:9" image value={cover} onChange={(key) => { setCover(key); setDirty(true); }} onBusy={setCoverBusy} /><EventUpload label="Flyer / affiche" value={flyer} onChange={(key) => { setFlyer(key); setDirty(true); }} onBusy={setFlyerBusy} /></div>
      <fieldset disabled={busy} hidden={step !== 3} className={step !== 3 ? "hidden" : "grid gap-6"}><label className="grid gap-2 text-sm">Notes collaboratives<textarea name="collaborativeNotes" rows={6} defaultValue={row?.collaborativeNotes ?? ""} className="dash-input" /></label>{input("notionPageUrl", "Page collaborative Notion (HTTPS)", row?.notionPageUrl ?? "", "url")}<p className="text-xs">Lien collaboratif disponible. Synchronisation API Notion non configurée.</p></fieldset>
      {message && <p role="alert" className="border-l-4 border-[#1E4D6B] p-3 text-sm">{message}</p>}
      <div className="flex flex-wrap gap-3">{step > 0 && <button type="button" disabled={busy} className="dash-button" onClick={() => setStep(step - 1)}>Précédent</button>}{step < 3 ? <button type="button" disabled={busy} className="dash-primary" onClick={() => setStep(step + 1)}>Continuer</button> : <button disabled={busy} className="dash-primary">{pending ? "Enregistrement…" : "Enregistrer"}</button>}</div>
    </form>
  </DashboardDrawer>;
}

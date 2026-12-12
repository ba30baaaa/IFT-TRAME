"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import type { DashboardData } from "@/server/queries/dashboard";
import { EventDetail } from "./event-detail";
import { EventEditor } from "./event-editor";
import { EventVisual, eventDay, eventTime, useEventMedia } from "./event-visual";
import { UserAvatar, communityPerson } from "./user-avatar";
import { labels } from "./form-contracts";
import { isEventPublished } from "@/lib/publication";

type EventRow = DashboardData["events"][number];
function EventCard({ row, data, now, onOpen }: { row: EventRow; data: DashboardData; now: number; onOpen: () => void }) {
  const media = useEventMedia(row.id, row.coverImageUrl, row.flyerUrl);
  const start = new Date(row.startDate), end = new Date(row.endDate);
  const community = data.communities.find((item) => item.id === row.communityId);
  const ongoing = start.getTime() <= now && end.getTime() > now;
  const today = eventDay(start) === eventDay(new Date(now));
  const banner = row.status === "annule" ? "Annulé" : ongoing ? "En cours" : today && start.getTime() > now ? `Débute dans ${Math.ceil((start.getTime() - now) / 60000)} min` : undefined;
  return <article className="grid min-w-0 gap-5 rounded-xl border border-[#0E0E0E]/15 bg-white p-4 sm:grid-cols-[56px_1fr] lg:grid-cols-[64px_minmax(180px,0.85fr)_minmax(0,1.3fr)] sm:p-5">
    <div className="flex items-center gap-3 sm:block"><span className="font-mono-ui text-xs uppercase">{start.toLocaleDateString("fr-TG", { month: "short", timeZone: "Africa/Lome" }).replace(".", "")}</span><p className="font-display text-4xl">{start.toLocaleDateString("fr-TG", { day: "2-digit", timeZone: "Africa/Lome" })}</p></div>
    <EventVisual url={media.cover} community={community?.name ?? "Communauté"} banner={banner} />
    <div className="min-w-0 space-y-4 sm:col-start-2 lg:col-start-auto"><div className="flex flex-wrap items-start gap-3"><h3 className="min-w-0 flex-1 font-display text-2xl">{row.title}</h3><span className="rounded-full bg-[#C6D8FF]/40 px-3 py-1 font-mono-ui text-xs">{isEventPublished(row, community, now) ? "Publié vitrine" : "Non publié vitrine"}</span></div>
      <div className="flex items-center gap-3 text-sm"><UserAvatar person={communityPerson(data, row.communityId)} size={32} /><span>{community?.name}</span></div>
      <p className="text-sm">{eventTime(start)} – {eventTime(end)} · {row.location || row.venue}</p><p className="line-clamp-3 text-sm leading-6">{row.description || "Description à compléter."}</p><div className="text-right"><button className="dash-button" onClick={onOpen}>Voir les détails →</button></div>
    </div>
  </article>;
}

export function EventsRegistry({ data, search, selectedId }: { data: DashboardData; search: string; selectedId?: string }) {
  const [status, setStatus] = useState(""), [community, setCommunity] = useState(""), [category, setCategory] = useState("");
  const [selected, setSelected] = useState<string | null>(null), [creating, setCreating] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 60000); return () => window.clearInterval(timer); }, []);
  const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const rows = data.events.filter((row) => (!selectedId || row.id === selectedId) && (!status || row.status === status) && (!community || row.communityId === community) && (!category || row.eventType === category) && normalize(`${row.title} ${row.description} ${row.location ?? row.venue} ${data.communities.find((item) => item.id === row.communityId)?.name ?? ""}`).includes(normalize(search)));
  const group = (row: EventRow) => new Date(row.endDate).getTime() <= now || row.status === "termine" ? 2 : eventDay(row.startDate) === eventDay(new Date(now)) || new Date(row.startDate).getTime() <= now ? 0 : 1;
  const active = data.events.find((row) => row.id === selected);
  return <div className="space-y-6"><header className="flex flex-wrap items-start justify-between gap-6"><div><p className="mb-2 text-sm">La programmation de vos communautés</p><h1 className="font-display text-4xl">Événements</h1></div><button className="dash-primary" onClick={() => setCreating(true)}><Plus size={18} aria-hidden="true" />Nouvel événement</button></header>
    <div className="grid gap-4 sm:grid-cols-3"><label className="grid gap-2 text-sm">Statut<select className="dash-input" value={status} onChange={(event) => setStatus(event.target.value)}><option value="">Tous</option>{["planifie", "confirme", "termine", "annule"].map((value) => <option key={value} value={value}>{labels[value]}</option>)}</select></label><label className="grid gap-2 text-sm">Catégorie<select className="dash-input" value={category} onChange={(event) => setCategory(event.target.value)}><option value="">Toutes</option>{["atelier", "meetup", "formation", "conference", "hackathon"].map((value) => <option key={value} value={value}>{labels[value]}</option>)}</select></label>{data.actor.role === "admin_institut" && <label className="grid gap-2 text-sm">Communauté<select className="dash-input" value={community} onChange={(event) => setCommunity(event.target.value)}><option value="">Toutes</option>{data.communities.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}</div>
    {["Aujourd’hui / En cours", "À venir", "Passés"].map((title, index) => { const items = rows.filter((row) => group(row) === index).sort((a, b) => index === 2 ? +new Date(b.startDate) - +new Date(a.startDate) : +new Date(a.startDate) - +new Date(b.startDate)); return <section key={title} className="space-y-4"><h2 className="flex items-center gap-3 font-display text-2xl">{title}<span className="font-mono-ui text-xs">{items.length}</span></h2>{items.length ? items.map((row) => <EventCard key={row.id} row={row} data={data} now={now} onOpen={() => setSelected(row.id)} />) : <p className="rounded-xl border border-dashed border-[#0E0E0E]/20 p-6 text-sm">Aucun événement dans cette période avec vos filtres actuels.</p>}</section>; })}
    {active && <EventDetail key={active.id} row={active} data={data} onClose={() => setSelected(null)} />}{creating && <EventEditor data={data} onClose={() => setCreating(false)} />}
  </div>;
}

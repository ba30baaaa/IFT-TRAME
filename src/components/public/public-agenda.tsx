"use client";

import { useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { PublicDialog } from "./public-dialog";

export type PublicAgendaEvent = {
  id: string; title: string; eventType: string; startDate: string; venue: string; description: string;
};
const categories: Record<string, string> = {
  atelier: "Atelier", meetup: "Rencontre", formation: "Formation", conference: "Conférence", hackathon: "Hackathon",
};
const dateFormatter = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "long", timeStyle: "short", timeZone: "Africa/Lome",
});
const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr-FR");

export function PublicAgenda({ events }: { events: PublicAgendaEvent[] | null }) {
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<PublicAgendaEvent | null>(null);
  const availableCategories = [...new Set(events?.map((event) => event.eventType) ?? [])];
  const filtered = events?.filter((event) => (!category || event.eventType === category)
    && normalize(`${event.title} ${event.description} ${event.venue}`).includes(normalize(search.trim()))) ?? [];

  return (
    <section id="agenda" aria-labelledby="titre-agenda" className="border-y border-[#0E0E0E]">
      <div className="public-container py-14 sm:py-20">
        <h2 id="titre-agenda" className="font-display text-3xl uppercase sm:text-5xl">Agenda culturel</h2>
        <div className="mt-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div role="group" aria-label="Filtrer par catégorie" className="flex flex-wrap gap-2">
            {["", ...availableCategories].map((value) => <button key={value} type="button" aria-pressed={category === value}
              onClick={() => setCategory(value)} className={`min-h-11 border border-[#0E0E0E] px-4 py-2 text-sm active:bg-[#C6D8FF] ${category === value ? "bg-[#0E0E0E] text-[#F4F3EF] active:text-[#0E0E0E]" : "bg-[#F4F3EF] text-[#0E0E0E]"}`}>
              {value ? categories[value] ?? value : "Tout"}
            </button>)}
          </div>
          <label className="flex w-full flex-col gap-2 lg:max-w-xs">
            <span className="text-sm">Rechercher dans l’agenda</span>
            <span className="flex items-center gap-3 border border-[#0E0E0E] px-3">
              <Search size={20} aria-hidden="true" />
              <input type="search" name="recherche-agenda" autoComplete="off" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Titre, lieu, mot-clé…"
                className="min-h-11 w-full min-w-0 bg-transparent text-base" />
            </span>
          </label>
        </div>
        <p role="status" className="mt-6 text-sm">{events === null ? "Programmation momentanément indisponible. Réessayez en actualisant la page."
          : `${filtered.length} événement${filtered.length > 1 ? "s" : ""}`}</p>
        {events !== null && filtered.length === 0 && <p className="mt-4 border border-[#0E0E0E] p-6">{events.length ? "Aucun événement ne correspond à ces filtres." : "La prochaine programmation sera annoncée ici."}</p>}
        <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((event) => <article key={event.id} className="flex min-w-0 flex-col items-start gap-4 border border-[#0E0E0E] bg-[#F4F3EF] p-6 [contain-intrinsic-size:auto_360px] [content-visibility:auto] [overflow-wrap:anywhere]">
            <p className="text-xs tracking-wide uppercase">{categories[event.eventType] ?? event.eventType}</p>
            <h3 className="font-display text-3xl">{event.title}</h3>
            <div className="rounded-[6px] bg-[#1E4D6B] px-3 py-2 text-sm text-[#F4F3EF]">
              <time dateTime={event.startDate}>{dateFormatter.format(new Date(event.startDate))}</time><br />{event.venue}
            </div>
            <p className="line-clamp-3 text-sm leading-relaxed">{event.description}</p>
            <button type="button" aria-haspopup="dialog" onClick={() => setSelected(event)} aria-label={`Détails : ${event.title}`}
              className="mt-auto inline-flex min-h-11 items-center gap-3 border-b border-[#0E0E0E] py-2 text-sm active:opacity-70">Détails <ArrowRight size={18} aria-hidden="true" /></button>
          </article>)}
        </div>
      </div>
      {selected && <PublicDialog title={selected.title} onClose={() => setSelected(null)}>
        <p>{categories[selected.eventType] ?? selected.eventType}</p>
        <p><time dateTime={selected.startDate}>{dateFormatter.format(new Date(selected.startDate))}</time> (heure de Lomé)<br />{selected.venue}</p>
        <p className="whitespace-pre-wrap">{selected.description}</p>
      </PublicDialog>}
    </section>
  );
}

import { Pause, Play, Sparkle } from "lucide-react";

type TickerEvent = { id: string; title: string; venue: string; startDate: Date };
const dateFormatter = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "Africa/Lome" });

export function PublicTicker({ events }: { events: TickerEvent[] | null }) {
  const ticker = events === null ? ["INSTITUT FRANÇAIS DU TOGO • PROGRAMMATION MOMENTANÉMENT INDISPONIBLE"]
    : events.length ? events.map((event) => `${dateFormatter.format(event.startDate)} • ${event.title} — ${event.venue}`)
      : ["INSTITUT FRANÇAIS DU TOGO • PROGRAMMATION CULTURELLE & JEUNESSE • MÉDIATHÈQUE & ESPACES"];
  return <div className="public-marquee relative flex items-center gap-2 overflow-hidden border-y border-[#0E0E0E] bg-[#C6D8FF] py-3.5 md:h-[74px] md:shrink-0">
    <div tabIndex={0} role="region" aria-label="Programmation à venir" className="min-w-0 flex-1 overflow-hidden focus-visible:outline-2 focus-visible:-outline-offset-2">
      <ul className="sr-only" aria-label="Prochains événements confirmés">{ticker.map((text, index) => <li key={events?.[index]?.id ?? index}>{text}</li>)}</ul>
      <div className="marquee-track flex w-max min-w-full font-display text-xl font-normal tracking-wide uppercase sm:text-2xl" aria-hidden="true">
        {[0, 1].map((copy) => <div key={copy} className="flex min-w-[calc(100vw-4rem)] shrink-0 items-center justify-around gap-8 pr-8">
          {ticker.map((text, index) => <span key={index} className="inline-flex shrink-0 items-center gap-8 whitespace-nowrap">{text}<Sparkle size={20} fill="currentColor" strokeWidth={1} /></span>)}
        </div>)}
      </div>
    </div>
    <label className="relative mr-2 flex size-11 shrink-0 cursor-pointer items-center justify-center active:bg-[#0E0E0E]/10">
      <input type="checkbox" name="pause-defilement" className="peer sr-only" aria-label="Mettre en pause le bandeau défilant" />
      <Pause size={18} aria-hidden="true" className="peer-checked:hidden" />
      <Play size={18} aria-hidden="true" className="hidden peer-checked:block" />
      <span className="absolute inset-0 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2" />
    </label>
  </div>;
}

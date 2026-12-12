"use client";

import Image from "next/image";
import { useEffect, useRef, type CSSProperties, type MouseEvent } from "react";
import { ArrowRight } from "lucide-react";

type PublicEvent = { id: string; title: string; venue: string; startDate: Date };
type PublicHeroProps = { events: PublicEvent[] | null; communitiesCount: number | null };

function HeroPhoto({ src, label, frame, aspect, pill, sizes, amplitude, preload = false }: {
  src: string; label: string; frame: string; aspect: string; pill: string; sizes: string; amplitude: number; preload?: boolean;
}) {
  return (
    <figure className={`relative min-w-0 ${frame}`}>
      <div className={`relative bg-[#C6D8FF] ${aspect}`}>
        <Image src={src} alt="" fill sizes={sizes} className="object-cover" preload={preload} loading={preload ? undefined : "eager"} />
      </div>
      <figcaption style={{ "--badge-amplitude": `${amplitude}px` } as CSSProperties}
        className={`absolute max-w-[calc(100%-1rem)] rounded-[6px] bg-[#1E4D6B] font-display leading-[1.2] text-[#F4F3EF] uppercase [overflow-wrap:anywhere] md:rounded-[6px] md:max-w-[calc(100%+0.5rem)] md:px-[0.8rem] md:py-2 md:text-[clamp(0.75rem,1.5vw,1.25rem)] md:transition-transform md:duration-200 md:ease-out md:[transform:translateX(calc(var(--hero-pointer,0)*var(--badge-amplitude)))] motion-reduce:transform-none motion-reduce:transition-none ${pill}`}>{label}</figcaption>
    </figure>
  );
}

export function PublicHero({ events, communitiesCount }: PublicHeroProps) {
  const hero = useRef<HTMLElement>(null);
  useEffect(() => {
    const media = window.matchMedia("(min-width: 768px) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    const reset = () => hero.current?.style.setProperty("--hero-pointer", "0");
    // Un Hero plus haut que l'écran doit rester lisible avant son recouvrement.
    const observer = new ResizeObserver(([entry]) => {
      if (entry) hero.current?.style.setProperty("--hero-height", `${entry.borderBoxSize[0]?.blockSize ?? entry.contentRect.height}px`);
    });
    if (hero.current) observer.observe(hero.current);
    media.addEventListener("change", reset);
    return () => { media.removeEventListener("change", reset); observer.disconnect(); };
  }, []);
  function moveBadges(event: MouseEvent<HTMLElement>) {
    if (!window.matchMedia("(min-width: 768px) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const normalized = Math.max(-1, Math.min(1, ((event.clientX - bounds.left) / bounds.width) * 2 - 1));
    event.currentTarget.style.setProperty("--hero-pointer", String(normalized));
  }
  const nextVenue = events?.[0]?.venue.toLocaleUpperCase("fr-FR") ?? "SAISON 2026";
  const communityLabel = communitiesCount !== null && communitiesCount > 0 ? `${communitiesCount} COMMUNAUTÉS` : "COMMUNAUTÉS IFT";

  return (
    <section ref={hero} aria-labelledby="titre-saison" className="public-hero sticky top-14 z-10 flex flex-col bg-[#F4F3EF] md:top-[68px] md:min-h-[calc(100dvh-68px)]"
      onMouseMove={moveBadges} onMouseLeave={() => hero.current?.style.setProperty("--hero-pointer", "0")}>
      <div className="public-container pt-3 pb-0 md:contents">
        <div className="grid grid-cols-2 items-start gap-3 md:order-1 md:mx-auto md:h-[calc(100dvh-143px-env(safe-area-inset-top,0px))] md:min-h-0 md:w-full md:max-w-[1440px] md:grid-cols-12 md:gap-x-5 md:gap-y-0 md:px-8 md:pt-12 md:pb-0 lg:gap-x-8 lg:px-12">
          <HeroPhoto src="/images/hero/hero-communities.jpg" label={communityLabel}
            amplitude={16} frame="md:col-span-3 md:mt-20 lg:mt-24" aspect="h-[120px] w-full md:h-[max(80px,min(24rem,calc(100dvh-320px)))]" pill="bottom-2 right-2 px-2.5 py-0.5 text-[11px] md:-right-5 md:-bottom-3"
            sizes="(max-width: 767px) 46vw, (max-width: 1279px) 23vw, 300px" />
          <HeroPhoto src="/images/hero/hero-culture.jpg" label={nextVenue}
            amplitude={22} frame="md:col-span-3" aspect="h-[120px] w-full md:aspect-square md:h-auto md:max-h-[calc(100dvh-240px)]" pill="top-2 left-2 px-2.5 py-0.5 text-[11px] md:-top-3.5 md:left-1/2 md:-translate-x-1/2 md:rotate-[8deg]"
            sizes="(max-width: 767px) 46vw, (max-width: 1279px) 23vw, 300px" />
          <HeroPhoto src="/images/hero/hero-youth.jpg" label="#JEUNESSEIFT" preload
            amplitude={14} frame="col-span-2 md:col-span-6 md:h-[calc(100%-2.25rem)] md:self-end" aspect="h-[215px] w-full md:h-full" pill="right-2.5 bottom-2.5 px-3 py-1 text-xs md:right-3 md:bottom-3"
            sizes="(max-width: 767px) 92vw, (max-width: 1279px) 46vw, 640px" />
        </div>
        <div className="mt-6 flex flex-col items-start pb-12 md:order-3 md:mx-auto md:mt-0 md:w-full md:max-w-[1440px] md:gap-7 md:px-8 md:py-8 lg:flex-row lg:items-end lg:justify-between lg:gap-12 lg:px-12">
          <div className="min-w-0 max-w-3xl">
            <h1 id="titre-saison" className="font-display text-[28px] leading-[1.04] font-normal tracking-tight text-balance text-[#0E0E0E] uppercase max-md:text-[32px] max-md:leading-[1.05] sm:text-4xl lg:text-6xl lg:leading-[0.98]">Saison culturelle,<br className="hidden sm:block" /> numérique & jeunesse</h1>
            <p className="mt-3.5 max-w-2xl font-mono-ui text-xs leading-[1.45] tracking-[0.06em] text-[#0E0E0E]/85 uppercase md:mt-5 md:text-sm md:leading-relaxed md:tracking-[0.08em]">
              Institut français du Togo — {events !== null && communitiesCount !== null
                ? `${events.length} événements programmés et ${communitiesCount} communautés actives.`
                : "Programmation et communautés : informations momentanément indisponibles."}
            </p>
          </div>
          <a href="#agenda" className="mt-5 inline-flex min-h-11 shrink-0 items-center gap-2.5 rounded-full bg-[#1E4D6B] px-7 py-3 text-sm font-medium text-[#F4F3EF] transition-colors hover:bg-[#163A52] active:bg-[#163A52] motion-reduce:transition-none sm:text-sm md:mt-0 md:gap-3 md:px-7 md:py-3.5">
            Explorer l’agenda <ArrowRight size={18} aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}

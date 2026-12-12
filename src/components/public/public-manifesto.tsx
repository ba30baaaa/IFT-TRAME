import { Globe2, Handshake, Lightbulb, Rocket, Sparkles } from "lucide-react";

const milestones = [
  ["200+", "Activités culturelles par an"],
  ["370 000", "Ouvrages physiques et numériques"],
  ["96 instituts", "1er réseau culturel mondial dans 161 pays"],
];
const iconClass = "mx-2 inline-block size-8 align-baseline text-[#F4F3EF] sm:size-10";

export function PublicManifesto() {
  return (
    <section aria-labelledby="titre-manifeste" className="border-b border-[#0E0E0E] bg-[#1E4D6B] px-4 py-14 sm:px-8 sm:py-20">
      <h2 id="titre-manifeste" className="mx-auto max-w-5xl font-display text-3xl leading-[1.05] uppercase sm:text-5xl lg:text-6xl">
        <span className="text-[#F4F3EF]">La culture et la langue française </span>
        <span className="text-[#9AB3C5]">en dialogue </span>
        <Handshake aria-hidden="true" className={iconClass} /><Sparkles aria-hidden="true" className={iconClass} />
        <span className="text-[#F4F3EF]"> au service de la création togolaise </span>
        <Globe2 aria-hidden="true" className={iconClass} />
        <span className="text-[#9AB3C5]"> des savoirs </span><Lightbulb aria-hidden="true" className={iconClass} />
        <span className="text-[#F4F3EF]"> et de la jeunesse </span><Rocket aria-hidden="true" className={iconClass} />
      </h2>
      <div className="mx-auto mt-10 max-w-5xl border-t border-[#F4F3EF]/20 pt-8">
        <p className="max-w-3xl text-sm leading-relaxed text-[#F4F3EF]/90 sm:text-base">
          Sous la tutelle du ministère de l’Europe et des Affaires étrangères, du ministère de la Culture et de l’Ambassade de France au Togo, l’Institut français du Togo (IFT) est installé depuis le 8 septembre 2015 au cœur du quartier administratif de Lomé, face au Consulat de France, dans les anciens bâtiments de l’ORSTOM réhabilités par l’architecte Thomas Hus.
        </p>
        <dl className="mt-8 grid grid-cols-1 gap-6 text-[#F4F3EF] sm:grid-cols-3">
          {milestones.map(([value, label]) => <div key={label} className="flex flex-col gap-2">
            <dt className="order-2 font-mono-ui text-xs leading-relaxed tracking-wide uppercase">{label}</dt>
            <dd className="font-display text-4xl uppercase">{value}</dd>
          </div>)}
        </dl>
      </div>
    </section>
  );
}

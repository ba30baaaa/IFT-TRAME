import { BookOpen, Clapperboard, GraduationCap, Languages, Theater, UtensilsCrossed } from "lucide-react";

const spaces = [
  { title: "Culture", icon: Theater, description: "Une grande scène ouverte (scène Jimi Hope) pouvant accueillir jusqu’à 700 personnes pour les concerts, spectacles et festivals." },
  { title: "Médiathèque", icon: BookOpen, description: "20 000 ouvrages physiques et près de 350 000 ressources numériques accessibles via Culturethèque et Cairn." },
  { title: "Cinéma & Conférences", icon: Clapperboard, description: "Une salle de cinéma numérique de 120 places assises et une salle de conférence de 90 places pour projections et débats." },
  { title: "Centre de Langue", icon: Languages, description: "Trois salles numérisées pour les cours de français, d’anglais ou de mina et les examens DELF / DALF, TCF et TEF." },
  { title: "Campus France", icon: GraduationCap, description: "Un espace dédié à l’accompagnement des étudiants togolais dans leurs procédures de mobilité vers l’enseignement supérieur en France." },
  { title: "Restaurant", icon: UtensilsCrossed, description: "Un espace convivial au sein de l’Institut qui revisite les gastronomies d’Afrique et du monde." },
];

export function PublicSpaces() {
  return (
    <section id="espaces" aria-labelledby="titre-espaces" className="public-container py-14 sm:py-20">
      <h2 id="titre-espaces" className="text-center font-display text-3xl uppercase sm:text-5xl">Des espaces au service de la culture</h2>
      <p className="mx-auto mt-3 max-w-2xl text-center font-mono-ui text-xs leading-relaxed tracking-[0.06em] text-[#0E0E0E]/85 uppercase sm:text-sm">
        Concerts, spectacles, cinéma, médiathèque, apprentissage des langues et mobilité étudiante au cœur de l’Institut français du Togo.
      </p>
      <div className="mx-auto mt-10 grid max-w-6xl grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {spaces.map(({ title, icon: Icon, description }) => <article key={title} className="flex min-h-[290px] min-w-0 flex-col justify-between gap-8 rounded-none border border-[#0E0E0E] bg-[#C6D8FF] p-7 sm:p-8">
          <div aria-hidden="true" className="flex h-20 w-24 items-center justify-center border-2 border-[#0E0E0E] bg-white text-[#1E4D6B] shadow-[4px_4px_0_#1E4D6B]">
            <Icon size={52} strokeWidth={2} />
          </div>
          <div><h3 className="mb-2.5 font-display text-3xl">{title}</h3>
            <p className="font-mono-ui text-xs leading-[1.45] tracking-[0.05em] text-[#0E0E0E]/90 uppercase">{description}</p>
          </div>
        </article>)}
      </div>
    </section>
  );
}

"use client";

export default function DashboardError({ reset }: { reset: () => void }) {
  return <main className="dashboard-ui min-h-dvh bg-[#F4F3EF] p-6 text-[#0E0E0E]"><h1 className="font-display text-3xl">Espace momentanément indisponible</h1><p className="my-5">Les données n’ont pas pu être chargées. Aucune information privée n’est affichée.</p><button className="dash-primary" onClick={reset}>Réessayer</button><a href="/ift-trame" className="dash-button ml-3">Retour au portail</a></main>;
}

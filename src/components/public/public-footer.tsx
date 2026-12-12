"use client";

import Link from "next/link";
import { useState } from "react";
import { PublicDialog } from "./public-dialog";

const practical = [
  ["Adresse", "Quartier administratif de Lomé, face au Consulat de France (anciens bâtiments de l’ORSTOM), Lomé — Togo."],
  ["Pôles ouverts au public", "Programmation culturelle, Médiathèque, Centre de langue, Espace Campus France et Restaurant."],
  ["Tutelle institutionnelle", "Ambassade de France au Togo · Ministère de l’Europe et des Affaires étrangères · Ministère de la Culture."],
];

export function PublicFooter() {
  const [privacyOpen, setPrivacyOpen] = useState(false);
  return <>
    <section id="infos" aria-labelledby="titre-infos" className="public-container py-14 sm:py-20">
      <h2 id="titre-infos" className="font-display text-3xl uppercase sm:text-5xl">Venir à l’IFT</h2>
      <div className="mt-8 grid border-t border-l border-[#0E0E0E] md:grid-cols-3">
        {practical.map(([title, text]) => <div key={title} className="min-w-0 border-r border-b border-[#0E0E0E] p-6 sm:p-8">
          <h3 className="mb-4 font-mono-ui text-sm font-bold uppercase">{title}</h3><p className="text-sm leading-relaxed">{text}</p>
        </div>)}
      </div>
    </section>
    <footer className="border-t border-[#0E0E0E] pb-[env(safe-area-inset-bottom)]">
      <div className="public-container flex flex-col gap-5 py-6 md:flex-row md:items-center md:justify-between">
        <p className="flex flex-wrap items-center gap-4 text-xs"><span className="font-display text-3xl">IFT</span> © 2026 Institut Français du Togo</p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <button type="button" onClick={() => setPrivacyOpen(true)} aria-haspopup="dialog" className="min-h-11 underline underline-offset-4 active:opacity-70">Confidentialité & Données</button>
          <button type="button" onClick={() => window.dispatchEvent(new Event("ift:open-cookie-banner"))} className="min-h-11 underline underline-offset-4 active:opacity-70">Gérer mes cookies</button>
          <Link href="/ift-trame" className="inline-flex min-h-11 items-center active:opacity-70">Accès équipe</Link>
        </div>
      </div>
    </footer>
    {privacyOpen && <PublicDialog title="Confidentialité & Données" onClose={() => setPrivacyOpen(false)}>
      <p>L’IFT inscrit la protection des données personnelles dans le cadre de la loi togolaise n° 2019-014 relative à la protection des données à caractère personnel, ainsi que du RGPD selon son applicabilité.</p>
      <p>La vitrine ne demande ni compte ni liste nominative de participants. Elle présente uniquement les informations publiques de programmation. Aucun traceur publicitaire ni outil de mesure d’audience n’est ajouté à cette vitrine.</p>
      <p>Les traitements de l’espace équipe sont réservés aux usages culturels et administratifs autorisés. Les contacts privés, notes internes, conventions et données de communautés non publiques ne sont pas affichés dans l’agenda.</p>
      <p>La minimisation limite les bilans aux statistiques agrégées. Le registre des conventions est strictement réservé à l’administration de l’Institut ; les accès sensibles et les modifications sont journalisés à des fins de traçabilité.</p>
      <p>Seuls les cookies techniques nécessaires, notamment à la sécurité et à l’authentification de l’espace équipe, peuvent être utilisés. Aucun cookie facultatif n’est activé par les boutons du bandeau. Votre choix d’information est enregistré localement sur cet appareil et peut être effacé dans les réglages du navigateur.</p>
      <p>Pour exercer vos droits d’accès et de rectification, adressez votre demande à l’accueil de l’IFT, quartier administratif de Lomé, face au Consulat de France. Ne transmettez pas de données sensibles via les champs de recherche.</p>
      <p className="text-sm">Cette notice ne vaut pas certification juridique. Les durées de conservation, sous-traitants et transferts éventuels de l’espace équipe doivent être précisés par l’IFT avant sa mise en production.</p>
    </PublicDialog>}
  </>;
}

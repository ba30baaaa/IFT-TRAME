import { connection } from "next/server";
import { Suspense } from "react";
import { PublicHeader } from "@/components/public/public-header";
import { PublicHero } from "@/components/public/public-hero";
import { PublicTicker } from "@/components/public/public-ticker";
import { PublicManifesto } from "@/components/public/public-manifesto";
import { PublicSpaces } from "@/components/public/public-spaces";
import { PublicAgenda } from "@/components/public/public-agenda";
import { PublicFooter } from "@/components/public/public-footer";
import { CookieBanner } from "@/components/public/cookie-banner";
import { ShowcaseSkeleton } from "@/components/public/showcase-skeleton";
import { getPublicUpcomingEvents } from "@/server/queries/events";
import { getPublicActiveCommunitiesCount } from "@/server/queries/communities";

async function ConnectedShowcase() {
  // Lecture à la requête : ni programmation périmée au build, ni donnée privée en cache.
  await connection();
  const [events, communities] = await Promise.all([
    getPublicUpcomingEvents({ confirmedOnly: true }), getPublicActiveCommunitiesCount(),
  ]);
  // Projections explicites avant la frontière client : aucune donnée de communauté
  // ni champ interne de l'événement dans le flux React de la vitrine.
  const publicEvents = events.ok ? events.data.map(({ id, title, eventType, startDate, venue, description }) => ({
    id, title, eventType, startDate: startDate.toISOString(), venue, description,
  })) : null;
  const heroEvents = events.ok ? events.data.map(({ id, title, venue, startDate }) => ({ id, title, venue, startDate })) : null;
  return <>
    <PublicHero events={heroEvents} communitiesCount={communities.ok ? communities.data : null} />
    <div className="relative z-20 bg-[#F4F3EF]">
      <PublicTicker events={heroEvents} />
      <PublicManifesto />
      <PublicSpaces />
      <PublicAgenda events={publicEvents} />
      <PublicFooter />
    </div>
    <CookieBanner />
  </>;
}

export default function Home() {
  return (
    <div className="public-site flex min-h-dvh flex-col">
      <a href="#contenu" className="public-skip-link">Aller au contenu</a>
      <PublicHeader />
      <main id="contenu" tabIndex={-1}>
        <Suspense fallback={<ShowcaseSkeleton />}>
          <ConnectedShowcase />
        </Suspense>
      </main>
    </div>
  );
}

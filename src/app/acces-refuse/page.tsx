import Link from "next/link";

export default function AccessDeniedPage() {
  return <main className="public-site min-h-dvh px-4 py-12"><div className="mx-auto max-w-lg border border-[#0E0E0E] p-6">
    <h1 className="font-display text-3xl">Accès refusé</h1>
    <p className="mt-4">Votre compte n’est pas habilité pour cet espace. Contactez l’IFT pour vérifier vos droits.</p>
    <Link href="/" className="mt-6 inline-flex min-h-11 items-center underline">Retour à la vitrine</Link>
  </div></main>;
}

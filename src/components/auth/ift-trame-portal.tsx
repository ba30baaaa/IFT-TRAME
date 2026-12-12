"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Building2, Eye, EyeOff, Users } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { verifyPortal } from "@/server/actions/portal";
import { portalSchema, type Portal } from "@/lib/validations/portal";

const profiles = [
  { value: "direction", title: "Direction & Admin", text: "Programmation, conventions, bilans & agents IA", icon: Building2 },
  { value: "referent", title: "Référent Communauté", text: "Événements dédiés, membres & comptes rendus", icon: Users },
] as const;

export function IftTramePortal() {
  const [profile, setProfile] = useState<Portal>("direction");
  const [visible, setVisible] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const errorBox = useRef<HTMLParagraphElement>(null);
  const submitting = useRef(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setPending(true); setError("");
    const form = event.currentTarget;
    const data = new FormData(form);
    try {
      const response = await authClient.signIn.email({ email: String(data.get("email") ?? "").trim(), password: String(data.get("password") ?? "") });
      if (response.error) {
        setError("Connexion impossible. Vérifiez vos identifiants ou réessayez plus tard.");
        return;
      }
      const verified = await verifyPortal(portalSchema.parse(profile));
      if (!verified.ok) {
        await authClient.signOut();
        setError(verified.message ?? "Accès refusé.");
        return;
      }
      // Navigation complète : aucune donnée privée conservée dans le cache du routeur.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- Navigation complète demandée pour Safari et transmission immédiate du cookie.
      window.location.assign("/dashboard");
    } catch {
      try { await authClient.signOut(); } catch { /* La protection serveur reste obligatoire. */ }
      setError("Connexion non validée. Vérifiez votre connexion et réessayez.");
    } finally {
      const password = form.elements.namedItem("password");
      if (password instanceof HTMLInputElement) password.value = "";
      submitting.current = false; setPending(false);
      requestAnimationFrame(() => errorBox.current?.focus());
    }
  }

  return <div className="public-site flex min-h-dvh flex-col">
    <header className="border-b border-[#0E0E0E] pt-[env(safe-area-inset-top)]">
      <div className="public-container flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="flex h-7 gap-0.5"><span className="w-1 bg-[#000091]" /><span className="w-1 border border-[#0E0E0E]/15 bg-white" /><span className="w-1 bg-[#E1000F]" /></span>
          <span translate="no" className="font-display text-3xl tracking-tight">IFT</span>
          <span translate="no" className="rounded-[6px] bg-[#1E4D6B] px-2.5 py-1 font-mono-ui text-xs text-[#F4F3EF]">IFT-TRAME</span>
        </div>
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-sm underline-offset-4 hover:underline active:opacity-70"><ArrowLeft size={16} aria-hidden="true" />Retour à la vitrine</Link>
      </div>
    </header>
    <main className="flex flex-1 items-center px-4 py-8 sm:py-14">
      <section aria-labelledby="titre-portail" className="mx-auto w-full max-w-lg border border-[#0E0E0E] bg-[#F4F3EF] p-5 sm:p-8">
        <p className="font-mono-ui text-xs tracking-wide uppercase">Portail de pilotage interne</p>
        <h1 id="titre-portail" className="mt-3 font-display text-3xl leading-tight uppercase sm:text-4xl">Connexion à IFT-TRAME</h1>
        <p className="mt-3 text-sm leading-relaxed">Sélectionnez votre espace d’intervention puis saisissez vos identifiants institutionnels.</p>
        <form onSubmit={submit} className="mt-6">
          <fieldset disabled={pending}>
            <legend className="sr-only">Espace d’intervention</legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {profiles.map(({ value, title, text, icon: Icon }) => <label key={value} className={`relative flex min-h-11 cursor-pointer items-start gap-3 border p-4 focus-within:outline-2 focus-within:outline-offset-2 ${profile === value ? "border-[#0E0E0E] bg-[#C6D8FF]" : "border-[#0E0E0E]/30 bg-white/60 hover:border-[#0E0E0E]"}`}>
                <input type="radio" name="profile" value={value} checked={profile === value} onChange={() => setProfile(value)} className="mt-1 size-4 shrink-0 accent-[#0E0E0E]" />
                <span className="min-w-0"><Icon size={22} aria-hidden="true" className="mb-3" /><span className="block font-mono-ui text-sm font-bold">{title}</span><span className="mt-2 block text-xs leading-relaxed">{text}</span></span>
              </label>)}
            </div>
          </fieldset>
          <fieldset disabled={pending} className="mt-6 space-y-5">
            <legend className="sr-only">Identifiants institutionnels</legend>
            <label className="block text-sm" htmlFor="email">Identifiant (Email professionnel)
              <input id="email" name="email" type="email" required autoComplete="email" spellCheck={false} autoCapitalize="none"
                className="mt-2 min-h-11 w-full rounded-none border border-[#0E0E0E] bg-white px-3.5 py-2.5 text-base" />
            </label>
            <div><label htmlFor="password" className="block text-sm">Mot de passe</label>
              <div className="relative mt-2">
                <input id="password" name="password" type={visible ? "text" : "password"} required autoComplete="current-password"
                  className="min-h-11 w-full rounded-none border border-[#0E0E0E] bg-white py-2.5 pr-14 pl-3.5 text-base" />
                <button type="button" aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"} aria-pressed={visible} onClick={() => setVisible((current) => !current)}
                  className="absolute inset-y-0 right-0 flex w-12 items-center justify-center active:bg-[#C6D8FF]">{visible ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}</button>
              </div>
            </div>
          </fieldset>
          {error && <p ref={errorBox} tabIndex={-1} role="alert" className="mt-5 border-l-2 border-[#0E0E0E] pl-3 text-sm leading-relaxed">{error}</p>}
          <button type="submit" disabled={pending} aria-busy={pending} className="mt-6 flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[#1E4D6B] px-4 py-3 text-sm font-medium text-[#F4F3EF] hover:bg-[#163A52] active:bg-[#163A52] disabled:cursor-wait disabled:opacity-70">
            {pending ? "Vérification en cours…" : `Accéder à l’espace ${profile === "direction" ? "Direction" : "Référent"}`}{!pending && <ArrowRight size={18} aria-hidden="true" />}
          </button>
        </form>
        <p className="mt-6 border-t border-[#0E0E0E]/20 pt-5 text-xs leading-relaxed">Accès réservé aux équipes habilitées de l’Institut Français du Togo · Journalisation sécurisée.</p>
      </section>
    </main>
  </div>;
}

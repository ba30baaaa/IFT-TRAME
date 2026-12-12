"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

const storageKey = "ift-choix-cookies-techniques-v1";
function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  return () => window.removeEventListener("storage", listener);
}
function needsChoice() {
  try {
    const value = localStorage.getItem(storageKey);
    if (["accepte", "refuse"].includes(value ?? "")) return false;
    const stored: unknown = JSON.parse(value ?? "null");
    return !(stored && typeof stored === "object" && "choice" in stored
      && ["accepte", "refuse"].includes(String(stored.choice))
      && "consentedAt" in stored && typeof stored.consentedAt === "string"
      && Number.isFinite(Date.parse(stored.consentedAt)));
  }
  catch { return true; }
}

export function CookieBanner() {
  const visible = useSyncExternalStore(subscribe, needsChoice, () => false);
  const [dismissed, setDismissed] = useState(false);
  const [reopened, setReopened] = useState(false);
  useEffect(() => {
    const open = () => { setReopened(true); setDismissed(false); };
    window.addEventListener("ift:open-cookie-banner", open);
    return () => window.removeEventListener("ift:open-cookie-banner", open);
  }, []);
  function choose(choice: "accepte" | "refuse") {
    try { localStorage.setItem(storageKey, JSON.stringify({ choice, consentedAt: new Date().toISOString() })); } catch { /* Le choix reste valable pour cette visite si le stockage est bloqué. */ }
    setReopened(false);
    setDismissed(true);
  }
  if ((!visible && !reopened) || dismissed) return null;
  return <aside aria-label="Information sur les cookies" className="fixed inset-x-4 bottom-[calc(1rem+env(safe-area-inset-bottom,0px))] z-50 mx-auto max-h-[calc(100dvh-6rem-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px))] max-w-xl overflow-y-auto overscroll-contain border border-[#0E0E0E] bg-[#F4F3EF] p-4 text-[#0E0E0E] shadow-sm">
    <p className="text-sm leading-relaxed">Ce site utilise exclusivement des cookies techniques nécessaires à son fonctionnement, sans traceur publicitaire. Ils restent nécessaires même en cas de refus ; aucun cookie facultatif n’est activé.</p>
    <div className="mt-3 flex flex-wrap gap-3">
      <button type="button" onClick={() => choose("accepte")} className="min-h-11 border border-[#0E0E0E] bg-[#0E0E0E] px-5 py-2 text-sm text-[#F4F3EF] active:bg-[#1E4D6B]">Accepter</button>
      <button type="button" onClick={() => choose("refuse")} className="min-h-11 border border-[#0E0E0E] px-5 py-2 text-sm active:bg-[#C6D8FF]">Refuser</button>
    </div>
  </aside>;
}

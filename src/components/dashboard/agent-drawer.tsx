"use client";

import { useState } from "react";
import type { AiResponse } from "@/lib/validations/ai";
import { DashboardDrawer } from "./dashboard-drawer";
import { AgentAnswerSkeleton } from "./dashboard-skeleton";
import { AgentComposer, type AgentAttachment } from "./agent-composer";

export const AGENT_LABELS = { community: "Communautés", events: "Événements", conventions: "Conventions", memory: "Mémoire & Impact" } as const;
export type AgentKind = keyof typeof AGENT_LABELS;
export type AgentTurn = { id: string; agent: AgentKind; question: string; attachments?: AgentAttachment[]; response?: AiResponse; error?: string };

export function AgentConversationDrawer({ agent, turns, pending, attached, onAttachedChange, onAsk, onClose, onOpenFull }: {
  agent: AgentKind; turns: AgentTurn[]; pending: boolean;
  attached?: AgentAttachment[]; onAttachedChange?: (next: AgentAttachment[]) => void;
  onAsk: (text: string) => void; onClose: () => void; onOpenFull: () => void;
}) {
  const [query, setQuery] = useState("");
  return <DashboardDrawer title={AGENT_LABELS[agent]} onClose={onClose} wide>
    <div className="flex justify-end"><button type="button" className="dash-primary" onClick={onOpenFull}>Ouvrir en plein écran →</button></div>
    <section aria-label="Conversation" className="mt-5 space-y-6">
      {turns.map((turn) => <article key={turn.id} className="space-y-3">
        <div className="ml-auto max-w-[90%] rounded-2xl bg-[#C6D8FF] p-4"><p className="whitespace-pre-wrap break-words text-sm">{turn.question}</p>{turn.attachments?.map((item) => <p key={`${item.type}-${item.id}`} className="mt-2 text-xs">Pièce jointe : {item.title}</p>)}</div>
        <div aria-live="polite">
          {turn.response ? <>
            <p className="whitespace-pre-wrap break-words text-sm leading-7">{turn.response.answer}</p>
            {turn.response.citations.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{turn.response.citations.map((source) => <a key={source.id} className="dash-button" href={`/dashboard?section=${source.sourceType === "convention" ? "conventions" : source.sourceType === "fiche_communaute" ? "communities" : source.sourceType === "evenement" ? "events" : "reports"}${source.sourceId ? `&id=${encodeURIComponent(source.sourceId)}` : ""}`}>{source.title}</a>)}</div>}
            <p className="mt-3 text-xs text-[#0E0E0E]/65">{turn.response.disclaimer}</p>
            {turn.response.missingInfo.length > 0 && <details className="mt-2 text-sm"><summary className="min-h-11 cursor-pointer py-3">Limites et informations à confirmer</summary><ul className="list-disc space-y-1 pl-5">{turn.response.missingInfo.map((item) => <li key={item}>{item}</li>)}</ul></details>}
          </> : turn.error ? <div><p role="alert" className="text-sm">{turn.error}</p><button type="button" className="dash-button mt-2" onClick={() => onAsk(turn.question)}>Réessayer</button></div>
          : <AgentAnswerSkeleton />}
        </div>
      </article>)}
    </section>
    <div className="sticky bottom-0 mt-6 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <AgentComposer query={query} onQueryChange={setQuery} attached={attached} onAttachedChange={onAttachedChange} pending={pending} placeholder="Poursuivre l’échange…" onSubmit={() => { const text = query.trim(); if (!text) return; setQuery(""); onAsk(text); }} />
      <p className="mt-2 text-xs text-[#0E0E0E]/60">Réponse générée à partir des données IFT validées.</p>
    </div>
  </DashboardDrawer>;
}

"use client";

import { useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { DashboardData } from "@/server/queries/dashboard";
import { AgentAnswerSkeleton } from "./dashboard-skeleton";
import { DocumentCatalog } from "./documents-panel";
import { AGENT_LABELS as agents } from "./agent-drawer";
import { AgentComposer, type AgentAttachment } from "./agent-composer";
import { useAgentConversation } from "./use-agent-conversation";
const suggestions = { community: ["Liste des communautés actives ?", "Communautés sans activité récente ?"], events: ["Prochains événements prévus ?", "Y a-t-il des conflits de salle ?"], conventions: ["Conventions actives ou à renouveler ?", "Quelles échéances approchent ?"], memory: ["Bilan global des participations ?", "Thèmes des derniers bilans ?"] };
type Attachment = AgentAttachment;

export function AgentsPanel({ data, search, onAdd }: { data: DashboardData; search: string; onAdd: () => void }) {
  const [agent, setAgent] = useState<keyof typeof agents>("memory");
  const { turns, pending, send } = useAgentConversation();
  const [query, setQuery] = useState("");
  const [attached, setAttached] = useState<Attachment[]>([]);
  const [message, setMessage] = useState("");
  const textarea = useRef<HTMLTextAreaElement>(null);
  const restricted = data.restricted;
  if (!restricted) return null;
  const choices: Attachment[] = [...restricted.conventions.map((item) => ({ type: "convention" as const, id: item.id, title: item.title })), ...data.communities.map((item) => ({ type: "community" as const, id: item.id, title: item.name })), ...data.reports.filter((item) => item.isValidatedByIft).map((item) => ({ type: "report" as const, id: item.id, title: data.events.find((event) => event.id === item.eventId)?.title ?? "Compte rendu validé" }))];
  async function ask(text = query) {
    const status = await send(agent, text, attached);
    if (status === "invalid") { setMessage("Saisissez une question et joignez au maximum six enregistrements."); return; }
    if (status === "ok") { setMessage(""); setQuery(""); setAttached([]); }
    textarea.current?.focus();
  }
  const hasConversation = turns.length > 0;
  const composer = <AgentComposer inputRef={textarea} query={query} onQueryChange={setQuery} attached={attached} onAttachedChange={setAttached} choices={choices} onAddDocument={onAdd} pending={pending} onSubmit={() => void ask()} placeholder={`Posez votre question à l’agent ${agents[agent]}…`} />;
  return <div className="mx-auto max-w-3xl space-y-6">
    <div className={`flex flex-col gap-6 ${hasConversation ? "min-h-[70dvh]" : "min-h-[60dvh] justify-center py-6"}`}>
    <header><p className="font-mono-ui text-xs">IFT-TRAME · Assistant de direction</p><h1 className="mt-2 font-display text-4xl">Un éclairage, des sources.</h1><p className="mt-3 text-sm">Quatre agents sur les données IFT. Aucune modification automatique.</p></header>
    <div role="group" aria-label="Choisir un agent" className="space-y-2"><p className="text-xs font-medium tracking-wider text-[#0E0E0E]/65">AGENT ACTIF</p><div className="flex flex-wrap gap-2">{Object.entries(agents).map(([id, label]) => <button key={id} disabled={pending} aria-pressed={agent === id} onClick={() => setAgent(id as keyof typeof agents)} className={agent === id ? "dash-primary" : "dash-button"}>{label}</button>)}</div></div>
    {hasConversation && <section aria-label="Conversation" className="flex-1 space-y-8">
      {turns.map((turn) => <article key={turn.id} className="space-y-4"><div className="ml-auto max-w-[90%] rounded-2xl bg-[#C6D8FF] p-4"><h2 className="sr-only">Votre question</h2><p className="whitespace-pre-wrap break-words text-sm">{turn.question}</p>{turn.attachments?.map((item) => <p key={`${item.type}-${item.id}`} className="mt-2 text-xs">Pièce jointe : {item.title}</p>)}</div>
        <div className="px-1" aria-live="polite"><p className="mb-3 font-mono-ui text-xs">{agents[turn.agent]}</p>{turn.response ? <><p className="whitespace-pre-wrap break-words text-sm leading-7">{turn.response.answer}</p><div className="mt-4 flex flex-wrap gap-2">{turn.response.citations.map((source) => <a key={source.id} className="dash-button" href={`/dashboard?section=${source.sourceType === "convention" ? "conventions" : source.sourceType === "fiche_communaute" ? "communities" : source.sourceType === "evenement" ? "events" : "reports"}${source.sourceId ? `&id=${encodeURIComponent(source.sourceId)}` : ""}`}>{source.title}</a>)}</div><p className="mt-4 text-xs">{turn.response.disclaimer}</p>{turn.response.missingInfo.length > 0 && <details className="mt-3 text-sm"><summary className="min-h-11 cursor-pointer py-3">Limites et informations à confirmer</summary><ul className="space-y-2">{turn.response.missingInfo.map((item) => <li key={item}>{item}</li>)}</ul></details>}{turn.response.extractedPayload && <details className="text-sm"><summary className="min-h-11 cursor-pointer py-3">Brouillon proposé, sans enregistrement</summary><pre className="whitespace-pre-wrap break-all text-xs">{JSON.stringify(turn.response.extractedPayload, null, 2)}</pre></details>}</> : turn.error ? <><p role="alert" className="text-sm">{turn.error}</p><button className="dash-button mt-3" onClick={() => { setAgent(turn.agent); setQuery(turn.question); setAttached(turn.attachments ?? []); textarea.current?.focus(); }}>Reprendre la question</button></> : <AgentAnswerSkeleton />}</div>
      </article>)}
    </section>}
    <div className={hasConversation ? "sticky bottom-0 z-20 space-y-3 bg-[#F4F3EF] py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]" : "space-y-4"}>
      {!hasConversation && composer}
      <div role="group" aria-label={`Questions rapides · ${agents[agent]}`} className="space-y-2"><p className="text-xs font-medium tracking-wider text-[#0E0E0E]/65">QUESTIONS RAPIDES</p><div className="flex flex-wrap gap-2">{suggestions[agent].map((question) => <button key={question} type="button" disabled={pending} className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-full border border-[#0E0E0E]/20 bg-white px-3 py-2 text-left text-xs text-[#0E0E0E] hover:border-[#1E4D6B] hover:bg-[#C6D8FF]/30 active:bg-[#C6D8FF] disabled:opacity-50" onClick={() => void ask(question)}><span>{question}</span><ArrowUpRight size={14} className="shrink-0" aria-hidden="true" /></button>)}</div></div>
      {hasConversation && composer}
    {message && <p role="status" className="text-sm">{message}</p>}
    </div>
    </div>
    <DocumentCatalog data={data} search={search} />
  </div>;
}

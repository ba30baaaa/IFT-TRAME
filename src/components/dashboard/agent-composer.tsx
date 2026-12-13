"use client";

import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { ArrowUp, Paperclip, Plus, X } from "lucide-react";
import { DashboardDrawer } from "./dashboard-drawer";
import { AGENT_LABELS, type AgentKind } from "./agent-drawer";

export type AgentAttachment = { type: "convention" | "community" | "report"; id: string; title: string };

export function AgentComposer({ agent, onAgentChange, query, onQueryChange, attached = [], onAttachedChange, choices, onAddDocument, pending, onSubmit, sticky = false, inputRef, placeholder = "Posez votre question à l’IFT…" }: {
  agent?: AgentKind; onAgentChange?: (agent: AgentKind) => void;
  query: string; onQueryChange: (value: string) => void;
  attached?: AgentAttachment[]; onAttachedChange?: (next: AgentAttachment[]) => void;
  choices?: AgentAttachment[]; onAddDocument?: () => void;
  pending: boolean; onSubmit: () => void; sticky?: boolean;
  inputRef?: RefObject<HTMLTextAreaElement | null>; placeholder?: string;
}) {
  const id = useId(), internalRef = useRef<HTMLTextAreaElement>(null);
  const textarea = inputRef ?? internalRef;
  const [picker, setPicker] = useState(false);
  const [filter, setFilter] = useState("");
  const [sourceLimit, setSourceLimit] = useState(30);
  useEffect(() => { if (!query && textarea.current) textarea.current.style.height = "auto"; }, [query, textarea]);
  const filteredChoices = (choices ?? []).filter((item) => item.title.toLocaleLowerCase("fr").includes(filter.toLocaleLowerCase("fr")));
  function submit() { if (!pending && query.trim()) onSubmit(); }
  return <>
    <form className={`${sticky ? "dash-composer sticky bottom-[env(safe-area-inset-bottom)] z-20 shadow-lg" : ""} rounded-2xl border border-[#0E0E0E]/20 bg-white p-3`} onSubmit={(event) => { event.preventDefault(); submit(); }}>
      {attached.length > 0 && <div className="mb-2 flex flex-wrap gap-2">{attached.map((item) => <span key={`${item.type}-${item.id}`} className="flex max-w-full items-center gap-1 rounded-full bg-[#C6D8FF] pl-3 text-xs"><span className="break-words">{item.title}</span><button type="button" disabled={pending} className="dash-icon" aria-label={`Retirer ${item.title}`} onClick={() => onAttachedChange?.(attached.filter((entry) => entry !== item))}><X size={14} aria-hidden="true" /></button></span>)}</div>}
      <label className="sr-only" htmlFor={id}>Votre question</label>
      <textarea ref={textarea} id={id} value={query} rows={2} maxLength={12000} placeholder={placeholder} className="w-full resize-none bg-transparent px-2 py-3 text-base outline-none sm:field-sizing-content" onChange={(event) => { onQueryChange(event.target.value); event.currentTarget.style.height = "auto"; event.currentTarget.style.height = `${event.currentTarget.scrollHeight}px`; }} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); submit(); } }} />
      <div className="flex items-center gap-1">
        {agent && onAgentChange && <>
          <label className="sr-only" htmlFor={`${id}-agent`}>Choisir un agent</label>
          <select id={`${id}-agent`} value={agent} disabled={pending} onChange={(event) => onAgentChange(event.target.value as AgentKind)} className="mr-1 max-w-[48%] rounded-lg border border-[#0E0E0E]/15 bg-white px-2 py-1.5 text-base max-md:min-h-[44px] sm:text-sm">
            {(Object.keys(AGENT_LABELS) as AgentKind[]).map((kind) => <option key={kind} value={kind}>{AGENT_LABELS[kind]}</option>)}
          </select>
        </>}
        {onAddDocument && <button type="button" className="dash-icon" aria-label="Ajouter un document de référence" onClick={onAddDocument}><Plus size={20} aria-hidden="true" /></button>}
        {choices && <button type="button" disabled={pending} className="dash-icon" aria-label="Joindre un enregistrement Neon" onClick={() => setPicker(true)}><Paperclip size={20} aria-hidden="true" /></button>}
        <span className="ml-2 hidden text-xs sm:block">Entrée pour envoyer · Maj+Entrée pour une ligne</span>
        <button disabled={pending || !query.trim()} aria-label="Envoyer la question" className="dash-primary ml-auto"><ArrowUp size={18} aria-hidden="true" /></button>
      </div>
    </form>
    {picker && choices && <DashboardDrawer title="Joindre une source Neon" onClose={() => setPicker(false)}><label className="text-sm">Rechercher une source<input className="dash-input mt-2" value={filter} onChange={(event) => { setFilter(event.target.value); setSourceLimit(30); }} /></label><p className="my-4 text-xs" role="status">{filteredChoices.length} résultat(s) sur {choices.length} sources disponibles. Six sources maximum. Seuls les bilans validés sont proposés.</p><ul className="space-y-2">{filteredChoices.slice(0, sourceLimit).map((item) => <li key={`${item.type}-${item.id}`}><button type="button" disabled={attached.length >= 6 || attached.some((entry) => entry.type === item.type && entry.id === item.id)} className="dash-button w-full justify-start! text-left!" onClick={() => { onAttachedChange?.([...attached, item]); setPicker(false); }}><Paperclip size={16} aria-hidden="true" /><span>{item.title}<small className="block">{item.type === "convention" ? "Convention" : item.type === "community" ? "Communauté" : "Compte rendu"}</small></span></button></li>)}</ul>{filteredChoices.length > sourceLimit && <button className="dash-button mt-4" onClick={() => setSourceLimit((value) => value + 30)}>Afficher les 30 sources suivantes</button>}{!filteredChoices.length && <p className="mt-4 text-sm">Aucune source ne correspond à votre recherche.</p>}</DashboardDrawer>}
  </>;
}

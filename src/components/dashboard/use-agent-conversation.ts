"use client";

import { useRef, useState } from "react";
import { aiRequestSchema } from "@/lib/validations/ai";
import { agentErrorMessage } from "@/lib/ai-errors";
import { runAiAgent } from "@/server/ai/orchestrator";
import type { AgentAttachment } from "./agent-composer";
import type { AgentKind, AgentTurn } from "./agent-drawer";

export type AgentSendStatus = "ok" | "invalid" | "busy";

/** Logique d’envoi partagée (Vue d’ensemble, panneau Agents IA, tiroir) : validation, historique borné, verrou anti-double-envoi. */
export function useAgentConversation() {
  const [turns, setTurns] = useState<AgentTurn[]>([]);
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  async function send(agent: AgentKind, text: string, attachments: AgentAttachment[] = []): Promise<AgentSendStatus> {
    const question = text.trim();
    if (busy.current) return "busy";
    const input = aiRequestSchema.safeParse({ agent, query: question, attachments: attachments.map(({ type, id }) => ({ type, id })), history: turns.filter((turn) => turn.agent === agent && turn.response).slice(-6).map((turn) => ({ question: turn.question, answer: turn.response!.answer })) });
    if (!input.success) return "invalid";
    busy.current = true; setPending(true);
    const id = crypto.randomUUID();
    setTurns((previous) => [...previous, { id, agent, question, attachments }]);
    try {
      const result = await runAiAgent(input.data);
      setTurns((previous) => previous.map((turn) => turn.id === id ? { ...turn, ...(result.ok ? { response: result.data } : { error: agentErrorMessage(result.error) }) } : turn));
    } catch { setTurns((previous) => previous.map((turn) => turn.id === id ? { ...turn, error: "Connexion interrompue. Vous pouvez réessayer sans perdre le fil." } : turn)); }
    finally { busy.current = false; setPending(false); }
    return "ok";
  }
  return { turns, pending, send };
}

import "server-only";
import { z } from "zod";
import { BusinessError } from "@/server/result";
import { getLlmConfig } from "./config";

const completionSchema = z.object({
  choices: z.array(z.object({ message: z.object({ content: z.string() }) })).min(1),
});
const responsesSchema = z.object({
  output_text: z.string().optional(),
  output: z.array(z.object({
    content: z.array(z.object({ type: z.string(), text: z.string().optional() })).optional(),
  })).optional(),
});

// FIFO de processus : conserve le verrou pendant les relances et la lecture du corps.
// Une erreur ne doit jamais empoisonner la chaîne ni bloquer la requête suivante.
let queue: Promise<void> = Promise.resolve();
const MAX_QUEUED_REQUESTS = 8;
const MAX_RESPONSE_BYTES = 200000;
let queuedRequests = 0;
let lastStartedAt = -Infinity;
const sleep = (milliseconds: number) => new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

function enqueue<T>(work: () => Promise<T>): Promise<T> {
  // Inclut la génération active ; le refus n'ajoute aucun travail à la FIFO.
  if (queuedRequests >= MAX_QUEUED_REQUESTS) return Promise.reject(
    new BusinessError("AI_BUSY", "Trop de demandes IA en cours. Réessayez ultérieurement."),
  );
  queuedRequests++;
  const pending = queue.then(work).finally(() => { queuedRequests--; });
  queue = pending.then(() => undefined, () => undefined);
  return pending;
}

async function readBoundedResponse(response: Response): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) throw new Error("body");
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let text = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_RESPONSE_BYTES) {
        await reader.cancel();
        throw new Error("size");
      }
      text += decoder.decode(value, { stream: true });
    }
    return text + decoder.decode();
  } finally { reader.releaseLock(); }
}

function retryDelay(header: string | null, attempt: number): number {
  const exponential = 1000 * 2 ** attempt;
  if (!header?.trim()) return exponential;
  const seconds = Number(header);
  const milliseconds = Number.isFinite(seconds) ? seconds * 1000 : Date.parse(header) - Date.now();
  const retryAfter = Number.isFinite(milliseconds) ? Math.min(5000, Math.max(0, milliseconds)) : 0;
  return Math.max(exponential, retryAfter);
}

// Une génération logique, trois tentatives HTTP au maximum. Pas de retry réseau/Zod.
export async function completeJson<T>(instructions: string, evidence: unknown, schema: z.ZodType<T>): Promise<T> {
  const config = getLlmConfig();
  return enqueue(async () => {
    try {
      const systemPrompt = `${instructions}\nRéponds uniquement en JSON conforme à ce schéma : ${JSON.stringify(z.toJSONSchema(schema))}`;
      const userPrompt = JSON.stringify(evidence);
      const isResponses = config.apiFormat === "responses";
      const body = JSON.stringify(isResponses ? {
        model: config.model, instructions: systemPrompt, input: userPrompt,
        max_output_tokens: 4000, text: { format: { type: "json_object" } },
      } : {
        model: config.model, response_format: { type: "json_object" }, max_tokens: 4000,
        messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userPrompt }],
      });
      for (let attempt = 0; attempt < 3; attempt++) {
        // Horloge monotone ; recontrôle après réveil pour ne jamais partir trop tôt.
        while (performance.now() - lastStartedAt < config.minIntervalMs) {
          await sleep(config.minIntervalMs - (performance.now() - lastStartedAt));
        }
        lastStartedAt = performance.now();
        const response = await fetch(`${config.baseUrl}/${isResponses ? "responses" : "chat/completions"}`, {
          method: "POST", cache: "no-store", redirect: "error",
          signal: AbortSignal.timeout(config.timeoutMs),
          headers: { Authorization: `Bearer ${config.apiKey}`, "Content-Type": "application/json" }, body,
        });
        if (!response.ok) {
          const delay = retryDelay(response.headers.get("Retry-After"), attempt);
          await response.body?.cancel();
          if (attempt < 2 && [429, 502, 503, 504].includes(response.status)) {
            await sleep(delay);
            continue;
          }
          throw new Error("provider");
        }
        const text = await readBoundedResponse(response);
        const payload: unknown = JSON.parse(text);
        let extracted: string;
        if (isResponses) {
          const parsed = responsesSchema.parse(payload);
          extracted = parsed.output_text || parsed.output?.flatMap((item) => item.content ?? [])
            .filter((item) => item.type === "output_text").map((item) => item.text ?? "").join("") || "";
        } else {
          extracted = completionSchema.parse(payload).choices[0].message.content;
        }
        return schema.parse(JSON.parse(extracted));
      }
      throw new Error("attempts");
    } catch {
      // Ni corps fournisseur, ni URL, ni jeton, ni preuves dans les erreurs.
      throw new BusinessError("AI_UNAVAILABLE", "Réponse IA indisponible ou invalide. Réessayez ultérieurement.");
    }
  });
}

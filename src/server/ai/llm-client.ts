import "server-only";
import { z } from "zod";
import { BusinessError } from "@/server/result";
import { getLlmConfig } from "./config";
import { httpFailure, llmFailure, transportFailure } from "./llm-errors";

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
  if (!reader) throw llmFailure("AI_RESPONSE_SIZE", "response_size");
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let text = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_RESPONSE_BYTES) {
        await reader.cancel().catch(() => undefined);
        throw llmFailure("AI_RESPONSE_SIZE", "response_size");
      }
      try { text += decoder.decode(value, { stream: true }); }
      catch { throw llmFailure("AI_BAD_ENVELOPE", "bad_envelope"); }
    }
    try { text += decoder.decode(); }
    catch { throw llmFailure("AI_BAD_ENVELOPE", "bad_envelope"); }
    if (!text.trim()) throw llmFailure("AI_RESPONSE_SIZE", "response_size");
    return text;
  } finally { reader.releaseLock(); }
}

function parseModelResponse<T>(text: string, isResponses: boolean, schema: z.ZodType<T>): T {
  let payload: unknown;
  try { payload = JSON.parse(text); }
  catch { throw llmFailure("AI_BAD_ENVELOPE", "bad_envelope"); }
  let extracted: string;
  if (isResponses) {
    const parsed = responsesSchema.safeParse(payload);
    if (!parsed.success) throw llmFailure("AI_BAD_ENVELOPE", "bad_envelope");
    const fragments = parsed.data.output?.flatMap((item) => item.content ?? [])
      .filter((item) => item.type === "output_text");
    if (parsed.data.output_text === undefined && !fragments?.length) throw llmFailure("AI_BAD_ENVELOPE", "bad_envelope");
    extracted = parsed.data.output_text || fragments?.map((item) => item.text ?? "").join("") || "";
  } else {
    const parsed = completionSchema.safeParse(payload);
    if (!parsed.success) throw llmFailure("AI_BAD_ENVELOPE", "bad_envelope");
    extracted = parsed.data.choices[0].message.content;
  }
  if (!extracted.trim()) throw llmFailure("AI_RESPONSE_SIZE", "response_size");
  // Un seul bloc englobant, sans supprimer du texte ou des balises internes au JSON.
  const trimmed = extracted.trim();
  const fenced = /^```(?:json)?[\t ]*\r?\n([\s\S]*?)\r?\n```$/i.exec(trimmed);
  let value: unknown;
  try { value = JSON.parse(fenced ? fenced[1].trim() : trimmed); }
  catch { throw llmFailure("AI_BAD_JSON", "bad_json"); }
  const validated = schema.safeParse(value);
  if (!validated.success) throw llmFailure("AI_SCHEMA_MISMATCH", "schema_mismatch");
  return validated.data;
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
      const signal = AbortSignal.timeout(config.timeoutMs);
      let response: Response;
      try {
        response = await fetch(`${config.baseUrl}/${isResponses ? "responses" : "chat/completions"}`, {
          method: "POST", cache: "no-store", redirect: "error",
          signal,
          headers: { Authorization: `Bearer ${config.apiKey}`, "Content-Type": "application/json" }, body,
        });
      } catch (error: unknown) { throw transportFailure(error, signal); }
      if (!response.ok) {
        const delay = retryDelay(response.headers.get("Retry-After"), attempt);
        await response.body?.cancel().catch(() => undefined);
        if (attempt < 2 && [429, 502, 503, 504].includes(response.status)) {
          await sleep(delay);
          continue;
        }
        throw httpFailure(response.status);
      }
      let text: string;
      try { text = await readBoundedResponse(response); }
      catch (error: unknown) {
        if (error instanceof BusinessError) throw error;
        throw transportFailure(error, signal);
      }
      return parseModelResponse(text, isResponses, schema);
    }
    throw llmFailure("AI_PROVIDER_ERROR", "bad_envelope");
  });
}

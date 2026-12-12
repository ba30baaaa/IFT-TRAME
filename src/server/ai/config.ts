import "server-only";
import { z } from "zod";
import { BusinessError } from "@/server/result";

const configSchema = z.object({
  baseUrl: z.url().refine((value) => {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && !url.search && !url.hash;
  }),
  apiKey: z.string().trim().min(1), model: z.string().trim().min(1),
  apiFormat: z.enum(["chat_completions", "responses"]).default("chat_completions"),
  minIntervalMs: z.coerce.number().int().min(0).max(2147483647).default(1000),
});

export function getLlmConfig() {
  const parsed = configSchema.safeParse({
    baseUrl: process.env.LLM_BASE_URL, apiKey: process.env.LLM_API_KEY, model: process.env.LLM_MODEL,
    apiFormat: process.env.LLM_API_FORMAT, minIntervalMs: process.env.LLM_MIN_INTERVAL_MS,
  });
  if (!parsed.success) throw new BusinessError("AI_CONFIG", "Configuration IA indisponible.");
  const baseUrl = parsed.data.baseUrl.replace(/\/+$/, "")
    .replace(/\/(?:chat\/completions|responses)$/, "").replace(/\/+$/, "");
  return { ...parsed.data, baseUrl, timeoutMs: 25000 };
}

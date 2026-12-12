import "server-only";
import type { AiResponse } from "@/lib/validations/ai";

// Cache de processus réservé aux administrateurs ; aucune persistance ni garantie multi-instance.
let cached: { value: AiResponse; expiresAt: number } | undefined;
let pending: Promise<AiResponse> | undefined;

export async function cachedExecutiveBrief(forceRefresh: boolean, generate: () => Promise<AiResponse>) {
  if (!forceRefresh && cached && cached.expiresAt > Date.now()) return structuredClone(cached.value);
  if (pending) return structuredClone(await pending);
  const work = generate();
  pending = work;
  try {
    const value = await work;
    cached = { value: structuredClone(value), expiresAt: Date.now() + 10 * 60 * 1000 };
    return value;
  } finally {
    pending = undefined;
  }
}

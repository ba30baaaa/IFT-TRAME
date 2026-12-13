import "server-only";
import { aiErrorMessages, type AiErrorCode } from "@/lib/ai-errors";
import { BusinessError } from "@/server/result";

type FailureStage = "network" | "timeout" | "response_size" | "bad_envelope" | "bad_json" | "schema_mismatch" | `http_${number}`;

export function llmFailure(code: AiErrorCode, stage: FailureStage): BusinessError {
  // Uniquement un identifiant contrôlé : jamais l'erreur, le corps ou la configuration.
  console.error(`[ai] ${stage}`);
  return new BusinessError(code, aiErrorMessages[code]);
}

export function httpFailure(status: number): BusinessError {
  const code: AiErrorCode = status === 401 || status === 403 ? "AI_ACCESS_DENIED"
    : status === 404 ? "AI_MODEL_NOT_FOUND" : status === 429 ? "AI_RATE_LIMIT"
    : status >= 500 && status <= 599 ? "AI_PROVIDER_ERROR" : "AI_BAD_ENVELOPE";
  return llmFailure(code, `http_${status}`);
}

export function transportFailure(error: unknown, signal: AbortSignal): BusinessError {
  return signal.aborted || (error instanceof Error && error.name === "TimeoutError")
    ? llmFailure("AI_TIMEOUT", "timeout") : llmFailure("AI_NETWORK", "network");
}

import assert from "node:assert/strict";
import { test } from "node:test";
import { z } from "zod";
import { aiErrorMessages, agentErrorMessage, type AiErrorCode } from "../../lib/ai-errors";
import { aiResponseSchema } from "../../lib/validations/ai";
import { completeJson } from "./llm-client";
import { generateGroundedAnswer } from "./generation";

test("diagnostic LLM hors ligne : codes, messages UI et logs sans données privées", async () => {
  const names = ["LLM_BASE_URL", "LLM_API_KEY", "LLM_MODEL", "LLM_API_FORMAT", "LLM_MIN_INTERVAL_MS"] as const;
  const previous = names.map((name) => [name, process.env[name]] as const);
  const originalFetch = globalThis.fetch, originalError = console.error;
  const logs: unknown[][] = [];
  console.error = (...args: unknown[]) => { logs.push(args); };
  Object.assign(process.env, { LLM_BASE_URL: "https://example.org/v1", LLM_API_KEY: "secret-prive-test", LLM_MODEL: "modele-test", LLM_API_FORMAT: "chat_completions", LLM_MIN_INTERVAL_MS: "0" });
  globalThis.fetch = async () => { throw new Error("Réseau interdit"); };
  const answer = { answer: "Synthèse", citations: [], missingInfo: [], needsConfirmation: true, disclaimer: "À confirmer avant validation" };
  const completion = (content: string) => Response.json({ choices: [{ message: { content } }] });
  async function rejects(code: AiErrorCode, stage: string) {
    logs.length = 0;
    await assert.rejects(completeJson("prompt-prive-test", { document: "document-prive-test" }, aiResponseSchema), (error: unknown) => {
      assert.ok(error instanceof Error && "code" in error);
      assert.equal(error.code, code);
      assert.equal(error.message, aiErrorMessages[code]);
      assert.equal(agentErrorMessage({ code, message: "secret-prive-test" }), aiErrorMessages[code]);
      return true;
    });
    assert.deepEqual(logs, [[`[ai] ${stage}`]]);
  }
  try {
    for (const [status, code] of [[401, "AI_ACCESS_DENIED"], [403, "AI_ACCESS_DENIED"], [404, "AI_MODEL_NOT_FOUND"], [429, "AI_RATE_LIMIT"], [500, "AI_PROVIDER_ERROR"], [502, "AI_PROVIDER_ERROR"], [503, "AI_PROVIDER_ERROR"], [504, "AI_PROVIDER_ERROR"], [400, "AI_BAD_ENVELOPE"]] as const) {
      let calls = 0;
      globalThis.fetch = async () => { calls++; return new Response("secret-prive-test", { status }); };
      await rejects(code, `http_${status}`);
      assert.equal(calls, [429, 502, 503, 504].includes(status) ? 3 : 1);
    }
    for (const name of ["Error", "TimeoutError"]) {
      globalThis.fetch = async () => { throw Object.assign(new Error("secret-prive-test"), { name }); };
      await rejects(name === "Error" ? "AI_NETWORK" : "AI_TIMEOUT", name === "Error" ? "network" : "timeout");
    }
    for (const response of [new Response(null), new Response("  "), new Response(new Uint8Array(200001)), completion("")]) {
      globalThis.fetch = async () => response;
      await rejects("AI_RESPONSE_SIZE", "response_size");
    }
    for (const response of [new Response("pas un JSON"), Response.json({ choices: [] }), new Response(new Uint8Array([0xff]))]) {
      globalThis.fetch = async () => response;
      await rejects("AI_BAD_ENVELOPE", "bad_envelope");
    }
    globalThis.fetch = async () => completion("{invalide}");
    await rejects("AI_BAD_JSON", "bad_json");
    globalThis.fetch = async () => completion(JSON.stringify(answer));
    await assert.rejects(generateGroundedAnswer("Question", {
      instructions: "Instructions", facts: {}, missingInfo: [],
      sources: [{ id: "source-autorisee", title: "Source", sourceType: "bilan_evenement", sourceId: "bilan", referenceUrl: "/dashboard" }],
    }), (error: unknown) => error instanceof Error && error.message === aiErrorMessages.AI_SCHEMA_MISMATCH);
    for (const invalid of [{}, { ...answer, needsConfirmation: false }, { ...answer, citations: [{}] }, { ...answer, disclaimer: "Validé" }]) {
      globalThis.fetch = async () => completion(JSON.stringify(invalid));
      await rejects("AI_SCHEMA_MISMATCH", "schema_mismatch");
    }
    for (const format of ["chat_completions", "responses"]) {
      process.env.LLM_API_FORMAT = format;
      for (const fence of ["json", "", "JSON"]) {
        const text = `\n\x60\x60\x60${fence}\r\n${JSON.stringify(answer)}\r\n\x60\x60\x60\n`;
        globalThis.fetch = async () => format === "responses" ? Response.json({ output_text: text }) : completion(text);
        assert.deepEqual(await completeJson("Instructions", {}, aiResponseSchema), answer);
      }
    }
    globalThis.fetch = async () => Response.json({ output_text: "" });
    await rejects("AI_RESPONSE_SIZE", "response_size");
    process.env.LLM_API_FORMAT = "chat_completions";
    for (const text of ["Préambule\n```json\n{}\n```", "```json\n{}\n```\nSuite"]) {
      globalThis.fetch = async () => completion(text);
      await rejects("AI_BAD_JSON", "bad_json");
    }
    const internal = { value: "```json\ntexte\n```" };
    globalThis.fetch = async () => completion(JSON.stringify(internal));
    assert.deepEqual(await completeJson("Instructions", {}, z.strictObject({ value: z.string() })), internal);
    globalThis.fetch = async () => new Response(new ReadableStream({ start(controller) { controller.error(new DOMException("secret-prive-test", "TimeoutError")); } }));
    await rejects("AI_TIMEOUT", "timeout");
    globalThis.fetch = async () => completion(JSON.stringify(answer));
    assert.deepEqual(await completeJson("Instructions", {}, aiResponseSchema), answer);
  } finally {
    globalThis.fetch = originalFetch; console.error = originalError;
    for (const [name, value] of previous) { if (value === undefined) delete process.env[name]; else process.env[name] = value; }
  }
});

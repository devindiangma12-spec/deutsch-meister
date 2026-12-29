/**
 * Shared AI provider access (server-side only) for the speaking tutor
 * (Lena/Camille) and the AI translator.
 *
 * Provider: any OpenAI-compatible chat API, configured in env:
 *   AI_API_KEY       (required to go live — never exposed to the client)
 *   AI_API_BASE_URL  (default: Groq free tier https://api.groq.com/openai/v1)
 *   AI_MODEL         (optional primary-model override)
 *
 * Default model chain (verified available on Dev's Groq free account,
 * 2026-12-25 — llama-3.3-70b-versatile / llama-3.1-8b-instant return
 * 404 model_not_found there, so they are no longer used; a stale
 * AI_MODEL env still naming one of them is ignored):
 *   1. openai/gpt-oss-120b   (primary)
 *   2. openai/gpt-oss-20b    (fallback)
 *   3. qwen/qwen3.8-27b      (last resort)
 * Each model is tried in turn on provider error / empty reply, so one
 * retired or rate-limited model never takes the tutor/translator down.
 *
 * These are reasoning models: their thinking must never reach the user.
 * We ask gpt-oss for low reasoning effort, read only the final message
 * content, and strip any <think>…</think> block or code fence before
 * parsing JSON robustly (fenced or prose-wrapped JSON still parses).
 */

export const AI_BASE = (process.env.AI_API_BASE_URL || "https://api.groq.com/openai/v1").replace(/\/$/, "");
export const AI_KEY = process.env.AI_API_KEY || "";

const DEFAULT_MODELS = ["openai/gpt-oss-120b", "openai/gpt-oss-20b", "qwen/qwen3.8-27b"];
/** Models verified dead (404) on the current Groq account — never call them. */
const DEAD_MODELS = new Set(["llama-3.3-70b-versatile", "llama-3.1-8b-instant"]);

export function aiModels(): string[] {
  const override = (process.env.AI_MODEL || "").trim();
  const chain = override && !DEAD_MODELS.has(override)
    ? [override, ...DEFAULT_MODELS]
    : [...DEFAULT_MODELS];
  return [...new Set(chain)];
}

export const AI_PRIMARY_MODEL = aiModels()[0];

/** Remove reasoning traces / code fences so only the final answer remains. */
export function cleanAiText(raw: string): string {
  let text = String(raw ?? "");
  text = text.replace(/<think>[\s\S]*?<\/think>/gi, "");
  // Unclosed think block, or a stray closing tag with thinking before it.
  text = text.replace(/<think>[\s\S]*$/i, "");
  if (/<\/think>/i.test(text)) text = text.split(/<\/think>/i).pop() ?? "";
  text = text.replace(/^\s*```(?:json)?\s*/i, "").replace(/\s*```\s*$/i, "");
  return text.trim();
}

/** Parse JSON from a model reply, tolerating fences and surrounding prose. */
export function parseAiJson(raw: string): any | null {
  const text = cleanAiText(raw);
  if (!text) return null;
  try { return JSON.parse(text); } catch { /* try extraction below */ }
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start >= 0 && end > start) {
    try { return JSON.parse(text.slice(start, end + 1)); } catch { /* give up */ }
  }
  return null;
}

export type AiJsonResult = {
  /** Parsed JSON object, or null when the reply was plain text. */
  parsed: any | null;
  /** Cleaned final-answer text (reasoning stripped) — safe to show. */
  raw: string;
  model: string;
};

async function attempt(
  model: string,
  messages: { role: string; content: string }[],
  opts: { temperature: number; maxTokens: number; timeoutMs: number; jsonMode: boolean },
): Promise<AiJsonResult> {
  const res = await fetch(`${AI_BASE}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${AI_KEY}` },
    body: JSON.stringify({
      model,
      messages,
      temperature: opts.temperature,
      // Reasoning models spend tokens thinking before the answer; the
      // budget must cover both or the final JSON comes back empty.
      max_tokens: opts.maxTokens,
      ...(model.startsWith("openai/gpt-oss") ? { reasoning_effort: "low" } : {}),
      ...(opts.jsonMode ? { response_format: { type: "json_object" } } : {}),
    }),
    signal: AbortSignal.timeout(opts.timeoutMs),
  });
  if (!res.ok) {
    const detail = (await res.text().catch(() => "")).slice(0, 200);
    throw Object.assign(new Error("provider"), { status: res.status, detail, model });
  }
  const data: any = await res.json();
  // Only the final content — never message.reasoning / reasoning_content.
  const raw = cleanAiText(data?.choices?.[0]?.message?.content ?? "");
  if (!raw) throw Object.assign(new Error("empty"), { status: 502, model });
  return { parsed: parseAiJson(raw), raw, model };
}

/**
 * Ask the model chain for a JSON reply. Falls through to the next model
 * on any provider error or empty reply; a 400 (e.g. JSON mode rejected)
 * retries the same model once without JSON mode first.
 * Throws the last provider error when every model fails.
 */
export async function askAiJson(
  messages: { role: string; content: string }[],
  opts: { temperature?: number; maxTokens?: number; timeoutMs?: number; models?: string[] } = {},
): Promise<AiJsonResult> {
  const o = {
    temperature: opts.temperature ?? 0.7,
    maxTokens: opts.maxTokens ?? 1500,
    timeoutMs: opts.timeoutMs ?? 30000,
  };
  let lastError: any = null;
  for (const model of opts.models?.length ? opts.models : aiModels()) {
    try {
      return await attempt(model, messages, { ...o, jsonMode: true });
    } catch (e: any) {
      lastError = e;
      if (e?.status === 400) {
        try {
          return await attempt(model, messages, { ...o, jsonMode: false });
        } catch (e2: any) {
          lastError = e2;
        }
      }
    }
  }
  throw lastError ?? new Error("provider");
}

import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import type { LangCode } from "@/lib/content";
import { asCefr, tutorSystemPrompt, summaryPrompt, type SpeakingFocus } from "@/lib/speaking";

/**
 * Advanced AI speaking-practice chatbot (server-side only).
 *
 * The model is prompt-configured (not weight-trained) via src/lib/speaking.ts:
 * a human-like native friend (Lena/Camille), level-adaptive A1→C2, and
 * transcript-robust — it interprets the learner's INTENDED German/French even
 * when speech-to-text wrote English-looking words.
 *
 * Provider: any OpenAI-compatible chat API. Configure in Vercel env:
 *   AI_API_KEY       (required to go live — never exposed to the client)
 *   AI_API_BASE_URL  (default: Groq free tier https://api.groq.com/openai/v1)
 *   AI_MODEL         (default: llama-3.3-70b-versatile)
 *
 * Without AI_API_KEY this route honestly returns { ai:false } and the UI
 * falls back to the scripted course tutor — no fake AI replies. The moment
 * the key lands in env, this route goes live with no code change.
 * GET  → { ai: boolean, model?: string }
 * POST { lang, level:A1..C2, mode, focus, inputSource, history, message }
 *      → { ai:true, reply, interpreted, correction, pronunciation,
 *          chunk, shadow, suggestions[] }
 * Fixed language rule (Dev): same language in, understood and answered in
 * that same language — no English translation/explanation of user speech.
 * POST { ..., mode:"summary", history } → { ai:true, summary:{mistakes,
 *          chunks, canDo, nextStep} }
 */
const BASE = (process.env.AI_API_BASE_URL || "https://api.groq.com/openai/v1").replace(/\/$/, "");
const MODEL = process.env.AI_MODEL || "llama-3.3-70b-versatile";
const KEY = process.env.AI_API_KEY || "";

// Simple per-user rate limit: 30 AI messages / hour.
const hits = new Map<string, number[]>();
function rateLimited(uid: string) {
  const now = Date.now();
  const arr = (hits.get(uid) ?? []).filter((t) => now - t < 3600_000);
  if (arr.length >= 30) return true;
  arr.push(now); hits.set(uid, arr); return false;
}

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  return NextResponse.json({ ai: !!KEY, model: KEY ? MODEL : null });
}

async function askModel(messages: { role: string; content: string }[]) {
  const res = await fetch(`${BASE}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${KEY}` },
    body: JSON.stringify({ model: MODEL, messages, temperature: 0.8, max_tokens: 600, response_format: { type: "json_object" } }),
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) {
    const detail = (await res.text().catch(() => "")).slice(0, 200);
    throw Object.assign(new Error("provider"), { status: res.status, detail });
  }
  const data: any = await res.json();
  const raw = data?.choices?.[0]?.message?.content ?? "";
  try { return JSON.parse(raw); } catch { return { reply: raw }; }
}

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  if (!KEY) return NextResponse.json({ ai: false, error: "AI tutor not configured yet (AI_API_KEY missing)." }, { status: 503 });
  if (rateLimited(user.id))
    return NextResponse.json({ ai: true, error: "Rate limit: 30 AI messages per hour. Practise with the course tutor meanwhile." }, { status: 429 });

  const body = await req.json().catch(() => ({}));
  const lang: LangCode = body.lang === "fr" ? "fr" : "de";
  const level = asCefr(body.level);
  const mode = String(body.mode || "free").slice(0, 60);
  const focus: SpeakingFocus = ["fluency", "accuracy", "shadowing"].includes(body.focus) ? body.focus : "fluency";
  const inputSource = body.inputSource === "voice" ? "voice" : "text";
  const message = String(body.message || "").slice(0, 500).trim();
  const history = Array.isArray(body.history) ? body.history.slice(-16) : [];
  const histMsgs = history
    .filter((h: any) => h && typeof h.text === "string")
    .map((h: any) => ({ role: h.role === "you" ? "user" : "assistant", content: String(h.text).slice(0, 500) }));

  try {
    if (mode === "summary") {
      if (!histMsgs.length) return NextResponse.json({ error: "Nothing to summarise yet." }, { status: 400 });
      const parsed = await askModel([
        { role: "system", content: summaryPrompt(lang, level) },
        { role: "user", content: histMsgs.map((m: { role: string; content: string }) => `${m.role === "user" ? "Learner" : "Tutor"}: ${m.content}`).join("\n") },
      ]);
      const list = (v: any) => (Array.isArray(v) ? v.slice(0, 5).map((s: any) => String(s).slice(0, 250)) : []);
      return NextResponse.json({
        ai: true,
        summary: {
          mistakes: list(parsed.mistakes), chunks: list(parsed.chunks),
          canDo: String(parsed.canDo || "").slice(0, 300),
          nextStep: String(parsed.nextStep || "").slice(0, 300),
        },
      });
    }

    if (!message) return NextResponse.json({ error: "Empty message." }, { status: 400 });
    const parsed = await askModel([
      { role: "system", content: tutorSystemPrompt({ lang, level, mode, focus, inputSource }) },
      ...histMsgs,
      { role: "user", content: message },
    ]);
    const str = (v: any, n = 1000) => String(v || "").slice(0, n);
    return NextResponse.json({
      ai: true,
      reply: str(parsed.reply),
      interpreted: str(parsed.interpreted, 500), correction: str(parsed.correction, 500),
      pronunciation: str(parsed.pronunciation, 300), chunk: str(parsed.chunk, 250),
      shadow: str(parsed.shadow, 300),
      suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions.slice(0, 3).map((s: any) => String(s).slice(0, 200)) : [],
    });
  } catch (e: any) {
    if (e?.status) return NextResponse.json({ ai: true, error: `AI provider error (${e.status}). Try again in a moment.`, detail: e.detail }, { status: 502 });
    return NextResponse.json({ ai: true, error: "AI tutor unreachable right now. The course tutor still works below." }, { status: 502 });
  }
}

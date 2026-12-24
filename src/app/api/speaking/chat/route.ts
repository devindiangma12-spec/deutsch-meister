import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import type { LangCode } from "@/lib/content";

/**
 * Advanced AI speaking-practice chatbot (server-side only).
 *
 * Provider: any OpenAI-compatible chat API. Configure in Vercel env:
 *   AI_API_KEY       (required to go live — never exposed to the client)
 *   AI_API_BASE_URL  (default: Groq free tier https://api.groq.com/openai/v1)
 *   AI_MODEL         (default: llama-3.3-70b-versatile)
 * Gemini also works via its OpenAI-compatible endpoint
 * (https://generativelanguage.googleapis.com/v1beta/openai).
 *
 * Without AI_API_KEY this route honestly returns { ai:false } and the UI
 * falls back to the scripted course tutor — no fake AI replies.
 * GET  → { ai: boolean, model?: string }
 * POST { lang, level, mode, history:[{role,text}], message }
 *      → { ai:true, reply, english, correction, suggestions[] }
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

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  if (!KEY) return NextResponse.json({ ai: false, error: "AI tutor not configured yet (AI_API_KEY missing)." }, { status: 503 });
  if (rateLimited(user.id))
    return NextResponse.json({ ai: true, error: "Rate limit: 30 AI messages per hour. Practise with the course tutor meanwhile." }, { status: 429 });

  const body = await req.json().catch(() => ({}));
  const lang: LangCode = body.lang === "fr" ? "fr" : "de";
  const level = ["A1", "A2", "B1", "B2"].includes(body.level) ? body.level : "A1";
  const mode = String(body.mode || "free").slice(0, 40);
  const message = String(body.message || "").slice(0, 500).trim();
  const history = Array.isArray(body.history) ? body.history.slice(-12) : [];
  if (!message) return NextResponse.json({ error: "Empty message." }, { status: 400 });

  const langName = lang === "de" ? "German" : "French";
  const tutorName = lang === "de" ? "Lena" : "Camille";
  const system = `You are ${tutorName}, a warm native ${langName} speaking-practice tutor in the DeuFra app. The learner is CEFR ${level}, taught through English.
Mode: ${mode === "free" ? "free conversation" : `role-play scenario: ${mode}`}.
Rules:
- Reply mainly in natural, native-spoken ${langName} at ${level} level (short sentences at A1/A2, richer at B1/B2), like a real human today — particles, fillers and everyday chunks where natural, never bookish.
- Always end your reply with one easy question so the learner keeps speaking.
- If the learner made a mistake, gently correct it in the "correction" field with a one-line English explanation; if no mistake, correction = "".
- "english" = a faithful English translation of your reply.
- "suggestions" = 3 short suggested replies the learner could say next, in ${langName}, at their level.
- If the learner writes in English, answer in simple ${langName} and help them say it in ${langName}.
Respond ONLY with JSON: {"reply":"...","english":"...","correction":"...","suggestions":["...","...","..."]}`;

  const messages = [
    { role: "system", content: system },
    ...history
      .filter((h: any) => h && typeof h.text === "string")
      .map((h: any) => ({ role: h.role === "you" ? "user" : "assistant", content: String(h.text).slice(0, 500) })),
    { role: "user", content: message },
  ];

  try {
    const res = await fetch(`${BASE}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${KEY}` },
      body: JSON.stringify({ model: MODEL, messages, temperature: 0.7, max_tokens: 500, response_format: { type: "json_object" } }),
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) {
      const detail = (await res.text().catch(() => "")).slice(0, 200);
      return NextResponse.json({ ai: true, error: `AI provider error (${res.status}). Try again in a moment.`, detail }, { status: 502 });
    }
    const data: any = await res.json();
    const raw = data?.choices?.[0]?.message?.content ?? "";
    let parsed: any;
    try { parsed = JSON.parse(raw); } catch { parsed = { reply: raw }; }
    return NextResponse.json({
      ai: true,
      reply: String(parsed.reply || "").slice(0, 1000),
      english: String(parsed.english || "").slice(0, 1000),
      correction: String(parsed.correction || "").slice(0, 500),
      suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions.slice(0, 3).map((s: any) => String(s).slice(0, 200)) : [],
    });
  } catch {
    return NextResponse.json({ ai: true, error: "AI tutor unreachable right now. The course tutor still works below." }, { status: 502 });
  }
}

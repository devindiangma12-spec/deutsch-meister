import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { serialLessons, type LangCode } from "@/lib/content";
import { connectDb, LessonProgress } from "@/lib/db";
import { asCefr, tutorSystemPrompt, summaryPrompt, sanitizeLearnerVoice, sanitizeReply, sanitizeSummaryItems, type SpeakingFocus } from "@/lib/speaking";
import { AI_KEY, AI_PRIMARY_MODEL, askAiJson } from "@/lib/ai";

/**
 * Advanced AI speaking-practice chatbot (server-side only).
 *
 * The model is prompt-configured (not weight-trained) via src/lib/speaking.ts:
 * a human-like native friend (Lena/Camille), level-adaptive A1→C2, and
 * transcript-robust — it interprets the learner's INTENDED German/French even
 * when speech-to-text wrote English-looking words.
 *
 * Provider: any OpenAI-compatible chat API (see src/lib/ai.ts for the
 * model chain: openai/gpt-oss-120b → openai/gpt-oss-20b →
 * qwen/qwen3.8-27b on Groq free tier). Configure in Vercel env:
 *   AI_API_KEY       (required to go live — never exposed to the client)
 *   AI_API_BASE_URL  (default: Groq free tier https://api.groq.com/openai/v1)
 *   AI_MODEL         (optional primary-model override)
 *
 * Without AI_API_KEY this route honestly returns { ai:false } and the UI
 * falls back to the scripted course tutor — no fake AI replies. The moment
 * the key lands in env, this route goes live with no code change.
 * GET  → { ai: boolean, model?: string }
 * POST { lang, mode, focus, inputSource, history, message } — level is
 * derived server-side from course progress (no manual picker, Dev 2026-12-25)
 *      → { ai:true, reply, interpreted, correction, pronunciation,
 *          chunk, shadow, suggestions[] }
 * Fixed language rule (Dev): same language in, understood and answered in
 * that same language — no English translation/explanation of user speech.
 * POST { ..., mode:"summary", history } → { ai:true, summary:{mistakes,
 *          chunks, canDo, nextStep} }
 */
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
  return NextResponse.json({ ai: !!AI_KEY, model: AI_KEY ? AI_PRIMARY_MODEL : null });
}

async function askModel(messages: { role: string; content: string }[], fast = false) {
  // Model chain + reasoning-strip + robust JSON parse live in src/lib/ai.ts.
  // Plain-text fallback: cleaned final answer only, never thinking text.
  // Live voice turns must feel instant (Dev, 2026-12-29: reply took ~1 min):
  // small fast model first, tight token budget, 15s cap — the big reasoning
  // model at 30s × chain was the delay. Summary keeps the quality chain.
  const { parsed, raw } = await askAiJson(messages, fast
    ? { temperature: 0.8, maxTokens: 700, timeoutMs: 15000, models: ["openai/gpt-oss-20b", "openai/gpt-oss-120b"] }
    : { temperature: 0.8, maxTokens: 1500, timeoutMs: 30000 });
  return parsed ?? { reply: raw };
}

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  if (!AI_KEY) return NextResponse.json({ ai: false, error: "AI tutor not configured yet (AI_API_KEY missing)." }, { status: 503 });
  if (rateLimited(user.id))
    return NextResponse.json({ ai: true, error: "Rate limit: 30 AI messages per hour. Practise with the course tutor meanwhile." }, { status: 429 });

  const body = await req.json().catch(() => ({}));
  const lang: LangCode = body.lang === "fr" ? "fr" : "de";
  // Auto level: level of the next unfinished lesson (Pre-A1 -> A1 speaking,
  // all done -> C2). Client-sent level is ignored on purpose.
  await connectDb();
  const done = new Set((await LessonProgress.distinct("slug", { userId: user.id })).filter(Boolean));
  const nextLesson = serialLessons(lang).find((l) => !done.has(l.slug));
  const level = asCefr(nextLesson?.level ?? "C2");
  const mode = String(body.mode || "free").slice(0, 60);
  const focus: SpeakingFocus = ["fluency", "accuracy", "shadowing"].includes(body.focus) ? body.focus : "fluency";
  const inputSource = body.inputSource === "voice" ? "voice" : "text";
  const message = String(body.message || "").slice(0, 500).trim();
  const history = Array.isArray(body.history) ? body.history.slice(-8) : [];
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
      const learnerText = histMsgs.filter((m: any) => m.role === "user").map((m: any) => m.content).join(" ");
      const tutorText = histMsgs.filter((m: any) => m.role !== "user").map((m: any) => m.content).join(" ");
      return NextResponse.json({
        ai: true,
        summary: {
          mistakes: sanitizeSummaryItems(lang, learnerText, tutorText, list(parsed.mistakes)),
          chunks: sanitizeSummaryItems(lang, learnerText, tutorText, list(parsed.chunks)),
          canDo: String(parsed.canDo || (lang === "de" ? `Du kannst auf ${level}-Niveau ein Gespräch führen.` : `Tu peux tenir une conversation au niveau ${level}.`)).slice(0, 300),
          nextStep: String(parsed.nextStep || (lang === "de" ? "Noch einmal, ein bisschen schneller." : "Encore une fois, un peu plus vite.")).slice(0, 300),
        },
      });
    }

    if (!message) return NextResponse.json({ error: "Empty message." }, { status: 400 });
    const parsed = await askModel([
      { role: "system", content: tutorSystemPrompt({ lang, level, mode, focus, inputSource }) },
      ...histMsgs,
      { role: "user", content: message },
    ], true);
    const str = (v: any, n = 1000) => String(v || "").slice(0, n);
    // Place-assumption filter: chunk/suggestions are the learner's voice —
    // Berlin/Deutschland (Paris/Lyon) never appears there unless the
    // learner said it. Reply sentences assuming they live there are
    // neutralised. Shadowing: interpreted is the learner's repeat, never
    // the tutor's next shadow sentence.
    const learnerText = [...histMsgs.filter((m: any) => m.role === "user").map((m: any) => m.content), message].join(" ");
    const rawSuggestions = Array.isArray(parsed.suggestions) ? parsed.suggestions.slice(0, 3).map((s: any) => String(s).slice(0, 200)) : [];
    const clean = sanitizeLearnerVoice(lang, learnerText, str(parsed.chunk, 250), rawSuggestions);
    return NextResponse.json({
      ai: true,
      reply: sanitizeReply(lang, learnerText, str(parsed.reply)),
      interpreted: focus === "shadowing" ? message : str(parsed.interpreted, 500),
      correction: str(parsed.correction, 500),
      pronunciation: str(parsed.pronunciation, 300), chunk: clean.chunk,
      shadow: str(parsed.shadow, 300),
      suggestions: clean.suggestions,
    });
  } catch (e: any) {
    if (e?.status) return NextResponse.json({ ai: true, error: `AI provider error (${e.status}). Try again in a moment.`, detail: e.detail }, { status: 502 });
    return NextResponse.json({ ai: true, error: "AI tutor unreachable right now. The course tutor still works below." }, { status: 502 });
  }
}

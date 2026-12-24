import { NextResponse } from "next/server";
import { awardXp, connectDb, SpeakingSession } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import type { LangCode } from "@/lib/content";
import { asCefr } from "@/lib/speaking";

/**
 * POST { lang, scenario, level?, focus?, turns?, summary? }
 * Speaking-practice completion: +15 XP on that language only, and the
 * end-of-session summary (mistakes, new chunks, can-do achieved, next step)
 * is saved to that language's own progress.
 */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const lang: LangCode = body.lang === "fr" ? "fr" : "de";
  await awardXp(user.id, 15, lang);

  const s = body.summary ?? {};
  const list = (v: any) => (Array.isArray(v) ? v.slice(0, 5).map((x: any) => String(x).slice(0, 250)) : []);
  let sessionId: string | null = null;
  try {
    await connectDb();
    const doc = await SpeakingSession.create({
      userId: user.id, language: lang, level: asCefr(body.level),
      mode: String(body.scenario || "free").slice(0, 60),
      focus: ["fluency", "accuracy", "shadowing"].includes(body.focus) ? body.focus : "fluency",
      turns: Math.min(200, Math.max(0, Number(body.turns) || 0)),
      mistakes: list(s.mistakes), chunks: list(s.chunks),
      canDo: String(s.canDo || "").slice(0, 300) || undefined,
      nextStep: String(s.nextStep || "").slice(0, 300) || undefined,
    });
    sessionId = String(doc._id);
  } catch { /* XP already awarded; summary save is best-effort */ }

  return NextResponse.json({ ok: true, xpAwarded: 15, language: lang, sessionId });
}

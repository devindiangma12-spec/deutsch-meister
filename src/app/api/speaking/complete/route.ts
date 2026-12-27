import { NextResponse } from "next/server";
import { awardXp, connectDb, SpeakingSession } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import type { LangCode } from "@/lib/content";
import { asCefr } from "@/lib/speaking";

/**
 * GET ?lang=de|fr → last speaking sessions (summary history on the page).
 * POST { lang, scenario, level?, focus?, turns?, sessionKey?, summary? }
 * Speaking-practice completion: +15 XP on that language only, summary saved.
 * XP is deduped per client sessionKey, needs at least 1 real turn, and is
 * capped at 3 rewarded sessions/day/language — repeated Finish taps or
 * reloads cannot farm XP (live-test audit, 2026-12-28).
 */
export async function GET(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  const lang: LangCode = new URL(req.url).searchParams.get("lang") === "fr" ? "fr" : "de";
  await connectDb();
  const sessions = await SpeakingSession.find({ userId: user.id, language: lang })
    .sort({ createdAt: -1 }).limit(3)
    .select("level mode focus turns mistakes chunks canDo nextStep xpAwarded createdAt").lean();
  return NextResponse.json({ sessions });
}

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const lang: LangCode = body.lang === "fr" ? "fr" : "de";
  const turns = Math.min(200, Math.max(0, Number(body.turns) || 0));
  const sessionKey = String(body.sessionKey || "").slice(0, 80) || undefined;

  await connectDb();
  if (sessionKey) {
    const existing = await SpeakingSession.findOne({ userId: user.id, sessionKey }).select("_id").lean();
    if (existing) return NextResponse.json({ ok: true, xpAwarded: 0, deduped: true, language: lang, sessionId: String(existing._id) });
  }
  const startOfDay = new Date(); startOfDay.setUTCHours(0, 0, 0, 0);
  const rewardedToday = await SpeakingSession.countDocuments({
    userId: user.id, language: lang, xpAwarded: { $gt: 0 }, createdAt: { $gte: startOfDay },
  });
  const xpAwarded = turns >= 1 && rewardedToday < 3 ? 15 : 0;

  const s = body.summary ?? {};
  const list = (v: any) => (Array.isArray(v) ? v.slice(0, 5).map((x: any) => String(x).slice(0, 250)) : []);
  let sessionId: string | null = null;
  try {
    const doc = await SpeakingSession.create({
      userId: user.id, language: lang, level: asCefr(body.level),
      mode: String(body.scenario || "free").slice(0, 60),
      focus: ["fluency", "accuracy", "shadowing"].includes(body.focus) ? body.focus : "fluency",
      turns, sessionKey, xpAwarded,
      mistakes: list(s.mistakes), chunks: list(s.chunks),
      canDo: String(s.canDo || "").slice(0, 300) || undefined,
      nextStep: String(s.nextStep || "").slice(0, 300) || undefined,
    });
    sessionId = String(doc._id);
  } catch { /* summary save is best-effort */ }
  if (xpAwarded > 0) await awardXp(user.id, xpAwarded, lang);

  return NextResponse.json({ ok: true, xpAwarded, language: lang, sessionId });
}

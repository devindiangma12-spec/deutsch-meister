import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { awardXp } from "@/lib/db";
import { dueReviewRounds, recordSpacedResult, spacedStats } from "@/lib/review";
import type { LangCode } from "@/lib/content";

/** Daily 2-minute spaced review (1/3/7/14/30 days). GET due rounds +
 *  stats; POST one result {itemKey, ok, form} (+2 XP when correct). */
export async function GET(req: Request) {
  const user = await currentUser();
  const lang: LangCode = new URL(req.url).searchParams.get("lang") === "fr" ? "fr" : "de";
  if (!user) return NextResponse.json({ guest: true, rounds: [], due: 0, mastered: 0 });
  const [{ rounds, dueCount }, stats] = await Promise.all([
    dueReviewRounds(user.id, lang), spacedStats(user.id, lang),
  ]);
  return NextResponse.json({ rounds, due: stats.due, dueNow: dueCount,
    mastered: stats.mastered, pending: stats.pending });
}

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required.", guest: true }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const lang: LangCode = body.lang === "fr" ? "fr" : "de";
  if (!body.itemKey) return NextResponse.json({ error: "itemKey required." }, { status: 400 });
  const result = await recordSpacedResult(user.id, lang, String(body.itemKey), !!body.ok, body.form);
  if (!result) return NextResponse.json({ error: "Item not found." }, { status: 404 });
  if (body.ok) await awardXp(user.id, 2, lang);
  return NextResponse.json({ ok: true, ...result });
}

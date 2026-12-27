import { NextResponse } from "next/server";
import { connectDb, ItemProgress, LessonProgress } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { cardsFor, reachedPool, FINISH_FIRST_LESSON, type LangCode } from "@/lib/content";
import { NEW_CARD_CAPS, REVIEW_BACKLOG_CAP } from "@/lib/fsrs";

/** GET ?lang=de&limit=20 — FSRS due reviews first (backlog-capped), then new
 *  cards up to today's remaining new-card cap. NEW cards are gated to
 *  lessons already reached (Dev, 2026-12-25): a learner who has finished
 *  no lesson gets locked:true + "Finish your first lesson first", and
 *  A2/B1+ words never appear before their lessons. Reviews of cards
 *  already started always stay available. */
export async function GET(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  await connectDb();
  const url = new URL(req.url);
  const lang: LangCode = url.searchParams.get("lang") === "fr" ? "fr" : "de";
  const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit")) || 20));
  const cards = cardsFor(lang);
  const bySlug = new Map(cards.map((c) => [c.slug, c]));
  const [doneList, progress] = await Promise.all([
    LessonProgress.distinct("slug", { userId: user.id }),
    ItemProgress.find({ userId: user.id, language: lang }).lean(),
  ]);
  const doneSlugs = new Set(doneList.filter(Boolean));
  const pool = reachedPool(lang, doneSlugs);
  if (pool.locked) {
    return NextResponse.json({
      locked: true, message: FINISH_FIRST_LESSON, cards: [],
      counts: { total: 0, started: 0, mastered: 0, unlocked: 0, totalCards: pool.totalCards },
      loadCap: null,
    });
  }
  const started = new Set(progress.map((p: any) => p.slug));
  const today = new Date().toISOString().slice(0, 10);
  const newToday = progress.filter((p: any) => p.firstSeenDay === today).length;
  // Learner level = highest level with started cards, default A1.
  const levelOrder = ["A1", "A2", "B1", "B2"];
  const learnerLevel = levelOrder.filter((l) => progress.some((p: any) => p.level === l)).pop() ?? "A1";
  const cap = NEW_CARD_CAPS[learnerLevel] ?? 8;
  const newAllowance = Math.max(0, cap - newToday);

  const due = progress
    .filter((p: any) => new Date(p.dueAt) <= new Date() && bySlug.has(p.slug))
    .sort((a: any, b: any) => +new Date(a.dueAt) - +new Date(b.dueAt))
    .slice(0, Math.min(limit, REVIEW_BACKLOG_CAP))
    .map((p: any) => ({ ...bySlug.get(p.slug), id: p.slug, kind: "review" }));
  let fresh: any[] = [];
  if (due.length < limit && newAllowance > 0) {
    fresh = pool.unlocked
      .filter((c) => !started.has(c.slug))
      .sort((a, b) => (levelOrder.indexOf(a.level) === -1 ? 99 : levelOrder.indexOf(a.level)) - (levelOrder.indexOf(b.level) === -1 ? 99 : levelOrder.indexOf(b.level)) || a.theme.localeCompare(b.theme))
      .slice(0, Math.min(limit - due.length, newAllowance))
      .map((c) => ({ ...c, id: c.slug, kind: "new" }));
  }
  const mastered = progress.filter((p: any) => p.intervalDays >= 21).length;
  return NextResponse.json({
    cards: [...due, ...fresh],
    counts: { total: pool.unlocked.length, started: started.size, mastered,
      unlocked: pool.unlocked.length, totalCards: pool.totalCards },
    loadCap: { level: learnerLevel, cap, newToday, newAllowance },
  });
}

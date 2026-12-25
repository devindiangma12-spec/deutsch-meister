import { NextResponse } from "next/server";
import { connectDb, ItemProgress, Mistake, LessonProgress } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { cardsFor, serialLessons, contentCounts, type LangCode } from "@/lib/content";

/**
 * GET /api/daily?lang=de — the serial daily flow (research §11):
 * 1 revision → 2 mistake repair → 3 new lesson → 4 input → 5 speaking → 6 wrap-up.
 * Also returns can-do portfolio + honest content counts.
 */
export async function GET(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  await connectDb();
  const lang: LangCode = new URL(req.url).searchParams.get("lang") === "fr" ? "fr" : "de";
  const lessons = serialLessons(lang);
  const [progress, mistakes, doneLessons] = await Promise.all([
    ItemProgress.find({ userId: user.id, language: lang }).lean(),
    Mistake.find({ userId: user.id, language: lang, repaired: false }).sort({ createdAt: -1 }).limit(10).lean(),
    LessonProgress.distinct("slug", { userId: user.id }),
  ]);
  const done = new Set(doneLessons.filter(Boolean));
  const dueCount = progress.filter((p: any) => new Date(p.dueAt) <= new Date()).length;
  const nextLesson = lessons.find((l) => !done.has(l.slug)) ?? null;
  const canDos = lessons.filter((l) => l.kind === "unit" && l.role.startsWith("Dialogue"))
    .map((l) => ({ unit: l.unit, canDo: l.canDo, achieved: done.has(l.slug.replace(":l1", ":l6")) }));
  return NextResponse.json({
    lang, counts: contentCounts()[lang],
    flow: [
      { step: 1, name: "Revision (FSRS)", detail: dueCount ? `${dueCount} cards due` : "Nothing due — great", href: `/learn/flashcards?lang=${lang}`, done: dueCount === 0 },
      { step: 2, name: "Mistake repair", detail: mistakes.length ? `${mistakes.length} mistakes to repair` : "No open mistakes", href: `/learn/quiz?lang=${lang}&mode=repair`, done: mistakes.length === 0 },
      { step: 3, name: "Continue your lesson", detail: nextLesson ? nextLesson.title : "All published lessons done",
        href: nextLesson ? `/learn/lesson/${encodeURIComponent(nextLesson.slug)}` : `/learn/lessons?lang=${lang}`, done: !nextLesson },
      { step: 4, name: "Listening + reading input", detail: "Unit dialogue: listen first, then read",
        href: nextLesson ? `/learn/lesson/${encodeURIComponent(nextLesson.slug)}` : `/learn/lessons?lang=${lang}`, done: false },
      { step: 5, name: "Speaking", detail: "Say the dialogue lines out loud, then answer in your own words",
        href: nextLesson ? `/learn/lesson/${encodeURIComponent(nextLesson.slug)}` : `/learn/lessons?lang=${lang}`, done: false },
      { step: 6, name: "Wrap-up (English)", detail: "What can you do now that you could not do yesterday?", href: "/dashboard", done: false },
    ],
    mistakes: mistakes.map((m: any) => ({ id: String(m._id), slug: m.slug, prompt: m.prompt, expected: m.expected })),
    nextLesson: nextLesson && { slug: nextLesson.slug, title: nextLesson.title, unit: nextLesson.unit, role: nextLesson.role, canDo: nextLesson.canDo },
    canDos, lessonsDone: lessons.filter((l) => done.has(l.slug)).length, lessonsTotal: lessons.length,
    cardsStarted: progress.length, cardsTotal: cardsFor(lang).length,
  });
}

/** POST { mistakeId } — mark a mistake repaired after successful recall. */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  const { mistakeId } = await req.json().catch(() => ({}));
  if (!mistakeId) return NextResponse.json({ error: "mistakeId required." }, { status: 400 });
  await connectDb();
  // Repairing here also retires the mistake-review item, so it is not
  // injected into a later lesson after being fixed in the daily flow.
  await Mistake.updateOne({ _id: mistakeId, userId: user.id },
    { repaired: true, retired: true, reviewDueLessonOrder: null });
  return NextResponse.json({ ok: true });
}

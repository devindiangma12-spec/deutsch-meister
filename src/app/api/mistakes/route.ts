import { NextResponse } from "next/server";
import { connectDb, Mistake } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { serialLessons, type LangCode } from "@/lib/content";
import { applyAttempt, itemKeyFor, type Attempt, type ReviewForm } from "@/lib/mistake-review";
import { dueReviewsFor, mistakeDocToItem } from "@/lib/mistakes-server";
import { seedSpacedItems } from "@/lib/review";

/**
 * Mistake-review rule (Dev, 2026-12-25) — see lib/mistake-review.ts.
 * GET  /api/mistakes?lang=de&lesson=<slug>  (or &lessonOrder=<n>)
 *      → up to 3 review items due in that lesson (earlier-lesson
 *        mistakes, varied form on injection). Guests get { guest: true }
 *        and use the same logic in localStorage.
 * POST { lang, targetText, english?, form, ok, lessonOrder, lessonSlug?,
 *        isReview?, given? } → record one answered round; returns the
 *        item's new state (due lesson / correctCount / retired).
 */

const FORMS: ReviewForm[] = ["choice", "order", "type", "listen", "speak"];

export async function GET(req: Request) {
  const user = await currentUser();
  const params = new URL(req.url).searchParams;
  const lang: LangCode = params.get("lang") === "fr" ? "fr" : "de";
  if (!user) return NextResponse.json({ reviews: [], guest: true });
  const lesson = params.get("lesson");
  const lessonOrder = lesson
    ? serialLessons(lang).findIndex((l) => l.slug === lesson)
    : Number(params.get("lessonOrder"));
  if (!Number.isFinite(lessonOrder) || lessonOrder < 0) {
    return NextResponse.json({ error: "lesson or lessonOrder required." }, { status: 400 });
  }
  await connectDb();
  const reviews = await dueReviewsFor(user.id, lang, lessonOrder);
  return NextResponse.json({ reviews, lessonOrder });
}

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required.", guest: true }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const lang: LangCode = body.lang === "fr" ? "fr" : "de";
  const attempt: Attempt = {
    targetText: String(body.targetText ?? "").trim(),
    english: body.english ? String(body.english) : undefined,
    form: FORMS.includes(body.form) ? body.form : "choice",
    ok: !!body.ok,
    lessonOrder: Number(body.lessonOrder),
    isReview: !!body.isReview,
    skipped: !!body.skipped,
  };
  if (!attempt.targetText || !Number.isFinite(attempt.lessonOrder) || attempt.lessonOrder < 0) {
    return NextResponse.json({ error: "targetText and lessonOrder required." }, { status: 400 });
  }
  await connectDb();
  const itemKey = itemKeyFor(attempt.targetText);
  const existing = await Mistake.findOne({ userId: user.id, language: lang, itemKey }).lean();
  const next = applyAttempt(existing ? mistakeDocToItem(existing) : null, attempt);
  if (!next) return NextResponse.json({ ok: true, tracked: false });
  const doc = await Mistake.findOneAndUpdate(
    { userId: user.id, language: lang, itemKey },
    {
      $set: {
        ...next, language: lang, expected: next.targetText,
        given: body.given ? String(body.given) : existing?.given,
        lessonSlug: body.lessonSlug ?? existing?.lessonSlug,
        // Dashboard/daily "mistakes to repair" = still-active review items.
        repaired: !!next.retired,
      },
    },
    { upsert: true, new: true },
  ).lean();
  if (!attempt.ok) {
    // Mistakes also enter the 1/3/7/14/30-day spaced queue.
    const lesson = body.lessonSlug
      ? serialLessons(lang).find((l) => l.slug === body.lessonSlug) : null;
    await seedSpacedItems(user.id, lang, [{
      targetText: attempt.targetText, english: attempt.english,
      unitNumber: lesson?.unitNumber ?? 0, level: lesson?.level,
    }], "mistake").catch(() => null);
  }
  return NextResponse.json({ ok: true, tracked: true, item: mistakeDocToItem(doc) });
}

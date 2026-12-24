import { NextResponse } from "next/server";
import { connectDb, ItemProgress, Mistake, awardXp } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { cardBySlug } from "@/lib/content";
import { fsrsReview } from "@/lib/fsrs";

/** POST { slug|vocabId, grade } grade 0=Again 1=Hard 2=Good 3=Easy (FSRS). */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const slug = body.slug ?? body.vocabId;
  const grade = body.grade;
  if (!slug || ![0, 1, 2, 3].includes(grade)) {
    return NextResponse.json({ error: "slug and grade (0-3) required." }, { status: 400 });
  }
  const card = cardBySlug(slug);
  if (!card) return NextResponse.json({ error: "Card not found." }, { status: 404 });
  await connectDb();
  const prev = await ItemProgress.findOne({ userId: user.id, slug }).lean();
  const elapsed = prev?.lastReviewedAt ? (Date.now() - +new Date(prev.lastReviewedAt)) / 864e5 : 0;
  const next = fsrsReview(prev ? { stability: prev.stability, difficulty: prev.difficulty, reps: prev.reps, lapses: prev.lapses } : null, grade, elapsed);
  await ItemProgress.updateOne(
    { userId: user.id, slug },
    { language: card.language, level: card.level, stability: next.stability, difficulty: next.difficulty,
      intervalDays: next.intervalDays, reps: next.reps, lapses: next.lapses, dueAt: next.dueAt,
      lastReviewedAt: new Date(), ...(prev ? {} : { firstSeenDay: new Date().toISOString().slice(0, 10) }) },
    { upsert: true },
  );
  if (grade === 0) {
    await Mistake.create({ userId: user.id, slug, language: card.language,
      prompt: card.word, expected: card.english, given: "Again" });
  }
  await awardXp(user.id, grade === 0 ? 2 : 10, card.language);
  return NextResponse.json({ ok: true, intervalDays: next.intervalDays, dueAt: next.dueAt, stability: Math.round(next.stability * 10) / 10 });
}

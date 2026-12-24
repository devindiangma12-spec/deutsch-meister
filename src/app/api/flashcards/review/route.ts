import { NextResponse } from "next/server";
import { connectDb, Vocabulary, CardProgress, awardXp } from "@/lib/db";
import { currentUser } from "@/lib/auth";

/** POST { vocabId, grade } grade: 0=Again 1=Hard 2=Good 3=Easy (SM-2 style). */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  const { vocabId, grade } = await req.json().catch(() => ({}));
  if (!vocabId || ![0, 1, 2, 3].includes(grade)) {
    return NextResponse.json({ error: "vocabId and grade (0-3) required." }, { status: 400 });
  }
  await connectDb();
  if (!(await Vocabulary.exists({ _id: vocabId }))) {
    return NextResponse.json({ error: "Card not found." }, { status: 404 });
  }
  const prev = await CardProgress.findOne({ userId: user.id, vocabId });
  let interval = prev?.intervalDays ?? 0;
  let ease = prev?.ease ?? 2.5;
  const reps = (prev?.reps ?? 0) + 1;
  let lapses = prev?.lapses ?? 0;
  if (grade === 0) { interval = 0; lapses++; ease = Math.max(1.3, ease - 0.2); }
  else if (grade === 1) { interval = Math.max(1, interval * 1.2); ease = Math.max(1.3, ease - 0.15); }
  else if (grade === 2) { interval = interval === 0 ? 1 : interval * ease; }
  else { interval = interval === 0 ? 4 : interval * ease * 1.3; ease += 0.15; }
  interval = Math.min(interval, 365);
  const dueAt = new Date(Date.now() + interval * 864e5);
  await CardProgress.updateOne(
    { userId: user.id, vocabId },
    { intervalDays: interval, ease, reps, lapses, dueAt, lastReviewedAt: new Date() },
    { upsert: true },
  );
  await awardXp(user.id, grade === 0 ? 2 : 10);
  return NextResponse.json({ ok: true, intervalDays: Math.round(interval * 10) / 10, dueAt });
}

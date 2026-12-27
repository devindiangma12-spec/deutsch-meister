import mongoose from "mongoose";
import { connectDb, SpacedReview } from "./db";
import { itemKeyFor, buildReviewRound, type ReviewForm } from "./mistake-review";
import type { LangCode } from "./content";
import type { Round } from "./activities";

/**
 * Spaced retention (deep course, Dev 2026-12-25): cleared-lesson items
 * and mistakes return after 1 → 3 → 7 → 14 → 30 days, each time in a
 * varied form (never the identical question unless the mistake repeats).
 * Mastered = passed the 30-day review. Daily review is capped small
 * (8 items, ~2 minutes) so it stays friendly, never a grind.
 */
export const REVIEW_INTERVALS_DAYS = [1, 3, 7, 14, 30];
export const DAILY_REVIEW_CAP = 8;

export async function seedSpacedItems(
  userId: string, lang: LangCode,
  items: { targetText: string; english?: string; unitNumber?: number; level?: string }[],
  source: string,
) {
  if (!items.length) return;
  await connectDb();
  const dueAt = new Date(Date.now() + REVIEW_INTERVALS_DAYS[0] * 864e5);
  await Promise.all(items.map((it) => SpacedReview.updateOne(
    { userId, language: lang, itemKey: itemKeyFor(it.targetText) },
    { $setOnInsert: {
        userId, language: lang, itemKey: itemKeyFor(it.targetText),
        targetText: it.targetText, english: it.english,
        unitNumber: it.unitNumber ?? 0, level: it.level, source,
        stage: 0, dueAt, correctCount: 0, mistakeCount: 0, mastered: false,
      } },
    { upsert: true },
  ).catch(() => null)));
}

export async function spacedStats(userId: string, lang: LangCode) {
  await connectDb();
  const now = new Date();
  // ONE aggregation for everything (was 3 counts + 1 aggregation):
  // per-unit mastered/total plus due/pending, summed in JS.
  const byUnit = await SpacedReview.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId), language: lang } },
    { $group: { _id: "$unitNumber",
        mastered: { $sum: { $cond: ["$mastered", 1, 0] } },
        pending: { $sum: { $cond: ["$mastered", 0, 1] } },
        due: { $sum: { $cond: [{ $and: [{ $ne: ["$mastered", true] }, { $lte: ["$dueAt", now] }] }, 1, 0] } },
        total: { $sum: 1 } } },
  ]).catch(() => []);
  const unitMastery: Record<number, { mastered: number; total: number }> = {};
  let due = 0, mastered = 0, pending = 0;
  for (const r of byUnit as any[]) {
    unitMastery[r._id ?? 0] = { mastered: r.mastered, total: r.total };
    due += r.due ?? 0; mastered += r.mastered ?? 0; pending += r.pending ?? 0;
  }
  return { due, mastered, pending, unitMastery };
}

/** Due items as playable rounds (varied form by stage) + distractor pool. */
export async function dueReviewRounds(userId: string, lang: LangCode, cap = DAILY_REVIEW_CAP) {
  await connectDb();
  const [due, poolDocs] = await Promise.all([
    SpacedReview.find({ userId, language: lang, mastered: false, dueAt: { $lte: new Date() } })
      .sort({ dueAt: 1 }).limit(cap).lean(),
    SpacedReview.find({ userId, language: lang }).select("targetText english -_id").limit(60).lean(),
  ]);
  const pool = (poolDocs as any[]).filter((d) => d.english)
    .map((d) => ({ targetText: d.targetText, english: d.english }));
  const rounds: (Round & { itemKey: string })[] = [];
  due.forEach((d: any, i: number) => {
    const round = buildReviewRound({
      itemKey: d.itemKey, targetText: d.targetText, english: d.english,
      formUsed: d.formUsed as ReviewForm | undefined,
      correctCount: d.correctCount ?? 0, mistakeCount: d.mistakeCount ?? 0,
      reviewDueLessonOrder: null,
      repeatSameForm: (d.mistakeCount ?? 0) > 0 && d.stage === 0 && !!d.formUsed,
    }, lang, pool, Date.now() % 100000 + i * 131);
    if (round) rounds.push({ ...round, itemKey: d.itemKey });
  });
  return { rounds, dueCount: due.length };
}

export async function recordSpacedResult(
  userId: string, lang: LangCode, itemKey: string, ok: boolean, form?: string,
) {
  await connectDb();
  const doc = await SpacedReview.findOne({ userId, language: lang, itemKey });
  if (!doc) return null;
  doc.formUsed = form ?? doc.formUsed;
  doc.lastReviewedAt = new Date();
  if (ok) {
    doc.correctCount = (doc.correctCount ?? 0) + 1;
    if (doc.stage >= REVIEW_INTERVALS_DAYS.length - 1) {
      doc.mastered = true; // passed the 30-day review = truly learned
    } else {
      doc.stage += 1;
      doc.dueAt = new Date(Date.now() + REVIEW_INTERVALS_DAYS[doc.stage] * 864e5);
    }
  } else {
    doc.mistakeCount = (doc.mistakeCount ?? 0) + 1;
    doc.stage = 0; // gentle restart at 1 day — no punishment, just sooner
    doc.dueAt = new Date(Date.now() + REVIEW_INTERVALS_DAYS[0] * 864e5);
  }
  await doc.save();
  return { itemKey, mastered: !!doc.mastered, stage: doc.stage, dueAt: doc.dueAt };
}

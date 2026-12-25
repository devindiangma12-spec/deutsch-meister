import { Mistake } from "@/lib/db";
import type { LangCode } from "@/lib/content";
import { dueItems, MAX_REVIEW_ROUNDS, type ReviewItem } from "@/lib/mistake-review";

/** Server side of the mistake-review rule (lib/mistake-review.ts):
 *  MongoDB reads shared by /api/mistakes and /api/activities. */

export function mistakeDocToItem(doc: any): ReviewItem {
  return {
    itemKey: doc.itemKey, targetText: doc.targetText ?? doc.expected ?? "",
    english: doc.english, formUsed: doc.formUsed,
    correctCount: doc.correctCount ?? 0, mistakeCount: doc.mistakeCount ?? 0,
    reviewDueLessonOrder: doc.reviewDueLessonOrder ?? null,
    lastMistakeLessonOrder: doc.lastMistakeLessonOrder,
    lastCorrectLessonOrder: doc.lastCorrectLessonOrder,
    repeatSameForm: !!doc.repeatSameForm, retired: !!doc.retired,
  };
}

/** Up to 3 review items due in this lesson (mistake was in an earlier
 *  lesson, not retired) — injected into the lesson activity. */
export async function dueReviewsFor(userId: string, lang: LangCode, lessonOrder: number) {
  const docs = await Mistake.find({
    userId, language: lang, itemKey: { $type: "string" },
    retired: { $ne: true },
    reviewDueLessonOrder: { $lte: lessonOrder },
    lastMistakeLessonOrder: { $lt: lessonOrder },
  }).lean();
  return dueItems(docs.map(mistakeDocToItem), lessonOrder, MAX_REVIEW_ROUNDS);
}

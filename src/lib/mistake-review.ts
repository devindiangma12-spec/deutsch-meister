import type { Round } from "@/lib/activities";
import { normOption, pickUniqueOptions } from "@/lib/options";

/**
 * Mistake-review rule (Dev, 2026-12-25): a child mistakes an item → the
 * pass gate already repeats that same question in the same lesson until
 * it is right. After that, the item comes back 1–2 times in a LATER,
 * DIFFERENT lesson, in a VARIED question form (choice → order → type →
 * listen → speak rotation) — never the same question again and again.
 * The same form is re-queued once ONLY if the child repeats the mistake
 * on review. Two correct reviews in later lessons retire the item.
 * Otherwise we teach forward, lesson by lesson.
 *
 * This module is pure logic shared by the server (MongoDB via
 * /api/mistakes) and guests (localStorage, same transitions). It must
 * never import content/db — ActivityGame bundles it on the client.
 */
export type ReviewForm = "choice" | "order" | "type" | "listen" | "speak";
export const FORM_ROTATION: ReviewForm[] = ["choice", "order", "type", "listen", "speak"];
export const MAX_REVIEW_ROUNDS = 3;
export const CORRECT_REVIEWS_TO_RETIRE = 2;

export type ReviewItem = {
  itemKey: string;          // normalized targetText — one item per user+language
  targetText: string;       // word/sentence in the target language
  english?: string;         // its meaning
  formUsed?: ReviewForm;    // form of the last question asked for this item
  correctCount: number;     // correct reviews in later lessons (0..2)
  mistakeCount: number;
  reviewDueLessonOrder: number | null; // serial lesson index when review is due
  lastMistakeLessonOrder?: number;
  lastCorrectLessonOrder?: number;
  repeatSameForm?: boolean; // repeated mistake → same form once more
  retired?: boolean;
};

export type Attempt = {
  targetText: string;
  english?: string;
  form: ReviewForm;
  ok: boolean;
  lessonOrder: number;      // serial index of the lesson being played
  isReview?: boolean;
  /** Skip rule (Dev, 2026-12-27): user skipped this question — it is
   *  removed for this lesson and asked again in a later lesson via
   *  this same review queue (due next lesson, varied form). */
  skipped?: boolean;
};

/** One item = one target word/sentence, however it was asked. */
export function itemKeyFor(targetText: string): string {
  return targetText.toLowerCase().trim().replace(/\s+/g, " ").replace(/[.!?]+$/, "");
}

/**
 * Apply one answered round to an item (or create it on a first mistake).
 * Returns the next state, or null when nothing needs tracking (a correct
 * answer for an item never mistaked — teach forward, no record).
 */
export function applyAttempt(item: ReviewItem | null, a: Attempt): ReviewItem | null {
  const key = itemKeyFor(a.targetText);
  if (!key) return item;
  if (!a.ok || a.skipped) { // wrong or skipped → returns in a later lesson
    // Same lesson, same round retried: count the mistake once per lesson.
    if (item && item.lastMistakeLessonOrder === a.lessonOrder && !item.retired) {
      return { ...item, formUsed: a.form, english: item.english ?? a.english };
    }
    const repeated = !!item && !item.retired &&
      item.lastMistakeLessonOrder !== undefined && a.lessonOrder > item.lastMistakeLessonOrder;
    return {
      itemKey: key,
      targetText: a.targetText,
      english: a.english ?? item?.english,
      formUsed: a.form,
      correctCount: 0, // a fresh mistake restarts the two-review count
      mistakeCount: (item?.mistakeCount ?? 0) + 1,
      // Review in the NEXT lesson — a different lesson, never this one again.
      reviewDueLessonOrder: a.lessonOrder + 1,
      lastMistakeLessonOrder: a.lessonOrder,
      lastCorrectLessonOrder: item?.lastCorrectLessonOrder,
      // Same question form once more ONLY because the mistake repeated.
      repeatSameForm: repeated,
      retired: false,
    };
  }
  // Correct: only counts as a review in a lesson AFTER the mistake lesson,
  // and at most once per lesson — fixing it in the same lesson (pass gate)
  // or replaying an older lesson never retires the item.
  if (!item || item.retired) return item;
  if (item.lastMistakeLessonOrder === undefined || a.lessonOrder <= item.lastMistakeLessonOrder) return item;
  if (item.lastCorrectLessonOrder === a.lessonOrder) return item;
  const correctCount = item.correctCount + 1;
  const retired = correctCount >= CORRECT_REVIEWS_TO_RETIRE;
  return {
    ...item,
    english: item.english ?? a.english,
    formUsed: a.form,
    correctCount,
    lastCorrectLessonOrder: a.lessonOrder,
    repeatSameForm: false,
    retired,
    // Second review is spaced two lessons later; retired items never return.
    reviewDueLessonOrder: retired ? null : a.lessonOrder + 2,
  };
}

/** Due for review in this lesson: scheduled, not retired, mistake was in an earlier lesson. */
export function isDue(item: ReviewItem, lessonOrder: number): boolean {
  return !item.retired && item.reviewDueLessonOrder !== null &&
    item.reviewDueLessonOrder <= lessonOrder &&
    (item.lastMistakeLessonOrder === undefined || item.lastMistakeLessonOrder < lessonOrder);
}

export function dueItems(items: ReviewItem[], lessonOrder: number, limit = MAX_REVIEW_ROUNDS): ReviewItem[] {
  return items.filter((i) => isDue(i, lessonOrder))
    .sort((x, y) => (x.reviewDueLessonOrder! - y.reviewDueLessonOrder!) || y.mistakeCount - x.mistakeCount)
    .slice(0, limit);
}

/** Next question form for an item: rotate to a different form, unless a
 *  repeated mistake re-queues the same form once. */
export function formCandidates(item: ReviewItem): ReviewForm[] {
  if (item.repeatSameForm && item.formUsed) {
    return [item.formUsed, ...FORM_ROTATION.filter((f) => f !== item.formUsed)];
  }
  const start = item.formUsed ? FORM_ROTATION.indexOf(item.formUsed) + 1 : 0;
  return FORM_ROTATION.map((_, i) => FORM_ROTATION[(start + i) % FORM_ROTATION.length]);
}

function formSuitable(form: ReviewForm, item: ReviewItem): boolean {
  const words = item.targetText.trim().split(/\s+/).length;
  if (form === "type") return words <= 3 && item.targetText.length <= 30; // child-simple typing
  if (form === "order") return words <= 9;
  if (form === "choice" || form === "listen") return !!item.english;
  return true; // speak always works
}

export type PoolEntry = { targetText: string; english?: string };

/** Distractor pool harvested from rounds already on screen (guest-safe:
 *  no vocabulary bundle needed on the client). */
export function poolFromRounds(rounds: Round[]): PoolEntry[] {
  const out: PoolEntry[] = [];
  for (const r of rounds) {
    if (r.pairItems) out.push(...r.pairItems);
    else if (r.targetText) out.push({ targetText: r.targetText, english: r.english });
  }
  return out;
}

function seededShuffle<T>(arr: T[], seed: number): T[] {
  const a = [...arr];
  let s = (seed * 2654435761) % 4294967296;
  const rnd = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

const REVIEW_LABEL = " Review — you know this!";

/** Build one review round for an item, in the next varied form that fits.
 *  Returns null only if no form can be built (caller teaches forward). */
export function buildReviewRound(
  item: ReviewItem, lang: "de" | "fr", pool: PoolEntry[], seed: number,
): Round | null {
  const langName = lang === "de" ? "German" : "French";
  const meta = { itemKey: item.itemKey, targetText: item.targetText, english: item.english, review: true };
  for (const form of formCandidates(item)) {
    if (!formSuitable(form, item)) continue;
    if (form === "speak") {
      return { kind: "speak", form, ...meta, english: item.english ?? "",
        instruction: `${REVIEW_LABEL} Say this out loud. Then tap the mic and say it again.`,
        prompt: " Say this:", say: item.targetText };
    }
    if (form === "type") {
      return { kind: "type", form, ...meta,
        instruction: `${REVIEW_LABEL} Type this word in ${langName}.`,
        prompt: `“${item.english ?? item.targetText}”`, answer: item.targetText,
        why: item.english ? `“${item.english}” is “${item.targetText}”.` : undefined };
    }
    if (form === "order") {
      const clean = item.targetText.replace(/[.!?]+$/, "");
      const parts = clean.includes(" ") ? clean.split(/\s+/) : clean.split("");
      if (parts.length < 2) continue;
      return { kind: "order", form, ...meta,
        instruction: `${REVIEW_LABEL} Make this ${clean.includes(" ") ? "sentence" : "word"}. Tap the ${clean.includes(" ") ? "words" : "letters"} in the right order.`,
        prompt: clean.includes(" ") ? " Make this sentence:" : " Make this word:",
        words: seededShuffle(parts, seed), answer: clean, why: item.targetText };
    }
    // choice (read it) / listen (hear it): tap the meaning.
    const wrong = pickUniqueOptions(pool
      .filter((p) => p.english && itemKeyFor(p.targetText) !== item.itemKey
        && normOption(p.english) !== normOption(item.english ?? ""))
      .map((p) => p.english!), pool.length, item.english);
    if (wrong.length < 3 || !item.english) continue;
    const options = seededShuffle([item.english, ...seededShuffle(wrong, seed).slice(0, 3)], seed + 1);
    return form === "listen"
      ? { kind: "choice", form, ...meta, speak: item.targetText,
          instruction: `${REVIEW_LABEL} Listen. What does it mean? Tap the meaning.`,
          prompt: " Tap to listen again.", options, answer: item.english,
          why: `“${item.targetText}” means “${item.english}”.` }
      : { kind: "choice", form, ...meta, speak: item.targetText,
          instruction: `${REVIEW_LABEL} What does this mean? Tap the meaning.`,
          prompt: `“${item.targetText}”`, options, answer: item.english,
          why: `“${item.targetText}” means “${item.english}”.` };
  }
  return null;
}

/**
 * Inject up to 3 due review rounds into a lesson activity, replacing
 * spread-out rounds so the total stays exactly the same (24-question
 * pass gate unchanged). Items already asked in this lesson are skipped —
 * never the same question again and again.
 */
export function injectReviews(
  rounds: Round[], items: ReviewItem[], lang: "de" | "fr", seed: number,
): Round[] {
  if (!items.length || !rounds.length) return rounds;
  const asked = new Set(rounds.map((r) => r.itemKey).filter(Boolean));
  const pool = poolFromRounds(rounds);
  const reviews: Round[] = [];
  for (const item of items.slice(0, MAX_REVIEW_ROUNDS)) {
    if (asked.has(item.itemKey)) continue;
    const round = buildReviewRound(item, lang, pool, seed + reviews.length * 31);
    if (round) reviews.push(round);
  }
  if (!reviews.length) return rounds;
  const out = [...rounds];
  const spots = [5, 13, 21].filter((i) => i < out.length);
  reviews.forEach((round, i) => {
    if (out.length < 24 && spots[i] === undefined) out.push(round);
    else out[spots[i] ?? out.length - 1 - i] = round;
  });
  return out; // replaced in place (or appended only below 24) — total never grows past 24
}

/** Tag a generated round with the item it teaches + the form it asks in,
 *  so ActivityGame can record mistakes per item. Match/flip pairs are
 *  always stored [target, english]; `reversed` only flips the display. */
export function annotateRound(round: Round): Round {
  if (round.kind === "match" || round.kind === "flip") {
    return { ...round, pairItems: round.pairs.map(([targetText, english]) => ({ targetText, english })) };
  }
  const targetText = round.kind === "speak" ? round.say
    : round.kind === "order" ? (round.why ?? round.answer)
    : round.kind === "type" ? round.answer
    : (round.targetText ?? round.answer);
  const form: ReviewForm = round.kind === "choice"
    ? (round.instruction.startsWith("Listen") ? "listen" : "choice")
    : round.kind === "fill" ? "type"
    : round.kind === "hear" ? "listen"
    : round.kind;
  return { ...round, targetText, itemKey: itemKeyFor(targetText), form };
}

/* ---------------- Guest fallback: localStorage, same logic ---------------- */

const guestKey = (lang: string) => `deufra:mistakes:${lang}`;

export function loadGuestItems(lang: "de" | "fr"): ReviewItem[] {
  try {
    const raw = window.localStorage.getItem(guestKey(lang));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}

export function recordGuestAttempt(lang: "de" | "fr", attempt: Attempt): void {
  try {
    const key = itemKeyFor(attempt.targetText);
    const items = loadGuestItems(lang);
    const idx = items.findIndex((i) => i.itemKey === key);
    const next = applyAttempt(idx >= 0 ? items[idx] : null, attempt);
    if (!next) return;
    if (idx >= 0) items[idx] = next; else items.push(next);
    window.localStorage.setItem(guestKey(lang), JSON.stringify(items.filter((i) => !i.retired)));
  } catch { /* storage unavailable — guest review just won't persist */ }
}

export function dueGuestItems(lang: "de" | "fr", lessonOrder: number): ReviewItem[] {
  return dueItems(loadGuestItems(lang), lessonOrder);
}

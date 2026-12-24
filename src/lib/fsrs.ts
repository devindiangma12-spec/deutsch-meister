/**
 * FSRS-style spaced repetition (research: FSRS beats SM-2 on recall
 * prediction; target retention 90% — 95% costs ~45% more reviews).
 *
 * Simplified FSRS memory model: each card carries Stability (days until
 * recall probability drops to 90%) and Difficulty (1-10). Retrievability
 * R(t) = (1 + t/(9*S))^-1. Next interval solves R = 0.90, i.e. interval = S.
 * Grades: 0=Again 1=Hard 2=Good 3=Easy.
 */
export type FsrsState = { stability: number; difficulty: number; reps: number; lapses: number };
export const FSRS_TARGET_RETENTION = 0.9;
const INIT_STABILITY = [0.4, 0.9, 2.4, 5.8]; // by first grade
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function retrievability(elapsedDays: number, stability: number): number {
  if (stability <= 0) return 0;
  return Math.pow(1 + elapsedDays / (9 * stability), -1);
}

export function fsrsReview(prev: FsrsState | null, grade: 0 | 1 | 2 | 3, elapsedDays = 0) {
  let stability: number, difficulty: number;
  const reps = (prev?.reps ?? 0) + 1;
  let lapses = prev?.lapses ?? 0;
  if (!prev || prev.stability <= 0) {
    stability = INIT_STABILITY[grade];
    difficulty = clamp(7 - grade * 1.2, 1, 10);
    if (grade === 0) lapses++;
  } else {
    const r = retrievability(elapsedDays, prev.stability);
    difficulty = clamp(prev.difficulty + (grade === 0 ? 1.2 : grade === 1 ? 0.4 : grade === 3 ? -0.4 : 0), 1, 10);
    if (grade === 0) {
      lapses++;
      stability = Math.max(0.3, prev.stability * 0.25 * (1 + (10 - difficulty) / 20));
    } else {
      const growth = grade === 1 ? 0.6 : grade === 2 ? 1.4 : 2.2;
      stability = prev.stability * (1 + growth * ((11 - difficulty) / 10) * (1.2 - r));
    }
  }
  stability = clamp(stability, 0.3, 365);
  const intervalDays = grade === 0 ? 0 : Math.max(1, Math.round(stability));
  return { stability, difficulty, reps, lapses, intervalDays, dueAt: new Date(Date.now() + intervalDays * 864e5) };
}

/** Daily new-card caps by CEFR level (zero-beginner audit: sustainable load). */
export const NEW_CARD_CAPS: Record<string, number> = { "Pre-A1": 8, A1: 8, A2: 10, B1: 12, B2: 15, C1: 15, C2: 15 };
export const REVIEW_BACKLOG_CAP = 100;

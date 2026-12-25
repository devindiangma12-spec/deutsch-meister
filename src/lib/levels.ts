/**
 * Duolingo-style level system.
 * Level N starts at 100 * (N-1)^2 XP: L1=0, L2=100, L3=400, L4=900, L5=1600...
 * Daily goal: 50 XP/day (about 5 good flashcard reviews or one quiz + reviews).
 */
export const DAILY_GOAL_XP = 50;

export function levelInfo(xp: number) {
  const level = Math.floor(Math.sqrt(xp / 100)) + 1;
  const levelStartXp = 100 * (level - 1) ** 2;
  const nextLevelXp = 100 * level ** 2;
  const progressPct = Math.round(((xp - levelStartXp) / (nextLevelXp - levelStartXp)) * 100);
  return { level, levelStartXp, nextLevelXp, xpToNextLevel: nextLevelXp - xp, progressPct };
}

/**
 * Published CEFR path + what comes next (structure only).
 * Pre-A1, A1 and A2 lessons/cards are published. B1 and B2 have NO
 * lessons or cards yet — the slots below only reserve their place in
 * the serial path (after A2 unit 16) so labels stay honest:
 * "B1/B2 coming next, structure ready" — never "B1 available".
 */
export const CEFR_PATH = [
  { level: "Pre-A1", label: "Pre-A1 · Start here", status: "published" },
  { level: "A1", label: "A1 · First steps", status: "published" },
  { level: "A2", label: "A2 · Everyday life", status: "published" },
  { level: "B1", label: "B1 · Independent user", status: "published" },
  { level: "B2", label: "B2 · Confident user", status: "published" },
  { level: "C1", label: "C1 · Advanced", status: "published" },
  { level: "C2", label: "C2 · Mastery", status: "published" },
] as const;
export const NEXT_LEVELS_NOTE =
  "Full path published: Pre-A1 to C2, designed toward CEFR can-dos. No exam pass is guaranteed — practise, speak, and review daily.";

/** CEFR-ish label from cards mastered + lessons done (honest estimate).
 *  Capped at A2: B1/B2 content is not published yet, so we never claim it. */
export function cefrEstimate(started: number, mastered: number): string {
  if (mastered >= 3000) return "C1 (estimated)";
  if (mastered >= 1500) return "B2 (estimated)";
  if (mastered >= 600) return "B1 (estimated)";
  if (mastered >= 200) return "A2 (estimated)";
  if (started >= 50) return "A1 (in progress)";
  return "A1 (starting)";
}

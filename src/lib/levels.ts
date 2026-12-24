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

/** CEFR-ish label from cards mastered + lessons done (honest estimate). */
export function cefrEstimate(started: number, mastered: number): string {
  if (mastered >= 400) return "B1 (estimated)";
  if (mastered >= 200) return "A2 (estimated)";
  if (started >= 50) return "A1 (in progress)";
  return "A1 (starting)";
}

import { NextResponse } from "next/server";
import { connectDb, ItemProgress, LessonProgress, QuizResult, Activity, Mistake, User } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { levelInfo, DAILY_GOAL_XP } from "@/lib/levels";
import { cardsFor, serialLessons, contentCounts, type LangCode } from "@/lib/content";
import { chosenLangs, isLanguageChoice } from "@/lib/choice";
import { spacedStats } from "@/lib/review";

/**
 * Dashboard: account level/XP/streak plus FULLY INDEPENDENT per-language
 * progress. Each language carries its own XP, streak, daily goal, lessons,
 * cards, mistakes, can-do portfolio and Continue point (the exact next
 * lesson where the learner stopped), so German and French run side by side
 * saved separately; only the ONE main language is shown. `languageChoice`
 * null = ask once. Legacy "both" is migrated in currentUser().
 */
export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  await connectDb();
  const languageChoice = isLanguageChoice(user.languageChoice) ? user.languageChoice : null;
  const today = new Date().toISOString().slice(0, 10);
  const since = new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10);
  const [dbUser, doneList, activity] = await Promise.all([
    User.findById(user.id).lean(),
    LessonProgress.distinct("slug", { userId: user.id }),
    Activity.find({ userId: user.id, day: { $gte: since } })
      .sort({ day: 1 }).select("day xp language -_id").lean(),
  ]);
  const doneSlugs = new Set(doneList.filter(Boolean));

  async function perLang(lang: LangCode) {
    const [progress, mistakesOpen, quizzes, spaced] = await Promise.all([
      ItemProgress.find({ userId: user!.id, language: lang }).lean(),
      Mistake.countDocuments({ userId: user!.id, language: lang, repaired: false }),
      QuizResult.find({ userId: user!.id, language: lang }).sort({ _id: -1 }).limit(5)
        .select("language score total createdAt -_id").lean(),
      spacedStats(user!.id, lang),
    ]);
    const lessons = serialLessons(lang);
    const lessonsDone = lessons.filter((l) => doneSlugs.has(l.slug)).length;
    const unitsDone = lessons.filter((l) => l.kind === "boss" && l.bossScope === "unit" && doneSlugs.has(l.slug)).length;
    const bossPassed = lessons.filter((l) => l.kind === "boss" && doneSlugs.has(l.slug)).length;
    // Continue exactly where they left off: first not-yet-completed lesson
    // in this language's own serial path.
    const next = lessons.find((l) => !doneSlugs.has(l.slug)) ?? null;
    const stats = dbUser?.perLang?.[lang] ?? {};
    const todayXp = (activity as any[])
      .filter((a) => a.day === today && a.language === lang)
      .reduce((sum, a) => sum + (a.xp ?? 0), 0);
    const canDos = lessons.filter((l) => l.kind === "unit" && l.role.startsWith("Dialogue"))
      .map((l) => ({ unit: l.unit, canDo: l.canDo, achieved: doneSlugs.has(l.slug.replace(":l1", ":boss")),
        unitNumber: l.unitNumber, unitTitle: l.unitTitle, unitIndex: l.unitIndex, level: l.level,
        href: `/learn/lessons?lang=${lang}#unit-${l.unitNumber}` }));
    // Unit-wise progress (Dev, 2026-12-25): every unit (0 = Pre-A1 start,
    // 1–48 real units) with done/total + state, grouped by level, plus the
    // current unit card data. Additive — existing fields unchanged.
    const nextIdx = next ? lessons.indexOf(next) : -1;
    const unitMap = new Map<number, any>();
    lessons.forEach((l, i) => {
      let u = unitMap.get(l.unitNumber);
      if (!u) {
        u = { unitNumber: l.unitNumber, unitIndex: l.unitIndex, unitTitle: l.unitTitle,
          level: l.level, canDo: l.canDo, done: 0, total: 0, firstIdx: i,
          href: `/learn/lessons?lang=${lang}#unit-${l.unitNumber}` };
        unitMap.set(l.unitNumber, u);
      }
      u.total += 1;
      if (doneSlugs.has(l.slug)) u.done += 1;
    });
    const units = [...unitMap.values()].sort((a, b) => a.unitNumber - b.unitNumber)
      .map(({ firstIdx, ...u }) => {
        // Mastery %: 60% lessons + 20% boss + 20% spaced-review mastered.
        // "Learned" is proven over days, not by one click-through.
        const bossSlug = u.unitNumber === 0 ? `${lang}:pre:boss` : `${lang}:u${u.unitNumber}:boss`;
        const boss = doneSlugs.has(bossSlug) ? 1 : 0;
        const sp = spaced.unitMastery[u.unitNumber];
        const spacedShare = sp && sp.total ? sp.mastered / sp.total : (u.done / Math.max(u.total, 1));
        const masteryPct = Math.round(60 * (u.done / Math.max(u.total, 1)) + 20 * boss + 20 * spacedShare);
        return { ...u, bossPassed: !!boss, masteryPct,
          state: u.done === u.total ? "done"
            : next && next.unitNumber === u.unitNumber ? "current"
            : nextIdx >= 0 && firstIdx > nextIdx ? "locked" : "current" };
      });
    const LEVEL_LABELS: Record<string, string> = {
      "Pre-A1": "Pre-A1 · Start here", A1: "A1 · First steps", A2: "A2 · Everyday life",
      B1: "B1 · Independent user", B2: "B2 · Confident user", C1: "C1 · Advanced", C2: "C2 · Mastery",
    };
    const levels = ["Pre-A1", "A1", "A2", "B1", "B2", "C1", "C2"]
      .map((level) => {
        const us = units.filter((u) => u.level === level);
        if (!us.length) return null;
        return { level, label: LEVEL_LABELS[level] ?? level,
          done: us.reduce((s, u) => s + u.done, 0), total: us.reduce((s, u) => s + u.total, 0),
          unitsDone: us.filter((u) => u.state === "done").length, unitsTotal: us.length,
          masteryPct: us.length ? Math.round(us.reduce((sum, u) => sum + (u.masteryPct ?? 0), 0) / us.length) : 0,
          state: us.every((u) => u.state === "done") ? "done"
            : us.some((u) => u.state === "current") ? "current" : "locked",
          href: `/learn/lessons?lang=${lang}#level-${level.toLowerCase()}` };
      }).filter(Boolean);
    const currentUnit = next ? units.find((u) => u.unitNumber === next.unitNumber) ?? null : null;
    return {
      totalCards: cardsFor(lang).length, started: progress.length,
      due: progress.filter((p: any) => new Date(p.dueAt) <= new Date()).length,
      mastered: progress.filter((p: any) => p.intervalDays >= 21).length,
      totalLessons: lessons.length, lessonsDone, unitsDone,
      cefr: unitsDone >= 24 ? "B1 complete" : unitsDone >= 16 ? "B1 in progress (A2 complete)" : unitsDone >= 8 ? "A2 in progress (A1 complete)" : lessonsDone > 0 ? "A1 in progress" : "Pre-A1 / A1 starting",
      progressPct: lessons.length ? Math.round((lessonsDone / lessons.length) * 100) : 0,
      counts: contentCounts()[lang],
      // This language's own numbers — never shared with the other language.
      xp: stats.xp ?? 0, streak: stats.streak ?? 0, streakFreezes: stats.streakFreezes ?? 2,
      lastActiveDay: stats.lastActiveDay ?? null,
      dailyGoal: { goalXp: DAILY_GOAL_XP, todayXp, pct: Math.min(100, Math.round((todayXp / DAILY_GOAL_XP) * 100)) },
      mistakesOpen, quizzes, canDos, units, levels, currentUnit, bossPassed,
      review: { due: spaced.due, mastered: spaced.mastered, pending: spaced.pending },
      // Pacing honesty: short lessons, ~1/day estimate, no pressure.
      pacing: {
        remainingLessons: lessons.length - lessonsDone,
        daysAtOnePerDay: lessons.length - lessonsDone,
        currentLevelRemaining: next
          ? lessons.filter((l) => l.level === next.level && !doneSlugs.has(l.slug)).length : 0,
      },
      canDosAchieved: canDos.filter((c) => c.achieved).length,
      nextLesson: next && {
        slug: next.slug, title: next.title, unit: next.unit, role: next.role, level: next.level,
        unitNumber: next.unitNumber, unitTitle: next.unitTitle, unitIndex: next.unitIndex,
        href: `/learn/lesson/${encodeURIComponent(next.slug)}`,
      },
    };
  }

  const [de, fr] = await Promise.all([perLang("de"), perLang("fr")]);
  const todayXp = (activity as any[]).filter((a) => a.day === today).reduce((s, a) => s + (a.xp ?? 0), 0);
  return NextResponse.json({
    user: { name: user.name, email: user.email, xp: dbUser?.xp ?? user.xp, streak: dbUser?.streak ?? 0,
      streakFreezes: dbUser?.streakFreezes ?? 2, sessionMinutes: dbUser?.sessionMinutes ?? 15,
      targetLang: dbUser?.targetLang ?? "de", languageChoice },
    languageChoice,
    chosenLangs: chosenLangs(languageChoice),
    level: levelInfo(dbUser?.xp ?? 0),
    dailyGoal: { goalXp: DAILY_GOAL_XP, todayXp, pct: Math.min(100, Math.round((todayXp / DAILY_GOAL_XP) * 100)) },
    de, fr, activity,
    quizzes: [...de.quizzes, ...fr.quizzes]
      .sort((a: any, b: any) => +new Date(b.createdAt) - +new Date(a.createdAt)).slice(0, 5),
  });
}

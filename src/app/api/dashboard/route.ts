import { NextResponse } from "next/server";
import { connectDb, ItemProgress, LessonProgress, QuizResult, Activity, Mistake, User } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { levelInfo, DAILY_GOAL_XP } from "@/lib/levels";
import { cardsFor, serialLessons, contentCounts, type LangCode } from "@/lib/content";
import { chosenLangs, isLanguageChoice } from "@/lib/choice";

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
  const dbUser = await User.findById(user.id).lean();
  const languageChoice = isLanguageChoice(user.languageChoice) ? user.languageChoice : null;
  const doneSlugs = new Set((await LessonProgress.distinct("slug", { userId: user.id })).filter(Boolean));
  const today = new Date().toISOString().slice(0, 10);
  const since = new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10);
  const activity = await Activity.find({ userId: user.id, day: { $gte: since } })
    .sort({ day: 1 }).select("day xp language -_id").lean();

  async function perLang(lang: LangCode) {
    const [progress, mistakesOpen, quizzes] = await Promise.all([
      ItemProgress.find({ userId: user!.id, language: lang }).lean(),
      Mistake.countDocuments({ userId: user!.id, language: lang, repaired: false }),
      QuizResult.find({ userId: user!.id, language: lang }).sort({ _id: -1 }).limit(5)
        .select("language score total createdAt -_id").lean(),
    ]);
    const lessons = serialLessons(lang);
    const lessonsDone = lessons.filter((l) => doneSlugs.has(l.slug)).length;
    const unitsDone = lessons.filter((l) => l.kind === "unit" && l.role.startsWith("Review") && doneSlugs.has(l.slug)).length;
    // Continue exactly where they left off: first not-yet-completed lesson
    // in this language's own serial path.
    const next = lessons.find((l) => !doneSlugs.has(l.slug)) ?? null;
    const stats = dbUser?.perLang?.[lang] ?? {};
    const todayXp = (activity as any[])
      .filter((a) => a.day === today && a.language === lang)
      .reduce((sum, a) => sum + (a.xp ?? 0), 0);
    const canDos = lessons.filter((l) => l.kind === "unit" && l.role.startsWith("Dialogue"))
      .map((l) => ({ unit: l.unit, canDo: l.canDo, achieved: doneSlugs.has(l.slug.replace(":l1", ":l6")) }));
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
      mistakesOpen, quizzes, canDos,
      canDosAchieved: canDos.filter((c) => c.achieved).length,
      nextLesson: next && {
        slug: next.slug, title: next.title, unit: next.unit, role: next.role, level: next.level,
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

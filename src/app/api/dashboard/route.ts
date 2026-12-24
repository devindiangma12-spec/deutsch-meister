import { NextResponse } from "next/server";
import { connectDb, ItemProgress, LessonProgress, QuizResult, Activity, User } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { levelInfo, DAILY_GOAL_XP } from "@/lib/levels";
import { cardsFor, serialLessons, contentCounts, type LangCode } from "@/lib/content";

/** Dashboard: XP level (separate from CEFR), streak with freezes, per-language
 *  honest progress, can-do portfolio, last 7 days, recent quizzes. */
export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  await connectDb();
  const dbUser = await User.findById(user.id).lean();
  const doneSlugs = new Set((await LessonProgress.distinct("slug", { userId: user.id })).filter(Boolean));

  async function perLang(lang: LangCode) {
    const progress = await ItemProgress.find({ userId: user!.id, language: lang }).lean();
    const lessons = serialLessons(lang);
    const lessonsDone = lessons.filter((l) => doneSlugs.has(l.slug)).length;
    const unitsDone = lessons.filter((l) => l.kind === "unit" && l.role.startsWith("Review") && doneSlugs.has(l.slug)).length;
    return {
      totalCards: cardsFor(lang).length, started: progress.length,
      due: progress.filter((p: any) => new Date(p.dueAt) <= new Date()).length,
      mastered: progress.filter((p: any) => p.intervalDays >= 21).length,
      totalLessons: lessons.length, lessonsDone, unitsDone,
      cefr: unitsDone >= 8 ? "A1 complete" : lessonsDone > 0 ? "A1 in progress" : "Pre-A1 / A1 starting",
      progressPct: lessons.length ? Math.round((lessonsDone / lessons.length) * 100) : 0,
      counts: contentCounts()[lang],
    };
  }
  const since = new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10);
  const [de, fr, activity, quizzes] = await Promise.all([
    perLang("de"), perLang("fr"),
    Activity.find({ userId: user.id, day: { $gte: since } }).sort({ day: 1 }).select("day xp -_id").lean(),
    QuizResult.find({ userId: user.id }).sort({ _id: -1 }).limit(5).select("language score total createdAt -_id").lean(),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  const todayXp = (activity as any[]).find((a) => a.day === today)?.xp ?? 0;
  return NextResponse.json({
    user: { name: user.name, email: user.email, xp: dbUser?.xp ?? user.xp, streak: dbUser?.streak ?? 0,
      streakFreezes: dbUser?.streakFreezes ?? 2, sessionMinutes: dbUser?.sessionMinutes ?? 15, targetLang: dbUser?.targetLang ?? "de" },
    level: levelInfo(dbUser?.xp ?? 0),
    dailyGoal: { goalXp: DAILY_GOAL_XP, todayXp, pct: Math.min(100, Math.round((todayXp / DAILY_GOAL_XP) * 100)) },
    de, fr, activity, quizzes,
  });
}

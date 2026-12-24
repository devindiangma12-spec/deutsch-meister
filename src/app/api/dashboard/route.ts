import { NextResponse } from "next/server";
import { connectDb, Vocabulary, Lesson, CardProgress, LessonProgress, QuizResult, Activity } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { levelInfo, cefrEstimate, DAILY_GOAL_XP } from "@/lib/levels";

/** GET /api/dashboard — XP, streak, due counts, per-language progress, last 7 days. */
export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  await connectDb();

  async function perLang(lang: string) {
    const vocabIds = await Vocabulary.distinct("_id", { language: lang });
    const lessonIds = await Lesson.distinct("_id", { language: lang });
    const [started, due, mastered, lessonsDone] = await Promise.all([
      CardProgress.countDocuments({ userId: user!.id, vocabId: { $in: vocabIds } }),
      CardProgress.countDocuments({ userId: user!.id, vocabId: { $in: vocabIds }, dueAt: { $lte: new Date() } }),
      CardProgress.countDocuments({ userId: user!.id, vocabId: { $in: vocabIds }, intervalDays: { $gte: 21 } }),
      LessonProgress.countDocuments({ userId: user!.id, lessonId: { $in: lessonIds } }),
    ]);
    return { totalCards: vocabIds.length, started, due, mastered, totalLessons: lessonIds.length, lessonsDone };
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
    user: { name: user.name, email: user.email, xp: user.xp, streak: user.streak },
    level: levelInfo(user.xp),
    dailyGoal: { goalXp: DAILY_GOAL_XP, todayXp, pct: Math.min(100, Math.round((todayXp / DAILY_GOAL_XP) * 100)) },
    de: { ...de, cefr: cefrEstimate(de.started, de.mastered), progressPct: de.totalCards ? Math.round((de.started / de.totalCards) * 100) : 0 },
    fr: { ...fr, cefr: cefrEstimate(fr.started, fr.mastered), progressPct: fr.totalCards ? Math.round((fr.started / fr.totalCards) * 100) : 0 },
    activity, quizzes,
  });
}

import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDb, ItemProgress, LessonProgress, QuizResult, Activity, Mistake, User } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { levelInfo, DAILY_GOAL_XP } from "@/lib/levels";
import { serialLessons, type LangCode } from "@/lib/content";
import { chosenLangs, isLanguageChoice } from "@/lib/choice";
import { spacedStats } from "@/lib/review";

/**
 * Dashboard / Progress data for the ONE main language only (Dev,
 * 2026-12-25: one main language, switch in Settings → Learning).
 * Stored progress for the other language is untouched and resumes on
 * switch; it is simply not loaded here — loading both languages made
 * the dashboard take 15–35s on a cold start (2026-12-27).
 *
 * ?view=summary (dashboard page): only what the clean dashboard shows —
 * Continue point, daily goal, streak, account level, last 7 days,
 * recent quizzes. No unit map / can-dos / review stats are computed.
 * Default (Progress page): full main-language detail incl. units,
 * levels, can-dos and mastery.
 */
export async function GET(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  const summary = new URL(req.url).searchParams.get("view") === "summary";
  await connectDb();
  const languageChoice = isLanguageChoice(user.languageChoice) ? user.languageChoice : null;
  const lang: LangCode | null = chosenLangs(languageChoice)[0] ?? null;
  const today = new Date().toISOString().slice(0, 10);
  const since = new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10);

  const dbUserPromise = User.findById(user.id)
    .select("xp streak streakFreezes sessionMinutes targetLang perLang").lean();
  if (!lang) {
    // No main language chosen yet — pages redirect to the picker.
    const dbUser = await dbUserPromise;
    return NextResponse.json({
      user: { name: user.name, email: user.email, xp: dbUser?.xp ?? user.xp, streak: dbUser?.streak ?? 0,
        streakFreezes: dbUser?.streakFreezes ?? 2, sessionMinutes: dbUser?.sessionMinutes ?? 15,
        targetLang: dbUser?.targetLang ?? "de", languageChoice },
      languageChoice, chosenLangs: [],
      level: levelInfo(dbUser?.xp ?? 0),
      dailyGoal: { goalXp: DAILY_GOAL_XP, todayXp: 0, pct: 0 },
      activity: [], quizzes: [],
    });
  }

  const [dbUser, doneList, activity, quizzes] = await Promise.all([
    dbUserPromise,
    LessonProgress.distinct("slug", { userId: user.id, $or: [{ language: lang }, { slug: { $regex: `^${lang}:` } }] }),
    Activity.find({ userId: user.id, day: { $gte: since } })
      .sort({ day: 1 }).select("day xp language -_id").lean(),
    // Recent quizzes across both languages in ONE query (dashboard list).
    QuizResult.find({ userId: user.id }).sort({ _id: -1 }).limit(5)
      .select("language score total createdAt -_id").lean(),
  ]);
  const doneSlugs = new Set(doneList.filter(Boolean));
  const lessons = serialLessons(lang);
  const lessonsDone = lessons.filter((l) => doneSlugs.has(l.slug)).length;
  const bossPassed = lessons.filter((l) => l.kind === "boss" && doneSlugs.has(l.slug)).length;
  // Continue exactly where they left off in the main language's path.
  const next = lessons.find((l) => !doneSlugs.has(l.slug)) ?? null;
  const stats = dbUser?.perLang?.[lang] ?? {};
  const todayXpLang = (activity as any[])
    .filter((a) => a.day === today && a.language === lang)
    .reduce((sum, a) => sum + (a.xp ?? 0), 0);
  const base = {
    totalLessons: lessons.length, lessonsDone, bossPassed,
    progressPct: lessons.length ? Math.round((lessonsDone / lessons.length) * 100) : 0,
    xp: stats.xp ?? 0, streak: stats.streak ?? 0, streakFreezes: stats.streakFreezes ?? 2,
    lastActiveDay: stats.lastActiveDay ?? null,
    dailyGoal: { goalXp: DAILY_GOAL_XP, todayXp: todayXpLang, pct: Math.min(100, Math.round((todayXpLang / DAILY_GOAL_XP) * 100)) },
    quizzes: (quizzes as any[]).filter((q) => q.language === lang),
    nextLesson: next && {
      slug: next.slug, title: next.title, unit: next.unit, role: next.role, level: next.level,
      unitNumber: next.unitNumber, unitTitle: next.unitTitle, unitIndex: next.unitIndex,
      href: `/learn/lesson/${encodeURIComponent(next.slug)}`,
    },
  };

  let detail: any = {};
  if (!summary) {
    const now = new Date();
    const [itemAgg, mistakesOpen, spaced] = await Promise.all([
      // Counts only — never load every ItemProgress document.
      ItemProgress.aggregate([
        { $match: { userId: new mongoose.Types.ObjectId(user.id), language: lang } },
        { $group: { _id: null,
            started: { $sum: 1 },
            due: { $sum: { $cond: [{ $lte: ["$dueAt", now] }, 1, 0] } },
            mastered: { $sum: { $cond: [{ $gte: ["$intervalDays", 21] }, 1, 0] } } } },
      ]).catch(() => []),
      Mistake.countDocuments({ userId: user.id, language: lang, repaired: false }),
      spacedStats(user.id, lang),
    ]);
    const item = (itemAgg as any[])[0] ?? { started: 0, due: 0, mastered: 0 };
    const unitsDone = lessons.filter((l) => l.kind === "boss" && l.bossScope === "unit" && doneSlugs.has(l.slug)).length;
    const canDos = lessons.filter((l) => l.kind === "unit" && l.role.startsWith("Dialogue"))
      .map((l) => ({ unit: l.unit, canDo: l.canDo, achieved: doneSlugs.has(l.slug.replace(":l1", ":boss")),
        unitNumber: l.unitNumber, unitTitle: l.unitTitle, unitIndex: l.unitIndex, level: l.level,
        href: `/learn/lessons?lang=${lang}#unit-${l.unitNumber}` }));
    // Unit-wise progress: every unit (0 = Pre-A1 start, 1–48 real units)
    // with done/total + state, grouped by level, plus current unit card.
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
    detail = {
      started: item.started, due: item.due, mastered: item.mastered,
      unitsDone, mistakesOpen, canDos, units, levels,
      currentUnit: next ? units.find((u) => u.unitNumber === next.unitNumber) ?? null : null,
      review: { due: spaced.due, mastered: spaced.mastered, pending: spaced.pending },
      canDosAchieved: canDos.filter((c) => c.achieved).length,
    };
  }

  const todayXp = (activity as any[]).filter((a) => a.day === today).reduce((s, a) => s + (a.xp ?? 0), 0);
  return NextResponse.json({
    user: { name: user.name, email: user.email, xp: dbUser?.xp ?? user.xp, streak: dbUser?.streak ?? 0,
      streakFreezes: dbUser?.streakFreezes ?? 2, sessionMinutes: dbUser?.sessionMinutes ?? 15,
      targetLang: dbUser?.targetLang ?? "de", languageChoice },
    languageChoice,
    chosenLangs: [lang],
    level: levelInfo(dbUser?.xp ?? 0),
    dailyGoal: { goalXp: DAILY_GOAL_XP, todayXp, pct: Math.min(100, Math.round((todayXp / DAILY_GOAL_XP) * 100)) },
    [lang]: { ...base, ...detail },
    activity,
    quizzes,
  });
}

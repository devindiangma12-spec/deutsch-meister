import { connectDb, User, LessonProgress, SpacedReview } from "./db";
import { currentUserDb } from "./auth";
import { serialLessons, type LangCode } from "./content";
import { isAdminEmail } from "./admin-email";

export { ADMIN_EMAIL, isAdminEmail } from "./admin-email";

/**
 * Admin (Dev, 2026-12-25): /admin + /api/admin/users are ONLY for the
 * admin account. The check is server-enforced here — the page and the
 * API both call requireAdmin() and refuse everyone else (guest or
 * normal user). The menu link is cosmetic; hiding it is not the guard.
 *
 * Admin email comes from ADMIN_EMAIL (Vercel env) with Dev's address as
 * the fallback, so it works with zero extra setup. It is an identifier,
 * not a secret — access still requires logging in as that account.
 * Password hashes / session data are never selected or returned.
 */
/** The logged-in user iff they are the admin, else null. */
export async function requireAdmin() {
  const user = await currentUserDb(); // sensitive: verify admin in DB, not just cookie claims
  return user && isAdminEmail(user.email) ? user : null;
}

export const ADMIN_LEVELS = ["Pre-A1", "A1", "A2", "B1", "B2", "C1", "C2"] as const;

export type AdminLangProgress = {
  lessonsDone: number;
  totalLessons: number;
  level: string; // current level reached (next lesson's level, C2 if finished)
  unitNumber: number; // 0 = Pre-A1 start, 1-48 real units
  unitTitle: string;
  courseComplete: boolean;
  xp: number;
  streak: number;
  lastActiveDay: string | null;
  bossPassed: number;
  masteryPct: number;
  reviewDue: number;
  reviewMastered: number;
};

export type AdminUserRow = {
  id: string;
  name: string;
  email: string;
  joinedAt: string;
  mainLanguage: LangCode | null; // null = not chosen yet
  level: string; // of the main (or most-progressed) language
  unitNumber: number;
  unitTitle: string;
  courseComplete: boolean;
  lessonsDone: number; // main language
  totalLessons: number;
  xp: number;
  streak: number;
  lastActiveAt: string | null;
  de: AdminLangProgress;
  fr: AdminLangProgress;
};

export type AdminData = {
  generatedAt: string;
  stats: {
    totalUsers: number;
    newToday: number;
    new7d: number;
    active7d: number;
    germanUsers: number;
    frenchUsers: number;
    notChosenUsers: number;
    totalLessonsCompleted: number;
    lessonsCompletedDe: number;
    lessonsCompletedFr: number;
    totalLessonsPerLanguage: number;
  };
  signupsByDay: { day: string; label: string; count: number }[]; // last 14 days, IST
  levelDistribution: { level: string; count: number }[];
  users: AdminUserRow[];
};

/** YYYY-MM-DD in Asia/Kolkata (Dev's timezone) for signup day buckets. */
function istDay(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);
}

function langProgress(
  lang: LangCode,
  doneSlugs: Set<string>,
  stats: any,
  spaced?: { due: number; mastered: number; pending: number },
): AdminLangProgress {
  const lessons = serialLessons(lang);
  const lessonsDone = lessons.filter((l) => doneSlugs.has(l.slug)).length;
  // Current point = first not-yet-completed lesson in the serial path
  // (same rule as the dashboard Continue point).
  const next = lessons.find((l) => !doneSlugs.has(l.slug)) ?? null;
  const last = lessons[lessons.length - 1];
  return {
    lessonsDone,
    totalLessons: lessons.length,
    level: next ? next.level : "C2",
    unitNumber: next ? next.unitNumber : last.unitNumber,
    unitTitle: next ? next.unitTitle : last.unitTitle,
    courseComplete: !next,
    xp: stats?.xp ?? 0,
    streak: stats?.streak ?? 0,
    lastActiveDay: stats?.lastActiveDay ?? null,
    bossPassed: lessons.filter((l) => l.kind === "boss" && doneSlugs.has(l.slug)).length,
    masteryPct: lessons.length ? Math.round(
      60 * (lessonsDone / lessons.length)
      + 20 * (lessons.filter((l) => l.kind === "boss" && doneSlugs.has(l.slug)).length
        / Math.max(1, lessons.filter((l) => l.kind === "boss").length))
      + 20 * (spaced && (spaced.mastered + spaced.pending)
        ? spaced.mastered / (spaced.mastered + spaced.pending)
        : lessonsDone / lessons.length)) : 0,
    reviewDue: spaced?.due ?? 0,
    reviewMastered: spaced?.mastered ?? 0,
  };
}

/** Full admin dataset. Call ONLY after requireAdmin() has passed. */
export async function adminData(): Promise<AdminData> {
  await connectDb();
  const [users, progress, spacedRows] = await Promise.all([
    // Explicit field list — passwordHash is never read for admin.
    User.find({})
      .select("name email createdAt updatedAt languageChoice xp streak lastActiveDay perLang")
      .sort({ createdAt: -1 })
      .lean(),
    LessonProgress.find({}).select("userId slug completedAt -_id").lean(),
    SpacedReview.find({}).select("userId language mastered dueAt -_id").lean().catch(() => []),
  ]);
  const spacedByUser = new Map<string, Record<LangCode, { due: number; mastered: number; pending: number }>>();
  for (const r of spacedRows as any[]) {
    const uid = String(r.userId);
    if (!spacedByUser.has(uid)) spacedByUser.set(uid, {
      de: { due: 0, mastered: 0, pending: 0 }, fr: { due: 0, mastered: 0, pending: 0 } });
    const e = spacedByUser.get(uid)![r.language === "fr" ? "fr" : "de"];
    if (r.mastered) e.mastered += 1;
    else { e.pending += 1; if (r.dueAt && +new Date(r.dueAt) <= Date.now()) e.due += 1; }
  }

  const validSlugs: Record<LangCode, Set<string>> = {
    de: new Set(serialLessons("de").map((l) => l.slug)),
    fr: new Set(serialLessons("fr").map((l) => l.slug)),
  };
  const doneByUser = new Map<string, Record<LangCode, Set<string>>>();
  const lastLessonAt = new Map<string, number>();
  let lessonsCompletedDe = 0;
  let lessonsCompletedFr = 0;
  for (const p of progress as any[]) {
    if (!p.slug) continue;
    const lang: LangCode | null = validSlugs.de.has(p.slug)
      ? "de"
      : validSlugs.fr.has(p.slug)
        ? "fr"
        : null;
    if (!lang) continue; // activity slugs / legacy rows are not lessons
    const uid = String(p.userId);
    let entry = doneByUser.get(uid);
    if (!entry) {
      entry = { de: new Set(), fr: new Set() };
      doneByUser.set(uid, entry);
    }
    if (!entry[lang].has(p.slug)) {
      entry[lang].add(p.slug);
      if (lang === "de") lessonsCompletedDe += 1;
      else lessonsCompletedFr += 1;
    }
    const at = p.completedAt ? +new Date(p.completedAt) : 0;
    if (at > (lastLessonAt.get(uid) ?? 0)) lastLessonAt.set(uid, at);
  }

  const now = Date.now();
  const todayIst = istDay(new Date(now));
  const rows: AdminUserRow[] = (users as any[]).map((u) => {
    const done = doneByUser.get(String(u._id)) ?? { de: new Set<string>(), fr: new Set<string>() };
    const sp = spacedByUser.get(String(u._id));
    const de = langProgress("de", done.de, u.perLang?.de, sp?.de);
    const fr = langProgress("fr", done.fr, u.perLang?.fr, sp?.fr);
    const mainLanguage: LangCode | null =
      u.languageChoice === "de" || u.languageChoice === "fr" ? u.languageChoice : null;
    // Level/unit shown = main language; before a choice, the language
    // with more lessons done (German on a tie / brand-new account).
    const main = mainLanguage ? (mainLanguage === "de" ? de : fr)
      : fr.lessonsDone > de.lessonsDone ? fr : de;
    const lastActiveMs = Math.max(
      u.updatedAt ? +new Date(u.updatedAt) : 0,
      u.lastActiveDay ? +new Date(`${u.lastActiveDay}T00:00:00Z`) : 0,
      lastLessonAt.get(String(u._id)) ?? 0,
    );
    return {
      id: String(u._id),
      name: u.name ?? "",
      email: u.email ?? "",
      joinedAt: u.createdAt ? new Date(u.createdAt).toISOString() : "",
      mainLanguage,
      level: main.level,
      unitNumber: main.unitNumber,
      unitTitle: main.unitTitle,
      courseComplete: main.courseComplete,
      lessonsDone: main.lessonsDone,
      totalLessons: main.totalLessons,
      xp: u.xp ?? 0,
      streak: u.streak ?? 0,
      lastActiveAt: lastActiveMs ? new Date(lastActiveMs).toISOString() : null,
      de,
      fr,
    };
  });

  const signupCounts = new Map<string, number>();
  for (const u of users as any[]) {
    if (!u.createdAt) continue;
    const day = istDay(new Date(u.createdAt));
    signupCounts.set(day, (signupCounts.get(day) ?? 0) + 1);
  }
  const signupsByDay = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(`${todayIst}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() - (13 - i));
    const day = d.toISOString().slice(0, 10);
    return {
      day,
      label: d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }),
      count: signupCounts.get(day) ?? 0,
    };
  });

  const levelDistribution = ADMIN_LEVELS.map((level) => ({
    level,
    count: rows.filter((r) => r.level === level).length,
  }));

  return {
    generatedAt: new Date(now).toISOString(),
    stats: {
      totalUsers: rows.length,
      newToday: signupCounts.get(todayIst) ?? 0,
      new7d: rows.filter((r) => r.joinedAt && now - +new Date(r.joinedAt) < 7 * 864e5).length,
      active7d: rows.filter((r) => r.lastActiveAt && now - +new Date(r.lastActiveAt) < 7 * 864e5).length,
      germanUsers: rows.filter((r) => r.mainLanguage === "de").length,
      frenchUsers: rows.filter((r) => r.mainLanguage === "fr").length,
      notChosenUsers: rows.filter((r) => !r.mainLanguage).length,
      totalLessonsCompleted: lessonsCompletedDe + lessonsCompletedFr,
      lessonsCompletedDe,
      lessonsCompletedFr,
      totalLessonsPerLanguage: serialLessons("de").length,
    },
    signupsByDay,
    levelDistribution,
    users: rows,
  };
}

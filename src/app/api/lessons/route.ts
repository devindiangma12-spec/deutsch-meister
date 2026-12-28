import { NextResponse } from "next/server";
import { connectDb, LessonProgress, LessonSession, awardXp } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { serialLessons, lessonReviewItems, type LangCode } from "@/lib/content";
import { activitiesFor } from "@/lib/activities";
import { seedSpacedItems } from "@/lib/review";

/** GET /api/lessons?lang=de — locked serial path: Pre-A1 on-ramp, then
 *  A1 units × 6 lesson roles (L1-L6), each with the 12-step lesson structure. */
const slimLesson = (l: any, done: Set<string>) => ({
  slug: l.slug, id: l.slug, title: l.title, unit: l.unit, role: l.role,
  level: l.level, unitNumber: l.unitNumber, unitTitle: l.unitTitle,
  unitIndex: l.unitIndex, canDo: l.canDo, kind: l.kind, bossScope: l.bossScope,
  roleIndex: l.roleIndex, completed: done.has(l.slug),
});

export async function GET(req: Request) {
  const user = await currentUser();
  const params = new URL(req.url).searchParams;
  const lang: LangCode = params.get("lang") === "fr" ? "fr" : "de";
  const view = params.get("view");
  const slug = params.get("slug");
  const all = serialLessons(lang);
  // Guests need no DB at all for content; logged-in users get completions.
  let done = new Set<string>();
  if (user) {
    await connectDb();
    done = new Set((await LessonProgress.distinct("slug", { userId: user.id })).filter(Boolean));
  }
  const languageChoice = user?.languageChoice ?? null;
  // Resume point for THIS language only: first incomplete lesson in its path.
  const next = all.find((l) => !done.has(l.slug)) ?? null;

  // Speaking page only needs the auto level of the next lesson.
  if (view === "next") {
    return NextResponse.json({
      nextLesson: next?.slug ?? null, nextLevel: next?.level ?? "C2",
      lessonsDone: all.filter((l) => done.has(l.slug)).length,
      totalLessons: all.length, languageChoice,
    });
  }
  // In-progress game session for one activity (resume where left off).
  if (view === "session" && slug) {
    if (!user) return NextResponse.json({ session: null });
    await connectDb();
    const session = await LessonSession.findOne({ userId: user.id, slug }).lean();
    return NextResponse.json({ session: session ? {
      roundIdx: session.roundIdx ?? 0, score: session.score ?? 0,
      skipped: session.skipped ?? 0, scoredRounds: session.scoredRounds ?? [],
      firstTry: session.firstTry ?? [],
    } : null });
  }
  // One lesson page: that lesson in full + neighbours, not all 637.
  if (slug) {
    const idx = all.findIndex((l) => l.slug === slug);
    if (idx < 0) return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
    const prev = idx > 0 ? all[idx - 1] : null;
    const following = idx + 1 < all.length ? all[idx + 1] : null;
    return NextResponse.json({
      lesson: { ...all[idx], id: slug, completed: done.has(slug) },
      prev: prev ? slimLesson(prev, done) : null,
      following: following ? slimLesson(following, done) : null,
      index: idx, total: all.length, languageChoice, nextLesson: next?.slug ?? null,
    });
  }
  // Path page: slim circles only (no dialogue/grammar/exercises payload).
  if (view === "path") {
    return NextResponse.json({
      lessons: all.map((l) => slimLesson(l, done)),
      nextLesson: next?.slug ?? null, languageChoice,
    }, user ? undefined : { headers: { "Cache-Control": "private, max-age=300, stale-while-revalidate=3600" } });
  }
  const lessons = all.map((l) => ({ ...l, id: l.slug, completed: done.has(l.slug) }));
  return NextResponse.json({ lessons, nextLesson: next?.slug ?? null, languageChoice });
}

/**
 * POST { slug|lessonId, score?, total? } — mark complete (+20 XP lesson,
 * +10 XP activity, once each). PASS GATE (Dev, 2026-12-25), enforced
 * server-side too, not just in the UI:
 * - An activity clears only with score === total (every non-skipped
 *   question correct; skipped ones leave this lesson for a later one,
 *   total + skipped = real round count, at most half skipped).
 * - A lesson clears only after its own 24-question activity is cleared,
 *   and only in serial order (every earlier lesson already cleared).
 * - A bonus activity unlocks only after the lesson it sits behind.
 */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  // Resume session save/clear (Dev, 2026-12-28): every question advance
  // saves here so closing app/site resumes at the exact question.
  if (body.action === "save-session" || body.action === "clear-session") {
    const sSlug = String(body.slug ?? "");
    if (!sSlug) return NextResponse.json({ error: "slug required." }, { status: 400 });
    await connectDb();
    if (body.action === "clear-session") {
      await LessonSession.deleteOne({ userId: user.id, slug: sSlug });
      return NextResponse.json({ ok: true });
    }
    // Never save a session for an already-completed lesson/activity:
    // completed means move forward, no repeat (Dev, 2026-12-28).
    const doneSlug = sSlug.replace(/:act:lesson$/, "");
    const already = await LessonProgress.exists({ userId: user.id, slug: { $in: [sSlug, doneSlug] } });
    if (already) return NextResponse.json({ ok: true, alreadyCompleted: true });
    const num = (v: any, max: number) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
    await LessonSession.findOneAndUpdate(
      { userId: user.id, slug: sSlug },
      { $set: {
        language: sSlug.startsWith("fr:") ? "fr" : "de",
        roundIdx: num(body.roundIdx, 100), score: num(body.score, 100),
        skipped: num(body.skipped, 50),
        scoredRounds: Array.isArray(body.scoredRounds) ? body.scoredRounds.slice(0, 100).map((n: any) => num(n, 100)) : [],
        firstTry: Array.isArray(body.firstTry) ? body.firstTry.slice(0, 100) : [],
      } },
      { upsert: true },
    );
    return NextResponse.json({ ok: true });
  }
  const slug = body.slug ?? body.lessonId;
  if (!slug) return NextResponse.json({ error: "slug required." }, { status: 400 });
  await connectDb();
  const lang: LangCode = String(slug).startsWith("fr:") ? "fr" : "de";
  const lessons = serialLessons(lang);
  const done = new Set((await LessonProgress.distinct("slug", { userId: user.id })).filter(Boolean));
  const existing = done.has(slug);
  const locked = (msg: string) => NextResponse.json({ error: msg, locked: true }, { status: 403 });

  if (!existing) {
    const isActivity = String(slug).includes(":act:");
    if (isActivity) {
      const { score, total } = body;
      const isBoss = String(slug).includes(":boss:");
      if (isBoss) {
        // Boss test: first-try score must reach 80%. Fail = nothing is
        // recorded, no punishment — repair round, then retry new questions.
        if (!(typeof total === "number" && total > 0 && typeof score === "number"
          && score >= Math.ceil(total * 0.8))) {
          return NextResponse.json({
            error: "Boss not beaten yet — you need 80%. Quick repair round, then try again with new questions. You can do it! ",
            locked: true, bossFailed: true, score, total,
          }, { status: 403 });
        }
      } else {
        const skipped = typeof body.skipped === "number" ? body.skipped : 0;
        const expected = String(slug).endsWith(":act:lesson") ? 24
          : activitiesFor(lang).find((a) => a.id === slug)?.rounds.length;
        if (!(typeof total === "number" && total > 0 && score === total
          && Number.isInteger(skipped) && skipped >= 0
          && (expected === undefined || (total + skipped === expected
            && skipped <= Math.floor(expected / 2))))) {
          return locked("Not cleared yet.");
        }
      }
      if (String(slug).endsWith(":act:lesson")) {
        // Lesson activity: its lesson must be the current one (or done).
        const lessonSlug = String(slug).replace(/:act:lesson$/, "");
        const idx = lessons.findIndex((l) => l.slug === lessonSlug);
        if (idx < 0) return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
        if (!lessons.slice(0, idx).every((l) => done.has(l.slug))) {
          return locked("Locked: clear the previous lesson first.");
        }
      } else {
        // Bonus activity de:act:<unitIdx>:<slot> sits after lesson 3 / 6
        // of its unit (Pre-A1 unitIdx -1: after on-ramp lesson 3 / 6).
        const m = String(slug).match(/:act:(-?\d+):(\d+)$/);
        if (!m) return NextResponse.json({ error: "Activity not found." }, { status: 404 });
        const unitIdx = Number(m[1]), slot = Number(m[2]);
        const gateLesson = unitIdx < 0
          ? lessons[slot === 0 ? 2 : 5]
          : lessons.find((l) => l.slug === `${lang}:u${unitIdx + 1}:l${slot === 0 ? 3 : 6}`);
        if (!gateLesson || !done.has(gateLesson.slug)) {
          return locked("Locked: clear the lesson before this activity first.");
        }
      }
    } else {
      const idx = lessons.findIndex((l) => l.slug === slug);
      if (idx < 0) return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
      if (!lessons.slice(0, idx).every((l) => done.has(l.slug))) {
        return locked("Locked: clear the previous lesson first.");
      }
      if (!done.has(`${slug}:act:lesson`)) {
        return locked(String(slug).includes(":boss")
          ? "Boss rule: beat the boss game with 80% first-try to open the next circle."
          : "Not cleared yet.");
      }
    }
    await LessonProgress.create({ userId: user.id, slug, language: lang });
    await LessonSession.deleteMany({ userId: user.id, slug: { $in: [slug, `${slug}:act:lesson`] } }).catch(() => null);
    await awardXp(user.id, isActivity ? 10 : String(slug).includes(":boss") ? 30 : 20, lang);
    if (!isActivity) {
      // Spaced retention: 3 items from this lesson return in 1/3/7/14/30 days.
      await seedSpacedItems(user.id, lang, lessonReviewItems(lang, slug), slug).catch(() => null);
    }
    done.add(slug);
  }
  const nextLesson = lessons.find((l) => !done.has(l.slug))?.slug ?? null;
  return NextResponse.json({ ok: true, alreadyCompleted: existing, language: lang, nextLesson });
}

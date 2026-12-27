import { NextResponse } from "next/server";
import { connectDb, LessonProgress } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { activitiesFor, lessonActivityFor } from "@/lib/activities";
import { serialLessons } from "@/lib/content";
import { dueReviewsFor } from "@/lib/mistakes-server";
import type { LangCode } from "@/lib/content";

/** GET /api/activities?lang=de — fun activity nodes for the serial path
 *  (34/language: 2 Pre-A1 + 2 per unit × 16), generated only from taught
 *  material. Completion/XP reuse POST /api/lessons with the activity id. */
export async function GET(req: Request) {
  const user = await currentUser();
  const lang: LangCode = new URL(req.url).searchParams.get("lang") === "fr" ? "fr" : "de";
  const lesson = new URL(req.url).searchParams.get("lesson");
  const lessonOrderEarly = lesson ? serialLessons(lang).findIndex((l) => l.slug === lesson) : -1;
  let done = new Set<string>();
  let reviews: Awaited<ReturnType<typeof dueReviewsFor>> = [];
  if (user) {
    await connectDb();
    const [doneList, due] = await Promise.all([
      LessonProgress.distinct("slug", { userId: user.id }),
      lesson && lessonOrderEarly >= 0 ? dueReviewsFor(user.id, lang, lessonOrderEarly) : Promise.resolve([]),
    ]);
    done = new Set(doneList.filter(Boolean));
    reviews = due;
  }
  if (lesson) {
    // Mistake review (Dev, 2026-12-25): due items from earlier lessons
    // replace up to 3 of the 24 rounds, in a varied form. Guests inject
    // the same way from localStorage in ActivityGame.
    const attempt = Math.max(0, Number(new URL(req.url).searchParams.get("attempt")) || 0);
    const activity = lessonActivityFor(lang, lesson, reviews, attempt);
    if (!activity) return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
    return NextResponse.json({ activity: { ...activity, completed: done.has(activity.id) } });
  }
  // One bonus activity in full (its own page) + whether its gate lesson
  // is cleared — no need to ship all 98 activities with their rounds.
  const activityId = new URL(req.url).searchParams.get("activity");
  if (activityId) {
    const a = activitiesFor(lang).find((x) => x.id === activityId);
    if (!a) return NextResponse.json({ error: "Activity not found." }, { status: 404 });
    return NextResponse.json({
      activity: { ...a, completed: done.has(a.id) },
      gateCompleted: a.lessonSlug ? done.has(a.lessonSlug) : false,
    });
  }
  // Path page: slim bonus-game nodes only, rounds load on the game page.
  const activities = activitiesFor(lang).map((a) => ({
    id: a.id, title: a.title, icon: a.icon, type: a.type,
    unitIndex: a.unitIndex, lessonSlug: a.lessonSlug,
    completed: done.has(a.id),
  }));
  return NextResponse.json({ activities, count: activities.length },
    user ? undefined : { headers: { "Cache-Control": "private, max-age=300, stale-while-revalidate=3600" } });
}

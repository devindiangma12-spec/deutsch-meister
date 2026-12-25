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
  let done = new Set<string>();
  if (user) {
    await connectDb();
    done = new Set((await LessonProgress.distinct("slug", { userId: user.id })).filter(Boolean));
  }
  const lesson = new URL(req.url).searchParams.get("lesson");
  if (lesson) {
    // Mistake review (Dev, 2026-12-25): due items from earlier lessons
    // replace up to 3 of the 24 rounds, in a varied form. Guests inject
    // the same way from localStorage in ActivityGame.
    const lessonOrder = serialLessons(lang).findIndex((l) => l.slug === lesson);
    const reviews = user && lessonOrder >= 0 ? await dueReviewsFor(user.id, lang, lessonOrder) : [];
    const attempt = Math.max(0, Number(new URL(req.url).searchParams.get("attempt")) || 0);
    const activity = lessonActivityFor(lang, lesson, reviews, attempt);
    if (!activity) return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
    return NextResponse.json({ activity: { ...activity, completed: done.has(activity.id) } });
  }
  const activities = activitiesFor(lang).map((a) => ({ ...a, completed: done.has(a.id) }));
  return NextResponse.json({ activities, count: activities.length });
}

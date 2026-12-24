import { NextResponse } from "next/server";
import { connectDb, Lesson, LessonProgress, awardXp } from "@/lib/db";
import { currentUser } from "@/lib/auth";

/** GET /api/lessons?lang=de — list with per-user completion flag. */
export async function GET(req: Request) {
  const user = await currentUser();
  await connectDb();
  const lang = new URL(req.url).searchParams.get("lang") === "fr" ? "fr" : "de";
  const lessons = await Lesson.find({ language: lang }).sort({ level: 1, _id: 1 }).lean();
  const done = user
    ? new Set((await LessonProgress.distinct("lessonId", { userId: user.id })).map(String))
    : new Set<string>();
  return NextResponse.json({
    lessons: lessons.map((l: any) => ({
      id: String(l._id), slug: l.slug, level: l.level, module: l.module, title: l.title,
      body: l.body, examples: l.examples, rules: l.rules, completed: done.has(String(l._id)),
    })),
  });
}

/** POST { lessonId } — mark complete (+20 XP once). */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  const { lessonId } = await req.json().catch(() => ({}));
  if (!lessonId) return NextResponse.json({ error: "lessonId required." }, { status: 400 });
  await connectDb();
  const existing = await LessonProgress.findOne({ userId: user.id, lessonId });
  if (!existing) {
    await LessonProgress.create({ userId: user.id, lessonId });
    await awardXp(user.id, 20);
  }
  return NextResponse.json({ ok: true, alreadyCompleted: !!existing });
}

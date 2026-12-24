import { NextResponse } from "next/server";
import { connectDb, LessonProgress, awardXp } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { serialLessons, type LangCode } from "@/lib/content";

/** GET /api/lessons?lang=de — locked serial path: Pre-A1 on-ramp, then
 *  A1 units × 6 lesson roles (L1-L6), each with the 12-step lesson structure. */
export async function GET(req: Request) {
  const user = await currentUser();
  await connectDb();
  const lang: LangCode = new URL(req.url).searchParams.get("lang") === "fr" ? "fr" : "de";
  const done = user ? new Set((await LessonProgress.distinct("slug", { userId: user.id })).filter(Boolean)) : new Set();
  const lessons = serialLessons(lang).map((l) => ({ ...l, id: l.slug, completed: done.has(l.slug) }));
  return NextResponse.json({ lessons });
}

/** POST { slug|lessonId } — mark complete (+20 XP once). */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const slug = body.slug ?? body.lessonId;
  if (!slug) return NextResponse.json({ error: "slug required." }, { status: 400 });
  await connectDb();
  const existing = await LessonProgress.findOne({ userId: user.id, slug });
  if (!existing) { await LessonProgress.create({ userId: user.id, slug }); await awardXp(user.id, 20); }
  return NextResponse.json({ ok: true, alreadyCompleted: !!existing });
}

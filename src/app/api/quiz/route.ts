import { NextResponse } from "next/server";
import { connectDb, QuizResult, Mistake, LessonProgress, awardXp } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { cardsFor, curriculumFor, reachedPool, FINISH_FIRST_LESSON, type LangCode } from "@/lib/content";
import { pickUniqueOptions, uniqueOptions } from "@/lib/options";
import { rateLimit, tooMany } from "@/lib/ratelimit";

/**
 * Mixed exercise quiz (research exercise catalogue): vocab MCQ, native-choice
 * (what would a native actually say?), register sort, plus authored unit
 * exercises (fill/order/mcq). Answers graded server-side; wrong answers feed
 * the mistake-repair loop.
 */
function shuffle<T>(a: T[]): T[] { return a.sort(() => Math.random() - 0.5); }

export async function GET(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  const url = new URL(req.url);
  const lang: LangCode = url.searchParams.get("lang") === "fr" ? "fr" : "de";
  const count = Math.min(20, Math.max(3, Number(url.searchParams.get("count")) || 10));
  // Nothing tested before it is taught (Dev, 2026-12-25): questions come
  // only from lessons already reached in the main language. No lesson
  // finished yet = locked, "Finish your first lesson first".
  await connectDb();
  const doneSlugs = new Set((await LessonProgress.distinct("slug", { userId: user.id })).filter(Boolean));
  const pool = reachedPool(lang, doneSlugs);
  if (pool.locked) {
    return NextResponse.json({ locked: true, message: FINISH_FIRST_LESSON, questions: [] });
  }
  const words = pool.words;
  const chunks = pool.chunks.filter((c) => c.spoken !== c.word && c.examSafe !== false);
  const questions: any[] = [];

  for (const w of shuffle([...words]).slice(0, Math.ceil(count * 0.5))) {
    const opts = pickUniqueOptions(shuffle(words.filter((x) => x.slug !== w.slug)).map((x) => x.english), 3, w.english);
    questions.push({ id: `vocab:${w.slug}`, type: "mcq", prompt: `What does “${w.word}” mean?`, example: w.example,
      answer: w.english, options: shuffle([...opts, w.english]) });
  }
  for (const c of shuffle([...chunks]).slice(0, Math.ceil(count * 0.3))) {
    questions.push({ id: `native:${c.slug}`, type: "nativeChoice",
      prompt: `A native speaker wants to say: “${c.english}”. What do they actually say?`,
      answer: c.spoken, options: shuffle(uniqueOptions([c.spoken, c.word,
        ...pickUniqueOptions(shuffle(chunks.filter((x) => x.slug !== c.slug)).map((x) => x.spoken), 3, c.spoken)], c.spoken).slice(0, 4)) });
  }
  const unitExercises = (curriculumFor(lang).units ?? [])
    .filter((_: any, ui: number) => ui <= pool.unitIdx)
    .flatMap((u: any) => u.exercises ?? []);
  for (const e of shuffle([...unitExercises]).slice(0, count)) {
    if (questions.length >= count) break;
    questions.push({ id: `unit:${Math.random().toString(36).slice(2)}:${e.prompt.slice(0, 40)}`,
      type: e.type, prompt: e.prompt, options: e.options ? shuffle(e.type === "order" ? [...e.options] : uniqueOptions(e.options, String(e.answer))) : undefined,
      answer: e.answer, explanation: e.explanation });
  }
  // Top up with more vocab if early lessons have few chunks/exercises yet.
  for (const w of shuffle([...words])) {
    if (questions.length >= count) break;
    if (questions.some((q) => q.id === `vocab:${w.slug}`)) continue;
    const opts = pickUniqueOptions(shuffle(words.filter((x) => x.slug !== w.slug)).map((x) => x.english), 3, w.english);
    questions.push({ id: `vocab:${w.slug}`, type: "mcq", prompt: `What does “${w.word}” mean?`, example: w.example,
      answer: w.english, options: shuffle([...opts, w.english]) });
  }
  // Formative quiz: answers ride along so the child-simple UI can show
  // instant / + the right answer; POST re-grades server-side by slug
  // and feeds wrong answers into mistake repair.
  return NextResponse.json({ questions: shuffle(questions).slice(0, count) });
}

export async function POST(req: Request) {
  const user = await currentUser();
  if (user && !rateLimit(`quiz:${user.id}`, 60, 60 * 60_000)) return tooMany();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  const { answers, language } = await req.json().catch(() => ({}));
  if (!Array.isArray(answers) || !answers.length) {
    return NextResponse.json({ error: "answers[] required." }, { status: 400 });
  }
  await connectDb();
  const lang: LangCode = language === "fr" ? "fr" : "de";
  const cards = new Map(cardsFor(lang).map((c) => [c.slug, c]));
  let score = 0; const detail = []; const mistakeDocs: any[] = [];
  for (const a of answers) {
    let correct = false, expected = a.expected ?? "", prompt = a.prompt ?? a.id;
    if (typeof a.id === "string" && (a.id.startsWith("vocab:") || a.id.startsWith("native:"))) {
      const card = cards.get(a.id.split(":").slice(1).join(":"));
      expected = a.id.startsWith("vocab:") ? card?.english ?? "" : card?.spoken ?? "";
      prompt = card?.word ?? prompt;
      correct = !!card && a.choice === expected;
      if (!correct && card) mistakeDocs.push({ userId: user.id, slug: card.slug, language: lang, prompt, expected, given: a.choice ?? "" });
    } else {
      correct = !!a.expected && String(a.choice).trim().toLowerCase() === String(a.expected).trim().toLowerCase();
    }
    if (correct) score++;
    detail.push({ id: a.id, correct, correctAnswer: expected, yourChoice: a.choice });
  }
  await Promise.all([
    mistakeDocs.length ? Mistake.insertMany(mistakeDocs) : Promise.resolve(),
    QuizResult.create({ userId: user.id, language: lang, score, total: answers.length }),
    awardXp(user.id, score * 5, lang),
  ]);
  return NextResponse.json({ score, total: answers.length, detail });
}

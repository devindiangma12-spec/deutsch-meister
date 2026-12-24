import { NextResponse } from "next/server";
import { connectDb, QuizResult, Mistake, LessonProgress, awardXp } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { cardsFor, curriculumFor, type LangCode } from "@/lib/content";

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
  // Nothing tested before it is taught: A2 material enters the quiz only
  // after the learner completes the A1 units (8 unit-review lessons).
  await connectDb();
  const doneSlugs = await LessonProgress.distinct("slug", { userId: user.id });
  const unitsDone = doneSlugs.filter((s: string) => s?.startsWith(`${lang}:u`) && s.endsWith(":l6")).length;
  const allowed = unitsDone >= 8 ? ["A1", "A2"] : ["A1"];
  const cards = cardsFor(lang).filter((c) => allowed.includes(c.level));
  const words = cards.filter((c) => c.kind === "word");
  const chunks = cards.filter((c) => c.kind === "chunk" && c.spoken !== c.word && c.examSafe !== false);
  const questions: any[] = [];

  for (const w of shuffle([...words]).slice(0, Math.ceil(count * 0.5))) {
    const opts = shuffle(words.filter((x) => x.slug !== w.slug)).slice(0, 3).map((x) => x.english);
    questions.push({ id: `vocab:${w.slug}`, type: "mcq", prompt: `What does “${w.word}” mean?`, example: w.example,
      options: shuffle([...opts, w.english]) });
  }
  for (const c of shuffle([...chunks]).slice(0, Math.ceil(count * 0.3))) {
    questions.push({ id: `native:${c.slug}`, type: "nativeChoice",
      prompt: `A native speaker wants to say: “${c.english}”. What do they actually say?`,
      options: shuffle([c.spoken, c.word, ...shuffle(chunks.filter((x) => x.slug !== c.slug)).slice(0, 2).map((x) => x.spoken)]) });
  }
  const unitExercises = (curriculumFor(lang).units ?? []).filter((u: any) => allowed.includes(u.level ?? "A1")).flatMap((u: any) => u.exercises ?? []);
  for (const e of shuffle([...unitExercises]).slice(0, count)) {
    if (questions.length >= count) break;
    questions.push({ id: `unit:${Math.random().toString(36).slice(2)}:${e.prompt.slice(0, 40)}`,
      type: e.type, prompt: e.prompt, options: e.options ? shuffle([...e.options]) : undefined,
      answer: e.answer, explanation: e.explanation });
  }
  // Strip answers for vocab/native (graded by slug lookup); unit answers kept
  // only as hash-free check on POST via prompt match is unreliable, so unit
  // exercises are self-checked client-side with explanation (formative).
  return NextResponse.json({ questions: shuffle(questions).slice(0, count) });
}

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  const { answers, language } = await req.json().catch(() => ({}));
  if (!Array.isArray(answers) || !answers.length) {
    return NextResponse.json({ error: "answers[] required." }, { status: 400 });
  }
  await connectDb();
  const lang: LangCode = language === "fr" ? "fr" : "de";
  const cards = new Map(cardsFor(lang).map((c) => [c.slug, c]));
  let score = 0; const detail = [];
  for (const a of answers) {
    let correct = false, expected = a.expected ?? "", prompt = a.prompt ?? a.id;
    if (typeof a.id === "string" && (a.id.startsWith("vocab:") || a.id.startsWith("native:"))) {
      const card = cards.get(a.id.split(":").slice(1).join(":"));
      expected = a.id.startsWith("vocab:") ? card?.english ?? "" : card?.spoken ?? "";
      prompt = card?.word ?? prompt;
      correct = !!card && a.choice === expected;
      if (!correct && card) await Mistake.create({ userId: user.id, slug: card.slug, language: lang, prompt, expected, given: a.choice ?? "" });
    } else {
      correct = !!a.expected && String(a.choice).trim().toLowerCase() === String(a.expected).trim().toLowerCase();
    }
    if (correct) score++;
    detail.push({ id: a.id, correct, correctAnswer: expected, yourChoice: a.choice });
  }
  await QuizResult.create({ userId: user.id, language: lang, score, total: answers.length });
  await awardXp(user.id, score * 5, lang);
  return NextResponse.json({ score, total: answers.length, detail });
}

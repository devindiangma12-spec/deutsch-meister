import { NextResponse } from "next/server";
import { connectDb, Vocabulary, QuizResult, awardXp } from "@/lib/db";
import { currentUser } from "@/lib/auth";

/**
 * GET /api/quiz?lang=de&count=10 — generated multiple-choice from vocabulary.
 * The correct answer is checked server-side on POST, never sent to the client.
 */
export async function GET(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  await connectDb();
  const url = new URL(req.url);
  const lang = url.searchParams.get("lang") === "fr" ? "fr" : "de";
  const count = Math.min(20, Math.max(3, Number(url.searchParams.get("count")) || 10));
  const words = await Vocabulary.aggregate([
    { $match: { language: lang } }, { $sample: { size: count + 30 } },
  ]);
  if (words.length < 4) return NextResponse.json({ error: "Not enough vocabulary." }, { status: 500 });
  const questions = words.slice(0, count).map((w: any, i: number) => {
    const options = words.filter((x: any) => String(x._id) !== String(w._id)).slice(i, i + 3).map((x: any) => x.english);
    options.splice(Math.floor(Math.random() * 4), 0, w.english);
    return { vocabId: String(w._id), prompt: w.word, example: w.example, options };
  });
  return NextResponse.json({ questions });
}

/** POST { answers: [{vocabId, choice}], language } — grade + save + XP. */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  const { answers, language } = await req.json().catch(() => ({}));
  if (!Array.isArray(answers) || !answers.length) {
    return NextResponse.json({ error: "answers[] required." }, { status: 400 });
  }
  await connectDb();
  let score = 0;
  const detail = [];
  for (const a of answers) {
    const row: any = await Vocabulary.findById(a.vocabId).lean();
    const correct = !!row && row.english === a.choice;
    if (correct) score++;
    detail.push({ vocabId: a.vocabId, word: row?.word, correctAnswer: row?.english, yourChoice: a.choice, correct });
  }
  await QuizResult.create({ userId: user.id, language: language === "fr" ? "fr" : "de", score, total: answers.length });
  await awardXp(user.id, score * 5);
  return NextResponse.json({ score, total: answers.length, detail });
}

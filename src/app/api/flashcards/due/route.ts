import { NextResponse } from "next/server";
import { connectDb, Vocabulary, CardProgress } from "@/lib/db";
import { currentUser } from "@/lib/auth";

/** GET /api/flashcards/due?lang=de&limit=20 — due reviews first, then new cards. */
export async function GET(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  await connectDb();
  const url = new URL(req.url);
  const lang = url.searchParams.get("lang") === "fr" ? "fr" : "de";
  const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit")) || 20));

  const dueProgress = await CardProgress.find({ userId: user.id, dueAt: { $lte: new Date() } })
    .sort({ dueAt: 1 }).populate("vocabId").lean();
  const due = dueProgress
    .filter((p: any) => p.vocabId?.language === lang)
    .slice(0, limit)
    .map((p: any) => ({ id: String(p.vocabId._id), word: p.vocabId.word, english: p.vocabId.english, example: p.vocabId.example, level: p.vocabId.level, theme: p.vocabId.theme, kind: "review" }));

  let fresh: any[] = [];
  if (due.length < limit) {
    const startedIds = await CardProgress.distinct("vocabId", { userId: user.id });
    fresh = (await Vocabulary.find({ language: lang, _id: { $nin: startedIds } })
      .sort({ level: 1, theme: 1, word: 1 }).limit(limit - due.length).lean())
      .map((v: any) => ({ id: String(v._id), word: v.word, english: v.english, example: v.example, level: v.level, theme: v.theme, kind: "new" }));
  }

  const [total, started, mastered] = await Promise.all([
    Vocabulary.countDocuments({ language: lang }),
    CardProgress.countDocuments({ userId: user.id }).then(async () => {
      const ids = await Vocabulary.distinct("_id", { language: lang });
      return CardProgress.countDocuments({ userId: user.id, vocabId: { $in: ids } });
    }),
    Vocabulary.distinct("_id", { language: lang }).then((ids) =>
      CardProgress.countDocuments({ userId: user.id, vocabId: { $in: ids }, intervalDays: { $gte: 21 } })),
  ]);
  return NextResponse.json({ cards: [...due, ...fresh], counts: { total, started, mastered } });
}

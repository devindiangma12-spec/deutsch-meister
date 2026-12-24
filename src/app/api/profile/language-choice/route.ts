import { NextResponse } from "next/server";
import { connectDb, User } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { isLanguageChoice, chosenLangs } from "@/lib/choice";

/**
 * POST { choice: "de" | "fr" | "both" } — save what the learner studies.
 * Asked once after login/register; changeable any time from the dashboard.
 * Changing the choice never deletes progress: each language keeps its own
 * lessons, cards, XP, streak and resume point, so adding the second
 * language later (or switching to Both) continues exactly where it left off.
 */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  const { choice } = await req.json().catch(() => ({}));
  if (!isLanguageChoice(choice)) {
    return NextResponse.json({ error: 'choice must be "de", "fr" or "both".' }, { status: 400 });
  }
  await connectDb();
  await User.updateOne(
    { _id: user.id },
    { languageChoice: choice, targetLang: choice === "fr" ? "fr" : "de" },
  );
  return NextResponse.json({ ok: true, languageChoice: choice, chosenLangs: chosenLangs(choice) });
}

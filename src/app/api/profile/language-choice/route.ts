import { NextResponse } from "next/server";
import { connectDb, User } from "@/lib/db";
import { currentUserDb, refreshSessionClaims } from "@/lib/auth";
import { isLanguageChoice, chosenLangs } from "@/lib/choice";

/**
 * POST { choice: "de" | "fr" } — set the ONE main language.
 * Asked once after login/register; afterwards switchable only from
 * Settings → Learning. Switching never deletes progress: each language
 * keeps its own lessons, cards, XP, streak and resume point, so switching
 * back continues exactly where it left off.
 */
export async function POST(req: Request) {
  const user = await currentUserDb(); // sensitive: verify in DB
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  const { choice } = await req.json().catch(() => ({}));
  if (!isLanguageChoice(choice)) {
    return NextResponse.json({ error: 'choice must be one language: "de" or "fr".' }, { status: 400 });
  }
  await connectDb();
  await User.updateOne(
    { _id: user.id },
    { languageChoice: choice, targetLang: choice },
  );
  await refreshSessionClaims(user, { languageChoice: choice }); // claims never stale
  return NextResponse.json({ ok: true, languageChoice: choice, chosenLangs: chosenLangs(choice) });
}

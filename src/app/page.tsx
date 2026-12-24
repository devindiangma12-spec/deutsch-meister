import Link from "next/link";
import { redirect } from "next/navigation";
import { contentCounts } from "@/lib/content";
import { currentUser } from "@/lib/auth";
import Mascot from "@/components/Mascot";

export const dynamic = "force-dynamic";

export default async function Home() {
  // Landing page is PRE-login only. Logged-in users go straight to their
  // own ID/dashboard (or the one-time language choice first) — they never
  // see this page again after login.
  const user = await currentUser();
  if (user) redirect(user.languageChoice ? "/dashboard" : "/choose-language");
  const counts = contentCounts();
  const deCards = counts.de.cards, frCards = counts.fr.cards;
  const deLessons = counts.de.lessons, frLessons = counts.fr.lessons;

  return (
    <div>
      <section className="py-12 text-center sm:py-20">
        <div className="mb-2 flex justify-center">
          <Mascot size={150} mood="happy" message="Hallo! Salut! Ich bin Pip 🦊" />
        </div>
        <p className="mb-4 text-sm font-bold uppercase tracking-widest text-brand">
          German 🇩🇪 · French 🇫🇷 · English
        </p>
        <h1 className="mx-auto max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl">
          Learn German and French, <span className="text-brand">one honest lesson</span> at a time.
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-ink/60">
          A serial A1 + A2 course for German and French taught through English —
          book form and how natives really talk, side by side. Flashcards, lessons, quizzes and a translator — with progress that is saved to your account
          and numbers that come from the real content, not marketing.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/register" className="btn-primary">Start learning free</Link>
          <Link href="/translate" className="btn-ghost">Try the translator</Link>
        </div>
        <p className="mt-6 text-sm text-ink/50">
          {deCards} German cards · {frCards} French cards · {deLessons + frLessons} lessons — real content, counted from the course data — A1 and A2 paths complete for both languages, B1–B2 in preparation.
        </p>
      </section>

    </div>
  );
}

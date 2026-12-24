import Link from "next/link";
import { connectDb, Vocabulary, Lesson } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function Home() {
  await connectDb();
  const [deCards, frCards, deLessons, frLessons] = await Promise.all([
    Vocabulary.countDocuments({ language: "de" }),
    Vocabulary.countDocuments({ language: "fr" }),
    Lesson.countDocuments({ language: "de" }),
    Lesson.countDocuments({ language: "fr" }),
  ]);

  return (
    <div>
      <section className="py-16 text-center sm:py-24">
        <p className="mb-4 text-sm font-bold uppercase tracking-widest text-brand">
          German 🇩🇪 · French 🇫🇷 · English
        </p>
        <h1 className="mx-auto max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl">
          Learn German and French, <span className="text-brand">one honest lesson</span> at a time.
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-ink/60">
          Spaced-repetition flashcards, structured lessons, quizzes and a
          German–French translator — with progress that is saved to your account
          and numbers that come from the real content, not marketing.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/register" className="btn-primary">Start learning free</Link>
          <Link href="/translate" className="btn-ghost">Try the translator</Link>
        </div>
        <p className="mt-6 text-sm text-ink/50">
          {deCards} German cards · {frCards} French cards · {deLessons + frLessons} lessons — counted live from the database.
        </p>
      </section>

    </div>
  );
}

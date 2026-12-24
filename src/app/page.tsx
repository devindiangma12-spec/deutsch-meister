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

      <section className="grid gap-5 pb-16 sm:grid-cols-3">
        {[
          ["🃏 Flashcards that stick", "Again / Hard / Good / Easy grading schedules each card at the right moment, per user, saved in MongoDB."],
          ["📚 Structured lessons", `${deLessons} German lessons (A1–C2) and ${frLessons} French starter lessons with examples and rules.`],
          ["🔁 German ↔ French translator", "Instant dictionary translation between German, French and English — coverage labelled honestly."],
          ["🏆 XP & streaks", "Every review, quiz and lesson earns XP. Your dashboard shows due reviews and real progress per language."],
          ["❓ Quizzes", "Multiple-choice quizzes generated from the vocabulary you are learning, graded on the server."],
          ["🔐 Your account", "Email + password login. Your progress follows you across devices."],
        ].map(([title, body]) => (
          <div key={title} className="card">
            <h3 className="mb-2 font-bold">{title}</h3>
            <p className="text-sm text-ink/60">{body}</p>
          </div>
        ))}
      </section>

      <section className="card mb-16 flex flex-col items-center gap-4 text-center">
        <h2 className="text-2xl font-extrabold">Bereit? Prêt ? Ready?</h2>
        <p className="max-w-xl text-ink/60">
          Create a free account and do your first 20 cards today. Five minutes
          a day beats five hours once a month.
        </p>
        <Link href="/register" className="btn-primary">Create free account</Link>
      </section>
    </div>
  );
}

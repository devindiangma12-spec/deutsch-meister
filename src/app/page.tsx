import Link from "next/link";
import Icon from "@/components/Icon";
import { redirect } from "next/navigation";
import { contentCounts } from "@/lib/content";
import { currentUser } from "@/lib/auth";
import Mascot from "@/components/Mascot";
import CountUp from "@/components/CountUp";

export const dynamic = "force-dynamic";

const FEATURES = [
  {
    icon: "route", tint: "bg-brand-soft", title: "A path that never jumps",
  },
  {
    icon: "fox", tint: "bg-red-100", title: "Talk with Pip, out loud",
  },
  {
    icon: "chat", tint: "bg-bleu-soft", title: "Book form + real speech",
  },
  {
    icon: "game", tint: "bg-grape-soft", title: "Practice that sticks",
  },
  {
    icon: "cards", tint: "bg-mint-soft", title: "Smart flashcards",
  },
  {
    icon: "globe", tint: "bg-gold-soft", title: "Reading & world news",
  },
];

export default async function Home() {
  // Landing page is PRE-login only. Logged-in users go straight to their
  // own ID/dashboard (or the one-time language choice first).
  const user = await currentUser();
  if (user) redirect(user.languageChoice ? "/dashboard" : "/choose-language");
  const counts = contentCounts();
  const deCards = counts.de.cards, frCards = counts.fr.cards;
  const deLessons = counts.de.lessons, frLessons = counts.fr.lessons;

  return (
    <div>
      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden py-14 text-center sm:py-20">

        <div className="relative mb-3 flex justify-center">
          <Mascot size={168} mood="happy" message="Hi! I'm Pip, your learning buddy" />
        </div>
        <p className="eyebrow relative"><Icon name="flag-de" /> German · <Icon name="flag-fr" /> French · taught in English</p>
        <h1 className="display relative mx-auto mt-5 max-w-3xl text-[2rem] leading-[1.08] sm:text-6xl">
          Learn German or French,{" "}
          <span className="grad-text">one honest lesson</span> at a time.
        </h1>
        <div className="relative mx-auto mt-9 flex max-w-sm flex-col justify-center gap-3 sm:max-w-none sm:flex-row sm:flex-wrap">
          <Link href="/register" className="btn-primary !px-8 !py-3.5 !text-lg"><Icon name="play" /> Start learning free</Link>
          <Link href="/translate" className="btn-ghost !px-8 !py-3.5 !text-lg">Try the translator</Link>
        </div>

        <div className="relative mx-auto mt-12 grid max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="stat-tile card-hover">
            <p className="stat-num text-brand"><CountUp value={deLessons + frLessons} /></p>
            <p className="stat-label">Lessons + boss tests</p>
          </div>
          <div className="stat-tile card-hover">
            <p className="stat-num text-bleu"><CountUp value={deCards + frCards} /></p>
            <p className="stat-label">Flashcards</p>
          </div>
          <div className="stat-tile card-hover">
            <p className="stat-num text-grape">196</p>
            <p className="stat-label">Fun activities</p>
          </div>
          <div className="stat-tile card-hover">
            <p className="stat-num text-mint">A1–C2</p>
            <p className="stat-label">Both complete</p>
          </div>
        </div>
        <p className="relative mt-5 text-sm font-semibold text-ink/45">
          Pre-A1 → A1 → A2 → B1 → B2 → C1 → C2
        </p>
      </section>

      {/* ---------- Try a real sentence ---------- */}
      <section className="card card-tint mx-auto max-w-3xl text-center">
        
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-black/[0.06] bg-white p-5 text-left">
            <p className="text-xs font-black uppercase tracking-widest text-brand"><Icon name="flag-de" /> German</p>
            <p className="target mt-2 text-xl">Ich hätte gern einen Kaffee.</p>
            <p className="gloss mt-1">I would like a coffee.</p>
            <p className="mt-3 text-sm font-semibold text-ink/60">
              <Icon name="chat" /> Natives often say: <span className="target">Einen Kaffee, bitte!</span>{" "}
              <span className="gloss">— A coffee, please!</span>
            </p>
          </div>
          <div className="rounded-2xl border border-black/[0.06] bg-white p-5 text-left">
            <p className="text-xs font-black uppercase tracking-widest text-bleu"><Icon name="flag-fr" /> French</p>
            <p className="target mt-2 text-xl">Je voudrais un café.</p>
            <p className="gloss mt-1">I would like a coffee.</p>
            <p className="mt-3 text-sm font-semibold text-ink/60">
              <Icon name="chat" /> Natives often say: <span className="target">Un café, s&apos;il vous plaît !</span>{" "}
              <span className="gloss">— A coffee, please!</span>
            </p>
          </div>
        </div>
      </section>

      {/* ---------- Features ---------- */}
      <section className="pb-16">
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-2">
          {FEATURES.map((f) => (
            <article key={f.title} className="card card-hover">
              <span className={`flex h-14 w-14 items-center justify-center rounded-2xl text-3xl ${f.tint}`} aria-hidden="true">
                <Icon name={f.icon} className="h-8 w-8" />
              </span>
              <h3 className="mt-4 text-xl font-extrabold">{f.title}</h3>
            </article>
          ))}
        </div>
        <div className="mt-12 text-center">
          <Link href="/register" className="btn-primary !px-8 !py-3.5 !text-lg">Create your free account</Link>
        </div>
      </section>
    </div>
  );
}

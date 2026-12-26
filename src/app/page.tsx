import Link from "next/link";
import Icon from "@/components/Icon";
import { redirect } from "next/navigation";
import { contentCounts } from "@/lib/content";
import { currentUser } from "@/lib/auth";
import Mascot from "@/components/Mascot";

export const dynamic = "force-dynamic";

const FEATURES = [
  {
    icon: "route", tint: "bg-brand-soft", title: "A path that never jumps",
    text: "Pre-A1 on-ramp, then A1 to C2 unit by unit in strict order. Nothing is tested before it is taught — you always know your next step.",
  },
  {
    icon: "fox", tint: "bg-red-100", title: "Talk with Pip, out loud",
    text: "Hold the mic and have a real voice conversation in German or French. Pip listens, understands you, and answers by voice — A1 to C2.",
  },
  {
    icon: "chat", tint: "bg-bleu-soft", title: "Book form + real speech",
    text: "Every dialogue shows the correct form and how natives actually say it, labelled formal, casual or slang — with the English meaning beside it.",
  },
  {
    icon: "game", tint: "bg-grape-soft", title: "Fun activities with tricks",
    text: "98 bonus games per language woven into the path, each opening with a loophole trick that makes the hard part suddenly easy.",
  },
  {
    icon: "cards", tint: "bg-mint-soft", title: "Smart flashcards",
    text: "Spaced repetition timed to your memory, daily caps so you never drown, and a mistake-repair loop that fixes weak spots first.",
  },
  {
    icon: "globe", tint: "bg-gold-soft", title: "Reading & world news",
    text: "Jokes, stories and today's trending world headlines in your language — always with English help, so you are never lost.",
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
        <span className="hero-blob left-[4%] top-10 h-16 w-16 bg-brand/25" aria-hidden="true" />
        <span className="hero-blob right-[6%] top-24 h-20 w-20 bg-bleu/25" style={{ animationDelay: "1.4s" }} aria-hidden="true" />
        <span className="hero-blob bottom-8 left-[12%] h-10 w-10 bg-sky-300/50" style={{ animationDelay: "2.6s" }} aria-hidden="true" />
        <span className="hero-blob bottom-16 right-[14%] h-12 w-12 bg-red-300/40" style={{ animationDelay: "0.8s" }} aria-hidden="true" />

        <div className="relative mb-3 flex justify-center">
          <Mascot size={168} mood="happy" message="Hi! I'm Pip, your learning buddy " />
        </div>
        <p className="eyebrow relative"><Icon name="flag-de" /> German · <Icon name="flag-fr" /> French · taught in English</p>
        <h1 className="display relative mx-auto mt-5 max-w-3xl text-4xl sm:text-7xl">
          Learn German or French,{" "}
          <span className="grad-text">one honest lesson</span> at a time.
        </h1>
        <p className="lede relative mx-auto mt-6 max-w-2xl">
          A complete serial A1 to C2 course with a talking fox, clear computer
          voices you can slow down, fun games and progress saved to your account. Every number
          below comes from the real course data — not marketing.
        </p>
        <div className="relative mx-auto mt-9 flex max-w-sm flex-col justify-center gap-3 sm:max-w-none sm:flex-row sm:flex-wrap">
          <Link href="/register" className="btn-primary !px-8 !py-3.5 !text-lg"><Icon name="play" /> Start learning free</Link>
          <Link href="/translate" className="btn-ghost !px-8 !py-3.5 !text-lg">Try the translator</Link>
        </div>

        <div className="relative mx-auto mt-12 grid max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="stat-tile card-hover">
            <p className="stat-num text-brand">{deLessons + frLessons}</p>
            <p className="stat-label">Lessons + boss tests</p>
          </div>
          <div className="stat-tile card-hover">
            <p className="stat-num text-bleu">{(deCards + frCards).toLocaleString()}</p>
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
          {deCards.toLocaleString()} German cards · {frCards.toLocaleString()} French cards ·
          Full path complete for both languages: Pre-A1 → A1 → A2 → B1 → B2 → C1 → C2
        </p>
      </section>

      {/* ---------- Try a real sentence ---------- */}
      <section className="card card-tint mx-auto max-w-3xl text-center">
        <p className="eyebrow">See how it teaches</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-3xl bg-white/80 p-5 text-left">
            <p className="text-xs font-black uppercase tracking-widest text-brand"><Icon name="flag-de" /> German</p>
            <p className="target mt-2 text-xl">Ich hätte gern einen Kaffee.</p>
            <p className="gloss mt-1">I would like a coffee.</p>
            <p className="mt-3 text-sm font-semibold text-ink/60">
              <Icon name="chat" /> Natives often say: <span className="target">Einen Kaffee, bitte!</span>{" "}
              <span className="gloss">— A coffee, please!</span>
            </p>
          </div>
          <div className="rounded-3xl bg-white/80 p-5 text-left">
            <p className="text-xs font-black uppercase tracking-widest text-bleu"><Icon name="flag-fr" /> French</p>
            <p className="target mt-2 text-xl">Je voudrais un café.</p>
            <p className="gloss mt-1">I would like a coffee.</p>
            <p className="mt-3 text-sm font-semibold text-ink/60">
              <Icon name="chat" /> Natives often say: <span className="target">Un café, s&apos;il vous plaît !</span>{" "}
              <span className="gloss">— A coffee, please!</span>
            </p>
          </div>
        </div>
        <p className="mt-5 font-semibold text-ink/60">
          The language you are learning, always with the English meaning right beside it.
        </p>
      </section>

      {/* ---------- Features ---------- */}
      <section className="py-16">
        <div className="text-center">
          <p className="eyebrow">Why DeuFra</p>
          <h2 className="section-title mt-4">Built to keep you going</h2>
          <p className="lede mx-auto mt-3 max-w-xl">
            No boredom, no jumping around, no fake numbers — just a clear path
            and a fox who celebrates every step.
          </p>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <article key={f.title} className="card card-hover">
              <span className={`flex h-14 w-14 items-center justify-center rounded-2xl text-3xl ${f.tint}`} aria-hidden="true">
                <Icon name={f.icon} className="h-8 w-8" />
              </span>
              <h3 className="mt-4 text-xl font-extrabold">{f.title}</h3>
              <p className="mt-2 font-semibold leading-relaxed text-ink/60">{f.text}</p>
            </article>
          ))}
        </div>
        <div className="mt-12 text-center">
          <Link href="/register" className="btn-primary !px-8 !py-3.5 !text-lg">Create your free account</Link>
          <p className="mt-3 text-sm font-semibold text-ink/45">
            Pick one main language, learn at your pace, switch any time in Settings.
          </p>
        </div>
      </section>
    </div>
  );
}

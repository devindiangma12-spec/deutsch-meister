"use client";
import { useState } from "react";
import type { Lang } from "@/components/LangToggle";
import ActivityGame from "@/components/ActivityGame";

/**
 * One lesson on its OWN page (Dev, 2026-12-25): line by line
 * Look -> Listen -> Say it -> Play, with the 24-question activity inside
 * this page. PASS RULE: the lesson clears only when every activity
 * question ends correct (wrong answers are retried until fixed, no
 * skipping) — only then does the next circle unlock.
 */
/** Child-simple lesson journey (Dev, 2026-12-25): line by line, one
 *  small step at a time — Look, Listen, Say it, Play. */
const JOURNEY = ["1 👀 Look", "2 👂 Listen", "3 🗣️ Say it", "4 🎮 Play"];
function StepHead({ n, icon, title }: { n: number; icon: string; title: string }) {
  return (
    <h3 className="mb-3 mt-7 flex items-center gap-2.5 font-display text-2xl font-extrabold">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-lg text-white shadow">{n}</span>
      {icon} {title}
    </h3>
  );
}
function LineCard({ target, english, lang, note }: { target: string; english?: string; lang: Lang; note?: string }) {
  return (
    <div className="flex items-center gap-3 rounded-3xl bg-white px-5 py-4 shadow ring-2 ring-ink/5">
      <div className="min-w-0 flex-1">
        <p className="target text-2xl leading-snug">{target}</p>
        {english && <p className="gloss mt-0.5 text-lg">“{english}”</p>}
        {note && <p className="mt-0.5 text-sm font-semibold text-ink/50">{note}</p>}
      </div>
      <button aria-label={`Listen: ${target}`} onClick={() => {
        const u = new SpeechSynthesisUtterance(target);
        u.lang = lang === "de" ? "de-DE" : "fr-FR"; u.rate = 0.8;
        speechSynthesis.cancel(); speechSynthesis.speak(u);
      }} className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-bleu/15 text-2xl transition hover:bg-bleu/25 active:scale-95">
        🔊
      </button>
    </div>
  );
}
function Speak({ text, lang }: { text: string; lang: Lang }) {
  if (!text) return null;
  return <button aria-label="Listen" className="ml-2 text-brand" onClick={() => {
    const u = new SpeechSynthesisUtterance(text); u.lang = lang === "de" ? "de-DE" : "fr-FR"; u.rate = 0.85;
    speechSynthesis.speak(u); }}>🔊</button>;
}

export default function LessonView({ lesson, lang, activity, cleared, onCleared }: {
  lesson: any; lang: Lang; activity: any; cleared: boolean; onCleared: () => void;
}) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  return (
    <div>
  {/* The journey: 4 easy steps, always the same */}
  <div className="flex flex-wrap gap-2">
    {JOURNEY.map((j) => (
      <span key={j} className="rounded-full bg-bleu/10 px-4 py-2 font-display text-base font-extrabold">{j}</span>
    ))}
  </div>
  <p className="mt-4 rounded-3xl bg-emerald-50 px-5 py-3.5 text-lg font-bold text-emerald-900">
    🎯 After this lesson, you can: {lesson.canDo}
  </p>
  {lesson.story && (
    <p className="mt-3 rounded-3xl bg-paper px-5 py-3.5 text-lg font-semibold">📖 {lesson.story}</p>
  )}

  {/* STEP 1 — Look: new words, one line each */}
  {(lesson.examples?.length > 0 || lesson.body) && <StepHead n={1} icon="👀" title="Look at the new words" />}
  {lesson.body && (
    <div className="space-y-2">
      {String(lesson.body).split(/(?<=[.!?])\s+/).filter(Boolean).map((line: string, i: number) => (
        <p key={i} className="rounded-3xl bg-paper px-5 py-3.5 text-lg font-semibold leading-relaxed">{line}</p>
      ))}
    </div>
  )}
  {lesson.examples?.length > 0 && (
    <div className="mt-3 space-y-2.5">
      {lesson.examples.map((ex: any, i: number) => (
        <LineCard key={i} lang={lang}
          target={ex.target || ex.german || ex.french}
          english={ex.english} note={ex.note} />
      ))}
      <p className="pt-1 text-center font-bold text-ink/50">👆 Tap 🔊. Listen. Say it out loud too!</p>
    </div>
  )}
  {lesson.vocabThemes?.length > 0 && (
    <p className="mt-3 text-center text-sm font-bold text-ink/45">
      Words about: {lesson.vocabThemes.join(" · ")}
    </p>
  )}

  {/* STEP 2 — Listen: the talk, line by line */}
  {lesson.dialogue?.length > 0 && <StepHead n={2} icon="👂" title="Listen to the talk" />}
  {lesson.dialogue?.length > 0 && (
    <div className="space-y-2.5">
      {lesson.dialogue.map((d: any, i: number) => (
        <div key={i} className={`max-w-[92%] rounded-3xl px-5 py-3.5 shadow ring-2 ring-ink/5 ${i % 2 ? "ml-auto bg-bleu/10" : "bg-white"}`}>
          <p className="text-sm font-extrabold uppercase tracking-wide text-ink/45">{d.speaker}</p>
          <p className="target mt-0.5 text-2xl leading-snug">{d.target}
            <Speak text={d.target} lang={lang} /></p>
          <p className="gloss text-lg">“{d.english}”</p>
          {d.spoken && d.spoken !== d.target && (
            <p className="mt-1.5 text-base font-semibold text-ink/60">
              🗣️ Real people say: <span className="target">{d.spoken}</span>
              <Speak text={d.spoken} lang={lang} />
            </p>
          )}
        </div>
      ))}
      <p className="pt-1 text-center font-bold text-ink/50">Read one line. Listen. Say it. Then the next line!</p>
    </div>
  )}

  {/* Easy rule */}
  {lesson.grammar && (
    <>
      <StepHead n={3} icon="💡" title="The easy rule" />
      <div className="rounded-3xl bg-amber-50 px-5 py-4 ring-2 ring-amber-200">
        <p className="font-display text-xl font-extrabold">{lesson.grammar.title}</p>
        <div className="mt-2 space-y-1.5">
          {String(lesson.grammar.plainEnglish).split(/(?<=[.!?])\s+/).filter(Boolean).map((line: string, i: number) => (
            <p key={i} className="text-lg font-semibold leading-relaxed">{line}</p>
          ))}
        </div>
      </div>
      {(lesson.grammar.examples ?? []).length > 0 && (
        <div className="mt-3 space-y-2.5">
          {(lesson.grammar.examples ?? []).map((ex: any, i: number) => (
            <LineCard key={i} lang={lang} target={ex.target} english={ex.english} />
          ))}
        </div>
      )}
    </>
  )}

  {/* STEP 3/4 — Your turn: say it + practice with clear feedback */}
  {(lesson.practice?.length > 0 || lesson.exercises?.length > 0) && (
    <StepHead n={lesson.grammar ? 4 : 3} icon="🗣️" title="Your turn — try it!" />
  )}
  {lesson.practice?.length > 0 && (
    <div className="space-y-2.5">
      {lesson.practice.map((p: any, i: number) => (
        <details key={i} className="rounded-3xl bg-white px-5 py-4 shadow ring-2 ring-ink/5">
          <summary className="cursor-pointer text-lg font-bold">{p.prompt}
            <span className="block text-sm font-extrabold text-bleu">Say your answer out loud, then tap to see 👇</span>
          </summary>
          <p className="target mt-2 text-2xl">{p.answer}<Speak text={p.answer} lang={lang} /></p>
        </details>
      ))}
    </div>
  )}
  {lesson.exercises?.length > 0 && (
    <div className="mt-3 space-y-3">
      {lesson.exercises.map((e: any, i: number) => {
        const key = `${lesson.slug}:${i}`;
        const given = answers[key];
        const isRight = given !== undefined &&
          String(given).trim().toLowerCase() === String(e.answer).trim().toLowerCase();
        return (
          <div key={key} className="rounded-3xl bg-paper px-5 py-4">
            <p className="text-lg font-bold">👉 {e.prompt}</p>
            {e.options ? (
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {e.options.map((o: string) => (
                  <button key={o} onClick={() => setAnswers({ ...answers, [key]: o })}
                    className={`target min-h-[60px] rounded-3xl px-4 py-3 text-xl font-bold transition ${
                      given === o ? (o === e.answer ? "bg-green-500 text-white" : "bg-red-500 text-white")
                      : given && o === e.answer ? "bg-green-200 text-green-900 ring-4 ring-green-400"
                      : "bg-white shadow ring-2 ring-ink/10 hover:ring-bleu/50"}`}>
                    {o}{given && o === e.answer ? " ✅" : given === o ? " ❌" : ""}
                  </button>
                ))}
              </div>
            ) : (
              <input className="input mt-3 min-h-[60px] text-xl font-bold" placeholder="Type your answer here…"
                value={given ?? ""} onChange={(ev) => setAnswers({ ...answers, [key]: ev.target.value })} />
            )}
            {given && (
              <div role="status" className={`mt-3 rounded-2xl px-4 py-3 ${isRight ? "bg-emerald-100" : "bg-red-100"}`}>
                <p className="font-display text-xl font-extrabold">
                  {isRight ? "✅ Correct! Great job!" : "❌ Not quite. Good try!"}
                </p>
                {!isRight && (
                  <p className="mt-1 text-lg">Right answer: <span className="target text-xl">{e.answer}</span>
                    <Speak text={String(e.answer)} lang={lang} /></p>
                )}
                {e.explanation && <p className="mt-1 font-semibold text-ink/70">💡 {e.explanation}</p>}
                {!isRight && (
                  <button className="btn-ghost mt-3 min-h-[52px] px-5 text-base"
                    onClick={() => { const n = { ...answers }; delete n[key]; setAnswers(n); }}>
                    ↩️ Try again
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  )}
  {lesson.mission && (
    <p className="mt-5 rounded-3xl bg-bleu/10 px-5 py-4 text-lg font-bold">
      🎯 Real-life mission: {lesson.mission}
    </p>
  )}

  {/* Final step — Play the game */}
  <div className="mt-7 rounded-3xl border-4 border-dashed border-brand/30 bg-paper p-4 sm:p-5">
    <p className="font-display text-2xl font-extrabold">🎮 Now play the game!</p>
    <p className="mt-1.5 text-base font-semibold text-ink/60">
      24 easy questions. Speaking, listening, word games.
      One question at a time. Wrong? Try again until it is right —
      that is how you clear the lesson. Pip helps you! 🦊
    </p>
    <div className="mt-4">
      {activity ? (
        <ActivityGame activity={activity} lang={lang} onDone={() => onCleared()} />
      ) : (
        <p className="font-display text-lg font-bold text-ink/50">Loading your game… 🦊</p>
      )}
    </div>
  </div>
  <div className={`mt-5 rounded-3xl px-5 py-4 text-center font-bold ${cleared || lesson.completed ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900"}`}>
    {cleared || lesson.completed
      ? "✅ Lesson cleared — every question right. The next circle is unlocked! 🎉"
      : "🔒 Pass rule: finish the game above with every question right. Wrong answers must be retried and fixed — then this lesson clears and the next circle unlocks. No skipping!"}
  </div>

    </div>
  );
}

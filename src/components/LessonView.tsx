"use client";
import { useState } from "react";
import Icon from "@/components/Icon";
import type { Lang } from "@/components/LangToggle";
import ActivityGame from "@/components/ActivityGame";
import { speakText } from "@/lib/tts";
import { SlowReplay } from "@/components/TtsSpeedToggle";

/**
 * One lesson on its OWN page (Dev, 2026-12-25): line by line
 * Look -> Listen -> Say it -> Play, with the 24-question activity inside
 * this page. PASS RULE: the lesson clears only when every activity
 * question ends correct (wrong answers are retried until fixed, no
 * skipping) — only then does the next circle unlock.
 */
/** Child-simple lesson journey (Dev, 2026-12-25): line by line, one
 *  small step at a time — Look, Listen, Say it, Play. */
const JOURNEY = ["1 Look", "2 Listen", "3 Say it", "4 Play"];
function StepHead({ n, icon, title }: { n: number; icon: string; title: string }) {
  return (
    <h3 className="mb-2.5 mt-5 flex items-center gap-2 font-display text-xl font-extrabold sm:mb-3 sm:mt-7 sm:gap-2.5 sm:text-2xl">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-base text-white shadow sm:h-10 sm:w-10 sm:text-lg">{n}</span>
      <Icon name={icon} /> {title}
    </h3>
  );
}
function LineCard({ target, english, lang, note }: { target: string; english?: string; lang: Lang; note?: string }) {
  return (
    <div className="flex items-center gap-2.5 rounded-2xl bg-white px-4 py-3 shadow ring-2 ring-ink/5 sm:gap-3 sm:rounded-3xl sm:px-5 sm:py-4">
      <div className="min-w-0 flex-1">
        <p className="target text-xl leading-snug sm:text-2xl">{target}</p>
        {english && <p className="gloss mt-0.5 text-[15px] sm:text-lg">“{english}”</p>}
        {note && <p className="mt-0.5 text-sm font-semibold text-ink/50">{note}</p>}
      </div>
      <span className="flex shrink-0 items-center gap-1.5">
        <button aria-label={`Listen: ${target}`} onClick={() => speakText(target, lang, { rate: 0.8 })} className="flex h-11 w-11 items-center justify-center rounded-full bg-bleu/15 text-xl transition hover:bg-bleu/25 active:scale-95 sm:h-14 sm:w-14 sm:text-2xl">
          <Icon name="volume" /> 
        </button>
        <SlowReplay text={target} lang={lang} />
      </span>
    </div>
  );
}
function Speak({ text, lang }: { text: string; lang: Lang }) {
  if (!text) return null;
  return (
    <span className="ml-2 inline-flex items-center gap-1 align-middle">
      <button aria-label="Listen" className="text-brand" onClick={() => speakText(text, lang, { rate: 0.85 })}><Icon name="volume" /> </button>
      <SlowReplay text={text} lang={lang} className="!h-9 !w-9 text-base" />
    </span>
  );
}

/** Loose compare for typed answers: case, accents and punctuation don't
 *  block a child who knows the word (ä = a, é = e, ß = ss). */
function normAnswer(v: string) {
  return v.toLowerCase().replace(/ß/g, "ss").normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ").trim();
}

/**
 * The distinct task for THIS lesson role (content.ts buildRoleTask):
 * L1 dialogue · L2 grammar · L3 listening (ears first, words hidden) ·
 * L4 type-it words · L5 speaking+writing mission · L6 review clinic.
 * Practice only — the 24-question game below still clears the lesson.
 */
function RoleTaskCard({ task, lang }: { task: any; lang: Lang }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const [typedChecked, setTypedChecked] = useState<boolean | null>(null);
  const [showWords, setShowWords] = useState(task.kind !== "listening");
  const [sentence, setSentence] = useState("");
  const [sentenceMsg, setSentenceMsg] = useState<string | null>(null);
  const [checks, setChecks] = useState<boolean[]>([]);
  if (!task) return null;
  const q = task.question;
  const playAll = () => {
    (task.lines ?? []).forEach((l: any, i: number) =>
      speakText(l.target, lang, { rate: 0.85, cancel: i === 0 }));
  };
  const checkSentence = () => {
    const words = normAnswer(sentence).split(" ").filter(Boolean);
    const used = (task.keywords ?? []).filter((k: string) =>
      words.includes(normAnswer(k)));
    setSentenceMsg(words.length < 3
      ? " Write a little more — 3 words or more. Copy the model start, then make it yours!"
      : used.length > 0
        ? ` Good writing! You used “${used[0]}” from this unit. Now say your sentence out loud!`
        : " Good try! Use one word from the model sentence below, then check again.");
  };
  return (
    <section aria-label={task.title} className="mt-5 rounded-2xl bg-bleu/10 p-3 ring-2 ring-bleu/25 sm:mt-7 sm:rounded-3xl sm:p-5">
      <p className="font-display text-xl font-extrabold sm:text-2xl"><Icon name={task.icon} /> {task.title}</p>
      <p className="mt-1 text-sm font-semibold text-ink/65 sm:text-base">{task.instruction}</p>
      {task.orderLabel && <p className="mt-1 text-sm font-bold text-ink/45">{task.orderLabel}</p>}

      {task.lines?.length > 0 && (
        <div className="mt-4 space-y-2.5">
          {task.kind === "listening" && (
            <div className="flex flex-wrap gap-2.5">
              <button className="btn-bleu min-h-[56px] px-6 text-lg" onClick={playAll}>
                <Icon name="play" /> Play the whole talk
              </button>
              <button className="btn-ghost min-h-[56px] px-5 text-base"
                onClick={() => setShowWords((v: boolean) => !v)}>
                {showWords ? " Hide the words" : " Show the words (after listening!)"}
              </button>
            </div>
          )}
          {task.lines.map((l: any, i: number) => (
            <div key={i} className="rounded-2xl bg-white px-4 py-2.5 shadow ring-2 ring-ink/5 sm:rounded-3xl sm:px-5 sm:py-3.5">
              {l.speaker && <p className="text-sm font-extrabold uppercase tracking-wide text-ink/45">{l.speaker}</p>}
              {showWords ? (
                <>
                  <p className="target text-lg leading-snug sm:text-xl">{l.target}<Speak text={l.target} lang={lang} /></p>
                  {l.english && <p className="gloss">“{l.english}”</p>}
                </>
              ) : (
                <p className="text-lg font-bold text-ink/45">
                  <Icon name="headphones" /> Line {i + 1} — listen!
                  <button aria-label={`Listen to line ${i + 1}`} className="ml-2 text-brand"
                    onClick={() => speakText(l.target, lang, { rate: 0.85 })}><Icon name="volume" /> </button>
                  <SlowReplay text={l.target} lang={lang} className="ml-1 !h-9 !w-9 align-middle text-base" />
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {q && (
        <div className="mt-4 rounded-2xl bg-white px-4 py-3 shadow ring-2 ring-ink/5 sm:rounded-3xl sm:px-5 sm:py-4">
          <p className="text-lg font-bold"><Icon name="point" /> {q.prompt}</p>
          {q.options?.length > 0 ? (
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {q.options.map((o: string) => (
                <button key={o} onClick={() => setPicked(o)}
                  className={`min-h-[52px] rounded-2xl px-3.5 py-2.5 text-left text-base sm:min-h-[56px] sm:rounded-3xl sm:px-4 sm:py-3 sm:text-lg font-bold transition ${
                    picked === o ? (o === q.answer ? "bg-green-500 text-white" : "bg-red-500 text-white")
                    : picked && o === q.answer ? "bg-green-200 text-green-900 ring-4 ring-green-400"
                    : "bg-paper ring-2 ring-ink/10 hover:ring-bleu/50"}`}>
                  {o}{picked && o === q.answer ? <Icon name="check" /> : picked === o ? <Icon name="x" /> : ""}
                </button>
              ))}
            </div>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2.5">
              <input className="input min-h-[56px] flex-1 text-lg font-bold" value={typed}
                placeholder="Type your answer here…"
                onChange={(e) => { setTyped(e.target.value); setTypedChecked(null); }} />
              <button className="btn-primary min-h-[56px] px-6 text-lg"
                onClick={() => setTypedChecked(normAnswer(typed) === normAnswer(q.answer))}>
                Check <Icon name="check" /> 
              </button>
            </div>
          )}
          {(picked || typedChecked !== null) && (
            <div role="status" className={`mt-3 rounded-2xl px-4 py-3 ${
              (picked ? picked === q.answer : typedChecked) ? "bg-emerald-100" : "bg-red-100"}`}>
              <p className="font-display text-lg font-extrabold">
                {(picked ? picked === q.answer : typedChecked)
                  ? " Correct! Great job!" : " Not quite. Good try!"}
              </p>
              {!(picked ? picked === q.answer : typedChecked) && (
                <p className="mt-1">Right answer: <span className="target">{q.answer}</span>
                  <Speak text={String(q.answer)} lang={lang} /></p>
              )}
              {q.explanation && <p className="mt-1 font-semibold text-ink/70"><Icon name="bulb" /> {q.explanation}</p>}
            </div>
          )}
        </div>
      )}

      {task.writingPrompt && (
        <div className="mt-4 rounded-2xl bg-white px-4 py-3 shadow ring-2 ring-ink/5 sm:rounded-3xl sm:px-5 sm:py-4">
          <p className="text-lg font-bold"><Icon name="chat" /> First say it out loud. Then write it:</p>
          <p className="mt-1 font-semibold text-ink/65">{task.writingPrompt}</p>
          {task.model && (
            <p className="mt-3 rounded-2xl bg-paper px-4 py-3">
              <span className="text-sm font-extrabold uppercase tracking-wide text-ink/45">Model sentence </span>
              <span className="target text-xl">{task.model}</span>
              <Speak text={task.model} lang={lang} />
              {task.modelEnglish && <span className="gloss block">“{task.modelEnglish}”</span>}
            </p>
          )}
          <textarea className="input mt-3 min-h-[88px] w-full text-lg font-bold" value={sentence}
            placeholder={lang === "de" ? "Schreib hier deinen Satz…" : "Écris ta phrase ici…"}
            onChange={(e) => { setSentence(e.target.value); setSentenceMsg(null); }} />
          <button className="btn-primary mt-3 min-h-[56px] px-6 text-lg" onClick={checkSentence}>
            Check my sentence <Icon name="check" /> 
          </button>
          {sentenceMsg && <p role="status" className="mt-3 rounded-2xl bg-paper px-4 py-3 font-bold">{sentenceMsg}</p>}
        </div>
      )}

      {task.checklist?.length > 0 && (
        <div className="mt-4 space-y-2">
          {task.checklist.map((c: string, i: number) => (
            <label key={i} className="flex cursor-pointer items-center gap-3 rounded-3xl bg-white px-5 py-3.5 font-bold shadow ring-2 ring-ink/5">
              <input type="checkbox" className="h-6 w-6 shrink-0" checked={!!checks[i]}
                onChange={(e) => { const n = [...checks]; n[i] = e.target.checked; setChecks(n); }} />
              <span className={checks[i] ? "text-emerald-700" : ""}>{checks[i] ? <Icon name="check" /> : ""}{c}</span>
            </label>
          ))}
        </div>
      )}
    </section>
  );
}

export default function LessonView({ lesson, lang, activity, cleared, onCleared }: {
  lesson: any; lang: Lang; activity: any; cleared: boolean; onCleared: () => void;
}) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  // Deep practice + boss circles stay SHORT and fun (Dev guardrail:
  // deepening must never feel lengthy/boring) — own task + game only,
  // never the whole unit dialogue/grammar/exercises repeated again.
  const isDeep = lesson.kind === "practice" || lesson.kind === "boss";
  if (isDeep) {
    return (
      <div>
        <p className="rounded-2xl bg-emerald-50 px-4 py-2.5 text-[15px] font-bold leading-snug text-emerald-900 sm:rounded-3xl sm:px-5 sm:py-3.5 sm:text-lg">
          {lesson.kind === "boss"
            ? ` Boss level! Beat 80% first-try to open the next ${lesson.bossScope === "level" ? "level" : "unit"}. Wrong answers teach you, then you move on — no punishment.`
            : ` Short practice game — about 5 minutes. After this, you can: ${lesson.canDo}`}
        </p>
        {lesson.task && <RoleTaskCard task={lesson.task} lang={lang} />}
        <div className="mt-5 rounded-2xl border-[3px] border-dashed border-brand/30 bg-paper p-3 sm:mt-7 sm:rounded-3xl sm:border-4 sm:p-5">
          <p className="font-display text-xl font-extrabold sm:text-2xl">
            {lesson.kind === "boss" ? " The Boss game" : " Now play the game!"}
          </p>
          <p className="mt-1 text-sm font-semibold leading-snug text-ink/60 sm:mt-1.5 sm:text-base">
            {lesson.kind === "boss"
              ? "Mixed questions from everything you learned. First try counts. Fail? Quick repair round, then new questions. Pip cheers for you! "
              : "24 easy questions, one at a time. Right answer? Next question comes by itself. Wrong? Try again, or skip — Pip asks it again in another lesson!"}
          </p>
          <div className="mt-3 sm:mt-4">
            {activity ? (
              <ActivityGame activity={activity} lang={lang} onDone={() => onCleared()} />
            ) : (
              <p className="font-display text-lg font-bold text-ink/50">Loading your game… <Icon name="fox" /> </p>
            )}
          </div>
        </div>
        <div className={`mt-3.5 rounded-2xl px-4 py-3 text-center text-[15px] font-bold leading-snug sm:mt-5 sm:rounded-3xl sm:px-5 sm:py-4 sm:text-base ${cleared || lesson.completed ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900"}`}>
          {cleared || lesson.completed
            ? " Cleared — the next circle is unlocked! "
            : lesson.kind === "boss"
              ? " Beat the Boss (80% first-try) to unlock the next circle."
              : " Finish the game to unlock the next circle. Skipped questions come back in another lesson."}
        </div>
      </div>
    );
  }
  return (
    <div>
  {/* The journey: 4 easy steps, always the same */}
  <div className="grid grid-cols-4 gap-1.5 sm:flex sm:flex-wrap sm:gap-2">
    {JOURNEY.map((j) => (
      <span key={j} className="rounded-full bg-bleu/10 px-1.5 py-1.5 text-center font-display text-[13px] font-extrabold sm:px-4 sm:py-2 sm:text-base">{j}</span>
    ))}
  </div>
  <p className="mt-3 rounded-2xl bg-emerald-50 px-4 py-2.5 text-[15px] font-bold leading-snug text-emerald-900 sm:mt-4 sm:rounded-3xl sm:px-5 sm:py-3.5 sm:text-lg">
    <Icon name="target" /> After this lesson, you can: {lesson.canDo}
  </p>
  {lesson.story && (
    <p className="mt-2.5 rounded-2xl bg-paper px-4 py-2.5 text-[15px] font-semibold leading-snug sm:mt-3 sm:rounded-3xl sm:px-5 sm:py-3.5 sm:text-lg"><Icon name="book" /> {lesson.story}</p>
  )}
  {lesson.task && (
    <p className="mt-2.5 rounded-2xl bg-bleu/10 px-4 py-2.5 text-[15px] font-bold leading-snug ring-2 ring-bleu/25 sm:mt-3 sm:rounded-3xl sm:px-5 sm:py-3.5 sm:text-lg">
      <Icon name={lesson.task.icon} /> Lesson {lesson.roleIndex ?? ""} task: {lesson.task.title}
      <span className="block text-sm font-semibold text-ink/60 sm:text-base">{lesson.task.instruction}</span>
    </p>
  )}

  {/* STEP 1 — Look: new words, one line each */}
  {(lesson.examples?.length > 0 || lesson.body) && <StepHead n={1} icon="eye" title="Look at the new words" />}
  {lesson.body && (
    <div className="space-y-2">
      {String(lesson.body).split(/(?<=[.!?])\s+/).filter(Boolean).map((line: string, i: number) => (
        <p key={i} className="rounded-2xl bg-paper px-4 py-2.5 text-[15px] font-semibold leading-relaxed sm:rounded-3xl sm:px-5 sm:py-3.5 sm:text-lg">{line}</p>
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
      <p className="pt-1 text-center font-bold text-ink/50"> Tap <Icon name="volume" /> to listen, <Icon name="turtle" /> to hear it slowly. Say it out loud too!</p>
    </div>
  )}
  {lesson.vocabThemes?.length > 0 && (
    <p className="mt-3 text-center text-sm font-bold text-ink/45">
      Words about: {lesson.vocabThemes.join(" · ")}
    </p>
  )}

  {/* STEP 2 — Listen: the talk, line by line */}
  {lesson.dialogue?.length > 0 && <StepHead n={2} icon="ear" title="Listen to the talk" />}
  {lesson.dialogue?.length > 0 && (
    <div className="space-y-2.5">
      {lesson.dialogue.map((d: any, i: number) => (
        <div key={i} className={`max-w-[94%] rounded-2xl px-4 py-2.5 shadow sm:max-w-[92%] sm:rounded-3xl sm:px-5 sm:py-3.5 ring-2 ring-ink/5 ${i % 2 ? "ml-auto bg-bleu/10" : "bg-white"}`}>
          <p className="text-sm font-extrabold uppercase tracking-wide text-ink/45">{d.speaker}</p>
          <p className="target mt-0.5 text-xl leading-snug sm:text-2xl">{d.target}
            <Speak text={d.target} lang={lang} /></p>
          <p className="gloss text-[15px] sm:text-lg">“{d.english}”</p>
          {d.spoken && d.spoken !== d.target && (
            <p className="mt-1 text-sm font-semibold leading-snug text-ink/60 sm:mt-1.5 sm:text-base">
              <Icon name="chat" /> Real people say: <span className="target">{d.spoken}</span>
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
      <StepHead n={3} icon="bulb" title="The easy rule" />
      <div className="rounded-2xl bg-amber-50 px-4 py-3 ring-2 ring-amber-200 sm:rounded-3xl sm:px-5 sm:py-4">
        <p className="font-display text-lg font-extrabold sm:text-xl">{lesson.grammar.title}</p>
        <div className="mt-2 space-y-1.5">
          {String(lesson.grammar.plainEnglish).split(/(?<=[.!?])\s+/).filter(Boolean).map((line: string, i: number) => (
            <p key={i} className="text-[15px] font-semibold leading-relaxed sm:text-lg">{line}</p>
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
    <StepHead n={lesson.grammar ? 4 : 3} icon="chat" title="Your turn — try it!" />
  )}
  {lesson.practice?.length > 0 && (
    <div className="space-y-2.5">
      {lesson.practice.map((p: any, i: number) => (
        <details key={i} className="rounded-2xl bg-white px-4 py-3 shadow ring-2 ring-ink/5 sm:rounded-3xl sm:px-5 sm:py-4">
          <summary className="cursor-pointer text-[15px] font-bold sm:text-lg">{p.prompt}
            <span className="block text-sm font-extrabold text-bleu">Say your answer out loud, then tap to see <Icon name="point" /> </span>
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
          <div key={key} className="rounded-2xl bg-paper px-4 py-3 sm:rounded-3xl sm:px-5 sm:py-4">
            <p className="text-[15px] font-bold sm:text-lg"><Icon name="point" /> {e.prompt}</p>
            {e.options ? (
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {e.options.map((o: string) => (
                  <button key={o} onClick={() => setAnswers({ ...answers, [key]: o })}
                    className={`target min-h-[52px] rounded-2xl px-3.5 py-2.5 text-lg sm:min-h-[60px] sm:rounded-3xl sm:px-4 sm:py-3 sm:text-xl font-bold transition ${
                      given === o ? (o === e.answer ? "bg-green-500 text-white" : "bg-red-500 text-white")
                      : given && o === e.answer ? "bg-green-200 text-green-900 ring-4 ring-green-400"
                      : "bg-white shadow ring-2 ring-ink/10 hover:ring-bleu/50"}`}>
                    {o}{given && o === e.answer ? <Icon name="check" /> : given === o ? <Icon name="x" /> : ""}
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
                  {isRight ? " Correct! Great job!" : " Not quite. Good try!"}
                </p>
                {!isRight && (
                  <p className="mt-1 text-lg">Right answer: <span className="target text-xl">{e.answer}</span>
                    <Speak text={String(e.answer)} lang={lang} /></p>
                )}
                {e.explanation && <p className="mt-1 font-semibold text-ink/70"><Icon name="bulb" /> {e.explanation}</p>}
                {!isRight && (
                  <button className="btn-ghost mt-3 min-h-[52px] px-5 text-base"
                    onClick={() => { const n = { ...answers }; delete n[key]; setAnswers(n); }}>
                    ↩ Try again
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
    <p className="mt-4 rounded-2xl bg-bleu/10 px-4 py-3 text-[15px] font-bold sm:mt-5 sm:rounded-3xl sm:px-5 sm:py-4 sm:text-lg">
      <Icon name="target" /> Real-life mission: {lesson.mission}
    </p>
  )}

  {/* Distinct task for this lesson role (L1–L6 all differ) */}
  {lesson.task && <RoleTaskCard task={lesson.task} lang={lang} />}

  {/* Final step — Play the game */}
  <div className="mt-5 rounded-2xl border-[3px] border-dashed border-brand/30 bg-paper p-3 sm:mt-7 sm:rounded-3xl sm:border-4 sm:p-5">
    <p className="font-display text-xl font-extrabold sm:text-2xl"><Icon name="game" /> Now play the game!</p>
    <p className="mt-1 text-sm font-semibold leading-snug text-ink/60 sm:mt-1.5 sm:text-base">
      24 easy questions. Speaking, listening, word games.
      One question at a time. Right answer? The next question comes by
      itself. Wrong? Try again, or skip — Pip asks it again in another
      lesson. Pip helps you! <Icon name="fox" />
    </p>
    <div className="mt-4">
      {activity ? (
        <ActivityGame activity={activity} lang={lang} onDone={() => onCleared()} />
      ) : (
        <p className="font-display text-lg font-bold text-ink/50">Loading your game… <Icon name="fox" /> </p>
      )}
    </div>
  </div>
  <div className={`mt-3.5 rounded-2xl px-4 py-3 text-center text-[15px] font-bold leading-snug sm:mt-5 sm:rounded-3xl sm:px-5 sm:py-4 sm:text-base ${cleared || lesson.completed ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900"}`}>
    {cleared || lesson.completed
      ? " Lesson cleared! The next circle is unlocked! "
      : " Pass rule: finish the game above. Wrong? Try again, or skip — skipped questions are asked again in another lesson. Then this lesson clears and the next circle unlocks."}
  </div>

    </div>
  );
}

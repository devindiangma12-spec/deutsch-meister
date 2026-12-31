"use client";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Skeleton from "@/components/Skeleton";
import Icon from "@/components/Icon";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { MainLanguagePicker, type Lang } from "@/components/LangToggle";
import { useLanguageChoice } from "@/components/useLanguageChoice";
import Mascot, { Confetti } from "@/components/Mascot";
import { speakText } from "@/lib/tts";
import { answersMatch, speechMatch } from "@/lib/answer";

/**
 * Daily 2-minute spaced review (deep course, Dev 2026-12-25): items from
 * cleared lessons + mistakes return after 1/3/7/14/30 days in a varied
 * form. Max 8 items — quick, friendly, never a grind. Mastered only
 * after the 30-day review passes. Offered first on the dashboard.
 */
function ReviewInner() {
  const params = useSearchParams();
  const { lang, ready, needsPick, isGuest, pick } =
    useLanguageChoice(params.get("lang") === "fr" ? "fr" : "de");
  const [rounds, setRounds] = useState<any[] | null>(null);
  const [stats, setStats] = useState<any>(null);
  const [idx, setIdx] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; correct: string; english?: string } | null>(null);
  const [typed, setTyped] = useState("");
  const [heard, setHeard] = useState("");
  const [listening, setListening] = useState(false);
  const [built, setBuilt] = useState<number[]>([]);
  const [right, setRight] = useState(0);
  const attempted = useRef<Set<number>>(new Set());

  const load = useCallback(async () => {
    const d = await (await fetch(`/api/review?lang=${lang}`)).json().catch(() => ({}));
    setRounds(d.rounds ?? []);
    setStats(d);
  }, [lang]);
  useEffect(() => { if (ready && !needsPick) load(); }, [load, ready, needsPick]);

  const round = rounds?.[idx];
  const done = !!rounds && idx >= rounds.length;

  async function answer(ok: boolean, correct: string, english?: string) {
    if (feedback?.ok) return; // wrong: box cleared, retry directly (no Try again button)
    // Scheduling/score use the FIRST try; retries are practice.
    const firstTry = !attempted.current.has(idx);
    attempted.current.add(idx);
    if (ok && firstTry) setRight((v) => v + 1);
    if (!ok) { setTyped(""); setBuilt([]); } // clear the answer box on incorrect (Dev, 2026-12-27)
    setFeedback({ ok, correct, english });
    speakText(correct, lang, { rate: 0.85 });
    if (!firstTry) return;
    fetch("/api/review", {
      method: "POST", headers: { "Content-Type": "application/json" }, keepalive: true,
      body: JSON.stringify({ lang, itemKey: round?.itemKey, ok, form: round?.form }),
    }).catch(() => {});
  }
  function next() {
    setFeedback(null); setTyped(""); setBuilt([]);
    setIdx((v) => v + 1);
  }
  const nextRef = useRef(next);
  nextRef.current = next;
  // Right answer → feedback on top, then auto-advance. No Next
  // button (Dev, 2026-12-27); wrong answer: box clears, retry directly + Skip.
  useEffect(() => {
    if (!feedback?.ok) return;
    const t = setTimeout(() => nextRef.current(), 1600);
    return () => clearTimeout(t);
  }, [feedback]);

  // Early returns AFTER every hook above — returning before useRef/useEffect
  // changed the hook count once rounds loaded and crashed the page.
  if (!ready || !rounds) return <Skeleton variant="review" label="Loading your review" />;
  if (needsPick) return <MainLanguagePicker onPick={pick} current={isGuest ? lang : null} />;

  return (
    <div className="mx-auto max-w-2xl py-10">
      <p className="eyebrow"><Icon name="star" /> Daily review · 2 minutes</p>
      <h1 className="display mt-2 text-[1.65rem] font-extrabold leading-tight sm:text-4xl">You know this!</h1>
      {stats && (
        <p className="mt-2 font-semibold text-ink/60">
          <Icon name="star" /> {stats.mastered ?? 0} mastered · {stats.due ?? 0} due today
        </p>
      )}

      {rounds.length === 0 ? (
        <div className="card mt-6 text-center">
          <div className="flex justify-center">
            <Mascot size={110} lang={lang} mood="celebrate" message="All caught up! " />
          </div>
          <p className="display mt-2 text-2xl font-extrabold">Nothing due today <Icon name="party" /> </p>
          <Link href={`/learn/lessons?lang=${lang}`} className="btn-primary mt-4 inline-block min-h-[56px] px-8 py-3 text-lg">
            <Icon name="play" /> Continue my lessons
          </Link>
        </div>
      ) : done ? (
        <div className="card mt-6 text-center">
          <Confetti />
          <div className="flex justify-center">
            <Mascot size={110} lang={lang} mood="celebrate" message="Memory strong! " />
          </div>
          <p className="display mt-2 text-2xl font-extrabold">
            Review done — {right} of {rounds.length} remembered <Icon name="star" /> 
          </p>
          <Link href={`/learn/lessons?lang=${lang}`} className="btn-primary mt-4 inline-block min-h-[56px] px-8 py-3 text-lg">
            <Icon name="play" /> Now my new lesson
          </Link>
        </div>
      ) : (
        <div className="card mt-6">
          <div className="flex items-center gap-3">
            <Mascot size={64} lang={lang} mood={feedback ? (feedback.ok ? "celebrate" : "sad") : "idle"} />
            <div className="flex-1">
              <p className="font-display text-lg font-extrabold">
                Review {idx + 1} of {rounds.length}
              </p>
              <div className="progress mt-1">
                <div style={{ width: `${Math.round((idx / rounds.length) * 100)}%` }} />
              </div>
            </div>
          </div>
          {feedback && (
            <div role="status" className={`mt-4 rounded-3xl border-2 px-5 py-4 ${feedback.ok ? "border-emerald-300 bg-emerald-50" : "border-red-300 bg-red-50"}`}>
              <p className="font-display text-2xl font-extrabold">
                {feedback.ok ? " Remembered! Great job!" : " Not quite."}
              </p>
              <p className="mt-1 text-xl">
                <span className="target text-2xl">{feedback.correct}</span>
                {feedback.english && <span className="gloss block text-lg">It means: “{feedback.english}”</span>}
              </p>
              {feedback.ok ? (
                <p className="mt-3 text-center font-display text-lg font-extrabold text-emerald-800" aria-live="polite">
                  {idx + 1 >= rounds.length ? "Finishing…" : "Next question coming…"}
                </p>
              ) : (
                <button className="btn-ghost mt-4 min-h-[56px] w-full text-lg" onClick={next}>
                  Skip →
                </button>
              )}
            </div>
          )}
          <p className="mt-4 rounded-2xl bg-bleu/10 px-4 py-3 text-center font-display text-lg font-extrabold">
            <Icon name="point" /> {round.instruction}
          </p>

          {round.kind === "choice" && (
            <div className="mt-4">
              <p className="text-center font-display text-3xl font-extrabold">{round.prompt}</p>
              {round.speak && (
                <p className="mt-3 text-center">
                  <button onClick={() => speakText(round.speak, lang, { rate: 0.85 })}
                    className="btn-ghost min-h-[56px] px-6 text-lg"><Icon name="volume" /> Listen</button>
                </p>
              )}
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {(round.options ?? []).map((o: string) => (
                  <button key={o} disabled={!!feedback?.ok}
                    onClick={() => answer(o === round.answer, round.targetText ?? round.answer, round.english)}
                    className="target min-h-[64px] rounded-3xl bg-white px-5 py-3 text-xl font-bold shadow ring-2 ring-ink/10 hover:ring-bleu/50">
                    {o}
                  </button>
                ))}
              </div>
            </div>
          )}
          {round.kind === "type" && (
            <div className="mt-4">
              <p className="text-center font-display text-3xl font-extrabold">{round.prompt}</p>
              <input className="input mt-4 min-h-[60px] w-full text-xl font-bold" value={typed}
                placeholder="Type here…" disabled={!!feedback?.ok}
                onChange={(e) => setTyped(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && typed.trim() && !feedback?.ok) answer(answersMatch(typed, round.answer), round.answer, round.english); }} />
              <button className="btn-primary mt-3 min-h-[56px] w-full text-lg" disabled={!!feedback?.ok || !typed.trim()}
                onClick={() => answer(answersMatch(typed, round.answer), round.answer, round.english)}>
                Check <Icon name="check" /> 
              </button>
            </div>
          )}
          {round.kind === "order" && (
            <div className="mt-4">
              <p className="text-center font-display text-2xl font-extrabold">“{round.english}”</p>
              <div className="mt-3 flex min-h-[64px] flex-wrap items-center justify-center gap-2 rounded-3xl border-4 border-dashed border-bleu/40 bg-paper px-3 py-3">
                {built.length === 0 && <span className="font-bold text-ink/35">…</span>}
                {built.map((wi, pos) => (
                  <button key={pos} disabled={!!feedback?.ok}
                    onClick={() => setBuilt(built.filter((_, p) => p !== pos))}
                    className="target min-h-[52px] rounded-2xl bg-brand px-4 py-2 text-lg font-bold text-white">
                    {round.words[wi]}
                  </button>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {(round.words ?? []).map((w: string, i: number) => (
                  <button key={i} disabled={built.includes(i) || !!feedback?.ok}
                    onClick={() => setBuilt([...built, i])}
                    className={`target min-h-[52px] rounded-2xl px-4 py-2 text-lg font-bold ${built.includes(i) ? "bg-ink/5 opacity-25" : "bg-white shadow ring-2 ring-ink/10"}`}>
                    {w}
                  </button>
                ))}
              </div>
              <button className="btn-primary mt-4 min-h-[56px] w-full text-lg"
                disabled={!!feedback?.ok || built.length !== (round.words ?? []).length}
                onClick={() => {
                  const joiner = (round.words ?? []).every((w: string) => w.length === 1) ? "" : " ";
                  answer(answersMatch(built.map((i) => round.words[i]).join(joiner), round.answer),
                    round.why ?? round.answer, round.english);
                }}>
                Check <Icon name="check" /> 
              </button>
            </div>
          )}
          {round.kind === "speak" && (
            <div className="mt-4 text-center">
              <p className="target font-display text-3xl font-extrabold">{round.say}</p>
              {round.english && <p className="gloss mt-1 text-lg">“{round.english}”</p>}
              <button onClick={() => speakText(round.say, lang, { rate: 0.85 })}
                className="btn-ghost mt-3 min-h-[56px] px-6 text-lg"><Icon name="volume" /> Hear it</button>
              {listening && <div role="status" className="mt-3 rounded-3xl bg-red-50 px-4 py-3 ring-2 ring-red-200">
                <p className="font-display text-lg font-extrabold text-red-700"><span className="mr-2 inline-block h-3 w-3 animate-ping rounded-full bg-red-500" />Recording… speak now</p>
                <p className="mt-1 min-h-[28px] text-lg font-bold text-ink/70">{heard ? `“${heard}”` : "Listening…"}</p></div>}
              {!listening && heard && <p role="status" className="mt-3 text-base font-bold text-ink/60">Pip heard: “{heard}”</p>}
              <button className="btn-primary mt-3 block min-h-[60px] w-full text-xl" disabled={!!feedback?.ok || listening}
                onClick={() => {
                  const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
                  if (!SR) { answer(true, round.say, round.english); return; }
                  const rec = new SR(); rec.lang = lang === "de" ? "de-DE" : "fr-FR"; rec.interimResults = true;
                  setHeard(""); setListening(true);
                  rec.onresult = (e: any) => { const text = Array.from(e.results).map((r: any) => r[0].transcript).join(" ");
                    setHeard(text);
                    if (e.results[e.results.length - 1].isFinal) { setListening(false);
                      answer(speechMatch(text, round.say).ok, round.say, round.english); } };
                  rec.onerror = () => setListening(false); rec.onend = () => setListening(false); rec.start();
                }}>
                <Icon name="mic" /> {listening ? "Listening…" : "Tap and speak"}
              </button>
              <button className="btn-ghost mt-2 block min-h-[52px] w-full text-lg" disabled={!!feedback?.ok || listening}
                onClick={() => answer(true, round.say, round.english)}>I said it out loud!</button>
            </div>
          )}

        </div>
      )}
    </div>
  );
}
export default function Page() { return <Suspense fallback={<Skeleton variant="review" />}><ReviewInner /></Suspense>; }

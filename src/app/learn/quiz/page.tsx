"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import Skeleton from "@/components/Skeleton";
import Icon from "@/components/Icon";
import { useRouter, useSearchParams } from "next/navigation";
import { MainLanguagePicker, GuestLanguageChip } from "@/components/LangToggle";
import Link from "next/link";
import { useLanguageChoice } from "@/components/useLanguageChoice";
import Mascot, { Confetti } from "@/components/Mascot";
import { speakText } from "@/lib/tts";
import { SlowReplay } from "@/components/TtsSpeedToggle";

/**
 * Child-simple quiz (Dev, 2026-12-25): ONE question at a time, simple
 * English instruction, instant feedback at the TOP with the right
 * answer shown and spoken. Right answer auto-advances (no Next
 * button, Dev 2026-12-27); wrong answer: Try again or Skip, scored
 * on the first try. Same API/XP/mistake-repair as before.
 */
function instructionFor(q: any): string {
  const p = String(q.prompt ?? "");
  if (q.type === "order" || p.startsWith("Put in order"))
    return "Put the words in the right order. Type the full sentence.";
  if (p.includes("native") || p.includes("actually say"))
    return "How does a real person say this? Tap the right answer.";
  if (p.startsWith("What does")) return "What does this word mean? Tap the meaning.";
  if (p.startsWith("How do you say")) return "How do you say this? Tap the right word.";
  return "Read. Then tap the right answer.";
}

function QuizInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { lang, ready, needsPick, isGuest, pick, reopenPicker } = useLanguageChoice(params.get("lang") === "fr" ? "fr" : "de");
  const [questions, setQuestions] = useState<any[]>([]);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [typed, setTyped] = useState("");
  const [feedback, setFeedback] = useState<{ ok: boolean; your: string } | null>(null);
  const [result, setResult] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [lockedMsg, setLockedMsg] = useState<string | null>(null);
  const q = questions[idx];
  const scoreSoFar = questions.slice(0, idx).filter(
    (x) => String(answers[x.id] ?? "").trim().toLowerCase() === String(x.answer).trim().toLowerCase()).length;

  function speak(text: string) {
    speakText(text, lang, { rate: 0.85 });
  }

  async function start() {
    setBusy(true); setResult(null); setAnswers({}); setIdx(0); setFeedback(null); setTyped("");
    const r = await fetch(`/api/quiz?lang=${lang}&count=10`);
    if (r.status === 401) { router.push("/login"); return; }
    const d = await r.json();
    setLockedMsg(d.locked ? d.message : null);
    setQuestions(d.questions ?? []);
    setBusy(false);
  }

  function answer(choice: string) {
    if (feedback || !q) return;
    // Score/mistake-repair use the FIRST try; retries are practice.
    if (answers[q.id] === undefined) setAnswers({ ...answers, [q.id]: choice });
    const ok = choice.trim().toLowerCase() === String(q.answer).trim().toLowerCase();
    setFeedback({ ok, your: choice });
    speak(String(q.answer));
  }

  async function next() {
    setFeedback(null); setTyped("");
    if (idx + 1 < questions.length) { setIdx(idx + 1); return; }
    setBusy(true);
    const r = await fetch("/api/quiz", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        language: lang,
        answers: questions.map((x) => ({ id: x.id, prompt: x.prompt, expected: x.answer, choice: answers[x.id] ?? "" })),
      }),
    });
    setResult(await r.json());
    setQuestions([]);
    setBusy(false);
  }

  const nextRef = useRef(next);
  nextRef.current = next;
  useEffect(() => {
    if (!feedback?.ok) return;
    const t = setTimeout(() => nextRef.current(), 1600);
    return () => clearTimeout(t);
  }, [feedback]);

  if (!ready) return <Skeleton variant="game" label="Loading quiz" />;
  if (needsPick) return <MainLanguagePicker onPick={pick} current={isGuest ? lang : null} />;
  return (
    <div className="mx-auto max-w-2xl py-12">
      <p className="eyebrow"><Icon name="trophy" /> Easy quiz · <Icon name="star" /> +5 XP for every right answer</p>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="display text-[1.65rem] font-extrabold leading-tight sm:text-4xl">Quiz</h1>
        {isGuest && <GuestLanguageChip lang={lang} onChange={reopenPicker} />}
      </div>

      {lockedMsg && questions.length === 0 && !result && (
        <div className="card text-center">
          <div className="mb-3 flex justify-center">
            <Mascot size={100} lang={lang} mood="encourage" message="First lesson first! " />
          </div>
          <p className="display mb-2 text-2xl font-bold"><Icon name="lock" /> Finish your first lesson first</p>
          <p className="mb-5 text-lg font-semibold text-ink/60">{lockedMsg}</p>
          <Link href={`/learn/lessons?lang=${lang}`} className="btn-primary inline-block min-h-[60px] px-8 py-3 text-xl">
            <Icon name="play" /> Go to my first lesson
          </Link>
        </div>
      )}

      {questions.length === 0 && !result && !lockedMsg && (
        <div className="card text-center">
          <div className="mb-3 flex justify-center">
            <Mascot size={100} lang={lang} mood="happy" message="10 easy questions! " />
          </div>
          <p className="mb-5 text-lg font-semibold text-ink/60">
            One question at a time. Pip shows you the right answer every time.
          </p>
          <button className="btn-primary min-h-[60px] px-8 text-xl" onClick={start} disabled={busy}>
            <Icon name="play" /> Start quiz
          </button>
        </div>
      )}

      {q && (
        <div className="card">
          <div className="mb-3 flex items-center gap-3">
            <Mascot size={64} lang={lang} mood={feedback ? (feedback.ok ? "happy" : "encourage") : "idle"} />
            <div className="min-w-0 flex-1">
              <p className="font-display text-lg font-extrabold">
                Question {idx + 1} of {questions.length}
                <span className="ml-2 inline-flex gap-0.5">{Array.from({length: scoreSoFar}).map((_,i)=><Icon key={i} name="star" className="h-4 w-4" />)}</span>
              </p>
              <div className="progress mt-1">
                <div style={{ width: `${Math.round((idx / questions.length) * 100)}%` }} />
              </div>
            </div>
          </div>
          {feedback && (
            <div role="status" className={`mb-4 rounded-3xl border-2 px-5 py-4 ${
              feedback.ok ? "border-emerald-300 bg-emerald-50" : "border-red-300 bg-red-50"}`}>
              <p className="font-display text-2xl font-extrabold">
                {feedback.ok ? " Correct! Great job!" : " Not quite. Good try!"}
              </p>
              {!feedback.ok && (
                <p className="mt-1.5 font-semibold text-ink/60">
                  You said: <span className="line-through decoration-red-400 decoration-2">{feedback.your || "—"}</span>
                </p>
              )}
              <p className="mt-1.5 text-lg">
                <span className="font-bold text-ink/60">Right answer: </span>
                <span className="target text-2xl">{q.answer}</span>
                <button aria-label="Listen to the right answer" onClick={() => speak(String(q.answer))}
                  className="ml-2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white text-xl shadow"><Icon name="volume" /> </button>
                <SlowReplay text={String(q.answer)} lang={lang} className="ml-1.5 align-middle" />
              </p>
              {q.explanation && <p className="mt-1.5 font-semibold text-ink/70"><Icon name="bulb" /> {q.explanation}</p>}
              {feedback.ok ? (
                <p className="mt-3 text-center font-display text-lg font-extrabold text-emerald-800" aria-live="polite">
                  {idx + 1 >= questions.length ? "Finishing…" : "Next question coming…"}
                </p>
              ) : (
                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  <button className="btn-primary min-h-[56px] text-lg"
                    onClick={() => { setFeedback(null); setTyped(""); }}>
                    ↩ Try again
                  </button>
                  <button className="btn-ghost min-h-[56px] text-lg" onClick={next} disabled={busy}>
                    Skip →
                  </button>
                </div>
              )}
            </div>
          )}
          <p className="mb-3 rounded-2xl bg-bleu/10 px-4 py-3 text-center font-display text-lg font-extrabold">
            <Icon name="point" /> {instructionFor(q)}
          </p>
          <p className="target mb-4 text-center text-2xl font-extrabold leading-snug">{q.prompt}</p>
          {q.example && <p className="target mb-4 text-center text-base text-ink/50">{q.example}</p>}
          {q.options ? (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {q.options.map((opt: string) => {
                const picked = feedback && feedback.your === opt;
                const isAnswer = opt === q.answer;
                return (
                  <button key={opt} disabled={!!feedback} onClick={() => answer(opt)}
                    className={`target min-h-[64px] rounded-3xl px-5 py-3 text-xl font-bold transition ${
                      picked ? (isAnswer ? "bg-green-500 text-white" : "bg-red-500 text-white")
                      : feedback && isAnswer ? "bg-green-200 text-green-900 ring-4 ring-green-400"
                      : "bg-white shadow ring-2 ring-ink/10 hover:ring-bleu/50"}`}>
                    {opt}{feedback && isAnswer ? <Icon name="check" /> : picked ? <Icon name="x" /> : ""}
                  </button>
                );
              })}
            </div>
          ) : (
            <div>
              <input className="input min-h-[64px] text-center text-xl font-bold" placeholder="Type here…"
                value={typed} disabled={!!feedback} autoCapitalize="off" autoCorrect="off"
                onChange={(e) => setTyped(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && typed.trim()) answer(typed.trim()); }} />
              {!feedback && (
                <button className="btn-primary mt-4 min-h-[60px] w-full text-xl"
                  disabled={!typed.trim()} onClick={() => answer(typed.trim())}>
                  Check <Icon name="check" /> 
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {result && (
        <div className="card">
          {result.score === result.total && <Confetti />}
          <div className="mb-2 flex justify-center">
            <Mascot size={110} lang={lang}
              mood={result.score === result.total ? "celebrate" : result.score >= result.total / 2 ? "happy" : "encourage"}
              message={result.score === result.total ? "Perfect! " : "Good try! "} />
          </div>
          <p className="display mb-1 text-center text-5xl font-extrabold">{result.score} / {result.total}</p>
          <p className="mb-6 text-center text-lg font-semibold text-ink/60">
            {result.score === result.total
              ? "Perfect score! "
              : "The ones you missed will come back in your practice. That is how we learn!"}
          </p>
          <button className="btn-primary min-h-[60px] w-full text-xl" onClick={start}><Icon name="play" /> Play again</button>
        </div>
      )}
    </div>
  );
}

export default function Quiz() { return <Suspense fallback={<Skeleton variant="game" />}><QuizInner /></Suspense>; }

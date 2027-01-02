"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Icon from "@/components/Icon";
import Mascot, { Confetti, type MascotMood } from "@/components/Mascot";
import type { Activity, Round } from "@/lib/activities";
import {
  dueGuestItems, injectReviews, itemKeyFor, recordGuestAttempt,
  type Attempt, type ReviewForm,
} from "@/lib/mistake-review";
import { speakText } from "@/lib/tts";
import { answersMatch, speechMatch, type SpeechResult } from "@/lib/answer";
import { SlowReplay } from "@/components/TtsSpeedToggle";

/**
 * Child-simple activity player (Dev, 2026-12-25): ONE clear job per
 * screen, in simple English. Every question says what to do, shows the
 * target meaning, and after answering always shows /, the correct
 * sentence (spoken + written), its meaning, what was wrong in simple
 * words. Wrong answer clears the box for a direct retry. Big tap targets, "Help me" hints,
 * stars, no punishment — made to teach children the easiest way.
 * PASS GATE (Dev, 2026-12-25; updated 2026-12-27): a RIGHT answer
 * auto-advances to the next question after brief feedback. A WRONG
 * answer clears the box, retries directly, and shows "Skip" (no Try again button, Dev 2026-12-27 night). Skip removes that
 * question for this lesson and queues the item to be asked again in
 * a later lesson (mistake-review). The lesson clears when every
 * non-skipped question ends correct; at most half may be skipped.
 * MISTAKE REVIEW (Dev, 2026-12-25): every round's first wrong/right is
 * recorded per item (POST /api/mistakes; guests: localStorage, same
 * logic). A mistaked item returns 1–2 times in a later, different
 * lesson in a varied form ( Review rounds replace some of the 24 —
 * server injects for logged-in learners, guests inject here on mount).
 */
type AnswerDetail = {
  correctText?: string; // target-language correct sentence/word
  english?: string;     // its meaning
  why?: string;         // simple-English explanation
  yourText?: string;    // what the learner made/said (when different)
};

export default function ActivityGame({
  activity, lang, onDone,
}: {
  activity: Activity & { completed?: boolean };
  lang: "de" | "fr";
  onDone: (id: string) => void;
}) {
  const [roundIdx, setRoundIdx] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [score, setScore] = useState(0);
  const scoredRounds = useRef<Set<number>>(new Set());
  const [feedback, setFeedback] = useState<({ ok: boolean } & AnswerDetail) | null>(null);
  const [finished, setFinished] = useState(false);
  const [combo, setCombo] = useState(0);
  const [showTrick, setShowTrick] = useState(false);
  const [rounds, setRounds] = useState<Round[]>(activity.rounds);
  // Boss mode (deep course): first-try scoring, wrong = learn + move on,
  // pass at 80%, fail = repair round + retry with NEW questions.
  const isBoss = !!(activity as any).boss;
  const [bossAttempt, setBossAttempt] = useState(0);
  const [bossFailed, setBossFailed] = useState(false);
  const firstTry = useRef<Map<number, boolean>>(new Map());
  const [firstScore, setFirstScore] = useState(0);
  const round: Round | undefined = rounds[roundIdx];
  const total = rounds.length;
  const recorded = useRef<Set<string>>(new Set());
  // Skip rule (Dev, 2026-12-27): skipped questions leave this lesson,
  // return in a later one; cap at half so a lesson can't be skipped whole.
  const [skipped, setSkipped] = useState(0);
  const skippedRef = useRef(0);
  const scoreRef = useRef(0);
  const maxSkip = Math.floor(total / 2);

  // Guest mistake-review: no server injection happened (no  rounds and
  // this is a lesson game), so inject due localStorage items the same
  // way — up to 3 rounds replaced, total stays 24.
  useEffect(() => {
    if (activity.type !== "lesson-activity" || activity.lessonOrder === undefined) return;
    if (activity.rounds.some((r) => r.review)) return;
    const due = dueGuestItems(lang, activity.lessonOrder);
    if (due.length) setRounds(injectReviews(activity.rounds, due, lang, activity.lessonOrder * 97 + 13));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activity.id]);

  // Resume where left off (Dev, 2026-12-28): closing app/site mid-lesson
  // resumes at the exact question. Server session for logged-in users
  // (same place on website + app), localStorage for guests. A completed
  // activity never resumes/repeats — the page sends the learner forward.
  const restored = useRef(false);
  useEffect(() => {
    if (activity.completed || restored.current) return;
    restored.current = true;
    const apply = (sess: any) => {
      if (!sess || typeof sess.roundIdx !== "number") return;
      const idx = Math.max(0, Math.min(sess.roundIdx, total - 1));
      if (idx <= 0 && !sess.score && !sess.skipped) return;
      scoredRounds.current = new Set(Array.isArray(sess.scoredRounds) ? sess.scoredRounds : []);
      scoreRef.current = sess.score ?? scoredRounds.current.size;
      skippedRef.current = sess.skipped ?? 0;
      if (Array.isArray(sess.firstTry)) {
        firstTry.current = new Map(sess.firstTry);
        setFirstScore([...firstTry.current.values()].filter(Boolean).length);
      }
      setScore(scoreRef.current); setSkipped(skippedRef.current); setRoundIdx(idx);
    };
    fetch(`/api/lessons?view=session&slug=${encodeURIComponent(activity.id)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.session) apply(d.session);
        else { try { apply(JSON.parse(localStorage.getItem(`deufra-session-${activity.id}`) ?? "null")); } catch {} }
      })
      .catch(() => { try { apply(JSON.parse(localStorage.getItem(`deufra-session-${activity.id}`) ?? "null")); } catch {} });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activity.id]);

  function saveSession(nextIdx: number) {
    if (activity.completed) return;
    const sess = {
      roundIdx: nextIdx, score: scoreRef.current, skipped: skippedRef.current,
      scoredRounds: [...scoredRounds.current], firstTry: [...firstTry.current.entries()],
    };
    try { localStorage.setItem(`deufra-session-${activity.id}`, JSON.stringify(sess)); } catch {}
    fetch("/api/lessons", {
      method: "POST", headers: { "Content-Type": "application/json" }, keepalive: true,
      body: JSON.stringify({ action: "save-session", slug: activity.id, ...sess }),
    }).catch(() => {});
  }
  function clearSession() {
    try { localStorage.removeItem(`deufra-session-${activity.id}`); } catch {}
    fetch("/api/lessons", {
      method: "POST", headers: { "Content-Type": "application/json" }, keepalive: true,
      body: JSON.stringify({ action: "clear-session", slug: activity.id }),
    }).catch(() => {});
  }

  /** Record one item attempt once per round (first wrong, first right). */
  function recordItem(targetText: string, english: string | undefined, form: ReviewForm, ok: boolean, isReview = false, skippedItem = false) {
    if (activity.lessonOrder === undefined || !targetText) return;
    const dedupe = `${roundIdx}:${itemKeyFor(targetText)}:${ok}:${skippedItem}`;
    if (recorded.current.has(dedupe)) return;
    recorded.current.add(dedupe);
    const attempt: Attempt = { targetText, english, form, ok, lessonOrder: activity.lessonOrder, isReview, skipped: skippedItem };
    fetch("/api/mistakes", {
      method: "POST", headers: { "Content-Type": "application/json" }, keepalive: true,
      body: JSON.stringify({ lang, lessonSlug: activity.lessonSlug, ...attempt }),
    }).then((r) => { if (!r.ok) recordGuestAttempt(lang, attempt); })
      .catch(() => recordGuestAttempt(lang, attempt));
  }

  function speak(text?: string, slow = false) {
    if (!text) return;
    // slow=true is the extra-slow "listen again" help; the app-wide
    // Slow/Normal toggle applies on top of the normal rate.
    speakText(text, lang, { rate: 0.85, extraSlow: slow });
  }

  function answer(ok: boolean, detail: AnswerDetail = {}) {
    if (isBoss && !firstTry.current.has(roundIdx)) {
      firstTry.current.set(roundIdx, ok);
      if (ok) setFirstScore((v) => v + 1);
    }
    // Match/flip record per pair instead (round has no single item).
    if (round?.targetText && round.form) {
      recordItem(round.targetText, round.english, round.form, ok, !!round.review);
    }
    if (ok && !scoredRounds.current.has(roundIdx)) {
      scoredRounds.current.add(roundIdx);
      scoreRef.current += 1;
      setScore(scoreRef.current);
    }
    setCombo((c) => (ok ? c + 1 : 0));
    setFeedback({ ok, ...detail });
    if (detail.correctText) speak(detail.correctText);
  }

  async function next() {
    setFeedback(null);
    setAttempt(0);
    if (roundIdx + 1 >= total) {
      if (isBoss && !activity.completed) {
        const finalScore = [...firstTry.current.values()].filter(Boolean).length;
        const r = await fetch("/api/lessons", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slug: activity.id, score: finalScore, total }),
        }).catch(() => null);
        setFinished(true);
        if (!r || !r.ok) { setBossFailed(true); return; } // repair + retry
        clearSession();
        onDone(activity.id);
        return;
      }
      setFinished(true);
      clearSession();
      if (!activity.completed) {
        await fetch("/api/lessons", {
          method: "POST", headers: { "Content-Type": "application/json" },
          // Pass gate: every non-skipped question correct. Skipped
          // questions are removed from this lesson (server validates
          // score + skipped against the real round count, cap half).
          body: JSON.stringify({ slug: activity.id, score: scoreRef.current,
            total: total - skippedRef.current, skipped: skippedRef.current }),
        }).catch(() => {});
      }
      onDone(activity.id);
    } else { saveSession(roundIdx + 1); setRoundIdx(roundIdx + 1); }
  }
  const nextRef = useRef(next);
  nextRef.current = next;

  // Right answer → brief feedback, then AUTOMATICALLY next question
  // (Dev, 2026-12-27). No Next tap needed.
  useEffect(() => {
    if (!feedback || finished) return;
    if (!feedback.ok && !isBoss) return; // direct retry / Skip, no Try again button
    const t = setTimeout(() => nextRef.current(), feedback.ok ? 1600 : 2800);
    return () => clearTimeout(t);
  }, [feedback, finished, isBoss]);

  /** Skip (Dev, 2026-12-27): remove this question for this lesson;
   *  the item is queued to be asked again in a later lesson. */
  function skip(pairItems?: { targetText: string; english: string }[]) {
    if (isBoss || skippedRef.current >= maxSkip) return;
    if (pairItems?.length) {
      pairItems.forEach((it) => recordItem(it.targetText, it.english, "choice", false, !!round?.review, true));
    } else if (round?.targetText && round.form) {
      recordItem(round.targetText, round.english, round.form, false, !!round.review, true);
    }
    skippedRef.current += 1;
    setSkipped(skippedRef.current);
    nextRef.current();
  }

  async function retryBoss() {
    const n = bossAttempt + 1;
    setBossAttempt(n);
    const d = await (await fetch(
      `/api/activities?lang=${lang}&lesson=${encodeURIComponent(activity.lessonSlug ?? "")}&attempt=${n}`,
    )).json().catch(() => ({}));
    if (d.activity?.rounds?.length) setRounds(d.activity.rounds);
    firstTry.current = new Map();
    recorded.current = new Set();
    scoredRounds.current = new Set();
    skippedRef.current = 0; scoreRef.current = 0;
    setSkipped(0);
    setFirstScore(0); setScore(0); setRoundIdx(0);
    setFinished(false); setBossFailed(false); setFeedback(null);
    clearSession();
  }

  const mood: MascotMood = finished ? "celebrate" : feedback ? (feedback.ok ? "celebrate" : "sad") : "idle";
  const starCount = Math.min(3, Math.round((score / Math.max(total, 1)) * 3));

  return (
    <div className="exercise-shell relative">
      {finished && <Confetti />}
      {/* Top bar (Dev design, 2027-01-02): thick progress + combo + XP */}
      <div className="mb-4 flex items-center gap-3">
        <div className="progress exercise-progress flex-1" role="progressbar"
          aria-valuenow={finished ? total : roundIdx} aria-valuemax={total}>
          <div style={{ width: `${Math.round(((finished ? total : roundIdx) / total) * 100)}%` }} />
        </div>
        {combo >= 2 && !finished && (
          <span className="combo-pill">COMBO x{combo}</span>
        )}
        <span className="xp-pill"><Icon name="bolt" className="h-4 w-4" /> {score * 2}</span>
      </div>
      {/* Pip + speech bubble: one clear job, big and clean */}
      <div className="mb-4 flex items-end gap-3">
        <Mascot size={88} lang={lang} mood={mood} />
        <div className="speech-bubble min-w-0 flex-1">
          <p className="font-display text-lg font-extrabold leading-snug sm:text-xl">
            {finished ? (bossFailed ? "Boss not beaten — yet!" : "Finished!")
              : round?.instruction}
          </p>
          <p className="mt-1 text-sm font-bold text-ink/45">
            {finished ? "" : `${isBoss ? "Boss · " : ""}Question ${roundIdx + 1} of ${total}${isBoss ? ` · ${firstScore} first-try` : ""}`}
          </p>
        </div>
      </div>

      {!finished && (
        <button onClick={() => setShowTrick((v) => !v)}
          className="mb-2.5 min-h-[44px] rounded-full bg-amber-100 px-3.5 py-2 text-sm font-extrabold text-amber-900 sm:mb-3 sm:px-4">
          <Icon name="bulb" /> Pip&apos;s trick {showTrick ? "▲" : "▼"}
        </button>
      )}
      {showTrick && !finished && (
        <p className="mb-3 rounded-2xl bg-amber-50 px-4 py-3 text-base font-semibold text-amber-900">{activity.trick}</p>
      )}

      {finished ? (
        bossFailed ? (
          <div className="rounded-3xl bg-amber-50 px-5 py-6 text-center ring-2 ring-amber-200">
            <p className="text-4xl" aria-hidden="true"><Icon name="crown" /> <Icon name="muscle" /> </p>
            <p className="font-display mt-2 text-2xl font-extrabold text-amber-900">
              So close! {firstScore} of {total} first-try — you need {Math.ceil(total * 0.8)}.
            </p>
            <div className="mt-4 grid gap-2.5">
              {(activity as any).repairHref && (
                <a href={(activity as any).repairHref} className="btn-bleu min-h-[56px] px-6 py-3 text-lg">
                  <Icon name="medical" /> {(activity as any).repairLabel ?? "Quick repair round"}
                </a>
              )}
              <button onClick={retryBoss} className="btn-primary min-h-[60px] px-6 text-xl">
                <Icon name="crown" /> Try the Boss again
              </button>
            </div>
          </div>
        ) : (
        <div className="rounded-3xl bg-emerald-50 px-5 py-6 text-center">
          <p className="flex justify-center gap-1" aria-label={`${starCount} of 3 stars`}>{Array.from({length: 3}).map((_,i)=><span key={i} className={i < starCount ? "text-amber-400" : "text-ink/20"}><Icon name="star" className="h-10 w-10" /></span>)}</p>
          <p className="font-display mt-2 text-2xl font-extrabold text-emerald-900">
            {isBoss ? ` Boss beaten! ${firstScore} of ${total} first-try `
              : `All ${total - skipped} right — cleared! `}
          </p>
          <p className="mt-1 font-bold text-emerald-800">
            {activity.completed ? "Great practice again!" : "+10 XP"}
          </p>
        </div>
        )
      ) : round ? (
        <>
      {/* Feedback: always shows right/wrong + correct sentence + meaning */}
      {feedback && !finished && (
        <div role="status"
          className={`mb-3.5 rounded-2xl border-2 px-4 py-3 sm:mt-4 sm:rounded-3xl sm:px-5 sm:py-4 ${feedback.ok
            ? "border-emerald-300 bg-emerald-50" : "border-red-300 bg-red-50"}`}>
          <p className="font-display text-xl font-extrabold sm:text-2xl">
            {feedback.ok ? " Correct! Great job!" : " Not quite. Good try!"}
          </p>
          {feedback.yourText && (
            <p className="mt-2 text-base font-semibold text-ink/60">
              Pip heard: <span className={feedback.ok ? "" : "line-through decoration-red-400 decoration-2"}>{feedback.yourText}</span>
            </p>
          )}
          {feedback.correctText && (
            <p className="mt-2 text-xl">
              <span className="font-bold text-ink/60">{feedback.ok ? "You made: " : "Right answer: "}</span>
              <span className="target text-2xl">{feedback.correctText}</span>
              <button aria-label="Listen to the right answer" onClick={() => speak(feedback.correctText)}
                className="ml-2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white text-xl shadow"><Icon name="volume" /> </button>
              <SlowReplay text={feedback.correctText} lang={lang} className="ml-1.5 align-middle" />
            </p>
          )}
          {feedback.english && (
            <p className="gloss mt-1 text-lg">It means: “{feedback.english}”</p>
          )}
          {feedback.why && <p className="mt-2 text-base font-semibold text-ink/70"><Icon name="bulb" /> {feedback.why}</p>}
          <div className="mt-4">
            {!feedback.ok && !isBoss ? (
              <>
                {/* No Try again button (Dev, 2026-12-27): the answer box
                    clears and the user retries directly; Skip stays. */}
                <button className="btn-ghost min-h-[52px] w-full text-lg disabled:opacity-40 sm:min-h-[60px] sm:text-xl"
                  disabled={skipped >= maxSkip} onClick={() => skip()}>
                  Skip →
                </button>
                {skipped >= maxSkip && (
                  <p className="mt-2 text-center text-sm font-bold text-red-800">
                    No more skips
                  </p>
                )}
              </>
            ) : feedback.ok ? (
              <p className="text-center font-display text-lg font-extrabold text-emerald-800" aria-live="polite">
                {roundIdx + 1 >= total ? "Finishing…" : "Next question coming…"}
              </p>
            ) : (
              <p className="text-center font-display text-lg font-extrabold text-red-800" aria-live="polite">
                {roundIdx + 1 >= total ? "Seeing your Boss result…" : "Next question coming…"}
              </p>
            )}
          </div>
        </div>
      )}
          {/* The ONE job, in simple English */}
          {round.review && (
            <p className="mb-2 text-center">
              <span className="rounded-full bg-amber-100 px-4 py-1.5 font-display text-base font-extrabold text-amber-900">
                <Icon name="star" /> Review — you know this!
              </span>
            </p>
          )}
          <RoundPlayer key={`${roundIdx}-${attempt}`} round={round} lang={lang}
            speak={speak} answer={answer} locked={!!feedback && (feedback.ok || isBoss)} recordItem={recordItem}
            onSkip={isBoss ? undefined : skip} canSkip={skipped < maxSkip} />
        </>
      ) : null}

    </div>
  );
}

/** "Help me" — step-by-step hint, never a punishment. */
function HelpButton({ hint, onHelp }: { hint: string; onHelp?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-3 text-center sm:mt-4">
      {!open ? (
        <button className="min-h-[44px] rounded-full bg-white px-4 py-2 text-sm font-extrabold text-bleu shadow ring-2 ring-bleu/30 sm:px-5 sm:py-2.5 sm:text-base"
          onClick={() => { setOpen(true); onHelp?.(); }}>
          <Icon name="sos" /> Help me
        </button>
      ) : (
        <p className="inline-block rounded-2xl bg-bleu/10 px-3.5 py-2.5 text-sm font-bold sm:px-4 sm:py-3 sm:text-base"><Icon name="bulb" /> {hint}</p>
      )}
    </div>
  );
}

function RoundPlayer({ round, lang, speak, answer, locked, recordItem, onSkip, canSkip }: {
  round: Round; lang: "de" | "fr";
  speak: (t?: string, slow?: boolean) => void;
  answer: (ok: boolean, d?: AnswerDetail) => void; locked: boolean;
  recordItem: (targetText: string, english: string | undefined, form: ReviewForm, ok: boolean) => void;
  onSkip?: (pairItems?: { targetText: string; english: string }[]) => void;
  canSkip?: boolean;
}) {
  if (round.kind === "choice") return <ChoiceRound round={round} speak={speak} answer={answer} locked={locked} />;
  if (round.kind === "match") return <MatchRound round={round} speak={speak} answer={answer} recordItem={recordItem} onSkip={onSkip} canSkip={canSkip} />;
  if (round.kind === "fill") return <FillRound round={round} speak={speak} answer={answer} locked={locked} />;
  if (round.kind === "hear") return <HearRound round={round} speak={speak} answer={answer} locked={locked} />;
  if (round.kind === "flip") return <FlipRound round={round} answer={answer} recordItem={recordItem} onSkip={onSkip} canSkip={canSkip} />;
  if (round.kind === "speak") return <SpeakRound round={round} lang={lang} speak={speak} answer={answer} locked={locked} />;
  if (round.kind === "type") return <TypeRound round={round} answer={answer} locked={locked} />;
  return <OrderRound round={round} speak={speak} answer={answer} locked={locked} />;
}

function ChoiceRound({ round, speak, answer, locked }: any) {
  const [picked, setPicked] = useState<string | null>(null);
  const isListen = !!round.speak && round.instruction.startsWith("Listen");
  useEffect(() => { if (isListen) speak(round.speak); /* eslint-disable-next-line */ }, []);
  return (
    <div>
      <div className="mb-3 text-center sm:mb-4">
        <p className="font-display text-2xl font-extrabold leading-snug sm:text-3xl">{round.prompt}</p>
        {round.speak && (
          <span className="mt-2.5 inline-flex items-center gap-2 sm:mt-3">
            <button onClick={() => speak(round.speak)}
              className="btn-ghost min-h-[48px] px-5 text-base sm:min-h-[56px] sm:px-6 sm:text-lg">
              <Icon name="volume" /> {isListen ? "Listen again" : "Hear it"}
            </button>
            <button onClick={() => speak(round.speak, true)}
              aria-label="Listen slowly"
              className="btn-ghost min-h-[48px] px-4 text-base sm:min-h-[56px] sm:px-5 sm:text-lg">
              <Icon name="turtle" /> Slow
            </button>
          </span>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
        {round.options.map((o: string) => (
          <button key={o} disabled={locked || !!picked}
            onClick={() => {
              setPicked(o === round.answer ? o : null); // clear on incorrect, retry directly
              answer(o === round.answer, {
                correctText: round.targetText ?? round.answer,
                english: round.english, why: round.why,
                yourText: o === round.answer ? undefined : o,
              });
            }}
            className={`target pair-card min-h-[72px] px-4 py-3 text-lg sm:min-h-[80px] sm:px-5 sm:text-xl font-bold transition ${
              picked === o ? (o === round.answer ? "bg-green-500 text-white" : "bg-red-500 text-white")
              : picked && o === round.answer ? "bg-green-200 text-green-900 ring-4 ring-green-400"
              : "bg-white shadow ring-2 ring-ink/10 hover:ring-bleu/50"}`}>
            {o}{picked && o === round.answer ? <Icon name="check" /> : picked === o ? <Icon name="x" /> : ""}
          </button>
        ))}
      </div>
      {!picked && (
        <HelpButton
          hint={round.english
            ? `It means “${round.english}”.`
            : `The right answer starts with “${String(round.answer).charAt(0)}”.`}
          onHelp={() => round.speak && speak(round.speak, true)} />
      )}
    </div>
  );
}

function MatchRound({ round, speak, answer, recordItem, onSkip, canSkip }: any) {
  // Tap the matching pairs (Dev design, 2027-01-02): big clean cards,
  // both columns shuffled, matched pairs fade, combo + PERFECT burst.
  // Audio variant: left cards are speaker + waveform, tap to hear.
  const left = useMemo(() => [...round.pairs].sort(() => 0.5 - Math.random()), [round]); // eslint-disable-line
  const right = useMemo(() => [...round.pairs].sort(() => 0.5 - Math.random()), [round]); // eslint-disable-line
  const [sel, setSel] = useState<number | null>(null); // pair index picked on left
  const [done, setDone] = useState<Set<number>>(new Set());
  const [wrong, setWrong] = useState<number | null>(null);
  const [combo, setCombo] = useState(0);
  const [burst, setBurst] = useState(0);
  const mistakes = useRef(0);
  function tapLeft(i: number) {
    if (done.has(i)) return;
    if (round.audio) speak(round.pairs[i][0]);
    setSel(i);
  }
  function tapRight(i: number) {
    if (sel === null || done.has(i)) return;
    if (sel === i) {
      const next = new Set(done); next.add(i); setDone(next); setSel(null);
      const c = combo + 1; setCombo(c);
      if (c >= 2) { setBurst(c); setTimeout(() => setBurst(0), 1100); }
      if (next.size === round.pairs.length) {
        (round.pairItems ?? []).forEach((it: any) => recordItem(it.targetText, it.english, "choice", true));
        answer(true, { why: mistakes.current ? "All pairs found — and you fixed your mistakes. That is learning!" : "Perfect — every pair first try!" });
      }
    } else {
      mistakes.current += 1; setCombo(0); setWrong(i); setSel(null);
      const pair = round.pairs[sel];
      if (pair) recordItem(pair[0], pair[1], "choice", false);
      setTimeout(() => setWrong(null), 700);
    }
  }
  return (
    <div className="relative">
      {burst > 0 && (
        <div className="perfect-burst" aria-live="polite">
          <span>PERFECT</span><span>+2 XP</span>
        </div>
      )}
      <p className="mb-4 text-center text-sm font-extrabold uppercase tracking-wide text-ink/45">
        {combo >= 2 ? `COMBO x${combo} · ` : ""}{done.size} of {round.pairs.length} pairs
      </p>
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <div className="space-y-3 sm:space-y-4">
          {left.map((pair: any) => {
            const i = round.pairs.indexOf(pair);
            const isDone = done.has(i);
            return (
              <button key={pair[0]} disabled={isDone} onClick={() => tapLeft(i)}
                aria-label={round.audio ? "Listen to this word" : pair[0]}
                className={`pair-card target block min-h-[72px] w-full px-4 py-3 text-center text-lg font-bold transition sm:min-h-[80px] sm:text-xl ${
                  isDone ? "pair-done" : sel === i ? "pair-selected" : ""}`}>
                {round.audio && !isDone ? (
                  <span className="flex items-center justify-center gap-2 text-bleu">
                    <Icon name="volume" className="h-7 w-7" />
                    <span className="wave-bars" aria-hidden="true">{[8,16,24,16,8].map((h,k)=>(<span key={k} style={{height:h}} />))}</span>
                  </span>
                ) : <>{pair[0]}{isDone ? <> <Icon name="check" /></> : ""}</>}
              </button>
            );
          })}
        </div>
        <div className="space-y-3 sm:space-y-4">
          {right.map((pair: any) => {
            const i = round.pairs.indexOf(pair);
            const isDone = done.has(i);
            return (
              <button key={pair[1]} disabled={isDone} onClick={() => tapRight(i)}
                className={`pair-card block min-h-[72px] w-full px-4 py-3 text-center text-lg font-bold transition sm:min-h-[80px] sm:text-xl ${
                  isDone ? "pair-done" : wrong === i ? "pair-wrong" : ""}`}>
                {pair[1]}{isDone ? <> <Icon name="check" /></> : wrong === i ? <> <Icon name="x" /></> : ""}
              </button>
            );
          })}
        </div>
      </div>
      {onSkip && mistakes.current > 0 && (
        <div className="check-bar">
          <button className="btn-ghost min-h-[56px] w-full text-lg disabled:opacity-40" disabled={!canSkip}
            onClick={() => onSkip((round.pairItems ?? []).filter((_: any, i: number) => !done.has(i)))}>
            Skip →
          </button>
        </div>
      )}
    </div>
  );
}

function FillRound({ round, speak, answer, locked }: any) {
  const [value, setValue] = useState("");
  const [before, after] = String(round.prompt).split("___");
  function check() {
    if (!value.trim() || locked) return;
    const ok = answersMatch(value, round.answer);
    if (!ok) setValue("");
    answer(ok, {
      correctText: round.targetText ?? round.answer, english: round.english,
      yourText: ok ? undefined : value.trim(), why: ok ? undefined : round.why,
    });
  }
  return (
    <div className="text-center">
      <p className="mb-4 inline-block rounded-full bg-brand/10 px-4 py-1.5 text-sm font-extrabold uppercase tracking-wide text-brand">
        Hard exercise
      </p>
      <div className="rounded-3xl bg-white px-5 py-6 shadow ring-2 ring-bleu/25">
        <p className="target text-2xl leading-relaxed sm:text-3xl">
          {before}<span className="fill-blank">{value.trim() || "…"}</span>{after}
        </p>
        <p className="gloss mt-3 text-lg">It means: “{round.english}”</p>
        <button className="btn-ghost mt-4 min-h-[52px] px-5 text-base" onClick={() => speak(round.targetText, true)}>
          <Icon name="volume" /> Hear it slow
        </button>
      </div>
      <input className="input mt-4 min-h-[64px] text-center text-xl font-bold sm:text-2xl" value={value} autoFocus
        placeholder="Type the missing word…" autoCapitalize="off" autoCorrect="off"
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") check(); }} />
      <div className="check-bar">
        <button className="btn-primary min-h-[60px] w-full text-xl" disabled={locked || !value.trim()} onClick={check}>
          Check <Icon name="check" />
        </button>
      </div>
    </div>
  );
}

function HearRound({ round, speak, answer, locked }: any) {
  const [built, setBuilt] = useState<number[]>([]);
  useEffect(() => { speak(round.speak); /* eslint-disable-next-line */ }, []);
  const used = new Set(built);
  const current = built.map((i) => round.words[i]).join(" ");
  const answerWords = String(round.answer).split(/\s+/).length;
  function check() {
    if (locked || built.length !== answerWords) return;
    const ok = answersMatch(current, round.answer);
    if (!ok) setBuilt([]);
    answer(ok, {
      correctText: round.why ?? round.answer, english: round.english,
      yourText: ok ? undefined : current,
    });
  }
  return (
    <div>
      <div className="mb-4 flex justify-center gap-3">
        <button onClick={() => speak(round.speak)} aria-label="Listen again"
          className="btn-bleu min-h-[72px] min-w-[72px] rounded-3xl px-6 text-xl">
          <Icon name="volume" className="h-8 w-8" />
        </button>
        <button onClick={() => speak(round.speak, true)} aria-label="Listen slowly"
          className="btn-ghost min-h-[72px] rounded-3xl px-5 text-base">
          <Icon name="turtle" /> Slow
        </button>
      </div>
      <div className="mb-4 flex min-h-[72px] flex-wrap items-center justify-center gap-2 rounded-3xl border-[3px] border-dashed border-bleu/40 bg-paper px-3 py-3">
        {built.length === 0 && <span className="text-lg font-bold text-ink/35">Tap the words you hear…</span>}
        {built.map((wi, pos) => (
          <button key={pos} disabled={locked} onClick={() => setBuilt(built.filter((_, p) => p !== pos))}
            className="target min-h-[52px] max-w-full shrink-0 break-words rounded-2xl bg-brand px-4 py-2 text-lg font-bold text-white shadow sm:text-xl">
            {round.words[wi]}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-2.5">
        {round.words.map((w: string, i: number) => (
          <button key={i} disabled={used.has(i) || locked} onClick={() => setBuilt([...built, i])}
            className={`target pair-card min-h-[56px] max-w-full shrink-0 break-words px-4 py-2 text-lg font-bold transition sm:text-xl ${
              used.has(i) ? "opacity-25" : ""}`}>
            {w}
          </button>
        ))}
      </div>
      <div className="check-bar">
        <button className="btn-primary min-h-[60px] w-full text-xl" disabled={locked || built.length !== answerWords} onClick={check}>
          {built.length === answerWords ? <>Check <Icon name="check" /></> : `Tap ${answerWords} words (${built.length} of ${answerWords})`}
        </button>
      </div>
    </div>
  );
}

function FlipRound({ round, answer, recordItem, onSkip, canSkip }: any) {
  const cards = useMemo(() => {
    const all = round.pairs.flatMap((p: any, i: number) => [
      { id: `a${i}`, text: p[0], pair: i }, { id: `b${i}`, text: p[1], pair: i },
    ]);
    return all.sort(() => 0.5 - Math.random());
  }, [round]);
  const [open, setOpen] = useState<string[]>([]);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const mistakes = useRef(0);
  function tap(card: any) {
    if (open.includes(card.id) || matched.has(card.pair) || open.length >= 2) return;
    const next = [...open, card.id];
    setOpen(next);
    if (next.length === 2) {
      const [a, b] = next.map((id) => cards.find((c: any) => c.id === id));
      if (a.pair === b.pair) {
        const m = new Set(matched); m.add(a.pair); setMatched(m); setOpen([]);
        if (m.size === round.pairs.length) {
          (round.pairItems ?? []).forEach((it: any) => recordItem(it.targetText, it.english, "choice", true));
          answer(true, { why: `All ${round.pairs.length} pairs found. Great memory!` });
        }
      } else {
        mistakes.current += 1;
        const it = round.pairItems?.[a.pair];
        if (it) recordItem(it.targetText, it.english, "choice", false);
        setTimeout(() => setOpen([]), 1000);
      }
    }
  }
  return (
    <div>
      <p className="mb-3 text-center font-bold text-ink/60">
        {matched.size} of {round.pairs.length} pairs
      </p>
      <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
        {cards.map((c: any) => {
          const faceUp = open.includes(c.id) || matched.has(c.pair);
          return (
            <button key={c.id} onClick={() => tap(c)} aria-label={faceUp ? c.text : "Hidden card"}
              className={`min-h-[64px] break-words rounded-2xl px-1 py-1.5 text-sm leading-tight sm:min-h-[76px] sm:rounded-3xl sm:px-1.5 sm:py-2 sm:text-base font-bold transition ${
                matched.has(c.pair) ? "bg-green-100 text-green-800 ring-2 ring-green-300"
                : faceUp ? "bg-brand text-white"
                : "bg-brand text-2xl text-white hover:brightness-110"}`}>
              {faceUp ? c.text : <Icon name="fox" className="mx-auto h-8 w-8" />}
            </button>
          );
        })}
      </div>
      {onSkip && mistakes.current > 0 && (
        <p className="mt-4 text-center">
          <button className="btn-ghost min-h-[56px] px-6 text-lg disabled:opacity-40" disabled={!canSkip}
            onClick={() => onSkip((round.pairItems ?? []).filter((_: any, i: number) => !matched.has(i)))}>
            Skip →
          </button>
        </p>
      )}
      <HelpButton hint="Same word + meaning = pair." />
    </div>
  );
}

function OrderRound({ round, speak, answer, locked }: any) {
  const [built, setBuilt] = useState<number[]>([]);
  const [helpStep, setHelpStep] = useState(0);
  const used = new Set(built);
  const joiner = round.words.every((w: string) => w.length === 1) ? "" : " ";
  const current = built.map((i) => round.words[i]).join(joiner);
  const complete = built.length === round.words.length;
  const correctWords = String(round.answer).split(joiner || " ");
  function help() {
    // Step by step: put the next right word in place for the child.
    const want = correctWords[built.length];
    const idx = round.words.findIndex((w: string, i: number) => w === want && !used.has(i));
    if (idx >= 0) setBuilt([...built, idx]);
    setHelpStep((s) => s + 1);
  }
  return (
    <div>
      {/* What am I making? The meaning, big and clear. */}
      <div className="mb-3 rounded-2xl bg-white px-4 py-3 text-center shadow ring-2 ring-bleu/25 sm:mb-4 sm:rounded-3xl sm:px-5 sm:py-4">
        <p className="text-sm font-extrabold uppercase tracking-wide text-ink/45">Make this sentence:</p>
        <p className="font-display mt-1 text-2xl font-extrabold leading-snug sm:text-3xl">“{round.english ?? round.prompt}”</p>
      </div>
            <div className="mb-3 flex min-h-[60px] flex-wrap items-center justify-center gap-1.5 rounded-2xl border-[3px] border-dashed border-bleu/40 bg-paper px-2.5 py-2.5 sm:mb-4 sm:min-h-[72px] sm:gap-2 sm:rounded-3xl sm:border-4 sm:px-3 sm:py-3">
        {built.length === 0 && <span className="text-lg font-bold text-ink/35">…</span>}
        {built.map((wi, pos) => (
          <button key={pos} disabled={locked} onClick={() => setBuilt(built.filter((_, p) => p !== pos))}
            className="target min-h-[48px] max-w-full shrink-0 break-words rounded-2xl bg-brand px-3.5 py-2 text-lg sm:min-h-[56px] sm:px-4 sm:py-2.5 sm:text-xl font-bold text-white shadow">
            {round.words[wi]}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {round.words.map((w: string, i: number) => (
          <button key={i} disabled={used.has(i) || locked} onClick={() => setBuilt([...built, i])}
            className={`target min-h-[48px] max-w-full shrink-0 break-words rounded-2xl px-3.5 py-2 text-lg sm:min-h-[56px] sm:px-4 sm:py-2.5 sm:text-xl font-bold transition ${
              used.has(i) ? "bg-ink/5 opacity-25" : "bg-white shadow ring-2 ring-ink/10 hover:ring-bleu/60"}`}>
            {w}
          </button>
        ))}
      </div>
      <div className="check-bar"><button className="btn-primary min-h-[60px] w-full text-xl" disabled={locked || !complete}
        onClick={() => { const ok = answersMatch(current, round.answer);
          if (!ok) setBuilt([]); // clear the answer box on incorrect (Dev, 2026-12-27)
          answer(ok, {
          correctText: round.why ?? round.answer, english: round.english,
          yourText: ok ? undefined : current,
          why: undefined,
        }); }}>
        {complete ? "Check my sentence " : `Use all the words (${built.length} of ${round.words.length})`}
      </button></div>
      {!locked && (
        <div className="mt-1">
          <HelpButton
            key={helpStep}
            hint={built.length === 0
              ? `First word: “${correctWords[0]}”.`
              : "Next word added."}
            onHelp={help} />
          <p className="mt-2 text-center">
            <button className="font-extrabold text-bleu underline" onClick={() => speak(round.answer, true)}>
              <Icon name="volume" /> Hear the right sentence (slow)
            </button>
          </p>
        </div>
      )}
    </div>
  );
}


function SpeakRound({ round, lang, speak, answer, locked }: any) {
  const [heard, setHeard] = useState("");
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<SpeechResult | null>(null);
  function listen() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setError("No mic listening in this browser."); return; }
    const rec = new SR();
    rec.lang = lang === "de" ? "de-DE" : "fr-FR";
    rec.interimResults = true;
    setListening(true); setError(""); setHeard(""); setResult(null);
    rec.onresult = (e: any) => {
      const text = Array.from(e.results).map((r: any) => r[0].transcript).join(" ");
      setHeard(text);
      if (e.results[e.results.length - 1].isFinal) {
        setListening(false);
        const r = speechMatch(text, round.say);
        setResult(r); // heard-vs-target stays visible, never cleared
        answer(r.ok, {
          correctText: round.say, english: round.english,
          yourText: text,
          why: r.ok && r.score < 1 ? "Almost perfect — listen once more for the marked words."
            : r.ok ? undefined : "Pip heard something different — try once more, slowly.",
        });
      }
    };
    rec.onerror = () => { setListening(false); setError("Pip could not hear you."); };
    rec.onend = () => setListening(false);
    rec.start();
  }
  return (
    <div className="text-center">
      <div className="rounded-2xl bg-white px-4 py-3.5 shadow ring-2 ring-bleu/25 sm:rounded-3xl sm:px-5 sm:py-5">
        <p className="text-sm font-extrabold uppercase tracking-wide text-ink/45">Say this:</p>
        <p className="target mt-1 text-2xl leading-snug sm:text-3xl">{round.say}</p>
        <p className="gloss mt-1 text-lg">It means: “{round.english}”</p>
        <button className="btn-ghost mt-3 min-h-[56px] px-6 text-lg" onClick={() => speak(round.say, true)}>
          <Icon name="volume" /> Listen first
        </button>
      </div>
      {listening && (
        <div role="status" className="mt-4 rounded-3xl bg-red-50 px-4 py-4 ring-2 ring-red-200">
          <p className="flex items-center justify-center gap-2 font-display text-lg font-extrabold text-red-700">
            <span className="relative flex h-4 w-4"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" /><span className="relative inline-flex h-4 w-4 rounded-full bg-red-600" /></span>
            Recording… speak now
          </p>
          <p className="mt-2 flex items-end justify-center gap-1" aria-hidden="true">
            {[10,18,26,18,10].map((h,i)=>(<span key={i} className="w-2 animate-pulse rounded bg-red-400" style={{height:h}} />))}
          </p>
          <p className="mt-2 min-h-[28px] text-lg font-bold text-ink/70">{heard ? `“${heard}”` : "Listening…"}</p>
        </div>
      )}
      {!listening && heard && (
        <div role="status" className="mt-4 rounded-3xl bg-paper px-4 py-3 ring-2 ring-ink/10">
          <p className="text-base font-bold text-ink/60"><Icon name="mic" /> Pip heard: “{heard}”</p>
          {result && <p className="mt-2 flex flex-wrap justify-center gap-1.5">
            {result.words.map((w,i)=>(<span key={i} className={`rounded-full px-2.5 py-1 text-base font-extrabold ${w.heard ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>{w.word}</span>))}
          </p>}
        </div>
      )}
      {error && <p className="mt-3 font-bold text-red-700">{error}</p>}
      <div className="mt-4 flex flex-wrap justify-center gap-2.5">
        <button className="btn-primary min-h-[56px] flex-1 px-5 text-lg sm:min-h-[64px] sm:px-6 sm:text-xl" disabled={locked || listening} onClick={listen}>
          {listening ? " Listening… speak now!" : " Tap and speak"}
        </button>
        <button className="btn-ghost min-h-[56px] px-5 text-base sm:min-h-[64px] sm:px-6 sm:text-lg" disabled={locked}
          onClick={() => answer(true, { correctText: round.say, english: round.english })}>
          I said it <Icon name="check" /> 
        </button>
      </div>
      <HelpButton hint="Slow listen is on."
        onHelp={() => speak(round.say, true)} />
    </div>
  );
}

function TypeRound({ round, answer, locked }: any) {
  const [value, setValue] = useState("");
  const ok = answersMatch(value, round.answer);
  const firstLetters = String(round.answer).slice(0, 2);
  function check() {
    if (!value.trim() || locked) return;
    if (!ok) setValue(""); // clear the answer box on incorrect (Dev, 2026-12-27)
    answer(ok, {
      correctText: round.answer, english: round.english,
      yourText: ok ? undefined : value.trim(),
      why: ok ? undefined : undefined,
    });
  }
  return (
    <div className="text-center">
      <div className="mb-4 rounded-3xl bg-white px-5 py-4 shadow ring-2 ring-bleu/25">
        <p className="text-sm font-extrabold uppercase tracking-wide text-ink/45">Type this word:</p>
        <p className="font-display mt-1 text-2xl font-extrabold sm:text-3xl">“{round.english ?? round.prompt}”</p>
      </div>
      <input className="input min-h-[56px] text-center text-xl font-bold sm:min-h-[64px] sm:text-2xl" value={value} autoFocus
        placeholder="Type here…" autoCapitalize="off" autoCorrect="off"
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") check(); }} />
      <div className="check-bar"><button className="btn-primary min-h-[60px] w-full text-xl" disabled={locked || !value.trim()} onClick={check}>
        Check <Icon name="check" />
      </button></div>
      <HelpButton hint={`It starts with “${firstLetters}…”.`}
        onHelp={() => setValue(firstLetters)} />
    </div>
  );
}

"use client";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Skeleton from "@/components/Skeleton";
import Icon from "@/components/Icon";
import { useSearchParams } from "next/navigation";
import { MainLanguagePicker, GuestLanguageChip } from "@/components/LangToggle";
import { useLanguageChoice } from "@/components/useLanguageChoice";
import { LANG_LABEL } from "@/lib/choice";
import { speakText } from "@/lib/tts";
import type { MockLevel, MockPaper, MockQuestion } from "@/lib/mocks";

/**
 * Full timed mock exam (practice, non-official): Listening (TTS) /
 * Reading / Writing (choose + type) / Speaking (say it out loud +
 * honest self-check). 4 parts × 25 = 100 points.
 * Pass: German Goethe-style 60/100 · French DELF-style 50/100 with
 * at least 5/25 in every part. Timer auto-submits at zero.
 */
function norm(v: string) {
  return v.toLowerCase().replace(/ß/g, "ss").normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ").trim();
}
function questionScore(q: MockQuestion, answer: string | undefined, checks: boolean[] | undefined) {
  if (q.kind === "speaking") {
    const total = q.checklist?.length ?? 3;
    const done = (checks ?? []).filter(Boolean).length;
    return Math.round((done / total) * q.points * 10) / 10;
  }
  if (!answer) return 0;
  if (q.kind === "choice") return answer === q.answer ? q.points : 0;
  const accepted = [q.answer ?? "", ...(q.accept ?? [])].map(norm);
  return accepted.includes(norm(answer)) ? q.points : 0;
}
const fmtTime = (s: number) =>
  `${Math.floor(s / 60)}:${String(Math.max(0, s % 60)).padStart(2, "0")}`;

function MockInner() {
  const params = useSearchParams();
  const { lang, ready, needsPick, isGuest, pick, reopenPicker } =
    useLanguageChoice(params.get("lang") === "fr" ? "fr" : "de");
  const [level, setLevel] = useState<MockLevel>((["A1","A2","B1","B2","C1","C2"].includes(params.get("level") ?? "") ? params.get("level") : "A1") as MockLevel);
  const [seed, setSeed] = useState(1);
  const [paper, setPaper] = useState<MockPaper | null>(null);
  const [phase, setPhase] = useState<"start" | "exam" | "result">("start");
  const [loading, setLoading] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checks, setChecks] = useState<Record<string, boolean[]>>({});
  const [transcripts, setTranscripts] = useState<Record<string, string>>({});
  const [showModel, setShowModel] = useState<Record<string, boolean>>({});
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const submittedRef = useRef(false);

  const start = useCallback(async (nextSeed: number) => {
    setLoading(true);
    const r = await fetch(`/api/mock?lang=${lang}&level=${level}&seed=${nextSeed}`);
    const d = await r.json().catch(() => ({}));
    setLoading(false);
    if (!d.paper) return;
    setPaper(d.paper); setSeed(nextSeed);
    setAnswers({}); setChecks({}); setTranscripts({}); setShowModel({});
    setConfirmSubmit(false); submittedRef.current = false;
    setSecondsLeft(d.paper.durationMinutes * 60);
    setPhase("exam");
    window.scrollTo({ top: 0 });
  }, [lang, level]);

  const submit = useCallback(() => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setPhase("result");
    window.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    if (phase !== "exam") return;
    const t = setInterval(() => setSecondsLeft((s) => {
      if (s <= 1) { clearInterval(t); submit(); return 0; }
      return s - 1;
    }), 1000);
    return () => clearInterval(t);
  }, [phase, submit]);

  const allQuestions = useMemo(
    () => paper?.sections.flatMap((s) => s.questions) ?? [], [paper]);
  const answeredCount = allQuestions.filter((q) =>
    q.kind === "speaking"
      ? (checks[q.id] ?? []).some(Boolean)
      : !!answers[q.id]?.trim()).length;
  const sectionScores = useMemo(() => (paper?.sections ?? []).map((s) => ({
    section: s,
    score: Math.round(s.questions.reduce(
      (sum, q) => sum + questionScore(q, answers[q.id], checks[q.id]), 0) * 10) / 10,
  })), [paper, answers, checks]);
  const total = Math.round(sectionScores.reduce((a, s) => a + s.score, 0) * 10) / 10;
  const passed = !!paper && total >= paper.passRule.minTotal &&
    (paper.passRule.minPerSection === null ||
      sectionScores.every((s) => s.score >= (paper.passRule.minPerSection ?? 0)));

  if (!ready) return <Skeleton variant="cards" label="Loading mock tests" />;
  if (needsPick) return <MainLanguagePicker onPick={pick} current={isGuest ? lang : null} />;

  const passText = lang === "de"
    ? ["B1","B2","C1","C2"].includes(level)
      ? `Pass: 60 / 100 in EACH module (Goethe ${level} is modular) — here at least 15 / 25 in every part and 60 / 100 overall.`
      : "Pass: 60 / 100 points or more (Goethe rule)."
    : `Pass: 50 / 100 or more AND at least 5 / 25 in every part (${level.startsWith("C") ? "DALF" : "DELF"} rule).`;
  const minutes = ({ A1: 65, A2: 90, B1: 120, B2: 150, C1: 180, C2: 210 } as any)[level] + (lang === "fr" ? 15 : 0);

  return (
    <div className="mx-auto max-w-3xl py-12">
      <p className="eyebrow"><Icon name="trophy" /> Mock exam · {LANG_LABEL[lang].name}</p>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="display text-[1.65rem] font-extrabold leading-tight sm:text-4xl">
          Mock exam <Icon name={LANG_LABEL[lang].flag} />
        </h1>
        {isGuest && <GuestLanguageChip lang={lang} onChange={reopenPicker} />}
      </div>

      {phase === "start" && (
        <div className="card">
          <p className="rounded-2xl bg-amber-50 px-4 py-3 font-bold text-amber-900">
            <Icon name="alert" /> Practice only — this is NOT an official {lang === "de" ? "Goethe" : "DELF"} paper
            and gives no certificate. Same 4 parts, same pass marks, so you can feel the real exam.
          </p>
          <p className="mt-4 text-lg font-semibold text-ink/70">
            4 parts: <Icon name="headphones" /> Listening · <Icon name="book" /> Reading · <Icon name="pen" /> Writing · <Icon name="chat" /> Speaking.
            Each part is 25 points. Total 100 points.
          </p>
          <p className="mt-2 font-bold">{passText}</p>
          <p className="mt-1 font-semibold text-ink/60">
            ⏱ Time: {minutes} minutes. The timer submits your paper at zero.
            Speaking is self-checked: say it out loud, then tick honestly.
          </p>
          <div className="mt-5 flex flex-wrap gap-2.5" role="group" aria-label="Choose level">
            {(["A1", "A2", "B1", "B2", "C1", "C2"] as MockLevel[]).map((l) => (
              <button key={l} onClick={() => setLevel(l)}
                className={`chip px-6 py-3 text-lg font-extrabold ${level === l ? "chip-on" : "bg-ink/5"}`}>
                {l} {l === "A1" ? "· first steps" : "· everyday life"}
              </button>
            ))}
          </div>
          <p className="mt-3 text-sm font-bold text-ink/45">
            Full path A1–C2. Mocks are practice in exam style (Goethe / DELF / DALF rules), not official papers.
          </p>
          <button className="btn-primary mt-6 min-h-[64px] w-full px-8 text-xl" disabled={loading}
            onClick={() => start(seed)}>
            {loading ? "Making your paper… " : ` Start my ${level} mock (${minutes} min)`}
          </button>
        </div>
      )}

      {phase !== "start" && paper && (
        <>
          <div className="sticky top-2 z-10 mb-5 flex flex-wrap items-center justify-between gap-2 rounded-3xl bg-white/95 px-5 py-3 shadow ring-2 ring-ink/10 backdrop-blur">
            <p className="font-display text-lg font-extrabold">
              {paper.examLabel} · Paper {paper.seed}
            </p>
            {phase === "exam" ? (
              <p className={`font-display text-2xl font-extrabold ${secondsLeft < 300 ? "text-red-600" : ""}`}
                aria-label={`Time left ${fmtTime(secondsLeft)}`}>
                ⏱ {fmtTime(secondsLeft)}
                <span className="ml-3 text-base font-bold text-ink/50">
                  {answeredCount}/{allQuestions.length} done
                </span>
              </p>
            ) : (
              <p className="font-display text-2xl font-extrabold">{total} / 100</p>
            )}
          </div>
          <p className="mb-5 rounded-2xl bg-amber-50 px-4 py-3 text-sm font-bold text-amber-900">
            <Icon name="alert" /> {paper.disclaimer}
          </p>

          {phase === "result" && (
            <div className={`card mb-6 text-center ${passed ? "bg-emerald-50" : "bg-red-50"}`}>
              <p className="display text-4xl font-extrabold">
                {passed ? " PASS!" : " Not yet — keep going!"}
              </p>
              <p className="mt-2 text-xl font-bold">
                You got {total} / 100 points. {paper.passRule.text}
              </p>
              <div className="mx-auto mt-5 max-w-md space-y-3 text-left">
                {sectionScores.map(({ section, score }) => (
                  <div key={section.id}>
                    <p className="flex justify-between font-bold">
                      <span><Icon name={section.icon} /> {section.title}</span>
                      <span>{score} / 25
                        {paper.passRule.minPerSection !== null &&
                          (score >= paper.passRule.minPerSection ? <Icon name="check" /> : " under 5")}
                      </span>
                    </p>
                    <div className="progress"><div style={{ width: `${(score / 25) * 100}%` }} /></div>
                  </div>
                ))}
              </div>
              <p className="mt-4 font-semibold text-ink/60">
                Speaking was self-checked, so treat this score as practice, not a promise.
                Look at your answers below, then try a new paper.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <button className="btn-primary min-h-[60px] px-7 text-lg" disabled={loading}
                  onClick={() => start(seed + 1)}>
                  <Icon name="shuffle" /> New paper
                </button>
                <button className="btn-ghost min-h-[60px] px-7 text-lg"
                  onClick={() => setPhase("start")}>
                  Change level
                </button>
              </div>
            </div>
          )}

          {paper.sections.map((section) => (
            <section key={section.id} className="mb-8" aria-label={section.title}>
              <h2 className="display text-2xl font-extrabold">
                <Icon name={section.icon} /> {section.title} <span className="text-base text-ink/45">· 25 points</span>
              </h2>
              <p className="mb-4 mt-1 font-semibold text-ink/60">{section.instructions}</p>
              <div className="space-y-4">
                {section.questions.map((q, qi) => {
                  const score = questionScore(q, answers[q.id], checks[q.id]);
                  return (
                    <article key={q.id} className="card">
                      <p className="text-sm font-extrabold uppercase tracking-wide text-ink/45">
                        {qi + 1}. {q.taskType} · {q.points} points
                        {phase === "result" && (
                          <span className={score === q.points ? "text-emerald-600" : score > 0 ? "text-amber-600" : "text-red-600"}>
                            {" "}· you got {score}
                          </span>
                        )}
                      </p>
                      {phase === "result" && (
                        <div role="status" className={`mb-3 mt-3 rounded-2xl px-4 py-3 ${
                          score === q.points ? "bg-emerald-100" : score > 0 ? "bg-amber-100" : "bg-red-100"}`}>
                          {q.kind !== "speaking" && (
                            <p className="font-bold">
                              {score === q.points ? " Correct!" : <><Icon name="x" /> Right answer: <span className="target">{q.answer}</span></>}
                              {answers[q.id] && score !== q.points && <> · You wrote: “{answers[q.id]}”</>}
                            </p>
                          )}
                          {q.audioText && (
                            <p className="mt-1"><Icon name="headphones" /> You heard: <span className="target">{q.audioText}</span></p>
                          )}
                          {q.kind === "speaking" && transcripts[q.id] && (
                            <p className="mt-1"><Icon name="pen" /> Your transcript: “{transcripts[q.id]}”</p>
                          )}
                          {q.explanation && <p className="mt-1 font-semibold text-ink/70"><Icon name="bulb" /> {q.explanation}</p>}
                        </div>
                      )}
                      <p className="mt-1.5 text-lg font-bold">{q.prompt}</p>
                      {q.stimulus && (
                        <p className="target mt-3 whitespace-pre-line rounded-2xl bg-paper px-4 py-3 text-lg">
                          {q.stimulus}
                        </p>
                      )}
                      {q.audioText && (
                        <button className="btn-bleu mt-3 min-h-[56px] px-6 text-lg"
                          onClick={() => speakText(q.audioText!, lang, { rate: paper.level === "A1" ? 0.85 : 0.92 })}>
                          <Icon name="play" /> Listen{phase === "exam" ? " (again is okay)" : " again"}
                        </button>
                      )}

                      {q.kind === "choice" && (
                        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                          {(q.options ?? []).map((o) => {
                            const picked = answers[q.id] === o;
                            const showRight = phase === "result" && o === q.answer;
                            return (
                              <button key={o} disabled={phase === "result"}
                                onClick={() => setAnswers({ ...answers, [q.id]: o })}
                                className={`min-h-[56px] rounded-3xl px-4 py-3 text-left text-lg font-bold transition ${
                                  showRight ? "bg-green-200 text-green-900 ring-4 ring-green-400"
                                  : picked && phase === "result" ? "bg-red-500 text-white"
                                  : picked ? "bg-brand text-white"
                                  : "bg-paper ring-2 ring-ink/10 hover:ring-bleu/50"}`}>
                                {o}{showRight ? <Icon name="check" /> : picked && phase === "result" ? <Icon name="x" /> : ""}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {q.kind === "type" && (
                        <input className="input mt-3 min-h-[56px] w-full text-lg font-bold"
                          value={answers[q.id] ?? ""} disabled={phase === "result"}
                          placeholder={lang === "de" ? "Schreib hier deine Antwort…" : "Écris ta réponse ici…"}
                          onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })} />
                      )}

                      {q.kind === "speaking" && (
                        <div className="mt-3 space-y-2.5">
                          <p className="font-bold text-ink/65">
                            <Icon name="chat" /> Say it out loud now (30–60 seconds).
                            {q.targetWord && <> Use the word <span className="target">“{q.targetWord}”</span>.</>}
                          </p>
                          {(q.checklist ?? []).map((c, i) => (
                            <label key={i} className="flex cursor-pointer items-center gap-3 rounded-3xl bg-paper px-4 py-3 font-bold">
                              <input type="checkbox" className="h-6 w-6 shrink-0"
                                checked={!!checks[q.id]?.[i]} disabled={phase === "result"}
                                onChange={(e) => {
                                  const next = [...(checks[q.id] ?? [])];
                                  next[i] = e.target.checked;
                                  setChecks({ ...checks, [q.id]: next });
                                }} />
                              {c}
                            </label>
                          ))}
                          <textarea className="input min-h-[72px] w-full text-base font-semibold"
                            value={transcripts[q.id] ?? ""} disabled={phase === "result"}
                            placeholder="Optional: type what you said here (your transcript)…"
                            onChange={(e) => setTranscripts({ ...transcripts, [q.id]: e.target.value })} />
                          {q.model && (
                            <>
                              <button className="text-sm font-extrabold text-brand"
                                onClick={() => setShowModel({ ...showModel, [q.id]: !showModel[q.id] })}>
                                {showModel[q.id] ? "Hide model sentence" : " Peek at a model sentence"}
                              </button>
                              {showModel[q.id] && (
                                <p className="target rounded-2xl bg-paper px-4 py-3 text-lg">
                                  {q.model}
                                  <button aria-label="Listen to model" className="ml-2 text-brand"
                                    onClick={() => speakText(q.model!, lang, { rate: 0.85 })}><Icon name="volume" /> </button>
                                </p>
                              )}
                            </>
                          )}
                        </div>
                      )}

                    </article>
                  );
                })}
              </div>
            </section>
          ))}

          {phase === "exam" && (
            <div className="card text-center">
              <p className="font-bold text-ink/60">
                Done: {answeredCount} / {allQuestions.length} questions · ⏱ {fmtTime(secondsLeft)} left
              </p>
              {confirmSubmit && answeredCount < allQuestions.length && (
                <p className="mt-2 font-extrabold text-red-600">
                  <Icon name="alert" /> {allQuestions.length - answeredCount} questions are still empty.
                  Empty = 0 points. Tap again if you really want to finish.
                </p>
              )}
              <button className="btn-primary mt-4 min-h-[64px] w-full px-8 text-xl"
                onClick={() => {
                  if (answeredCount < allQuestions.length && !confirmSubmit) {
                    setConfirmSubmit(true); return;
                  }
                  submit();
                }}>
                {confirmSubmit && answeredCount < allQuestions.length
                  ? "Yes, finish my mock " : "Finish my mock "}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
export default function Page() { return <Suspense fallback={<Skeleton variant="cards" />}><MockInner /></Suspense>; }

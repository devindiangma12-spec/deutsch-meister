"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import LangToggle from "@/components/LangToggle";
import { useLanguageChoice } from "@/components/useLanguageChoice";
import Mascot, { Confetti } from "@/components/Mascot";

function QuizInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { lang, setLang, single } = useLanguageChoice(params.get("lang") === "fr" ? "fr" : "de");
  const [questions, setQuestions] = useState<any[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<any>(null);
  const [busy, setBusy] = useState(false);

  async function start() {
    setBusy(true); setResult(null); setAnswers({});
    const r = await fetch(`/api/quiz?lang=${lang}&count=10`);
    if (r.status === 401) { router.push("/login"); return; }
    const d = await r.json();
    setQuestions(d.questions);
    setBusy(false);
  }

  async function submit() {
    setBusy(true);
    const r = await fetch("/api/quiz", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        language: lang,
        answers: questions.map((q) => ({ id: q.id, prompt: q.prompt, expected: q.answer, choice: answers[q.id] ?? "" })),
      }),
    });
    setResult(await r.json());
    setBusy(false);
  }

  const answered = Object.keys(answers).length;
  return (
    <div className="mx-auto max-w-2xl py-12">
      <p className="eyebrow">🏆 Test yourself · +5 XP per correct answer</p>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="display text-3xl font-extrabold sm:text-4xl">Quiz</h1>
        {!single && <LangToggle lang={lang} setLang={setLang} />}
      </div>

      {questions.length === 0 && !result && (
        <div className="card text-center">
          <p className="mb-5 text-ink/60">Mixed exercises: vocabulary, “what would a native actually say?”, and unit practice. +5 XP per correct answer. Misses go into your mistake-repair loop.</p>
          <button className="btn-primary" onClick={start} disabled={busy}>Start quiz</button>
        </div>
      )}

      {questions.length > 0 && !result && (
        <div className="space-y-5">
          {questions.map((q, i) => (
            <div key={q.id} className="card">
              <p className="eyebrow mb-1">Question {i + 1} of {questions.length} · {q.type}</p>
              <p className="target mb-4 text-xl font-extrabold">{q.prompt}</p>
              {q.example && <p className="target mb-3 text-sm text-ink/50">{q.example}</p>}
              {q.options ? (
              <div className="grid gap-2 sm:grid-cols-2">
                {q.options.map((opt: string) => (
                  <button key={opt} onClick={() => setAnswers({ ...answers, [q.id]: opt })}
                    className={`target rounded-2xl border-2 px-5 py-3.5 text-left font-bold transition ${
                      answers[q.id] === opt ? "border-brand bg-brand/5" : "border-ink/15 bg-white"}`}>
                    {opt}
                  </button>
                ))}
              </div>) : (
                <input className="input" placeholder="Type your answer"
                  value={answers[q.id] ?? ""} onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })} />
              )}
            </div>
          ))}
          <button className="btn-primary w-full" onClick={submit} disabled={busy || answered < questions.length}>
            {answered < questions.length ? `Answer all questions (${answered}/${questions.length})` : "Submit answers"}
          </button>
        </div>
      )}

      {result && (
        <div className="card">
          {result.score === result.total && <Confetti />}
          <div className="mb-2 flex justify-center">
            <Mascot size={110} lang={lang}
              mood={result.score === result.total ? "celebrate" : result.score >= result.total / 2 ? "happy" : "encourage"}
              message={result.score === result.total
                ? "Perfect! 🏆"
                : "We'll fix the mistakes together 💪"} />
          </div>
          <p className="display mb-1 text-center text-5xl font-extrabold">{result.score} / {result.total}</p>
          <p className="mb-6 text-center text-ink/60">
            {result.score === result.total ? "Perfect score! 🎉" : "Good effort — review the misses below."}
          </p>
          <ul className="space-y-2 text-sm">
            {result.detail.map((d: any) => (
              <li key={d.id} className={`rounded-xl px-4 py-2 ${d.correct ? "bg-green-50" : "bg-red-50"}`}>
                {d.correct ? "✅" : "❌"} Answer: <b className="target">{d.correctAnswer}</b>
                {!d.correct && <span className="text-ink/50"> (you chose: {d.yourChoice || "—"})</span>}
              </li>
            ))}
          </ul>
          <button className="btn-primary mt-6 w-full" onClick={start}>Play again</button>
        </div>
      )}
    </div>
  );
}

export default function Quiz() { return <Suspense><QuizInner /></Suspense>; }

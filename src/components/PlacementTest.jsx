import { useState } from 'react'
import { ArrowRight, RotateCcw } from 'lucide-react'
import { LEVELS, LEVEL_NAMES, placementTests } from '../lib/data'

/**
 * Optional self-check: 5 questions per CEFR level, easiest first.
 * The result is an estimate to pick a starting level — not a certificate.
 */
export default function PlacementTest({ state, update }) {
  const questions = placementTests.flatMap((test) =>
    test.questions.map((q) => ({ ...q, level: test.level })),
  )
  const [run, setRun] = useState(null) // { index, correctByLevel }

  function start() {
    setRun({ index: 0, correctByLevel: {} })
  }

  function answer(option) {
    const q = questions[run.index]
    const correctByLevel = { ...run.correctByLevel }
    if (option.correct) correctByLevel[q.level] = (correctByLevel[q.level] || 0) + 1
    setRun({ index: run.index + 1, correctByLevel })
  }

  if (!run) {
    return (
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="font-semibold text-slate-900">Where should you start?</h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-600">
          {questions.length} questions, from A1 to C2. This gives a rough starting level for
          your lessons — it is a self-check, not an official exam result.
          {state.placementLevel && <> Your last estimate was <strong>{state.placementLevel}</strong>.</>}
        </p>
        <button onClick={start} className="mt-4 rounded-lg bg-slate-900 px-5 py-2.5 font-medium text-white hover:bg-slate-700">
          Start placement test
        </button>
      </div>
    )
  }

  if (run.index >= questions.length) {
    // Highest level where the learner got at least 3 of 5 right; default A1.
    const estimate = [...LEVELS].reverse().find((l) => (run.correctByLevel[l] || 0) >= 3) || 'A1'
    return (
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 text-center">
        <p className="text-sm text-slate-500">Your estimated level</p>
        <p className="mt-1 text-5xl font-bold tracking-tight text-slate-900">{estimate}</p>
        <p className="mt-1 text-slate-600">{LEVEL_NAMES[estimate]}</p>
        <ul className="mx-auto mt-5 max-w-xs space-y-1.5 text-left text-sm text-slate-600">
          {LEVELS.map((l) => (
            <li key={l} className="flex justify-between">
              <span>{l}</span>
              <span>{run.correctByLevel[l] || 0} / 5 correct</span>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            onClick={() => update((prev) => ({ ...prev, level: estimate, placementLevel: estimate }))}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-5 py-2.5 font-medium text-white hover:bg-slate-700"
          >
            Set my level to {estimate} <ArrowRight size={15} aria-hidden />
          </button>
          <button onClick={() => setRun(null)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-5 py-2.5 font-medium text-slate-800 hover:bg-slate-50">
            <RotateCcw size={15} aria-hidden /> Retake later
          </button>
        </div>
      </div>
    )
  }

  const q = questions[run.index]
  return (
    <div className="mt-6">
      <p className="text-sm text-slate-500">Question {run.index + 1} of {questions.length}</p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full bg-amber-500 transition-all" style={{ width: `${(run.index / questions.length) * 100}%` }} />
      </div>
      <div className="mt-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-slate-900">{q.question}</h2>
        <ul className="mt-5 space-y-2.5">
          {q.options.map((opt, i) => (
            <li key={i}>
              <button onClick={() => answer(opt)} className="w-full rounded-xl border border-slate-200 px-4 py-3 text-left font-medium text-slate-800 hover:border-slate-400">
                {opt.text}
              </button>
            </li>
          ))}
        </ul>
        <button onClick={() => setRun(null)} className="mt-5 text-sm font-medium text-slate-500 hover:text-slate-800">
          Stop test
        </button>
      </div>
    </div>
  )
}

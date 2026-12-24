import { useState } from 'react'
import { ArrowRight, CheckCircle2, RotateCcw, XCircle } from 'lucide-react'
import { curatedQuizzes, LEVELS, shuffle, vocabulary } from '../lib/data'
import { XP } from '../lib/store'

/** Build a 10-question vocabulary quiz from the real deck. */
function vocabQuiz(level) {
  const pool = vocabulary.filter((w) => level === 'All' || w.level === level)
  return shuffle(pool).slice(0, 10).map((word) => {
    const distractors = shuffle(pool.filter((w) => w.id !== word.id && w.english !== word.english)).slice(0, 3)
    return {
      question: `What does “${word.german}” mean?`,
      options: shuffle([word, ...distractors]).map((w) => ({ text: w.english, correct: w.id === word.id })),
      explanation: word.example ? `Example: ${word.example}` : '',
    }
  })
}

function normalizeCurated(quiz) {
  return quiz.questions.map((q) => {
    if (q.type === 'multiple-choice') {
      return { question: q.question, options: q.options, explanation: q.explanation }
    }
    // fill-in-blank becomes a typed-answer question
    return {
      question: q.question,
      typed: true,
      correctAnswer: q.correctAnswer,
      hint: q.hint,
      explanation: q.explanation,
    }
  })
}

export default function QuizEngine({ state, update, awardXp }) {
  const [run, setRun] = useState(null) // { id, title, questions, index, score, picked, typed }
  const [level, setLevel] = useState('All')

  function start(id, title, questions) {
    setRun({ id, title, questions, index: 0, score: 0, picked: null, typed: '' })
  }

  function answer(correct) {
    if (run.picked !== null) return
    if (correct) awardXp(XP.quizCorrect)
    setRun({ ...run, picked: correct, score: run.score + (correct ? 1 : 0) })
  }

  function next() {
    if (run.index + 1 >= run.questions.length) {
      const finalScore = run.score
      update((prev) => {
        const best = prev.quizBest[run.id]
        if (best && best.score >= finalScore) return prev
        return { ...prev, quizBest: { ...prev.quizBest, [run.id]: { score: finalScore, total: run.questions.length } } }
      })
      setRun({ ...run, index: run.questions.length })
    } else {
      setRun({ ...run, index: run.index + 1, picked: null, typed: '' })
    }
  }

  if (!run) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Quizzes</h1>
        <p className="mt-1 text-slate-600">Instant feedback on every answer. {XP.quizCorrect} XP per correct answer.</p>

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold text-slate-900">Vocabulary challenge</h2>
          <p className="mt-1 text-sm text-slate-600">10 questions generated from your flashcard deck.</p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              Level
              <select value={level} onChange={(e) => setLevel(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2">
                <option>All</option>
                {LEVELS.map((l) => <option key={l}>{l}</option>)}
              </select>
            </label>
            <button onClick={() => start(`vocab-${level}`, `Vocabulary challenge (${level})`, vocabQuiz(level))} className="rounded-lg bg-slate-900 px-5 py-2.5 font-medium text-white hover:bg-slate-700">
              Start
            </button>
          </div>
        </section>

        <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold text-slate-900">Curated quizzes</h2>
          <ul className="mt-3 divide-y divide-slate-100">
            {curatedQuizzes.map((quiz) => {
              const id = `curated-${quiz.level}-${quiz.module}`
              const best = state.quizBest[id]
              return (
                <li key={id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-medium text-slate-900">{quiz.module}</p>
                    <p className="text-sm text-slate-500">
                      {quiz.level} · {quiz.questions.length} questions
                      {best && ` · best ${best.score}/${best.total}`}
                    </p>
                  </div>
                  <button onClick={() => start(id, `${quiz.level} · ${quiz.module}`, normalizeCurated(quiz))} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50">
                    Start
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      </div>
    )
  }

  if (run.index >= run.questions.length) {
    const pct = Math.round((run.score / run.questions.length) * 100)
    return (
      <div className="mx-auto max-w-3xl px-5 py-16 text-center">
        <CheckCircle2 size={44} className="mx-auto text-emerald-600" aria-hidden />
        <h1 className="mt-4 text-2xl font-bold text-slate-900">{run.score} / {run.questions.length} correct</h1>
        <p className="mt-2 text-slate-600">
          {pct >= 80 ? 'Strong work — that is solid recall.' : pct >= 50 ? 'Good start. Review the misses as flashcards.' : 'Tough round. Flashcards first, then retry.'}
          {' '}Earned {run.score * XP.quizCorrect} XP.
        </p>
        <button onClick={() => setRun(null)} className="mt-6 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 font-medium text-white hover:bg-slate-700">
          <RotateCcw size={16} aria-hidden /> All quizzes
        </button>
      </div>
    )
  }

  const q = run.questions[run.index]
  const answered = run.picked !== null

  return (
    <div className="mx-auto max-w-3xl px-5 py-8">
      <div className="flex items-center justify-between text-sm text-slate-500">
        <span>{run.title} · Question {run.index + 1} of {run.questions.length}</span>
        <button onClick={() => setRun(null)} className="font-medium text-slate-700 hover:underline">Quit</button>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full bg-amber-500 transition-all" style={{ width: `${(run.index / run.questions.length) * 100}%` }} />
      </div>

      <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-slate-900">{q.question}</h2>
        {q.hint && !answered && <p className="mt-2 text-sm text-slate-500">Hint: {q.hint}</p>}

        {q.typed ? (
          <form
            className="mt-5 flex gap-3"
            onSubmit={(e) => {
              e.preventDefault()
              answer(run.typed.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase())
            }}
          >
            <input
              value={run.typed}
              onChange={(e) => setRun({ ...run, typed: e.target.value })}
              disabled={answered}
              placeholder="Type your answer…"
              className="min-w-0 flex-1 rounded-lg border border-slate-300 px-4 py-2.5 disabled:bg-slate-50"
              autoFocus
            />
            {!answered && <button type="submit" className="rounded-lg bg-slate-900 px-5 py-2.5 font-medium text-white hover:bg-slate-700">Check</button>}
          </form>
        ) : (
          <ul className="mt-5 space-y-2.5">
            {q.options.map((opt, i) => {
              const showState = answered && (opt.correct || run.pickedText === opt.text)
              return (
                <li key={i}>
                  <button
                    disabled={answered}
                    onClick={() => { setRun((r) => ({ ...r, pickedText: opt.text })); answer(opt.correct) }}
                    className={`w-full rounded-xl border px-4 py-3 text-left font-medium transition ${
                      showState && opt.correct
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                        : showState
                          ? 'border-red-300 bg-red-50 text-red-900'
                          : 'border-slate-200 bg-white text-slate-800 hover:border-slate-400'
                    }`}
                  >
                    {opt.text}
                  </button>
                </li>
              )
            })}
          </ul>
        )}

        {answered && (
          <div className={`mt-5 flex gap-2.5 rounded-xl p-4 text-sm ${run.picked ? 'bg-emerald-50 text-emerald-900' : 'bg-red-50 text-red-900'}`} role="status">
            {run.picked ? <CheckCircle2 size={18} className="shrink-0" aria-hidden /> : <XCircle size={18} className="shrink-0" aria-hidden />}
            <div>
              <p className="font-semibold">{run.picked ? 'Correct.' : q.typed ? `Not quite — the answer is “${q.correctAnswer}”.` : 'Not quite.'}</p>
              {q.explanation && <p className="mt-0.5 opacity-90">{q.explanation}</p>}
            </div>
          </div>
        )}
      </div>

      {answered && (
        <button onClick={next} className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-5 py-2.5 font-medium text-white hover:bg-slate-700">
          {run.index + 1 >= run.questions.length ? 'See result' : 'Next question'} <ArrowRight size={15} aria-hidden />
        </button>
      )}
    </div>
  )
}

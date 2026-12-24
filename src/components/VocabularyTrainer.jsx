import { useMemo, useState } from 'react'
import { CheckCircle2, RotateCcw, Volume2 } from 'lucide-react'
import { LEVELS, shuffle, speakGerman, themes, vocabulary } from '../lib/data'
import { gradeCard, isDue, XP } from '../lib/store'

const SESSION_SIZE = 20
const GRADES = [
  { id: 'again', label: 'Again', hint: '10 min', classes: 'border-red-200 bg-red-50 text-red-800 hover:bg-red-100' },
  { id: 'hard', label: 'Hard', hint: '1 day', classes: 'border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100' },
  { id: 'good', label: 'Good', hint: 'grows', classes: 'border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100' },
  { id: 'easy', label: 'Easy', hint: 'grows fast', classes: 'border-sky-200 bg-sky-50 text-sky-900 hover:bg-sky-100' },
]

export default function VocabularyTrainer({ state, update, awardXp }) {
  const [level, setLevel] = useState('All')
  const [theme, setTheme] = useState('All')
  const [session, setSession] = useState(null)
  const [revealed, setRevealed] = useState(false)

  const pool = useMemo(
    () => vocabulary.filter((w) => (level === 'All' || w.level === level) && (theme === 'All' || w.theme === theme)),
    [level, theme],
  )
  const due = pool.filter((w) => state.cards[w.id] && isDue(state.cards[w.id]))
  const unseen = pool.filter((w) => !state.cards[w.id])

  function start() {
    const dueSorted = [...due].sort((a, b) => new Date(state.cards[a.id].due) - new Date(state.cards[b.id].due))
    const queue = [...dueSorted, ...shuffle(unseen)].slice(0, SESSION_SIZE)
    setSession({ queue, done: 0, again: 0 })
    setRevealed(false)
  }

  function grade(gradeId) {
    const word = session.queue[0]
    update((prev) => ({
      ...prev,
      cards: { ...prev.cards, [word.id]: gradeCard(prev.cards[word.id], gradeId) },
    }))
    awardXp(XP.review)
    const rest = session.queue.slice(1)
    const queue = gradeId === 'again' ? [...rest, word] : rest
    setSession({ queue, done: session.done + 1, again: session.again + (gradeId === 'again' ? 1 : 0) })
    setRevealed(false)
  }

  if (!session) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Vocabulary flashcards</h1>
        <p className="mt-1 text-slate-600">
          Recall the meaning, reveal the answer, then grade yourself honestly. Cards you know
          return after longer gaps; cards you miss come back sooner.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Level</span>
            <select value={level} onChange={(e) => setLevel(e.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5">
              <option>All</option>
              {LEVELS.map((l) => <option key={l}>{l}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Theme</span>
            <select value={theme} onChange={(e) => setTheme(e.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5">
              <option>All</option>
              {themes.map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
        </div>

        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-slate-700">
            <strong>{due.length}</strong> due for review · <strong>{unseen.length}</strong> new ·{' '}
            <strong>{pool.length}</strong> in this selection
          </p>
          <button
            onClick={start}
            disabled={due.length + unseen.length === 0}
            className="mt-4 rounded-lg bg-slate-900 px-5 py-2.5 font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Start session (up to {SESSION_SIZE} cards)
          </button>
          {due.length + unseen.length === 0 && (
            <p className="mt-3 text-sm text-slate-500">Everything here is scheduled for later. Try another level or theme.</p>
          )}
        </div>
      </div>
    )
  }

  if (session.queue.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-16 text-center">
        <CheckCircle2 size={44} className="mx-auto text-emerald-600" aria-hidden />
        <h1 className="mt-4 text-2xl font-bold text-slate-900">Session complete</h1>
        <p className="mt-2 text-slate-600">
          You reviewed {session.done} {session.done === 1 ? 'card' : 'cards'}
          {session.again > 0 && ` and marked ${session.again} to repeat soon`}. Earned {session.done * XP.review} XP.
        </p>
        <button onClick={() => setSession(null)} className="mt-6 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 font-medium text-white hover:bg-slate-700">
          <RotateCcw size={16} aria-hidden /> Back to deck
        </button>
      </div>
    )
  }

  const word = session.queue[0]
  const total = session.done + session.queue.length

  return (
    <div className="mx-auto max-w-3xl px-5 py-8">
      <div className="flex items-center justify-between text-sm text-slate-500">
        <span>Card {session.done + 1} of {total}</span>
        <button onClick={() => setSession(null)} className="font-medium text-slate-700 hover:underline">End session</button>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full bg-amber-500 transition-all" style={{ width: `${(session.done / total) * 100}%` }} />
      </div>

      <div className="mt-6 rounded-3xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">{word.level} · {word.theme}</p>
        <div className="mt-4 flex items-center justify-center gap-3">
          <h2 className="text-4xl font-bold tracking-tight text-slate-900">{word.german}</h2>
          <button
            onClick={() => speakGerman(word.german)}
            aria-label={`Hear ${word.german} pronounced`}
            className="rounded-full border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50"
          >
            <Volume2 size={18} aria-hidden />
          </button>
        </div>

        {revealed ? (
          <div className="mt-6">
            <p className="text-xl text-slate-800">{word.english}</p>
            {state.showHinglish && word.hinglish && <p className="mt-1 text-slate-500">{word.hinglish}</p>}
            {word.example && (
              <p className="mx-auto mt-5 max-w-md rounded-xl bg-slate-50 px-4 py-3 text-slate-700">
                {word.example}
                <button onClick={() => speakGerman(word.example)} aria-label="Hear the example sentence" className="ml-2 align-middle text-slate-500 hover:text-slate-800">
                  <Volume2 size={15} aria-hidden />
                </button>
              </p>
            )}
          </div>
        ) : (
          <button onClick={() => setRevealed(true)} className="mt-8 rounded-lg bg-slate-900 px-6 py-3 font-medium text-white hover:bg-slate-700">
            Show answer
          </button>
        )}
      </div>

      {revealed && (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {GRADES.map((g) => (
            <button key={g.id} onClick={() => grade(g.id)} className={`rounded-xl border px-4 py-3 font-medium ${g.classes}`}>
              {g.label}
              <span className="block text-xs font-normal opacity-70">{g.hint}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

import { useState } from 'react'
import { ArrowLeft, ArrowRight, CheckCircle2, Circle, Volume2 } from 'lucide-react'
import { LEVELS, LEVEL_NAMES, lessonsByLevel, speakGerman } from '../lib/data'
import { todayKey, XP } from '../lib/store'

export default function LessonViewer({ state, update, awardXp }) {
  const [level, setLevel] = useState(state.level || 'A1')
  const [openId, setOpenId] = useState(null)
  const lessons = lessonsByLevel[level]
  const openIndex = lessons.findIndex((l) => l.id === openId)
  const lesson = openIndex >= 0 ? lessons[openIndex] : null

  function markComplete(id) {
    if (state.completedLessons[id]) return
    update((prev) => ({ ...prev, completedLessons: { ...prev.completedLessons, [id]: todayKey() } }))
    awardXp(XP.lesson)
  }

  if (lesson) {
    const done = Boolean(state.completedLessons[lesson.id])
    return (
      <article className="mx-auto max-w-3xl px-5 py-8">
        <button onClick={() => setOpenId(null)} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900">
          <ArrowLeft size={15} aria-hidden /> {level} lessons
        </button>
        <p className="mt-5 text-xs font-semibold uppercase tracking-widest text-slate-400">{level} · {lesson.module}</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">{lesson.title}</h1>

        {lesson.german && (
          <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-5">
            <div className="flex items-start justify-between gap-3">
              <p className="text-lg font-semibold text-slate-900">{lesson.german}</p>
              <button onClick={() => speakGerman(lesson.german)} aria-label="Hear it pronounced" className="rounded-full border border-amber-300 bg-white p-2 text-slate-600 hover:bg-amber-100">
                <Volume2 size={16} aria-hidden />
              </button>
            </div>
            {lesson.english && <p className="mt-1 text-slate-700">{lesson.english}</p>}
            {state.showHinglish && lesson.hinglish && <p className="mt-0.5 text-slate-500">{lesson.hinglish}</p>}
          </div>
        )}

        {lesson.explanation && <p className="mt-5 leading-relaxed text-slate-700">{lesson.explanation}</p>}
        {state.showHinglish && lesson.hinglishExplanation && (
          <p className="mt-2 leading-relaxed text-slate-500">{lesson.hinglishExplanation}</p>
        )}

        {Array.isArray(lesson.rules) && lesson.rules.length > 0 && (
          <section className="mt-6">
            <h2 className="font-semibold text-slate-900">Rules</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-slate-700">
              {lesson.rules.map((rule, i) => <li key={i}>{rule}</li>)}
            </ul>
          </section>
        )}

        {Array.isArray(lesson.examples) && lesson.examples.length > 0 && (
          <section className="mt-6">
            <h2 className="font-semibold text-slate-900">Examples</h2>
            <ul className="mt-3 space-y-3">
              {lesson.examples.map((ex, i) => (
                <li key={i} className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-medium text-slate-900">{ex.german}</p>
                    <button onClick={() => speakGerman(ex.german)} aria-label="Hear the example" className="text-slate-400 hover:text-slate-700">
                      <Volume2 size={15} aria-hidden />
                    </button>
                  </div>
                  {ex.english && <p className="mt-0.5 text-sm text-slate-600">{ex.english}</p>}
                  {state.showHinglish && ex.hinglish && <p className="text-sm text-slate-400">{ex.hinglish}</p>}
                </li>
              ))}
            </ul>
          </section>
        )}

        {Array.isArray(lesson.commonMistakes) && lesson.commonMistakes.length > 0 && (
          <section className="mt-6 rounded-2xl border border-red-100 bg-red-50 p-5">
            <h2 className="font-semibold text-red-900">Common mistakes</h2>
            <ul className="mt-2 space-y-2 text-sm text-red-900/80">
              {lesson.commonMistakes.map((m, i) => (
                <li key={i}><span className="font-medium">{m.mistake}</span>{m.correction && <> — {m.correction}</>}</li>
              ))}
            </ul>
          </section>
        )}

        <ExtraFields lesson={lesson} />

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5">
          <button
            onClick={() => markComplete(lesson.id)}
            disabled={done}
            className={`inline-flex items-center gap-2 rounded-lg px-5 py-2.5 font-medium ${done ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-900 text-white hover:bg-slate-700'}`}
          >
            <CheckCircle2 size={17} aria-hidden />
            {done ? 'Completed' : `Mark complete (+${XP.lesson} XP)`}
          </button>
          {openIndex < lessons.length - 1 && (
            <button onClick={() => setOpenId(lessons[openIndex + 1].id)} className="inline-flex items-center gap-1.5 font-medium text-slate-700 hover:text-slate-900">
              Next lesson <ArrowRight size={15} aria-hidden />
            </button>
          )}
        </div>
      </article>
    )
  }

  return (
    <div className="mx-auto max-w-4xl px-5 py-8">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">Lessons</h1>
      <p className="mt-1 text-slate-600">Short grammar and usage lessons with English{state.showHinglish ? ' and Hinglish' : ''} explanations. Every level is open — study in any order.</p>

      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="CEFR level">
        {LEVELS.map((l) => {
          const doneCount = lessonsByLevel[l].filter((x) => state.completedLessons[x.id]).length
          return (
            <button
              key={l}
              role="tab"
              aria-selected={level === l}
              onClick={() => setLevel(l)}
              className={`rounded-full px-4 py-2 text-sm font-medium ${level === l ? 'bg-slate-900 text-white' : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'}`}
            >
              {l} · {doneCount}/{lessonsByLevel[l].length}
            </button>
          )
        })}
      </div>
      <p className="mt-3 text-sm text-slate-500">{level} — {LEVEL_NAMES[level]}</p>

      <ul className="mt-4 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
        {lessons.map((l) => {
          const done = Boolean(state.completedLessons[l.id])
          return (
            <li key={l.id}>
              <button onClick={() => setOpenId(l.id)} className="flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-slate-50">
                {done
                  ? <CheckCircle2 size={20} className="shrink-0 text-emerald-600" aria-label="Completed" />
                  : <Circle size={20} className="shrink-0 text-slate-300" aria-label="Not completed" />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-slate-900">{l.title}</span>
                  <span className="block text-sm text-slate-500">{l.module}</span>
                </span>
                <ArrowRight size={16} className="shrink-0 text-slate-400" aria-hidden />
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** Render any remaining structured fields a lesson may carry (tables, verb lists…). */
function ExtraFields({ lesson }) {
  const skip = new Set(['id', 'title', 'level', 'module', 'german', 'english', 'hinglish', 'explanation', 'hinglishExplanation', 'rules', 'examples', 'commonMistakes'])
  const entries = Object.entries(lesson).filter(([k, v]) => !skip.has(k) && v != null && v !== '')
  if (!entries.length) return null
  return (
    <>
      {entries.map(([key, value]) => (
        <section key={key} className="mt-6">
          <h2 className="font-semibold capitalize text-slate-900">{key.replace(/([A-Z])/g, ' $1')}</h2>
          <div className="mt-2 text-slate-700">
            <Value value={value} />
          </div>
        </section>
      ))}
    </>
  )
}

function Value({ value }) {
  if (typeof value === 'string') return <p className="leading-relaxed">{value}</p>
  if (Array.isArray(value)) {
    return (
      <ul className="list-disc space-y-1.5 pl-5">
        {value.map((item, i) => <li key={i}><Value value={item} /></li>)}
      </ul>
    )
  }
  if (typeof value === 'object') {
    return (
      <dl className="space-y-1.5">
        {Object.entries(value).map(([k, v]) => (
          <div key={k} className="flex gap-2">
            <dt className="font-medium text-slate-900">{k}:</dt>
            <dd><Value value={v} /></dd>
          </div>
        ))}
      </dl>
    )
  }
  return <span>{String(value)}</span>
}

import { ArrowRight, BookOpen, Brain, Flame, Layers, Target, Trophy } from 'lucide-react'
import { allLessons, stats, vocabulary } from '../lib/data'
import { currentStreak, isDue, isMastered, todayKey } from '../lib/store'

export default function Dashboard({ state, go }) {
  const dueCount = vocabulary.filter((w) => state.cards[w.id] && isDue(state.cards[w.id])).length
  const newCount = vocabulary.filter((w) => !state.cards[w.id]).length
  const mastered = vocabulary.filter((w) => isMastered(state.cards[w.id])).length
  const lessonsDone = Object.keys(state.completedLessons).length
  const nextLesson = allLessons.find((l) => !state.completedLessons[l.id])
  const xpToday = state.activity[todayKey()] || 0
  const goalPct = Math.min(100, Math.round((xpToday / state.dailyGoal) * 100))
  const streak = currentStreak(state.activity)

  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (6 - i))
    return { label: 'SMTWTFS'[d.getDay()], xp: state.activity[todayKey(d)] || 0 }
  })
  const weekMax = Math.max(state.dailyGoal, ...week.map((d) => d.xp))

  return (
    <div className="mx-auto max-w-5xl px-5 py-8">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {state.name ? `Hallo, ${state.name}` : 'Hallo!'}
        </h1>
        <p className="mt-1 text-slate-600">
          {dueCount > 0
            ? `${dueCount} ${dueCount === 1 ? 'card is' : 'cards are'} due for review. A short session keeps them in memory.`
            : 'Nothing is due right now. Learn a few new words or continue your lessons.'}
        </p>
      </header>

      <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Your progress">
        <Stat icon={Flame} label="Day streak" value={streak} sub={streak ? 'Keep it going' : 'Study today to start'} />
        <Stat icon={Target} label="XP today" value={`${xpToday} / ${state.dailyGoal}`} sub={`${goalPct}% of daily goal`} />
        <Stat icon={Layers} label="Words mastered" value={mastered} sub={`of ${stats.words} in the deck`} />
        <Stat icon={BookOpen} label="Lessons done" value={`${lessonsDone} / ${stats.lessons}`} sub="across A1–C2" />
      </section>

      <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Daily goal</h2>
          <span className="text-sm text-slate-500">{xpToday} XP</span>
        </div>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={goalPct} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-amber-500 transition-all" style={{ width: `${goalPct}%` }} />
        </div>
        <div className="mt-5 flex items-end justify-between gap-2" aria-label="Last 7 days">
          {week.map((day, i) => (
            <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
              <div className="flex h-16 w-full items-end rounded-md bg-slate-50">
                <div
                  className={`w-full rounded-md ${day.xp >= state.dailyGoal ? 'bg-emerald-500' : 'bg-amber-400'}`}
                  style={{ height: `${Math.max(4, (day.xp / weekMax) * 100)}%` }}
                  title={`${day.xp} XP`}
                />
              </div>
              <span className="text-xs text-slate-500">{day.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-4 grid gap-4 md:grid-cols-3">
        <Action
          icon={Brain}
          title={dueCount > 0 ? `Review ${dueCount} due cards` : 'Learn new words'}
          text={dueCount > 0 ? 'Spaced repetition, graded by you.' : `${newCount} words you have not seen yet.`}
          cta="Start flashcards"
          onClick={() => go('vocabulary')}
        />
        <Action
          icon={BookOpen}
          title={nextLesson ? `Next: ${nextLesson.title}` : 'All lessons complete'}
          text={nextLesson ? `${nextLesson.level} · ${nextLesson.module}` : 'Revisit any lesson any time.'}
          cta="Open lessons"
          onClick={() => go('lessons')}
        />
        <Action
          icon={Trophy}
          title="Test yourself"
          text="Curated quizzes plus a vocabulary challenge built from your deck."
          cta="Take a quiz"
          onClick={() => go('quiz')}
        />
      </section>

      <p className="mt-6 text-sm text-slate-500">
        Deutsch Meister contains {stats.words} vocabulary cards, {stats.lessons} lessons,{' '}
        {stats.quizQuestions} curated quiz questions, {stats.cultureCards} culture notes and{' '}
        {stats.interviewQuestions} interview questions — all stored in this app, with your
        progress saved only in your browser.
      </p>
    </div>
  )
}

function Stat({ icon: Icon, label, value, sub }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center gap-2 text-slate-500">
        <Icon size={17} aria-hidden />
        <span className="text-sm font-medium">{label}</span>
      </div>
      <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
      <p className="mt-1 text-sm text-slate-500">{sub}</p>
    </div>
  )
}

function Action({ icon: Icon, title, text, cta, onClick }) {
  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5">
      <Icon size={22} className="text-slate-700" aria-hidden />
      <h2 className="mt-3 font-semibold text-slate-900">{title}</h2>
      <p className="mt-1 flex-1 text-sm text-slate-600">{text}</p>
      <button
        onClick={onClick}
        className="mt-4 inline-flex items-center gap-1.5 self-start rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
      >
        {cta} <ArrowRight size={15} aria-hidden />
      </button>
    </div>
  )
}

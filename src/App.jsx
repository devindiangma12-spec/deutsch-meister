import { useState } from 'react'
import { BookOpen, Brain, Compass, Flame, Home, Settings, Trophy } from 'lucide-react'
import Dashboard from './components/Dashboard'
import LessonViewer from './components/LessonViewer'
import VocabularyTrainer from './components/VocabularyTrainer'
import QuizEngine from './components/QuizEngine'
import Explore from './components/Explore'
import SettingsPanel from './components/SettingsPanel'
import { useProgress, currentStreak, todayKey } from './lib/store'

const NAV = [
  { id: 'dashboard', label: 'Home', icon: Home },
  { id: 'lessons', label: 'Lessons', icon: BookOpen },
  { id: 'vocabulary', label: 'Flashcards', icon: Brain },
  { id: 'quiz', label: 'Quizzes', icon: Trophy },
  { id: 'explore', label: 'Explore', icon: Compass },
  { id: 'settings', label: 'Settings', icon: Settings },
]

export default function App() {
  const [page, setPage] = useState('dashboard')
  const { state, update, awardXp, reset, replace } = useProgress()
  const streak = currentStreak(state.activity)
  const xpToday = state.activity[todayKey()] || 0

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
          <button onClick={() => setPage('dashboard')} className="flex items-center gap-2.5 text-left">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-base font-bold text-amber-400" aria-hidden>ß</span>
            <span>
              <span className="block font-bold leading-tight tracking-tight">Deutsch Meister</span>
              <span className="block text-xs leading-tight text-slate-500">German, step by step</span>
            </span>
          </button>
          <div className="flex items-center gap-4 text-sm">
            <span className="hidden items-center gap-1.5 text-slate-600 sm:flex" title="Day streak">
              <Flame size={16} className={streak ? 'text-amber-500' : 'text-slate-300'} aria-hidden />
              {streak}
            </span>
            <span className="rounded-full bg-amber-100 px-3 py-1 font-semibold text-amber-900" title="XP earned today">
              {xpToday} XP today
            </span>
            <span className="hidden rounded-full border border-slate-200 px-3 py-1 font-medium text-slate-600 md:block">
              {state.level}
            </span>
          </div>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-3 pb-2" aria-label="Main">
          {NAV.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setPage(id)}
              aria-current={page === id ? 'page' : undefined}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium ${
                page === id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon size={15} aria-hidden /> {label}
            </button>
          ))}
        </nav>
      </header>

      <main>
        {page === 'dashboard' && <Dashboard state={state} go={setPage} />}
        {page === 'lessons' && <LessonViewer state={state} update={update} awardXp={awardXp} />}
        {page === 'vocabulary' && <VocabularyTrainer state={state} update={update} awardXp={awardXp} />}
        {page === 'quiz' && <QuizEngine state={state} update={update} awardXp={awardXp} />}
        {page === 'explore' && <Explore state={state} update={update} />}
        {page === 'settings' && <SettingsPanel state={state} update={update} reset={reset} replace={replace} />}
      </main>

      <footer className="border-t border-slate-200 py-6">
        <p className="mx-auto max-w-6xl px-5 text-sm text-slate-500">
          Deutsch Meister — a free, open-source German learning app. Your progress never leaves this browser.
        </p>
      </footer>
    </div>
  )
}

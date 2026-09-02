import { useState, useEffect } from 'react'
import { Flame, BookOpen, Award, Calendar, ArrowRight, Globe, Briefcase } from 'lucide-react'
import ProgressBar from './ProgressBar'

export default function Dashboard({ currentLevel, setCurrentPage, userProgress }) {
  const [stats, setStats] = useState({
    streak: 0,
    wordsLearned: 0,
    lessonsCompleted: 0,
  })
  const [todayTip, setTodayTip] = useState('')
  const [nextLesson, setNextLesson] = useState(null)

  const cultureTips = [
    "German punctuality is legendary—Fünf Minuten später (5 minutes late) is considered unacceptable! Arrive at least on time, ideally 5 minutes early.",
    "The 'Sie' vs 'du' distinction is crucial. Always use 'Sie' until invited to switch to 'du'. It's a formal boundary.",
    "Gemütlichkeit—a uniquely German concept meaning cozy warmth. Germans value lingering conversations with good beer and company.",
    "German bread culture is no joke! There are over 1,300 varieties. Each region has its favorites.",
    "Direct communication isn't rudeness—it's respect. Germans value honesty and straightforwardness in conversations.",
    "Recycling ('Mülltrennung') is serious business. Wrong sorting can result in your trash not being picked up!",
    "Beer is culture, not just a drink. Say 'Prost!' and always maintain eye contact when clinking glasses.",
    "Germans take their weekly Frühstück (breakfast) seriously, especially on Sundays with family and friends."
  ]

  useEffect(() => {
    // Set random daily tip
    const today = new Date().toDateString()
    const savedTip = localStorage.getItem('todayTip')
    const savedTipDate = localStorage.getItem('tipDate')

    if (savedTipDate !== today) {
      const randomTip = cultureTips[Math.floor(Math.random() * cultureTips.length)]
      setTodayTip(randomTip)
      localStorage.setItem('todayTip', randomTip)
      localStorage.setItem('tipDate', today)
    } else {
      setTodayTip(savedTip)
    }

    // Calculate streak (simplified)
    const lastVisit = localStorage.getItem('lastVisit')
    const today_timestamp = new Date().toDateString()
    if (lastVisit !== today_timestamp) {
      setStats(prev => ({
        ...prev,
        streak: (parseInt(localStorage.getItem('streak')) || 0) + 1
      }))
      localStorage.setItem('lastVisit', today_timestamp)
    } else {
      setStats(prev => ({
        ...prev,
        streak: parseInt(localStorage.getItem('streak')) || 0
      }))
    }
    localStorage.setItem('streak', stats.streak)

    // Count completed lessons and words
    const completed = Object.values(userProgress).reduce((acc, level) => {
      if (typeof level === 'object') {
        return acc + Object.values(level).reduce((a, module) => {
          if (typeof module === 'object') {
            return a + Object.values(module).filter(v => v === true).length
          }
          return a + (module === true ? 1 : 0)
        }, 0)
      }
      return acc + (level === true ? 1 : 0)
    }, 0)
    
    setStats(prev => ({
      ...prev,
      lessonsCompleted: completed,
      wordsLearned: completed * 5 // Estimate 5 words per lesson
    }))
  }, [userProgress])

  return (
    <div className="dashboard-page p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-2">
          Welcome back to Deutsch Meister! 🎉
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Keep learning German and unlock new levels!
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-gradient-to-br from-orange-400 to-orange-500 text-white p-6 rounded-lg shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm opacity-90">Streak 🔥</p>
              <p className="text-3xl font-bold">{stats.streak}</p>
              <p className="text-xs opacity-75 mt-1">days</p>
            </div>
            <Flame size={32} className="opacity-80" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-blue-400 to-blue-500 text-white p-6 rounded-lg shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm opacity-90">Words Learned</p>
              <p className="text-3xl font-bold">{stats.wordsLearned}</p>
              <p className="text-xs opacity-75 mt-1">vocabulary</p>
            </div>
            <BookOpen size={32} className="opacity-80" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-400 to-purple-500 text-white p-6 rounded-lg shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm opacity-90">Lessons Done</p>
              <p className="text-3xl font-bold">{stats.lessonsCompleted}</p>
              <p className="text-xs opacity-75 mt-1">completed</p>
            </div>
            <Award size={32} className="opacity-80" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-pink-400 to-pink-500 text-white p-6 rounded-lg shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm opacity-90">Level</p>
              <p className="text-3xl font-bold">{currentLevel || 'A1'}</p>
              <p className="text-xs opacity-75 mt-1">progress</p>
            </div>
            <Calendar size={32} className="opacity-80" />
          </div>
        </div>
      </div>

      {/* Level Progress */}
      <ProgressBar currentLevel={currentLevel} />

      {/* Today's Tip */}
      <div className="bg-gradient-to-r from-accent/10 to-secondary/10 border-l-4 border-accent
        dark:bg-gray-800 dark:border-opacity-50 p-6 rounded-lg mb-8">
        <h3 className="font-bold text-lg text-gray-900 dark:text-white mb-2">💡 Culture Tip of the Day</h3>
        <p className="text-gray-700 dark:text-gray-300">{todayTip}</p>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <button
          onClick={() => setCurrentPage('lessons')}
          className="bg-gradient-to-br from-blue-500 to-blue-600 hover:shadow-lg
            text-white p-6 rounded-lg transition-all font-semibold"
        >
          📚 Continue Lessons
        </button>
        <button
          onClick={() => setCurrentPage('vocabulary')}
          className="bg-gradient-to-br from-green-500 to-green-600 hover:shadow-lg
            text-white p-6 rounded-lg transition-all font-semibold"
        >
          🎴 Flashcards
        </button>
        <button
          onClick={() => setCurrentPage('quiz')}
          className="bg-gradient-to-br from-purple-500 to-purple-600 hover:shadow-lg
            text-white p-6 rounded-lg transition-all font-semibold"
        >
          ✍️ Take Quiz
        </button>
      </div>

      <section className="mt-8 grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-4">
        <div className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-5">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <p className="text-sm font-semibold text-primary uppercase tracking-wide">Next up</p>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mt-1">Build today&apos;s momentum</h2>
            </div>
            <BookOpen className="text-primary shrink-0" size={24} />
          </div>
          <div className="space-y-3">
            {[
              ['lessons', 'Continue your lesson', 'Learn one focused grammar concept.'],
              ['vocabulary', 'Review flashcards', 'Strengthen five familiar words.'],
              ['quiz', 'Check your progress', 'Finish with a short level quiz.'],
            ].map(([page, title, description], index) => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className="w-full flex items-center gap-3 text-left p-3 bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 hover:border-primary transition-colors"
              >
                <span className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-bold">{index + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-gray-900 dark:text-white">{title}</span>
                  <span className="block text-sm text-gray-600 dark:text-gray-300">{description}</span>
                </span>
                <ArrowRight size={18} className="text-gray-400 shrink-0" />
              </button>
            ))}
          </div>
        </div>

        <div className="bg-primary text-white rounded-lg p-5 flex flex-col justify-between gap-5">
          <div>
            <p className="text-sm font-semibold text-white/70 uppercase tracking-wide">Explore more</p>
            <h2 className="text-xl font-bold mt-1">Learn beyond the lesson</h2>
            <p className="text-sm text-white/80 mt-2">Practice real-world German with culture notes and interview prompts.</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button onClick={() => setCurrentPage('culture')} className="flex items-center justify-center gap-2 bg-white/15 hover:bg-white/25 rounded-lg p-3 text-sm font-semibold transition-colors">
              <Globe size={18} /> Culture
            </button>
            <button onClick={() => setCurrentPage('interview')} className="flex items-center justify-center gap-2 bg-white/15 hover:bg-white/25 rounded-lg p-3 text-sm font-semibold transition-colors">
              <Briefcase size={18} /> Interview
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}

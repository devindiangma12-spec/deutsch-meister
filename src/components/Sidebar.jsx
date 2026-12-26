import { Menu, BookOpen, Mic, Brain, Briefcase, Globe, Settings, Moon, Sun, X, Lock, Trophy, LogOut } from 'lucide-react'
import Icon from "@/components/Icon";
import { useState } from 'react'

export default function Sidebar({
  currentPage,
  setCurrentPage,
  currentLevel,
  setCurrentLevel,
  toggleDarkMode,
  setShowSettings,
  darkMode,
  unlockedLevels = ['A1'],
  onChallengeLevel = () => {},
  allLevels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'],
  userName = 'Learner',
  onLogout = () => {},
  syncLoading = false
}) {
  const [isOpen, setIsOpen] = useState(false)

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: BookOpen },
    { id: 'lessons', label: 'Lessons', icon: BookOpen },
    { id: 'vocabulary', label: 'Vocabulary', icon: Brain },
    { id: 'quiz', label: 'Quiz', icon: Mic },
    { id: 'interview', label: 'Interview Prep', icon: Briefcase },
    { id: 'culture', label: 'Culture', icon: Globe },
  ]

  return (
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
      >
        {isOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      <aside className={`
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        lg:translate-x-0
        fixed lg:static
        w-64 h-screen flex flex-col shrink-0
        bg-gradient-to-b from-primary to-primary/80
        text-white
        shadow-lg
        transition-transform duration-300
        overflow-y-auto
        z-40
      `}>
        <div className="p-6 border-b border-white/20">
          <h1 className="text-3xl font-bold"><Icon name="flag-de" /> Deutsch</h1>
          <p className="text-sm text-white/80">Meister</p>
          <p className="text-xs text-white/60 mt-2"> {userName}</p>
          {syncLoading && (
            <p className="text-xs text-yellow-200 mt-1"> Syncing...</p>
          )}
        </div>

        {/* Level Selector */}
        <div className="px-6 py-4 border-t border-white/20">
          <h3 className="text-xs font-semibold text-white/70 mb-3 uppercase">Your Level</h3>
          <div className="grid grid-cols-3 gap-2 mb-4">
            {allLevels.map(level => {
              const isUnlocked = unlockedLevels.includes(level)
              const isCurrentLevel = currentLevel === level

              return (
                <button
                  key={level}
                  onClick={() => {
                    if (isUnlocked) {
                      setCurrentLevel(level)
                      setIsOpen(false)
                    } else {
                      onChallengeLevel(level)
                    }
                  }}
                  className={`
                    py-2 px-3 rounded font-semibold text-sm transition-all relative
                    ${isCurrentLevel
                      ? 'bg-white text-primary shadow-lg scale-105'
                      : isUnlocked
                        ? 'bg-white/20 hover:bg-white/30 text-white'
                        : 'bg-white/10 text-white/50 cursor-not-allowed'
                    }
                  `}
                >
                  {level}
                  {!isUnlocked && (
                    <Lock size={12} className="absolute top-0 right-0" />
                  )}
                </button>
              )
            })}
          </div>

          {/* Challenge Next Level */}
          {currentLevel !== allLevels[allLevels.length - 1] && (
            <button
              onClick={() => {
                const nextLevelIndex = allLevels.indexOf(currentLevel) + 1
                const nextLevel = allLevels[nextLevelIndex]
                if (!unlockedLevels.includes(nextLevel)) {
                  onChallengeLevel(nextLevel)
                }
              }}
              className="w-full mt-3 bg-yellow-400 hover:bg-yellow-500 text-yellow-900 font-bold                py-2 px-3 rounded-lg text-xs transition-all flex items-center justify-center gap-2"            >
              <Trophy size={14} />
              Challenge Next Level
            </button>
          )}
        </div>

        {/* Navigation Menu */}
        <nav className="px-4 py-6 space-y-2">
          {menuItems.map(item => {
            const ItemIcon = item.icon
            return (
              <button
                key={item.id}
                onClick={() => {
                  setCurrentPage(item.id)
                  setIsOpen(false)
                }}
                className={`
                  w-full flex items-center gap-3 px-4 py-3 rounded-lg
                  transition-all font-medium
                  ${currentPage === item.id
                    ? 'bg-white text-primary shadow-lg'
                    : 'hover:bg-white/20 text-white'
                  }
                `}
              >
                <ItemIcon size={20} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>

        {/* Settings & Theme Toggle */}
        <div className="mt-auto p-4 space-y-2 border-t border-white/20">
          <button
            onClick={() => {
              toggleDarkMode()
              setIsOpen(false)
            }}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg              hover:bg-white/20 text-white transition-all font-medium"          >
            {darkMode ? <Sun size={20} /> : <Moon size={20} />}
            <span>{darkMode ? 'Light' : 'Dark'} Mode</span>
          </button>
          <button
            onClick={() => {
              setShowSettings(true)
              setIsOpen(false)
            }}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg              hover:bg-white/20 text-white transition-all font-medium"          >
            <Settings size={20} />
            <span>Settings</span>
          </button>
          <button
            onClick={() => {
              onLogout()
              setIsOpen(false)
            }}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg              hover:bg-red-500/20 text-red-200 transition-all font-medium"          >
            <LogOut size={20} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 lg:hidden z-30"
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  )
}

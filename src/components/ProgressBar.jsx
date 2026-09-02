import { Lock } from 'lucide-react'

export default function ProgressBar({ currentLevel }) {
  const levels = [
    { level: 'A1', description: 'Beginner', color: 'from-red-400 to-red-500' },
    { level: 'A2', description: 'Elementary', color: 'from-orange-400 to-orange-500' },
    { level: 'B1', description: 'Intermediate', color: 'from-yellow-400 to-yellow-500' },
    { level: 'B2', description: 'Upper Intermediate', color: 'from-green-400 to-green-500' },
    { level: 'C1', description: 'Advanced', color: 'from-blue-400 to-blue-500' },
    { level: 'C2', description: 'Mastery', color: 'from-purple-400 to-purple-500' }
  ]

  const currentIndex = levels.findIndex(l => l.level === currentLevel)
  const progress = ((currentIndex + 1) / levels.length) * 100

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg p-6 mb-8 shadow-sm">
      <h3 className="font-bold text-lg text-gray-900 dark:text-white mb-4">Your CEFR Path</h3>
      
      {/* Main Progress Bar */}
      <div className="mb-6">
        <div className="flex justify-between mb-2">
          <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
            Overall Progress
          </span>
          <span className="text-sm font-bold text-primary">{progress.toFixed(0)}%</span>
        </div>
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
          <div
            className="bg-gradient-to-r from-primary to-secondary h-3 rounded-full transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Level Badges */}
      <div className="grid grid-cols-6 gap-2">
        {levels.map((item, index) => {
          const isUnlocked = index <= currentIndex
          const isCurrent = item.level === currentLevel
          
          return (
            <div key={item.level} className="flex flex-col items-center">
              <div className={`
                w-12 h-12 rounded-lg flex items-center justify-center font-bold
                text-white mb-2 transition-all
                ${isCurrent 
                  ? `bg-gradient-to-br ${item.color} scale-110 shadow-lg` 
                  : isUnlocked 
                  ? `bg-gradient-to-br ${item.color} opacity-70` 
                  : 'bg-gray-300 dark:bg-gray-600 opacity-50'
                }
              `}>
                {isUnlocked ? item.level : <Lock size={20} />}
              </div>
              <p className="text-xs text-center font-semibold text-gray-700 dark:text-gray-300">
                {item.level}
              </p>
              <p className="text-xs text-center text-gray-500 dark:text-gray-400">
                {item.description}
              </p>
            </div>
          )
        })}
      </div>

      <p className="text-xs text-gray-500 dark:text-gray-400 mt-4 text-center">
        📍 You are at {currentLevel} level. Complete lessons to unlock the next level!
      </p>
    </div>
  )
}

import { X, Copy, Check } from 'lucide-react'
import { useState } from 'react'

export default function SettingsPanel({
  darkMode,
  toggleDarkMode,
  apiKey,
  setApiKey,
  setShowSettings,
  unlockedLevels = ['A1'],
  allLevels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'],
  onChallengeLevel = () => {},
  onResetPlacement = () => {},
  userName = 'Learner'
}) {
  const [copied, setCopied] = useState(false)
  const [tempApiKey, setTempApiKey] = useState(apiKey)

  const handleCopyKey = () => {
    navigator.clipboard.writeText(tempApiKey)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleSaveApiKey = () => {
    setApiKey(tempApiKey)
    localStorage.setItem('apiKey', tempApiKey)
    alert('API Key saved! The AI tutor panel will now be available.')
  }

  const handleClearData = () => {
    if (window.confirm('Are you sure? This will delete all your progress data. This cannot be undone.')) {
      localStorage.clear()
      alert('All data cleared. Please refresh the page.')
    }
  }

  return (
    <div className="min-h-screen bg-white dark:bg-gray-900 p-8">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 dark:text-white">
              ⚙️ Settings
            </h1>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
              👤 {userName}
            </p>
          </div>
          <button
            onClick={() => setShowSettings(false)}
            className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <X size={24} className="text-gray-900 dark:text-white" />
          </button>
        </div>

        {/* Theme Settings */}
        <section className="bg-gray-50 dark:bg-gray-800 rounded-lg p-6 mb-6">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            🎨 Theme
          </h2>
          <div className="flex items-center justify-between">
            <label htmlFor="darkMode" className="text-gray-700 dark:text-gray-300 font-semibold">
              {darkMode ? '🌙 Dark Mode' : '☀️ Light Mode'}
            </label>
            <button
              onClick={toggleDarkMode}
              className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors
                ${darkMode ? 'bg-blue-600' : 'bg-gray-300'}
              `}
            >
              <span
                className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform
                  ${darkMode ? 'translate-x-7' : 'translate-x-1'}
                `}
              />
            </button>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
            Toggle between light and dark mode for comfortable learning
          </p>
        </section>

        {/* API Key Settings */}
        <section className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-6 mb-6 border border-blue-200 dark:border-blue-800">
          <h2 className="text-2xl font-bold text-blue-900 dark:text-blue-200 mb-4">
            🤖 AI Tutor Setup
          </h2>
          <p className="text-sm text-blue-800 dark:text-blue-300 mb-4">
            Add your own API key from Claude (Anthropic) or OpenAI to unlock AI-powered tutoring features!
            This is optional—the app works perfectly without it.
          </p>

          <div className="space-y-4">
            <div>
              <label htmlFor="apiKey" className="block text-sm font-semibold text-blue-900 dark:text-blue-200 mb-2">
                Anthropic Claude API Key (Optional)
              </label>
              <div className="flex gap-2">
                <input
                  type="password"
                  value={tempApiKey}
                  onChange={(e) => setTempApiKey(e.target.value)}
                  placeholder="sk-ant-..."
                  className="flex-1 px-4 py-2 border border-blue-300 dark:border-blue-700 rounded-lg
                    focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:text-white"
                />
                <button
                  onClick={handleCopyKey}
                  className="p-2 hover:bg-blue-200 dark:hover:bg-blue-800 rounded-lg transition-colors"
                >
                  {copied ? <Check size={20} /> : <Copy size={20} />}
                </button>
              </div>
              <p className="text-xs text-blue-700 dark:text-blue-400 mt-2">
                🔒 Your API key is stored locally in your browser only. Never shared.
              </p>
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleSaveApiKey}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg
                  transition-all"
              >
                💾 Save API Key
              </button>
              <button
                onClick={() => {
                  setTempApiKey('')
                  setApiKey('')
                  localStorage.removeItem('apiKey')
                }}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold py-2 px-4 rounded-lg
                  transition-all"
              >
                🗑️ Remove Key
              </button>
            </div>

            {tempApiKey && (
              <div className="bg-green-100 dark:bg-green-900/30 border border-green-400 dark:border-green-700 p-3 rounded text-sm text-green-800 dark:text-green-200">
                ✅ API Key is configured. AI tutor features will be available!
              </div>
            )}
          </div>

          <div className="mt-6 bg-blue-100 dark:bg-blue-900/50 p-4 rounded">
            <p className="text-sm font-semibold text-blue-900 dark:text-blue-200 mb-2">
              🎓 How to get an API key:
            </p>
            <ol className="text-sm text-blue-800 dark:text-blue-300 space-y-1 list-decimal list-inside">
              <li>
                <span className="font-semibold">Claude:</span> Visit{' '}
                <a
                  href="https://console.anthropic.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-blue-600"
                >
                  console.anthropic.com
                </a>
              </li>
              <li>
                <span className="font-semibold">OpenAI:</span> Visit{' '}
                <a
                  href="https://platform.openai.com/api-keys"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-blue-600"
                >
                  platform.openai.com/api-keys
                </a>
              </li>
              <li>Create a new key and paste it here (or continue without it!)</li>
            </ol>
          </div>
        </section>

        {/* Level Management Section */}
        <section className="bg-gray-50 dark:bg-gray-800 rounded-lg p-6 mb-6">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            📚 Level Management
          </h2>
          
          <div className="space-y-4">
            <div>
              <p className="text-sm text-gray-700 dark:text-gray-300 mb-3">
                <span className="font-semibold">Current Unlocked Levels:</span> {unlockedLevels.join(', ')}
              </p>
              <div className="grid grid-cols-3 gap-2 mb-4">
                {allLevels.map(level => {
                  const isUnlocked = unlockedLevels.includes(level)
                  return (
                    <button
                      key={level}
                      onClick={() => {
                        if (!isUnlocked) {
                          onChallengeLevel(level)
                          setShowSettings(false)
                        }
                      }}
                      className={`py-2 px-3 rounded font-semibold text-sm transition-all
                        ${isUnlocked
                          ? 'bg-green-100 dark:bg-green-900/30 text-green-900 dark:text-green-100 cursor-default'
                          : 'bg-blue-100 dark:bg-blue-900/30 text-blue-900 dark:text-blue-100 hover:bg-blue-200 dark:hover:bg-blue-900/50 cursor-pointer'
                        }
                      `}
                    >
                      {level}
                      {isUnlocked ? ' ✓' : ' 🔒'}
                    </button>
                  )
                })}
              </div>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                💡 Click on locked levels to take a challenge test and unlock them
              </p>
            </div>

            <button
              onClick={() => {
                onResetPlacement()
                setShowSettings(false)
              }}
              className="w-full bg-purple-100 hover:bg-purple-200 dark:bg-purple-900/30 dark:hover:bg-purple-900/50
                text-purple-900 dark:text-purple-200 font-bold py-2 px-4 rounded-lg transition-all"
            >
              🔄 Retake Placement Test
            </button>
          </div>
        </section>
        <section className="bg-gray-50 dark:bg-gray-800 rounded-lg p-6 mb-6">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            💾 Your Data
          </h2>
          <div className="space-y-4">
            <div className="bg-white dark:bg-gray-700 p-4 rounded border border-gray-200 dark:border-gray-600">
              <p className="text-sm text-gray-700 dark:text-gray-300 mb-2">
                <span className="font-semibold">✅ Your progress is saved locally</span> in your browser's
                storage. No cloud sync, completely private and offline-friendly.
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Storage limit: Usually ~5MB. Your data won't be lost unless you clear browser data.
              </p>
            </div>

            <button
              onClick={handleClearData}
              className="w-full bg-red-100 hover:bg-red-200 dark:bg-red-900/30 dark:hover:bg-red-900/50
                text-red-900 dark:text-red-200 font-bold py-2 px-4 rounded-lg transition-all border border-red-300 dark:border-red-700"
            >
              🗑️ Clear All Data & Reset Progress
            </button>
          </div>
        </section>

        {/* About */}
        <section className="bg-gray-50 dark:bg-gray-800 rounded-lg p-6">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            ℹ️ About Deutsch Meister
          </h2>
          <div className="space-y-3 text-gray-700 dark:text-gray-300 text-sm">
            <p>
              <span className="font-semibold">Version:</span> 1.0.0
            </p>
            <p>
              <span className="font-semibold">Purpose:</span> A free, self-contained German learning app that takes you from A1 to C2
            </p>
            <p>
              <span className="font-semibold">Technology:</span> React + Vite + Tailwind CSS
            </p>
            <p>
              <span className="font-semibold">Data Storage:</span> Browser localStorage only (no backend required)
            </p>
            <p>
              <span className="font-semibold">Features:</span>
            </p>
            <ul className="ml-4 space-y-1 list-disc list-inside">
              <li>6 CEFR levels (A1, A2, B1, B2, C1, C2)</li>
              <li>Lessons with grammar, vocabulary, and examples</li>
              <li>Spaced-repetition flashcard training</li>
              <li>Interactive quizzes with instant feedback</li>
              <li>German job interview prep</li>
              <li>Cultural learning module</li>
              <li>Optional AI tutor (with your own API key)</li>
              <li>Dark mode and offline support</li>
            </ul>
          </div>
        </section>

        {/* Close Button */}
        <div className="mt-8">
          <button
            onClick={() => setShowSettings(false)}
            className="w-full bg-primary hover:bg-primary/90 text-white font-bold py-3 px-6 rounded-lg
              transition-all"
          >
            ← Back to Learning
          </button>
        </div>
      </div>
    </div>
  )
}

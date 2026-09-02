import { useState, useEffect } from 'react'
import Sidebar from './components/Sidebar'
import Dashboard from './components/Dashboard'
import LessonViewer from './components/LessonViewer'
import VocabularyTrainer from './components/VocabularyTrainer'
import QuizEngine from './components/QuizEngine'
import InterviewPrep from './components/InterviewPrep'
import CultureHub from './components/CultureHub'
import SettingsPanel from './components/SettingsPanel'
import PlacementTest from './components/PlacementTest'
import LevelChallengeTest from './components/LevelChallengeTest'
import AuthPage from './components/AuthPage'
import './App.css'

const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [userEmail, setUserEmail] = useState('')
  const [userName, setUserName] = useState('')
  const [currentPage, setCurrentPage] = useState('dashboard')
  const [currentLevel, setCurrentLevel] = useState('A1')
  const [darkMode, setDarkMode] = useState(false)
  const [apiKey, setApiKey] = useState('')
  const [userProgress, setUserProgress] = useState({})
  const [showSettings, setShowSettings] = useState(false)
  const [hasCompletedPlacement, setHasCompletedPlacement] = useState(false)
  const [unlockedLevels, setUnlockedLevels] = useState(['A1'])
  const [showLevelChallenge, setShowLevelChallenge] = useState(false)
  const [challengeLevel, setChallengeLevelState] = useState(null)
  const [syncLoading, setSyncLoading] = useState(false)

  // Check authentication on mount
  useEffect(() => {
    const token = localStorage.getItem('authToken')
    const email = localStorage.getItem('userEmail')
    const name = localStorage.getItem('userName')

    if (token && email) {
      setIsAuthenticated(true)
      setUserEmail(email)
      setUserName(name || 'Learner')
      // Load progress from server
      loadProgressFromServer(token)
    }
  }, [])

  // Load user progress from server
  const loadProgressFromServer = async (token) => {
    try {
      const response = await fetch(`${API_URL}/api/progress`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (response.ok) {
        const data = await response.json()
        if (data.currentLevel) setCurrentLevel(data.currentLevel)
        if (data.hasCompletedPlacement) setHasCompletedPlacement(data.hasCompletedPlacement)
        if (data.unlockedLevels) setUnlockedLevels(data.unlockedLevels)
        if (data.userProgress) setUserProgress(data.userProgress)
      }
    } catch (err) {
      console.error('Failed to load progress from server:', err)
    }
  }

  // Sync progress to server
  const syncProgressToServer = async () => {
    const token = localStorage.getItem('authToken')
    if (!token || !isAuthenticated) return

    setSyncLoading(true)
    try {
      await fetch(`${API_URL}/api/progress`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentLevel,
          hasCompletedPlacement,
          unlockedLevels,
          userProgress,
        }),
      })
    } catch (err) {
      console.error('Failed to sync progress:', err)
    } finally {
      setSyncLoading(false)
    }
  }

  // Sync progress to localStorage
  useEffect(() => {
    localStorage.setItem('darkMode', JSON.stringify(darkMode))
    if (darkMode) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }, [darkMode])

  useEffect(() => {
    localStorage.setItem('userProgress', JSON.stringify(userProgress))
    // Sync to server if authenticated
    if (isAuthenticated) {
      syncProgressToServer()
    }
  }, [userProgress])

  useEffect(() => {
    localStorage.setItem('currentLevel', currentLevel)
    if (isAuthenticated) {
      syncProgressToServer()
    }
  }, [currentLevel])

  useEffect(() => {
    localStorage.setItem('hasCompletedPlacement', JSON.stringify(hasCompletedPlacement))
    if (isAuthenticated) {
      syncProgressToServer()
    }
  }, [hasCompletedPlacement])

  useEffect(() => {
    localStorage.setItem('unlockedLevels', JSON.stringify(unlockedLevels))
    if (isAuthenticated) {
      syncProgressToServer()
    }
  }, [unlockedLevels])

  const toggleDarkMode = () => {
    setDarkMode(!darkMode)
  }

  const handleAuthSuccess = (user) => {
    setIsAuthenticated(true)
    setUserEmail(user.email)
    setUserName(user.name)
  }

  const handleLogout = () => {
    localStorage.removeItem('authToken')
    localStorage.removeItem('userEmail')
    localStorage.removeItem('userName')
    setIsAuthenticated(false)
    setUserEmail('')
    setUserName('')
    setCurrentPage('dashboard')
  }

  const handlePlacementTestComplete = (assignedLevel) => {
    setHasCompletedPlacement(true)
    setCurrentLevel(assignedLevel)
    setUnlockedLevels([assignedLevel])
    setCurrentPage('dashboard')
  }

  const handleResetPlacement = () => {
    setHasCompletedPlacement(false)
    setCurrentLevel('A1')
    setUnlockedLevels(['A1'])
    setCurrentPage('dashboard')
  }

  const handleChallengeLevel = (level) => {
    setChallengeLevelState(level)
    setShowLevelChallenge(true)
  }

  const handleLevelUnlocked = (level) => {
    if (!unlockedLevels.includes(level)) {
      setUnlockedLevels([...unlockedLevels, level])
      setCurrentLevel(level)
    }
  }

  const updateProgress = (levelId, moduleId, lessonId) => {
    setUserProgress(prev => ({
      ...prev,
      [levelId]: {
        ...prev[levelId],
        [moduleId]: {
          ...prev[levelId]?.[moduleId],
          [lessonId]: true
        }
      }
    }))
  }

  // Show placement test if not completed yet
  if (!hasCompletedPlacement) {
    return <PlacementTest onTestComplete={handlePlacementTestComplete} />
  }

  const pageProps = {
    currentLevel,
    setCurrentLevel,
    setCurrentPage,
    userProgress,
    updateProgress,
    apiKey,
    unlockedLevels,
    handleChallengeLevel,
    allLevels: LEVELS,
  }

  return (
    <>
      {!isAuthenticated ? (
        <AuthPage onAuthSuccess={handleAuthSuccess} />
      ) : !hasCompletedPlacement ? (
        <PlacementTest onTestComplete={handlePlacementTestComplete} />
      ) : (
        <div className={`app-shell flex h-screen ${darkMode ? 'dark' : ''}`}>
          <Sidebar
            currentPage={currentPage}
            setCurrentPage={setCurrentPage}
            currentLevel={currentLevel}
            setCurrentLevel={setCurrentLevel}
            toggleDarkMode={toggleDarkMode}
            setShowSettings={setShowSettings}
            darkMode={darkMode}
            unlockedLevels={unlockedLevels}
            onChallengeLevel={handleChallengeLevel}
            allLevels={LEVELS}
            userName={userName}
            onLogout={handleLogout}
            syncLoading={syncLoading}
          />

          <main className="app-main min-w-0 flex-1 overflow-auto bg-white dark:bg-gray-900 transition-colors">
            {showSettings ? (
              <SettingsPanel
                darkMode={darkMode}
                toggleDarkMode={toggleDarkMode}
                apiKey={apiKey}
                setApiKey={setApiKey}
                setShowSettings={setShowSettings}
                unlockedLevels={unlockedLevels}
                allLevels={LEVELS}
                onChallengeLevel={handleChallengeLevel}
                onResetPlacement={handleResetPlacement}
                userName={userName}
              />
            ) : currentPage === 'dashboard' ? (
              <Dashboard {...pageProps} />
            ) : currentPage === 'lessons' ? (
              <LessonViewer {...pageProps} />
            ) : currentPage === 'vocabulary' ? (
              <VocabularyTrainer {...pageProps} />
            ) : currentPage === 'quiz' ? (
              <QuizEngine {...pageProps} />
            ) : currentPage === 'interview' ? (
              <InterviewPrep {...pageProps} />
            ) : currentPage === 'culture' ? (
              <CultureHub {...pageProps} />
            ) : null}

            {showLevelChallenge && challengeLevel && (
              <LevelChallengeTest
                targetLevel={challengeLevel}
                onClose={() => setShowLevelChallenge(false)}
                onLevelUnlocked={handleLevelUnlocked}
              />
            )}
          </main>
        </div>
      )}
    </>
  )
}

import { useState, useEffect } from 'react'
import { ChevronLeft, ChevronRight, Check } from 'lucide-react'
import a1Lessons from '../data/lessons/a1-lessons.json'
import a2Lessons from '../data/lessons/a2-lessons.json'
import b1Lessons from '../data/lessons/b1-lessons.json'
import b2Lessons from '../data/lessons/b2-lessons.json'
import c1Lessons from '../data/lessons/c1-lessons.json'
import c2Lessons from '../data/lessons/c2-lessons.json'

const lessonsByLevel = {
  A1: a1Lessons,
  A2: a2Lessons,
  B1: b1Lessons,
  B2: b2Lessons,
  C1: c1Lessons,
  C2: c2Lessons,
}

export default function LessonViewer({
  currentLevel,
  setCurrentPage,
  userProgress,
  updateProgress
}) {
  const [currentModuleIndex, setCurrentModuleIndex] = useState(0)
  const [currentLessonIndex, setCurrentLessonIndex] = useState(0)
  const [modules, setModules] = useState([])

  useEffect(() => {
    const lessonsData = lessonsByLevel[currentLevel] || a1Lessons

    setModules(lessonsData.modules || [])
    setCurrentModuleIndex(0)
    setCurrentLessonIndex(0)
  }, [currentLevel])

  if (modules.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-gray-500 dark:text-gray-400">Loading lessons...</p>
      </div>
    )
  }

  const currentModule = modules[currentModuleIndex]
  const currentLesson = currentModule?.lessons?.[currentLessonIndex]

  const handleMarkAsUnderstood = () => {
    updateProgress(currentLevel, currentModule.id, currentLesson.id)
    handleNextLesson()
  }

  const handleNextLesson = () => {
    if (currentLessonIndex < currentModule.lessons.length - 1) {
      setCurrentLessonIndex(currentLessonIndex + 1)
    } else if (currentModuleIndex < modules.length - 1) {
      setCurrentModuleIndex(currentModuleIndex + 1)
      setCurrentLessonIndex(0)
    }
  }

  const handlePreviousLesson = () => {
    if (currentLessonIndex > 0) {
      setCurrentLessonIndex(currentLessonIndex - 1)
    } else if (currentModuleIndex > 0) {
      setCurrentModuleIndex(currentModuleIndex - 1)
      setCurrentLessonIndex(modules[currentModuleIndex - 1].lessons.length - 1)
    }
  }

  const isLessonCompleted = userProgress?.[currentLevel]?.[currentModule.id]?.[currentLesson.id]

  return (
    <div className="max-w-4xl mx-auto p-8">
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
          {currentModule.title}
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Lesson {currentLessonIndex + 1} of {currentModule.lessons.length}
        </p>
      </div>

      {/* Progress Bar for current module */}
      <div className="mb-8">
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
          <div
            className="bg-primary h-2 rounded-full transition-all"
            style={{
              width: `${((currentLessonIndex + 1) / currentModule.lessons.length) * 100}%`
            }}
          />
        </div>
      </div>

      {/* Lesson Content */}
      <div className="bg-white dark:bg-gray-800 rounded-lg p-8 shadow-lg mb-8">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            {currentLesson.title}
          </h2>

          {/* German Term */}
          <div className="bg-primary/10 dark:bg-primary/20 p-4 rounded-lg mb-4 border-l-4 border-primary">
            <p className="text-sm text-gray-600 dark:text-gray-400">German</p>
            <p className="text-2xl font-bold text-primary">{currentLesson.german || currentLesson.title}</p>
          </div>

          {/* English Translation */}
          <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg mb-4 border-l-4 border-blue-400">
            <p className="text-sm text-gray-600 dark:text-gray-400">English</p>
            <p className="text-xl font-semibold text-gray-900 dark:text-white">
              {currentLesson.english || 'Study the lesson explanation and examples below.'}
            </p>
          </div>

          {/* Hinglish Translation */}
          <div className="bg-orange-50 dark:bg-orange-900/20 p-4 rounded-lg mb-4 border-l-4 border-orange-400">
            <p className="text-sm text-gray-600 dark:text-gray-400">Hinglish</p>
            <p className="text-xl font-semibold text-gray-900 dark:text-white">
              {currentLesson.hinglish || 'Neeche diye gaye explanation aur examples se lesson samjhein.'}
            </p>
          </div>

          {/* Explanation */}
          <div className="mb-6">
            <h3 className="font-bold text-lg text-gray-900 dark:text-white mb-2">Explanation</h3>
            <p className="text-gray-700 dark:text-gray-300 mb-3">
              {currentLesson.explanation}
            </p>
            <p className="text-gray-600 dark:text-gray-400 italic">
              {currentLesson.hinglishExplanation || currentLesson.explanation}
            </p>
          </div>

          {/* Examples */}
          <div className="mb-6">
            <h3 className="font-bold text-lg text-gray-900 dark:text-white mb-3">Examples</h3>
            <div className="space-y-3">
              {(currentLesson.examples || []).map((example, idx) => (
                <div key={idx} className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded">
                  <p className="font-semibold text-primary mb-1">🇩🇪 {example.german}</p>
                  <p className="text-gray-700 dark:text-gray-300 text-sm mb-1">
                    🇬🇧 {example.english}
                  </p>
                  <p className="text-gray-600 dark:text-gray-400 text-sm">
                    🇮🇳 {example.hinglish}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Common Mistakes */}
          <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg border-l-4 border-red-400">
            <h3 className="font-bold text-lg text-red-900 dark:text-red-200 mb-2">⚠️ Common Mistakes</h3>
            {(currentLesson.commonMistakes || []).map((mistake, idx) => (
              <div key={idx} className="mb-2 text-sm">
                <p className="text-red-800 dark:text-red-300 font-semibold">❌ {mistake.mistake}</p>
                <p className="text-red-700 dark:text-red-200">✅ {mistake.correction}</p>
              </div>
            ))}
            {!currentLesson.commonMistakes?.length && (
              <p className="text-red-700 dark:text-red-200 text-sm">Review the rules carefully and practice the examples.</p>
            )}
          </div>
        </div>

        {/* Mark as Understood Button */}
        <button
          onClick={handleMarkAsUnderstood}
          className={`w-full py-3 px-6 rounded-lg font-bold text-white transition-all flex items-center justify-center gap-2
            ${isLessonCompleted
              ? 'bg-green-500 hover:bg-green-600'
              : 'bg-primary hover:bg-primary/90 hover:shadow-lg'
            }
          `}
        >
          {isLessonCompleted && <Check size={20} />}
          {isLessonCompleted ? 'Marked as Understood ✓' : 'Mark as Understood'}
        </button>
      </div>

      {/* Navigation */}
      <div className="flex gap-4 justify-between">
        <button
          onClick={handlePreviousLesson}
          disabled={currentModuleIndex === 0 && currentLessonIndex === 0}
          className="flex items-center gap-2 px-6 py-3 bg-gray-200 dark:bg-gray-700
            text-gray-900 dark:text-white rounded-lg font-semibold
            hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ChevronLeft size={20} />
          Previous
        </button>

        <button
          onClick={handleNextLesson}
          disabled={currentModuleIndex === modules.length - 1 && currentLessonIndex === currentModule.lessons.length - 1}
          className="flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-lg font-semibold
            hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Next
          <ChevronRight size={20} />
        </button>
      </div>
    </div>
  )
}

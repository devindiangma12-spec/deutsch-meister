import { useState } from 'react'
import Icon from "@/components/Icon";
import { X, ChevronRight, RotateCw } from 'lucide-react'
import placementData from '../data/tests/placement-test.json'

// Shuffle array using Fisher-Yates algorithm
const shuffleArray = (array) => {
  const arr = [...array]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

// Shuffle options in questions while keeping track of correct answer
const shuffleQuestionOptions = (question) => {
  const optionsWithIndices = question.options.map((opt, idx) => ({ ...opt, originalIndex: idx }))
  const shuffled = shuffleArray(optionsWithIndices)
  return {
    ...question,
    options: shuffled.map(opt => ({ text: opt.text, correct: opt.correct })),
    correctIndex: shuffled.findIndex(opt => opt.correct)
  }
}

const buildShuffledTests = () => placementData.placementTests.map(test => ({
  ...test,
  questions: shuffleArray(test.questions).map(question => shuffleQuestionOptions(question))
}))

export default function LevelChallengeTest({ targetLevel, onClose, onLevelUnlocked }) {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [score, setScore] = useState(0)
  const [answers, setAnswers] = useState([])
  const [selectedAnswer, setSelectedAnswer] = useState(null)
  const [showResults, setShowResults] = useState(false)
  const [testPassed, setTestPassed] = useState(false)
  const [tests, setTests] = useState(() => buildShuffledTests())

  const currentTest = tests.find((t) => t.level === targetLevel)
  const currentQuestion = currentTest.questions[currentQuestionIndex]
  const totalQuestions = currentTest.questions.length

  const handleAnswerSelect = (optionIndex) => {
    if (selectedAnswer === null) {
      setSelectedAnswer(optionIndex)
      const isCorrect = optionIndex === currentQuestion.correctIndex || currentQuestion.options[optionIndex].correct
      if (isCorrect) {
        setScore(score + 1)
      }
      setAnswers([...answers, { correct: isCorrect }])
    }
  }

  const handleNextQuestion = () => {
    if (currentQuestionIndex < totalQuestions - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1)
      setSelectedAnswer(null)
    } else {
      // Test complete
      const passed = (score / totalQuestions) * 100 >= 60
      setTestPassed(passed)
      setShowResults(true)
    }
  }

  const handleCompleteTest = () => {
    if (testPassed) {
      onLevelUnlocked(targetLevel)
    }
    onClose()
  }

  const handleRetakeTest = () => {
    setTests(buildShuffledTests())
    setCurrentQuestionIndex(0)
    setScore(0)
    setAnswers([])
    setSelectedAnswer(null)
    setShowResults(false)
    setTestPassed(false)
  }

  // Results screen
  if (showResults) {
    const percentageScore = Math.round((score / totalQuestions) * 100)

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="max-w-2xl w-full bg-white dark:bg-gray-900 rounded-2xl shadow-2xl p-12 text-center">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg"
          >
            <X size={24} />
          </button>

          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-6">
            {testPassed ? ' Congratulations!' : ' Keep Learning'}
          </h1>

          <div className="mb-8 space-y-4">
            <div
              className={`p-8 rounded-lg border-4 ${
                testPassed
                  ? 'bg-gradient-to-r from-green-100 to-emerald-100 dark:from-green-900/30 dark:to-emerald-900/30 border-green-500'
                  : 'bg-gradient-to-r from-blue-100 to-purple-100 dark:from-blue-900/30 dark:to-purple-900/30 border-blue-500'
              }`}
            >
              <p className="text-gray-600 dark:text-gray-400 text-sm mb-2">
                Challenge Test for Level {targetLevel}
              </p>
              <p className="text-5xl font-bold text-primary mb-2">
                {score} / {totalQuestions}
              </p>
              <p className="text-2xl font-semibold text-gray-800 dark:text-white">
                {percentageScore}%
              </p>
            </div>
          </div>

          {testPassed ? (
            <>
              <div className="bg-green-50 dark:bg-green-900/20 border border-green-300 dark:border-green-700 p-4 mb-8 rounded-lg">
                <p className="text-sm text-green-900 dark:text-green-200">
                  <Icon name="check" /> <span className="font-semibold">You passed!</span> Level {targetLevel} is now unlocked. Start learning!
                </p>
              </div>
              <button
                onClick={handleCompleteTest}
                className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700                  text-white font-bold py-4 px-8 rounded-lg transition-all flex items-center justify-center gap-2"              >
                <ChevronRight size={24} />
                Learn Level {targetLevel}
              </button>
            </>
          ) : (
            <>
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-300 dark:border-blue-700 p-4 mb-8 rounded-lg">
                <p className="text-sm text-blue-900 dark:text-blue-200">
                  <Icon name="bulb" /> <span className="font-semibold">Score: {percentageScore}%</span> — You need 60% to pass. Keep practicing and try again!
                </p>
              </div>
              <button
                onClick={handleRetakeTest}
                className="w-full bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-700                  text-white font-bold py-4 px-8 rounded-lg transition-all flex items-center justify-center gap-2"              >
                <RotateCw size={24} />
                Retake Test
              </button>
            </>
          )}
        </div>
      </div>
    )
  }

  // Question screen
  const progress = (answers.length / totalQuestions) * 100

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="max-w-2xl w-full bg-white dark:bg-gray-900 rounded-2xl shadow-2xl p-8 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Level {targetLevel} Challenge Test
            </h1>
            <p className="text-gray-600 dark:text-gray-400 text-sm">
              Score 60% to pass and unlock this level
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg"
          >
            <X size={24} />
          </button>
        </div>

        {/* Progress bar */}
        <div className="mb-6">
          <div className="flex justify-between mb-2">
            <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              Question {answers.length + 1} of {totalQuestions}
            </span>
            <span className="text-sm font-semibold text-primary">
              Correct: {score}
            </span>
          </div>
          <div className="w-full bg-gray-300 dark:bg-gray-700 rounded-full h-2">
            <div
              className="bg-gradient-to-r from-primary to-purple-600 h-2 rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Question */}
        <div className="mb-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">
            {currentQuestion.question}
          </h2>

          {/* Options */}
          <div className="space-y-3 mb-6">
            {currentQuestion.options.map((option, idx) => (
              <button
                key={idx}
                onClick={() => handleAnswerSelect(idx)}
                disabled={selectedAnswer !== null}
                className={`w-full p-4 rounded-lg border-2 text-left font-semibold transition-all
                  ${selectedAnswer === null
                    ? 'border-gray-300 dark:border-gray-600 hover:border-primary dark:hover:border-primary cursor-pointer'
                    : selectedAnswer === idx
                      ? option.correct
                        ? 'border-green-500 bg-green-50 dark:bg-green-900/30 text-green-900 dark:text-green-100'
                        : 'border-red-500 bg-red-50 dark:bg-red-900/30 text-red-900 dark:text-red-100'
                      : option.correct
                        ? 'border-green-500 bg-green-50 dark:bg-green-900/30'
                        : 'border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white'
                  }
                `}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center text-xs font-bold
                      ${selectedAnswer === idx
                        ? option.correct
                          ? 'border-green-500 bg-green-500 text-white'
                          : 'border-red-500 bg-red-500 text-white'
                        : 'border-gray-400 dark:border-gray-500'
                      }
                    `}
                  >
                    {selectedAnswer === idx && (option.correct ? 'check' : '')}
                  </div>
                  <span>{option.text}</span>
                </div>
              </button>
            ))}
          </div>

          {/* Feedback */}
          {selectedAnswer !== null && (
            <div
              className={`p-4 rounded-lg border-l-4 ${
                currentQuestion.options[selectedAnswer].correct
                  ? 'bg-green-50 dark:bg-green-900/30 border-green-500 text-green-900 dark:text-green-100'
                  : 'bg-red-50 dark:bg-red-900/30 border-red-500 text-red-900 dark:text-red-100'
              }`}
            >
              <p className="font-semibold">
                {currentQuestion.options[selectedAnswer].correct ? ' Correct!' : ' Not quite'}
              </p>
            </div>
          )}
        </div>

        {/* Next Button */}
        {selectedAnswer !== null && (
          <button
            onClick={handleNextQuestion}
            className="w-full bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-700              text-white font-bold py-3 px-8 rounded-lg transition-all flex items-center justify-center gap-2"          >
            {answers.length === totalQuestions - 1 ? 'See Results' : 'Next'}
            <ChevronRight size={20} />
          </button>
        )}
      </div>
    </div>
  )
}

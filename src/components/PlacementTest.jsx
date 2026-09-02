import { useState } from 'react'
import { ChevronRight, RotateCw } from 'lucide-react'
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

export default function PlacementTest({ onTestComplete }) {
  const [testStarted, setTestStarted] = useState(false)
  const [currentLevelIndex, setCurrentLevelIndex] = useState(0)
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [score, setScore] = useState(0)
  const [answers, setAnswers] = useState([])
  const [selectedAnswer, setSelectedAnswer] = useState(null)
  const [showResults, setShowResults] = useState(false)
  const [assignedLevel, setAssignedLevel] = useState(null)
  const [tests, setTests] = useState(() => buildShuffledTests())

  const currentTest = tests[currentLevelIndex]
  const currentQuestion = currentTest.questions[currentQuestionIndex]
  const totalQuestions = tests.reduce((sum, t) => sum + t.questions.length, 0)

  const handleStartTest = () => {
    setTests(buildShuffledTests())
    setCurrentLevelIndex(0)
    setCurrentQuestionIndex(0)
    setScore(0)
    setAnswers([])
    setSelectedAnswer(null)
    setShowResults(false)
    setAssignedLevel(null)
    setTestStarted(true)
  }

  const handleAnswerSelect = (optionIndex) => {
    if (selectedAnswer === null) {
      setSelectedAnswer(optionIndex)
      const isCorrect = optionIndex === currentQuestion.correctIndex || currentQuestion.options[optionIndex].correct
      if (isCorrect) {
        setScore(score + 1)
      }
      setAnswers([...answers, { levelIndex: currentLevelIndex, correct: isCorrect }])
    }
  }

  const handleNextQuestion = () => {
    if (currentQuestionIndex < currentTest.questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1)
      setSelectedAnswer(null)
    } else if (currentLevelIndex < tests.length - 1) {
      // Move to next level test
      setCurrentLevelIndex(currentLevelIndex + 1)
      setCurrentQuestionIndex(0)
      setSelectedAnswer(null)
    } else {
      // Test complete - determine level
      calculateAndAssignLevel()
    }
  }

  const calculateAndAssignLevel = () => {
    // Count correct answers per level
    const correctPerLevel = {}
    tests.forEach((_, idx) => {
      correctPerLevel[idx] = 0
    })

    answers.forEach((answer) => {
      if (answer.correct) {
        correctPerLevel[answer.levelIndex]++
      }
    })

    // Determine highest level where user scored well (60%+)
    let assignedLevelName = 'A1' // Default
    for (let i = tests.length - 1; i >= 0; i--) {
      const levelAnswers = answers.filter((a) => a.levelIndex === i)
      const levelScore = levelAnswers.length > 0
        ? (levelAnswers.filter((a) => a.correct).length / levelAnswers.length) * 100
        : 0

      if (levelScore >= 60) {
        assignedLevelName = tests[i].level
        break
      }
    }

    setAssignedLevel(assignedLevelName)
    setShowResults(true)
  }

  const handleCompleteTest = () => {
    onTestComplete(assignedLevel)
  }

  const handleRetakeTest = () => {
    setTests(buildShuffledTests())
    setTestStarted(false)
    setCurrentLevelIndex(0)
    setCurrentQuestionIndex(0)
    setScore(0)
    setAnswers([])
    setSelectedAnswer(null)
    setShowResults(false)
    setAssignedLevel(null)
  }

  // Pre-test welcome screen
  if (!testStarted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 flex items-center justify-center p-4">
        <div className="max-w-2xl w-full bg-white dark:bg-gray-900 rounded-2xl shadow-2xl p-12 text-center">
          <h1 className="text-5xl font-bold text-gray-900 dark:text-white mb-4">
            🇩🇪 Deutsch Meister
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-400 mb-8">
            Your Personal German Learning Journey Starts Here
          </p>

          <div className="bg-blue-50 dark:bg-blue-900/30 border-l-4 border-blue-500 p-6 mb-8 text-left">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              📋 Placement Test
            </h2>
            <p className="text-gray-700 dark:text-gray-300 mb-4">
              Let's find your current German level! This test will:
            </p>
            <ul className="space-y-2 text-gray-700 dark:text-gray-300">
              <li className="flex gap-2">
                <span>✅</span>
                <span>Ask 25 questions across 6 CEFR levels (A1, A2, B1, B2, C1, C2)</span>
              </li>
              <li className="flex gap-2">
                <span>✅</span>
                <span>Assess your grammar, vocabulary, and comprehension</span>
              </li>
              <li className="flex gap-2">
                <span>✅</span>
                <span>Assign you an appropriate starting level</span>
              </li>
              <li className="flex gap-2">
                <span>✅</span>
                <span>Take ~10 minutes to complete</span>
              </li>
            </ul>
          </div>

          <div className="bg-green-50 dark:bg-green-900/30 border-l-4 border-green-500 p-6 mb-8 text-left">
            <h3 className="font-bold text-gray-900 dark:text-white mb-2">💡 Tips:</h3>
            <ul className="space-y-1 text-sm text-gray-700 dark:text-gray-300">
              <li>• Answer honestly - this determines your best starting level</li>
              <li>• Don't worry if you don't know all answers (that's expected!)</li>
              <li>• You can retake the test or challenge higher levels later</li>
            </ul>
          </div>

          <button
            onClick={handleStartTest}
            className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700
              text-white font-bold py-4 px-8 rounded-lg transition-all text-lg"
          >
            🚀 Start Placement Test
          </button>

          <button
            onClick={() => onTestComplete('A1')}
            className="w-full mt-3 border-2 border-gray-300 hover:border-primary dark:border-gray-600 dark:hover:border-primary
              text-gray-700 dark:text-gray-300 hover:text-primary dark:hover:text-primary font-semibold py-3 px-8 rounded-lg transition-all"
          >
            Skip Test and Start at A1
          </button>

          <p className="text-xs text-gray-500 dark:text-gray-400 mt-6">
            No wrong answers here - just helping us find your perfect starting point!
          </p>
        </div>
      </div>
    )
  }

  // Results screen
  if (showResults) {
    const totalQuestionsAnswered = answers.length
    const correctAnswers = answers.filter((a) => a.correct).length
    const percentageScore = Math.round((correctAnswers / totalQuestionsAnswered) * 100)

    return (
      <div className="min-h-screen bg-gradient-to-br from-green-500 via-teal-500 to-blue-500 flex items-center justify-center p-4">
        <div className="max-w-2xl w-full bg-white dark:bg-gray-900 rounded-2xl shadow-2xl p-12 text-center">
          <h1 className="text-5xl font-bold text-gray-900 dark:text-white mb-6">
            🎉 Test Complete!
          </h1>

          <div className="mb-8 space-y-4">
            <div className="bg-gradient-to-r from-blue-100 to-purple-100 dark:from-blue-900/30 dark:to-purple-900/30
              p-6 rounded-lg">
              <p className="text-gray-600 dark:text-gray-400 text-sm mb-2">Your Score</p>
              <p className="text-5xl font-bold text-primary mb-2">
                {correctAnswers} / {totalQuestionsAnswered}
              </p>
              <p className="text-2xl font-semibold text-gray-800 dark:text-white">
                {percentageScore}%
              </p>
            </div>

            <div className="bg-gradient-to-r from-green-100 to-emerald-100 dark:from-green-900/30 dark:to-emerald-900/30
              p-8 rounded-lg border-4 border-green-500">
              <p className="text-gray-600 dark:text-gray-400 text-sm mb-2">Your Starting Level</p>
              <h2 className="text-6xl font-bold text-green-600 dark:text-green-400 mb-2">
                {assignedLevel}
              </h2>
              <p className="text-gray-700 dark:text-gray-300">
                {tests.find((t) => t.level === assignedLevel)?.description}
              </p>
            </div>
          </div>

          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-300 dark:border-yellow-700 p-4 mb-8 rounded-lg">
            <p className="text-sm text-yellow-900 dark:text-yellow-200">
              💡 <span className="font-semibold">Next Steps:</span> Start learning with lessons, vocabulary, quizzes, and more.
              You can challenge higher levels anytime by taking tests!
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <button
              onClick={handleCompleteTest}
              className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700
                text-white font-bold py-4 px-8 rounded-lg transition-all text-lg flex items-center justify-center gap-2"
            >
              <ChevronRight size={24} />
              Begin Learning at {assignedLevel}
            </button>
            <button
              onClick={handleRetakeTest}
              className="w-full bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600
                text-gray-900 dark:text-white font-bold py-3 px-8 rounded-lg transition-all flex items-center justify-center gap-2"
            >
              <RotateCw size={18} />
              Retake Test
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Question screen
  const progress = (answers.length / totalQuestions) * 100
  const totalAnswered = answers.length
  const totalRemaining = totalQuestions - totalAnswered

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-gray-900 dark:to-gray-800 p-4">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            📋 Placement Test
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Level: <span className="font-bold text-primary">{currentTest.level}</span>
          </p>
        </div>

        {/* Progress bar */}
        <div className="mb-8">
          <div className="flex justify-between mb-2">
            <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              Progress: {totalAnswered + 1} of {totalQuestions}
            </span>
            <span className="text-sm font-semibold text-primary">
              Correct: {score}
            </span>
          </div>
          <div className="w-full bg-gray-300 dark:bg-gray-700 rounded-full h-3">
            <div
              className="bg-gradient-to-r from-primary to-purple-600 h-3 rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Question Card */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8 mb-8">
          <div className="mb-6">
            <p className="text-sm font-semibold text-primary uppercase tracking-wide">
              {currentTest.level} - Question {currentQuestionIndex + 1} of {currentTest.questions.length}
            </p>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mt-2">
              {currentQuestion.question}
            </h2>
          </div>

          {/* Answer Options */}
          <div className="space-y-3 mb-8">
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
                        ? 'border-green-500 bg-green-50 dark:bg-green-900/30 text-green-900 dark:text-green-100'
                        : 'border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white'
                  }
                `}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-6 h-6 rounded-full border-2 flex items-center justify-center font-bold
                      ${selectedAnswer === idx
                        ? option.correct
                          ? 'border-green-500 bg-green-500 text-white'
                          : 'border-red-500 bg-red-500 text-white'
                        : 'border-gray-400 dark:border-gray-500'
                      }
                    `}
                  >
                    {selectedAnswer === idx && (option.correct ? '✓' : '✗')}
                  </div>
                  <span>{option.text}</span>
                </div>
              </button>
            ))}
          </div>

          {/* Feedback after answer */}
          {selectedAnswer !== null && (
            <div
              className={`p-4 rounded-lg mb-8 border-l-4 ${
                currentQuestion.options[selectedAnswer].correct
                  ? 'bg-green-50 dark:bg-green-900/30 border-green-500 text-green-900 dark:text-green-100'
                  : 'bg-red-50 dark:bg-red-900/30 border-red-500 text-red-900 dark:text-red-100'
              }`}
            >
              <p className="font-semibold">
                {currentQuestion.options[selectedAnswer].correct ? '✅ Correct!' : '❌ Not quite right'}
              </p>
              <p className="text-sm mt-1">
                The correct answer is: <span className="font-bold">{currentQuestion.options.find((o) => o.correct).text}</span>
              </p>
            </div>
          )}
        </div>

        {/* Next Button */}
        {selectedAnswer !== null && (
          <div className="flex justify-center">
            <button
              onClick={handleNextQuestion}
              className="bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-700
                text-white font-bold py-3 px-8 rounded-lg transition-all flex items-center gap-2"
            >
              {totalAnswered === totalQuestions - 1 ? 'See Results' : 'Next Question'}
              <ChevronRight size={20} />
            </button>
          </div>
        )}

        {/* Tips */}
        <div className="mt-8 text-center text-sm text-gray-500 dark:text-gray-400">
          {totalRemaining > 0 && (
            <p>
              💡 You have {totalRemaining} question{totalRemaining !== 1 ? 's' : ''} remaining
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

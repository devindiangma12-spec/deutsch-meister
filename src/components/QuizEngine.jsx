import { useState, useEffect } from 'react'
import { ChevronRight, RotateCw } from 'lucide-react'
import quizzesData from '../data/quizzes/all-quizzes.json'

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
  if (question.type === 'multiple-choice') {
    const optionsWithIndices = question.options.map((opt, idx) => ({ ...opt, originalIndex: idx }))
    const shuffled = shuffleArray(optionsWithIndices)
    return {
      ...question,
      options: shuffled.map(opt => ({ text: opt.text, correct: opt.correct })),
      correctIndex: shuffled.findIndex(opt => opt.correct)
    }
  }
  return question
}

const buildShuffledQuestions = (level) => {
  const levelQuizzes = quizzesData.quizzes.filter(q => q.level === level)
  const questions = levelQuizzes.flatMap(q => q.questions)
  return shuffleArray(questions).map(q => shuffleQuestionOptions(q))
}

export default function QuizEngine({ currentLevel }) {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [score, setScore] = useState(0)
  const [answered, setAnswered] = useState(false)
  const [selectedAnswer, setSelectedAnswer] = useState(null)
  const [textAnswer, setTextAnswer] = useState('')
  const [totalQuestions, setTotalQuestions] = useState(0)
  const [quizStarted, setQuizStarted] = useState(false)
  const [results, setResults] = useState(null)
  const [allQuestions, setAllQuestions] = useState(() => buildShuffledQuestions(currentLevel))

  useEffect(() => {
    setAllQuestions(buildShuffledQuestions(currentLevel))
    setTotalQuestions(buildShuffledQuestions(currentLevel).length)
  }, [currentLevel])

  const currentQuestion = allQuestions[currentQuestionIndex]

  const handleStartQuiz = () => {
    const reshuffledQuestions = buildShuffledQuestions(currentLevel)
    setAllQuestions(reshuffledQuestions)
    setTotalQuestions(reshuffledQuestions.length)
    setQuizStarted(true)
    setCurrentQuestionIndex(0)
    setScore(0)
    setAnswered(false)
    setSelectedAnswer(null)
    setTextAnswer('')
  }

  const handleAnswer = () => {
    if (!currentQuestion) return

    let isCorrect = false

    if (currentQuestion.type === 'multiple-choice') {
      if (selectedAnswer !== null) {
        isCorrect = selectedAnswer === currentQuestion.correctIndex || currentQuestion.options[selectedAnswer].correct
        setAnswered(true)
      }
    } else if (currentQuestion.type === 'fill-in-blank') {
      isCorrect = textAnswer.toLowerCase().trim() === currentQuestion.correctAnswer.toLowerCase()
      setAnswered(true)
    }

    if (isCorrect) {
      setScore(score + 1)
    }
  }

  const handleNextQuestion = () => {
    if (currentQuestionIndex < allQuestions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1)
      setAnswered(false)
      setSelectedAnswer(null)
      setTextAnswer('')
    } else {
      // Quiz completed
      const percentage = Math.round((score / allQuestions.length) * 100)
      setResults({
        score,
        total: allQuestions.length,
        percentage
      })
    }
  }

  const handleRestart = () => {
    setQuizStarted(false)
    setResults(null)
    setCurrentQuestionIndex(0)
    setScore(0)
    setAnswered(false)
    setSelectedAnswer(null)
    setTextAnswer('')
  }

  if (!quizStarted) {
    return (
      <div className="flex items-center justify-center min-h-screen p-8">
        <div className="max-w-md w-full text-center">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
            ✍️ Quiz Time!
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mb-8">
            Test your knowledge of {currentLevel} German. There are {totalQuestions} questions to answer.
          </p>
          <button
            onClick={handleStartQuiz}
            className="w-full bg-primary hover:bg-primary/90 text-white font-bold py-4 px-6 rounded-lg
              transition-all hover:shadow-lg text-lg"
          >
            Start Quiz
          </button>
        </div>
      </div>
    )
  }

  if (results) {
    return (
      <div className="flex items-center justify-center min-h-screen p-8">
        <div className="max-w-md w-full text-center">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
            Quiz Complete! 🎉
          </h1>
          <div className="bg-gradient-to-br from-primary to-secondary text-white p-8 rounded-lg mb-8">
            <p className="text-6xl font-bold mb-2">{results.percentage}%</p>
            <p className="text-lg opacity-90">
              You scored {results.score} out of {results.total}
            </p>
          </div>

          <div className="mb-8 space-y-3">
            {results.percentage >= 80 && (
              <p className="text-green-600 dark:text-green-400 text-lg font-semibold">
                🌟 Excellent! You're mastering this level!
              </p>
            )}
            {results.percentage >= 60 && results.percentage < 80 && (
              <p className="text-yellow-600 dark:text-yellow-400 text-lg font-semibold">
                👍 Good job! Keep practicing!
              </p>
            )}
            {results.percentage < 60 && (
              <p className="text-orange-600 dark:text-orange-400 text-lg font-semibold">
                📚 Review the lessons and try again!
              </p>
            )}
          </div>

          <button
            onClick={handleRestart}
            className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 
              text-white font-bold py-4 px-6 rounded-lg transition-all hover:shadow-lg"
          >
            <RotateCw size={20} />
            Take Quiz Again
          </button>
        </div>
      </div>
    )
  }

  if (!currentQuestion) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-gray-500">Loading quiz...</p>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto p-8">
      {/* Progress */}
      <div className="mb-8">
        <div className="flex justify-between mb-2">
          <span className="font-semibold text-gray-900 dark:text-white">
            Question {currentQuestionIndex + 1} of {allQuestions.length}
          </span>
          <span className="font-semibold text-primary">Score: {score}</span>
        </div>
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
          <div
            className="bg-primary h-2 rounded-full transition-all"
            style={{
              width: `${((currentQuestionIndex + 1) / allQuestions.length) * 100}%`
            }}
          />
        </div>
      </div>

      {/* Question */}
      <div className="bg-white dark:bg-gray-800 rounded-lg p-8 shadow-lg mb-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
          {currentQuestion.question}
        </h2>

        {/* Multiple Choice */}
        {currentQuestion.type === 'multiple-choice' && (
          <div className="space-y-3 mb-6">
            {currentQuestion.options.map((option, idx) => (
              <button
                key={idx}
                onClick={() => !answered && setSelectedAnswer(idx)}
                disabled={answered}
                className={`w-full text-left p-4 rounded-lg border-2 transition-all
                  ${selectedAnswer === idx
                    ? answered
                      ? option.correct
                        ? 'border-green-500 bg-green-50 dark:bg-green-900/20'
                        : 'border-red-500 bg-red-50 dark:bg-red-900/20'
                      : 'border-primary bg-primary/10'
                    : answered && option.correct
                    ? 'border-green-500 bg-green-50 dark:bg-green-900/20'
                    : 'border-gray-200 dark:border-gray-600 hover:border-primary'
                  }
                  ${answered && 'cursor-not-allowed'}
                `}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center
                    ${selectedAnswer === idx ? 'border-primary bg-primary' : 'border-gray-300'}
                  `}>
                    {selectedAnswer === idx && <div className="w-2 h-2 bg-white rounded-full" />}
                  </div>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {option.text}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Fill in Blank */}
        {currentQuestion.type === 'fill-in-blank' && (
          <div className="mb-6">
            <input
              type="text"
              value={textAnswer}
              onChange={(e) => !answered && setTextAnswer(e.target.value)}
              disabled={answered}
              placeholder="Type your answer..."
              className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-600
                rounded-lg focus:outline-none focus:border-primary dark:bg-gray-700
                dark:text-white transition-colors"
              onKeyPress={(e) => e.key === 'Enter' && !answered && handleAnswer()}
            />
            {answered && (
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                Hint: {currentQuestion.hint}
              </p>
            )}
          </div>
        )}

        {/* Explanation (shown after answer) */}
        {answered && (
          <div className={`p-4 rounded-lg mb-6 ${
            currentQuestion.type === 'multiple-choice' 
              ? currentQuestion.options[selectedAnswer]?.correct
              : textAnswer.toLowerCase().trim() === currentQuestion.correctAnswer.toLowerCase()
            ? 'bg-green-50 dark:bg-green-900/20 border-l-4 border-green-500'
            : 'bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500'
          }`}>
            <p className="font-semibold text-gray-900 dark:text-white mb-2">
              {currentQuestion.type === 'multiple-choice'
                ? currentQuestion.options[selectedAnswer]?.correct
                : textAnswer.toLowerCase().trim() === currentQuestion.correctAnswer.toLowerCase()
                ? '✅ Correct!'
                : '❌ Incorrect'}
            </p>
            <p className="text-gray-700 dark:text-gray-300">
              {currentQuestion.explanation}
            </p>
            {currentQuestion.type === 'fill-in-blank' && !answered && (
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                The correct answer is: <span className="font-semibold">{currentQuestion.correctAnswer}</span>
              </p>
            )}
          </div>
        )}

        {/* Buttons */}
        <div className="flex gap-4">
          {!answered ? (
            <button
              onClick={handleAnswer}
              disabled={currentQuestion.type === 'multiple-choice' ? selectedAnswer === null : textAnswer === ''}
              className="flex-1 bg-primary hover:bg-primary/90 text-white font-bold py-3 px-6 rounded-lg
                transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Check Answer
            </button>
          ) : (
            <button
              onClick={handleNextQuestion}
              className="flex-1 flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 
                text-white font-bold py-3 px-6 rounded-lg transition-all"
            >
              {currentQuestionIndex === allQuestions.length - 1 ? 'Finish Quiz' : 'Next Question'}
              <ChevronRight size={20} />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

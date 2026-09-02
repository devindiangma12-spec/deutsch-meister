import { useState, useEffect } from 'react'
import { RotateCw, ChevronLeft, ChevronRight } from 'lucide-react'
import sourceVocabularyData from '../data/vocabulary/complete-teaching-vocabulary-5k.json'

const sentenceTemplates = [
  (word, example) => example,
  word => `Ich lerne heute das Wort „${word}“.`,
  word => `Kannst du einen Satz mit „${word}“ bilden?`,
  word => `Bitte sprich das Wort „${word}“ deutlich aus.`,
  word => `Wir wiederholen „${word}“ im Unterricht.`,
  word => `Ich schreibe „${word}“ in mein Vokabelheft.`,
  word => `Heute übe ich die Bedeutung von „${word}“.`,
  word => `Hör gut zu, wenn jemand „${word}“ sagt.`,
  word => `Wie benutzt man „${word}“ im Alltag?`,
  word => `Ich erkenne „${word}“ jetzt in einem deutschen Text.`,
  word => `Wir sprechen gemeinsam über das Wort „${word}“.`,
  word => `Schreibe bitte eine Frage mit „${word}“.`,
  word => `Lies den Ausdruck „${word}“ noch einmal laut.`,
  word => `Ich verbinde „${word}“ mit einem Bild.`,
  word => `Am Abend wiederhole ich „${word}“ noch einmal.`,
  word => `Im Gespräch möchte ich „${word}“ richtig verwenden.`,
  word => `Meine Lernkarte zeigt das Wort „${word}“.`,
  word => `Ich frage meine Lernpartnerin nach „${word}“.`,
  word => `Wir markieren „${word}“ als neues Lernwort.`,
  word => `Heute teste ich mich selbst mit „${word}“.`,
  word => `Ich höre einen Beispielsatz mit „${word}“.`,
  word => `Notiere die deutsche Schreibweise von „${word}“.`,
  word => `Morgen möchte ich „${word}“ sicher erinnern.`,
  word => `Am Ende der Übung kann ich „${word}“ erklären.`,
]

const vocabularyData = {
  vocabulary: sourceVocabularyData.vocabulary.map(group => ({
    ...group,
    level: group.level === 'B2+' ? 'B2' : group.level,
    words: group.words.flatMap((word, wordIndex) => sentenceTemplates.map((template, sentenceIndex) => ({
      ...word,
      id: `${group.level}-${wordIndex + 1}-${sentenceIndex + 1}`,
      sourceExample: word.example,
      example: template(word.german, word.example),
    }))),
  })),
}

const SM2Algorithm = (quality, ease, interval, repetitions) => {
  // Simplified SM-2 spaced repetition algorithm
  if (quality < 3) {
    return { ease: Math.max(1.3, ease - 0.2), interval: 1, repetitions: 0 }
  }
  
  if (repetitions === 0) {
    interval = 1
  } else if (repetitions === 1) {
    interval = 3
  } else {
    interval = Math.round(interval * ease)
  }
  
  ease = ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
  ease = Math.max(1.3, ease)
  
  return { ease: ease, interval: interval, repetitions: repetitions + 1 }
}

export default function VocabularyTrainer({ currentLevel }) {
  const [currentThemeIndex, setCurrentThemeIndex] = useState(0)
  const [currentWordIndex, setCurrentWordIndex] = useState(0)
  const [isFlipped, setIsFlipped] = useState(false)
  const [cardStats, setCardStats] = useState({})
  const [reviewStats, setReviewStats] = useState({ correct: 0, incorrect: 0 })

  const levelVocabulary = vocabularyData.vocabulary.filter(v => v.level === currentLevel)
  const currentTheme = levelVocabulary[currentThemeIndex]
  const currentWord = currentTheme?.words?.[currentWordIndex]

  useEffect(() => {
    // Load card stats from localStorage
    const saved = localStorage.getItem(`cardStats_${currentLevel}`)
    if (saved) {
      setCardStats(JSON.parse(saved))
    }
  }, [currentLevel])

  const handleFlip = () => {
    setIsFlipped(!isFlipped)
  }

  const handleResponse = (quality) => {
    const cardKey = `${currentTheme.theme}_${currentWord.german}`
    const currentCard = cardStats[cardKey] || {
      ease: 2.5,
      interval: 1,
      repetitions: 0,
      nextReview: new Date().getTime()
    }

    const { ease, interval, repetitions } = SM2Algorithm(
      quality,
      currentCard.ease,
      currentCard.interval,
      currentCard.repetitions
    )

    const newStats = {
      ...currentCard,
      ease,
      interval,
      repetitions,
      nextReview: new Date().getTime() + interval * 24 * 60 * 60 * 1000
    }

    const newCardStats = {
      ...cardStats,
      [cardKey]: newStats
    }

    setCardStats(newCardStats)
    localStorage.setItem(`cardStats_${currentLevel}`, JSON.stringify(newCardStats))

    if (quality >= 3) {
      setReviewStats(prev => ({ ...prev, correct: prev.correct + 1 }))
    } else {
      setReviewStats(prev => ({ ...prev, incorrect: prev.incorrect + 1 }))
    }

    handleNextCard()
    setIsFlipped(false)
  }

  const handleNextCard = () => {
    if (currentWordIndex < currentTheme.words.length - 1) {
      setCurrentWordIndex(currentWordIndex + 1)
    } else if (currentThemeIndex < levelVocabulary.length - 1) {
      setCurrentThemeIndex(currentThemeIndex + 1)
      setCurrentWordIndex(0)
    } else {
      setCurrentThemeIndex(0)
      setCurrentWordIndex(0)
    }
  }

  const handlePreviousCard = () => {
    if (currentWordIndex > 0) {
      setCurrentWordIndex(currentWordIndex - 1)
    } else if (currentThemeIndex > 0) {
      setCurrentThemeIndex(currentThemeIndex - 1)
      setCurrentWordIndex(levelVocabulary[currentThemeIndex - 1].words.length - 1)
    }
  }

  const handleReset = () => {
    localStorage.removeItem(`cardStats_${currentLevel}`)
    setCardStats({})
    setReviewStats({ correct: 0, incorrect: 0 })
  }

  if (!currentTheme || !currentWord) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-gray-500">Loading vocabulary...</p>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto p-8">
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
          📚 Vocabulary Trainer
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Theme: <span className="font-semibold">{currentTheme.theme}</span> •
          Level: <span className="font-semibold">{currentLevel}</span>
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded text-center">
          <p className="text-sm text-gray-600 dark:text-gray-400">Correct</p>
          <p className="text-2xl font-bold text-green-600 dark:text-green-400">{reviewStats.correct}</p>
        </div>
        <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded text-center">
          <p className="text-sm text-gray-600 dark:text-gray-400">Incorrect</p>
          <p className="text-2xl font-bold text-red-600 dark:text-red-400">{reviewStats.incorrect}</p>
        </div>
        <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded text-center">
          <p className="text-sm text-gray-600 dark:text-gray-400">Progress</p>
          <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
            {currentWordIndex + 1}/{currentTheme.words.length}
          </p>
        </div>
      </div>

      {/* Flashcard */}
      <div
        onClick={handleFlip}
        className="h-96 bg-gradient-to-br from-primary to-secondary rounded-xl shadow-2xl
          flex items-center justify-center cursor-pointer transition-transform duration-300
          hover:shadow-3xl mb-8 animate-fade-in"
      >
        <div className="text-center text-white px-8">
          {!isFlipped ? (
            <div>
              <p className="text-sm opacity-75 mb-3">German Word</p>
              <p className="text-5xl font-bold mb-2">{currentWord.german}</p>
              <p className="text-sm opacity-75 mt-4">Click to reveal translation</p>
            </div>
          ) : (
            <div>
              <p className="text-sm opacity-75 mb-3">English</p>
              <p className="text-3xl font-bold mb-4">{currentWord.english}</p>
              <p className="text-sm opacity-75 mb-4">Hinglish</p>
              <p className="text-2xl font-semibold mb-4">{currentWord.hinglish}</p>
              <p className="text-sm opacity-75 italic">Example: {currentWord.example}</p>
            </div>
          )}
        </div>
      </div>

      {/* Rating Buttons (only show when flipped) */}
      {isFlipped && (
        <div className="grid grid-cols-5 gap-2 mb-8">
          <button
            onClick={() => handleResponse(1)}
            className="bg-red-500 hover:bg-red-600 text-white font-bold py-3 rounded-lg
              transition-all hover:scale-105"
          >
            😞 1
          </button>
          <button
            onClick={() => handleResponse(2)}
            className="bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 rounded-lg
              transition-all hover:scale-105"
          >
            😕 2
          </button>
          <button
            onClick={() => handleResponse(3)}
            className="bg-yellow-500 hover:bg-yellow-600 text-white font-bold py-3 rounded-lg
              transition-all hover:scale-105"
          >
            😐 3
          </button>
          <button
            onClick={() => handleResponse(4)}
            className="bg-lime-500 hover:bg-lime-600 text-white font-bold py-3 rounded-lg
              transition-all hover:scale-105"
          >
            😊 4
          </button>
          <button
            onClick={() => handleResponse(5)}
            className="bg-green-500 hover:bg-green-600 text-white font-bold py-3 rounded-lg
              transition-all hover:scale-105"
          >
            😄 5
          </button>
        </div>
      )}

      {/* Navigation */}
      <div className="flex gap-4 justify-between mb-4">
        <button
          onClick={handlePreviousCard}
          className="flex items-center gap-2 px-6 py-3 bg-gray-200 dark:bg-gray-700
            text-gray-900 dark:text-white rounded-lg font-semibold
            hover:bg-gray-300 dark:hover:bg-gray-600"
        >
          <ChevronLeft size={20} />
          Previous
        </button>

        <button
          onClick={handleNextCard}
          className="flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-lg font-semibold
            hover:bg-primary/90"
        >
          Next
          <ChevronRight size={20} />
        </button>
      </div>

      {/* Reset Button */}
      <button
        onClick={handleReset}
        className="w-full flex items-center justify-center gap-2 px-6 py-2 bg-gray-100 dark:bg-gray-700
          text-gray-900 dark:text-white rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600"
      >
        <RotateCw size={16} />
        Reset Progress
      </button>
    </div>
  )
}

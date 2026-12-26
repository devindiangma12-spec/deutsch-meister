import { useState } from 'react'
import Icon from "@/components/Icon";
import { ChevronLeft, ChevronRight, Volume2 } from 'lucide-react'
import interviewData from '../data/interview/interview-questions.json'

export default function InterviewPrep({ apiKey }) {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [userAnswer, setUserAnswer] = useState('')
  const [showModelAnswer, setShowModelAnswer] = useState(false)
  const [activeTab, setActiveTab] = useState('model') // 'model' or 'english' or 'hinglish'

  const questions = interviewData.interviewQuestions
  const currentQuestion = questions[currentQuestionIndex]

  const handleNext = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1)
      setUserAnswer('')
      setShowModelAnswer(false)
    }
  }

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1)
      setUserAnswer('')
      setShowModelAnswer(false)
    }
  }

  const handleSpeechSynthesis = (text) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = 'de-DE'
      speechSynthesis.speak(utterance)
    }
  }

  return (
    <div className="max-w-4xl mx-auto p-8">
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
          <Icon name="briefcase" /> German Job Interview Prep
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Question {currentQuestionIndex + 1} of {questions.length}
        </p>
      </div>

      {/* Progress */}
      <div className="mb-8">
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
          <div
            className="bg-primary h-2 rounded-full transition-all"
            style={{
              width: `${((currentQuestionIndex + 1) / questions.length) * 100}%`
            }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Panel - Question & User Answer */}
        <div className="space-y-6">
          {/* Interview Question */}
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white p-8 rounded-lg shadow-lg">
            <p className="text-sm opacity-90 mb-2">Interview Question (Deutsch)</p>
            <h2 className="text-2xl font-bold mb-4">{currentQuestion.question}</h2>
            <button
              onClick={() => handleSpeechSynthesis(currentQuestion.question)}
              className="flex items-center gap-2 bg-white/20 hover:bg-white/30 px-4 py-2 rounded                transition-all font-semibold"            >
              <Volume2 size={18} />
              Listen
            </button>
          </div>

          {/* Translations */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded">
              <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2">ENGLISH</p>
              <p className="text-sm text-gray-900 dark:text-white">
                {currentQuestion.englishTranslation}
              </p>
            </div>
            <div className="bg-orange-50 dark:bg-orange-900/20 p-4 rounded">
              <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2">HINGLISH</p>
              <p className="text-sm text-gray-900 dark:text-white">
                {currentQuestion.hinglishTranslation}
              </p>
            </div>
          </div>

          {/* User Answer Textarea */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2">
              Your Answer (Practice speaking/writing):
            </label>
            <textarea
              value={userAnswer}
              onChange={(e) => setUserAnswer(e.target.value)}
              placeholder="Type your answer in German and compare with the model answer..."
              className="w-full h-40 px-4 py-3 border-2 border-gray-300 dark:border-gray-600                rounded-lg focus:outline-none focus:border-primary dark:bg-gray-700
                dark:text-white transition-colors resize-none"            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
              <Icon name="bulb" /> Tip: Practice speaking aloud before typing your answer!
            </p>
          </div>
        </div>

        {/* Right Panel - Model Answer */}
        <div className="space-y-6">
          <button
            onClick={() => setShowModelAnswer(!showModelAnswer)}
            className="w-full bg-primary hover:bg-primary/90 text-white font-bold py-3 px-6 rounded-lg              transition-all"          >
            {showModelAnswer ? ' Hide' : ' Show'} Model Answer
          </button>

          {showModelAnswer && (
            <div className="space-y-4">
              {/* Tabs */}
              <div className="flex gap-2 border-b border-gray-200 dark:border-gray-700">
                <button
                  onClick={() => setActiveTab('model')}
                  className={`pb-2 px-4 font-semibold border-b-2 transition-colors
                    ${activeTab === 'model'
                      ? 'border-primary text-primary'
                      : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                    }
                  `}
                >
                  <Icon name="flag-de" /> German
                </button>
                <button
                  onClick={() => setActiveTab('english')}
                  className={`pb-2 px-4 font-semibold border-b-2 transition-colors
                    ${activeTab === 'english'
                      ? 'border-primary text-primary'
                      : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                    }
                  `}
                >
                  <Icon name="globe" /> English
                </button>
                <button
                  onClick={() => setActiveTab('hinglish')}
                  className={`pb-2 px-4 font-semibold border-b-2 transition-colors
                    ${activeTab === 'hinglish'
                      ? 'border-primary text-primary'
                      : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                    }
                  `}
                >
                   Hinglish
                </button>
              </div>

              {/* Answer Content */}
              <div className="bg-gray-50 dark:bg-gray-800 p-6 rounded-lg border-l-4 border-primary">
                {activeTab === 'model' && (
                  <>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2 font-semibold">
                      Model Answer (Native Level)
                    </p>
                    <p className="text-gray-900 dark:text-white leading-relaxed">
                      {currentQuestion.modelAnswer}
                    </p>
                    <button
                      onClick={() => handleSpeechSynthesis(currentQuestion.modelAnswer)}
                      className="mt-4 flex items-center gap-2 bg-primary hover:bg-primary/90                        text-white px-4 py-2 rounded font-semibold transition-all"                    >
                      <Volume2 size={18} />
                      Listen to Native
                    </button>
                  </>
                )}

                {activeTab === 'english' && (
                  <>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2 font-semibold">
                      English Translation
                    </p>
                    <p className="text-gray-900 dark:text-white leading-relaxed">
                      {currentQuestion.englishModelAnswer}
                    </p>
                  </>
                )}

                {activeTab === 'hinglish' && (
                  <>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2 font-semibold">
                      Hinglish Explanation
                    </p>
                    <p className="text-gray-900 dark:text-white leading-relaxed">
                      {currentQuestion.hinglishModelAnswer}
                    </p>
                  </>
                )}
              </div>

              {/* Tips */}
              <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded border-l-4 border-yellow-400">
                <p className="font-semibold text-gray-900 dark:text-white mb-2"><Icon name="bulb" /> Tips for Success:</p>
                <ul className="text-sm text-gray-700 dark:text-gray-300 space-y-1">
                  {currentQuestion.tips.map((tip, idx) => (
                    <li key={idx} className="flex gap-2">
                      <span>•</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <div className="flex gap-4 justify-between mt-12">
        <button
          onClick={handlePrevious}
          disabled={currentQuestionIndex === 0}
          className="flex items-center gap-2 px-6 py-3 bg-gray-200 dark:bg-gray-700            text-gray-900 dark:text-white rounded-lg font-semibold
            hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"        >
          <ChevronLeft size={20} />
          Previous
        </button>

        <button
          onClick={handleNext}
          disabled={currentQuestionIndex === questions.length - 1}
          className="flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-lg font-semibold            hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"        >
          Next
          <ChevronRight size={20} />
        </button>
      </div>

      {/* Note about AI Tutor */}
      {apiKey && (
        <div className="mt-8 bg-blue-50 dark:bg-blue-900/20 p-4 rounded border border-blue-200 dark:border-blue-800">
          <p className="text-sm text-blue-900 dark:text-blue-200">
            <Icon name="spark" /> <span className="font-semibold">AI Tutor Enabled:</span> You can ask the AI tutor for roleplay practice!
          </p>
        </div>
      )}
    </div>
  )
}

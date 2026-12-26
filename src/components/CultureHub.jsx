import { useState } from 'react'
import Icon from "@/components/Icon";
import { ChevronLeft, ChevronRight } from 'lucide-react'
import cultureData from '../data/culture/culture-cards.json'

export default function CultureHub() {
  const [currentCardIndex, setCurrentCardIndex] = useState(0)
  const [expandedCards, setExpandedCards] = useState({})

  const cards = cultureData.cultureCards

  const handleNext = () => {
    if (currentCardIndex < cards.length - 1) {
      setCurrentCardIndex(currentCardIndex + 1)
    }
  }

  const handlePrevious = () => {
    if (currentCardIndex > 0) {
      setCurrentCardIndex(currentCardIndex - 1)
    }
  }

  const toggleExpanded = (id) => {
    setExpandedCards(prev => ({
      ...prev,
      [id]: !prev[id]
    }))
  }

  const currentCard = cards[currentCardIndex]

  return (
    <div className="max-w-4xl mx-auto p-8">
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
          <Icon name="globe" /> German Culture Hub
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Learn about German culture, traditions, and etiquette
        </p>
      </div>

      {/* Featured Card */}
      <div className="mb-12">
        <h2 className="text-sm font-semibold text-gray-600 dark:text-gray-400 mb-4 uppercase">
          Featured Culture Card
        </h2>
        
        <div className="bg-gradient-to-br from-purple-500 via-pink-500 to-red-500 text-white p-8 rounded-xl shadow-2xl">
          <div className="mb-4">
            <h3 className="text-3xl font-bold mb-2">{currentCard.title}</h3>
            <p className="text-purple-100">Card {currentCardIndex + 1} of {cards.length}</p>
          </div>

          <p className="text-lg leading-relaxed mb-6">
            {currentCard.content}
          </p>

          <div className="bg-white/20 p-4 rounded-lg backdrop-blur-sm border border-white/30 mb-6">
            <p className="text-sm text-purple-100 font-semibold mb-2">Hinglish Explanation:</p>
            <p className="text-white">{currentCard.hinglish}</p>
          </div>

          <div className="bg-green-500/30 p-4 rounded-lg border-l-4 border-green-300">
            <p className="text-sm font-semibold text-green-100 mb-1"><Icon name="bulb" /> Tip:</p>
            <p className="text-white">{currentCard.tip}</p>
          </div>
        </div>

        {/* Navigation */}
        <div className="flex gap-4 justify-between mt-6">
          <button
            onClick={handlePrevious}
            disabled={currentCardIndex === 0}
            className="flex items-center gap-2 px-6 py-3 bg-gray-200 dark:bg-gray-700              text-gray-900 dark:text-white rounded-lg font-semibold
              hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"          >
            <ChevronLeft size={20} />
            Previous
          </button>

          <button
            onClick={handleNext}
            disabled={currentCardIndex === cards.length - 1}
            className="flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-lg font-semibold              hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"          >
            Next
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      {/* All Culture Cards */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
          <Icon name="books" /> All Culture Topics
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {cards.map((card, idx) => (
            <div
              key={card.id}
              onClick={() => toggleExpanded(card.id)}
              className="cursor-pointer bg-white dark:bg-gray-800 rounded-lg shadow-md                hover:shadow-lg transition-all hover:scale-105 overflow-hidden"            >
              <div className={`p-6 ${
                idx % 3 === 0 ? 'bg-gradient-to-br from-blue-400 to-blue-600' :
                idx % 3 === 1 ? 'bg-gradient-to-br from-green-400 to-green-600' :
                'bg-gradient-to-br from-orange-400 to-orange-600'
              } text-white`}>
                <h3 className="text-xl font-bold">{card.title}</h3>
              </div>

              <div className="p-6">
                <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                  {card.content}
                </p>

                {expandedCards[card.id] && (
                  <div className="mt-4 space-y-3 border-t border-gray-200 dark:border-gray-700 pt-4">
                    <div>
                      <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">
                        Hinglish:
                      </p>
                      <p className="text-sm text-gray-700 dark:text-gray-300">
                        {card.hinglish}
                      </p>
                    </div>
                    <div className="bg-yellow-50 dark:bg-yellow-900/20 p-3 rounded">
                      <p className="text-sm font-semibold text-yellow-900 dark:text-yellow-200">
                        <Icon name="bulb" /> {card.tip}
                      </p>
                    </div>
                  </div>
                )}

                <p className="text-xs text-gray-500 dark:text-gray-400 mt-4">
                  {expandedCards[card.id] ? '▼ Collapse' : ' Expand for details'}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Culture Learning Tips */}
      <div className="mt-12 bg-gradient-to-r from-indigo-100 to-purple-100 dark:from-indigo-900/30 dark:to-purple-900/30        border border-indigo-300 dark:border-indigo-700 p-8 rounded-lg">        <h3 className="text-2xl font-bold text-indigo-900 dark:text-indigo-100 mb-4">
          <Icon name="grad" /> Cultural Learning Tips
        </h3>
        <ul className="space-y-3 text-indigo-800 dark:text-indigo-200">
          <li className="flex gap-3">
            <span className="text-2xl"><Icon name="check" /> </span>
            <span>Understand that culture is contextual—formal vs. informal settings matter in Germany</span>
          </li>
          <li className="flex gap-3">
            <span className="text-2xl"><Icon name="check" /> </span>
            <span>Germans value punctuality, efficiency, and directness—these aren't rude, they're respectful</span>
          </li>
          <li className="flex gap-3">
            <span className="text-2xl"><Icon name="check" /> </span>
            <span>Take time to learn regional differences—Bavaria is very different from Berlin!</span>
          </li>
          <li className="flex gap-3">
            <span className="text-2xl"><Icon name="check" /> </span>
            <span>Gemütlichkeit (coziness) is core to German life—slow down and enjoy moments</span>
          </li>
          <li className="flex gap-3">
            <span className="text-2xl"><Icon name="check" /> </span>
            <span>Environmental consciousness is serious—recycling, sustainability, and conservation matter</span>
          </li>
          <li className="flex gap-3">
            <span className="text-2xl"><Icon name="check" /> </span>
            <span>When in doubt about formality, ask! Germans appreciate genuine interest in their culture</span>
          </li>
        </ul>
      </div>
    </div>
  )
}

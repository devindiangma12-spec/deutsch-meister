import vocabData from '../data/vocabulary.json'
import a1 from '../data/lessons/a1-lessons.json'
import a2 from '../data/lessons/a2-lessons.json'
import b1 from '../data/lessons/b1-lessons.json'
import b2 from '../data/lessons/b2-lessons.json'
import c1 from '../data/lessons/c1-lessons.json'
import c2 from '../data/lessons/c2-lessons.json'
import quizzesData from '../data/quizzes/all-quizzes.json'
import cultureData from '../data/culture/culture-cards.json'
import interviewData from '../data/interview/interview-questions.json'
import placementData from '../data/tests/placement-test.json'

export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']
export const LEVEL_NAMES = {
  A1: 'Beginner', A2: 'Elementary', B1: 'Intermediate',
  B2: 'Upper intermediate', C1: 'Advanced', C2: 'Proficient',
}

export const vocabulary = vocabData.vocabulary
export const themes = [...new Set(vocabulary.map((w) => w.theme))].sort()

const lessonFiles = { A1: a1, A2: a2, B1: b1, B2: b2, C1: c1, C2: c2 }
export const lessonsByLevel = Object.fromEntries(
  LEVELS.map((level) => [
    level,
    (lessonFiles[level].modules || []).flatMap((mod) =>
      (mod.lessons || []).map((lesson) => ({ ...lesson, level, module: mod.title })),
    ),
  ]),
)
export const allLessons = LEVELS.flatMap((level) => lessonsByLevel[level])

export const curatedQuizzes = quizzesData.quizzes
export const cultureCards = cultureData.cultureCards
export const interviewQuestions = interviewData.interviewQuestions
export const placementTests = placementData.placementTests

// Real counts, computed from the bundled data — never hard-coded marketing numbers.
export const stats = {
  words: vocabulary.length,
  lessons: allLessons.length,
  quizQuestions: curatedQuizzes.reduce((n, q) => n + q.questions.length, 0),
  cultureCards: cultureCards.length,
  interviewQuestions: interviewQuestions.length,
}

export function speakGerman(text) {
  if (!('speechSynthesis' in window)) return false
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'de-DE'
  utterance.rate = 0.9
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang.startsWith('de'))
  if (voice) utterance.voice = voice
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(utterance)
  return true
}

export function shuffle(arr) {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

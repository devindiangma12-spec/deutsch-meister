import { useCallback, useEffect, useState } from 'react'

const KEY = 'deutsch-meister:v1'

export const XP = { review: 2, quizCorrect: 5, lesson: 10 }

const empty = {
  name: '',
  dailyGoal: 30,
  showHinglish: true,
  level: 'A1',
  xp: 0,
  activity: {}, // 'YYYY-MM-DD' -> xp earned that day
  cards: {}, // wordId -> { reps, intervalDays, due (ISO date), lapses }
  completedLessons: {}, // lessonId -> ISO date
  quizBest: {}, // quizId -> { score, total }
  placementLevel: null,
}

export function todayKey(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...empty, ...JSON.parse(raw) }
  } catch { /* corrupted storage falls back to a fresh profile */ }
  return empty
}

export function useProgress() {
  const [state, setState] = useState(load)

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* storage full/blocked */ }
  }, [state])

  const update = useCallback((fn) => setState((prev) => fn(prev)), [])

  const awardXp = useCallback((amount) => {
    setState((prev) => {
      const day = todayKey()
      return {
        ...prev,
        xp: prev.xp + amount,
        activity: { ...prev.activity, [day]: (prev.activity[day] || 0) + amount },
      }
    })
  }, [])

  const reset = useCallback(() => setState(empty), [])
  const replace = useCallback((next) => setState({ ...empty, ...next }), [])

  return { state, update, awardXp, reset, replace }
}

/** Consecutive days with activity, counting today or yesterday as the anchor. */
export function currentStreak(activity) {
  let streak = 0
  const cursor = new Date()
  if (!activity[todayKey(cursor)]) cursor.setDate(cursor.getDate() - 1)
  while (activity[todayKey(cursor)]) {
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

/**
 * Spaced-repetition-lite (SM-2 inspired): each grade sets the next interval.
 * again -> 10 minutes, hard -> 1 day, good -> grows x2.2, easy -> grows x3.2.
 */
export function gradeCard(card, grade) {
  const now = Date.now()
  const prevInterval = card?.intervalDays || 0
  const reps = (card?.reps || 0) + 1
  let intervalDays
  if (grade === 'again') intervalDays = 10 / (60 * 24)
  else if (grade === 'hard') intervalDays = Math.max(1, prevInterval * 1.2)
  else if (grade === 'good') intervalDays = prevInterval < 1 ? 1 : prevInterval * 2.2
  else intervalDays = prevInterval < 1 ? 3 : prevInterval * 3.2
  return {
    reps,
    intervalDays: Math.round(intervalDays * 100) / 100,
    due: new Date(now + intervalDays * 86400000).toISOString(),
    lapses: (card?.lapses || 0) + (grade === 'again' ? 1 : 0),
    lastGrade: grade,
  }
}

export function isDue(card) {
  return !card || new Date(card.due) <= new Date()
}

export function isMastered(card) {
  return Boolean(card && card.intervalDays >= 21)
}

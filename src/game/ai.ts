import { valid, score, same, randomIndex, type Score } from './numbers'

export type Difficulty = 'Easy' | 'Medium' | 'Hard'
export interface Attempt {
  digits: string
  feedback: Score
}

let pool: string[] | undefined
function numbers() {
  return (pool ??= Array.from({ length: 9000 }, (_, i) => String(i + 1000)).filter(valid))
}
export function candidates(history: Attempt[]) {
  return numbers().filter((n) =>
    history.every(({ digits, feedback }) => same(score(n, digits), feedback))
  )
}

// Minimize the expected size of the surviving pool after the next clue.
function expectedCost(guess: string, remaining: string[]) {
  const buckets = new Uint16Array(21)
  let cost = 0
  for (const secret of remaining) {
    const s = score(secret, guess)
    cost += 2 * buckets[5 * s.exact + s.misplaced]++ + 1
  }
  return cost
}

export function chooseGuess(history: Attempt[], difficulty: Difficulty): string {
  const remaining = candidates(history)
  const pick = (list: string[]) => list[randomIndex(list.length)]
  if (!remaining.length) throw Error('Inconsistent AI history')
  if (!history.length || remaining.length === 1) return pick(remaining)
  if (difficulty === 'Easy' && history.length < 8 && history.length % 2) {
    // Explore numbers consistent with just the most recent clue.
    return pick(candidates(history.slice(-1)).filter((n) => !history.some((h) => h.digits === n)))
  }
  if (difficulty !== 'Hard') return pick(remaining)
  let best = remaining[0],
    cost = Infinity
  const sampleSize = Math.min(remaining.length, 90)
  for (let i = 0; i < sampleSize; i++) {
    const j = i + randomIndex(remaining.length - i)
    ;[remaining[i], remaining[j]] = [remaining[j], remaining[i]]
    const c = expectedCost(remaining[i], remaining)
    if (c < cost) {
      cost = c
      best = remaining[i]
    }
  }
  return best
}

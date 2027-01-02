import { randomIndex, valid, score, same, type Score } from './numbers'
import type { Difficulty } from './ai'

export interface HigherRules {
  digits: number
  assist: boolean
}
export const defaultRules: HigherRules = { digits: 4, assist: true }
export const presets = { Quick: 2, Easy: 3, Normal: 4, Hard: 6, Extreme: 9 } as const
export type Hint = 'HIGHER' | 'LOWER' | 'CORRECT'
export type Clue = Score | Hint
export interface Guess {
  digits: string
  feedback: Clue
}
export const validLength = (n: unknown): n is number =>
  typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 9
export function limits(length: number) {
  if (!validLength(length)) throw RangeError('Invalid length')
  return { low: 10 ** (length - 1), high: 10 ** length - 1 }
}
export const validNumber = (n: unknown, length: number): n is string =>
  validLength(length) &&
  typeof n === 'string' &&
  n.length === length &&
  n[0] !== '0' &&
  !/[^0-9]/.test(n)
export const validate = (value: string, r?: HigherRules) =>
  r ? validNumber(value, r.digits) : valid(value)
export const compare = (secret: string, guess: string): Hint =>
  secret === guess ? 'CORRECT' : Number(secret) > Number(guess) ? 'HIGHER' : 'LOWER'
export const evaluate = (secret: string, guess: string, r?: HigherRules): Clue =>
  r ? compare(secret, guess) : score(secret, guess)
export function equal(a: Clue, b: Clue) {
  return typeof a === 'string' || typeof b === 'string' ? a === b : same(a, b)
}
export function remaining(length: number, attempts: Guess[]) {
  let { low, high } = limits(length)
  for (const { digits, feedback } of attempts) {
    if (feedback === 'HIGHER') low = Math.max(low, Number(digits) + 1)
    if (feedback === 'LOWER') high = Math.min(high, Number(digits) - 1)
    if (feedback === 'CORRECT') {
      low = Math.max(low, Number(digits))
      high = Math.min(high, Number(digits))
    }
  }
  return { low, high }
}
export function higherAI(length: number, attempts: Guess[], level: Difficulty) {
  const { low, high } = remaining(length, attempts)
  const size = high - low + 1
  if (size < 1) throw Error('Inconsistent clues')
  if (level === 'Hard') return String(Math.floor((low + high) / 2))
  const margin = level === 'Medium' ? Math.floor(size / 4) : 0
  return String(low + margin + randomIndex(size - 2 * margin))
}
export const randomSecret = (length: number) => higherAI(length, [], 'Easy')

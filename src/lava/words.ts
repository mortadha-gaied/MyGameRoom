import { randomIndex } from '../game/numbers'
import { bank } from './bank'
export const langs = ['en', 'fr', 'ar'] as const
export type Lang = (typeof langs)[number]
export const categories = ['off', ...Object.keys(bank)] as const
export type Category = keyof typeof bank | 'off'
export const presets = {
  Easy: { min: 4, max: 6, lives: 8 },
  Normal: { min: 5, max: 9, lives: 6 },
  Hard: { min: 7, max: 12, lives: 5 },
  Extreme: { min: 8, max: 15, lives: 4 },
}
export type Level = 'Easy' | 'Medium' | 'Hard'
export interface Rules {
  lang: Lang
  category: Category
  min: number
  max: number
  lives: number
  timer: number
  best: number
  hints: boolean
}
export const defaults: Rules = {
  ...presets.Normal,
  lang: 'en',
  category: 'off',
  timer: 0,
  best: 1,
  hints: false,
}
export const integer = (n: unknown, min: number, max: number): n is number =>
  typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max
export function validRules(r: Rules) {
  return (
    !!r &&
    langs.includes(r.lang) &&
    categories.includes(r.category) &&
    integer(r.min, 3, 15) &&
    integer(r.max, r.min, 15) &&
    integer(r.lives, 4, 8) &&
    [0, 15, 30, 60].includes(r.timer) &&
    [1, 3, 5, 7].includes(r.best) &&
    typeof r.hints === 'boolean'
  )
}
export const alphabet = (lang: Lang) =>
  Array.from(lang === 'ar' ? 'ابتثجحخدذرزسشصضطظعغفقكلمنهويءة' : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ')
export function glyphs(word: string, lang: Lang) {
  const raw = word.normalize('NFC')
  if (lang === 'ar') {
    if (!/^(?:[ء-غف-يٱ][\u064B-\u0652\u0670]*)+$/u.test(raw)) return []
    return raw.match(/[ء-غف-يٱ][\u064B-\u0652\u0670]*/gu) ?? []
  }
  if (!(lang === 'en' ? /^[a-zA-Z]+$/ : /^[a-zA-ZÀÂÄÆÇÉÈÊËÎÏÔÖŒÙÛÜŸàâäæçéèêëîïôöœùûüÿ]+$/).test(raw))
    return []
  return Array.from(raw.toUpperCase())
}
export const base = (g: string) =>
  g
    .normalize('NFC')
    .replace(/[أإآٱ]/gu, 'ا')
    .replace(/ؤ/gu, 'و')
    .replace(/[ئى]/gu, 'ي')
    .replace(/Œ/g, 'O')
    .replace(/Æ/g, 'A')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
export const normalized = (word: string, lang: Lang) => glyphs(word, lang).map(base).join('')
export function allowed(word: unknown, r: Rules): word is string {
  if (typeof word !== 'string' || word.length > 96) return false
  return integer(glyphs(word, r.lang).length, r.min, r.max)
}
export function pool(r: Rules) {
  const groups = r.category === 'off' ? Object.values(bank) : [bank[r.category]]
  return [
    ...new Set(
      groups.flatMap((row) => row[langs.indexOf(r.lang)].split(' ')).filter((w) => allowed(w, r))
    ),
  ]
}
export const pick = <T>(items: readonly T[]) => items[randomIndex(items.length)]
export type Hit = [number, string]
export interface Clue {
  letter: string
  hits: Hit[]
}
export function hits(word: string, lang: Lang, letter: string): Hit[] {
  const answer: Hit[] = []
  glyphs(word, lang).forEach((glyph, i) => {
    if (base(glyph) === letter) answer.push([i, glyph])
  })
  return answer
}
export const unused = (lang: Lang, clues: Clue[], removed: string[]) =>
  alphabet(lang).filter((x) => !removed.includes(x) && !clues.some((c) => c.letter === x))
export function visible(length: number, clues: Clue[]) {
  const cells: string[] = Array(length).fill('')
  for (const clue of clues) for (const [i, char] of clue.hits) cells[i] = char
  return cells
}
const frequency = {
  en: 'ETAOINSHRDLUCMFPGWYBVKXJQZ',
  fr: 'ESAITNRULODCMPVQFBGHJXYZKW',
  ar: 'اليمونرتبةسعدفقحهجكخزصطشذضثظغء',
}
// Only public information crosses the boundary into the solver.
export function guess(level: Level, r: Rules, length: number, clues: Clue[], removed: string[]) {
  const options = unused(r.lang, clues, removed)
  if (level === 'Easy') return pick(options)
  const mask = visible(length, clues).map((x) => x && base(x))
  const candidates = pool(r)
    .map((w) => normalized(w, r.lang))
    .filter(
      (w) =>
        w.length === length &&
        Array.from(w).every((x, i) => (mask[i] ? x === mask[i] : options.includes(x)))
    )
  const score = (letter: string) => {
    const freq = 1 - frequency[r.lang].indexOf(letter) / 32
    if (!candidates.length) return freq
    const groups = new Map<number, number>()
    for (const w of candidates) {
      let pattern = 0
      for (let i = 0; i < w.length; i++) if (w[i] === letter) pattern |= 1 << i
      groups.set(pattern, (groups.get(pattern) || 0) + 1)
    }
    const probability = 1 - (groups.get(0) || 0) / candidates.length
    if (level === 'Medium') return freq * 0.62 + probability * 0.38
    let info = 0
    for (const count of groups.values()) {
      const p = count / candidates.length
      info -= p * Math.log2(p)
    }
    return info + probability * (candidates.length <= 2 ? 2 : 1) + freq * 0.01
  }
  return options.map((x) => ({ x, value: score(x) })).sort((a, b) => b.value - a.value)[0].x
}

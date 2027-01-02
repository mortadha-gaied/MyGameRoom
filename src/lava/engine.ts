import { token } from '../game/commitment'
import type { Session } from '../multiplayer/transport'
import type { Packet } from './online'
import {
  validRules,
  allowed,
  alphabet,
  glyphs,
  base,
  guess,
  hits,
  integer,
  normalized,
  unused,
  pick,
  pool,
  visible,
  type Rules,
  type Level,
  type Clue,
  type Hit,
} from './words'
export type Side = 0 | 1
export type Pair<T> = [T, T]
export type Result = Side | 'draw' | null
export type Mode = 'local' | 'ai' | 'solo' | 'online'
export const pets = [
  'fox',
  'kitten',
  'puppy',
  'rabbit',
  'panda',
  'penguin',
  'hamster',
  'dragon',
] as const
export const colors = ['natural', 'berry', 'mint', 'sky'] as const
export const gear = ['none', 'crown', 'cap', 'scarf', 'glasses', 'bow', 'star'] as const
export const themes = ['cave', 'temple', 'lab', 'castle', 'candy'] as const
export type Theme = (typeof themes)[number]
export interface Look {
  pet: (typeof pets)[number]
  color: (typeof colors)[number]
  item: (typeof gear)[number]
}
export const fox: Look = { pet: 'fox', item: 'none', color: 'natural' }
export const validLook = (l: Look) =>
  !!l && pets.includes(l.pet) && colors.includes(l.color) && gear.includes(l.item)
export interface Player {
  name: string
  look: Look
  word: string
  salt: string
  wordHash: string
  size: number
  guesses: Clue[]
  removed: string[]
  pending: boolean
  letter: string
  nonce: string
  lock: string
  feedback: Hit[] | null
  again: boolean
}
export interface Match extends Session<Packet> {
  mode: Mode
  level: Level
  rules: Rules
  people: Pair<Player>
  me: Side
  pass: boolean
  configured: boolean
  index: number
  score: Pair<number>
  result: Result
  verified: boolean
  invalid: boolean
  started: number
  ended: number
}
export const other = (x: Side): Side => (x ? 0 : 1)
export const sides = [0, 1] as const
export const id = (s: Match) => s.session + '-' + s.index
export const round = (s: Match) => s.people[0].guesses.length + 1
export const playable = (s: Match) =>
  s.configured &&
  !s.invalid &&
  s.result === null &&
  s.people[1].size > 0 &&
  (s.mode === 'solo' || s.people[0].size > 0)
export const lives = (r: Rules, log: Clue[]) =>
  Math.max(0, r.lives - log.filter((c) => !c.hits.length).length)
export const descent = (remaining: number, max: number) => Math.max(0, Math.min(1, 1 - remaining / max))
export const target = (s: Match) => Math.ceil(s.rules.best / 2)
export const finished = (s: Match) => s.rules.best === 1 || Math.max(...s.score) >= target(s)
export const options = (s: Match, i: Side) =>
  unused(s.rules.lang, s.people[i].guesses, s.people[i].removed)
export function outcome(s: Match): Result {
  const [a, b] = sides.map((i) => visible(s.people[other(i)].size, s.people[i].guesses).every(Boolean))
  const [x, y] = s.people.map((p) => lives(s.rules, p.guesses) === 0)
  if (s.mode === 'solo') return a ? 0 : x ? 1 : null
  // Two terminal events in one simultaneous turn cancel, including solve versus exhaustion.
  if ((a || x) && (b || y)) return 'draw'
  return a || y ? 0 : b || x ? 1 : null
}
function player(name: string, look: Look): Player {
  return {
    name,
    look,
    word: '',
    salt: '',
    wordHash: '',
    size: 0,
    guesses: [],
    removed: [],
    pending: false,
    letter: '',
    nonce: '',
    lock: '',
    feedback: null,
    again: false,
  }
}
export function setSecret(s: Match, i: Side, word: string, look: Look) {
  const p = s.people[i]
  if (
    !s.configured ||
    s.invalid ||
    s.result !== null ||
    p.size ||
    !validLook(look) ||
    !allowed(word, s.rules)
  )
    return false
  p.word = word.normalize('NFC')
  p.size = glyphs(word, s.rules.lang).length
  p.look = look
  if (playable(s)) s.started = Date.now()
  return true
}
function computer(s: Match) {
  if (s.mode === 'ai' || s.mode === 'solo') {
    const words = pool(s.rules)
    if (!words.length) throw Error('empty word bank')
    setSecret(s, 1, pick(words), { ...fox, pet: pick(pets.filter((x) => x !== s.people[0].look.pet)) })
  }
}
export function create(
  mode: Mode,
  rules: Rules,
  name: string,
  rival: string,
  look = fox,
  level: Level = 'Medium',
  code = '',
  me: Side = 0
): Match {
  if (!validRules(rules) || !validLook(look)) throw Error('invalid configuration')
  const left = player(name, look),
    right = player(rival, { ...fox, pet: 'dragon' })
  const s: Match = {
    mode,
    rules,
    me,
    role: me ? 'guest' : 'host',
    level,
    code,
    name,
    session: me ? '' : token(),
    player: token(),
    remote: '',
    received: 0,
    sent: [],
    people: me ? [right, left] : [left, right],
    index: 1,
    score: [0, 0],
    result: null,
    invalid: false,
    pass: false,
    verified: false,
    configured: !me,
    started: 0,
    ended: 0,
  }
  computer(s)
  return s
}
export function next(s: Match) {
  if (!s.verified || s.invalid || s.result === null) return
  if (finished(s)) s.score = [0, 0]
  for (const i of sides) s.people[i] = player(s.people[i].name, s.people[i].look)
  s.result = null
  s.index++
  s.started = 0
  s.ended = 0
  s.verified = false
  if (s.mode === 'local') {
    s.me = 0
    s.pass = true
  }
  computer(s)
}
export function available(s: Match, i: Side, letter: string) {
  const p = s.people[i]
  return playable(s) && !p.pending && !p.lock && !p.letter && options(s, i).includes(letter)
}
export function validFeedback(s: Match, i: Side, answer: Hit[]) {
  const p = s.people[i],
    size = s.people[other(i)].size
  const prior = visible(size, p.guesses)
  return (
    !!p.letter &&
    Array.isArray(answer) &&
    answer.length <= size &&
    answer.every(
      (h, k) =>
        Array.isArray(h) &&
        h.length === 2 &&
        integer(h[0], 0, size - 1) &&
        !prior[h[0]] &&
        (!k || h[0] > answer[k - 1][0]) &&
        typeof h[1] === 'string' &&
        h[1].length <= 96 &&
        glyphs(h[1], s.rules.lang).length === 1 &&
        base(h[1]) === p.letter
    )
  )
}
export function finish(s: Match) {
  if (s.verified || s.invalid || s.result === null) return
  s.verified = true
  if (s.result !== 'draw') s.score[s.result]++
}
export function resolve(s: Match) {
  if (!playable(s)) return
  const seats = s.mode === 'solo' ? ([0] as const) : sides
  if (!seats.every((i) => s.people[i].feedback !== null)) return
  for (const i of seats) {
    const p = s.people[i]
    p.guesses.push({ letter: p.letter, hits: p.feedback! })
    p.letter = p.lock = p.nonce = ''
    p.feedback = null
  }
  s.result = outcome(s)
  if (s.result !== null) {
    s.ended = Date.now()
    if (s.mode !== 'online') finish(s)
  }
}
function pass(s: Match) {
  s.me = other(s.me)
  s.pass = true
}
export function offlineWord(s: Match, word: string, look: Look) {
  if (s.mode === 'online' || s.mode === 'solo' || s.pass || !setSecret(s, s.me, word, look)) return false
  if (s.mode === 'local' && !playable(s)) pass(s)
  return true
}
export function offlineTurn(s: Match, letter: string) {
  if (s.mode === 'online' || s.pass || !available(s, s.me, letter)) return false
  s.people[s.me].letter = letter
  if (s.mode === 'local' && !s.people[other(s.me)].letter) {
    pass(s)
    return true
  }
  if (s.mode === 'ai') {
    const cpu = s.people[1]
    cpu.letter = guess(s.level, s.rules, s.people[0].size, cpu.guesses, cpu.removed)
  }
  for (const i of sides) {
    if (i && s.mode === 'solo') continue
    s.people[i].feedback = hits(s.people[other(i)].word, s.rules.lang, s.people[i].letter)
  }
  resolve(s)
  return true
}
export function canHelp(s: Match, i: Side) {
  const p = s.people[i]
  return (
    s.rules.hints &&
    playable(s) &&
    !p.letter &&
    !p.lock &&
    !p.pending &&
    !p.removed.length &&
    options(s, i).length >= 3
  )
}
export function eliminate(s: Match, i: Side) {
  if (!canHelp(s, i)) return []
  const word = normalized(s.people[other(i)].word, s.rules.lang)
  const absent = options(s, i).filter((l) => !word.includes(l))
  if (absent.length < 2) return []
  const a = pick(absent),
    b = pick(absent.filter((x) => x !== a))
  return (s.people[i].removed = [a, b])
}
export const realLetter = (s: Match, x: string) => alphabet(s.rules.lang).includes(x)

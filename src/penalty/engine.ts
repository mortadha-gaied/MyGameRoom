import { token } from '../game/commitment'
import { randomIndex } from '../game/numbers'
import type { Session } from '../multiplayer/transport'
import type { Packet } from './online'
import { findClub } from './teams'

// Always from the spot, facing the net. Layout direction never changes these indices.
export const directions = ['tl', 'tr', 'center', 'bl', 'br'] as const
export type Direction = (typeof directions)[number]
export const validDirection = (x: unknown): x is Direction => directions.some((d) => x === d)
export const formats = [3, 5, 10] as const
export type Level = 'Easy' | 'Medium' | 'Hard'
export type Mode = 'online' | 'local' | 'ai' | 'practice'
export type Seat = 0 | 1
export type Pair<T> = [T, T]
export const seats = [0, 1] as const
export const other = (i: Seat): Seat => (i ? 0 : 1)
export interface Rules {
  kicks: (typeof formats)[number]
  series: boolean
}
export const validRules = (r: Rules) => !!r && formats.includes(r.kicks) && typeof r.series === 'boolean'
export interface Kick {
  taker: Seat
  shot: Direction
  dive: Direction
  goal: boolean
}
export function kick(taker: Seat, shot: Direction, dive: Direction): Kick {
  if (!validDirection(shot) || !validDirection(dive)) throw Error('Invalid direction')
  return { taker, shot, dive, goal: shot !== dive }
}
export function score(log: Kick[], kicks: number) {
  const goals: Pair<number> = [0, 0],
    attempts: Pair<number> = [0, 0]
  for (const k of log) {
    attempts[k.taker]++
    if (k.goal) goals[k.taker]++
  }
  let winner: Seat | null = null
  const sudden = log.length >= 2 * kicks
  if (!sudden || attempts[0] === attempts[1]) {
    for (const i of seats)
      if (goals[i] > goals[other(i)] + Math.max(0, kicks - attempts[other(i)])) winner = i
  }
  return { goals, attempts, winner, sudden }
}
export function totals(log: Kick[], i: Seat) {
  const shots = log.filter((k) => k.taker === i)
  const against = log.length - shots.length,
    goals = shots.filter((k) => k.goal).length
  const saves = log.filter((k) => k.taker !== i && !k.goal).length
  return {
    shots: shots.length,
    goals,
    saves,
    against,
    accuracy: percent(goals, shots.length),
    defense: percent(saves, against),
  }
}
export const percent = (a: number, b: number) => (b ? Math.round((a * 100) / b) : 0)
export interface Match extends Session<Packet> {
  mode: Mode
  rules: Rules
  level: Level
  names: Pair<string>
  teams: Pair<string>
  me: Seat
  first: Seat
  index: number
  log: Kick[]
  wins: Pair<number>
  locks: Pair<string>
  choice: Direction | null
  salt: string
  rematch: Pair<boolean>
  pass: boolean
  invalid: boolean
  started: number
  ended: number
}
export const gameId = (s: Match) => s.session + '-' + s.index
export const taker = (s: Match) => (s.log.length % 2 ? other(s.first) : s.first)
export const complete = (s: Match) => !s.rules.series || Math.max(...s.wins) === 2
export const active = (s: Match) => !!s.started && !s.ended && !s.invalid && !s.pass
export type Setup = {
  mode: Mode
  rules: Rules
  level: Level
  name: string
  rival: string
  club: string
  opponent: string
  code: string
  guest: boolean
}
export const initial: Setup = {
  mode: 'ai',
  rules: { kicks: 5, series: false },
  level: 'Medium',
  name: '',
  rival: '',
  club: 'EST',
  opponent: 'CA',
  code: '',
  guest: false,
}
export function create(cfg: Setup): Match {
  const { mode, rules, level, club, opponent, code, guest } = cfg
  if (!validRules(rules) || !findClub(club) || !findClub(opponent)) throw Error('Invalid setup')
  const me = guest ? 1 : 0,
    online = mode === 'online'
  const name = cfg.name.trim() || (guest ? 'Player 2' : 'Player 1'),
    rival = cfg.rival.trim() || (guest ? 'Player 1' : 'Player 2')
  const first = randomIndex(2) as Seat
  return {
    role: guest ? 'guest' : 'host',
    session: guest ? '' : token(),
    remote: '',
    received: 0,
    player: token(),
    sent: [],
    mode,
    rules,
    level,
    code,
    name,
    names: guest ? [rival, name] : [name, rival],
    teams: guest ? ['', club] : [club, online ? '' : opponent],
    me: mode === 'local' ? first : me,
    first,
    index: 1,
    log: [],
    wins: [0, 0],
    locks: ['', ''],
    salt: '',
    choice: null,
    rematch: [false, false],
    pass: false,
    invalid: false,
    started: online ? 0 : Date.now(),
    ended: 0,
  }
}
export function apply(s: Match, a: Direction, b: Direction) {
  if (!active(s) || !validDirection(a) || !validDirection(b)) return
  const i = taker(s)
  s.log.push(i ? kick(i, b, a) : kick(i, a, b))
  s.locks = ['', '']
  s.choice = null
  s.salt = ''
  const { winner } = score(s.log, s.rules.kicks)
  if (winner !== null) {
    s.wins[winner]++
    s.ended = Date.now()
  }
}
export function next(s: Match) {
  if (!s.ended || s.invalid) return
  if (complete(s)) s.wins = [0, 0]
  s.first = other(s.first)
  if (s.mode === 'local') {
    s.me = s.first
    s.pass = true
  }
  s.started = Date.now()
  s.ended = 0
  s.index++
  s.log = []
  s.rematch = [false, false]
}
// Only completed kicks enter this prediction. Look at the opponent in the role they have now.
export function predict(
  level: Level,
  history: readonly Kick[],
  opponent: Seat,
  shooting: boolean
): Direction {
  const past = history
    .filter((k) => (k.taker === opponent) === shooting)
    .map((k) => (shooting ? k.shot : k.dive))
  if (level === 'Easy' || !past.length) return directions[randomIndex(5)]
  const ranked = directions.map((d) => {
    let weight = 0
    for (let i = 0; i < past.length; i++) {
      if (past[i] !== d) continue
      weight++
      if (level === 'Hard') {
        weight += 3 / (past.length - i)
        for (let n = 1; n <= Math.min(3, i); n++) {
          if (!past.slice(i - n, i).every((x, j) => x === past[past.length - n + j])) break
          weight += n * 2
        }
      }
    }
    return { d, rank: shooting ? weight : -weight }
  })
  const best = Math.max(...ranked.map((x) => x.rank))
  const choices = ranked.filter((x) => x.rank === best)
  return choices[randomIndex(choices.length)].d
}
export function offline(s: Match, d: Direction) {
  if (s.mode === 'online' || !active(s) || !validDirection(d)) return
  if (s.mode === 'local') {
    if (!s.choice) {
      s.choice = d
      s.me = other(s.me)
      s.pass = true
      return
    }
    if (s.me) apply(s, s.choice, d)
    else apply(s, d, s.choice)
  } else apply(s, d, predict(s.mode === 'practice' ? 'Easy' : s.level, s.log, 0, taker(s) === 0))
}

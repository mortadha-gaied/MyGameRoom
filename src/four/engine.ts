import { randomIndex } from '../game/numbers'

export type Seat = 0 | 1
export type Pair<T> = [T, T]
export type Cell = Seat | null
export type Level = 'Easy' | 'Medium' | 'Hard'
export type Mode = 'local' | 'ai' | 'online'
export type Ending = Seat | 'draw' | null
export const other = (p: Seat): Seat => (p === 0 ? 1 : 0)
export const presets = {
  classic: { columns: 7, rows: 6, goal: 4 },
  quick: { columns: 5, rows: 5, goal: 4 },
  grand: { columns: 9, rows: 7, goal: 5 },
}
export interface Rules {
  columns: number
  rows: number
  goal: number
  timer: number
  best: number
  start: Seat | 'random'
}
export const defaults: Rules = { ...presets.classic, timer: 0, best: 1, start: 'random' }
export const timers = [0, 15, 30, 60],
  formats = [1, 3, 5, 7]
export const bounds = { columns: [4, 10], rows: [4, 8], goal: [3, 6] } as const
export const integer = (n: unknown, lo: number, hi: number): n is number =>
  typeof n === 'number' && Number.isInteger(n) && n >= lo && n <= hi
export function validRules(r: Rules) {
  return (
    !!r &&
    integer(r.columns, ...bounds.columns) &&
    integer(r.rows, ...bounds.rows) &&
    integer(r.goal, ...bounds.goal) &&
    r.goal <= Math.min(r.columns, r.rows) &&
    timers.includes(r.timer) &&
    formats.includes(r.best) &&
    (r.start === 'random' || integer(r.start, 0, 1))
  )
}
export interface Drop {
  column: number
  index: number
  seat: Seat
  auto: boolean
}
export interface Game {
  rules: Rules
  cells: Cell[]
  moves: Drop[]
  lines: number[][]
  turn: Seat
  first: Seat
  result: Ending
  scores: Pair<number>
  series: number
  round: number
  started: number
  ended: number
}
export const required = (r: Rules) => Math.floor(r.best / 2) + 1
export const complete = (g: Game) => Math.max(...g.scores) >= required(g.rules)
export function game(
  rules: Rules,
  first: Seat = rules.start === 'random' ? (randomIndex(2) as Seat) : rules.start
): Game {
  if (!validRules(rules) || !integer(first, 0, 1)) throw Error('rules')
  return {
    rules,
    cells: Array(rules.columns * rules.rows).fill(null),
    turn: first,
    first,
    result: null,
    lines: [],
    moves: [],
    scores: [0, 0],
    round: 1,
    series: 1,
    started: Date.now(),
    ended: 0,
  }
}
export function next(g: Game): Game {
  if (g.result === null) return g
  const fresh = game(g.rules, other(g.first))
  return complete(g)
    ? { ...fresh, series: g.series + 1 }
    : { ...fresh, series: g.series, round: g.round + 1, scores: [...g.scores] }
}
export function landing(cells: Cell[], columns: number, column: number) {
  if (!integer(column, 0, columns - 1)) return -1
  for (let i = cells.length - columns + column; i >= 0; i -= columns) if (cells[i] === null) return i
  return -1
}
export function legalColumns(g: Game) {
  const n = g.rules.columns
  return g.result !== null
    ? []
    : Array.from({ length: n }, (_, i) => i)
        .filter((c) => g.cells[c] === null)
        .sort((a, b) => Math.abs(2 * a - n + 1) - Math.abs(2 * b - n + 1))
}
export const axes = [
  [1, 0],
  [0, 1],
  [1, 1],
  [1, -1],
] as const
// Traverse both ways so a single drop can close several full lines, including overlines.
export function winningLines(cells: Cell[], r: Rules, index: number) {
  const seat = cells[index],
    lines: number[][] = []
  if (seat == null) return lines
  const x = index % r.columns,
    y = Math.floor(index / r.columns)
  for (const [dx, dy] of axes) {
    const line = [index]
    for (const sign of [-1, 1]) {
      let col = x + dx * sign,
        row = y + dy * sign
      while (
        col >= 0 &&
        col < r.columns &&
        row >= 0 &&
        row < r.rows &&
        cells[row * r.columns + col] === seat
      ) {
        if (sign < 0) line.unshift(row * r.columns + col)
        else line.push(row * r.columns + col)
        col += dx * sign
        row += dy * sign
      }
    }
    if (line.length >= r.goal) lines.push(line)
  }
  return lines
}
export function play(g: Game, seat: Seat, column: number, auto = false): Game {
  if (
    g.result !== null ||
    seat !== g.turn ||
    (auto && (!g.rules.timer || legalColumns(g)[0] !== column))
  )
    return g
  const index = landing(g.cells, g.rules.columns, column)
  if (index === -1) return g
  const cells = g.cells.slice()
  cells[index] = seat
  const moves = [...g.moves, { column, index, seat, auto }]
  const lines = winningLines(cells, g.rules, index)
  const result: Ending = lines.length ? seat : moves.length === cells.length ? 'draw' : null
  const scores: Pair<number> = [...g.scores]
  if (lines.length) scores[seat]++
  return {
    ...g,
    cells,
    moves,
    lines,
    result,
    scores,
    turn: other(seat),
    ended: result === null ? 0 : Date.now(),
  }
}
export function replay(g: Game, count: number) {
  let copy = game(g.rules, g.first)
  for (const m of g.moves.slice(0, count)) copy = play(copy, m.seat, m.column, m.auto)
  return copy
}
export function soundPosition(g: Game) {
  if (!validRules(g.rules)) return false
  const copy = replay(g, g.moves.length)
  return (
    copy.turn === g.turn &&
    copy.result === g.result &&
    JSON.stringify([copy.cells, copy.moves, copy.lines]) === JSON.stringify([g.cells, g.moves, g.lines])
  )
}
export function position(g: Game) {
  const { columns, rows, goal, best, timer, start } = g.rules
  return [
    columns,
    rows,
    goal,
    best,
    timer,
    start,
    g.series,
    g.round,
    g.first,
    ...g.scores,
    g.moves.map((m) => String.fromCharCode((m.auto ? 65 : 97) + m.column)).join(''),
  ].join('/')
}

import { randomIndex } from '../game/numbers'
import {
  axes,
  legalColumns,
  landing,
  other,
  winningLines,
  type Cell,
  type Game,
  type Level,
  type Rules,
  type Seat,
} from './engine'

function windows(r: Rules) {
  const patterns: number[][] = []
  for (let y = 0; y < r.rows; y++)
    for (let x = 0; x < r.columns; x++) {
      for (const [dx, dy] of axes) {
        const ex = x + (r.goal - 1) * dx,
          ey = y + (r.goal - 1) * dy
        if (ex < 0 || ex >= r.columns || ey < 0 || ey >= r.rows) continue
        patterns.push(Array.from({ length: r.goal }, (_, i) => (y + i * dy) * r.columns + x + i * dx))
      }
    }
  return patterns
}
function evaluate(cells: Cell[], seat: Seat, patterns: number[][], r: Rules) {
  let total = 0
  for (const line of patterns) {
    let mine = 0,
      theirs = 0,
      playable = false
    for (const i of line) {
      if (cells[i] === null) {
        if (cells[i + r.columns] !== null) playable = true
      } else if (cells[i] === seat) mine++
      else theirs++
    }
    if ((mine && theirs) || (!mine && !theirs)) continue
    const n = mine || theirs
    const weight = 6 ** n * (playable && n === r.goal - 1 ? 8 : 1)
    total += mine ? weight : -weight
  }
  for (let i = 0; i < cells.length; i++) {
    if (cells[i] === null) continue
    const center = r.columns - Math.abs(2 * (i % r.columns) - r.columns + 1)
    total += cells[i] === seat ? center : -center
  }
  return total
}
const mate = 1e8
export function choose(g: Game, level: Level, budgetMs = 360) {
  const ordered = legalColumns(g)
  if (!ordered.length) return -1
  if (level === 'Easy') return ordered[randomIndex(ordered.length)]
  const r = g.rules,
    cells = g.cells.slice(),
    me = g.turn
  const stopAt = performance.now() + budgetMs
  const slots = Array.from({ length: r.columns }, (_, c) => landing(cells, r.columns, c))
  const win = (at: number) => winningLines(cells, r, at).length > 0
  for (const seat of [me, other(me)])
    for (const col of ordered) {
      const at = slots[col]
      cells[at] = seat
      const wins = win(at)
      cells[at] = null
      if (wins) return col
    }
  const patterns = windows(r)
  let best = ordered[0],
    visited = 0
  const limit = {}
  // Iterative deepening retains the strongest complete pass if the worker runs out of time.
  function search(seat: Seat, depth: number, alpha: number, beta: number, ply: number): number {
    if ((++visited & 127) === 0 && performance.now() > stopAt) throw limit
    if (depth === 0) return evaluate(cells, seat, patterns, r)
    let score = -Infinity
    for (const c of ordered) {
      const at = slots[c]
      if (at < 0) continue
      cells[at] = seat
      slots[c] -= r.columns
      const v = win(at) ? mate - ply : -search(other(seat), depth - 1, -beta, -alpha, ply + 1)
      cells[at] = null
      slots[c] += r.columns
      score = Math.max(score, v)
      alpha = Math.max(alpha, score)
      if (alpha >= beta) break
    }
    return score === -Infinity ? 0 : score
  }
  try {
    for (
      let depth = 1;
      depth <= Math.min(level === 'Hard' ? 10 : 1, cells.length - g.moves.length);
      depth++
    ) {
      let highest = -Infinity,
        candidate = best
      for (const c of [best, ...ordered.filter((c) => c !== best)]) {
        const at = slots[c]
        cells[at] = me
        slots[c] -= r.columns
        const value = -search(other(me), depth - 1, -Infinity, -highest, 1)
        cells[at] = null
        slots[c] += r.columns
        if (value > highest) {
          highest = value
          candidate = c
        }
      }
      best = candidate
      if (Math.abs(highest) > mate / 2 || performance.now() > stopAt) break
    }
  } catch (e) {
    if (e !== limit) throw e
  }
  return best
}

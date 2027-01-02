import { randomIndex } from '../game/numbers'
import { available, fresh, legal, type Battle } from './engine'
import { area, bombSize, other, placements, sections, type Action, type Ship, type Kind } from './rules'

export const options = (size: number) => Array.from({ length: size * size }, (_, i) => i)
const pick = <T>(items: T[]) => items[randomIndex(items.length)]
const order = (kind: Kind, cell: number): Action => ({ kind, cell })
export function randomAttack(b: Battle) {
  const marks = b.boards[other(b.turn)].marks
  return order('fire', pick(options(b.rules.size).filter((c) => fresh(marks[c]))))
}

// Only public marks, revealed ship classes, and previous scan results affect the hunt.
export function heatMap(b: Battle) {
  const { size: n, difficulty } = b.rules
  const { marks, sunk } = b.boards[other(b.turn)]
  const values = options(n).map((c) => (fresh(marks[c]) ? 1 : 0))
  for (const type of b.rules.types) {
    if (sunk.includes(type)) continue
    for (const p of placements(type, n)) {
      const cells = sections(p, n)
      if (cells.some((c) => marks[c] === 'sunk' || marks[c] === 'miss' || marks[c] === 'mine')) continue
      const hits = cells.filter((c) => marks[c] === 'hit')
      for (const c of cells) {
        if (!fresh(marks[c])) continue
        const adjacent = hits.some((h) => Math.abs(h - c) === (p.vertical ? n : 1))
        if (adjacent) values[c] += hits.length ** 2 * 35
        if (difficulty === 'Hard') values[c] += 1 + hits.length * 2
      }
    }
  }
  if (difficulty === 'Hard') {
    for (const [index, event] of b.log.entries()) {
      if (event.side !== b.turn || event.report.scan === undefined) continue
      const zone = area(event.action, n)
      const later = b.log.slice(index + 1)
      const hits = later
        .flatMap((e) => (e.side === b.turn ? e.report.shots : []))
        .filter((s) => s.mark === 'hit' && zone.includes(s.cell)).length
      const count = event.report.scan - hits
      for (const c of zone)
        if (fresh(marks[c])) {
          if (count <= 0) values[c] *= 0.01
          else values[c] *= 1 + count * 0.7
        }
    }
  }
  return values
}
export function choose(b: Battle, own: Ship[]): Action {
  const { size: n, difficulty: level } = b.rules
  const all = options(n)
  const weights =
    level === 'Easy'
      ? all.map((c) => (b.boards[other(b.turn)].marks[c] ? 0 : randomIndex(100) + 1))
      : heatMap(b)
  const targets = all
    .filter((c) => weights[c] > 0)
    .map((c) => ({ c, tie: randomIndex(1000) }))
    .sort((a, b) => weights[b.c] - weights[a.c] || a.tie - b.tie)
    .map((x) => x.c)
  const best = targets[0]
  if (level === 'Easy' && randomIndex(4) !== 0) return order('fire', best)
  if (available(b, 'radar') && b.log.length < 2 && level === 'Hard') return order('radar', best)
  if (available(b, 'mine', own) && randomIndex(7) === 0) {
    const sites = all.filter((c) => legal(b, b.turn, order('mine', c), own))
    if (sites.length) return order('mine', pick(sites))
  }
  const bombs = targets.slice(0, bombSize)
  const score = (a: Action) => area(a, n).reduce((sum, c) => sum + weights[c], 0)
  const bomb: Action = { kind: 'bomb', cell: best, cells: bombs }
  if (available(b, 'line')) {
    const rows = all
      .filter((c) => c % n === 0)
      .map((c) => order('line', c))
      .sort((a, b) => score(b) - score(a))
    if (!available(b, 'bomb') || score(rows[0]) >= score(bomb)) return rows[0]
  }
  if (available(b, 'bomb')) return bomb
  return order('fire', best)
}

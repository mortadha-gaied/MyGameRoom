import { randomIndex } from '../game/numbers'
import { available, fresh, legal, type Battle } from './engine'
import { area, other, placements, sections, type Action, type Ship, type Kind } from './rules'

export const options = (size: number) => Array.from({ length: size * size }, (_, i) => i)
const pick = <T>(items: T[]) => items[randomIndex(items.length)]
const order = (kind: Kind, cell: number, vertical = false): Action => ({ kind, cell, vertical })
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
      if (cells.some((c) => marks[c] === 'sunk' || marks[c] === 'miss')) continue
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
      const count = event.report.scan - (event.action.kind === 'sonar' ? hits : 0)
      for (const c of zone)
        if (fresh(marks[c])) {
          if (count <= 0) values[c] *= 0.01
          else values[c] *= 1 + count * 0.7
        }
    }
  }
  for (const c of options(n)) if (marks[c] === 'blocked' || marks[c] === 'repaired') values[c] += 2000
  return values
}
export function choose(b: Battle, own: Ship[]): Action {
  const n = b.rules.size,
    level = b.rules.difficulty,
    ownBoard = b.boards[b.turn]
  const valid = (a: Action) => legal(b, b.turn, a, own)
  const all = options(n)
  const moves = (kind: Kind) => all.flatMap((c) => [order(kind, c), order(kind, c, true)]).filter(valid)
  if (level === 'Easy') {
    if (b.rules.tactical && randomIndex(4) === 0) {
      const availableMoves = (['repair', 'sonar', 'cluster', 'shield', 'drone', 'torpedo'] as const)
        .filter((k) => available(b, k))
        .flatMap(moves)
      if (availableMoves.length) return pick(availableMoves)
    }
    return randomAttack(b)
  }
  const weights = heatMap(b)
  const targets = all.filter((c) => weights[c] > 0)
  const best = Math.max(...weights)
  const primary = pick(targets.filter((c) => weights[c] === best))
  const repair = targets.length > 1 && moves('repair')[0]
  if (repair && (level === 'Hard' || best < 30)) return repair
  const shield = moves('shield').find((a) => {
    const ship = own.find((s) => sections(s, n).includes(a.cell))
    return ship && sections(ship, n).filter((c) => fresh(ownBoard.marks[c])).length === 1
  })
  if (shield && level === 'Hard' && best < 100) return shield
  if (level === 'Hard' && b.log.length < 3 && available(b, 'sonar')) {
    const scans = moves('sonar')
    if (scans.length) return pick(scans)
  }
  const score = (a: Action) => area(a, n).reduce((sum, c) => sum + weights[c], 0)
  for (const k of ['cluster', 'torpedo'] as const) {
    if (!available(b, k) || (level === 'Medium' && best <= 1)) continue
    const bestArea = moves(k).sort((a, c) => score(c) - score(a))[0]
    if (bestArea && score(bestArea) > best * 1.15) return bestArea
  }
  return order('fire', primary)
}

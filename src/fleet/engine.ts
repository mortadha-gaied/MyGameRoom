import {
  area,
  defense,
  other,
  recon,
  sections,
  ships,
  int,
  line,
  validFleet,
  type Action,
  type Pair,
  type Power,
  type Seat,
  type Ship,
  type Rules,
} from './rules'
export type Mark = 'hit' | 'miss' | 'blocked' | 'sunk' | 'repaired'
export interface Board {
  marks: Record<number, Mark>
  sunk: number[]
  shield?: { ship: number; ttl: number }
}
export interface Meter {
  energy: number
  uses: Partial<Record<Power, number>>
  cooldown: Partial<Record<Power, number>>
}
export type Shot = { cell: number; mark: 'hit' | 'miss' | 'blocked' }
export type Loss = { type: number; cells: number[] }
export interface Report {
  shots: Shot[]
  losses: Loss[]
  scan?: number
}
export interface Event {
  side: Seat
  action: Action
  report: Report
  energy: number
}
export interface Battle {
  rules: Rules
  first: Seat
  turn: Seat
  winner: Seat | null
  boards: Pair<Board>
  meters: Pair<Meter>
  log: Event[]
}
export function battle(rules: Rules, first: Seat): Battle {
  const board = (): Board => ({ marks: {}, sunk: [] })
  const meter = (): Meter => ({ energy: rules.tactical ? rules.initial : 0, uses: {}, cooldown: {} })
  const game: Battle = {
    rules,
    first,
    turn: first,
    winner: null,
    boards: [board(), board()],
    meters: [meter(), meter()],
    log: [],
  }
  replenish(game)
  return game
}
function replenish(b: Battle) {
  const m = b.meters[b.turn],
    r = b.rules
  if (r.tactical) m.energy = Math.min(r.capacity, m.energy + r.income)
}
export const fresh = (m?: Mark) => !m || m === 'blocked' || m === 'repaired'
export function available(b: Battle, k: Action['kind']) {
  if (b.winner !== null) return false
  if (k === 'fire') return true
  const m = b.meters[b.turn],
    p = b.rules.abilities[k]
  return (
    b.rules.tactical &&
    p.enabled &&
    m.energy >= p.cost &&
    !m.cooldown[k] &&
    (!p.limit || (m.uses[k] || 0) < p.limit)
  )
}
export function legal(b: Battle, side: Seat, a: Action, fleet?: Ship[]) {
  if (side !== b.turn || !available(b, a.kind)) return false
  const cells = area(a, b.rules.size)
  const own = b.boards[side]
  if (a.kind === 'shield') {
    if (own.shield) return false
    // The ship is private until the end-of-match audit.
    if (!fleet) return a.cell === -1
    return fleet.some((s) => !own.sunk.includes(s.type) && sections(s, b.rules.size).includes(a.cell))
  }
  if (!cells.length) return false
  if (a.kind === 'repair') return own.marks[a.cell] === 'hit'
  return recon(a.kind) || cells.some((c) => fresh(b.boards[other(side)].marks[c]))
}
export function resolve(b: Battle, a: Action, defender: Ship[]): Report {
  const board = b.boards[other(b.turn)]
  const report: Report = { shots: [], losses: [] }
  if (defense(a.kind)) return report
  const cells = area(a, b.rules.size)
  const shipAt = (c: number) => defender.find((s) => sections(s, b.rules.size).includes(c))
  if (recon(a.kind)) {
    const count = cells.filter((c) => fresh(board.marks[c]) && shipAt(c)).length
    report.scan = a.kind === 'sonar' ? count : Number(count > 0)
    return report
  }
  const marks = { ...board.marks }
  let guard = board.shield?.ship
  for (const cell of cells) {
    if (!fresh(marks[cell])) continue
    const s = shipAt(cell)
    const mark = !s ? 'miss' : s.type === guard ? 'blocked' : 'hit'
    if (mark === 'blocked') guard = undefined
    marks[cell] = mark
    report.shots.push({ cell, mark })
    if (s && mark === 'hit') {
      const all = sections(s, b.rules.size)
      if (all.every((c) => marks[c] === 'hit')) report.losses.push({ type: s.type, cells: all })
    }
  }
  return report
}
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
function checkReport(b: Battle, a: Action, r: Report) {
  const d = b.boards[other(b.turn)]
  if (recon(a.kind))
    return int(r.scan, a.kind === 'sonar' ? 9 : 1) && !r.shots.length && !r.losses.length
  if (r.scan !== undefined) return false
  if (defense(a.kind)) return !r.shots.length && !r.losses.length
  const expected = area(a, b.rules.size).filter((c) => fresh(d.marks[c]))
  if (
    !same(
      expected,
      r.shots.map((s) => s.cell)
    )
  )
    return false
  const marks = { ...d.marks }
  let blocked = false
  for (const shot of r.shots) {
    if (shot.mark === 'blocked') {
      if (blocked || !d.shield) return false
      blocked = true
    }
    if (shot.mark === 'miss' && marks[shot.cell]) return false
    marks[shot.cell] = shot.mark
  }
  const sunk = [...d.sunk]
  for (const l of r.losses) {
    if (!b.rules.types.includes(l.type) || sunk.includes(l.type)) return false
    const len = ships[l.type].length
    if (
      ![false, true].some((v) => same(l.cells, line(l.cells[0], v, len, b.rules.size))) ||
      l.cells.length !== len
    )
      return false
    if (!l.cells.every((c) => marks[c] === 'hit') || !l.cells.some((c) => expected.includes(c)))
      return false
    l.cells.forEach((c) => (marks[c] = 'sunk'))
    sunk.push(l.type)
  }
  const remaining = b.rules.types.filter((k) => !sunk.includes(k))
  return (
    Object.values(marks).filter((m) => m === 'hit').length <=
    remaining.reduce((n, t) => n + ships[t].length - 1, 0)
  )
}

// Mutate only after the entire public result and action have passed validation.
export function apply(b: Battle, side: Seat, a: Action, report: Report, own?: Ship[]) {
  if (!legal(b, side, a, own) || !checkReport(b, a, report)) throw Error('Invalid action or result')
  const m = b.meters[side],
    d = b.boards[other(side)],
    self = b.boards[side]
  for (const key of Object.keys(m.cooldown) as Power[])
    m.cooldown[key] = Math.max(0, (m.cooldown[key] || 0) - 1)
  if (a.kind !== 'fire') {
    const p = b.rules.abilities[a.kind]
    m.energy -= p.cost
    m.cooldown[a.kind] = p.cooldown
    m.uses[a.kind] = (m.uses[a.kind] || 0) + 1
  }
  if (a.kind === 'shield') {
    self.shield = {
      ship: own?.find((s) => sections(s, b.rules.size).includes(a.cell))?.type ?? -1,
      ttl: 2,
    }
  }
  if (a.kind === 'repair') self.marks[a.cell] = 'repaired'
  for (const shot of report.shots) d.marks[shot.cell] = shot.mark
  for (const loss of report.losses) {
    d.sunk.push(loss.type)
    loss.cells.forEach((c) => (d.marks[c] = 'sunk'))
  }
  if (d.shield && (report.shots.some((s) => s.mark === 'blocked') || --d.shield.ttl === 0))
    delete d.shield
  b.log.push({ side, action: a, report, energy: m.energy })
  if (d.sunk.length === b.rules.types.length) b.winner = side
  else {
    b.turn = other(side)
    replenish(b)
  }
}
export function execute(b: Battle, side: Seat, a: Action, fleets: Pair<Ship[]>) {
  apply(b, side, a, resolve(b, a, fleets[other(side)]), fleets[side])
}
export function audit(b: Battle, fleets: Pair<Ship[]>, guards: Pair<number[]>) {
  if (!fleets.every((f) => validFleet(b.rules, f))) return false
  const replay = battle(b.rules, b.first)
  const count = [0, 0]
  try {
    for (const e of b.log) {
      const a = { ...e.action }
      if (a.kind === 'shield') a.cell = guards[e.side][count[e.side]++]
      if (!legal(replay, e.side, a, fleets[e.side])) return false
      const expected = resolve(replay, a, fleets[other(e.side)])
      if (!same(expected, e.report)) return false
      apply(replay, e.side, a, expected, fleets[e.side])
      if (replay.meters[e.side].energy !== e.energy) return false
    }
    return (
      b.winner !== null &&
      replay.winner === b.winner &&
      guards.every((g, i) => g.length === count[i]) &&
      same(replay.meters, b.meters)
    )
  } catch {
    return false
  }
}

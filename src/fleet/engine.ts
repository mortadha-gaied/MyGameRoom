import {
  area,
  bombSize,
  mineLimit,
  other,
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
export type Mark = 'hit' | 'miss' | 'mine' | 'sunk'
export interface Board {
  marks: Record<number, Mark>
  sunk: number[]
  active: number
  mines: number[] // Private on the owning device only.
}
export interface Meter {
  energy: number
  uses: Partial<Record<Power, number>>
  cooldown: Partial<Record<Power, number>>
}
export type Shot = { cell: number; mark: 'hit' | 'miss' | 'mine' }
export type Loss = { type: number; cells: number[] }
export interface Report {
  shots: Shot[]
  losses: Loss[]
  scan?: number
}
export interface Resolution {
  energy: number
  next: Seat
  bonus: Pair<number>
  second: boolean
  winner: Seat | null
}
export interface Event extends Resolution {
  side: Seat
  action: Action
  report: Report
}
export interface Battle {
  rules: Rules
  first: Seat
  turn: Seat
  winner: Seat | null
  boards: Pair<Board>
  meters: Pair<Meter>
  bonus: Pair<number>
  second: boolean
  log: Event[]
}
export function battle(rules: Rules, first: Seat): Battle {
  const board = (): Board => ({ marks: {}, sunk: [], mines: [], active: 0 })
  const meter = (): Meter => ({ energy: rules.tactical ? rules.initial : 0, uses: {}, cooldown: {} })
  const game: Battle = {
    rules,
    first,
    turn: first,
    winner: null,
    boards: [board(), board()],
    meters: [meter(), meter()],
    bonus: [0, 0],
    second: false,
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
export const fresh = (m?: Mark) => !m
export function targets(b: Battle, side: Seat) {
  const board = b.boards[side]
  return Array.from({ length: b.rules.size ** 2 }, (_, i) => i).filter((c) => !board.marks[c])
}
export function mineSites(b: Battle, side: Seat, fleet: Ship[]) {
  const occupied = new Set([...b.boards[side].mines, ...fleet.flatMap((s) => sections(s, b.rules.size))])
  return targets(b, side).filter((c) => !occupied.has(c))
}
export function available(b: Battle, k: Action['kind'], fleet?: Ship[]) {
  if (b.winner !== null) return false
  if (k === 'fire') return targets(b, other(b.turn)).length > 0
  const m = b.meters[b.turn],
    p = b.rules.abilities[k]
  if (
    !b.rules.tactical ||
    !p?.enabled ||
    m.energy < p.cost ||
    m.cooldown[k] ||
    (p.limit && (m.uses[k] || 0) >= p.limit)
  )
    return false
  if (k === 'mine')
    return b.boards[b.turn].active < mineLimit && (!fleet || mineSites(b, b.turn, fleet).length > 0)
  return k === 'radar' || targets(b, other(b.turn)).length > 0
}
export function legal(b: Battle, side: Seat, a: Action, fleet?: Ship[]) {
  if (side !== b.turn || !available(b, a.kind, fleet)) return false
  if (a.kind !== 'bomb' && a.cells !== undefined) return false
  if (a.kind === 'mine') {
    if (!fleet) return a.cell === -1 && typeof a.commit === 'string' && /^[0-9a-f]{64}$/.test(a.commit)
    return mineSites(b, side, fleet).includes(a.cell)
  }
  if (a.commit !== undefined) return false
  const cells = area(a, b.rules.size)
  if (!cells.length) return false
  const marks = b.boards[other(side)].marks
  if (a.kind === 'bomb')
    return (
      cells.length === Math.min(bombSize, targets(b, other(side)).length) &&
      cells.every((c) => !marks[c])
    )
  return a.kind === 'radar' || cells.some((c) => !marks[c])
}
export function resolve(b: Battle, a: Action, defender: Ship[]): Report {
  const board = b.boards[other(b.turn)]
  const report: Report = { shots: [], losses: [] }
  if (a.kind === 'mine') return report
  const cells = area(a, b.rules.size)
  const shipAt = (c: number) => defender.find((s) => sections(s, b.rules.size).includes(c))
  if (a.kind === 'radar') {
    report.scan = cells.filter((c) => !board.marks[c] && shipAt(c)).length
    return report
  }
  const marks = { ...board.marks }
  for (const cell of cells) {
    if (marks[cell]) continue
    const s = shipAt(cell)
    const mark = s ? 'hit' : board.mines.includes(cell) ? 'mine' : 'miss'
    marks[cell] = mark
    report.shots.push({ cell, mark })
    if (s) {
      const all = sections(s, b.rules.size)
      if (all.every((c) => marks[c] === 'hit')) report.losses.push({ type: s.type, cells: all })
    }
  }
  return report
}
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
function checkReport(b: Battle, a: Action, r: Report) {
  const d = b.boards[other(b.turn)]
  if (a.kind === 'radar')
    return (
      int(r.scan, area(a, b.rules.size).filter((c) => !d.marks[c]).length) &&
      !r.shots.length &&
      !r.losses.length
    )
  if (r.scan !== undefined) return false
  if (a.kind === 'mine') return !r.shots.length && !r.losses.length
  const expected = area(a, b.rules.size).filter((c) => fresh(d.marks[c]))
  if (
    !same(
      expected,
      r.shots.map((s) => s.cell)
    )
  )
    return false
  const marks = { ...d.marks }
  let active = d.active
  for (const shot of r.shots) {
    if (!['miss', 'hit', 'mine'].includes(shot.mark) || (shot.mark === 'mine' && --active < 0))
      return false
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
  if (a.kind === 'mine') {
    self.active++
    if (own) self.mines.push(a.cell)
  }
  const triggered = report.shots.filter((s) => s.mark === 'mine')
  for (const shot of report.shots) d.marks[shot.cell] = shot.mark
  d.active -= triggered.length
  d.mines = d.mines.filter((cell) => !d.marks[cell])
  for (const loss of report.losses) {
    d.sunk.push(loss.type)
    loss.cells.forEach((c) => (d.marks[c] = 'sunk'))
  }
  if (d.sunk.length === b.rules.types.length) {
    b.winner = side
    b.bonus = [0, 0]
    b.second = false
  } else {
    // Finish an earned pair first. A counter-mine credits the defender's next visit.
    if (triggered.length) b.bonus[other(side)]++
    b.second = b.bonus[side] > 0 && !b.second
    if (b.second) b.bonus[side]--
    else {
      b.turn = other(side)
      replenish(b)
    }
  }
  const result: Resolution = {
    energy: m.energy,
    next: b.turn,
    bonus: [...b.bonus],
    second: b.second,
    winner: b.winner,
  }
  b.log.push({ side, action: a.kind === 'mine' ? { ...a, cell: -1 } : a, report, ...result })
  return result
}
export function execute(b: Battle, side: Seat, a: Action, fleets: Pair<Ship[]>) {
  apply(b, side, a, resolve(b, a, fleets[other(side)]), fleets[side])
}
export interface Opening {
  cell: number
  salt: string
}
export function audit(b: Battle, fleets: Pair<Ship[]>, openings: Pair<Opening[]>) {
  if (!fleets.every((f) => validFleet(b.rules, f))) return false
  const replay = battle(b.rules, b.first)
  const count = [0, 0]
  try {
    for (const e of b.log) {
      const a = { ...e.action }
      if (a.kind === 'mine') a.cell = openings[e.side][count[e.side]++].cell
      execute(replay, e.side, a, fleets)
      if (!same(replay.log.at(-1), e)) return false
    }
    return (
      b.winner !== null &&
      replay.winner === b.winner &&
      replay.turn === b.turn &&
      replay.second === b.second &&
      same(replay.bonus, b.bonus) &&
      openings.every((g, i) => g.length === count[i]) &&
      same(replay.meters, b.meters) &&
      replay.boards.every(
        ({ marks, sunk, active }, i) =>
          same(marks, b.boards[i].marks) && same(sunk, b.boards[i].sunk) && active === b.boards[i].active
      )
    )
  } catch {
    return false
  }
}

export function snapshots(b: Battle, side: Seat) {
  const scans = new Map<number, { count: number; zone: number[]; stale: boolean }>()
  for (const e of b.log) {
    if (e.side !== side) continue
    if (e.report.scan !== undefined)
      scans.set(e.action.cell, {
        count: e.report.scan,
        zone: area(e.action, b.rules.size),
        stale: false,
      })
    for (const shot of e.report.shots)
      if (shot.mark === 'hit')
        for (const s of scans.values()) if (s.zone.includes(shot.cell)) s.stale = true
  }
  return scans
}

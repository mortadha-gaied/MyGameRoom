import { randomIndex } from '../game/numbers'

export type Seat = 0 | 1
export type Pair<T> = [T, T]
export const other = (s: Seat): Seat => (s === 0 ? 1 : 0)
export const ships = [
  { length: 5 },
  { length: 4 },
  { length: 3 },
  { length: 3 },
  { length: 2 },
  { length: 2 },
] as const
export type Ship = { type: number; start: number; vertical: boolean }
export const bombSize = 5
export const mineLimit = 2
export const powers = ['radar', 'line', 'bomb', 'mine'] as const
export type Power = (typeof powers)[number]
export type Kind = 'fire' | Power
export type Ability = { enabled: boolean; cost: number; cooldown: number; limit: number }
export type Difficulty = 'Easy' | 'Medium' | 'Hard'
export interface Rules {
  size: 7 | 9 | 12
  types: number[]
  tactical: boolean
  initial: number
  income: number
  capacity: number
  timer: number
  difficulty: Difficulty
  bestOf: 1 | 3 | 5
  abilities: Record<Power, Ability>
}
export function defaults(): Rules {
  const ability = (cost: number, cooldown = 0, limit = 0) => ({ cost, cooldown, limit, enabled: true })
  return {
    size: 9,
    types: [0, 1, 2, 3, 4, 5],
    tactical: true,
    initial: 3,
    income: 1,
    capacity: 8,
    timer: 0,
    difficulty: 'Medium',
    bestOf: 1,
    abilities: {
      radar: ability(2),
      line: ability(5),
      bomb: ability(4),
      mine: ability(3),
    },
  }
}
export const int = (x: unknown, max: number): x is number =>
  typeof x === 'number' && Number.isInteger(x) && x >= 0 && x <= max
export function validRules(r: Rules) {
  return (
    !!r &&
    [7, 9, 12].includes(r.size) &&
    Array.isArray(r.types) &&
    r.types.length >= 1 &&
    r.types.length <= 6 &&
    new Set(r.types).size === r.types.length &&
    r.types.every((t) => int(t, 5)) &&
    typeof r.tactical === 'boolean' &&
    int(r.capacity, 20) &&
    r.capacity > 0 &&
    int(r.initial, r.capacity) &&
    int(r.income, 10) &&
    [0, 15, 30, 60, 90].includes(r.timer) &&
    ['Easy', 'Medium', 'Hard'].includes(r.difficulty) &&
    [1, 3, 5].includes(r.bestOf) &&
    powers.every((k) => {
      const a = r.abilities?.[k]
      return (
        a && typeof a.enabled === 'boolean' && int(a.cost, 20) && int(a.cooldown, 10) && int(a.limit, 10)
      )
    })
  )
}
export const coord = (cell: number, size: number) =>
  String.fromCharCode(65 + (cell % size)) + (Math.floor(cell / size) + 1)
export function line(start: number, vertical: boolean, length: number, size: number) {
  if (
    !int(start, size * size - 1) ||
    (vertical ? Math.floor(start / size) : start % size) + length > size
  )
    return []
  return Array.from({ length }, (_, i) => start + i * (vertical ? size : 1))
}
export const sections = (ship: Ship, size: number) =>
  line(ship.start, ship.vertical, ships[ship.type]?.length || 0, size)
export const rotate = (s: Ship) => ({ ...s, vertical: !s.vertical })
export function fits(fleet: Ship[], ship: Ship, size: number) {
  const cells = sections(ship, size)
  return (
    cells.length > 0 &&
    !fleet.some((s) => s.type !== ship.type && sections(s, size).some((c) => cells.includes(c)))
  )
}
export function validFleet(r: Rules, f: Ship[]) {
  return (
    Array.isArray(f) &&
    f.length === r.types.length &&
    f.every((s) => s && typeof s.vertical === 'boolean' && r.types.includes(s.type)) &&
    new Set(f.map((s) => s.type)).size === f.length &&
    f.every((s) => fits(f, s, r.size))
  )
}
export function placements(type: number, size: number) {
  const options: Ship[] = []
  for (let i = 0; i < size * size; i++)
    for (const vertical of [false, true]) {
      const ship = { type, start: i, vertical }
      if (sections(ship, size).length) options.push(ship)
    }
  return options
}
export function randomFleet(r: Rules) {
  const fleet: Ship[] = []
  for (const type of [...r.types].sort((a, b) => a - b)) {
    const possible = placements(type, r.size).filter((s) => fits(fleet, s, r.size))
    if (!possible.length) return r.types.map((type, i) => ({ type, start: r.size * i, vertical: false }))
    fleet.push(possible[randomIndex(possible.length)])
  }
  return fleet
}
export interface Action {
  kind: Kind
  cell: number
  cells?: number[]
  commit?: string
}
export function area(a: Action, n: number) {
  const { kind, cell: c } = a
  if (!int(c, n * n - 1)) return []
  if (kind === 'bomb') {
    const targets = a.cells
    return Array.isArray(targets) &&
      targets[0] === c &&
      targets.length <= bombSize &&
      new Set(targets).size === targets.length &&
      targets.every((x) => int(x, n * n - 1))
      ? targets
      : []
  }
  if (kind === 'line') return line(c - (c % n), false, n, n)
  if (kind !== 'radar') return [c]
  const row = Math.floor(c / n),
    col = c % n,
    zone: number[] = []
  for (let y = Math.max(row - 1, 0); y <= Math.min(row + 1, n - 1); y++)
    for (let x = Math.max(col - 1, 0); x <= Math.min(col + 1, n - 1); x++) zone.push(y * n + x)
  return zone
}

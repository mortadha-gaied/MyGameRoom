import { randomIndex } from '../game/numbers'

export type Seat = 0 | 1
export type Pair<T> = [T, T]
export const other = (s: Seat): Seat => (s === 0 ? 1 : 0)
export const ships = [
  { name: 'Dreadnought', length: 5 },
  { name: 'Assault Cruiser', length: 4 },
  { name: 'Shadow Submarine', length: 3 },
  { name: 'Escort Frigate', length: 3 },
  { name: 'Patrol Vessel', length: 2 },
  { name: 'Interceptor', length: 2 },
] as const
export type Ship = { type: number; start: number; vertical: boolean }
export const powers = ['sonar', 'torpedo', 'cluster', 'shield', 'drone', 'repair'] as const
export type Power = (typeof powers)[number]
export type Kind = 'fire' | Power
export const labels: Record<Kind, string> = {
  fire: 'Attack',
  sonar: 'Sonar Scan',
  torpedo: 'Torpedo',
  cluster: 'Cluster Strike',
  shield: 'Energy Shield',
  drone: 'Recon Drone',
  repair: 'Emergency Repair',
}
export const help: Record<Kind, string> = {
  fire: 'Fire at one unresolved enemy cell.',
  sonar: 'Count undamaged sections in a 3 × 3 area. Choose its center.',
  torpedo: 'Fire at three cells in a line. Select the first cell and rotate to aim.',
  cluster: 'Strike the center and four adjacent cells. Choose an interior cell.',
  shield: 'Pick a surviving ship. Block one hit over the next two enemy turns.',
  drone: 'Check a whole row or column for intact sections. Rotate to switch.',
  repair: 'Restore one hit on a surviving ship. Your rival sees the repaired cell.',
}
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
      sonar: ability(2, 1),
      torpedo: ability(3, 1),
      cluster: ability(5, 2, 2),
      shield: ability(3, 2),
      drone: ability(2),
      repair: ability(4, 1, 2),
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
  vertical: boolean
}
export const defense = (kind: Kind) => kind === 'repair' || kind === 'shield'
export const recon = (kind: Kind) => kind === 'sonar' || kind === 'drone'
export function area(a: Action, n: number) {
  const { kind, cell: c, vertical: v } = a
  if (!int(c, n * n - 1)) return []
  if (kind === 'torpedo') return line(c, v, 3, n)
  if (kind === 'drone') return line(v ? c % n : c - (c % n), v, n, n)
  if (kind === 'sonar' || kind === 'cluster') {
    if (c % n === 0 || c % n === n - 1 || c < n || c >= n * (n - 1)) return []
    const cross = [c, c - 1, c + 1, c - n, c + n]
    return kind === 'cluster' ? cross : [...cross, c - n - 1, c - n + 1, c + n - 1, c + n + 1]
  }
  return [c]
}

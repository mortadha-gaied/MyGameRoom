import { it, expect, describe } from 'vitest'
import {
  defaults,
  rotate,
  area,
  validFleet,
  randomFleet,
  fits,
  sections,
  validRules,
  other,
  type Action,
  type Ship,
  type Pair,
} from '../src/fleet/rules'
import { battle, execute, legal, resolve, available, apply, audit } from '../src/fleet/engine'
import { recordBattle, baseStats, favorite } from '../src/fleet/stats'
import {
  create,
  connect,
  begin,
  ready,
  receive,
  validPacket,
  act,
  again,
  fleetHash,
  type Match,
} from '../src/fleet/protocol'
import { choose, heatMap } from '../src/fleet/ai'

const f = (start: number, type = 4, vertical = false) => ({ start, type, vertical })
const a = (cell: number, kind: Action['kind'] = 'fire', vertical = false): Action => ({
  kind,
  cell,
  vertical,
})
const small = () => ({ ...defaults(), types: [4], initial: 8 })
const fleets: Pair<Ship[]> = [[f(9)], [f(0)]]
describe('battlefield', () => {
  it('checks placement and rotation', () => {
    expect(sections(rotate(f(6)), 7)).toEqual([6, 13])
    expect(fits([], f(6), 7)).toBe(false)
    expect(fits([f(1)], f(0, 0), 9)).toBe(false)
    expect(validFleet(small(), [f(8)])).toBe(false)
    expect(validRules({ ...defaults(), types: [1, 1] })).toBe(false)
  })
  it.each([7, 9, 12] as const)('generates legal fleets on size %d', (size) => {
    const r = { ...defaults(), size }
    for (let i = 0; i < 10; i++) expect(validFleet(r, randomFleet(r))).toBe(true)
  })
  it('prevents duplicate and out-of-turn shots and grants no extra hit turns', () => {
    const b = battle(small(), 0)
    expect(legal(b, 1, a(0))).toBe(false)
    execute(b, 0, a(0), fleets)
    expect(b.turn).toBe(1)
    execute(b, 1, a(1), fleets)
    expect(legal(b, 0, a(0))).toBe(false)
    execute(b, 0, a(1), fleets)
    expect(b.boards[1].sunk).toEqual([4])
    expect(b.winner).toBe(0)
    expect(legal(b, 0, a(4))).toBe(false)
  })
  it('enforces area bounds, rows, columns and standard battles', () => {
    expect(area(a(7, 'torpedo'), 9)).toEqual([])
    expect(area(a(6, 'torpedo', true), 9)).toEqual([6, 15, 24])
    expect(area(a(0, 'cluster'), 9)).toEqual([])
    expect(area(a(10, 'cluster'), 9)).toHaveLength(5)
    expect(area(a(10, 'sonar'), 9)).toHaveLength(9)
    expect(area(a(12, 'drone', true), 9)).toContain(3)
    expect(available(battle({ ...defaults(), tactical: false }, 0), 'drone')).toBe(false)
  })
  it('reports only counts and correctly applies income, limits and cooldowns', () => {
    const r = defaults()
    r.abilities.sonar.limit = 2
    const b = battle(r, 0)
    expect(b.meters[0].energy).toBe(4)
    expect(resolve(b, a(10, 'sonar'), fleets[1])).toEqual({ shots: [], losses: [], scan: 2 })
    expect(resolve(b, a(0, 'drone'), fleets[1]).scan).toBe(1)
    execute(b, 0, a(10, 'sonar'), fleets)
    expect(b.meters[0].energy).toBe(2)
    execute(b, 1, a(8), fleets)
    expect(available(b, 'sonar')).toBe(false)
    execute(b, 0, a(11), fleets)
    execute(b, 1, a(7), fleets)
    expect(available(b, 'sonar')).toBe(true)
    execute(b, 0, a(10, 'sonar'), fleets)
    execute(b, 1, a(6), fleets)
    execute(b, 0, a(12), fleets)
    execute(b, 1, a(5), fleets)
    expect(available(b, 'sonar')).toBe(false)
  })
  it('absorbs only one hit in an attack and expires after two enemy actions', () => {
    const b = battle(small(), 1)
    execute(b, 1, a(1, 'shield'), fleets)
    execute(b, 0, a(0, 'torpedo'), fleets)
    expect(b.boards[1].marks).toEqual({ 0: 'blocked', 1: 'hit', 2: 'miss' })
    expect(b.boards[1].shield).toBeUndefined()
    const c = battle(small(), 1)
    execute(c, 1, a(1, 'shield'), fleets)
    execute(c, 0, a(7), fleets)
    execute(c, 1, a(8), fleets)
    execute(c, 0, a(10, 'sonar'), fleets)
    expect(c.boards[1].shield).toBeUndefined()
  })
  it('restores only damaged live sections and allows a renewed attack', () => {
    const b = battle(small(), 0)
    execute(b, 0, a(1), fleets)
    expect(legal(b, 1, a(0, 'repair'))).toBe(false)
    execute(b, 1, a(1, 'repair'), fleets)
    expect(b.boards[1].marks[1]).toBe('repaired')
    expect(legal(b, 0, a(1))).toBe(true)
  })
  it('rejects impossible reports before mutating the board', () => {
    const b = battle(small(), 0)
    expect(() => apply(b, 0, a(1), { shots: [{ cell: 0, mark: 'hit' }], losses: [] })).toThrow()
    expect(b.log).toHaveLength(0)
  })
})
async function sync(l: Match, r: Match) {
  for (let i = 0; i < 10; i++) {
    if (l.received === r.sent.length && r.received === l.sent.length) return
    for (const p of l.sent.slice(r.received)) await receive(r, structuredClone(p))
    for (const p of r.sent.slice(l.received)) await receive(l, structuredClone(p))
  }
  throw Error('sync failure')
}
async function online() {
  const l = create('online', small(), 'Ada', '', 'ABC123'),
    r = create('online', defaults(), 'Bo', '', l.code, 1)
  connect(l, r.player, l.session, r.name)
  connect(r, l.player, l.session, l.name)
  begin(l)
  await sync(l, r)
  await ready(l, fleets[0])
  await ready(r, fleets[1])
  await sync(l, r)
  return [l, r] as Pair<Match>
}
it('binds the placement, match ID and salt', async () => {
  const hash = await fleetHash('A', [f(2)], 'salt')
  expect(await fleetHash('A', [f(3)], 'salt')).not.toBe(hash)
  expect(await fleetHash('B', [f(2)], 'salt')).not.toBe(hash)
  expect(await fleetHash('A', [f(2)], 'other')).not.toBe(hash)
})
it('rejects malformed fleet moves, wrong versions and out-of-turn orders', async () => {
  const pair = await online(),
    p = pair[0].sent[0]
  expect(validPacket({ ...p, v: 2 })).toBe(false)
  expect(validPacket({ ...p, turn: 2 })).toBe(false)
  expect(validPacket({ ...p, move: { kind: 'action', action: a(150) } })).toBe(false)
  const l = pair[pair[0].game!.turn]
  await receive(l, { ...p, seq: l.received + 1, move: { kind: 'action', action: a(0) } })
  expect(l.phase).toBe('invalid')
})
it('keeps positions and shields private, recovers a pending action, verifies both sides and resets', async () => {
  const pair = await online()
  const who = pair[0].game!.turn,
    enemy = other(who)
  const l = pair[who],
    r = pair[enemy],
    target = fleets[enemy][0].start
  act(l, a(fleets[who][0].start, 'shield'))
  expect(l.sent.at(-1)?.move).toMatchObject({ action: { cell: -1 } })
  await sync(l, r)
  act(r, a(fleets[who][0].start))
  await sync(l, r)
  expect(r.game!.boards[who].marks[fleets[who][0].start]).toBe('blocked')
  expect(l.fleets[enemy]).toEqual([])
  act(l, a(target, 'torpedo'))
  const back = JSON.parse(JSON.stringify(l))
  await sync(back, r)
  await receive(r, back.sent[0])
  expect(r.phase).toBe('summary')
  expect(back.phase).toBe('summary')
  expect(back.game.winner).toBe(who)
  again(back)
  again(r)
  await sync(back, r)
  expect(back.id).toBe(r.id)
  expect(back.phase).toBe('placing')
  expect(r.fleets).toEqual([[], []])
})
it('invalidates an inconsistent reveal', async () => {
  const pair = await online(),
    who = pair[0].game!.turn,
    enemy = other(who)
  pair[enemy].salt = '9'.repeat(32)
  act(pair[who], a(fleets[enemy][0].start, 'torpedo'))
  await sync(...pair)
  expect(pair.map((s) => s.phase)).toEqual(['invalid', 'invalid'])
})
it('replays ability use and detects a false result or altered energy', () => {
  const b = battle(small(), 0)
  execute(b, 0, a(20, 'sonar'), fleets)
  execute(b, 1, a(2), fleets)
  execute(b, 0, a(0, 'torpedo'), fleets)
  expect(audit(b, fleets, [[], []])).toBe(true)
  const forged = structuredClone(b)
  forged.log[0].report.scan = 8
  expect(audit(forged, fleets, [[], []])).toBe(false)
  b.log[0].energy++
  expect(audit(b, fleets, [[], []])).toBe(false)
})
it('counts finished battles once and keeps invalid results out of stats', () => {
  const s = create('ai', small(), 'A', 'B')
  s.fleets = fleets
  s.game = battle(s.rules, 0)
  s.phase = 'battle'
  s.started = Date.now()
  act(s, a(0, 'torpedo'))
  const totals = recordBattle(baseStats, s)
  expect(totals).toMatchObject({ games: 1, wins: 1, shots: 3, hits: 2, ships: 1, longest: 1 })
  expect(recordBattle(totals, s)).toBe(totals)
  expect(favorite(totals)).toBe('torpedo')
  expect(recordBattle(baseStats, { ...s, phase: 'invalid' })).toBe(baseStats)
})
it.each(['Easy', 'Medium', 'Hard'] as const)(
  'AI chooses legal actions and completes a %s battle',
  (difficulty) => {
    const r = { ...defaults(), difficulty, size: 7 as const }
    const b = battle(r, 0),
      fs: Pair<Ship[]> = [randomFleet(r), randomFleet(r)]
    for (let i = 0; i < 250 && b.winner === null; i++) {
      const action = choose(b, fs[b.turn])
      expect(legal(b, b.turn, action, fs[b.turn])).toBe(true)
      execute(b, b.turn, action, fs)
    }
    expect(b.winner).not.toBeNull()
  }
)
it('boosts probable continuations and uses negative sonar clues', () => {
  const r = { ...defaults(), difficulty: 'Hard' as const },
    b = battle(r, 0)
  b.boards[1].marks = { 20: 'hit', 21: 'hit' }
  const map = heatMap(b)
  expect(map[22]).toBeGreaterThan(map[30])
  b.log.push({ side: 0, action: a(10, 'sonar'), energy: 2, report: { shots: [], losses: [], scan: 0 } })
  expect(heatMap(b)[0]).toBeLessThan(map[0])
})

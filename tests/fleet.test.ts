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
import { battle, execute, legal, snapshots, available, apply, audit } from '../src/fleet/engine'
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
const a = (cell: number, kind: Action['kind'] = 'fire'): Action => ({ kind, cell })
const bomb = (...cells: number[]): Action => ({ kind: 'bomb', cell: cells[0], cells })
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
  it('clips radar at all edges and keeps snapshots over hits and misses', () => {
    const b = battle(small(), 1)
    for (const cell of [0, 8, 72, 80]) expect(area(a(cell, 'radar'), 9)).toHaveLength(4)
    expect(area(a(1, 'radar'), 9)).toHaveLength(6)
    expect(area(a(10, 'radar'), 9)).toHaveLength(9)
    execute(b, 1, a(9, 'mine'), fleets)
    execute(b, 0, a(0, 'radar'), fleets)
    expect(b.log.at(-1)?.report).toEqual({ shots: [], losses: [], scan: 2 })
    execute(b, 1, a(8), fleets)
    execute(b, 0, a(0), fleets)
    expect(snapshots(b, 0).get(0)).toMatchObject({ count: 2, stale: true })
    execute(b, 1, a(7), fleets)
    execute(b, 0, a(0, 'radar'), fleets)
    expect(snapshots(b, 0).get(0)).toMatchObject({ count: 1, stale: false })
    expect(b.boards[1].marks[0]).toBe('hit')
    expect(b.boards[1].active).toBe(1)
  })
  it('respects limits, cooldowns, standard mode and insufficient energy', () => {
    const r = defaults()
    expect(Object.values(r.abilities).map((x) => x.cost)).toEqual([2, 5, 4, 3])
    expect(available(battle({ ...r, tactical: false }, 0), 'radar')).toBe(false)
    r.abilities.radar.limit = 2
    r.abilities.radar.cooldown = 1
    const b = battle(r, 0)
    expect(available(b, 'line')).toBe(false)
    execute(b, 0, a(0, 'radar'), fleets)
    expect(b.meters[0].energy).toBe(2)
    for (const i of [1, 2]) {
      execute(b, 1, a(i), fleets)
      expect(available(b, 'radar')).toBe(false)
      execute(b, 0, a(4 + i), fleets)
      execute(b, 1, a(i + 2), fleets)
      expect(available(b, 'radar')).toBe(i === 1)
      if (i === 1) execute(b, 0, a(0, 'radar'), fleets)
    }
  })
  it('strikes a whole row once, skips resolved cells and sinks multiple ships', () => {
    const b = battle({ ...small(), types: [4, 5] }, 0),
      fs: Pair<Ship[]> = [
        [f(9), f(12, 5)],
        [f(0), f(3, 5)],
      ]
    execute(b, 0, a(0), fs)
    execute(b, 1, a(0), fs)
    execute(b, 0, a(7, 'line'), fs)
    expect(b.log.at(-1)?.report.shots.map((x) => x.cell)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    expect(b.boards[1].sunk).toEqual([4, 5])
    expect(b.winner).toBe(0)
    expect(b.meters[0].energy).toBe(3)
  })
  it('accepts exactly five different fresh bomb targets or all remaining cells', () => {
    const b = battle(small(), 0)
    for (const shot of [bomb(0, 0, 1, 2, 3), bomb(1, 2), bomb(1, 2, 3, 4, 81), bomb(0, 1, 2, 3, 4, 5)])
      expect(legal(b, 0, shot)).toBe(false)
    execute(b, 0, bomb(8, 14, 0, 29, 80), fleets)
    expect(b.meters[0].energy).toBe(4)
    execute(b, 1, a(8), fleets)
    expect(legal(b, 0, bomb(0, 1, 2, 3, 4))).toBe(false)
    for (let i = 3; i < 81; i++) b.boards[1].marks[i] = 'miss'
    expect(legal(b, 0, bomb(1))).toBe(false)
    execute(b, 0, bomb(1, 2), fleets)
    expect(b.boards[1].marks[2]).toBe('miss')
    expect(b.winner).toBe(0)
  })
  it('rejects illegal mines and caps the active count at two', () => {
    const b = battle(small(), 1),
      ok = (c: number) => legal(b, 1, a(c, 'mine'), fleets[1])
    expect([0, 1, -1, 81].some(ok)).toBe(false)
    execute(b, 1, a(7, 'mine'), fleets)
    execute(b, 0, a(6), fleets)
    expect(ok(6) || ok(7)).toBe(false)
    execute(b, 1, a(8, 'mine'), fleets)
    execute(b, 0, a(5), fleets)
    expect(ok(4)).toBe(false)
  })
  it.each([a(9), a(10, 'line'), bomb(9, 10, 18, 60, 75)])(
    'awards one extra turn per $kind action without bonus energy',
    (shot) => {
      const b = battle(small(), 1)
      execute(b, 1, a(9, 'mine'), fleets)
      execute(b, 0, a(6), fleets)
      execute(b, 1, a(10, 'mine'), fleets)
      execute(b, 0, shot, fleets)
      expect(b.turn).toBe(1)
      expect(b.bonus).toEqual([0, 1])
      expect(b.boards[1].mines.length).toBe(shot.kind === 'fire' ? 1 : 0)
      expect(b.boards[1].marks[9]).toBe('mine')
      const energy = b.meters[1].energy
      execute(b, 1, a(7), fleets)
      expect([b.turn, b.second, b.meters[1].energy]).toEqual([1, true, energy])
      execute(b, 1, a(8), fleets)
      expect([b.turn, b.second]).toEqual([0, false])
      expect(legal(b, 0, a(9))).toBe(false)
    }
  )
  it('resolves every bomb and victory before any mine bonus', () => {
    const b = battle(small(), 1)
    execute(b, 1, a(4, 'mine'), fleets)
    execute(b, 0, bomb(0, 1, 3, 4, 5), fleets)
    expect(b.winner).toBe(0)
    expect(b.boards[1].marks).toMatchObject({ 4: 'mine', 5: 'miss' })
    expect(b.bonus).toEqual([0, 0])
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
async function online(size: 7 | 9 | 12 = 9) {
  const l = create('online', { ...small(), size, capacity: 10, initial: 10 }, 'Ada', '', 'ABC123'),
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
it('keeps positions and mines private, recovers a pending action, verifies both sides and resets', async () => {
  const pair = await online()
  const who = pair[0].game!.turn,
    enemy = other(who)
  const l = pair[who],
    r = pair[enemy],
    target = fleets[enemy][0].start
  await act(l, a(30, 'mine'))
  expect(l.sent.at(-1)?.move).toMatchObject({ action: { cell: -1 } })
  await sync(l, r)
  expect(r.game!.boards[who].mines).toEqual([])
  expect(r.openings[who]).toEqual([])
  await act(r, a(30))
  await sync(l, r)
  expect(r.game!.boards[who].marks[30]).toBe('mine')
  await act(l, a(target, 'radar'))
  await sync(l, r)
  expect(r.game!.second).toBe(true)
  expect(l.game!.log).toEqual(r.game!.log)
  expect(l.fleets[enemy]).toEqual([])
  await act(l, a(target, 'line'))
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
it('rejects an altered mine opening even if no shot touched that cell', async () => {
  const pair = await online(),
    side = pair[0].game!.turn,
    enemy = other(side)
  await act(pair[side], a(29, 'mine'))
  await sync(...pair)
  pair[side].openings[side][0].cell = 30
  await act(pair[enemy], a(fleets[side][0].start, 'line'))
  await sync(...pair)
  expect(pair.map((s) => s.phase)).toEqual(['invalid', 'invalid'])
})
it('invalidates an inconsistent reveal', async () => {
  const pair = await online(),
    who = pair[0].game!.turn,
    enemy = other(who)
  pair[enemy].salt = '9'.repeat(32)
  await act(pair[who], a(fleets[enemy][0].start, 'line'))
  await sync(...pair)
  expect(pair.map((s) => s.phase)).toEqual(['invalid', 'invalid'])
})
it('replays ability use and detects a false result or altered energy', () => {
  const b = battle(small(), 0)
  execute(b, 0, a(20, 'radar'), fleets)
  execute(b, 1, a(2), fleets)
  execute(b, 0, a(0, 'line'), fleets)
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
  act(s, a(0, 'line'))
  const totals = recordBattle(baseStats, s)
  expect(totals).toMatchObject({ games: 1, wins: 1, shots: 9, hits: 2, ships: 1, longest: 1 })
  expect(recordBattle(totals, s)).toBe(totals)
  expect(favorite(totals)).toBe('line')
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
it('boosts probable continuations and uses negative radar clues', () => {
  const r = { ...defaults(), difficulty: 'Hard' as const },
    b = battle(r, 0)
  b.boards[1].marks = { 20: 'hit', 21: 'hit' }
  const map = heatMap(b)
  expect(map[22]).toBeGreaterThan(map[30])
  b.log.push({
    next: 1,
    winner: null,
    bonus: [0, 0],
    second: false,
    side: 0,
    action: a(10, 'radar'),
    energy: 2,
    report: { shots: [], losses: [], scan: 0 },
  })
  expect(heatMap(b)[0]).toBeLessThan(map[0])
})
it('does not charge twice when two submissions target the same turn', async () => {
  const pair = await online(),
    first = pair[pair[0].game!.turn]
  await Promise.all([act(first, a(19, 'mine'), 1), act(first, a(20, 'mine'), 1)])
  await sync(...pair)
  expect(first.openings[first.me]).toHaveLength(1)
  expect(first.game!.meters[first.me].energy).toBe(7)
  expect(first.game!.log).toHaveLength(1)
})
it('rejects a forged bonus turn on a valid row strike', async () => {
  const pair = await online(),
    who = pair[0].game!.turn,
    l = pair[who],
    r = pair[other(who)]
  await act(l, a(44, 'line'))
  await receive(r, l.sent.at(-1)!)
  const packet = structuredClone(r.sent.at(-1)!)
  if (packet.move.kind !== 'result') throw Error('Missing report')
  packet.move.result.second = true
  await receive(l, packet)
  expect(l.phase).toBe('invalid')
})
it('synchronizes a five-cell strike with two detonations and verifies the eventual win', async () => {
  const pair = await online(),
    who = pair[0].game!.turn,
    l = pair[who],
    r = pair[other(who)]
  await act(l, a(31, 'mine'))
  await sync(...pair)
  await act(r, a(30))
  await sync(...pair)
  await act(l, a(45, 'mine'))
  await sync(...pair)
  await act(r, bomb(31, 33, 45, 44, 21))
  await sync(...pair)
  expect(l.game!.bonus[who]).toBe(1)
  expect(r.game!.boards[who].active).toBe(0)
  await act(l, a(50))
  await sync(...pair)
  expect(l.game!.second).toBe(true)
  await act(l, a(fleets[r.me][0].start, 'line'))
  await sync(...pair)
  expect(pair.map((s) => s.phase)).toEqual(['summary', 'summary'])
  expect(l.game!.log).toEqual(r.game!.log)
})
it('sends one result for a twelve-cell row and ignores duplicated packets', async () => {
  const pair = await online(12),
    l = pair[pair[0].game!.turn],
    r = pair[other(l.me)]
  await act(l, a(141, 'line'))
  const action = structuredClone(l.sent.at(-1)!)
  await sync(...pair)
  expect(l.game?.log.at(-1)?.report.shots).toHaveLength(12)
  await receive(r, action)
  expect(r.game?.log).toHaveLength(1)
  await receive(r, { ...action, seq: r.received + 1 })
  expect(r.phase).toBe('invalid')
})

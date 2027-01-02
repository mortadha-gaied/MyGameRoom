import { describe, expect, it } from 'vitest'
import {
  defaults,
  presets,
  complete,
  game,
  legalColumns,
  next,
  play,
  position,
  replay,
  required,
  soundPosition,
  validRules,
  type Game,
  type Rules,
} from '../src/four/engine'
import { choose } from '../src/four/ai'
import {
  again,
  connect,
  create,
  drop,
  receive,
  turnKey,
  validMessage,
  type Match,
  type Packet,
} from '../src/four/session'
import { emptyStats, recordRound } from '../src/four/stats'

const vertical = [0, 1, 0, 1, 0, 1, 0]
const rising = [0, 1, 1, 2, 5, 2, 2, 3, 5, 3, 6, 3, 3]
const draw = [0, 2, 1, 3, 2, 0, 3, 1, 0, 2, 1, 3, 2, 0, 3, 1]
function moves(cols: number[], start: Game = game(defaults, 0)) {
  return cols.reduce((g, col) => play(g, g.turn, col), start)
}
describe('gravity and scoring', () => {
  it('fills from below, enforces the turn and refuses full columns', () => {
    const start = game(defaults, 0)
    expect(next(start)).toBe(start)
    for (const c of [-1, 7, 5.5, NaN, Infinity]) expect(play(start, 0, c)).toBe(start)
    expect(play(start, 1, 2)).toBe(start)
    const g = moves([2, 2, 2, 2, 2, 2], start)
    expect(g.moves.map((m) => m.index)).toEqual([37, 30, 23, 16, 9, 2])
    expect(g.moves.map((m) => m.seat)).toEqual([0, 1, 0, 1, 0, 1])
    expect(play(g, 0, 2)).toBe(g)
    expect(start.cells.every((x) => x === null)).toBe(true)
    expect(legalColumns(g)).not.toContain(2)
  })
  it.each([
    { name: 'across', cols: [0, 0, 1, 1, 2, 2, 3], step: 1 },
    { name: 'down', cols: vertical, step: 7 },
    { name: 'rising', cols: rising, step: -6 },
    { name: 'falling', cols: rising.map((x) => 6 - x), step: 8 },
  ])('detects $name and locks the board', ({ cols, step }) => {
    const g = moves(cols)
    expect(g.result).toBe(0)
    expect(g.lines).toHaveLength(1)
    expect(g.lines[0]).toHaveLength(4)
    expect(g.lines[0][1] - g.lines[0][0]).toBe(step)
    expect(g.moves).toHaveLength(cols.length)
    expect(play(g, g.turn, 4)).toBe(g)
    expect(legalColumns(g)).toEqual([])
    expect(replay(g, cols.length - 1).result).toBeNull()
    expect(soundPosition(g)).toBe(true)
  })
  it('keeps complete overlines and awards only one point for crossing lines', () => {
    expect(moves([0, 0, 1, 1, 3, 3, 4, 4, 2]).lines[0]).toHaveLength(5)
    const g = moves([2, 1, 6, 6, 3, 4, 0, 6, 0, 4, 6, 6, 2, 1, 1, 1, 4, 5, 5, 1, 2, 2, 0, 3, 0])
    expect(g.lines).toHaveLength(2)
    expect(g.lines.every((l) => l.includes(g.moves.at(-1)!.index))).toBe(true)
    expect(g.scores).toEqual([1, 0])
  })
  it('scores a full draw as zero and alternates who starts', () => {
    const g = moves(draw, game({ ...defaults, rows: 4, columns: 4, best: 3 }, 0))
    expect(g.result).toBe('draw')
    expect(g.scores).toEqual([0, 0])
    expect(next(g)).toMatchObject({ turn: 1, round: 2, series: 1 })
  })
  it.each([1, 3, 5, 7])('plays a best of %i to its target, then starts a new series', (best) => {
    const r = { ...defaults, best }
    let g = game(r, 0)
    for (let n = 1; n <= required(r); n++) {
      expect(g.round).toBe(n)
      g = moves(g.first ? [6, ...vertical] : vertical, g)
      expect(g.scores).toEqual([n, 0])
      expect(complete(g)).toBe(n === required(r))
      const fresh = next(g)
      expect(fresh.first).not.toBe(g.first)
      g = fresh
    }
    expect(g).toMatchObject({ scores: [0, 0], round: 1, series: 2, moves: [] })
  })
  it('validates dimensions, timer, starter, target and format', () => {
    for (const patch of [
      { rows: 9 },
      { columns: 3 },
      { columns: 10.5 },
      { rows: 4, goal: 5 },
      { timer: 45 },
      { start: 2 },
      { goal: 2 },
      { best: 4 },
    ]) {
      expect(() => game({ ...defaults, ...patch } as Rules, 0)).toThrow()
    }
    expect(validRules({ ...defaults, columns: 10, rows: 8, goal: 6, timer: 60 })).toBe(true)
    expect(
      moves([0, 0, 1, 1, 2, 2, 3, 3, 4], game({ ...defaults, ...presets.grand, start: 1 })).result
    ).toBe(1)
  })
  it('auto-drops only into the nearest legal column and breaks ties to the left', () => {
    const g = moves(Array(6).fill(3), game({ ...defaults, timer: 15 }, 0))
    expect(play(g, 0, 4, true)).toBe(g)
    expect(play(g, 0, 2, true).moves.at(-1)).toMatchObject({ auto: true, column: 2 })
    const off = game(defaults, 1)
    expect(play(off, 1, 3, true)).toBe(off)
  })
  it('counts a finished round only once after a reload', () => {
    const s = create('local', defaults, 'One', 'Two')
    s.board = moves(vertical)
    const stats = recordRound(emptyStats, s)
    expect(stats).toMatchObject({ moves: 7, streak: 1, wins: 1 })
    expect(recordRound(stats, structuredClone(s))).toBe(stats)
    again(s)
    s.board = moves(vertical, s.board)
    expect(recordRound(stats, s)).toMatchObject({ moves: 14, streak: 0, wins: 1, losses: 1 })
  })
})
describe('computer moves', () => {
  for (const level of ['Easy', 'Medium', 'Hard'] as const) {
    it(level + ' returns legal moves on each board without modifying it', () => {
      for (const preset of Object.values(presets)) {
        const g = moves(Array(preset.rows).fill(2), game({ ...defaults, ...preset }, 1))
        const original = structuredClone(g)
        expect(legalColumns(g)).toContain(choose(g, level, 20))
        expect(g).toEqual(original)
      }
      expect(choose(moves(vertical), level)).toBe(-1)
    })
    if (level !== 'Easy')
      it(level + ' takes wins before blocking a threat', () => {
        expect(choose(moves([0, 1, 0, 1, 0, 1]), level)).toBe(0)
        expect(choose(moves([6, 1, 6, 0, 6]), level)).toBe(6)
      })
  }
})
async function flush(a: Match, b: Match) {
  for (const [src, dst] of [
    [a, b],
    [b, a],
  ]) {
    for (const packet of src.sent.slice(dst.received)) await receive(dst, structuredClone(packet))
  }
  expect([a.invalid, b.invalid]).toEqual([false, false])
  expect(position(a.board)).toEqual(position(b.board))
  expect(a.board.cells).toEqual(b.board.cells)
  expect(a.ready && b.ready).toBe(true)
}
function handshake(a: Match, b: Match) {
  connect(a, b.player, a.session, b.name)
  connect(b, a.player, a.session, a.name)
}
async function pair(patch: Partial<Rules> = {}) {
  const a = create('online', { ...defaults, start: 0, ...patch }, 'A', '', 'Medium', 'ABCD23')
  const b = create('online', defaults, 'B', '', 'Medium', a.code, 1)
  handshake(a, b)
  await flush(a, b)
  return [a, b]
}
function send(s: Match, col: number) {
  expect(drop(s, col, turnKey(s))).toBe(true)
  return s.sent.at(-1)!
}
function relabel(p: Packet) {
  p.moveId = [p.match, p.round, p.turn, p.player, p.body.kind, p.seq].join(':')
  return p
}
describe('four in a row transport adapter', () => {
  it('agrees on custom rules, reconstructs the win, alternates rematches and rejects stale input', async () => {
    const [a, b] = await pair({ ...presets.quick, best: 3 })
    expect(b.board.rules.columns).toBe(5)
    expect(drop(b, 0, turnKey(b))).toBe(false)
    let old!: Packet
    for (const c of vertical) {
      const who = a.board.turn ? b : a
      const key = turnKey(who)
      old = send(who, c)
      expect(drop(who, c, key)).toBe(false)
      await flush(a, b)
    }
    expect(b.board.result).toBe(0)
    await receive(b, old)
    expect(b.invalid).toBe(false)
    expect(b.board.moves.length).toBe(7)
    expect(drop(b, 0, turnKey(b))).toBe(false)
    again(a)
    again(a)
    await flush(a, b)
    expect(b.again).toEqual([true, false])
    again(b)
    await flush(a, b)
    expect(b.board).toMatchObject({ turn: 1, round: 2, scores: [1, 0] })
    await receive(b, relabel({ ...old, seq: b.received + 1 }))
    expect(b.invalid).toBe(true)
  })
  it('accepts simultaneous rematch requests and rejects prior series packets', async () => {
    const [a, b] = await pair()
    for (const c of vertical) {
      send(a.board.turn ? b : a, c)
      await flush(a, b)
    }
    again(a)
    again(b)
    await flush(a, b)
    expect(b.board.series).toBe(2)
    const p = send(b, 1)
    await receive(a, relabel({ ...p, match: b.session + '-1' }))
    expect(a.invalid).toBe(true)
  })
  it('resumes with an unreceived move and matching checkpoints', async () => {
    const [a, b] = await pair()
    send(a, 3)
    await flush(a, b)
    send(b, 5)
    handshake(a, b)
    expect(a.ready).toBe(false)
    await flush(a, b)
    expect(a.board.moves).toHaveLength(2)
    send(a, 2)
    await flush(a, b)
  })
  it('rejects corrupted local state and diverging remote histories', async () => {
    const [a, b] = await pair()
    a.board.cells[3] = 0
    handshake(a, b)
    expect(a.invalid).toBe(true)
    const [x, y] = await pair()
    send(x, 2)
    await flush(x, y)
    y.board = moves([3], game(y.board.rules, 0))
    handshake(x, y)
    await receive(y, x.sent.at(-1)!)
    expect(y.invalid).toBe(true)
  })
  it('disallows full columns, moves after a win, and out-of-turn messages', async () => {
    for (const sequence of [Array(6).fill(0), vertical, [1]]) {
      const [a, b] = await pair()
      for (const c of sequence) {
        send(a.board.turn ? b : a, c)
        await flush(a, b)
      }
      const p = a.sent.at(-1)!
      const forged = relabel({
        ...p,
        seq: b.received + 1,
        turn: b.board.moves.length + 1,
        before: position(b.board),
        body: { kind: 'drop', auto: false, column: 0 },
      })
      expect(validMessage(forged)).toBe(true)
      await receive(b, forged)
      expect(b.invalid).toBe(true)
      expect(b.board.moves.length).toBe(sequence.length)
    }
  })
  it('rejects invalid columns, forged players, unknown actions and malformed IDs', async () => {
    const [a, b] = await pair()
    const p = send(a, 3)
    for (const column of [-1, 1.5, 10, '3'])
      expect(validMessage({ ...p, body: { ...p.body, column } })).toBe(false)
    expect(validMessage({ ...p, body: { kind: 'win' } })).toBe(false)
    expect(validMessage({ ...p, moveId: 'old' })).toBe(false)
    await receive(b, relabel({ ...p, player: b.player }))
    expect(b.invalid).toBe(true)
    const [x, y] = await pair()
    await receive(y, { ...send(x, 2), body: { kind: 'drop', column: 7, auto: false } })
    expect(y.invalid).toBe(true)
  })
})

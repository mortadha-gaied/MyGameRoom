import { describe, it, expect } from 'vitest'
import {
  apply,
  create,
  directions,
  formats,
  initial,
  kick,
  next,
  offline,
  other,
  predict,
  score,
  seats,
  taker,
  totals,
  validRules,
  complete,
  type Kick,
  type Match,
  type Seat,
  type Direction,
} from '../src/penalty/engine'
import { again, connect, lock, receive, valid, type Packet } from '../src/penalty/online'
import { clubs, kit, stadiums } from '../src/penalty/teams'
import { targets } from '../src/penalty/motion'
import { translate } from '../src/i18n'

function fixture(kicks: 3 | 5 | 10 = 5, first: Seat = 0, series = false) {
  const s = create({ ...initial, rules: { kicks, series } })
  s.first = first
  return s
}
function play(s: Match, goal: boolean) {
  const i = taker(s),
    d = goal ? 'tl' : 'br'
  apply(s, i ? d : 'br', i ? 'br' : d)
}
describe('Penalty Duel', () => {
  for (const shot of directions)
    for (const dive of directions)
      it(shot + ' vs ' + dive, () => {
        const s = fixture()
        apply(s, shot, dive)
        expect(s.log[0]).toEqual({ shot, dive, taker: 0, goal: shot !== dive })
        expect(score(s.log, 5).goals).toEqual([Number(shot !== dive), 0])
        expect(taker(s)).toBe(1)
        apply(s, dive, shot)
        expect(score(s.log, 5).goals).toEqual([Number(shot !== dive), Number(shot !== dive)])
        expect(taker(s)).toBe(0)
      })
  it('keeps five coordinates in taker space across all languages', () => {
    expect(directions).toHaveLength(5)
    for (const lang of ['en', 'fr', 'ar']) {
      const before = JSON.stringify(targets)
      for (const d of directions)
        expect(translate(lang, 'penaltyDuel.dir.' + d)).not.toContain('penaltyDuel')
      expect(JSON.stringify(targets)).toBe(before)
    }
    expect(targets.tl[0]).toBeLessThan(targets.center[0])
    expect(targets.br[0]).toBeGreaterThan(targets.center[0])
    expect(targets.tl[1]).toBeLessThan(targets.bl[1])
  })
  it('validates format and only accepts canonical directions', () => {
    const s = fixture()
    expect(validRules({ kicks: 4 as 3, series: false })).toBe(false)
    apply(s, 'upper' as Direction, 'tl')
    expect(s.log).toHaveLength(0)
    expect(() => kick(0, 'tl', 'x' as Direction)).toThrow()
  })
  for (const n of formats)
    for (const first of seats) {
      it('ends after the scheduled ' + n + ' attempts per side with starter ' + first, () => {
        const s = fixture(n, first)
        for (let j = 0; j < n * 2 - 1; j++) play(s, true)
        expect(s.ended).toBe(0)
        play(s, false)
        expect(score(s.log, n).winner).toBe(first)
        expect(totals(s.log, first)).toEqual({
          goals: n,
          shots: n,
          saves: 1,
          against: n,
          accuracy: 100,
          defense: Math.round(100 / n),
        })
        expect(s.ended).toBeGreaterThan(0)
        play(s, true)
        expect(s.log).toHaveLength(2 * n)
        next(s)
        expect(s.first).toBe(other(first))
        expect(s.wins).toEqual([0, 0])
      })
      it('waits for both attempts in sudden death after ' + n + ' each with starter ' + first, () => {
        const s = fixture(n, first)
        for (let j = 0; j < n * 2; j++) play(s, false)
        expect(score(s.log, n).sudden).toBe(true)
        for (const goal of [true, true, false, false, true]) {
          play(s, goal)
          expect(s.ended).toBe(0)
        }
        play(s, false)
        expect(score(s.log, n).winner).toBe(first)
      })
    }
  it('ends early only when the trailing team cannot catch up', () => {
    const s = fixture()
    for (const goal of [true, false, true, false, true]) play(s, goal)
    expect(s.ended).toBe(0)
    play(s, false)
    expect(score(s.log, 5).winner).toBe(0)
    const b = fixture(3)
    for (const goal of [false, true, false, true]) play(b, goal)
    expect(score(b.log, 3).winner).toBe(1)
  })
  it('tracks a best of three and starts a new series after two wins', () => {
    const s = fixture(3, 1, true)
    for (const winner of [0, 1, 0]) {
      while (!s.ended) play(s, taker(s) === winner)
      expect(complete(s)).toBe(s.index === 3)
      next(s)
    }
    expect(s.wins).toEqual([0, 0])
    expect(s.index).toBe(4)
  })
  it('locks local guesses behind the handover', () => {
    const s = create({ ...initial, mode: 'local' })
    const first = s.me
    offline(s, 'br')
    expect(s.pass).toBe(true)
    expect(s.me).toBe(other(first))
    offline(s, 'tl')
    expect(s.log).toHaveLength(0)
    s.pass = false
    offline(s, 'br')
    expect(s.log[0]).toEqual(kick(first, 'br', 'br'))
    expect(s.choice).toBeNull()
    expect(s.me).toBe(taker(s))
  })
})
describe('Penalty AI and presentation', () => {
  it('uses valid choices for either role at every level', () => {
    const log: Kick[] = []
    for (let i = 0; i < 50; i++) {
      for (const level of ['Easy', 'Medium', 'Hard'] as const)
        for (const shooting of [true, false])
          expect(directions).toContain(predict(level, log, 0, shooting))
      log.push(kick(i % 2 ? 0 : 1, 'tl', 'br'))
    }
    expect(predict('Medium', log, 0, true)).toBe('tl')
    expect(predict('Hard', log, 0, false)).not.toBe('br')
  })
  it('recognizes alternating habits without looking at a hidden choice', () => {
    const log = directions.map((_, i) => kick(0, i % 2 ? 'br' : 'tl', 'center'))
    expect(predict('Hard', log, 0, true)).toBe('br')
  })
  it('starts with Tunisia, uses seven stars only for EST, and has complete kits', () => {
    expect(clubs.map((c) => c.id).slice(0, 4)).toEqual(['EST', 'CA', 'CSS', 'ESS'])
    expect(new Set(clubs.map((c) => c.id)).size).toBe(33)
    expect(clubs[0].stars).toEqual([3, 4])
    expect(new Set(clubs.map((c) => c.pattern)).size).toBeGreaterThanOrEqual(6)
    for (const c of clubs) {
      if (c.id !== 'EST') expect(c.stars).toEqual([0, 0])
      expect(kit(c, false)).toEqual(c)
      for (const key of ['primary', 'secondary', 'socks', 'shorts', 'keeper'] as const)
        expect(c[key]).toMatch(/^#[0-9a-f]{6}$/i)
      for (const shooter of clubs)
        expect([shooter.primary, shooter.secondary]).not.toContain(kit(c, true, shooter).primary)
    }
    expect(stadiums).toHaveLength(5)
  })
})
function handshake(a: Match, b: Match) {
  connect(a, b.player, a.session, b.name)
  connect(b, a.player, a.session, a.name)
}
async function exchange(a: Match, b: Match) {
  for (let i = 0; i < 8; i++) {
    if (a.received === b.sent.length && b.received === a.sent.length) return
    for (const [from, to] of [
      [a, b],
      [b, a],
    ]) {
      for (const p of from.sent.slice(to.received)) {
        await receive(to, structuredClone(p))
        if (to.invalid) return
      }
    }
  }
  throw Error('out of sync')
}
async function pair() {
  const a = create({ ...initial, mode: 'online', rules: { kicks: 3, series: true } })
  const b = create({ ...initial, mode: 'online', club: 'CA', guest: true })
  handshake(a, b)
  await exchange(a, b)
  expect(a.started).toBeTruthy()
  expect(a.teams).toEqual(b.teams)
  expect(a.rules).toEqual(b.rules)
  expect(a.first).toEqual(b.first)
  return [a, b]
}
describe('Penalty peers', () => {
  it('commits once, resumes in flight and ignores duplicate messages', async () => {
    const [a, b] = await pair()
    await lock(a, 'br')
    await lock(a, 'tl')
    await exchange(a, b)
    expect(a.sent).toHaveLength(2)
    expect(Object.keys(a.sent[1].action)).toEqual(['kind', 'hash'])
    expect(a.choice).toBe('br')
    expect(b.choice).toBeNull()
    const restored = structuredClone(a)
    handshake(restored, b)
    await lock(b, 'br')
    await exchange(restored, b)
    expect(restored.log).toEqual(b.log)
    expect(restored.log[0].goal).toBe(false)
    await receive(restored, b.sent.at(-1)!)
    expect(restored.log).toHaveLength(1)
    expect(restored.invalid).toBe(false)
  })
  it('keeps attempts, roles, score and alternating starts in sync on a rematch', async () => {
    const [a, b] = await pair()
    const first = a.first
    for (let i = 0; i < 4; i++) {
      await Promise.all([lock(a, 'center'), lock(b, taker(b) ? 'center' : 'bl')])
      await exchange(a, b)
      expect(a.log).toEqual(b.log)
    }
    expect(a.wins).toEqual([1, 0])
    expect(b.wins).toEqual(a.wins)
    again(b)
    await exchange(a, b)
    again(a)
    await exchange(a, b)
    expect(a.first).toBe(other(first))
    expect(a.first).toBe(b.first)
    expect(a.log).toHaveLength(0)
    expect(b.wins).toEqual(a.wins)
  })
  it.each(['salt', 'direction', 'role', 'penalty', 'match', 'hash', 'sequence', 'premature'])(
    'stops on bad %s',
    async (change) => {
      const [a, b] = await pair()
      await lock(a, 'tl')
      await lock(b, 'tr')
      const msg: Packet = structuredClone(a.sent.at(-1)!)
      if (change === 'penalty') msg.penalty++
      if (change === 'match') msg.match = '1'.repeat(32) + '-2'
      if (change === 'sequence') msg.seq++
      if (change === 'hash') msg.action = { kind: 'lock', hash: 'garbage' }
      if (change === 'premature') msg.action = { kind: 'open', direction: 'tl', salt: a.salt }
      await receive(b, msg)
      if (!b.invalid) {
        const p = structuredClone(b.sent.at(-1)!)
        if (p.action.kind !== 'open') throw Error('missing reveal')
        if (change === 'direction') p.action.direction = 'center'
        if (change === 'salt') p.action.salt = '1'.repeat(32)
        if (change === 'role') a.first = other(a.first)
        await receive(a, b.sent[1])
        await receive(a, p)
        expect(a.invalid).toBe(true)
      } else expect(['salt', 'direction', 'role']).not.toContain(change)
      expect(a.log).toHaveLength(0)
      expect(b.log).toHaveLength(0)
      expect(valid({ type: 'move', v: 1 })).toBe(false)
    }
  )
})

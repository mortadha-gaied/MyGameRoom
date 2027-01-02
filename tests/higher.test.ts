import { it, expect } from 'vitest'
import { newRoom, connectPlayer, receive, submit, rematch } from '../src/multiplayer/match'
import { roomCode, isHigherMessage, isMessage } from '../src/multiplayer/protocol'
import {
  limits,
  compare,
  remaining,
  higherAI,
  validNumber,
  randomSecret,
  type Guess,
} from '../src/game/higher'
import { offline, playOffline } from '../src/game/offline'
import type { Network } from '../src/types/game'
async function sync(a: Network, b: Network) {
  for (let i = 0; i < 10; i++) {
    if (a.received === b.sent.length && b.received === a.sent.length) return
    for (const packet of a.sent.slice(b.received)) await receive(b, packet)
    for (const packet of b.sent.slice(a.received)) await receive(a, packet)
  }
  throw Error('Outboxes never settled')
}

const rules = { digits: 4, assist: false }
async function pair() {
  const a = newRoom('host', roomCode(), 'A', rules),
    b = newRoom('guest', a.code, 'B', { digits: 9, assist: true })
  expect(a.sent).toHaveLength(0)
  connectPlayer(a, b.player, a.session, b.name)
  connectPlayer(b, a.player, a.session, a.name)
  await submit(b, '111111111')
  expect(b.hash).toBe('')
  expect(isMessage(a.sent[0])).toBe(false)
  expect(isHigherMessage(a.sent[0])).toBe(true)
  await sync(a, b)
  expect(b.higher).toEqual(rules)
  await submit(a, '1111')
  await submit(b, '6742')
  await sync(a, b)
  return { a, b }
}
it('accepts exactly 1–9 decimal digits with repeats and no leading zero', () => {
  for (let n = 1; n <= 9; n++) {
    const { low, high } = limits(n)
    expect(low).toBe(10 ** (n - 1))
    expect(high).toBe(10 ** n - 1)
    for (const x of [String(low), String(high), randomSecret(n)]) expect(validNumber(x, n)).toBe(true)
    for (const x of [String(low - 1), String(high + 1), '0'.repeat(n)])
      expect(validNumber(x, n)).toBe(false)
  }
  for (const x of ['0123', '1.23', '-123', '445 ', '1e22', '111a', '111\n', 1111])
    expect(validNumber(x, 4)).toBe(false)
  expect(() => limits(10)).toThrow()
  expect(() => limits(0)).toThrow()
})
it('bounds possible values using completed comparisons only', () => {
  const attempts = ['5000', '7500'].map((digits) => ({ digits, feedback: compare('6742', digits) }))
  expect(attempts.map((x) => x.feedback)).toEqual(['HIGHER', 'LOWER'])
  expect(remaining(4, attempts)).toEqual({ low: 5001, high: 7499 })
  expect(compare('6742', '6742')).toBe('CORRECT')
  for (const level of ['Easy', 'Medium', 'Hard'] as const) {
    const guess = Number(higherAI(4, attempts, level))
    expect(guess).toBeGreaterThanOrEqual(level === 'Easy' ? 5001 : 5625)
    expect(guess).toBeLessThanOrEqual(level === 'Easy' ? 7499 : 6875)
  }
  expect(higherAI(4, attempts, 'Hard')).toBe('6250')
  const history: Guess[] = []
  for (let i = 0; i < 30; i++) {
    const digits = higherAI(9, history, 'Hard')
    history.push({ digits, feedback: compare('999999999', digits) })
    if (digits === '999999999') break
  }
  expect(history.at(-1)?.feedback).toBe('CORRECT')
})
it('sends no secret or guesses before both locks, verifies a draw and rematches', async () => {
  const { a, b } = await pair()
  expect(a.sent.map((x) => x.move.kind)).toEqual(['setup', 'commit'])
  await submit(a, '999')
  await submit(a, '5000')
  await sync(a, b)
  expect(b.otherGuess).toBe('')
  expect(b.rounds).toHaveLength(0)
  await submit(b, '2222')
  await sync(a, b)
  expect(a.rounds[0]).toEqual({
    mine: { digits: '5000', feedback: 'HIGHER' },
    theirs: { digits: '2222', feedback: 'LOWER' },
  })
  expect(a.otherSecret).toBe('')
  await submit(a, '6742')
  await submit(b, '1111')
  await sync(a, b)
  expect([a.result, b.result, a.otherSecret, b.otherSecret]).toEqual(['draw', 'draw', '6742', '1111'])
  rematch(a)
  rematch(b)
  await sync(a, b)
  expect(a.id).toBe(b.id)
  expect(b.secret).toBe('')
  expect(b.higher).toEqual(rules)
})
it.each(['salt', 'history', 'win'])('audits %s', async (change) => {
  const { a, b } = await pair()
  await submit(a, '2000')
  await submit(b, '3333')
  await sync(a, b)
  if (change === 'salt') b.salt = 'f'.repeat(32)
  if (change === 'history') a.rounds[0].mine.feedback = 'LOWER'
  await submit(a, '6742')
  await submit(b, '3333')
  await sync(a, b)
  expect([a.result, b.result]).toEqual(change === 'win' ? ['win', 'loss'] : ['invalid', 'invalid'])
})
it('keeps local guesses hidden until both are ready and supports practice', () => {
  let g = offline('local', 'A', 'Easy', 'B', rules)
  for (const value of ['1111', '2222', '2222', '1111']) {
    expect(g.pass).toBe(true)
    expect(g.rounds).toHaveLength(0)
    g = playOffline({ ...g, pass: false }, value)
  }
  expect(g.result).toBe('draw')
  const solo = offline('solo', 'A', 'Easy', '', rules)
  expect(playOffline(solo, solo.otherSecret).result).toBe('win')
})

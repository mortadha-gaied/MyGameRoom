import { expect, it } from 'vitest'
import { newRoom, connectPlayer, receive, submit, rematch } from '../src/multiplayer/match'
import { isMessage, roomCode, validCode } from '../src/multiplayer/protocol'
import type { Network } from '../src/types/game'

async function sync(a: Network, b: Network) {
  for (let i = 0; i < 10; i++) {
    if (a.received === b.sent.length && b.received === a.sent.length) return
    for (const packet of a.sent.slice(b.received)) await receive(b, packet)
    for (const packet of b.sent.slice(a.received)) await receive(a, packet)
  }
  throw Error('Outboxes never settled')
}
async function pair() {
  const a = newRoom('host', roomCode(), 'A'),
    b = newRoom('guest', a.code, 'B')
  connectPlayer(a, b.player, a.session, b.name)
  connectPlayer(b, a.player, a.session, a.name)
  await submit(a, '1023')
  await submit(b, '5831')
  await sync(a, b)
  return { a, b }
}
it('validates versions, identifiers, digits and score bounds', async () => {
  const { a } = await pair()
  const packet = a.sent[0]
  expect(validCode(a.code)).toBe(true)
  expect(isMessage(packet)).toBe(true)
  for (const change of [
    { v: 0 },
    { match: '' },
    { seq: 0 },
    { round: -1 },
    { move: { kind: 'guess', digits: '1123' } },
    { move: { kind: 'score', feedback: { exact: 3, misplaced: 1 } } },
    { move: { kind: 'score', feedback: { exact: 2, misplaced: 3 } } },
  ])
    expect(isMessage({ ...packet, ...change })).toBe(false)
})
it('waits for both locks, recovers from a serialized snapshot, then verifies a draw', async () => {
  const { a, b } = await pair()
  await submit(a, '1537')
  await submit(a, '5831')
  await sync(a, b)
  expect(a.sent.map((p) => p.move.kind)).toEqual(['commit', 'lock'])
  expect(b.otherGuess).toBe('')
  expect(b.otherSecret).toBe('')
  const back = JSON.parse(JSON.stringify(a))
  await submit(b, '1045')
  await sync(back, b)
  expect(back.rounds[0].mine.feedback).toEqual({ exact: 1, misplaced: 2 })
  expect(back.result).toBeNull()
  expect(back.sent.some((p: (typeof a.sent)[number]) => p.move.kind === 'reveal')).toBe(false)
  await submit(back, '5831')
  await submit(b, '1023')
  await sync(back, b)
  expect([back.result, b.result]).toEqual(['draw', 'draw'])
  expect(b.otherSecret).toBe('1023')
  const old = b.hash,
    id = b.id
  rematch(back)
  await sync(back, b)
  expect(b.requested).toBe(true)
  rematch(b)
  await sync(back, b)
  expect(back.id).toBe(b.id)
  expect(b.id).not.toBe(id)
  expect(b.rounds).toHaveLength(0)
  expect(b.hash).toBe('')
  await submit(b, '5831')
  expect(b.hash).not.toBe(old)
})
it('ignores duplicates, blocks out of sequence and unrelated events', async () => {
  const { a, b } = await pair()
  expect(await receive(b, a.sent[0])).toBe(false)
  await expect(receive(b, { ...a.sent[0], seq: 4 })).rejects.toThrow()
  await expect(receive(b, { ...a.sent[0], seq: 2, match: a.session + '-2' })).rejects.toThrow()
  expect(b.received).toBe(1)
})
it('detects a forged historical clue at reveal', async () => {
  const { a, b } = await pair()
  await submit(a, '1537')
  await submit(b, '1234')
  await receive(b, a.sent[1])
  await receive(a, b.sent[1])
  await receive(b, a.sent[2])
  b.sent[3].move = { kind: 'score', feedback: { exact: 0, misplaced: 0 } }
  await sync(a, b)
  await submit(a, '5831')
  await submit(b, '1234')
  await sync(a, b)
  expect(a.result).toBe('invalid')
  expect(b.result).toBe('invalid')
})
it('cannot reveal a changed number', async () => {
  const { a, b } = await pair()
  b.secret = '4567'
  await submit(a, '4567')
  await submit(b, '1234')
  await sync(a, b)
  expect(a.result).toBe('invalid')
})

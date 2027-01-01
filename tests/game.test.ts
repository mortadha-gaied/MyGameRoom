import { describe, it, expect } from 'vitest'
import { valid, score, allowed, randomNumber, outcome } from '../src/game/numbers'
import { candidates, chooseGuess } from '../src/game/ai'
import { offline, playOffline } from '../src/game/offline'
import { record, initialStats } from '../src/services/storage'
import { commitment, token, verify } from '../src/game/commitment'

describe('four distinct digits', () => {
  it.each(['1234', '1023', '9072'])('accepts %s', (n) => expect(valid(n)).toBe(true))
  it.each(['0123', '1123', '12345', '123', '123a', '1234 ', ''])('rejects %s', (n) =>
    expect(valid(n)).toBe(false)
  )
  it('blocks leading zero, duplicates and extra digits', () => {
    expect(allowed('', '0')).toBe(false)
    expect(allowed('1', '0')).toBe(true)
    expect(allowed('102', '0')).toBe(false)
    expect(allowed('1234', '5')).toBe(false)
  })
  it('generates valid secrets', () => {
    for (let i = 0; i < 400; i++) expect(valid(randomNumber())).toBe(true)
  })
  it.each([
    ['1537', 1, 2],
    ['5831', 4, 0],
    ['3158', 0, 4],
    ['2679', 0, 0],
  ])('scores %s without positions', (n, exact, misplaced) => {
    expect(score('5831', n)).toEqual({ exact, misplaced })
  })
  it('awards simultaneous wins equally', () => {
    const win = score('1234', '1234'),
      miss = score('1234', '4321')
    expect(outcome(win, win)).toBe('draw')
    expect(outcome(miss, win)).toBe('loss')
    expect(outcome(win, miss)).toBe('win')
    expect(outcome(miss, miss)).toBeNull()
  })
})
it('eliminates incompatible numbers and chooses without a secret', () => {
  const history = [{ digits: '1234', feedback: score('2143', '1234') }]
  expect(candidates([])).toHaveLength(4536)
  expect(candidates(history)).toHaveLength(9)
  for (const level of ['Easy', 'Medium', 'Hard'] as const)
    expect(candidates(history)).toContain(chooseGuess(history, level))
})
it('keeps local guesses private until both players submit', () => {
  let s = offline('local', 'Alice')
  for (const n of ['1234', '5678', '5678']) {
    expect(s.pass).toBe(true)
    s = playOffline({ ...s, pass: false }, n)
    expect(s.rounds).toHaveLength(0)
  }
  s = playOffline({ ...s, pass: false }, '1234')
  expect(s.result).toBe('draw')
  expect(s.rounds).toHaveLength(1)
})
it('counts each game once', () => {
  const game = offline('solo', 'Alice')
  const win = playOffline(game, game.otherSecret)
  const stats = record(initialStats, win)
  expect(record(stats, win)).toMatchObject({ wins: 1, streak: 1, best: 1 })
})
it('binds the salt, match and digits', async () => {
  const salt = token(),
    hash = await commitment('match', '1234', salt)
  expect(await verify('match', '1234', salt, hash)).toBe(true)
  expect(await verify('match', '4321', salt, hash)).toBe(false)
  expect(await verify('other', '1234', salt, hash)).toBe(false)
  expect(await verify('match', '1234', token(), hash)).toBe(false)
})

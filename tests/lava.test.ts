import { describe, it, expect } from 'vitest'
import {
  allowed,
  alphabet,
  categories,
  defaults,
  glyphs,
  guess,
  hits,
  langs,
  normalized,
  pool,
  presets,
  validRules,
  visible,
  type Category,
  type Clue,
  type Rules,
} from '../src/lava/words'
import {
  create,
  descent,
  eliminate,
  finished,
  fox,
  lives,
  next,
  offlineTurn,
  offlineWord,
  options,
  playable,
  round,
  setSecret,
  type Match,
} from '../src/lava/engine'
import { again, connect, hint, lock, receive, seal, validMessage, type Packet } from '../src/lava/online'
import { mood } from '../src/lava/Scene'

describe('Lava word validation and solving', () => {
  it('keeps Latin words within both limits and disallows nonletters, digits and other scripts', () => {
    expect(allowed('APPLE', defaults)).toBe(true)
    expect(allowed('Elephant', defaults)).toBe(true)
    for (const w of [
      'test',
      'thunderbolt',
      'éléphant',
      '١٢٣٤٥',
      'hello!',
      'hello1',
      'a word',
      'aa-bb',
      'meow\u200b',
      'ABCدE',
      'ßball',
      '😀😀😀😀😀',
      '',
    ])
      expect(allowed(w, defaults)).toBe(false)
    for (const patch of [
      { min: 12, max: 9 },
      { lives: 3 },
      { lives: 9 },
      { lives: 4.5 },
      { best: 4 },
      { timer: 45 },
      { category: 'random' },
      { lang: 'de' },
    ]) {
      const r = { ...defaults, ...patch } as Rules
      expect(validRules(r)).toBe(false)
      expect(() => create('local', r, 'a', 'b')).toThrow()
    }
  })
  it('matches every occurrence without displaying other letters', () => {
    const e = hits('ELEPHANT', 'en', 'E')
    expect(e).toEqual([
      [0, 'E'],
      [2, 'E'],
    ])
    expect(visible(8, [{ letter: 'E', hits: e }])).toEqual(['E', '', 'E', '', '', '', '', ''])
    expect(hits('elephant', 'en', 'A')).toEqual([[5, 'A']])
    expect(hits('elephant', 'en', 'Z')).toEqual([])
  })
  it('preserves French accents and ligatures when guessing base letters', () => {
    expect(normalized('Élève', 'fr')).toBe('ELEVE')
    expect(normalized('E\u0301le\u0300ve', 'fr')).toBe('ELEVE')
    expect(hits('Élève', 'fr', 'E')).toEqual([
      [0, 'É'],
      [2, 'È'],
      [4, 'E'],
    ])
    expect(normalized('ŒufÆÇÊÎÔÛËÀÿ', 'fr')).toBe('OUFACEIOUEAY')
    expect(hits('œuf', 'fr', 'O')).toEqual([[0, 'Œ']])
    expect(allowed('françois', { ...defaults, lang: 'fr' })).toBe(true)
    expect(allowed('l’école', { ...defaults, lang: 'fr' })).toBe(false)
  })
  it('normalizes Arabic while preserving marks for feedback and differentiating ة and ء', () => {
    expect(normalized('أإآٱاىئؤءةه', 'ar')).toBe('اااااييوءةه')
    expect(normalized('مَدْرَسَةٌ', 'ar')).toBe('مدرسة')
    expect(hits('مَدْرَسَةٌ', 'ar', 'م')).toEqual([[0, 'مَ']])
    expect(hits('أَرَانِب', 'ar', 'ا')).toEqual([
      [0, 'أَ'],
      [2, 'ا'],
    ])
    expect(allowed('مَدْرَسَةٌ', { ...defaults, lang: 'ar' })).toBe(true)
    expect(glyphs('عَلَمٌ', 'ar')).toHaveLength(3)
    for (const w of ['َمدرسة', 'مـدرسة', 'مدرست9', 'مدرسہ', 'مدر سة', 'مدرس،ة', 'ب١٢٣٤٥'])
      expect(allowed(w, { ...defaults, lang: 'ar' })).toBe(false)
  })
  it('supplies licensed offline suggestions for all categories, languages and presets', () => {
    for (const lang of langs)
      for (const key of categories)
        for (const [name, preset] of Object.entries(presets)) {
          const r = { ...defaults, ...preset, category: key as Category, lang }
          const list = pool(r)
          expect(list.length, lang + '/' + key + '/' + name).toBeGreaterThan(0)
          for (const w of list) {
            expect(allowed(w, r)).toBe(true)
            expect([...normalized(w, lang)].every((x) => alphabet(lang).includes(x))).toBe(true)
          }
        }
  })
  it('supports all exact custom lengths when the category is unrestricted', () => {
    for (const lang of langs)
      for (let min = 3; min <= 15; min++) {
        const words = pool({ ...defaults, lang, min, max: min })
        expect(words.length, lang + '/' + min).toBeGreaterThan(0)
      }
  })
  for (const level of ['Easy', 'Medium', 'Hard'] as const) {
    it(level + ' chooses an available letter using public clues only', () => {
      for (const lang of langs) {
        const r = { ...defaults, lang }
        const answer = pool(r)[0]
        const [a, b] = alphabet(lang)
        const clues = [{ letter: a, hits: hits(answer, lang, a) }]
        const chosen = guess(level, r, normalized(answer, lang).length, clues, [b])
        expect(alphabet(lang)).toContain(chosen)
        expect([a, b]).not.toContain(chosen)
        expect(clues).toHaveLength(1)
      }
    })
  }
  it('Hard identifies a unique candidate when enough of the pattern is known', () => {
    const r = { ...defaults, category: 'animals' as const }
    const log = Array.from('ELPHAN').map((letter) => ({ letter, hits: hits('elephant', 'en', letter) }))
    expect(guess('Hard', r, 8, log, [])).toBe('T')
  })
})
function local(a: string, b: string, patch: Partial<Rules> = {}) {
  const s = create('local', { ...defaults, lives: 4, ...patch }, 'A', 'B')
  expect(offlineWord(s, a, fox)).toBe(true)
  expect(s.pass).toBe(true)
  expect(offlineWord(s, b, fox)).toBe(false)
  s.pass = false
  expect(offlineWord(s, b, fox)).toBe(true)
  expect(playable(s)).toBe(true)
  return s
}
function turn(s: Match, letters: [string, string]) {
  const n = round(s)
  expect(offlineTurn(s, letters[s.me])).toBe(true)
  expect(round(s)).toBe(n)
  expect(s.pass).toBe(true)
  expect(offlineTurn(s, letters[s.me])).toBe(false)
  s.pass = false
  expect(offlineTurn(s, letters[s.me])).toBe(true)
  expect(round(s)).toBe(n + 1)
}
describe('private play, gravity and simultaneous outcomes', () => {
  it.each([4, 5, 6, 7, 8])('uses exactly %i steps, from relaxed to panic and disappearance', (max) => {
    const log: Clue[] = [{ letter: 'A', hits: [[0, 'A']] }]
    for (let i = 0; i <= max; i++) {
      const remaining = lives({ ...defaults, lives: max }, log)
      expect(remaining).toBe(max - i)
      expect(descent(remaining, max)).toBeCloseTo(i / max)
      if (remaining > 0)
        expect(mood(max, remaining)).toBe(
          i === 0
            ? 'happy'
            : remaining === 1
              ? 'panic'
              : i === 1
                ? 'oops'
                : i === 2
                  ? 'uneasy'
                  : 'worried'
        )
      log.push({ letter: String(i), hits: [] })
    }
  })
  it('rejects edits, invalid guesses and duplicates, and penalizes misses once', () => {
    const m = local('APPLE', 'LEMON')
    expect(setSecret(m, 0, 'GRAPE', fox)).toBe(false)
    for (const x of ['a', 'B1', ' ', '9', 'É', '']) expect(offlineTurn(m, x)).toBe(false)
    turn(m, ['E', 'X'])
    expect(m.people.map((x) => lives(m.rules, x.guesses))).toEqual([4, 3])
    expect(offlineTurn(m, 'E')).toBe(false)
    expect(round(m)).toBe(2)
  })
  it('scores a solve or a sole exhaustion and prevents further actions', () => {
    const s = local('MANGO', 'MAMMA')
    turn(s, ['M', 'M'])
    turn(s, ['A', 'A'])
    expect(s.result).toBe(0)
    expect(s.score).toEqual([1, 0])
    expect(offlineTurn(s, 'B')).toBe(false)
    const m = local('MANGO', 'APPLE')
    for (const x of 'ZXWV') turn(m, [x, 'MANG'[round(m) - 1]])
    expect(m.result).toBe(1)
  })
  it('draws when both solve', () => {
    const m = local('MAMMA', 'MAMMA')
    turn(m, ['M', 'A'])
    turn(m, ['A', 'M'])
    expect(m.result).toBe('draw')
    expect(m.score).toEqual([0, 0])
  })
  it('draws when both exhaust, or one solves as the other exhausts', () => {
    for (const a of ['ZXWV', 'APLE']) {
      const m = local('LEMON', 'APPLE')
      for (let i = 0; i < 4; i++) turn(m, [a[i], 'ZXWV'[i]])
      expect(m.result).toBe('draw')
      expect(m.score).toEqual([0, 0])
    }
  })
  it.each([1, 3, 5, 7])('keeps scores between games in best of %i', (best) => {
    const m = local('APPLE', 'MAMMA', { best })
    for (let i = 1; i <= Math.ceil(best / 2); i++) {
      turn(m, ['M', 'Z'])
      turn(m, ['A', 'W'])
      expect(m.score[0]).toBe(i)
      expect(finished(m)).toBe(i === Math.ceil(best / 2))
      next(m)
      expect(m.people[1].word).toBe('')
      if (i < Math.ceil(best / 2)) {
        m.pass = false
        offlineWord(m, 'APPLE', fox)
        m.pass = false
        offlineWord(m, 'MAMMA', fox)
      }
    }
    expect(m.score).toEqual([0, 0])
  })
  it('gives solo mode a word, one fair hint and an independent result', () => {
    const s = create('solo', { ...defaults, hints: true }, 'A', 'B')
    const word = normalized(s.people[1].word, 'en')
    expect(eliminate(s, 0)).toHaveLength(2)
    for (const removed of s.people[0].removed) {
      expect(word).not.toContain(removed)
      expect(options(s, 0)).not.toContain(removed)
    }
    expect(eliminate(s, 0)).toEqual([])
    for (const letter of new Set(word)) expect(offlineTurn(s, letter)).toBe(true)
    expect(s.result).toBe(0)
    expect(s.verified).toBe(true)
    expect(s.people[1].guesses).toEqual([])
  })
})

function handshake(a: Match, b: Match) {
  connect(a, b.player, a.session, b.name)
  connect(b, a.player, a.session, a.name)
}
async function exchange(a: Match, b: Match, change?: (p: Packet, src: Match) => void) {
  for (let cycle = 0; cycle < 10; cycle++) {
    if (a.received === b.sent.length && b.received === a.sent.length) return
    for (const [src, dst] of [
      [a, b],
      [b, a],
    ]) {
      for (const original of src.sent.slice(dst.received)) {
        const p = structuredClone(original)
        change?.(p, src)
        await receive(dst, p)
        if (dst.invalid) return
      }
    }
  }
  throw Error('messages did not settle')
}
async function pair(patch: Partial<Rules> = {}, wa = 'LEMON', wb = 'MAMMA') {
  const a = create('online', { ...defaults, lives: 4, ...patch }, 'A', '', fox, 'Medium', 'ABCD24')
  const b = create('online', defaults, 'B', '', fox, 'Medium', a.code, 1)
  handshake(a, b)
  await exchange(a, b)
  expect(a.rules).toEqual(b.rules)
  await seal(a, wa, fox)
  await seal(b, wb, { ...fox, pet: 'panda' })
  await exchange(a, b)
  expect(a.people[1].word).toBe('')
  expect(b.people[0].word).toBe('')
  expect(a.people[1].look.pet).toBe('panda')
  return [a, b]
}
describe('Lava peer protocol', () => {
  it('locks both letters before disclosure, ignores replay and verifies both secret histories', async () => {
    const [a, b] = await pair()
    await lock(a, 'M')
    await exchange(a, b)
    expect(a.sent.at(-1)?.action.kind).toBe('lock')
    expect(b.people[0].letter).toBe('')
    expect(JSON.stringify(a.sent)).not.toContain('LEMON')
    await lock(b, 'X')
    await exchange(a, b)
    expect(a.people[0].guesses[0].hits).toHaveLength(3)
    expect(a.people[1].guesses[0].hits).toHaveLength(0)
    expect(a.people.map((p) => p.guesses)).toEqual(b.people.map((p) => p.guesses))
    const n = a.sent.length
    await lock(a, 'M')
    await lock(a, 'É')
    expect(a.sent.length).toBe(n)
    await receive(b, a.sent.at(-1)!)
    expect(b.people[1].guesses).toHaveLength(1)
    expect(JSON.stringify(b.sent)).not.toContain('MAMMA')
    await lock(a, 'A')
    await lock(b, 'Y')
    await exchange(a, b)
    for (const s of [a, b]) {
      expect(s.invalid).toBe(false)
      expect(s.verified).toBe(true)
      expect(s.result).toBe(0)
      expect(s.people.map((p) => p.word)).toEqual(['LEMON', 'MAMMA'])
    }
    again(a)
    again(b)
    await exchange(a, b)
    expect(a.index).toBe(2)
    expect(b.index).toBe(2)
    expect(a.people[0].size).toBe(0)
  })
  it('reconnects with a locked round in flight and preserves separate hints', async () => {
    const [a, b] = await pair({ hints: true, best: 3 })
    hint(a)
    hint(b)
    await exchange(a, b)
    expect(a.people.map((p) => p.removed)).toEqual(b.people.map((p) => p.removed))
    expect(a.people[0].removed).toHaveLength(2)
    await lock(a, 'M')
    await exchange(a, b)
    await lock(b, 'L')
    const fresh = structuredClone(a)
    handshake(fresh, b)
    await exchange(fresh, b)
    expect(round(fresh)).toBe(2)
    expect(fresh.people[0].guesses).toEqual(b.people[0].guesses)
    await lock(fresh, 'A')
    await lock(b, 'E')
    await exchange(fresh, b)
    expect(fresh.verified && b.verified).toBe(true)
    again(fresh)
    await exchange(fresh, b)
    again(b)
    await exchange(fresh, b)
    expect(fresh.score).toEqual([1, 0])
    expect(b.score).toEqual([1, 0])
  })
  it('verifies French spellings and simultaneous draws', async () => {
    const [a, b] = await pair({ lang: 'fr' }, 'Élève', 'Élève')
    for (const x of 'ELV') {
      await lock(a, x)
      await lock(b, x)
      await exchange(a, b)
    }
    expect(a.verified && b.verified).toBe(true)
    expect(b.result).toBe('draw')
    expect(a.people[1].word).toBe('Élève')
  })
  it.each(['word', 'salt', 'letter', 'positions', 'history', 'round', 'identity'])(
    'rejects changed %s',
    async (change) => {
      const [a, b] = await pair()
      for (const x of 'MA') {
        await lock(a, x)
        await lock(b, x)
        await exchange(a, b, (p, src) => {
          if (src !== b) return
          const event = p.action
          if (change === 'word' && event.kind === 'reveal') event.word = 'AAAAA'
          if (change === 'salt' && event.kind === 'reveal') event.salt = '0'.repeat(32)
          if (change === 'letter' && event.kind === 'letter') event.letter = 'P'
          if (change === 'positions' && event.kind === 'clue') event.hits = [[9, 'M']]
          if (change === 'history' && event.kind === 'clue' && p.round === 1) event.hits = []
          if (change === 'round') p.round++
          if (change === 'identity') p.message = 'false'
        })
        if (a.invalid || b.invalid) break
      }
      expect(a.invalid || b.invalid).toBe(true)
      expect(a.verified || b.verified).toBe(false)
    }
  )
  it('checks the full reveal against feedback even when the final outcome agrees', async () => {
    const [a, b] = await pair()
    await lock(a, 'M')
    await lock(b, 'L')
    await exchange(a, b)
    b.people[1].word = 'MAMMS'
    for (const x of 'ZXWV') {
      await lock(a, x)
      await lock(b, x)
      await exchange(a, b)
    }
    expect(a.invalid).toBe(true)
    expect(a.verified).toBe(false)
  })
  it('rejects premature disclosure, malformed packets and unsupported configuration', async () => {
    const [a, b] = await pair()
    await lock(a, 'A')
    const p = a.sent.at(-1)!
    expect(validMessage({ ...p, action: { kind: 'rules', rules: { ...defaults, lives: 0 } } })).toBe(
      false
    )
    expect(validMessage({ ...p, action: { kind: 'letter', letter: 'A', salt: 'bad' } })).toBe(false)
    await receive(b, { ...p, action: { kind: 'reveal', word: 'LEMON', salt: a.people[0].salt } })
    expect(b.invalid).toBe(true)
  })
})

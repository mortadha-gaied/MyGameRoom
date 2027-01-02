import { hashPayload, token } from '../game/commitment'
import { isMessage, VERSION, type Greeting, type Control } from '../multiplayer/protocol'
import { Transport, type Status } from '../multiplayer/transport'
import {
  id,
  round,
  other,
  setSecret,
  available,
  canHelp,
  eliminate,
  resolve,
  finish,
  next,
  playable,
  realLetter,
  validFeedback,
  validLook,
  type Side,
  type Match,
  type Look,
} from './engine'
import { integer, allowed, validRules, normalized, glyphs, hits, type Rules, type Hit } from './words'

type Action =
  | { kind: 'rules'; rules: Rules }
  | { kind: 'seal'; look: Look; size: number; hash: string }
  | { kind: 'lock'; hash: string }
  | { kind: 'letter'; letter: string; salt: string }
  | { kind: 'clue'; hits: Hit[] }
  | { kind: 'remove'; letters: string[] }
  | { kind: 'reveal'; word: string; salt: string }
  | { kind: 'hint' | 'verified' | 'again' | 'invalid' }
export interface Packet {
  v: typeof VERSION
  type: 'move'
  seq: number
  match: string
  round: number
  message: string
  action: Action
}
const digest = (x: unknown) => typeof x === 'string' && /^[0-9a-f]{64}$/.test(x)
const salt = (x: unknown) => typeof x === 'string' && /^[0-9a-f]{32}$/.test(x)
function valid(a: Action) {
  if (!a) return false
  switch (a.kind) {
    case 'rules':
      return validRules(a.rules)
    case 'seal':
      return digest(a.hash) && integer(a.size, 3, 15) && validLook(a.look)
    case 'lock':
      return digest(a.hash)
    case 'letter':
      return typeof a.letter === 'string' && a.letter.length === 1 && salt(a.salt)
    case 'clue':
      return Array.isArray(a.hits) && a.hits.length <= 15
    case 'remove':
      return (
        Array.isArray(a.letters) &&
        a.letters.length === 2 &&
        a.letters.every((x) => typeof x === 'string' && x.length === 1)
      )
    case 'reveal':
      return salt(a.salt) && typeof a.word === 'string' && a.word.length <= 96
    case 'hint':
    case 'verified':
    case 'again':
    case 'invalid':
      return true
    default:
      return false
  }
}
export function validMessage(x: unknown): x is Packet | Greeting | Control {
  if (!x || typeof x !== 'object') return false
  const p = x as Packet
  if (p.type !== 'move') return isMessage(x)
  return (
    p.v === VERSION &&
    integer(p.seq, 1, 1e8) &&
    integer(p.round, 1, 32) &&
    typeof p.match === 'string' &&
    /^[0-9a-f]{32}-[1-9]\d{0,8}$/.test(p.match) &&
    typeof p.message === 'string' &&
    p.message.length <= 100 &&
    valid(p.action)
  )
}
const messageID = (player: string, match: string, r: number, seq: number) =>
  [player, match, r, seq].join(':')
function send(s: Match, action: Action) {
  const seq = s.sent.length + 1,
    match = id(s),
    r = round(s)
  s.sent.push({
    v: VERSION,
    type: 'move',
    seq,
    match,
    round: r,
    message: messageID(s.player, match, r, seq),
    action,
  })
}
export function invalid(s: Match) {
  if (s.invalid) return
  s.invalid = true
  send(s, { kind: 'invalid' })
}
export function connect(s: Match, player: string, session: string, name: string) {
  if ((s.remote && s.remote !== player) || (s.session && s.session !== session)) return invalid(s)
  s.people[other(s.me)].name = name
  s.remote = player
  s.session = session
  if (!s.me && !s.sent.length) send(s, { kind: 'rules', rules: s.rules })
}
function wordHash(s: Match, i: Side, word: string, salt: string) {
  return hashPayload([
    'lava-word-v1',
    id(s),
    i,
    s.rules,
    normalized(word, s.rules.lang),
    word.normalize('NFC'),
    salt,
  ])
}
function letterHash(s: Match, i: Side, letter: string, salt: string) {
  // Both sides bind the confirmed letter to the same completed public history.
  return hashPayload([
    'lava-letter-v1',
    id(s),
    round(s),
    i,
    s.people.map((p) => p.guesses),
    letter,
    salt,
  ])
}
export async function seal(s: Match, word: string, look: Look) {
  if (!setSecret(s, s.me, word, look)) return
  const p = s.people[s.me]
  p.salt = token()
  p.wordHash = await wordHash(s, s.me, p.word, p.salt)
  send(s, { kind: 'seal', size: p.size, hash: p.wordHash, look })
}
function openIfLocked(s: Match) {
  if (!s.people.every((p) => p.lock)) return
  const p = s.people[s.me]
  send(s, { kind: 'letter', letter: p.letter, salt: p.nonce })
}
export async function lock(s: Match, letter: string) {
  if (!available(s, s.me, letter)) return
  const p = s.people[s.me]
  p.letter = letter
  p.nonce = token()
  p.lock = await letterHash(s, s.me, letter, p.nonce)
  send(s, { kind: 'lock', hash: p.lock })
  openIfLocked(s)
}
export function hint(s: Match) {
  if (!canHelp(s, s.me)) return
  s.people[s.me].pending = true
  send(s, { kind: 'hint' })
}
export function again(s: Match) {
  const p = s.people[s.me]
  if (!s.verified || s.invalid || p.again) return
  p.again = true
  send(s, { kind: 'again' })
  if (s.people.every((p) => p.again)) next(s)
}
async function verify(s: Match, word: string, salt: string) {
  const i = other(s.me),
    p = s.people[i],
    me = s.people[s.me]
  if (
    !allowed(word, s.rules) ||
    p.size !== glyphs(word, s.rules.lang).length ||
    p.wordHash !== (await wordHash(s, i, word, salt))
  )
    return false
  if (me.removed.some((x) => normalized(word, s.rules.lang).includes(x))) return false
  return me.guesses.every(
    (c) => JSON.stringify(c.hits) === JSON.stringify(hits(word, s.rules.lang, c.letter))
  )
}
export async function receive(s: Match, p: Packet) {
  if (s.invalid) return
  if (
    !validMessage(p) ||
    p.type !== 'move' ||
    p.message !== messageID(s.remote, p.match, p.round, p.seq)
  )
    return invalid(s)
  if (p.seq <= s.received) return
  if (p.seq !== s.received + 1 || p.match !== id(s) || p.round !== round(s)) return invalid(s)
  s.received = p.seq
  const a = p.action,
    i = other(s.me),
    them = s.people[i],
    me = s.people[s.me]
  if (a.kind === 'invalid') {
    s.invalid = true
    return
  }
  if (a.kind === 'rules') {
    if (!s.me || s.configured || p.seq !== 1) return invalid(s)
    s.rules = a.rules
    s.configured = true
    return
  }
  if (!s.configured) return invalid(s)
  if (a.kind === 'seal') {
    if (them.size || !integer(a.size, s.rules.min, s.rules.max) || s.result !== null) return invalid(s)
    them.size = a.size
    them.wordHash = a.hash
    them.look = a.look
    if (playable(s)) s.started = Date.now()
    return
  }
  if (a.kind === 'reveal') {
    if (s.result === null || them.word || !(await verify(s, a.word, a.salt))) return invalid(s)
    them.word = a.word
    send(s, { kind: 'verified' })
    return
  }
  if (a.kind === 'verified') {
    if (s.result === null || !them.word || s.verified) return invalid(s)
    finish(s)
    return
  }
  if (a.kind === 'again') {
    if (!s.verified || them.again) return invalid(s)
    them.again = true
    if (me.again) next(s)
    return
  }
  if (!playable(s)) return invalid(s)
  if (a.kind === 'hint') {
    const letters = eliminate(s, i)
    if (!letters.length) return invalid(s)
    send(s, { kind: 'remove', letters })
    return
  }
  if (a.kind === 'remove') {
    if (
      !me.pending ||
      new Set(a.letters).size !== 2 ||
      !a.letters.every((x) => realLetter(s, x) && !me.guesses.some((c) => c.letter === x))
    )
      return invalid(s)
    me.pending = false
    me.removed = a.letters
    return
  }
  if (a.kind === 'lock') {
    if (them.lock || them.letter) return invalid(s)
    them.lock = a.hash
    openIfLocked(s)
    return
  }
  if (a.kind === 'letter') {
    const x = a.letter
    if (
      !me.lock ||
      !them.lock ||
      them.letter ||
      !realLetter(s, x) ||
      them.removed.includes(x) ||
      them.guesses.some((c) => c.letter === x) ||
      them.lock !== (await letterHash(s, i, x, a.salt))
    )
      return invalid(s)
    them.letter = x
    them.feedback = hits(me.word, s.rules.lang, x)
    send(s, { kind: 'clue', hits: them.feedback })
    return
  }
  if (a.kind === 'clue') {
    if (!them.feedback || me.feedback || !validFeedback(s, s.me, a.hits)) return invalid(s)
    me.feedback = a.hits
    resolve(s)
    if (s.result !== null) send(s, { kind: 'reveal', word: me.word, salt: me.salt })
    return
  }
  invalid(s)
}
export function room(s: Match, update: (s: Match, status: Status) => void) {
  return new Transport<Packet, Match>(s, update, {
    endpoint: (code) => 'arena-lava-v1-' + code,
    valid: validMessage,
    connect,
    receive,
    invalid,
  })
}

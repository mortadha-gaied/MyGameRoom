import { valid, randomIndex } from '../game/numbers'
import { validLength, validNumber, type Clue, type HigherRules } from '../game/higher'
export const VERSION = 1
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const roomCode = () =>
  Array.from({ length: 6 }, () => alphabet[randomIndex(alphabet.length)]).join('')
export const validCode = (value: string) =>
  value.length === 6 && [...value].every((c) => alphabet.includes(c))
export const peerId = (code: string) => 'digitduel-room-' + code
export type Move =
  | { kind: 'setup'; rules: HigherRules }
  | { kind: 'commit'; hash: string }
  | { kind: 'lock' | 'rematch' | 'invalid' | 'verified' }
  | { kind: 'guess'; digits: string }
  | { kind: 'score'; feedback: Clue }
  | { kind: 'reveal'; digits: string; salt: string }

export interface Packet {
  v: typeof VERSION
  type: 'move'
  match: string
  round: number
  seq: number
  move: Move
}
export interface Greeting {
  v: typeof VERSION
  type: 'hello' | 'welcome'
  player: string
  session: string
  name: string
  received: number
}
export type Control = { v: typeof VERSION; type: 'full' | 'expired' | 'version' | 'ping' | 'leave' }
export type Message = Packet | Greeting | Control

function object(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x)
}
function count(x: unknown): x is number {
  return typeof x === 'number' && Number.isSafeInteger(x) && x >= 0
}
function id(x: unknown) {
  return typeof x === 'string' && /^[a-f0-9]{32}$/.test(x)
}
function validMove(x: unknown, higher: boolean): x is Move {
  if (!object(x)) return false
  const number = (v: unknown) => (higher ? typeof v === 'string' && validNumber(v, v.length) : valid(v))
  switch (x.kind) {
    case 'setup':
      return (
        higher && object(x.rules) && validLength(x.rules.digits) && typeof x.rules.assist === 'boolean'
      )
    case 'lock':
    case 'rematch':
    case 'invalid':
    case 'verified':
      return true
    case 'commit':
      return typeof x.hash === 'string' && /^[a-f0-9]{64}$/.test(x.hash)
    case 'guess':
      return number(x.digits)
    case 'reveal':
      return number(x.digits) && id(x.salt)
    case 'score': {
      const f = x.feedback
      if (higher) return f === 'HIGHER' || f === 'LOWER' || f === 'CORRECT'
      return (
        object(f) &&
        count(f.exact) &&
        count(f.misplaced) &&
        f.exact + f.misplaced <= 4 &&
        !(f.exact === 3 && f.misplaced === 1)
      )
    }
    default:
      return false
  }
}

export const isHigherMessage = (x: unknown): x is Message => isMessage(x, true)
export function isMessage(x: unknown, higher = false): x is Message {
  if (!object(x) || x.v !== VERSION) return false
  switch (x.type) {
    case 'hello':
    case 'welcome':
      return (
        id(x.player) &&
        (id(x.session) || (x.type === 'hello' && x.session === '')) &&
        count(x.received) &&
        typeof x.name === 'string' &&
        x.name.length <= 18 &&
        x.name.trim().length > 0
      )
    case 'full':
    case 'version':
    case 'leave':
    case 'expired':
    case 'ping':
      return true
    case 'move':
      return (
        typeof x.match === 'string' &&
        /^[a-f0-9]{32}-[1-9]\d{0,9}$/.test(x.match) &&
        count(x.seq) &&
        x.seq > 0 &&
        count(x.round) &&
        x.round > 0 &&
        validMove(x.move, higher)
      )
    default:
      return false
  }
}

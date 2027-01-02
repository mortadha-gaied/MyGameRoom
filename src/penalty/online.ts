import { hashPayload, token } from '../game/commitment'
import { isMessage, VERSION, type Greeting, type Control } from '../multiplayer/protocol'
import { Transport, type Status } from '../multiplayer/transport'
import {
  active,
  apply,
  gameId,
  next,
  other,
  taker,
  validDirection,
  validRules,
  type Match,
  type Seat,
  type Direction,
  type Rules,
} from './engine'
import { findClub } from './teams'
type Action =
  | { kind: 'setup'; team: string; rules: Rules | null }
  | { kind: 'lock'; hash: string }
  | { kind: 'open'; direction: Direction; salt: string }
  | { kind: 'again' | 'invalid' }
export interface Packet {
  type: 'move'
  v: typeof VERSION
  seq: number
  match: string
  penalty: number
  action: Action
}
const counter = (x: number) => Number.isSafeInteger(x) && x > 0
export function valid(x: unknown): x is Packet | Greeting | Control {
  if (!x || typeof x !== 'object') return false
  const p = x as Packet
  if (p.type !== 'move') return isMessage(x)
  if (
    p.v !== VERSION ||
    !counter(p.seq) ||
    !counter(p.penalty) ||
    typeof p.match !== 'string' ||
    !/^[a-f0-9]{32}-[1-9]\d*$/.test(p.match)
  )
    return false
  const a = p.action
  switch (a?.kind) {
    case 'setup':
      return !!findClub(a.team) && (a.rules === null || validRules(a.rules))
    case 'lock':
      return typeof a.hash === 'string' && /^[a-f0-9]{64}$/.test(a.hash)
    case 'open':
      return validDirection(a.direction) && typeof a.salt === 'string' && /^[a-f0-9]{32}$/.test(a.salt)
    case 'again':
    case 'invalid':
      return true
    default:
      return false
  }
}
function send(s: Match, action: Action) {
  s.sent.push({
    type: 'move',
    v: VERSION,
    seq: s.sent.length + 1,
    match: gameId(s),
    penalty: s.log.length + 1,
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
  s.remote = player
  s.session = session
  s.names[other(s.me)] = name
  if (!s.sent.length) send(s, { kind: 'setup', team: s.teams[s.me], rules: s.me ? null : s.rules })
}
function commitment(s: Match, seat: Seat, d: Direction, salt: string) {
  return hashPayload([
    'penalty-v1',
    gameId(s),
    s.log.length + 1,
    seat,
    seat === taker(s) ? 'shot' : 'save',
    s.first,
    s.teams,
    s.rules.kicks,
    s.rules.series,
    s.wins,
    s.log,
    d,
    salt,
  ])
}
function open(s: Match) {
  if (s.choice && s.locks.every(Boolean)) send(s, { kind: 'open', direction: s.choice, salt: s.salt })
}
export async function lock(s: Match, d: Direction) {
  if (!active(s) || s.choice || !validDirection(d)) return
  s.choice = d
  s.salt = token()
  s.locks[s.me] = await commitment(s, s.me, d, s.salt)
  send(s, { kind: 'lock', hash: s.locks[s.me] })
  open(s)
}
export function again(s: Match) {
  if (!s.ended || s.invalid || s.rematch[s.me]) return
  s.rematch[s.me] = true
  send(s, { kind: 'again' })
  if (s.rematch.every(Boolean)) next(s)
}
export async function receive(s: Match, p: Packet) {
  if (s.invalid) return
  if (!valid(p) || p.type !== 'move' || !s.remote) return invalid(s)
  if (p.seq <= s.received) return
  if (p.seq !== s.received + 1 || p.match !== gameId(s) || p.penalty !== s.log.length + 1)
    return invalid(s)
  const a = p.action,
    i = other(s.me)
  if (a.kind === 'invalid') {
    s.invalid = true
    return
  }
  if (a.kind === 'setup') {
    if (p.seq !== 1 || s.started || !!a.rules !== !!s.me) return invalid(s)
    if (a.rules) s.rules = a.rules
    s.teams[i] = a.team
    // Combine independent random seat tokens for the initial coin toss.
    s.first = ((parseInt(s.player[0], 16) ^ parseInt(s.remote[0], 16)) & 1) as Seat
    s.started = Date.now()
  } else if (a.kind === 'again') {
    if (!s.ended || s.rematch[i]) return invalid(s)
    s.rematch[i] = true
    if (s.rematch[s.me]) next(s)
  } else if (!active(s)) return invalid(s)
  else if (a.kind === 'lock') {
    if (s.locks[i]) return invalid(s)
    s.locks[i] = a.hash
    open(s)
  } else if (a.kind === 'open') {
    if (
      !s.choice ||
      !s.locks.every(Boolean) ||
      s.locks[i] !== (await commitment(s, i, a.direction, a.salt))
    )
      return invalid(s)
    if (s.me) apply(s, a.direction, s.choice)
    else apply(s, s.choice, a.direction)
  } else return invalid(s)
  s.received = p.seq
}
export function room(s: Match, update: (s: Match, status: Status) => void) {
  return new Transport<Packet, Match>(s, update, {
    endpoint: (code) => 'arena-penalty-v1-' + code,
    connect,
    receive,
    valid,
    invalid,
  })
}

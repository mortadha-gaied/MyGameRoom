import { token } from '../game/commitment'
import { randomIndex } from '../game/numbers'
import { type Greeting, type Control, isMessage, VERSION } from '../multiplayer/protocol'
import { type Session, Transport, type Status } from '../multiplayer/transport'
import { type Battle, type Report, apply, execute, battle, audit, legal, resolve } from './engine'
import {
  type Rules,
  type Ship,
  type Seat,
  type Pair,
  type Action,
  other,
  randomFleet,
  powers,
  int,
  validRules,
  validFleet,
} from './rules'

export type Mode = 'ai' | 'local' | 'online'
type Phase = 'lobby' | 'placing' | 'ready' | 'battle' | 'checking' | 'summary' | 'invalid'
type Move =
  | { kind: 'setup'; rules: Rules }
  | { kind: 'ready'; hash: string }
  | { kind: 'action'; action: Action }
  | { kind: 'result'; report: Report }
  | { kind: 'reveal'; fleet: Ship[]; salt: string; guards: number[] }
  | { kind: 'verified' | 'again' | 'invalid' }
export interface FleetPacket {
  type: 'move'
  v: typeof VERSION
  match: string
  seq: number
  turn: number
  actionId: string
  move: Move
}
export interface Match extends Session<FleetPacket> {
  mode: Mode
  phase: Phase
  rules: Rules
  me: Seat
  names: Pair<string>
  id: string
  series: number
  wins: Pair<number>
  fleets: Pair<Ship[]>
  guards: Pair<number[]>
  hashes: Pair<string>
  salt: string
  game?: Battle
  pending?: Action
  again: Pair<boolean>
  pass: boolean
  started: number
  ended: number
  turnAt: number
}
function array<T>(value: T[], max: number, test: (item: T) => boolean) {
  return Array.isArray(value) && value.length <= max && value.every((it) => it !== null && test(it))
}
function moveOK(m: Move) {
  if (!m || typeof m !== 'object') return false
  switch (m.kind) {
    case 'setup':
      return validRules(m.rules)
    case 'ready':
      return typeof m.hash === 'string' && /^[a-f0-9]{64}$/.test(m.hash)
    case 'action': {
      const a = m.action
      return (
        !!a &&
        (a.kind === 'fire' || powers.includes(a.kind)) &&
        typeof a.vertical === 'boolean' &&
        (a.kind === 'shield' ? a.cell === -1 : int(a.cell, 143))
      )
    }
    case 'result': {
      const r = m.report
      return (
        !!r &&
        array(r.shots, 5, (x) => int(x.cell, 143) && ['hit', 'miss', 'blocked'].includes(x.mark)) &&
        array(r.losses, 5, (x) => int(x.type, 5) && array(x.cells, 5, (c) => int(c, 143))) &&
        (r.scan === undefined || int(r.scan, 9))
      )
    }
    case 'reveal':
      return (
        typeof m.salt === 'string' &&
        /^[a-f0-9]{32}$/.test(m.salt) &&
        array(
          m.fleet,
          6,
          (s) => int(s.type, 5) && int(s.start, 143) && typeof s.vertical === 'boolean'
        ) &&
        array(m.guards, 8192, (c) => int(c, 143))
      )
    case 'verified':
    case 'again':
    case 'invalid':
      return true
    default:
      return false
  }
}
export function validPacket(data: unknown): data is FleetPacket | Greeting | Control {
  if (!data || typeof data !== 'object') return false
  const p = data as FleetPacket
  if (p.type !== 'move') return isMessage(data)
  return (
    p.v === VERSION &&
    typeof p.match === 'string' &&
    /^[a-f0-9]{32}-[1-9]\d{0,8}$/.test(p.match) &&
    int(p.seq, 1e8) &&
    p.seq > 0 &&
    int(p.turn, 1e8) &&
    p.turn > 0 &&
    p.actionId === p.match + '/' + p.turn &&
    moveOK(p.move)
  )
}
export async function fleetHash(match: string, fleet: Ship[], salt: string) {
  const value = JSON.stringify([
    'fleet-clash-v1',
    match,
    fleet.map((s) => [s.type, s.start, s.vertical]),
    salt,
  ])
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return Array.from(new Uint8Array(bytes), (x) => x.toString(16).padStart(2, '0')).join('')
}
function blank() {
  return {
    fleets: [[], []] as Pair<Ship[]>,
    guards: [[], []] as Pair<number[]>,
    hashes: ['', ''] as Pair<string>,
    salt: '',
    again: [false, false] as Pair<boolean>,
    game: undefined,
    pending: undefined,
    started: 0,
    ended: 0,
    turnAt: 0,
  }
}
export function create(
  mode: Mode,
  rules: Rules,
  name: string,
  rival: string,
  code = '',
  me: Seat = 0
): Match {
  const session = me === 0 ? token() : ''
  return {
    ...blank(),
    mode,
    rules,
    code,
    role: me ? 'guest' : 'host',
    player: token(),
    session,
    remote: '',
    name,
    me,
    names: me ? [rival, name] : [name, rival],
    received: 0,
    sent: [],
    id: session + '-1',
    series: 1,
    wins: [0, 0],
    phase: mode === 'online' ? 'lobby' : 'placing',
    pass: mode === 'local',
  }
}
export function connect(s: Match, player: string, session: string, name: string) {
  s.remote = player
  s.names[other(s.me)] = name
  s.session = session
  s.id = session + '-' + s.series
}
const turn = (s: Match) => (s.game?.log.length ?? 0) + 1
function send(s: Match, move: Move) {
  const n = turn(s)
  s.sent.push({
    v: VERSION,
    type: 'move',
    match: s.id,
    seq: s.sent.length + 1,
    turn: n,
    actionId: s.id + '/' + n,
    move,
  })
}
export function begin(s: Match) {
  if (s.me !== 0 || s.phase !== 'lobby' || !s.remote || !validRules(s.rules)) return
  send(s, { kind: 'setup', rules: s.rules })
  s.phase = 'placing'
}
function start(s: Match) {
  let first: Seat = randomIndex(2) as Seat
  if (s.mode === 'online') {
    if (!s.hashes.every(Boolean)) return
    first = ((parseInt(s.hashes[0][0], 16) ^ parseInt(s.hashes[1][0], 16)) % 2) as Seat
  }
  s.started = s.turnAt = Date.now()
  s.phase = 'battle'
  s.game = battle(s.rules, first)
  if (s.mode === 'local') {
    s.pass = true
    s.me = first
  }
}
export async function ready(s: Match, fleet: Ship[]) {
  if (s.phase !== 'placing' || s.pass || !validFleet(s.rules, fleet)) return
  s.fleets[s.me] = fleet.map((ship) => ({ ...ship }))
  if (s.mode === 'online') {
    s.phase = 'ready'
    s.salt = token()
    const hash = await fleetHash(s.id, s.fleets[s.me], s.salt)
    s.hashes[s.me] = hash
    send(s, { kind: 'ready', hash })
  } else if (s.mode === 'ai') s.fleets[1] = randomFleet(s.rules)
  else if (!s.me) {
    s.me = 1
    s.pass = true
    return
  }
  start(s)
}
function finish(s: Match) {
  if (!s.game || s.game.winner === null) return
  s.wins[s.game.winner]++
  s.phase = 'summary'
}
function advance(s: Match) {
  const b = s.game!
  s.turnAt = Date.now()
  if (b.winner !== null) {
    s.ended = Date.now()
    if (s.mode === 'online') {
      s.phase = 'checking'
      send(s, { kind: 'reveal', fleet: s.fleets[s.me], salt: s.salt, guards: s.guards[s.me] })
    } else finish(s)
  } else if (s.mode === 'local') {
    s.me = b.turn
    s.pass = true
  }
}
export function act(s: Match, a: Action) {
  const b = s.game
  if (!b || s.phase !== 'battle' || s.pending || s.pass) return
  const side = s.mode === 'ai' ? b.turn : s.me
  if (!legal(b, side, a, s.fleets[side])) return
  if (s.mode === 'online') {
    s.pending = a
    if (a.kind === 'shield') s.guards[side].push(a.cell)
    send(s, { kind: 'action', action: a.kind === 'shield' ? { ...a, cell: -1 } : a })
  } else {
    execute(b, side, a, s.fleets)
    advance(s)
  }
}
export const seriesDone = (s: Match) => Math.max(...s.wins) > s.rules.bestOf / 2
function reset(s: Match) {
  if (!s.again.every(Boolean)) return
  if (seriesDone(s)) s.wins = [0, 0]
  Object.assign(s, blank())
  s.id = s.session + '-' + ++s.series
  s.phase = 'placing'
  if (s.mode === 'local') {
    s.me = 0
    s.pass = true
  }
}
export function again(s: Match) {
  if (s.phase !== 'summary' || s.again[s.me]) return
  s.again[s.me] = true
  if (s.mode === 'online') send(s, { kind: 'again' })
  else s.again[other(s.me)] = true
  reset(s)
}
function invalid(s: Match) {
  if (s.phase !== 'invalid') {
    s.phase = 'invalid'
    send(s, { kind: 'invalid' })
  }
}

export async function receive(s: Match, p: FleetPacket) {
  if (!validPacket(p)) return invalid(s)
  if (p.seq <= s.received) return
  if (p.seq !== s.received + 1 || p.match !== s.id || p.turn !== turn(s)) return invalid(s)
  s.received++
  const m = p.move,
    enemy = other(s.me),
    b = s.game
  try {
    switch (m.kind) {
      case 'invalid':
        s.phase = 'invalid'
        return
      case 'setup':
        if (s.phase !== 'lobby' || s.me !== 1) return invalid(s)
        s.rules = m.rules
        s.phase = 'placing'
        return
      case 'ready':
        if (!['placing', 'ready'].includes(s.phase) || s.hashes[enemy]) return invalid(s)
        s.hashes[enemy] = m.hash
        start(s)
        return
      case 'action': {
        if (!b || s.phase !== 'battle' || s.pending || !legal(b, enemy, m.action)) return invalid(s)
        const report = resolve(b, m.action, s.fleets[s.me])
        send(s, { kind: 'result', report })
        apply(b, enemy, m.action, report)
        advance(s)
        return
      }
      case 'result':
        if (!b || s.phase !== 'battle' || !s.pending || s.me !== b.turn) return invalid(s)
        apply(b, s.me, s.pending, m.report, s.fleets[s.me])
        s.pending = undefined
        advance(s)
        return
      case 'reveal':
        if (
          !b ||
          s.phase !== 'checking' ||
          s.fleets[enemy].length ||
          !validFleet(s.rules, m.fleet) ||
          (await fleetHash(s.id, m.fleet, m.salt)) !== s.hashes[enemy]
        )
          return invalid(s)
        s.fleets[enemy] = m.fleet
        s.guards[enemy] = m.guards
        if (!audit(b, s.fleets, s.guards)) return invalid(s)
        send(s, { kind: 'verified' })
        return
      case 'verified':
        if (s.phase !== 'checking' || !s.fleets[enemy].length) return invalid(s)
        finish(s)
        return
      case 'again':
        if (s.phase !== 'summary' || s.again[enemy]) return invalid(s)
        s.again[enemy] = true
        reset(s)
        return
    }
  } catch {
    invalid(s)
  }
}
export function fleetRoom(s: Match, update: (m: Match, status: Status) => void) {
  return new Transport<FleetPacket, Match>(s, update, {
    endpoint: (code) => 'fleetclash-v1-' + code,
    connect,
    valid: validPacket,
    receive,
    invalid,
  })
}

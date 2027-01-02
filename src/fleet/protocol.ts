import { token } from '../game/commitment'
import { randomIndex } from '../game/numbers'
import { type Greeting, type Control, isMessage, VERSION } from '../multiplayer/protocol'
import { type Session, Transport, type Status } from '../multiplayer/transport'
import {
  type Opening,
  type Resolution,
  type Battle,
  type Report,
  apply,
  execute,
  battle,
  audit,
  legal,
  resolve,
} from './engine'
import {
  bombSize,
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
  | { kind: 'result'; report: Report; result: Resolution }
  | { kind: 'reveal'; fleet: Ship[]; salt: string; openings: Opening[] }
  | { kind: 'verified' | 'again' | 'invalid' }
export interface FleetPacket {
  schema: 2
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
  openings: Pair<Opening[]>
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
      if (!a) return false
      if (a.kind === 'mine')
        return (
          a.cell === -1 &&
          a.cells === undefined &&
          typeof a.commit === 'string' &&
          /^[a-f0-9]{64}$/.test(a.commit)
        )
      if (!int(a.cell, 143) || a.commit !== undefined || (a.kind !== 'fire' && !powers.includes(a.kind)))
        return false
      return a.kind === 'bomb'
        ? !!a.cells &&
            array(a.cells, bombSize, (c) => int(c, 143)) &&
            a.cell === a.cells[0] &&
            new Set(a.cells).size === a.cells.length
        : a.cells === undefined
    }
    case 'result': {
      const r = m.report
      return (
        !!r &&
        !!m.result &&
        int(m.result.energy, 20) &&
        int(m.result.next, 1) &&
        typeof m.result.second === 'boolean' &&
        (m.result.winner === null || int(m.result.winner, 1)) &&
        array(m.result.bonus, 2, (x) => int(x, 144)) &&
        m.result.bonus.length === 2 &&
        array(r.shots, 12, (x) => int(x.cell, 143) && ['hit', 'miss', 'mine'].includes(x.mark)) &&
        array(r.losses, 6, (x) => int(x.type, 5) && array(x.cells, 5, (c) => int(c, 143))) &&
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
        array(
          m.openings,
          144,
          (o) => int(o.cell, 143) && typeof o.salt === 'string' && /^[a-f0-9]{32}$/.test(o.salt)
        )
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
    p.schema === 2 &&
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
  return digest(value)
}
async function digest(value: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return Array.from(new Uint8Array(bytes), (x) => x.toString(16).padStart(2, '0')).join('')
}
function mineHash(id: string, turn: number, side: Seat, o: Opening) {
  return digest(JSON.stringify(['fleet-mine-v1', id, turn, side, o.cell, o.salt]))
}
async function checkOpenings(s: Match) {
  const count = [0, 0]
  for (const [index, e] of s.game!.log.entries()) {
    if (e.action.kind !== 'mine') continue
    const opening = s.openings[e.side][count[e.side]++]
    if (!opening || (await mineHash(s.id, index + 1, e.side, opening)) !== e.action.commit) return false
  }
  return audit(s.game!, s.fleets, s.openings)
}
function blank() {
  return {
    fleets: [[], []] as Pair<Ship[]>,
    openings: [[], []] as Pair<Opening[]>,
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
function send(s: Match, move: Move, n = turn(s)) {
  s.sent.push({
    v: VERSION,
    schema: 2,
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
      send(s, { kind: 'reveal', fleet: s.fleets[s.me], salt: s.salt, openings: s.openings[s.me] })
    } else finish(s)
  } else if (s.mode === 'local') {
    s.pass = s.me !== b.turn
    s.me = b.turn
  }
}
export async function act(s: Match, a: Action, expectedTurn = turn(s)) {
  const b = s.game
  if (!b || expectedTurn !== turn(s) || s.phase !== 'battle' || s.pending || s.pass) return
  const side = s.mode === 'ai' ? b.turn : s.me
  if (!legal(b, side, a, s.fleets[side])) return
  if (s.mode === 'online') {
    s.pending = a
    if (a.kind === 'mine') {
      const opening = { cell: a.cell, salt: token() }
      const commit = await mineHash(s.id, expectedTurn, side, opening)
      s.openings[side].push(opening)
      s.pending = { kind: 'mine', cell: a.cell, commit }
      send(s, { kind: 'action', action: { kind: 'mine', cell: -1, commit } })
    } else send(s, { kind: 'action', action: a })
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
        const result = apply(b, enemy, m.action, report)
        send(s, { kind: 'result', report, result }, p.turn)
        advance(s)
        return
      }
      case 'result':
        if (!b || s.phase !== 'battle' || !s.pending || s.me !== b.turn) return invalid(s)
        if (
          JSON.stringify(apply(b, s.me, s.pending, m.report, s.fleets[s.me])) !==
          JSON.stringify(m.result)
        )
          return invalid(s)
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
        s.openings[enemy] = m.openings
        if (!(await checkOpenings(s))) return invalid(s)
        b.boards[enemy].mines = m.openings.map((o) => o.cell).filter((c) => !b.boards[enemy].marks[c])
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

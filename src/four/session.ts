import { token } from '../game/commitment'
import { isMessage, VERSION, type Control, type Greeting } from '../multiplayer/protocol'
import { Transport, type Session, type Status } from '../multiplayer/transport'
import {
  game,
  integer,
  next,
  other,
  play,
  position,
  soundPosition,
  validRules,
  type Game,
  type Level,
  type Mode,
  type Pair,
  type Rules,
  type Seat,
} from './engine'

type Body =
  | { kind: 'setup'; rules: Rules; first: Seat }
  | { kind: 'drop'; column: number; auto: boolean }
  | { kind: 'again' }
  | { kind: 'sync'; seen: number }
  | { kind: 'invalid' }
export interface Packet {
  type: 'move'
  v: typeof VERSION
  seq: number
  match: string
  round: number
  turn: number
  player: string
  moveId: string
  before: string
  body: Body
}
export interface Match extends Session<Packet> {
  mode: Mode
  me: Seat
  names: Pair<string>
  level: Level
  board: Game
  ready: boolean
  invalid: boolean
  again: Pair<boolean>
  configured: boolean
}
export const create = (
  mode: Mode,
  rules: Rules,
  name: string,
  rival: string,
  level: Level = 'Medium',
  code = '',
  me: Seat = 0
): Match => ({
  mode,
  me,
  level,
  code,
  name,
  names: me ? [rival, name] : [name, rival],
  role: me ? 'guest' : 'host',
  session: me ? '' : token(),
  player: token(),
  remote: '',
  received: 0,
  sent: [],
  board: game(rules),
  ready: mode !== 'online',
  configured: me === 0,
  invalid: false,
  again: [false, false],
})
export const roundKey = (s: Match) => [s.session, s.board.series, s.board.round].join('-')
export const turnKey = (s: Match) => roundKey(s) + '/' + s.board.moves.length
const moveId = (p: Omit<Packet, 'moveId'>) =>
  [p.match, p.round, p.turn, p.player, p.body.kind, p.seq].join(':')
function send(s: Match, body: Body) {
  const g = s.board
  const data: Omit<Packet, 'moveId'> = {
    type: 'move',
    v: VERSION,
    player: s.player,
    seq: s.sent.length + 1,
    match: s.session + '-' + g.series,
    round: g.round,
    turn: g.moves.length + 1,
    before: position(g),
    body,
  }
  s.sent.push({ ...data, moveId: moveId(data) })
}
function allowed(body: Body) {
  if (!body) return false
  switch (body.kind) {
    case 'setup':
      return (
        validRules(body.rules) &&
        integer(body.first, 0, 1) &&
        (body.rules.start === 'random' || body.first === body.rules.start)
      )
    case 'drop':
      return integer(body.column, 0, 9) && typeof body.auto === 'boolean'
    case 'sync':
      return integer(body.seen, 0, 1e8)
    case 'again':
    case 'invalid':
      return true
    default:
      return false
  }
}
export function validMessage(data: unknown): data is Packet | Greeting | Control {
  if (!data || typeof data !== 'object') return false
  const p = data as Packet
  if (p.type !== 'move') return isMessage(data)
  return (
    p.v === VERSION &&
    integer(p.seq, 1, 1e8) &&
    integer(p.round, 1, 1e8) &&
    integer(p.turn, 1, 81) &&
    typeof p.player === 'string' &&
    /^[a-f0-9]{32}$/.test(p.player) &&
    typeof p.match === 'string' &&
    /^[a-f0-9]{32}-[1-9]\d{0,8}$/.test(p.match) &&
    typeof p.before === 'string' &&
    p.before.length <= 200 &&
    allowed(p.body) &&
    p.moveId === moveId(p)
  )
}
export function invalid(s: Match) {
  if (!s.invalid) {
    s.invalid = true
    send(s, { kind: 'invalid' })
  }
}
export function connect(s: Match, player: string, session: string, name: string) {
  if ((s.remote && player !== s.remote) || (s.session && s.session !== session)) return invalid(s)
  s.names = [...s.names]
  s.names[other(s.me)] = name
  s.remote = player
  s.session = session
  s.ready = false
  if (!soundPosition(s.board)) return invalid(s)
  if (!s.me && !s.sent.length) send(s, { kind: 'setup', rules: s.board.rules, first: s.board.first })
  else if (s.configured) send(s, { kind: 'sync', seen: s.received })
}
export function drop(s: Match, column: number, expected: string, auto = false) {
  if (!s.ready || s.invalid || turnKey(s) !== expected) return false
  const g = s.board
  const updated = play(g, s.mode === 'online' ? s.me : g.turn, column, auto)
  if (g === updated) return false
  if (s.mode === 'online') send(s, { kind: 'drop', column, auto })
  s.board = updated
  return true
}
function advance(s: Match) {
  if (s.again.every(Boolean)) {
    s.board = next(s.board)
    s.again = [false, false]
  }
}
export function again(s: Match) {
  if (!s.ready || s.invalid || s.board.result === null || s.again[s.me]) return
  if (s.mode === 'online') send(s, { kind: 'again' })
  s.again = [...s.again]
  s.again[s.me] = true
  if (s.mode !== 'online') s.again[other(s.me)] = true
  advance(s)
}
export async function receive(s: Match, p: Packet) {
  if (s.invalid) return
  if (!validMessage(p) || p.type !== 'move' || p.player !== s.remote) return invalid(s)
  if (p.seq <= s.received) return
  if (p.seq !== s.received + 1) return invalid(s)
  s.received++
  const g = s.board,
    m = p.body
  if (m.kind === 'invalid') {
    s.invalid = true
    return
  }
  if (m.kind === 'setup') {
    if (
      !s.me ||
      s.configured ||
      p.seq !== 1 ||
      p.match !== s.session + '-1' ||
      p.round !== 1 ||
      p.turn !== 1
    )
      return invalid(s)
    s.board = game(m.rules, m.first)
    if (p.before !== position(s.board)) return invalid(s)
    s.ready = true
    s.configured = true
    send(s, { kind: 'sync', seen: s.received })
    return
  }
  if (!s.configured) return invalid(s)
  if (m.kind === 'sync') {
    // Ordered replay precedes this checkpoint. Our unacknowledged moves may still be crossing it.
    if (m.seen > s.sent.length || !soundPosition(g)) return invalid(s)
    const outstanding = s.sent
      .slice(m.seen)
      .find((x) => x.body.kind === 'drop' || x.body.kind === 'again')
    if (
      p.before !== (outstanding?.before ?? position(g)) ||
      p.match !== (outstanding?.match ?? s.session + '-' + g.series) ||
      p.round !== (outstanding?.round ?? g.round) ||
      p.turn !== (outstanding?.turn ?? g.moves.length + 1)
    )
      return invalid(s)
    if (!s.ready && g.moves.length === 0) s.board = { ...g, started: Date.now() }
    s.ready = true
    return
  }
  if (
    p.match !== s.session + '-' + g.series ||
    p.round !== g.round ||
    p.turn !== g.moves.length + 1 ||
    p.before !== position(g)
  )
    return invalid(s)
  const rival = other(s.me)
  if (m.kind === 'drop') {
    const updated = play(g, rival, m.column, m.auto)
    if (updated === g) return invalid(s)
    s.board = updated
  } else if (m.kind === 'again' && g.result !== null && !s.again[rival]) {
    s.again = [...s.again]
    s.again[rival] = true
    advance(s)
  } else invalid(s)
}
export function room(s: Match, update: (m: Match, status: Status) => void) {
  return new Transport<Packet, Match>(s, update, {
    endpoint: (code) => 'arena-four-v1-' + code,
    connect,
    valid: validMessage,
    receive,
    invalid,
  })
}

import { token, commitment, verify } from '../game/commitment'
import { evaluate, equal, validate, remaining, type HigherRules } from '../game/higher'
import { outcome } from '../game/numbers'
import type { Network } from '../types/game'
import { type Move, type Packet, VERSION, isMessage } from './protocol'

function fresh() {
  return {
    started: undefined,
    ended: undefined,
    secret: '',
    otherSecret: '',
    hash: '',
    otherHash: '',
    salt: '',
    pending: '',
    otherGuess: '',
    otherLocked: false,
    sentGuess: false,
    receivedScore: undefined,
    verifying: false,
    result: null,
    rounds: [],
    again: false,
    requested: false,
  }
}
export function newRoom(
  role: Network['role'],
  code: string,
  name: string,
  higher?: HigherRules
): Network {
  const session = role === 'host' ? token() : ''
  const state: Network = {
    ...fresh(),
    higher,
    configured: !higher || role === 'host',
    mode: 'online',
    role,
    code,
    session,
    player: token(),
    remote: '',
    name,
    rival: '',
    series: 1,
    id: session + '-1',
    sent: [],
    received: 0,
    pass: false,
    seat: 0,
    difficulty: 'Medium',
  }
  return state
}
export function connectPlayer(s: Network, player: string, session: string, name: string) {
  if ((s.remote && s.remote !== player) || (s.session && session !== s.session))
    throw Error('Session expired')
  s.session = session
  s.remote = player
  s.rival = name
  s.id = session + '-' + s.series
  if (s.higher && s.role === 'host' && !s.sent.length) send(s, { kind: 'setup', rules: s.higher })
}

// Each peer persists only its own ordered outbox. A reconnect replays the missing suffix.
function send(s: Network, move: Move) {
  s.sent.push({
    type: 'move',
    v: VERSION,
    match: s.id,
    round: s.rounds.length + 1,
    seq: s.sent.length + 1,
    move,
  })
}
export function invalidate(s: Network) {
  s.result = 'invalid'
  s.verifying = false
  send(s, { kind: 'invalid' })
}
function advance(s: Network) {
  if (s.again && s.requested) {
    Object.assign(s, fresh())
    s.id = s.session + '-' + ++s.series
    return
  }
  if (s.result || s.verifying || !s.pending || !s.otherLocked) return
  if (!s.sentGuess) {
    send(s, { kind: 'guess', digits: s.pending })
    s.sentGuess = true
  }
  if (!s.otherGuess || !s.receivedScore) return
  const theirs = { digits: s.otherGuess, feedback: evaluate(s.secret, s.otherGuess, s.higher) }
  const mine = { digits: s.pending, feedback: s.receivedScore }
  if (s.higher) {
    const bounds = remaining(s.higher.digits, [...s.rounds.map((r) => r.mine), mine])
    if (bounds.low > bounds.high) return invalidate(s)
  }
  s.rounds.push({ mine, theirs })
  s.pending = ''
  s.sentGuess = false
  s.otherLocked = false
  s.otherGuess = ''
  s.receivedScore = undefined
  if (outcome(mine.feedback, theirs.feedback)) {
    s.ended = Date.now()
    s.verifying = true
    send(s, { kind: 'reveal', digits: s.secret, salt: s.salt })
  }
}

export async function submit(s: Network, digits: string) {
  if (
    !s.remote ||
    (s.higher && !s.configured) ||
    !validate(digits, s.higher) ||
    s.verifying ||
    s.result ||
    s.pending
  )
    return
  if (!s.hash) {
    const salt = token()
    const hash = await commitment(s.id, digits, salt, s.higher)
    if (s.hash || s.result) return
    if (s.otherHash) s.started = Date.now()
    Object.assign(s, { secret: digits, salt, hash })
    send(s, { kind: 'commit', hash })
  } else if (s.otherHash) {
    s.pending = digits
    send(s, { kind: 'lock' })
    advance(s)
  }
}
export function rematch(s: Network) {
  if (!s.result || s.again || s.result === 'invalid') return
  s.again = true
  send(s, { kind: 'rematch' })
  advance(s)
}

export async function receive(s: Network, packet: Packet) {
  if (!isMessage(packet, !!s.higher) || packet.seq <= s.received) return false
  if (packet.seq !== s.received + 1 || packet.match !== s.id) throw Error('Session out of sync')
  s.received++
  const m = packet.move
  if (m.kind === 'invalid') {
    s.verifying = false
    s.result = 'invalid'
  } else if (packet.round !== s.rounds.length + 1) {
    invalidate(s)
  } else if (s.higher && !s.configured) {
    if (m.kind !== 'setup' || s.role !== 'guest' || packet.seq !== 1) invalidate(s)
    else {
      s.higher = { digits: m.rules.digits, assist: m.rules.assist }
      s.configured = true
    }
  } else if (m.kind === 'rematch' && s.result && !s.requested && s.result !== 'invalid') {
    s.requested = true
    advance(s)
  } else if (m.kind === 'reveal' && s.verifying && !s.otherSecret) {
    if (
      !(await verify(s.id, m.digits, m.salt, s.otherHash, s.higher)) ||
      !s.rounds.every((r) => equal(evaluate(m.digits, r.mine.digits, s.higher), r.mine.feedback))
    ) {
      invalidate(s)
    } else {
      s.otherSecret = m.digits
      // Only count the result once both devices have checked their histories.
      send(s, { kind: 'verified' })
    }
  } else if (m.kind === 'verified' && s.verifying && s.otherSecret) {
    s.verifying = false
    const last = s.rounds[s.rounds.length - 1]
    s.result = outcome(last.mine.feedback, last.theirs!.feedback)
  } else if (s.result || s.verifying) {
    invalidate(s)
  } else if (m.kind === 'commit' && !s.otherHash) {
    s.otherHash = m.hash
    if (s.hash) s.started = Date.now()
  } else if (!s.hash || !s.otherHash) {
    invalidate(s)
  } else if (m.kind === 'lock' && !s.otherLocked) {
    s.otherLocked = true
    advance(s)
  } else if (m.kind === 'guess' && s.sentGuess && !s.otherGuess && validate(m.digits, s.higher)) {
    s.otherGuess = m.digits
    send(s, { kind: 'score', feedback: evaluate(s.secret, m.digits, s.higher) })
  } else if (m.kind === 'score' && s.otherGuess && !s.receivedScore) {
    s.receivedScore = m.feedback
    advance(s)
  } else invalidate(s)
  return true
}

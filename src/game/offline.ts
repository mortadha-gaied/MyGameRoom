import type { Offline } from '../types/game'
import { chooseGuess, type Difficulty } from './ai'
import { token } from './commitment'
import { outcome, randomNumber } from './numbers'
import { randomSecret, evaluate, validate, higherAI, type HigherRules } from './higher'
import type { Attempt } from './ai'

export function offline(
  mode: Offline['mode'],
  name: string,
  level: Difficulty = 'Medium',
  playerTwo = 'Player 2',
  higher?: HigherRules
): Offline {
  return {
    id: token(),
    higher,
    started: mode === 'solo' ? Date.now() : undefined,
    mode,
    name,
    rival: mode === 'ai' ? level : mode === 'solo' ? 'Solo' : playerTwo,
    difficulty: level,
    seat: 0,
    pass: mode === 'local',
    secret: '',
    otherSecret: mode === 'local' ? '' : higher ? randomSecret(higher.digits) : randomNumber(),
    rounds: [],
    pending: '',
    result: null,
  }
}

export function playOffline(game: Offline, digits: string): Offline {
  if (game.result || game.pass || !validate(digits, game.higher)) return game
  const g = { ...game }
  const local = g.mode === 'local'
  if (g.mode !== 'solo' && !g.secret) {
    g.secret = digits
    if (local) {
      g.seat = 1
      g.pass = true
    }
  } else if (local && !g.otherSecret) {
    g.otherSecret = digits
    g.seat = 0
    g.pass = true
  } else if (local && g.seat === 0) {
    g.pending = digits
    g.seat = 1
    g.pass = true
  } else {
    const mine = local ? g.pending : digits
    const rival =
      g.mode === 'ai'
        ? g.higher
          ? higherAI(
              g.higher.digits,
              g.rounds.map((r) => r.theirs!),
              g.difficulty
            )
          : chooseGuess(
              g.rounds.map((r) => r.theirs! as Attempt),
              g.difficulty
            )
        : local
          ? digits
          : ''
    const round = {
      mine: { digits: mine, feedback: evaluate(g.otherSecret, mine, g.higher) },
      theirs: rival ? { digits: rival, feedback: evaluate(g.secret, rival, g.higher) } : undefined,
    }
    g.rounds = [...g.rounds, round]
    g.result = outcome(round.mine.feedback, round.theirs?.feedback)
    g.pending = ''
    g.seat = 0
    g.pass = local && !g.result
  }
  if (g.secret && g.otherSecret && !g.started) g.started = Date.now()
  if (g.result) g.ended = Date.now()
  return g
}

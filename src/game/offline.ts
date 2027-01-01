import type { Offline } from '../types/game'
import { chooseGuess, type Difficulty } from './ai'
import { token } from './commitment'
import { outcome, randomNumber, score, valid } from './numbers'

export function offline(
  mode: Offline['mode'],
  name: string,
  level: Difficulty = 'Medium',
  playerTwo = 'Player 2'
): Offline {
  return {
    id: token(),
    mode,
    name,
    rival: mode === 'ai' ? level + ' AI' : mode === 'solo' ? 'Solo' : playerTwo,
    difficulty: level,
    seat: 0,
    pass: mode === 'local',
    secret: '',
    otherSecret: mode === 'local' ? '' : randomNumber(),
    rounds: [],
    pending: '',
    result: null,
  }
}

export function playOffline(game: Offline, digits: string): Offline {
  if (game.result || game.pass || !valid(digits)) return game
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
        ? chooseGuess(
            g.rounds.map((r) => r.theirs!),
            g.difficulty
          )
        : local
          ? digits
          : ''
    const round = {
      mine: { digits: mine, feedback: score(g.otherSecret, mine) },
      theirs: rival ? { digits: rival, feedback: score(g.secret, rival) } : undefined,
    }
    g.rounds = [...g.rounds, round]
    g.result = outcome(round.mine.feedback, round.theirs?.feedback)
    g.pending = ''
    g.seat = 0
    g.pass = local && !g.result
  }
  return g
}

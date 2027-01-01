import type { Difficulty, Attempt } from '../game/ai'
import type { Score } from '../game/numbers'
import type { Packet } from '../multiplayer/protocol'

export type Mode = 'online' | 'solo' | 'ai' | 'local'
export type Result = 'win' | 'loss' | 'draw' | 'invalid'
export interface Round {
  mine: Attempt
  theirs?: Attempt
}

export interface Match {
  id: string
  mode: Mode
  difficulty: Difficulty
  name: string
  rival: string
  secret: string
  otherSecret: string
  rounds: Round[]
  result: Result | null
  pass: boolean
  seat: 0 | 1
  pending: string
}

export interface Network extends Match {
  mode: 'online'
  role: 'host' | 'guest'
  code: string
  session: string
  player: string
  remote: string
  series: number
  salt: string
  hash: string
  otherHash: string
  otherLocked: boolean
  otherGuess: string
  sentGuess: boolean
  receivedScore?: Score
  verifying: boolean
  again: boolean
  requested: boolean
  sent: Packet[]
  received: number
}
export type Offline = Match & { mode: Exclude<Mode, 'online'> }
export type Game = Offline | Network

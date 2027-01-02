import type { Network } from '../types/game'
import { connectPlayer, invalidate, receive, rematch, submit } from './match'
import { type Packet, isMessage, isHigherMessage, peerId } from './protocol'
import { Transport, type Status } from './transport'
export type { Status } from './transport'

export class Room extends Transport<Packet, Network> {
  constructor(game: Network, update: (game: Network, status: Status) => void) {
    super(game, update, {
      endpoint: game.higher ? (code) => 'higher-v1-' + code : peerId,
      valid: game.higher ? isHigherMessage : isMessage,
      connect: connectPlayer,
      receive,
      invalid: invalidate,
    })
  }
  play(digits: string, view: Network) {
    // Bind the click to its original phase. Double taps while hashing must never submit a secret as a guess.
    const { id, hash } = view
    const round = view.rounds.length
    this.act((s) => {
      if (s.id === id && s.hash === hash && s.rounds.length === round) return submit(s, digits)
    })
  }
  again() {
    this.act(rematch)
  }
}

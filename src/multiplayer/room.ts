import type { Network } from '../types/game'
import { connectPlayer, invalidate, receive, rematch, submit } from './match'
import { type Packet, isMessage, peerId } from './protocol'
import { Transport, type Status } from './transport'
export type { Status } from './transport'

export class Room extends Transport<Packet, Network> {
  constructor(game: Network, update: (game: Network, status: Status) => void) {
    super(game, update, {
      endpoint: peerId,
      valid: isMessage,
      connect: connectPlayer,
      receive,
      invalid: invalidate,
    })
  }
  play(digits: string) {
    this.act((s) => submit(s, digits))
  }
  again() {
    this.act(rematch)
  }
}

import type { DataConnection, Peer } from 'peerjs'
import { type Control, type Greeting, VERSION } from './protocol'

export type Link = 'connecting' | 'waiting' | 'connected' | 'retrying' | 'error' | 'left'
export interface Status {
  link: Link
  reason: string
}
const errors = {
  network: 'Could not reach your opponent. Check your internet connection or try another network.',
  missing: 'Room unavailable. Check the code and make sure the host is still in the lobby.',
  busy: 'This room code is already in use. Try again or create a new room.',
  full: 'Room full. Two players are already connected.',
  expired: 'This session has expired. Create a new room to continue.',
  version: 'Different game versions. Both players should reload the game.',
  leave: 'Your opponent has left the room.',
}

interface Envelope {
  type: 'move'
  seq: number
}
export interface Session<P extends Envelope> {
  role: 'host' | 'guest'
  player: string
  remote: string
  session: string
  code: string
  name: string
  received: number
  sent: P[]
}
interface Adapter<P extends Envelope, S extends Session<P>> {
  endpoint: (code: string) => string
  valid: (msg: unknown) => msg is P | Greeting | Control
  connect: (s: S, player: string, session: string, name: string) => void
  receive: (s: S, packet: P) => Promise<unknown>
  invalid: (s: S) => void
}
export class Transport<P extends Envelope, S extends Session<P>> {
  private peer?: Peer
  private channel?: DataConnection
  private timer?: number
  private attempts = 0
  private lastSeen = 0
  private running = false
  private epoch = 0
  private queue = Promise.resolve()
  private offset = 0
  private status: Status = { link: 'connecting', reason: '' }
  private readonly game: S
  private readonly update: (game: S, status: Status) => void

  private readonly adapter: Adapter<P, S>
  constructor(game: S, update: (game: S, status: Status) => void, adapter: Adapter<P, S>) {
    this.adapter = adapter
    this.game = game
    this.update = update
  }

  private publish(link: Link = this.status.link, reason = this.status.reason) {
    this.status = { link, reason }
    this.update({ ...this.game }, this.status)
  }
  private write(msg: P | Greeting | Control, channel = this.channel) {
    if (!channel?.open) return
    try {
      const p = channel.send(msg)
      p?.catch(() => {
        if (this.channel === channel) this.retry()
      })
    } catch {
      if (this.channel === channel) this.retry()
    }
  }
  private flush() {
    while (this.channel?.open && this.offset < this.game.sent.length) {
      this.write(this.game.sent[this.offset++])
    }
  }
  private enqueue(action: () => Promise<unknown> | void) {
    // Serialize Web Crypto work with network messages and local input.
    this.queue = this.queue
      .then(async () => {
        if (!this.running) return
        await action()
        if (!this.running) return
        this.flush()
        this.publish()
      })
      .catch(() => this.stopWith(errors.expired))
  }
  act(fn: (s: S) => Promise<unknown> | void) {
    if (this.channel?.open) this.enqueue(() => fn(this.game))
  }

  private greeting(type: Greeting['type']): Greeting {
    const { player, session, name, received } = this.game
    return { v: VERSION, type, player, session, name, received }
  }
  private reject(c: DataConnection, type: 'full' | 'version' | 'expired') {
    this.write({ v: VERSION, type }, c)
    window.setTimeout(() => c.close(), 500)
  }
  private bind(c: DataConnection) {
    const host = this.game.role === 'host'
    const generation = this.epoch
    const active = () => generation === this.epoch && this.running
    const timeout = window.setTimeout(() => {
      if (c !== this.channel) c.close()
    }, 16000)
    c.on('open', () => {
      if (active() && !host) this.write(this.greeting('hello'), c)
    })
    c.on('data', (msg: unknown) => {
      if (!active()) return
      if (!this.adapter.valid(msg)) {
        if (
          c === this.channel &&
          typeof msg === 'object' &&
          msg !== null &&
          'v' in msg &&
          msg.v === VERSION
        ) {
          this.enqueue(() => this.adapter.invalid(this.game))
        } else if (c === this.channel || !host) this.stopWith(errors.version)
        else this.reject(c, 'version')
        return
      }
      if (c !== this.channel) {
        if ((host && msg.type === 'hello') || (!host && msg.type === 'welcome')) {
          const { remote, session, sent } = this.game
          if (remote && msg.player !== remote) {
            if (host) this.reject(c, 'full')
            else this.stopWith(errors.expired)
            return
          }
          if (
            msg.received > sent.length ||
            (session &&
              msg.session !== session &&
              !(host && !msg.session && msg.received === 0 && !sent.length))
          ) {
            if (host) this.reject(c, 'expired')
            else this.stopWith(errors.expired)
            return
          }
          window.clearTimeout(timeout)
          this.adapter.connect(this.game, msg.player, host ? session : msg.session, msg.name)
          const previous = this.channel
          this.channel = c
          previous?.close()
          this.lastSeen = Date.now()
          this.attempts = 0
          this.offset = msg.received
          if (host) this.write(this.greeting('welcome'))
          this.publish('connected', '')
          this.flush()
        } else if (!host && (msg.type === 'full' || msg.type === 'version' || msg.type === 'expired')) {
          this.stopWith(errors[msg.type])
        }
        return
      }
      this.lastSeen = Date.now()
      if (msg.type === 'move') this.enqueue(() => this.adapter.receive(this.game, msg))
      if (msg.type === 'leave') this.stopWith(errors.leave, 'left')
    })
    const dropped = () => {
      window.clearTimeout(timeout)
      if (active() && (this.channel === c || !host)) this.retry()
    }
    c.on('error', dropped)
    c.on('close', dropped)
  }

  private reset() {
    this.epoch++
    window.clearTimeout(this.timer)
    this.channel?.close()
    this.channel = undefined
    this.peer?.destroy()
    this.peer = undefined
  }
  private stopWith(reason: string, link: Link = 'error') {
    this.reset()
    if (this.running) this.publish(link, reason)
  }
  private retry(reason = errors.network) {
    if (!this.running) return
    if (this.attempts >= 4) return this.stopWith(reason)
    this.reset()
    this.publish('retrying', reason)
    this.timer = window.setTimeout(() => this.start(), Math.min(6000, 1000 * 2 ** this.attempts++))
  }
  reconnect() {
    this.attempts = 0
    void this.start()
  }
  async start() {
    this.running = true
    this.reset()
    const generation = this.epoch
    const active = () => this.running && this.epoch === generation
    const host = this.game.role === 'host'
    if (!this.attempts) this.publish('connecting', '')
    if (!navigator.onLine) return this.retry('Online rooms need internet access.')
    if (!crypto.subtle || !globalThis.RTCPeerConnection)
      return this.stopWith('Open this game in a browser with HTTPS and WebRTC support.')
    this.timer = window.setTimeout(() => this.retry(), 18000)
    try {
      const { Peer } = await import('peerjs')
      if (!active()) return
      const options = {
        secure: true,
        config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] },
      }
      const id = this.adapter.endpoint(this.game.code)
      const peer = (this.peer = host ? new Peer(id, options) : new Peer(options))
      peer.on('open', () => {
        if (!active()) return
        if (host && !this.game.remote) {
          this.publish('waiting', '')
          this.attempts = 0
        }
        if (!host) this.bind(peer.connect(id, { reliable: true, serialization: 'json' }))
        this.lastSeen = Date.now()
        window.clearTimeout(this.timer)
        this.timer = window.setInterval(() => {
          if (!active()) return
          if (this.channel?.open) this.write({ v: VERSION, type: 'ping' })
          if (this.status.link !== 'waiting' && Date.now() - this.lastSeen > 20000) this.retry()
          else if (peer.disconnected && !peer.destroyed) {
            try {
              peer.reconnect()
            } catch {
              if (!this.channel?.open) this.retry()
            }
          }
        }, 4000)
      })
      peer.on('connection', (c) => {
        if (active() && host) this.bind(c)
        else c.close()
      })
      peer.on('error', (e) => {
        if (!active() || this.channel?.open) return
        if (e.type === 'peer-unavailable' && !this.game.remote) return this.stopWith(errors.missing)
        if (e.type === 'unavailable-id' && !this.game.remote && !this.attempts)
          return this.stopWith(errors.busy)
        this.retry(e.type === 'peer-unavailable' ? errors.missing : errors.network)
      })
      peer.on('disconnected', () => {
        if (active() && !this.channel?.open) this.retry()
      })
    } catch {
      if (active()) this.retry()
    }
  }
  close(leave = false) {
    this.running = false
    if (leave && this.channel?.open) {
      this.write({ v: VERSION, type: 'leave' })
      window.setTimeout(() => this.reset(), 150)
    } else this.reset()
  }
}

import { useRef, useState, useEffect } from 'react'
import { newRoom } from '../multiplayer/match'
import { roomCode, validCode } from '../multiplayer/protocol'
import { invitationCode } from '../utils/invitation'
import { Room, type Status } from '../multiplayer/room'
import type { Game, Network, Offline } from '../types/game'
import { offline, playOffline } from '../game/offline'
import type { Difficulty } from '../game/ai'
import { save, load, record, defaults, initialStats, type Preferences } from '../services/storage'

export type Panel =
  'profile' | 'settings' | 'help' | 'stats' | 'join' | 'ai' | 'local' | 'leave' | 'install' | null
import { defaultRules, type HigherRules } from '../game/higher'
const higher = new URL(location.href).searchParams.get('game') === 'higher'
const matchKey = higher ? 'higher-game' : 'game'
const statKey = higher ? 'higher-stats' : 'stats'
const route = higher ? '?game=higher' : '?game=digit'
const invitation = invitationCode(location.href)
function restore(): Game | null {
  const saved = load<Game | null>(matchKey, null, true)
  if (invitation && (saved?.mode !== 'online' || saved.code !== invitation)) return null
  return saved
}

export function useGame() {
  const [rules, updateRules] = useState(() => load('higher-rules', defaultRules))
  function setRules(next: HigherRules) {
    save('higher-rules', next)
    updateRules(next)
  }
  const [game, setGame] = useState<Game | null>(restore)
  const [status, setStatus] = useState<Status>({ link: 'connecting', reason: '' })
  const [prefs, setPrefs] = useState(() => load('prefs', defaults))
  const [stats, setStats] = useState(() => load(statKey, initialStats))
  const [panel, open] = useState<Panel>(!game && invitation ? 'join' : null)
  const room = useRef<Room | null>(null)
  const [online, setOnline] = useState(navigator.onLine)
  const name = prefs.name || 'Player 1'
  function configure(values: Partial<Preferences>) {
    const p = { ...prefs, ...values }
    save('prefs', p)
    setPrefs(p)
  }
  function accept(next: Game | null) {
    save(matchKey, next, true)
    setGame(next)
    if (next?.result && next.result !== 'invalid') {
      setStats((prev) => {
        const value = record(load(statKey, prev), next)
        save(statKey, value)
        return value
      })
    }
  }
  function runNetwork(data: Network) {
    const network = new Room(data, (next, s) => {
      if (room.current !== network) return
      setStatus(s)
      accept(next)
    })
    room.current = network
    void network.start()
  }
  function startRoom(code?: string, nickname = prefs.name) {
    room.current?.close(true)
    if (code && !validCode(code)) return
    open(null)
    runNetwork(
      newRoom(
        code ? 'guest' : 'host',
        code || roomCode(),
        nickname.trim() || (code ? 'Player 2' : 'Player 1'),
        higher ? rules : undefined
      )
    )
  }
  function start(mode: Offline['mode'], difficulty?: Difficulty, second?: string, first = name) {
    open(null)
    accept(offline(mode, first, difficulty, second, higher ? rules : undefined))
  }
  function submit(digits: string) {
    if (!game) return
    if (game.mode === 'online') room.current?.play(digits, game)
    else accept(playOffline(game, digits))
    if (prefs.vibrate) navigator.vibrate?.(22)
  }
  function home() {
    room.current?.close(true)
    room.current = null
    accept(null)
    open(null)
    history.replaceState(null, '', route)
  }
  function again() {
    if (!game) return
    if (game.mode === 'online') room.current?.again()
    else accept(offline(game.mode, game.name, game.difficulty, game.rival, game.higher))
  }
  useEffect(() => {
    if (invitation) history.replaceState(null, '', route)
    if (game?.mode === 'online') runNetwork(game)
    const connected = () => {
      setOnline(true)
      room.current?.reconnect()
    }
    const disconnected = () => setOnline(false)
    const hide = () => room.current?.close()
    const show = (event: PageTransitionEvent) => {
      if (event.persisted) room.current?.reconnect()
    }
    window.addEventListener('online', connected)
    window.addEventListener('offline', disconnected)
    window.addEventListener('pagehide', hide)
    window.addEventListener('pageshow', show)
    return () => {
      hide()
      window.removeEventListener('online', connected)
      window.removeEventListener('offline', disconnected)
      window.removeEventListener('pagehide', hide)
      window.removeEventListener('pageshow', show)
    }
  }, [])
  return {
    higher,
    rules,
    setRules,
    game,
    status,
    prefs,
    name,
    configure,
    stats,
    panel,
    open,
    startRoom,
    start,
    home,
    submit,
    again,
    online,
    invitation,
    retry: () => room.current?.reconnect(),
    ready: () => game && accept({ ...game, pass: false }),
  }
}
export type Controller = ReturnType<typeof useGame>

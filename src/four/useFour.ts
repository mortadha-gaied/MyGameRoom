import { useEffect, useRef, useState } from 'react'
import { defaults as profile, load, save } from '../services/storage'
import { unlock } from '../services/audio'
import { invitationCode } from '../utils/invitation'
import { roomCode, validCode } from '../multiplayer/protocol'
import type { Status } from '../multiplayer/transport'
import { defaults, legalColumns, type Level, type Mode } from './engine'
import { again, create, drop, room, turnKey, type Match } from './session'
import { emptyStats, recordRound } from './stats'
import { tap, dropSound, fallTime } from './effects'

export const themes = ['midnight', 'royal', 'ocean', 'wood', 'galaxy'] as const
export const materials = ['glossy', 'metal', 'matte', 'gem', 'neon'] as const
export interface Appearance {
  theme: (typeof themes)[number]
  material: (typeof materials)[number]
  symbols: boolean
  sound: boolean
  reduce: boolean
}
export type Panel =
  'ai' | 'local' | 'host' | 'custom' | 'join' | 'rules' | 'settings' | 'styles' | 'stats' | 'exit'
const invite = invitationCode(location.href)
const route = '?game=four'
function restored() {
  const saved = load<Match | null>('four-match', null, true)
  if (invite && saved?.code !== invite) return null
  return saved
}
function appearance() {
  const { sound, reduce, motion } = load('fleet-settings', { sound: true, reduce: false, motion: 2 })
  return load<Appearance>('four-style', {
    theme: 'midnight',
    material: 'glossy',
    symbols: false,
    sound,
    reduce: reduce || motion === 0,
  })
}
export function useFour() {
  const [prefs, setPrefs] = useState(() => load('prefs', profile))
  const [look, setLook] = useState(appearance)
  const [stats, setStats] = useState(() => load('four-stats', emptyStats))
  const [match, setMatch] = useState(restored)
  const [panel, open] = useState<Panel | null>(!match && invite ? 'join' : null)
  const [online, setOnline] = useState(navigator.onLine)
  const [status, setStatus] = useState<Status>({ link: 'connecting', reason: '' })
  const [reduced, reduce] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const still = look.reduce || reduced
  const network = useRef<ReturnType<typeof room> | null>(null)
  const latest = useRef(match)
  const options = useRef({ prefs, look, still })
  options.current = { prefs, look, still }
  const [arrival, setArrival] = useState('')
  const [busy, setBusy] = useState(false)
  const settle = useRef(0)
  const impact = useRef(0)
  function configure(p: Partial<typeof profile>) {
    const next = { ...prefs, ...p }
    save('prefs', next)
    setPrefs(next)
  }
  function style(p: Partial<Appearance>) {
    const next = { ...look, ...p }
    save('four-style', next)
    setLook(next)
    if (p.sound) unlock()
  }
  function accept(s: Match | null) {
    const previous = latest.current
    if (!s) {
      clearTimeout(settle.current)
      clearTimeout(impact.current)
    }
    const next = s ? { ...s } : null
    if (next && next.board !== previous?.board) {
      clearTimeout(settle.current)
      setBusy(false)
      setArrival('')
      const g = next.board,
        last = g.moves.at(-1)
      if (last && previous && g.moves.length > previous.board.moves.length) {
        const { look, prefs, still } = options.current
        if (look.sound) dropSound(g, next.me, next.mode === 'local', still)
        const ms = fallTime(Math.floor(last.index / g.rules.columns))
        clearTimeout(impact.current)
        if (prefs.vibrate)
          impact.current = window.setTimeout(
            () => {
              if (options.current.prefs.vibrate)
                navigator.vibrate?.(g.result === null ? 14 : [24, 42, 32])
            },
            still ? 0 : ms * 0.76
          )
        setArrival(turnKey(next))
        setBusy(true)
        settle.current = window.setTimeout(() => setBusy(false), still ? 120 : ms + 40)
      }
    }
    if (next && next.board.result !== null) {
      const stats = recordRound(load('four-stats', emptyStats), next)
      save('four-stats', stats)
      setStats(stats)
    }
    latest.current = next
    save('four-match', next, true)
    setMatch(next)
  }
  function startRoom(s: Match) {
    const link = room({ ...s }, (state, status) => {
      if (network.current !== link) return
      setStatus(status)
      accept(state)
    })
    network.current = link
    void link.start()
  }
  function start(
    mode: Mode,
    rules = defaults,
    level: Level = 'Medium',
    name = prefs.name,
    rival = '',
    code = ''
  ) {
    if (code && !validCode(code)) return
    configure({ name: name.trim() })
    network.current?.close(true)
    network.current = null
    open(null)
    const game = create(
      mode,
      rules,
      name.trim() || (code ? 'Player 2' : 'Player 1'),
      rival.trim() || 'Player 2',
      level,
      mode === 'online' ? code || roomCode() : '',
      code ? 1 : 0
    )
    if (mode === 'online') startRoom(game)
    else accept(game)
  }
  function home() {
    network.current?.close(true)
    network.current = null
    accept(null)
    open(null)
  }
  useEffect(() => {
    if (invite) history.replaceState(null, '', route)
    if (match?.mode === 'online') startRoom(match)
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const motion = () => reduce(media.matches)
    const offline = () => setOnline(false)
    const on = () => {
      setOnline(true)
      network.current?.reconnect()
    }
    const hide = () => network.current?.close()
    const show = (e: PageTransitionEvent) => {
      if (e.persisted) network.current?.reconnect()
    }
    const sound = (e: Event) => {
      if (!options.current.look.sound) return
      unlock()
      if (e.target instanceof Element && e.target.closest('button:not(.fr-column):not(:disabled)')) tap()
    }
    window.addEventListener('click', sound, true)
    window.addEventListener('online', on)
    window.addEventListener('offline', offline)
    window.addEventListener('pagehide', hide)
    window.addEventListener('pageshow', show)
    media.addEventListener('change', motion)
    return () => {
      clearTimeout(settle.current)
      clearTimeout(impact.current)
      hide()
      window.removeEventListener('click', sound, true)
      window.removeEventListener('online', on)
      window.removeEventListener('offline', offline)
      window.removeEventListener('pagehide', hide)
      window.removeEventListener('pageshow', show)
      media.removeEventListener('change', motion)
    }
  }, [])
  function dispatch(action: (state: Match) => void) {
    const current = latest.current
    if (!current) return
    if (current.mode === 'online') network.current?.act(action)
    else {
      const copy = { ...current }
      action(copy)
      accept(copy)
    }
  }
  const g = match?.board
  const key = match ? turnKey(match) : ''
  const connected = match?.mode !== 'online' || (online && status.link === 'connected' && match.ready)
  const playing = !!g && g.result === null && connected && !match?.invalid
  const thinking = playing && match?.mode === 'ai' && g.turn === 1
  const mine = playing && (match?.mode === 'local' || g.turn === match?.me)
  const [deadline, setDeadline] = useState(0)
  useEffect(() => {
    if (!playing || !g.rules.timer) {
      setDeadline(0)
      return
    }
    const ms = g.rules.timer * 1000
    setDeadline(Date.now() + ms)
    if (!mine && !thinking) return
    const alarm = window.setTimeout(
      () => dispatch((s) => drop(s, legalColumns(s.board)[0], key, true)),
      ms
    )
    return () => clearTimeout(alarm)
  }, [playing, key, mine, thinking])
  useEffect(() => {
    if (!thinking || !match) return
    let worker: Worker | undefined
    let timer = 0
    const began = performance.now()
    function answer(column: number) {
      clearTimeout(timer)
      timer = window.setTimeout(
        () => dispatch((s) => drop(s, column, key)),
        Math.max(0, 600 - (performance.now() - began))
      )
    }
    const fallback = () => answer(legalColumns(match!.board)[0])
    try {
      worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
      worker.onmessage = (e) => answer(e.data)
      worker.onerror = fallback
      worker.postMessage({ board: g, level: match.level })
      timer = window.setTimeout(fallback, 3500)
    } catch {
      fallback()
    }
    return () => {
      worker?.terminate()
      clearTimeout(timer)
    }
  }, [key, thinking])
  return {
    match,
    stats,
    prefs,
    look,
    style,
    configure,
    online,
    connected,
    status,
    still,
    invite,
    open,
    panel,
    home,
    start,
    deadline,
    thinking,
    mine,
    animated: arrival === key && !still,
    busy,
    again: () => dispatch(again),
    startRoom: () => start('online', match?.board.rules),
    retry: () => network.current?.reconnect(),
    play: (column: number) => {
      if (mine && !busy && !panel) dispatch((s) => drop(s, column, key))
    },
  }
}
export type Controls = ReturnType<typeof useFour>

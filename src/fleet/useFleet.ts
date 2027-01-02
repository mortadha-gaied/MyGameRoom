import { useEffect, useRef, useState } from 'react'
import { load, save, defaults as playerPrefs, type Preferences } from '../services/storage'
import { invitationCode } from '../utils/invitation'
import { roomCode, validCode } from '../multiplayer/protocol'
import { type Status } from '../multiplayer/transport'
import { baseStats, recordBattle } from './stats'
import { type Match, type Mode, create, begin, fleetRoom, ready, act, again } from './protocol'
import { type Rules, type Ship, type Action, validRules, defaults } from './rules'
import { choose, randomAttack } from './ai'
import { cue, finale, unlock } from './effects'

const settings = {
  sound: true,
  motion: 2,
  reduce: false,
  color: false,
  sea: false,
  title: false,
  icon: false,
  reticle: false,
}
type Settings = typeof settings
export type Pane = 'host' | 'ai' | 'local' | 'join' | 'stats' | 'help' | 'settings' | 'exit' | null
const invite = invitationCode(location.href)
function restored() {
  const match = load<Match | null>('fleet-match', null, true)
  if (match && (!match.openings || !validRules(match.rules))) return null
  if (invite && match?.code !== invite) return null
  return match
}
export function useFleet() {
  const [prefs, setPrefs] = useState(() => load('prefs', playerPrefs))
  const [opts, setOpts] = useState(() => load('fleet-settings', settings))
  const [stats, setStats] = useState(() => load('fleet-stats', baseStats))
  const [m, setMatch] = useState<Match | null>(restored)
  const [pane, open] = useState<Pane>(!m && invite && !validCode(invite) ? 'join' : null)
  const [status, setStatus] = useState<Status>({ link: 'connecting', reason: '' })
  const [online, setOnline] = useState(navigator.onLine)
  const [time, setTime] = useState(0)
  const room = useRef<ReturnType<typeof fleetRoom> | null>(null)
  const last = useRef(m?.game?.log.length || 0)
  const busy = useRef(false)
  const me = prefs.name || 'Player 1'
  const connected = m?.mode !== 'online' || (online && status.link === 'connected')
  const currentPrefs = useRef({ prefs, opts })
  currentPrefs.current = { prefs, opts }
  function configure(values: Partial<Preferences>) {
    const next = { ...prefs, ...values }
    setPrefs(next)
    save('prefs', next)
  }
  function settingsChange(values: Partial<Settings>) {
    const next = { ...opts, ...values }
    setOpts(next)
    save('fleet-settings', next)
  }
  function accept(next: Match | null) {
    const { prefs, opts } = currentPrefs.current
    const length = next?.game?.log.length || 0
    if (next?.game && length > last.current) {
      const e = next.game.log[length - 1]
      if (opts.sound) cue(e)
      if (prefs.vibrate)
        navigator.vibrate?.(
          e.report.losses.length ? [65, 35, 80] : e.report.shots.some((x) => x.mark === 'hit') ? 50 : 15
        )
    }
    last.current = length
    if (next?.phase === 'summary') {
      const current = load('fleet-stats', baseStats)
      const updated = recordBattle(current, next)
      if (updated !== current) {
        if (opts.sound) finale(next.mode === 'local' || next.me === next.game?.winner)
        setStats(updated)
        save('fleet-stats', updated)
      }
    }
    save('fleet-match', next, true)
    setMatch(next ? { ...next } : null)
  }
  function network(s: Match) {
    const link = fleetRoom(s, (next, state) => {
      if (link !== room.current) return
      if (state.link === 'connected' && next.phase === 'battle' && next.turnAt === 0)
        next.turnAt = Date.now()
      setStatus(state)
      accept(next)
    })
    room.current = link
    void link.start()
  }
  function start(mode: Mode, rules: Rules, code = '', rival = 'Player 2', name = prefs.name) {
    room.current?.close(true)
    room.current = null
    open(null)
    const s = create(
      mode,
      rules,
      name.trim() || (code ? 'Player 2' : 'Player 1'),
      mode === 'ai' ? rules.difficulty : mode === 'online' ? '' : rival,
      mode === 'online' ? code || roomCode() : '',
      code ? 1 : 0
    )
    if (mode === 'online') network(s)
    else accept(s)
  }
  function home() {
    room.current?.close(true)
    room.current = null
    accept(null)
    open(null)
  }
  function dispatch(fn: (s: Match) => void | Promise<void>) {
    if (!m || busy.current) return
    if (m.mode === 'online') room.current?.act(fn)
    else {
      busy.current = true
      const result = fn(m)
      const done = () => {
        busy.current = false
        accept(m)
      }
      if (result) void result.then(done)
      else done()
    }
  }
  useEffect(() => {
    if (invite) history.replaceState(null, '', '?game=fleet')
    if (m?.mode === 'online') network(m)
    else if (!m && invite && validCode(invite)) start('online', defaults(), invite)
    const offline = () => setOnline(false)
    const on = () => {
      setOnline(true)
      room.current?.reconnect()
    }
    const hide = () => room.current?.close()
    const show = (e: PageTransitionEvent) => {
      if (e.persisted) room.current?.reconnect()
    }
    const tap = () => {
      if (currentPrefs.current.opts.sound) unlock()
    }
    window.addEventListener('pointerdown', tap)
    window.addEventListener('click', tap)
    window.addEventListener('online', on)
    window.addEventListener('offline', offline)
    window.addEventListener('pagehide', hide)
    window.addEventListener('pageshow', show)
    return () => {
      hide()
      window.removeEventListener('pointerdown', tap)
      window.removeEventListener('click', tap)
      window.removeEventListener('online', on)
      window.removeEventListener('offline', offline)
      window.removeEventListener('pagehide', hide)
      window.removeEventListener('pageshow', show)
    }
  }, [])
  const b = m?.game
  const expected = (b?.log.length ?? 0) + 1
  useEffect(() => {
    if (m?.phase === 'battle' && !m.pass && window.innerWidth < 801) {
      const field = document.querySelector('.fc-active')
      if (field) window.scrollTo(0, Math.max(0, field.getBoundingClientRect().top + window.scrollY - 6))
    } else window.scrollTo(0, 0)
  }, [m?.id, m?.phase, m?.pass])
  useEffect(() => {
    if (!m || !b || m.phase !== 'battle' || m.pass || !connected || m.pending) return
    if (m.mode === 'ai' && b.turn === 1) {
      const id = window.setTimeout(() => dispatch((s) => act(s, choose(b, s.fleets[1]), expected)), 1050)
      return () => clearTimeout(id)
    }
    if (!m.rules.timer) return
    let end = Date.now() + m.rules.timer * 1000
    const tick = () => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000))
      setTime(left)
      if (!left && m.me === b.turn && (m.mode !== 'online' || navigator.onLine)) {
        end = Infinity
        dispatch((s) => act(s, randomAttack(b), expected))
      }
    }
    tick()
    const id = window.setInterval(tick, 250)
    return () => clearInterval(id)
  }, [m?.id, b?.log.length, m?.phase, m?.pass, connected, !!m?.pending])
  return {
    m,
    me,
    prefs,
    opts,
    configure,
    settingsChange,
    stats,
    pane,
    open,
    online,
    connected,
    time,
    invite,
    status,
    start,
    home,
    retry: () => room.current?.reconnect(),
    begin: () => dispatch(begin),
    ready: (fleet: Ship[]) => dispatch((s) => ready(s, fleet)),
    order: (a: Action) => dispatch((s) => act(s, a, expected)),
    again: () => dispatch(again),
    uncover: () =>
      dispatch((s) => {
        s.pass = false
        s.turnAt = Date.now()
      }),
  }
}
export type Controls = ReturnType<typeof useFleet>

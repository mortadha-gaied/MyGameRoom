import { useEffect, useRef, useState } from 'react'
import { load, save, defaults, initialStats, record } from '../services/storage'
import { unlock, sound } from '../services/audio'
import { invitationCode } from '../utils/invitation'
import type { Status } from '../multiplayer/transport'
import { roomCode } from '../multiplayer/protocol'
import {
  create,
  gameId,
  offline,
  next,
  score,
  totals,
  active,
  initial,
  type Setup,
  type Match,
  type Kick,
  type Direction,
} from './engine'
import type { Stadium } from './teams'
import { room, lock, again } from './online'
import { arrival, duration, strike } from './motion'
import { hush, crowd, whistle, impact, step, contact } from './sound'

export type Panel = 'settings' | 'stats' | 'help' | 'exit' | 'history' | 'stadium'
const invite = invitationCode(location.href)
const statsBase = { ...initialStats, goals: 0, shots: 0, saves: 0, against: 0 }
function preferences() {
  const previous = load('lava-style', load('four-style', { sound: true, reduce: false }))
  return load('penalty-style', {
    club: 'EST',
    favorites: [] as string[],
    theme: 'med' as Stadium,
    sound: previous.sound,
    reduce: previous.reduce,
    volume: 40,
  })
}
function restore() {
  const m = load<Match | null>('penalty-match', null, true)
  return invite && m?.code !== invite ? null : m
}
export function usePenalty() {
  const [s, setMatch] = useState(restore),
    ref = useRef(s)
  const [style, setStyle] = useState(preferences)
  const [prefs, setPrefs] = useState(() => load('prefs', defaults))
  const [stats, setStats] = useState(() => load('penalty-stats', statsBase))
  const [online, net] = useState(navigator.onLine)
  const [status, update] = useState<Status>({ link: 'connecting', reason: '' })
  const connection = useRef<ReturnType<typeof room> | null>(null)
  const [config, configure] = useState<Setup | null>(() =>
    !s && invite
      ? { ...initial, mode: 'online', guest: true, code: invite, club: style.club, name: prefs.name }
      : null
  )
  const [panel, open] = useState<Panel | null>(null)
  const [intro, show] = useState(false)
  const [film, play] = useState<Kick | null>(null)
  const [reached, land] = useState(false)
  const [reduced, motion] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [hidden, hide] = useState(document.hidden)
  const still = style.reduce || reduced
  const current = useRef({ style, prefs, still })
  current.current = { style, prefs, still }
  function customize(change: Partial<typeof style>) {
    const value = { ...style, ...change }
    setStyle(value)
    save('penalty-style', value)
    if (value.sound) unlock()
  }
  function profile(change: Partial<typeof prefs>) {
    const value = { ...prefs, ...change }
    setPrefs(value)
    save('prefs', value)
  }
  function publish(value: Match | null) {
    const m = value && structuredClone(value),
      old = ref.current
    if (!m || m.invalid) {
      show(false)
      play(null)
    } else if (m.started && (!old?.started || gameId(old) !== gameId(m))) {
      play(null)
      show(true)
    } else if (old && m.log.length > old.log.length) {
      show(false)
      land(false)
      play(m.log.at(-1)!)
      if (m.ended && m.mode !== 'practice') {
        const previous = load('penalty-stats', statsBase)
        const i = m.mode === 'local' ? 0 : m.me
        const won = score(m.log, m.rules.kicks).winner === i
        const value = record(previous, { id: gameId(m), rounds: m.log, result: won ? 'win' : 'loss' })
        if (value !== previous) {
          const data = totals(m.log, i)
          const nextStats = {
            ...value,
            shots: previous.shots + data.shots,
            goals: previous.goals + data.goals,
            against: previous.against + data.against,
            saves: previous.saves + data.saves,
          }
          setStats(nextStats)
          save('penalty-stats', nextStats)
        }
      }
    }
    ref.current = m
    save('penalty-match', m, true)
    setMatch(m)
  }
  function join(m: Match) {
    const link = room(structuredClone(m), (match, state) => {
      if (connection.current !== link) return
      update(state)
      publish(match)
    })
    connection.current = link
    void link.start()
  }
  function home() {
    hush()
    connection.current?.close(true)
    connection.current = null
    publish(null)
    configure(null)
    open(null)
  }
  function start(cfg: Setup) {
    home()
    profile({ name: cfg.name.trim() })
    customize({ club: cfg.club })
    const m = create({ ...cfg, code: cfg.mode === 'online' ? cfg.code || roomCode() : '' })
    if (m.mode === 'online') join(m)
    else publish(m)
  }
  function setup(mode: Setup['mode'], guest = false) {
    const value = { ...initial, mode, name: prefs.name, club: style.club, guest }
    if (mode === 'practice') value.level = 'Easy'
    configure(value)
  }
  function edit(action: (m: Match) => void | Promise<void>) {
    const m = ref.current
    if (!m || m.invalid) return
    if (m.mode === 'online') connection.current?.act(action)
    else {
      const copy = structuredClone(m)
      action(copy)
      publish(copy)
    }
  }
  useEffect(() => {
    if (invite) history.replaceState(null, '', '?game=penalty')
    if (s?.mode === 'online') join(s)
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const change = () => motion(media.matches),
      visible = () => hide(document.hidden)
    const up = () => {
        net(true)
        connection.current?.reconnect()
      },
      down = () => net(false)
    const sleep = () => connection.current?.close(),
      resume = (e: PageTransitionEvent) => {
        if (e.persisted) connection.current?.reconnect()
      }
    const click = (e: Event) => {
      if (!current.current.style.sound) return
      unlock()
      if (e.target instanceof Element && e.target.closest('button:enabled'))
        sound(430, e.target.closest('.pd-target') ? 990 : 550, 0.085, 0, false, 0.04)
    }
    window.addEventListener('online', up)
    window.addEventListener('offline', down)
    window.addEventListener('pagehide', sleep)
    window.addEventListener('pageshow', resume)
    document.addEventListener('visibilitychange', visible)
    window.addEventListener('click', click, true)
    media.addEventListener('change', change)
    return () => {
      sleep()
      window.removeEventListener('online', up)
      window.removeEventListener('offline', down)
      window.removeEventListener('pagehide', sleep)
      window.removeEventListener('pageshow', resume)
      document.removeEventListener('visibilitychange', visible)
      window.removeEventListener('click', click, true)
      media.removeEventListener('change', change)
    }
  }, [])
  useEffect(() => {
    if (!intro) return
    const handle = window.setTimeout(() => show(false), still ? 1700 : 3200)
    return () => clearTimeout(handle)
  }, [intro, still])
  const connected = s?.mode !== 'online' || (online && status.link === 'connected' && !!s.started)
  useEffect(() => {
    if (!style.sound || hidden) hush()
  }, [style.sound, hidden])
  const audible = !!s?.started && connected && !s.pass && !hidden && !s.invalid && !s.ended
  useEffect(() => {
    if (style.sound && audible && style.volume) return crowd(style.volume / 100)
  }, [audible, style.sound, style.volume])
  useEffect(() => {
    if (!film) return
    const handles: number[] = []
    function at(ms: number, fn: () => void) {
      handles.push(window.setTimeout(fn, ms))
    }
    const fx = (f: () => void) => {
      if (current.current.style.sound && !document.hidden) f()
    }
    if (!current.current.still) {
      fx(whistle)
      for (const when of [280, 520, 780, 990, 1160, 1320]) at(when, () => fx(step))
    }
    at(current.current.still ? 10 : strike, () => fx(contact))
    at(current.current.still ? 60 : arrival, () => {
      land(true)
      fx(() => impact(film.goal, !!ref.current?.ended))
      if (current.current.prefs.vibrate && !document.hidden)
        navigator.vibrate?.(film.goal ? [20, 30, 35] : 40)
    })
    at(current.current.still ? 770 : duration, () => play(null))
    return () => handles.forEach((h) => clearTimeout(h))
  }, [film])
  return {
    s,
    config,
    configure,
    home,
    start,
    setup,
    prefs,
    profile,
    style,
    customize,
    stats,
    online,
    status,
    connected,
    panel,
    open,
    still,
    hidden,
    intro,
    skip: () => show(false),
    film,
    reached,
    startRoom: () => {
      if (s) start({ ...initial, mode: 'online', rules: s.rules, club: s.teams[s.me], name: prefs.name })
    },
    retry: () => connection.current?.reconnect(),
    pass: () =>
      edit((m) => {
        m.pass = false
      }),
    submit: (d: Direction) => {
      if (!s || intro || film || !active(s) || !connected) return
      edit((m) => {
        if (gameId(m) !== gameId(s) || m.log.length !== s.log.length || m.me !== s.me) return
        if (m.mode === 'online') return lock(m, d)
        offline(m, d)
      })
    },
    again: () => edit((m) => (m.mode === 'online' ? again(m) : next(m))),
  }
}
export type Controls = ReturnType<typeof usePenalty>

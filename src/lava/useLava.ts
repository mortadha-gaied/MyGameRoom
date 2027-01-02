import { useEffect, useState, useRef } from 'react'
import { load, save, defaults as profile, initialStats, record } from '../services/storage'
import { unlock, sound } from '../services/audio'
import { invitationCode } from '../utils/invitation'
import { roomCode } from '../multiplayer/protocol'
import type { Status } from '../multiplayer/transport'
import { pick, type Level, type Rules } from './words'
import {
  create,
  id,
  round,
  playable,
  offlineTurn,
  offlineWord,
  next,
  eliminate,
  fox,
  options,
  type Mode,
  type Match,
  type Theme,
  type Look,
} from './engine'
import { room, lock, seal, again, hint } from './online'
import { bubble, response, finale } from './effects'

const invite = invitationCode(location.href)
type Panel =
  | 'stats'
  | 'rules'
  | 'settings'
  | 'pet'
  | 'exit'
  | 'theme'
  | 'history'
  | 'ai'
  | 'local'
  | 'solo'
  | 'host'
  | 'join'
interface Style {
  look: Look
  theme: Theme
  sound: boolean
  reduce: boolean
}
function restore() {
  const old = load<Match | null>('lava-match', null, true)
  return invite && old?.code !== invite ? null : old
}
function style() {
  const prior = load('four-style', load('fleet-settings', { sound: true, reduce: false }))
  return load<Style>('lava-style', {
    sound: prior.sound,
    reduce: prior.reduce,
    look: fox,
    theme: 'cave',
  })
}
export function useLava() {
  const [s, show] = useState(restore),
    ref = useRef(s)
  const [prefs, set] = useState(() => load('prefs', profile))
  const [skin, wear] = useState(style)
  const [stats, count] = useState(() => load('lava-stats', initialStats))
  const [panel, open] = useState<Panel | null>(!s && invite ? 'join' : null)
  const [status, setStatus] = useState<Status>({ link: 'connecting', reason: '' })
  const [online, net] = useState(navigator.onLine)
  const [hidden, hide] = useState(document.hidden)
  const [reduce, motion] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const still = skin.reduce || reduce
  const [clock, setClock] = useState({ turn: '', end: 0 })
  const [busy, block] = useState(false)
  const [ready, reveal] = useState(!!s?.verified)
  const link = useRef<ReturnType<typeof room> | null>(null)
  const preferences = useRef({ prefs, skin, still })
  preferences.current = { prefs, skin, still }
  const delay = useRef(0)
  function configure(p: Partial<typeof profile>) {
    const v = { ...prefs, ...p }
    save('prefs', v)
    set(v)
  }
  function stylePet(p: Partial<Style>) {
    const v = { ...skin, ...p }
    save('lava-style', v)
    wear(v)
    if (v.sound) unlock()
  }
  function publish(state: Match | null) {
    const prev = ref.current
    const m = state && structuredClone(state)
    const { prefs, skin, still } = preferences.current
    if (!m || !prev || id(m) !== id(prev)) {
      clearTimeout(delay.current)
      block(false)
      reveal(false)
    } else if (round(m) > round(prev) && !m.invalid) {
      const last = m.people[m.me].guesses.at(-1)!
      const hit = !!last.hits.length
      if (skin.sound && !document.hidden) response(hit)
      if (prefs.vibrate) navigator.vibrate?.(hit ? 12 : [27, 36, 16])
      block(true)
      clearTimeout(delay.current)
      delay.current = window.setTimeout(() => block(false), still ? 80 : hit ? 380 : 820)
    }
    if (m?.verified && !m.invalid && !prev?.verified) {
      const seat = m.mode === 'local' ? 0 : m.me
      const result = m.result === 'draw' ? 'draw' : m.result === seat ? 'win' : 'loss'
      const changed = record(load('lava-stats', initialStats), {
        id: id(m),
        result,
        rounds: m.people[0].guesses,
      })
      count(changed)
      save('lava-stats', changed)
      if (skin.sound && !document.hidden && result !== 'draw')
        finale(result === 'win' || m.mode === 'local')
      clearTimeout(delay.current)
      delay.current = window.setTimeout(
        () => {
          reveal(true)
          block(false)
        },
        still ? 0 : 1750
      )
    }
    ref.current = m
    save('lava-match', m, true)
    show(m)
  }
  function join(m: Match) {
    const transport = room(structuredClone(m), (value, status) => {
      if (link.current !== transport) return
      setStatus(status)
      publish(value)
    })
    link.current = transport
    void transport.start()
  }
  function start(
    mode: Mode,
    r: Rules,
    look: Look,
    name: string,
    rival = '',
    level: Level = 'Medium',
    code = ''
  ) {
    configure({ name: name.trim() })
    stylePet({ look })
    link.current?.close(true)
    link.current = null
    open(null)
    const m = create(
      mode,
      r,
      name.trim() || (code ? 'Player 2' : 'Player 1'),
      rival.trim() || (code ? 'Player 1' : 'Player 2'),
      look,
      level,
      mode === 'online' ? code || roomCode() : '',
      code ? 1 : 0
    )
    if (mode === 'online') join(m)
    else publish(m)
  }
  function home() {
    link.current?.close(true)
    link.current = null
    publish(null)
    open(null)
  }
  function edit(fn: (m: Match) => void | Promise<void>) {
    const value = ref.current
    if (!value || value.invalid) return
    if (value.mode === 'online') link.current?.act(fn)
    else {
      const copy = structuredClone(value)
      fn(copy)
      publish(copy)
    }
  }
  useEffect(() => {
    if (invite) history.replaceState(null, '', '?game=lava')
    if (s?.mode === 'online') join(s)
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const change = () => motion(media.matches)
    const up = () => {
        net(true)
        link.current?.reconnect()
      },
      down = () => net(false)
    const sleep = () => link.current?.close(),
      resume = (e: PageTransitionEvent) => {
        if (e.persisted) link.current?.reconnect()
      }
    const screen = () => hide(document.hidden)
    const click = (e: Event) => {
      if (!preferences.current.skin.sound) return
      unlock()
      if (e.target instanceof Element && e.target.closest('button:not(:disabled)'))
        sound(510, e.target.closest('.lr-key') ? 845 : 350, 0.07, 0, false, 0.035)
    }
    window.addEventListener('online', up)
    window.addEventListener('offline', down)
    window.addEventListener('pagehide', sleep)
    window.addEventListener('pageshow', resume)
    window.addEventListener('click', click, true)
    document.addEventListener('visibilitychange', screen)
    media.addEventListener('change', change)
    return () => {
      sleep()
      clearTimeout(delay.current)
      window.removeEventListener('online', up)
      window.removeEventListener('offline', down)
      window.removeEventListener('pagehide', sleep)
      window.removeEventListener('pageshow', resume)
      window.removeEventListener('click', click, true)
      document.removeEventListener('visibilitychange', screen)
      media.removeEventListener('change', change)
    }
  }, [])
  const connected = s?.mode !== 'online' || (online && status.link === 'connected' && s.configured)
  const playing = !!s && playable(s) && !s.pass && connected
  const turn = playing ? id(s) + '/' + round(s) + '/' + s.me : ''
  const choosing = playing && !s.people[s.me].letter
  const canPlay = choosing && !s.people[s.me].pending
  const timer = s?.rules.timer ?? 0
  // An expired deadline must never fire on the next turn, even before the effect resets it.
  const deadline = clock.turn === turn ? clock.end : 0
  function submit(letter: string) {
    if (!canPlay) return
    edit((m) => {
      if (turn !== id(m) + '/' + round(m) + '/' + m.me) return
      if (m.mode === 'online') return lock(m, letter)
      offlineTurn(m, letter)
    })
  }
  useEffect(() => {
    setClock({ turn, end: choosing && timer ? Date.now() + timer * 1000 : 0 })
  }, [turn, choosing, timer])
  useEffect(() => {
    if (!canPlay || !deadline) return
    const alarm = window.setTimeout(
      () => {
        const m = ref.current
        if (m && playable(m)) submit(pick(options(m, m.me)))
      },
      Math.max(0, deadline - Date.now())
    )
    return () => clearTimeout(alarm)
  }, [deadline, canPlay, turn])
  useEffect(() => {
    if (!playing || hidden || !skin.sound || panel) return
    const interval = window.setInterval(bubble, 6100)
    return () => clearInterval(interval)
  }, [playing, skin.sound, hidden, panel])
  return {
    s,
    prefs,
    configure,
    skin,
    stylePet,
    stats,
    online,
    connected,
    status,
    still,
    hidden,
    panel,
    open,
    home,
    invite,
    start,
    ready,
    busy,
    turn,
    canPlay,
    deadline,
    startRoom: () => {
      if (s) start('online', s.rules, skin.look, prefs.name)
    },
    retry: () => link.current?.reconnect(),
    secret: (word: string, look: Look) => {
      if (s?.mode !== 'local' || !s.me) stylePet({ look })
      edit((m) => {
        if (m.mode === 'online') return seal(m, word, look)
        offlineWord(m, word, look)
      })
    },
    pass: () =>
      edit((m) => {
        m.pass = false
      }),
    submit: (x: string) => {
      if (!busy) submit(x)
    },
    hint: () =>
      edit((m) => {
        if (m.mode === 'online') hint(m)
        else eliminate(m, m.me)
      }),
    again: () => edit((m) => (m.mode === 'online' ? again(m) : next(m))),
  }
}
export type Controls = ReturnType<typeof useLava>

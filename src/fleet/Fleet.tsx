import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import {
  Anchor,
  ArrowLeft,
  LayoutGrid,
  Settings,
  BookOpen,
  ChartColumn,
  Send,
  Plus,
  Users,
  Play,
  Bot,
  Copy,
  Share2,
  Check,
  WifiOff,
  Ship,
  Radio,
  ShieldCheck,
} from 'lucide-react'
import { invitationURL } from '../utils/invitation'
import { useFleet, type Controls } from './useFleet'
import { defaults, other, ships, powers, labels } from './rules'
import type { Match } from './protocol'
import { Panel } from './Panels'
import { Placement } from './Board'
import { Combat, Summary } from './Combat'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/barlow-condensed/latin-900-italic.css'
import './fleet.css'

function Menu({ c }: { c: Controls }) {
  return (
    <main className="fc-home">
      <div className="fc-poster">
        <img src={import.meta.env.BASE_URL + 'fleet.webp'} alt="" />
        <h1>
          Fleet <span>Clash</span>
        </h1>
      </div>
      <div className="fc-menu">
        <button
          className="fc-main"
          onClick={() => c.start('ai', { ...defaults(), size: 7, types: [1, 2, 4, 5] })}
        >
          <Play fill="currentColor" />
          Quick Battle <small>7 × 7 · AI</small>
        </button>
        {!c.online && <p className="fc-warn">Online rooms require internet access.</p>}
        <div className="fc-options">
          <button disabled={!c.online} onClick={() => c.open('host')}>
            <Plus />
            Create Room
          </button>
          <button disabled={!c.online} onClick={() => c.open('join')}>
            <Send />
            Join Room
          </button>
          <button onClick={() => c.open('ai')}>
            <Bot />
            Play vs AI
          </button>
          <button onClick={() => c.open('local')}>
            <Users />
            Local 2P
          </button>
        </div>
        <div className="fc-actions">
          <button onClick={() => c.open('help')}>
            <BookOpen />
            How to play
          </button>
          <button onClick={() => c.open('stats')}>
            <ChartColumn />
            Statistics
          </button>
        </div>
      </div>
    </main>
  )
}
function Lobby({ s, c }: { s: Match; c: Controls }) {
  const { link, reason } = c.status
  const [copied, set] = useState('')
  const [manual, show] = useState('')
  const invite = new URL(invitationURL(location.href, s.code))
  invite.searchParams.set('game', 'fleet')
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text)
      set(text)
      window.setTimeout(() => set(''), 1800)
    } catch {
      show(text)
    }
  }
  async function share() {
    if (!navigator.share) return copy(invite.href)
    try {
      await navigator.share({ title: 'Fleet Clash', text: 'Join my fleet battle', url: invite.href })
    } catch (e) {
      if (!(e instanceof Error && e.name === 'AbortError')) void copy(invite.href)
    }
  }
  if (!c.online || ['retrying', 'error', 'left'].includes(link))
    return (
      <div className="fc-center">
        <WifiOff />
        <h2>
          {!c.online
            ? 'You’re offline'
            : link === 'left'
              ? 'Rival left'
              : link === 'retrying'
                ? 'Reconnecting…'
                : 'Connection issue'}
        </h2>
        <p>{!c.online ? 'Online battles need an internet connection.' : reason}</p>
        {link !== 'left' && (
          <>
            <p>
              Keep both tabs open. If direct WebRTC fails, try mobile data or another Wi-Fi network. No
              relay is configured.
            </p>
            <button className="fc-main" disabled={!c.online} onClick={c.retry}>
              Retry connection
            </button>
          </>
        )}
        <button className="fc-wide" disabled={!c.online} onClick={() => c.start('online', s.rules)}>
          Create new room
        </button>
        <button className="fc-wide" onClick={c.home}>
          Return to lobby
        </button>
      </div>
    )
  if (link !== 'waiting' && link !== 'connected')
    return (
      <div className="fc-center">
        <div className="fc-spinner" />
        <h2>{s.remote ? 'Restoring battle…' : s.me ? 'Joining room…' : 'Opening room…'}</h2>
        <button className="fc-wide" onClick={c.home}>
          Cancel
        </button>
      </div>
    )
  return (
    <div className="fc-center">
      <h2>{s.remote ? 'Both players aboard' : 'Invite your rival'}</h2>
      <div className="fc-seats">
        {s.names.map((name, i) => (
          <div key={i}>
            <Radio />
            {name || 'Waiting…'}
            <small>{i ? 'Guest' : 'Host'}</small>
          </div>
        ))}
      </div>
      {!s.remote && (
        <>
          <QRCodeSVG
            value={invite.href}
            marginSize={4}
            level="M"
            size={160}
            className="rounded-xl"
            title="Fleet invitation"
          />
          <button className="fc-code" aria-label="Copy room code" onClick={() => copy(s.code)}>
            <strong>{s.code}</strong>
            {copied === s.code ? <Check /> : <Copy />}
          </button>
          <div className="fc-actions">
            <button onClick={() => copy(invite.href)}>
              <Copy />
              {copied === invite.href ? 'Copied!' : 'Copy link'}
            </button>
            <button onClick={share}>
              <Share2 />
              Share
            </button>
          </div>
          {manual && (
            <input
              aria-label="Copy invitation"
              value={manual}
              readOnly
              onFocus={(e) => e.target.select()}
            />
          )}
        </>
      )}
      {!s.me ? (
        <>
          <Rulebook s={s} />
          <button className="fc-main" disabled={!s.remote} onClick={c.begin}>
            {s.remote ? 'Begin deployment' : 'Waiting for rival'}
          </button>
        </>
      ) : (
        <p>Waiting for the host to start deployment.</p>
      )}
    </div>
  )
}
function Rulebook({ s }: { s: Match }) {
  const r = s.rules
  return (
    <details className="fc-rulebook">
      <summary>
        {r.tactical ? 'Tactical' : 'Standard'} · {r.size} × {r.size} · {r.types.length}{' '}
        {r.types.length === 1 ? 'ship' : 'ships'} · Best of {r.bestOf} ▾
      </summary>
      <p>{r.types.map((t) => ships[t].name).join(', ')}</p>
      <p>
        {r.difficulty} · {r.timer ? r.timer + ' seconds' : 'No timer'}
      </p>
      {r.tactical && (
        <>
          <p>
            {r.initial} energy + {r.income} per turn · Max {r.capacity}
          </p>
          {powers
            .filter((k) => r.abilities[k].enabled)
            .map((k) => {
              const a = r.abilities[k]
              return (
                <p key={k}>
                  {labels[k]} · {a.cost} energy · {a.cooldown} cooldown · {a.limit || '∞'} uses
                </p>
              )
            })}
        </>
      )}
    </details>
  )
}
function MatchView({ s, c }: { s: Match; c: Controls }) {
  if (s.phase === 'invalid')
    return (
      <div className="fc-center">
        <ShieldCheck />
        <h2>Battle invalidated</h2>
        <p>Fleet verification or an action failed. This battle won’t count.</p>
        <button className="fc-main" onClick={c.home}>
          Return to lobby
        </button>
      </div>
    )
  if (s.mode === 'online' && (s.phase === 'lobby' || (!c.connected && s.phase !== 'summary')))
    return <Lobby c={c} s={s} />
  if (s.pass)
    return (
      <div className="fc-center">
        <Anchor />
        <h2>Pass to {s.names[s.me]}</h2>
        <p>
          Keep the screen private.{' '}
          {s.phase === 'placing' ? 'Arrange your fleet next.' : 'Your turn to act.'}
        </p>
        <button className="fc-main" onClick={c.uncover}>
          I’m ready
        </button>
      </div>
    )
  if (s.phase === 'ready' || s.phase === 'checking')
    return (
      <div className="fc-center">
        <div className="fc-spinner" />
        <h2>{s.phase === 'ready' ? 'Fleet locked' : 'Verifying battle'}</h2>
        <p>
          {s.phase === 'ready'
            ? 'Waiting for ' + s.names[other(s.me)] + ' to deploy.'
            : 'Checking both fleets and replaying every action.'}
        </p>
      </div>
    )
  return (
    <>
      <div className="fc-match-head">
        <div className="fc-vs">
          <strong>{s.names[0]}</strong>
          <span>{s.rules.bestOf > 1 ? s.wins[0] + ' – ' + s.wins[1] : 'VS'}</span>
          <strong>{s.names[1]}</strong>
        </div>
        <Rulebook s={s} />
      </div>
      {s.phase === 'placing' ? (
        <Placement c={c} s={s} key={s.id + s.me} />
      ) : s.phase === 'summary' ? (
        <Summary c={c} s={s} />
      ) : (
        <Combat c={c} s={s} key={s.id + '-' + s.game!.log.length} />
      )}
    </>
  )
}
export default function Fleet() {
  const c = useFleet(),
    s = c.m,
    o = c.opts
  return (
    <div
      className={[
        'fc',
        c.prefs.theme,
        o.motion === 0 || o.reduce ? 'still' : o.motion === 1 ? 'subtle' : '',
        o.color ? 'amber' : '',
        o.sea ? 'arctic' : '',
        o.reticle ? 'gold' : '',
      ].join(' ')}
    >
      <header className="fc-header">
        {s ? (
          <button
            aria-label="Leave"
            className="fc-square"
            onClick={() =>
              s.phase === 'summary' || s.phase === 'lobby' || s.phase === 'invalid'
                ? c.home()
                : c.open('exit')
            }
          >
            <ArrowLeft />
          </button>
        ) : (
          <a className="fc-link" href="./" aria-label="Game menu">
            <LayoutGrid />
            Games
          </a>
        )}
        {s ? (
          <span className="fc-status">
            <Radio />
            {s.mode === 'online' ? c.status.link : s.mode === 'ai' ? 'AI battle' : 'Local battle'}
          </span>
        ) : (
          <span className="fc-profile">
            {o.icon ? <Anchor /> : <Ship />}
            {o.title ? 'Admiral ' : ''}
            {c.me}
          </span>
        )}
        {s && (
          <button className="fc-square" onClick={() => c.open('help')} aria-label="How to play">
            <BookOpen />
          </button>
        )}
        <button className="fc-square" onClick={() => c.open('settings')} aria-label="Settings">
          <Settings />
        </button>
      </header>
      {s ? (
        <main className={'fc-match ' + (s.phase === 'battle' ? 'fc-active' : '')}>
          <MatchView c={c} s={s} />
        </main>
      ) : (
        <Menu c={c} />
      )}
      {c.pane && <Panel c={c} pane={c.pane} key={c.pane} />}
    </div>
  )
}

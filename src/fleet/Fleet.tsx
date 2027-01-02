import { f, title, sailor, shipName } from './text'
import { t, Language, player } from '../i18n'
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
import { defaults, other, powers } from './rules'
import type { Match } from './protocol'
import { Panel } from './Panels'
import { Placement } from './Board'
import { Combat, Summary } from './Combat'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/barlow-condensed/latin-900-italic.css'
import './fleet.css'

function Menu({ c }: { c: Controls }) {
  const [first, ...rest] = t('home.fleet').split(' ')
  return (
    <main className="fc-home">
      <div className="fc-poster">
        <img src={import.meta.env.BASE_URL + 'fleet.webp'} alt="" />
        <h1>
          {first} <span>{rest.join(' ')}</span>
        </h1>
      </div>
      <div className="fc-menu">
        <button
          className="fc-main"
          onClick={() => c.start('ai', { ...defaults(), size: 7, types: [1, 2, 4, 5] })}
        >
          <Play fill="currentColor" />
          {f('quick')}
          <small dir="ltr">{f('small')}</small>
        </button>
        {!c.online && <p className="fc-warn">{t('connection.required')}</p>}
        <div className="fc-options">
          <button disabled={!c.online} onClick={() => c.open('host')}>
            <Plus />
            {t('lobby.create')}
          </button>
          <button disabled={!c.online} onClick={() => c.open('join')}>
            <Send />
            {t('lobby.join')}
          </button>
          <button onClick={() => c.open('ai')}>
            <Bot />
            {t('common.ai')}
          </button>
          <button onClick={() => c.open('local')}>
            <Users />
            {t('common.local')}
          </button>
        </div>
        <div className="fc-actions">
          <button onClick={() => c.open('help')}>
            <BookOpen />
            {t('common.help')}
          </button>
          <button onClick={() => c.open('stats')}>
            <ChartColumn />
            {t('common.stats')}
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
      await navigator.share({
        title: t('home.fleet'),
        text: t('lobby.message', { game: t('home.fleet'), code: s.code }),
        url: invite.href,
      })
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
            ? t('connection.offline')
            : link === 'left'
              ? t('connection.left')
              : link === 'retrying'
                ? t('connection.retrying')
                : t('connection.error')}
        </h2>
        <p>{!c.online ? t('connection.required') : t('connection.' + reason)}</p>
        {link !== 'left' && (
          <>
            <p>{t('connection.tips')}</p>
            <button className="fc-main" disabled={!c.online} onClick={c.retry}>
              {t('connection.retry')}
            </button>
          </>
        )}
        <button className="fc-wide" disabled={!c.online} onClick={() => c.start('online', s.rules)}>
          {t('lobby.another')}
        </button>
        <button className="fc-wide" onClick={c.home}>
          {t('common.lobby')}
        </button>
      </div>
    )
  if (link !== 'waiting' && link !== 'connected')
    return (
      <div className="fc-center">
        <div className="fc-spinner" />
        <h2>{s.remote ? t('lobby.restoring') : s.me ? t('lobby.joining') : t('lobby.creating')}</h2>
        <button className="fc-wide" onClick={c.home}>
          {t('common.cancel')}
        </button>
      </div>
    )
  return (
    <div className="fc-center">
      <h2>{s.remote ? t('lobby.both') : t('lobby.invite')}</h2>
      <div className="fc-seats">
        {s.names.map((name, i) => (
          <div key={i}>
            <Radio />
            {player(name) || t('common.wait')}
            <small>{i ? t('lobby.guest') : t('lobby.host')}</small>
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
            title={t('lobby.qr')}
          />
          <button className="fc-code" aria-label={t('lobby.copy')} onClick={() => copy(s.code)}>
            <strong dir="ltr">{s.code}</strong>
            {copied === s.code ? <Check /> : <Copy />}
          </button>
          <div className="fc-actions">
            <button onClick={() => copy(invite.href)}>
              <Copy />
              {copied === invite.href ? t('lobby.copied') : t('lobby.link')}
            </button>
            <button onClick={share}>
              <Share2 />
              {t('lobby.share')}
            </button>
          </div>
          {manual && (
            <input
              aria-label={t('lobby.copyInvite')}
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
            {s.remote ? t('lobby.deploy') : t('common.opponent')}
          </button>
        </>
      ) : (
        <p>{t('lobby.waitHost')}</p>
      )}
    </div>
  )
}
function Rulebook({ s }: { s: Match }) {
  const r = s.rules
  return (
    <details className="fc-rulebook">
      <summary>
        {f(r.tactical ? 'tactical' : 'standard')} · <bdi dir="ltr">{f('grid', { n: r.size })}</bdi> ·{' '}
        {f('count', { count: r.types.length })} ·{' '}
        {r.bestOf === 1 ? f('single') : f('bestOf', { count: r.bestOf })} ▾
      </summary>
      <p>{r.types.map(shipName).join(', ')}</p>
      <p>
        {t('common.' + r.difficulty)} ·{' '}
        {r.timer ? f('seconds', { count: r.timer }) : t('fleetClash.noTimer')}
      </p>
      {r.tactical && (
        <>
          <p>{f('energyRule', { initial: r.initial, income: r.income, capacity: r.capacity })}</p>
          {powers
            .filter((k) => r.abilities[k].enabled)
            .map((k) => {
              const a = r.abilities[k]
              return (
                <p key={k}>
                  {f('abilityRule', {
                    name: title(k),
                    cost: a.cost,
                    cooldown: a.cooldown,
                    limit: a.limit || f('unlimited'),
                  })}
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
        <h2>{t('fleetClash.invalid')}</h2>
        <p>{t('fleetClash.failed')}</p>
        <button className="fc-main" onClick={c.home}>
          {t('common.lobby')}
        </button>
      </div>
    )
  if (s.mode === 'online' && (s.phase === 'lobby' || (!c.connected && s.phase !== 'summary')))
    return <Lobby c={c} s={s} />
  if (s.pass)
    return (
      <div className="fc-center">
        <Anchor />
        <h2>{t('common.pass', { name: sailor(s, s.me) })}</h2>
        <p>{f(s.phase === 'placing' ? 'placeNext' : 'actNext')}</p>
        <button className="fc-main" onClick={c.uncover}>
          {t('common.ready')}
        </button>
      </div>
    )
  if (s.phase === 'ready' || s.phase === 'checking')
    return (
      <div className="fc-center">
        <div className="fc-spinner" />
        <h2>{s.phase === 'ready' ? t('fleetClash.locked') : t('fleetClash.checking')}</h2>
        <p>{s.phase === 'ready' ? f('await', { name: sailor(s, other(s.me)) }) : f('checkHint')}</p>
      </div>
    )
  return (
    <>
      <div className="fc-match-head">
        <div className="fc-vs">
          <strong>{sailor(s, 0)}</strong>
          <span dir="ltr">
            {s.rules.bestOf > 1 ? f('seriesPoints', { a: s.wins[0], b: s.wins[1] }) : t('fleetClash.vs')}
          </span>
          <strong>{sailor(s, 1)}</strong>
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
            aria-label={t('common.leave')}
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
          <a className="fc-link" href="./" aria-label={t('common.menu')}>
            <LayoutGrid />
            <span>{t('common.games')}</span>
          </a>
        )}
        {s ? (
          <span className="fc-status">
            <Radio />
            {s.mode === 'online'
              ? t('connection.' + c.status.link)
              : s.mode === 'ai'
                ? t('fleetClash.aiMatch')
                : t('fleetClash.localMatch')}
          </span>
        ) : (
          <span className="fc-profile">
            {o.icon ? <Anchor /> : <Ship />}
            <span className="truncate">
              {o.title ? f('admiral', { name: player(c.me) }) : player(c.me)}
            </span>
          </span>
        )}
        <Language />
        {s && (
          <button className="fc-square" onClick={() => c.open('help')} aria-label={t('common.help')}>
            <BookOpen />
          </button>
        )}
        <button
          className="fc-square"
          onClick={() => c.open('settings')}
          aria-label={t('common.settings')}
        >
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

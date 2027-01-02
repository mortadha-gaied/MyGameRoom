import { useEffect, useState, type CSSProperties } from 'react'
import {
  ArrowLeft,
  Settings,
  ChartNoAxesColumn,
  Palette,
  BookOpen,
  Volume2,
  VolumeX,
  Flag,
  ChevronRight,
  ChevronLeft,
  Plus,
  Users,
  Cat,
  Dog,
  Bot,
  SlidersHorizontal,
  Link2,
  Trophy,
  HeartCrack,
  Handshake,
  LayoutGrid,
  Timer,
  History,
  WifiOff,
  ShieldAlert,
  Radio,
} from 'lucide-react'
import { Language, player, t } from '../i18n'
import { Lobby } from '../pages/Lobby'
import { FourArt } from './Art'
import { Board, Disc } from './Board'
import { useFour, type Controls } from './useFour'
import { Sheet, duration } from './Panels'
import { complete, other, replay, required, type Seat } from './engine'
import { roundKey, type Match } from './session'
import './four.css'

const nickname = (s: Match, side: Seat) =>
  s.mode === 'ai' && side === 1
    ? t('common.computer', { level: t('common.' + s.level) })
    : player(s.names[side])

function Menu({ c }: { c: Controls }) {
  return (
    <main className="fr-menu">
      <div className="fr-art">
        <FourArt />
      </div>
      <section>
        <h1>{t('home.four')}</h1>
        <p>{t('four.tag')}</p>
        <button className="fr-action" onClick={() => c.open('ai')}>
          <Bot />
          {t('common.ai')}
          <ChevronRight />
        </button>
        <div className="fr-pair">
          <button className="fr-secondary" onClick={() => c.open('host')} disabled={!c.online}>
            <Plus />
            {t('lobby.create')}
          </button>
          <button className="fr-secondary" onClick={() => c.open('join')} disabled={!c.online}>
            <Link2 />
            {t('lobby.join')}
          </button>
        </div>
        {!c.online && (
          <p className="fr-offline">
            <WifiOff />
            {t('connection.required')}
          </p>
        )}
        <button className="fr-secondary" onClick={() => c.open('local')}>
          <Users />
          {t('four.local')}
          <ChevronRight />
        </button>
        <button className="fr-secondary" onClick={() => c.open('custom')}>
          <SlidersHorizontal />
          {t('four.custom')}
          <ChevronRight />
        </button>
        <Tools c={c} />
      </section>
    </main>
  )
}
function Tools({ c }: { c: Controls }) {
  const actions = [
    {
      label: t('settings.sound'),
      Icon: c.look.sound ? Volume2 : VolumeX,
      run: () => c.style({ sound: !c.look.sound }),
      pressed: c.look.sound,
    },
    { label: t('four.style'), Icon: Palette, run: () => c.open('styles') },
    { label: t('common.help'), Icon: BookOpen, run: () => c.open('rules') },
    c.match
      ? {
          label: t('common.leave'),
          Icon: Flag,
          run: () => (c.match!.board.result === null ? c.open('exit') : c.home()),
        }
      : { label: t('common.stats'), Icon: ChartNoAxesColumn, run: () => c.open('stats') },
  ]
  return (
    <div className="fr-tools">
      {actions.map(({ label, Icon, run, pressed }, i) => (
        <button key={i} aria-label={label} title={label} aria-pressed={pressed} onClick={run}>
          <Icon />
          {!c.match && <span>{label}</span>}
        </button>
      ))}
    </div>
  )
}
function Clock({ end, seconds }: { end: number; seconds: number }) {
  const [now, set] = useState(Date.now)
  useEffect(() => {
    const id = setInterval(() => set(Date.now()), 150)
    return () => clearInterval(id)
  }, [end])
  const left = Math.min(seconds, Math.max(0, (end - now) / 1000))
  return (
    <div
      className={'fr-clock' + (left <= 5 ? ' urgent' : '')}
      role="timer"
      aria-label={t('four.seconds', { count: Math.ceil(left) })}
    >
      <Timer />
      <span dir="ltr">{t('four.seconds', { count: Math.ceil(left) })}</span>
      <i style={{ transform: 'scaleX(' + left / seconds + ')' }} />
    </div>
  )
}
function Players({ s }: { s: Match }) {
  return (
    <div className="fr-players">
      {([0, 1] as const).map((i) => {
        const active = s.board.result === null ? s.board.turn === i : s.board.result === i
        const Icon = i === 0 ? Cat : s.mode === 'ai' ? Bot : Dog
        return (
          <div key={i} className={'fr-person fr-p' + i + (active ? ' active' : '')}>
            <span className="fr-avatar">
              <Icon />
              <Disc seat={i} />
            </span>
            <strong title={nickname(s, i)}>{nickname(s, i)}</strong>
            <b aria-label={t('four.points', { count: s.board.scores[i] })}>{s.board.scores[i]}</b>
          </div>
        )
      })}
    </div>
  )
}
function Result({ s, c }: { s: Match; c: Controls }) {
  const g = s.board,
    local = s.mode === 'local',
    draw = g.result === 'draw',
    won = local || g.result === s.me
  const Icon = draw ? Handshake : won ? Trophy : HeartCrack
  const msg = draw
    ? t('results.draw')
    : local
      ? t('results.winner', { name: nickname(s, g.result as Seat) })
      : t(won ? 'results.win' : 'results.loss')
  return (
    <div
      className={
        'fr-result ' + (draw ? 'tie' : won ? 'victory' : 'defeat') + (c.animated ? ' celebrating' : '')
      }
      role="status"
    >
      <Icon />
      <div>
        <strong>{msg}</strong>
        <small>
          {complete(g) && g.rules.best > 1 && <>{t('four.seriesEnd')} · </>}
          {t('four.summary', { moves: g.moves.length, time: duration(g.ended - g.started) })}
        </small>
      </div>
    </div>
  )
}
function MatchView({ s, c }: { s: Match; c: Controls }) {
  const g = s.board,
    over = g.result !== null,
    online = s.mode === 'online',
    last = g.moves.at(-1)
  const [review, show] = useState<number | null>(null)
  const inspecting = over && review !== null
  const position = inspecting ? replay(g, review) : g
  const turn =
    s.mode === 'local'
      ? t('four.turn', { name: nickname(s, g.turn) })
      : c.thinking
        ? t('four.thinking')
        : c.mine
          ? t('four.yours')
          : t('four.turn', { name: nickname(s, g.turn) })
  const done = complete(g)
  const rematch = online
    ? s.again[s.me]
      ? t('results.await')
      : s.again[other(s.me)]
        ? t('four.accept')
        : t(done ? 'results.request' : 'four.ready')
    : t(done ? 'results.rematch' : 'four.next')
  const move = position.moves.at(-1)
  return (
    <main
      className={'fr-match fr-' + c.look.material + (over ? ' finished' : '')}
      style={{ '--fit': g.rules.columns / (g.rules.rows + 1 + g.rules.columns * 0.12) } as CSSProperties}
    >
      <section className="fr-head">
        <div className="fr-meta">
          <span>{t('numbers.round', { round: g.round })}</span>
          <span>{t('four.target', { goal: g.rules.goal })}</span>
          <span>{t('four.race', { count: required(g.rules) })}</span>
        </div>
        <Players s={s} />
        {over ? (
          <Result s={s} c={c} />
        ) : (
          <div className={'fr-turn fr-p' + g.turn} role="status">
            <span key={g.moves.length}>
              <Disc seat={g.turn} />
              {turn}
            </span>
            {!!g.rules.timer && <Clock end={c.deadline} seconds={g.rules.timer} />}
          </div>
        )}
      </section>
      <section className="fr-table">
        <Board
          key={inspecting ? 'review' : 'live'}
          g={position}
          names={[nickname(s, 0), nickname(s, 1)]}
          active={!over && c.mine && !c.busy}
          animated={c.animated && !inspecting}
          sound={c.look.sound}
          onDrop={c.play}
        />
        {over &&
          g.result !== 'draw' &&
          (s.mode === 'local' || s.me === g.result) &&
          c.animated &&
          !inspecting && (
            <div className="fr-burst" aria-hidden="true">
              {Array.from({ length: 26 }, (_, i) => (
                <i
                  key={i}
                  style={
                    {
                      left: ((i * 29) % 100) + '%',
                      animationDelay: 0.35 + (i % 8) * 0.06 + 's',
                      '--wind': ((i * 47) % 90) - 45 + 'px',
                    } as CSSProperties
                  }
                />
              ))}
            </div>
          )}
      </section>
      <section className="fr-foot">
        {over ? (
          <div className="fr-end">
            {inspecting ? (
              <div className="fr-review">
                <button
                  className="fr-icon"
                  aria-label={t('four.prev')}
                  disabled={review === 0}
                  onClick={() => show(review - 1)}
                >
                  <ChevronLeft />
                </button>
                <div>
                  <b>{t('four.step', { step: review, total: g.moves.length })}</b>
                  <small>
                    {move
                      ? t('four.moved', { name: nickname(s, move.seat), column: move.column + 1 })
                      : t('four.empty')}
                  </small>
                </div>
                <button
                  className="fr-icon"
                  aria-label={t('four.forward')}
                  disabled={review === g.moves.length}
                  onClick={() => show(review + 1)}
                >
                  <ChevronRight />
                </button>
              </div>
            ) : online && !c.connected ? (
              <p>{t('connection.' + (c.status.reason || 'lost'))}</p>
            ) : (
              <button className="fr-action" disabled={s.again[s.me]} onClick={c.again}>
                {rematch}
              </button>
            )}
            <div className="fr-row">
              <button onClick={() => show(inspecting ? null : g.moves.length)}>
                <History />
                {t(inspecting ? 'four.finishReview' : 'four.review')}
              </button>
              <button onClick={c.home}>{t('common.lobby')}</button>
            </div>
          </div>
        ) : (
          <>
            <div className="fr-details">
              <span>
                {last
                  ? t(last.auto ? 'four.auto' : 'four.moved', {
                      column: last.column + 1,
                      name: nickname(s, last.seat),
                    })
                  : t('four.hint')}
              </span>
              {online && (
                <span>
                  <Radio />
                  {t('connection.connected')}
                </span>
              )}
            </div>
            <Tools c={c} />
          </>
        )}
      </section>
    </main>
  )
}
export default function Four() {
  const c = useFour(),
    s = c.match
  const exit = () =>
    !s || s.invalid || s.board.result !== null || !s.configured || (!s.remote && s.mode === 'online')
      ? c.home()
      : c.open('exit')
  return (
    <div
      className={[
        'app fr-app',
        'fr-' + c.look.theme,
        c.still ? 'fr-still' : '',
        c.look.symbols ? 'fr-symbols' : '',
      ].join(' ')}
    >
      <div className="fr-sky" aria-hidden="true" />
      <header className="fr-top">
        {s ? (
          <button className="fr-icon" aria-label={t('common.back')} onClick={exit}>
            <ArrowLeft />
          </button>
        ) : (
          <a className="fr-icon" href="./" aria-label={t('common.menu')}>
            <LayoutGrid />
          </a>
        )}
        <strong>{s ? t('home.four') : t('home.title')}</strong>
        <Language />
        <button className="fr-icon" aria-label={t('common.settings')} onClick={() => c.open('settings')}>
          <Settings />
        </button>
      </header>
      {!s ? (
        <Menu c={c} />
      ) : s.invalid ? (
        <main className="fr-lobby card stack">
          <ShieldAlert />
          <h2>{t('results.invalid')}</h2>
          <p>{t('four.invalid')}</p>
          <button className="fr-action" onClick={c.home}>
            {t('common.lobby')}
          </button>
        </main>
      ) : s.mode === 'online' && !c.connected && s.board.result === null ? (
        <main className="fr-lobby card">
          <Lobby c={c} game={s} gameId="four" />
        </main>
      ) : (
        <MatchView c={c} s={s} key={roundKey(s)} />
      )}
      {c.panel && <Sheet c={c} panel={c.panel} key={c.panel} />}
    </div>
  )
}

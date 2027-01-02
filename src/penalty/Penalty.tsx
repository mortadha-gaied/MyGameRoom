import { useState, useEffect, useRef } from 'react'
import {
  ArrowLeft,
  LayoutGrid,
  Check,
  X,
  Crosshair,
  Shield,
  Settings,
  Volume2,
  VolumeX,
  BookOpen,
  History,
  MapPin,
  Trophy,
  Lock,
  ChevronsRight,
  Wifi,
} from 'lucide-react'
import { t, Language } from '../i18n'
import { Lobby } from '../pages/Lobby'
import { usePenalty, type Controls } from './usePenalty'
import { Menu, SetupScreen, palette } from './Setup'
import { ground, stadiums, findClub } from './teams'
import {
  score,
  taker,
  seats,
  other,
  gameId,
  totals,
  percent,
  complete,
  type Match,
  type Direction,
  type Kick,
} from './engine'
import { Badge, Model } from './Player'
import { Pitch } from './Pitch'
import { tr, nickname, time, format } from './labels'
import './penalty.css'

type Props = { c: Controls; s: Match }
function Intro({ s, c }: Props) {
  return (
    <main className="pd-intro" style={{ backgroundImage: 'url(' + ground(c.style.theme) + ')' }}>
      <div>
        <p>{tr('venues.' + c.style.theme)}</p>
        <h2>
          {format(s.rules.kicks)}
          {s.rules.series && ' · ' + t('four.best', { count: 3 })}
        </h2>
      </div>
      <section>
        {seats.map((i) => {
          const club = findClub(s.teams[i])!
          return (
            <div key={i} style={palette(club)}>
              <Model team={club} alt={!!i} />
              <Badge team={club} />
              <h3 dir="auto">{club.name}</h3>
              <bdi>{nickname(s, i)}</bdi>
            </div>
          )
        })}
        <strong>{tr('versus')}</strong>
      </section>
      <div>
        <p>{tr('first', { name: nickname(s, s.first) })}</p>
        <button className="pd-btn" onClick={c.skip}>
          {tr('skip')}
          <ChevronsRight />
        </button>
      </div>
    </main>
  )
}
function Scoreboard({ s, c }: { s: Match; c: Controls }) {
  const shown = c.film && !c.reached ? s.log.slice(0, -1) : s.log
  const { goals } = score(shown, s.rules.kicks)
  const sudden = s.log.length + (c.film ? 0 : 1) > s.rules.kicks * 2
  const wins = [...s.wins]
  const result = score(s.log, s.rules.kicks).winner
  if (result !== null && c.film && !c.reached) wins[result]--
  const act = c.film?.taker ?? taker(s)
  return (
    <section className="pd-score">
      <div className="pd-status">
        <span>
          {s.mode === 'online' && <Wifi />}
          {s.mode === 'online'
            ? t('connection.connected')
            : s.mode === 'practice'
              ? tr('practice')
              : format(s.rules.kicks)}
        </span>
        <b className={sudden ? 'sudden' : ''}>
          {sudden
            ? tr('sudden') + ' · ' + (s.log.length + (c.film ? 0 : 1) - s.rules.kicks * 2)
            : tr('kick', { n: s.log.length + (c.film ? 0 : 1) })}
        </b>
        {s.rules.series ? (
          <span>
            {tr('series')} <bdi dir="ltr">{wins.join(' – ')}</bdi>
          </span>
        ) : (
          <span>{tr('perTeam', { n: s.rules.kicks })}</span>
        )}
      </div>
      <div className="pd-scoreline" dir="ltr">
        {seats.map((i) => {
          const team = findClub(s.teams[i])!,
            log = shown.filter((k) => k.taker === i)
          const n = Math.max(s.rules.kicks, Math.ceil((s.log.length + (c.film ? 0 : 1)) / 2))
          const count = Math.min(10, n)
          return (
            <div className={'pd-side' + (act === i ? ' pd-attacks' : '')} style={palette(team)} key={i}>
              <Badge team={team} />
              <div className="pd-code">
                <b>{team.id}</b>
                <bdi>{nickname(s, i)}</bdi>
              </div>
              <div className="pd-dots">
                {Array.from({ length: count }, (_, j) => {
                  const item = log[n - count + j]
                  return (
                    <i
                      key={j}
                      aria-label={item ? tr(item.goal ? 'goal' : 'saved') : t('common.empty')}
                      className={item ? (item.goal ? 'scored' : 'stopped') : ''}
                    >
                      {item && (item.goal ? <Check /> : <X />)}
                    </i>
                  )
                })}
              </div>
            </div>
          )
        })}
        <strong>
          {goals[0]}
          <span>–</span>
          {goals[1]}
        </strong>
      </div>
    </section>
  )
}
function Play({ s, c }: Props) {
  const [pick, select] = useState<Direction | null>(null)
  const film = c.film
  const act = film?.taker ?? taker(s)
  const shooting = s.me === act
  const locked = s.mode === 'online' && !!s.choice
  const team = findClub(s.teams[act])!,
    opponent = findClub(s.teams[other(act)])!
  const Icon = shooting ? Crosshair : Shield
  const result = film && c.reached ? tr(film.goal ? 'goal' : 'saved') : ''
  const role = tr(shooting ? 'shooting' : 'defending')
  return (
    <main className={'pd-play' + (shooting ? '' : ' pd-defense')} style={palette(team)}>
      <Scoreboard c={c} s={s} />
      <div className="pd-action-area">
        <Pitch
          theme={c.style.theme}
          k={film}
          team={team}
          opponent={opponent}
          alt={!!act}
          shooting={shooting}
          still={c.still}
          choice={pick}
          select={select}
          locked={locked}
        />
        {result && (
          <div
            role="status"
            className={'pd-call ' + (film!.goal ? 'goal' : 'save')}
            style={palette(film!.goal ? team : opponent)}
          >
            {result}
          </div>
        )}
      </div>
      <div className="pd-deck">
        <div className="pd-role">
          <Icon />
          <span>
            <b>{role}</b>
            <small>
              <bdi>{nickname(s, s.me)}</bdi> · {s.teams[s.me]}
            </small>
          </span>
          <strong aria-live="polite">
            {film
              ? tr('dir.' + (shooting ? film.shot : film.dive))
              : locked
                ? tr('sealed')
                : pick
                  ? tr('dir.' + pick)
                  : tr('aim')}
          </strong>
        </div>
        <button
          className="pd-action"
          disabled={!pick || locked || !!film}
          onClick={() => pick && c.submit(pick)}
        >
          {locked ? (
            <>
              <Lock />
              {t('results.await')}
            </>
          ) : film ? (
            result || tr('playing')
          ) : (
            tr(shooting ? 'confirmShot' : 'confirmSave')
          )}
        </button>
        <nav className="pd-tools">
          <button
            aria-label={t('settings.sound')}
            aria-pressed={c.style.sound}
            onClick={() => c.customize({ sound: !c.style.sound })}
          >
            {c.style.sound ? <Volume2 /> : <VolumeX />}
          </button>
          <button aria-label={tr('stadium')} disabled={!!film} onClick={() => c.open('stadium')}>
            <MapPin />
          </button>
          <button aria-label={tr('history')} disabled={!!film} onClick={() => c.open('history')}>
            <History />
          </button>
          <button aria-label={t('common.help')} onClick={() => c.open('help')}>
            <BookOpen />
          </button>
        </nav>
      </div>
    </main>
  )
}
function Log({ log, s }: { log: Kick[]; s: Match }) {
  return (
    <section className="pd-record">
      <div>
        <b>{tr('order')}</b>
        <b>{tr('shot')}</b>
        <b>{tr('dive')}</b>
      </div>
      {log.map((k, i) => (
        <div key={i}>
          <b>
            <bdi>
              {i + 1} · {s.teams[k.taker]}
            </bdi>
            {k.goal ? <Check /> : <X />}
          </b>
          <span>{tr('dir.' + k.shot)}</span>
          <span>{tr('dir.' + k.dive)}</span>
        </div>
      ))}
      {!log.length && <p>{tr('noHistory')}</p>}
    </section>
  )
}
function Results({ s, c }: Props) {
  const { winner, goals } = score(s.log, s.rules.kicks)
  const seat = winner!
  const team = findClub(s.teams[seat])!
  const online = s.mode === 'online'
  const won = s.me === seat || s.mode === 'local'
  const label = online
    ? s.rematch[s.me]
      ? t('results.await')
      : s.rematch[other(s.me)]
        ? t('results.accept')
        : complete(s)
          ? t('results.request')
          : t('four.ready')
    : complete(s)
      ? t('results.rematch')
      : t('four.next')
  const data = seats.map((i) => totals(s.log, i))
  return (
    <main className="pd-center">
      <div className="pd-result pd-stack" style={palette(team)}>
        <div className="pd-banner">
          {Array.from({ length: 22 }, (_, i) => (
            <i key={i} style={{ left: i * 4.7 + '%', animationDelay: -i * 0.18 + 's' }} />
          ))}
          <Badge team={team} />
          <div>
            <p>
              {s.mode === 'local'
                ? t('results.winner', { name: nickname(s, seat) })
                : t(won ? 'results.win' : 'results.loss')}
            </p>
            <h2 dir="auto">{team.name}</h2>
            <bdi>{nickname(s, seat)}</bdi>
          </div>
          <Trophy />
        </div>
        {s.rules.series && (
          <p>
            {complete(s) ? t('four.seriesEnd') : tr('series')} ·{' '}
            <bdi dir="ltr">{s.wins.join(' – ')}</bdi>
          </p>
        )}
        <div className="pd-final" dir="ltr">
          {s.teams.map((id, i) => (
            <span key={i}>
              <Badge team={findClub(id)!} />
              {id}
            </span>
          ))}
          <b>{goals.join(' – ')}</b>
        </div>
        <p>
          {tr('taken', { n: s.log.length })} ·{' '}
          <bdi>{time(Math.max(1, Math.round((s.ended - s.started) / 1000)))}</bdi>
        </p>
        <div className="pd-metrics">
          {(['shots', 'goals', 'saves', 'accuracy', 'defense'] as const).map((key, n) => (
            <div key={key} dir="ltr">
              <b>
                {data[0][key]}
                {n > 2 ? '%' : ''}
              </b>
              <span dir="auto">{tr(key)}</span>
              <b>
                {data[1][key]}
                {n > 2 ? '%' : ''}
              </b>
            </div>
          ))}
        </div>
        <button className="pd-btn" onClick={() => c.open('history')}>
          <History />
          {tr('history')}
        </button>
        {c.connected ? (
          <button className="pd-action" disabled={s.rematch[s.me]} onClick={c.again}>
            {label}
          </button>
        ) : (
          <p>{t('connection.' + (c.status.reason || 'lost'))}</p>
        )}
        <div className="pd-rows">
          <button
            className="pd-btn"
            onClick={() => {
              c.home()
              c.configure({
                mode: s.mode,
                level: s.level,
                rules: s.rules,
                club: s.teams[s.mode === 'local' ? 0 : s.me],
                opponent: s.teams[s.mode === 'local' ? 1 : other(s.me)],
                name: c.prefs.name,
                rival: s.names[1],
                guest: false,
                code: '',
              })
            }}
          >
            {tr('clubs')}
          </button>
          <button className="pd-btn" onClick={c.home}>
            {t('common.lobby')}
          </button>
        </div>
        <a className="pd-link" href="./">
          {t('common.menu')}
        </a>
      </div>
    </main>
  )
}
function MatchScreen({ s, c }: Props) {
  if (s.invalid)
    return (
      <main className="pd-center">
        <div className="pd-stack">
          <h2>{t('results.invalid')}</h2>
          <p>{tr('invalid')}</p>
          <button className="pd-action" onClick={c.home}>
            {t('common.lobby')}
          </button>
        </div>
      </main>
    )
  if (!c.connected && !s.ended)
    return (
      <main className="pd-center">
        <div className="pd-wait">
          <Lobby c={c} game={s} gameId="penalty" />
        </div>
      </main>
    )
  if (c.intro) return <Intro s={s} c={c} />
  if (s.pass)
    return (
      <main className="pd-center">
        <div className="pd-stack pd-pass">
          <Badge team={findClub(s.teams[s.me])!} />
          <h2>{t('common.pass', { name: nickname(s, s.me) })}</h2>
          <p>{tr('private')}</p>
          <button className="pd-action" onClick={c.pass}>
            <Lock />
            {t('common.ready')}
          </button>
        </div>
      </main>
    )
  if (s.ended && !c.film) return <Results s={s} c={c} />
  return <Play c={c} s={s} key={s.log.length + '-' + s.me} />
}
function Panel({ c }: { c: Controls }) {
  const ref = useRef<HTMLDialogElement>(null)
  const { panel: p, stats, style } = c
  const title =
    p === 'history'
      ? tr('history')
      : p === 'exit'
        ? t('results.exit')
        : p === 'stadium'
          ? tr('stadium')
          : t('common.' + p)
  const close = () => c.open(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      className="pd-dialog"
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <section className="pd-stack">
        <div className="pd-dialog-title">
          <h2>{title}</h2>
          <button className="pd-icon" aria-label={t('common.close')} onClick={close}>
            <X />
          </button>
        </div>
        {p === 'history' && c.s && <Log s={c.s} log={c.s.log} />}
        {p === 'exit' && (
          <>
            <p>{t('results.exitNote')}</p>
            <button className="pd-btn" onClick={c.home}>
              {t('results.leave')}
            </button>
          </>
        )}
        {p === 'stadium' &&
          stadiums.map((x) => (
            <button
              className="pd-venue"
              key={x}
              aria-pressed={x === style.theme}
              onClick={() => {
                c.customize({ theme: x })
                close()
              }}
            >
              <img src={ground(x)} alt="" />
              {tr('venues.' + x)}
              {x === style.theme && <Check />}
            </button>
          ))}
        {p === 'help' && (
          <>
            {['one', 'two', 'three', 'four'].map((k) => (
              <p key={k}>{tr('rules.' + k)}</p>
            ))}
          </>
        )}
        {p === 'stats' && (
          <>
            <div className="pd-stats">
              {[
                stats.wins + stats.losses,
                stats.wins,
                stats.losses,
                stats.goals,
                stats.saves,
                percent(stats.goals, stats.shots) + '%',
                percent(stats.saves, stats.against) + '%',
              ].map((v, i) => (
                <div key={i}>
                  <span>
                    {i < 3
                      ? t('statistics.' + ['games', 'wins', 'losses'][i])
                      : tr(['goals', 'saves', 'accuracy', 'defense'][i - 3])}
                  </span>
                  <b>{v}</b>
                </div>
              ))}
            </div>
            <p>
              {t('statistics.note')} {tr('unranked')}
            </p>
          </>
        )}
        {p === 'settings' && (
          <>
            <Language full />
            <button
              className="pd-switcher"
              onClick={() => c.customize({ sound: !style.sound })}
              aria-pressed={style.sound}
            >
              {t('settings.sound')}
              <i />
            </button>
            <label>
              {tr('volume')} · {style.volume}%
              <input
                type="range"
                min={0}
                max={100}
                value={style.volume}
                onChange={(e) => c.customize({ volume: Number(e.target.value) })}
              />
            </label>
            <button
              className="pd-switcher"
              onClick={() => c.profile({ vibrate: !c.prefs.vibrate })}
              aria-pressed={c.prefs.vibrate}
            >
              {t('settings.vibrate')}
              <i />
            </button>
            <button
              className="pd-switcher"
              onClick={() => c.customize({ reduce: !style.reduce })}
              aria-pressed={style.reduce}
            >
              {t('settings.reduce')}
              <i />
            </button>
          </>
        )}
        <button className="pd-action" onClick={close}>
          {t(p === 'exit' ? 'results.keep' : 'common.ack')}
        </button>
      </section>
    </dialog>
  )
}
export default function Penalty() {
  const c = usePenalty(),
    s = c.s
  return (
    <div className={'app pd-app' + (c.still ? ' pd-still' : '') + (c.hidden ? ' pd-paused' : '')}>
      <header className="pd-top">
        {!s && !c.config ? (
          <a className="pd-icon" href="./" aria-label={t('common.menu')}>
            <LayoutGrid />
          </a>
        ) : (
          <button
            className="pd-icon"
            aria-label={t('common.back')}
            onClick={() => (s && !s.invalid && !s.ended && s.started ? c.open('exit') : c.home())}
          >
            <ArrowLeft />
          </button>
        )}
        <strong>{t(!s && !c.config ? 'home.title' : 'home.penalty')}</strong>
        <Language />
        <button className="pd-icon" aria-label={t('common.settings')} onClick={() => c.open('settings')}>
          <Settings />
        </button>
      </header>
      {s ? (
        <MatchScreen c={c} s={s} key={gameId(s)} />
      ) : c.config ? (
        <SetupScreen c={c} initial={c.config} />
      ) : (
        <Menu c={c} />
      )}
      {c.panel && <Panel key={c.panel} c={c} />}
    </div>
  )
}

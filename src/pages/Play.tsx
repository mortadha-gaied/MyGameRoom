import { HigherHistory, Range } from '../components/Higher'
import { t, Language, player } from '../i18n'
import { useState } from 'react'
import {
  ArrowLeft,
  CircleHelp,
  Eye,
  EyeOff,
  ShieldCheck,
  Swords,
  Trophy,
  Handshake,
  ShieldAlert,
  HeartCrack,
} from 'lucide-react'
import type { Controller } from '../hooks/useGame'
import type { Game } from '../types/game'
import { History } from '../components/Feedback'
import { Keypad } from '../components/Keypad'
import { Pixel } from '../assets/Pixel'
import { Lobby } from './Lobby'

const rival = (g: Game) =>
  g.mode === 'ai' ? t('common.computer', { level: t('common.' + g.difficulty) }) : player(g.rival)
function Secret({ value }: { value: string }) {
  const [show, toggle] = useState(false)
  return (
    <button
      className="secret"
      aria-label={show ? t('numbers.hide') : t('numbers.show')}
      onClick={() => toggle(!show)}
    >
      <span>{t('numbers.mine')}</span>
      <b dir="ltr">{show ? value : '•'.repeat(value.length)}</b>
      {show ? <EyeOff size={16} /> : <Eye size={16} />}
    </button>
  )
}

function Results({ g, c }: { g: Game; c: Controller }) {
  const win = g.result === 'win',
    draw = g.result === 'draw',
    invalid = g.result === 'invalid'
  const local = g.mode === 'local',
    network = g.mode === 'online',
    solo = g.mode === 'solo'
  const title = invalid
    ? t('results.invalid')
    : draw
      ? t('results.draw')
      : local
        ? t('results.winner', { name: player(win ? g.name : g.rival) })
        : win
          ? solo
            ? t(g.higher ? 'higherOrLower.solved' : 'results.solved')
            : t('results.win')
          : t('results.loss')
  const elapsed = Math.max(0, Math.floor(((g.ended ?? 0) - (g.started ?? 0)) / 1000))
  const Icon = invalid ? ShieldAlert : draw ? Handshake : win || local ? Trophy : HeartCrack
  return (
    <div className="stack text-center results" aria-live="polite">
      <div className={'result-icon ' + (invalid ? '' : win || local || draw ? 'won' : 'lost')}>
        <Icon size={44} />
        {!invalid &&
          Array.from({ length: 12 }, (_, i) => (
            <i key={i} style={{ transform: 'rotate(' + i * 30 + 'deg) translateY(-40px)' }} />
          ))}
      </div>
      <h2>{title}</h2>
      {invalid ? (
        <p>{t('results.failed')}</p>
      ) : (
        <>
          <p>
            {t('results.rounds', { count: g.rounds.length })}
            {network && (
              <span className="verified">
                <ShieldCheck size={16} />
                {t('results.verified')}
              </span>
            )}
          </p>
          {g.higher && (
            <>
              {!draw && !solo && !local && (
                <h3>{t('results.winner', { name: win ? player(g.name) : rival(g) })}</h3>
              )}
              <p>
                {t('statistics.duration')}{' '}
                <b dir="ltr">
                  {t('common.time', {
                    minutes: Math.floor(elapsed / 60),
                    seconds: String(elapsed % 60).padStart(2, '0'),
                  })}
                </b>
              </p>
              <p>
                {t('higherOrLower.personal', {
                  wins: c.stats.wins,
                  losses: c.stats.losses,
                  draws: c.stats.draws,
                })}
              </p>
            </>
          )}
          <div className="flex gap-3">
            {!solo && (
              <div className="inset flex-1 min-w-0">
                <div className="truncate">{local ? player(g.name) : t('numbers.yours')}</div>
                <b dir="ltr">{g.secret}</b>
              </div>
            )}
            <div className="inset flex-1 min-w-0">
              <div className="truncate">{solo ? t('numbers.secret') : rival(g)}</div>
              <b dir="ltr">{g.otherSecret}</b>
            </div>
          </div>
        </>
      )}
      {g.higher ? (
        <HigherHistory g={g} />
      ) : (
        g.rounds.length > 0 && <History rounds={g.rounds} seat={0} solo={solo} rival={rival(g)} />
      )}
      {network && c.status.link !== 'connected' ? (
        <>
          <p>{c.status.link === 'left' ? t('connection.leave') : t('connection.lost')}</p>
          {c.status.link !== 'left' && (
            <button className="choice" onClick={c.retry}>
              {t('connection.retry')}
            </button>
          )}
          <button className="primary" onClick={() => c.startRoom()}>
            {t('lobby.another')}
          </button>
        </>
      ) : (
        !invalid && (
          <button className="primary" disabled={network && g.again} onClick={c.again}>
            {network
              ? g.again
                ? t('results.await')
                : g.requested
                  ? t('results.accept')
                  : t('results.request')
              : solo
                ? t('results.again')
                : t('results.rematch')}
          </button>
        )
      )}
      <button className="quiet" onClick={c.home}>
        {t(g.higher ? 'common.lobby' : 'common.back')}
      </button>
      {g.higher && (
        <a className="quiet" href={import.meta.env.BASE_URL} onClick={c.home}>
          {t('higherOrLower.chooseGame')}
        </a>
      )}
    </div>
  )
}

export function Play({ g, c }: { g: Game; c: Controller }) {
  const network = g.mode === 'online',
    solo = g.mode === 'solo',
    local = g.mode === 'local'
  const me = player(g.seat ? g.rival : g.name),
    them = g.seat ? player(g.name) : rival(g)
  const mine = g.seat ? g.otherSecret : g.secret
  const secret = !solo && !mine
  const waiting = network && (g.verifying || (g.hash && !g.otherHash) || !!g.pending)
  const lobby = network && (!c.online || c.status.link !== 'connected') && !g.result
  const exit = () => (g.result || (network && !g.remote) ? c.home() : c.open('leave'))
  const key = [g.id, g.seat, g.rounds.length, secret].join('-')
  return (
    <main className="play-wrap">
      <div className="card play">
        <div className="game-bar flex justify-between items-center">
          <button className="close" aria-label={t('common.leave')} onClick={exit}>
            <ArrowLeft />
          </button>
          <div className="flex items-center gap-2">
            {network ? (
              <>
                <span className={'pulse ' + (lobby ? 'paused' : '')} />
                {c.status.link === 'connected'
                  ? t('connection.connected')
                  : c.status.link === 'waiting'
                    ? t('lobby.open')
                    : t('lobby.online')}
              </>
            ) : solo ? (
              t('numbers.practice')
            ) : local ? (
              t('common.local')
            ) : (
              t('common.ai')
            )}
          </div>
          <Language />
          <button className="close" aria-label={t('common.help')} onClick={() => c.open('help')}>
            <CircleHelp />
          </button>
        </div>
        {lobby ? (
          <Lobby game={g} c={c} />
        ) : g.result ? (
          <Results g={g} c={c} />
        ) : network && g.higher && !g.configured ? (
          <p role="status">{t('higherOrLower.waiting')}</p>
        ) : g.pass ? (
          <div className="stack text-center items-center">
            <Pixel name="pair" size={72} />
            <h2>{t('common.pass', { name: me })}</h2>
            <p>{t(secret ? 'numbers.secretNext' : 'numbers.guessNext')}</p>
            <button className="primary w-full" onClick={c.ready}>
              {t('common.ready')}
            </button>
          </div>
        ) : (
          <>
            {!solo && (
              <div className="players">
                <span className="truncate">{me}</span>
                <Swords size={17} />
                <span className="truncate">{them}</span>
              </div>
            )}
            <div className={'round-title ' + (secret || solo ? 'justify-center' : 'justify-between')}>
              <h2>
                {secret
                  ? t('numbers.choose')
                  : t('numbers.round', { round: g.rounds.length + (network && g.verifying ? 0 : 1) })}
              </h2>
              {!secret && !solo && <Secret key={key} value={mine} />}
            </div>
            {secret ? (
              <>
                <p className="text-center text-sm mb-3">{t('numbers.private')}</p>
                {g.higher && (
                  <>
                    <Range rules={g.higher} />
                    {network && (
                      <p className="text-center text-xs mb-2">
                        {t(g.higher.assist ? 'higherOrLower.assistOn' : 'higherOrLower.assistOff')}
                      </p>
                    )}
                  </>
                )}
              </>
            ) : g.higher ? (
              <HigherHistory g={g} />
            ) : (
              <History rounds={g.rounds} seat={g.seat} solo={solo} rival={them} />
            )}
            {waiting && network ? (
              <div className="stack items-center text-center wait-box" role="status">
                <div className="spinner" />
                <h3>
                  {g.verifying
                    ? t('numbers.verify')
                    : g.pending
                      ? t('numbers.locked')
                      : t('numbers.ready')}
                </h3>
                {!g.verifying && <p>{t('common.waiting', { name: them })}</p>}
              </div>
            ) : (
              <>
                {network && (secret ? g.otherHash : g.otherLocked) && (
                  <p className="text-center text-sm verified">
                    {t('numbers.rivalReady', { name: them })}
                  </p>
                )}
                <Keypad
                  rules={g.higher}
                  key={key}
                  secret={secret}
                  submit={c.submit}
                  paused={!!c.panel}
                />
              </>
            )}
          </>
        )}
      </div>
    </main>
  )
}

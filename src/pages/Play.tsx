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

function Secret({ value }: { value: string }) {
  const [show, toggle] = useState(false)
  return (
    <button
      className="secret"
      aria-label={show ? 'Hide my secret' : 'Show my secret'}
      onClick={() => toggle(!show)}
    >
      <span>My secret</span>
      <b>{show ? value : '••••'}</b>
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
    ? 'Invalid match'
    : draw
      ? 'It’s a draw!'
      : local
        ? (win ? g.name : g.rival) + ' wins!'
        : win
          ? solo
            ? 'Code cracked!'
            : 'You win!'
          : 'You lost'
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
        <p>A move, secret or previous clue failed verification. This match won’t count.</p>
      ) : (
        <>
          <p>
            {g.rounds.length} round{g.rounds.length === 1 ? '' : 's'}
            {network && (
              <span className="verified">
                <ShieldCheck size={16} />
                Secrets and clues verified
              </span>
            )}
          </p>
          <div className="flex gap-3">
            {!solo && (
              <div className="inset flex-1 min-w-0">
                <div className="truncate">{local ? g.name : 'Your secret'}</div>
                <b>{g.secret}</b>
              </div>
            )}
            <div className="inset flex-1 min-w-0">
              <div className="truncate">{solo ? 'Secret' : g.rival}</div>
              <b>{g.otherSecret}</b>
            </div>
          </div>
        </>
      )}
      {g.rounds.length > 0 && <History rounds={g.rounds} seat={0} solo={solo} rival={g.rival} />}
      {network && c.status.link !== 'connected' ? (
        <>
          <p>{c.status.link === 'left' ? 'Your opponent left.' : 'Room disconnected.'}</p>
          {c.status.link !== 'left' && (
            <button className="choice" onClick={c.retry}>
              Reconnect
            </button>
          )}
          <button className="primary" onClick={() => c.startRoom()}>
            Create new room
          </button>
        </>
      ) : (
        !invalid && (
          <button className="primary" disabled={network && g.again} onClick={c.again}>
            {network
              ? g.again
                ? 'Waiting for opponent…'
                : g.requested
                  ? 'Accept rematch'
                  : 'Request rematch'
              : solo
                ? 'Play again'
                : 'Rematch'}
          </button>
        )
      )}
      <button className="quiet" onClick={c.home}>
        Back home
      </button>
    </div>
  )
}

export function Play({ g, c }: { g: Game; c: Controller }) {
  const network = g.mode === 'online',
    solo = g.mode === 'solo',
    local = g.mode === 'local'
  const me = g.seat ? g.rival : g.name,
    them = g.seat ? g.name : g.rival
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
          <button className="close" aria-label="Leave" onClick={exit}>
            <ArrowLeft />
          </button>
          <div className="flex items-center gap-2">
            {network ? (
              <>
                <span className={'pulse ' + (lobby ? 'paused' : '')} />
                {c.status.link === 'connected'
                  ? 'Connected'
                  : c.status.link === 'waiting'
                    ? 'Room open'
                    : 'Online room'}
              </>
            ) : solo ? (
              'Solo practice'
            ) : local ? (
              'Local 2P'
            ) : (
              'Play vs AI'
            )}
          </div>
          <button className="close" aria-label="How to Play" onClick={() => c.open('help')}>
            <CircleHelp />
          </button>
        </div>
        {lobby ? (
          <Lobby game={g} c={c} />
        ) : g.result ? (
          <Results g={g} c={c} />
        ) : g.pass ? (
          <div className="stack text-center items-center">
            <Pixel name="pair" size={72} />
            <h2>Pass to {me}</h2>
            <p>Keep the screen private. {secret ? 'Choose your secret next.' : 'Your guess is next.'}</p>
            <button className="primary w-full" onClick={c.ready}>
              I’m ready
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
                  ? 'Choose your secret'
                  : 'Round ' + (g.rounds.length + (network && g.verifying ? 0 : 1))}
              </h2>
              {!secret && !solo && <Secret key={key} value={mine} />}
            </div>
            {secret ? (
              <p className="text-center text-sm mb-3">Only you can see it. Lock it in to start.</p>
            ) : (
              <History rounds={g.rounds} seat={g.seat} solo={solo} rival={them} />
            )}
            {waiting && network ? (
              <div className="stack items-center text-center wait-box" role="status">
                <div className="spinner" />
                <h3>
                  {g.verifying ? 'Verifying match…' : g.pending ? 'Guess locked' : 'Secret locked'}
                </h3>
                {!g.verifying && <p>Waiting for {them}…</p>}
              </div>
            ) : (
              <>
                {network && (secret ? g.otherHash : g.otherLocked) && (
                  <p className="text-center text-sm verified">{them} locked in</p>
                )}
                <Keypad key={key} secret={secret} submit={c.submit} paused={!!c.panel} />
              </>
            )}
          </>
        )}
      </div>
    </main>
  )
}

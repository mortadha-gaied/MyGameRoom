import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { Check, Copy, Link2, Share2, WifiOff } from 'lucide-react'
import type { Controller } from '../hooks/useGame'
import type { Network } from '../types/game'

export function Lobby({ game, c }: { game: Network; c: Controller }) {
  const [copied, setCopied] = useState('')
  const [manual, setManual] = useState('')
  const url = new URL(location.pathname, location.origin)
  url.searchParams.set('room', game.code)
  const invite = url.href
  const { link, reason } = c.status
  const waiting = link === 'waiting' && c.online
  const issue = ['error', 'left', 'retrying'].includes(link) || !c.online
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(value)
      window.setTimeout(() => setCopied(''), 1800)
    } catch {
      setManual(value)
    }
  }
  async function share() {
    if (!navigator.share) return copy(invite)
    try {
      await navigator.share({
        title: 'Digit Duel',
        text: 'Join my Digit Duel room ' + game.code,
        url: invite,
      })
    } catch (e) {
      if (!(e instanceof Error && e.name === 'AbortError')) void copy(invite)
    }
  }
  return (
    <div className="stack text-center items-center" aria-live="polite">
      {waiting ? (
        <>
          <span className="eyebrow">
            <span className="pulse" />
            Waiting for opponent
          </span>
          <h2>Invite a friend</h2>
          <p>Scan the QR code or share your room code.</p>
          <QRCodeSVG
            value={invite}
            size={166}
            marginSize={3}
            level="M"
            title="Room invitation QR code"
            className="rounded-xl"
          />
          <button className="room-code" onClick={() => copy(game.code)} aria-label="Copy room code">
            <strong>{game.code}</strong>
            {copied === game.code ? <Check /> : <Copy />}
          </button>
          <div className="flex w-full gap-3">
            <button className="choice flex-1" onClick={() => copy(invite)}>
              <Link2 size={18} />
              {copied === invite ? 'Copied!' : 'Copy link'}
            </button>
            <button className="primary flex-1" onClick={share}>
              <Share2 size={17} />
              Share
            </button>
          </div>
          {manual && (
            <input
              aria-label="Copy invitation"
              readOnly
              onFocus={(e) => e.target.select()}
              value={manual}
            />
          )}
        </>
      ) : issue ? (
        <>
          <WifiOff className="mx-auto" size={40} />
          <h2>
            {!c.online
              ? 'You’re offline'
              : link === 'retrying'
                ? 'Reconnecting…'
                : link === 'left'
                  ? 'Opponent left'
                  : 'Connection issue'}
          </h2>
          <p>
            {!c.online
              ? 'Online rooms need internet access. Solo, AI and local play are available offline.'
              : reason}
          </p>
          {link !== 'left' && (
            <>
              <p className="text-sm">
                Keep the game open on both devices. If a direct connection fails, try switching between
                Wi-Fi and mobile data or disabling a VPN.
              </p>
              <button className="primary w-full" disabled={!c.online} onClick={c.retry}>
                Retry connection
              </button>
            </>
          )}
          <button className="choice w-full" disabled={!c.online} onClick={() => c.startRoom()}>
            Create new room
          </button>
        </>
      ) : (
        <>
          <div className="spinner" />
          <h2>
            {game.remote
              ? 'Restoring match…'
              : game.role === 'host'
                ? 'Creating room…'
                : 'Joining room…'}
          </h2>
          <p>Connecting to room {game.code}</p>
        </>
      )}
      <button className="quiet" onClick={c.home}>
        {game.remote ? 'Abandon match' : 'Back home'}
      </button>
    </div>
  )
}

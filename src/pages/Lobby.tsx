import { Range } from '../components/Higher'
import { t } from '../i18n'
import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { Check, Copy, Link2, Share2, WifiOff } from 'lucide-react'
import type { Controller } from '../hooks/useGame'
import type { Network } from '../types/game'
import { invitationURL } from '../utils/invitation'

type LobbyState = Pick<Network, 'code' | 'higher' | 'remote' | 'role'>
type LobbyActions = Pick<Controller, 'online' | 'status' | 'retry' | 'home'> & { startRoom: () => void }
export function Lobby({
  game,
  c,
  gameId,
}: {
  game: LobbyState
  c: LobbyActions
  gameId?: 'four' | 'lava' | 'penalty'
}) {
  const route = gameId ?? (game.higher ? 'higher' : 'digit')
  const [copied, setCopied] = useState('')
  const [manual, setManual] = useState('')
  const invite = invitationURL(location.href, game.code) + (route === 'digit' ? '' : '&game=' + route)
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
        title: t('home.' + route),
        text: t('lobby.message', {
          game: t('home.' + route),
          code: game.code,
        }),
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
            {t('common.opponent')}
          </span>
          <h2>{t('lobby.invite')}</h2>
          <p>{t('lobby.scan')}</p>
          {game.higher && <Range rules={game.higher} />}
          <QRCodeSVG
            value={invite}
            size={166}
            marginSize={3}
            level="M"
            title={t('lobby.qr')}
            className="rounded-xl"
          />
          <button className="room-code" onClick={() => copy(game.code)} aria-label={t('lobby.copy')}>
            <strong dir="ltr">{game.code}</strong>
            {copied === game.code ? <Check /> : <Copy />}
          </button>
          <div className="flex w-full gap-3">
            <button className="choice flex-1" onClick={() => copy(invite)}>
              <Link2 size={18} />
              {copied === invite ? t('lobby.copied') : t('lobby.link')}
            </button>
            <button className="primary flex-1" onClick={share}>
              <Share2 size={17} />
              {t('lobby.share')}
            </button>
          </div>
          {manual && (
            <input
              aria-label={t('lobby.copyInvite')}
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
              ? t('connection.offline')
              : link === 'retrying'
                ? t('connection.retrying')
                : link === 'left'
                  ? t('connection.left')
                  : t('connection.error')}
          </h2>
          <p>{!c.online ? t('connection.fallback') : t('connection.' + reason)}</p>
          {link !== 'left' && (
            <>
              <p className="text-sm">{t('connection.tips')}</p>
              <button className="primary w-full" disabled={!c.online} onClick={c.retry}>
                {t('connection.retry')}
              </button>
            </>
          )}
          <button className="choice w-full" disabled={!c.online} onClick={() => c.startRoom()}>
            {t('lobby.another')}
          </button>
        </>
      ) : (
        <>
          <div className="spinner" />
          <h2>
            {game.remote
              ? t('lobby.restoring')
              : game.role === 'host'
                ? t('lobby.creating')
                : t('lobby.joining')}
          </h2>
          <p>{t('lobby.connecting', { code: game.code })}</p>
        </>
      )}
      <button className="quiet" onClick={c.home}>
        {game.remote ? t('lobby.abandon') : t('common.back')}
      </button>
    </div>
  )
}

import { t, Language, player } from '../i18n'
import { useEffect, useRef, useState } from 'react'
import {
  X,
  Check,
  Sun,
  Moon,
  Smartphone,
  Download,
  Pencil,
  ChevronRight,
  ChartNoAxesColumn,
} from 'lucide-react'
import type { Controller, Panel as PanelName } from '../hooks/useGame'
import { validCode } from '../multiplayer/protocol'
import { pastedCode } from '../utils/invitation'
import { Feedback, Legend } from './Feedback'
import { Pixel } from '../assets/Pixel'
import type { Difficulty } from '../game/ai'

const titles = {
  profile: 'settings.profile',
  join: 'lobby.join',
  help: 'common.help',
  stats: 'statistics.title',
  settings: 'common.settings',
  ai: 'common.ai',
  local: 'common.local',
  leave: 'results.exit',
  install: 'settings.installTitle',
}
export function Panel({ c, panel }: { c: Controller; panel: NonNullable<PanelName> }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [code, setCode] = useState(c.invitation || '')
  const [name, setName] = useState(c.prefs.name)
  const [second, setSecond] = useState('')
  const [level, setLevel] = useState<Difficulty>('Medium')
  const close = () => c.open(null)
  const dark = c.prefs.theme === 'dark'
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  const { wins, losses, draws, winningRounds, best, streak } = c.stats
  const total = wins + losses + draws
  const nickname = (
    <label>
      {t('common.optional')}
      <input
        placeholder={t(panel === 'join' ? 'common.p2' : 'common.p1')}
        maxLength={18}
        autoComplete="off"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
    </label>
  )
  return (
    <dialog
      ref={ref}
      aria-labelledby="panelTitle"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="card panel stack">
        <div className="flex items-center justify-between gap-2">
          <h2 id="panelTitle">{t(titles[panel])}</h2>
          <button aria-label={t('common.close')} className="close" onClick={close}>
            <X />
          </button>
        </div>
        {panel === 'help' && c.higher && (
          <>
            <p>{t('higherOrLower.help')}</p>
            <p>{t('numbers.how')}</p>
            <p>{t('higherOrLower.clues')}</p>
            <p>{t('higherOrLower.guide')}</p>
            <button className="primary" onClick={close}>
              {t('common.ack')}
            </button>
          </>
        )}
        {panel === 'help' && !c.higher && (
          <>
            <p>{t('digitDuel.rules')}</p>
            <p>{t('numbers.how')}</p>
            <div className="inset stack">
              <div className="flex justify-between">
                <span>{t('numbers.secret')}</span>
                <strong className="tracking-widest" dir="ltr">
                  {t('digitDuel.exampleSecret')}
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span>{t('numbers.guess')}</span>
                <strong className="tracking-widest" dir="ltr">
                  {t('digitDuel.exampleGuess')}
                </strong>
                <Feedback value={{ exact: 1, misplaced: 2 }} />
              </div>
              <Legend />
            </div>
            <p>{t('digitDuel.example')}</p>
            <p>{t('digitDuel.solve')}</p>
            <button className="primary" onClick={close}>
              {t('common.ack')}
            </button>
          </>
        )}
        {panel === 'profile' && (
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              c.configure({ name: name.trim() })
              close()
            }}
          >
            <div className="mx-auto">
              <Pixel name="cat" size={62} />
            </div>
            {nickname}
            <button className="primary">{t('settings.save')}</button>
          </form>
        )}
        {panel === 'join' && (
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              if (validCode(code) && c.online) {
                c.configure({ name: name.trim() })
                c.startRoom(code, name)
              }
            }}
          >
            <label>
              {t('lobby.code')}
              <input
                dir="ltr"
                className="code"
                value={code}
                maxLength={6}
                placeholder={t('lobby.example')}
                autoComplete="off"
                spellCheck={false}
                autoCapitalize="characters"
                onPaste={(e) => {
                  const room = pastedCode(e.clipboardData.getData('text'))
                  if (room) {
                    e.preventDefault()
                    setCode(room)
                  }
                }}
                onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
              />
            </label>
            {code && !validCode(code) && <p className="hint">{t('lobby.invalid')}</p>}
            {nickname}
            {!c.online && <p>{t('lobby.needNet')}</p>}
            <button disabled={!c.online || !validCode(code)} className="primary">
              {t('lobby.join')}
            </button>
          </form>
        )}
        {panel === 'ai' && (
          <>
            <div className="mx-auto">
              <Pixel name="bot" size={58} />
            </div>
            <p>{t('numbers.level')}</p>
            <div className="flex gap-2">
              {(['Easy', 'Medium', 'Hard'] as const).map((l) => (
                <button
                  key={l}
                  className="choice flex-1"
                  aria-pressed={level === l}
                  onClick={() => setLevel(l)}
                >
                  {t('common.' + l)}
                </button>
              ))}
            </div>
            <button className="primary" onClick={() => c.start('ai', level)}>
              {t('common.start')}
            </button>
          </>
        )}
        {panel === 'local' && (
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              c.configure({ name: name.trim() })
              c.start('local', undefined, second.trim() || 'Player 2', name.trim() || 'Player 1')
            }}
          >
            <p>{t('numbers.pass')}</p>
            <label>
              {t('common.p1')}
              <input
                placeholder={t('common.p1')}
                value={name}
                maxLength={18}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label>
              {t('common.p2')}
              <input
                placeholder={t('common.p2')}
                value={second}
                maxLength={18}
                onChange={(e) => setSecond(e.target.value)}
              />
            </label>
            <button className="primary">{t('common.start')}</button>
          </form>
        )}
        {panel === 'stats' && (
          <>
            <div className="grid grid-cols-2 gap-2">
              {[
                [t('statistics.games'), total],
                [
                  t('statistics.rate'),
                  t('common.percent', { value: Math.round((100 * wins) / (total || 1)) }),
                ],
                [t('statistics.wins'), wins],
                [t('statistics.losses'), losses],
                [t('statistics.draws'), draws],
                [t('statistics.streak'), streak],
                [t('statistics.average'), wins ? (winningRounds / wins).toFixed(1) : t('common.empty')],
                [t('statistics.best'), best ? t('results.rounds', { count: best }) : t('common.empty')],
              ].map(([key, value]) => (
                <div className="stat inset" key={key}>
                  <small>{key}</small>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>
            <p className="text-sm">{t('statistics.note')}</p>
          </>
        )}
        {panel === 'settings' && (
          <div className="stack">
            <Language full />
            <button className="setting" onClick={() => c.open('profile')}>
              <Pencil />
              {t('common.name')}
              <span className="truncate">{player(c.name)}</span>
              <ChevronRight />
            </button>
            <button className="setting" onClick={() => c.configure({ theme: dark ? 'light' : 'dark' })}>
              {dark ? <Moon /> : <Sun />}
              {t('settings.theme')}
              <span>{dark ? t('settings.dark') : t('settings.light')}</span>
            </button>
            <button
              className="setting"
              aria-pressed={c.prefs.vibrate}
              onClick={() => c.configure({ vibrate: !c.prefs.vibrate })}
            >
              <Smartphone />
              {t('settings.vibrate')}
              <span>{c.prefs.vibrate ? t('common.on') : t('common.off')}</span>
            </button>
            <button className="setting" onClick={() => c.open('stats')}>
              <ChartNoAxesColumn />
              {t('statistics.title')}
              <span />
              <ChevronRight />
            </button>
            <button className="setting" onClick={() => c.open('install')}>
              <Download />
              {t('settings.install')}
              <span />
              <ChevronRight />
            </button>
            <p className="text-sm">{t('settings.vibrationNote')}</p>
          </div>
        )}
        {panel === 'install' && (
          <>
            <p>{t('settings.cache')}</p>
            <p>
              <strong>{t('settings.apple')}</strong>
              <br />
              {t('settings.safari')}
            </p>
            <p>
              <strong>{t('settings.android')}</strong>
              <br />
              {t('settings.chrome')}
            </p>
            <button className="primary" onClick={close}>
              {t('common.ack')}
            </button>
          </>
        )}
        {panel === 'leave' && (
          <>
            <p>{t('results.exitNote')}</p>
            <button className="primary" onClick={close}>
              <Check size={18} />
              {t('results.keep')}
            </button>
            <button className="quiet" onClick={c.home}>
              {t('results.leave')}
            </button>
          </>
        )}
      </div>
    </dialog>
  )
}

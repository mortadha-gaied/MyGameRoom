import { t, Language } from './i18n'
import { useRef, useState } from 'react'
import { Sun, Moon, Pencil, Play, X, UsersRound } from 'lucide-react'
import { FourArt } from './four/Art'
import { Pixel } from './assets/Pixel'
import { load, save, defaults } from './services/storage'

const games = [
  { id: 'digit', art: 'duel' },
  { id: 'fleet', art: 'fleet' },
  { id: 'higher', art: 'higher' },
  { id: 'four', art: 'four' },
  { id: 'lava', art: 'lava' },
  { id: 'penalty', art: 'penalty' },
]
export function Brand() {
  return (
    <div className="brand">
      <svg viewBox="0 0 36 29" width={40} aria-hidden="true" shapeRendering="crispEdges">
        <path
          fill="#8e70ff"
          d="M6 3h7v2h10V3h7v3h3v6h2v12h-3v3h-6v-3h-3v-3H13v3h-3v3H4v-3H1V12h2V6h3z"
        />
        <path fill="#c6b9ff" d="M6 3h7v2h10V3h7v3h-7v2H13V6H6zM3 6h3v6H3z" />
        <path fill="#211847" d="M9 9h3v3h3v3h-3v3H9v-3H6v-3h3z" />
        <path fill="#fff" d="M22 14h4v4h-4z" />
        <path fill="#ffdd62" d="M27 9h4v4h-4z" />
      </svg>
      {t('home.title')}
    </div>
  )
}
export function Hub() {
  const [prefs, set] = useState(() => load('prefs', defaults))
  const ref = useRef<HTMLDialogElement>(null)
  const dark = prefs.theme === 'dark'
  const change = (next: typeof prefs) => {
    save('prefs', next)
    set(next)
  }
  return (
    <div className={'app hub ' + prefs.theme}>
      <div className="hub-stars" aria-hidden="true">
        {Array.from({ length: 80 }, (_, i) => (
          <i
            key={i}
            style={{
              top: ((i * 17.33) % 99) + '%',
              left: ((i * i * 9.3 + i * 16.7) % 99) + '%',
              animationDelay: -(i % 7) * 0.54 + 's',
            }}
          />
        ))}
      </div>
      <header className="hub-nav">
        <Brand />
        <div className="flex items-center gap-3">
          <Language />
          <button
            className="tool"
            aria-label={dark ? t('settings.lightTheme') : t('settings.darkTheme')}
            onClick={() => change({ ...prefs, theme: dark ? 'light' : 'dark' })}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          <button
            className="tool profile"
            aria-label={t('settings.edit')}
            onClick={() => ref.current?.showModal()}
          >
            <Pixel name="cat" size={29} />
            <span className="truncate">{prefs.name || t('common.p1')}</span>
            <Pencil size={14} />
          </button>
        </div>
      </header>
      <main className="library">
        <h1>
          <i />
          {t('home.choose')}
          <i />
        </h1>
        <div className="covers">
          {games.map((g) => (
            <a
              className={'cover ' + g.art + '-cover'}
              href={'?game=' + g.id}
              key={g.id}
              aria-label={t('home.open', { game: t('home.' + g.id) })}
            >
              <div className="cover-art">
                {g.id === 'four' ? (
                  <FourArt />
                ) : (
                  <img src={import.meta.env.BASE_URL + g.art + '.webp'} alt="" />
                )}
              </div>
              <div className="cover-copy">
                <div className="cover-info">
                  <h2>{t('home.' + g.id)}</h2>
                  <p>{t('home.' + g.id + 'Intro')}</p>
                </div>
                <div className="cover-bottom">
                  <span>
                    <UsersRound size={17} />
                    {g.id === 'four' ? t('four.modes') : t('home.players')}
                  </span>
                  <strong>
                    <Play size={18} fill="currentColor" />
                    {t('home.play')}
                  </strong>
                </div>
              </div>
            </a>
          ))}
        </div>
      </main>
      <dialog ref={ref} aria-label={t('settings.edit')}>
        <form
          className="stack panel card"
          onSubmit={(e) => {
            e.preventDefault()
            change({ ...prefs, name: String(new FormData(e.currentTarget).get('player')).trim() })
            ref.current?.close()
          }}
        >
          <div className="flex items-center justify-between">
            <h2>{t('settings.profile')}</h2>
            <button
              type="button"
              aria-label={t('common.close')}
              className="close"
              onClick={() => ref.current?.close()}
            >
              <X />
            </button>
          </div>
          <label>
            {t('settings.player')}
            <input name="player" maxLength={18} defaultValue={prefs.name} placeholder={t('common.p1')} />
          </label>
          <button className="primary">{t('settings.save')}</button>
        </form>
      </dialog>
    </div>
  )
}

import { t, player, Language } from '../i18n'
import {
  ChevronRight,
  CircleHelp,
  Pencil,
  ChartNoAxesColumn,
  Settings,
  Sun,
  Moon,
  WifiOff,
  LayoutGrid,
} from 'lucide-react'
import type { Controller } from '../hooks/useGame'
import { HigherSetup } from '../components/Higher'
import { ArrowBigUpDash, ArrowBigDownDash } from 'lucide-react'
import { Pixel, Logo } from '../assets/Pixel'

export function Home({ c }: { c: Controller }) {
  const dark = c.prefs.theme === 'dark'
  return (
    <>
      <header className="home-bar">
        <button
          className="profile tool"
          onClick={() => c.open('profile')}
          aria-label={t('settings.editName', { name: player(c.name) })}
        >
          <Pixel name="cat" size={30} />
          <span className="truncate">{player(c.name)}</span>
          <Pencil size={14} />
        </button>
        <div className="flex tools">
          <Language />
          <a href="./" className="tool" aria-label={t('common.menu')} title={t('common.menu')}>
            <LayoutGrid />
          </a>
          <button
            className="tool"
            onClick={() => c.open('stats')}
            aria-label={t('statistics.access')}
            title={t('common.stats')}
          >
            <ChartNoAxesColumn strokeWidth={3} />
          </button>
          <button
            className="tool"
            onClick={() => c.configure({ theme: dark ? 'light' : 'dark' })}
            aria-label={dark ? t('settings.lightTheme') : t('settings.darkTheme')}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          <button className="tool" onClick={() => c.open('settings')} aria-label={t('common.settings')}>
            <Settings />
          </button>
        </div>
      </header>
      <main className="home">
        <div className="title-block">
          {c.higher ? (
            <h1 className="text-logo">
              <ArrowBigUpDash />
              {t('home.higher')}
              <ArrowBigDownDash />
            </h1>
          ) : (
            <Logo />
          )}
          <p className="tagline">{t(c.higher ? 'higherOrLower.tag' : 'digitDuel.tag')}</p>
        </div>
        <div className="menu">
          {c.higher && <HigherSetup c={c} />}
          {!c.online && (
            <div className="offline">
              <WifiOff size={16} />
              {t('connection.required')}
            </div>
          )}
          <button disabled={!c.online} className="main-action primary" onClick={() => c.startRoom()}>
            <Pixel name="swords" size={35} />
            {t('lobby.create')}
            <ChevronRight />
          </button>
          <button disabled={!c.online} className="main-action secondary" onClick={() => c.open('join')}>
            <Pixel name="door" size={34} />
            {t('lobby.join')}
            <ChevronRight />
          </button>
          <div className="modes grid grid-cols-3">
            <button onClick={() => c.open('ai')}>
              <Pixel name="bot" size={37} />
              {t('common.ai')}
            </button>
            <button onClick={() => c.start('solo')}>
              <Pixel name="target" size={39} />
              {t('common.solo')}
            </button>
            <button onClick={() => c.open('local')}>
              <Pixel name="pair" size={40} />
              {t('common.local')}
            </button>
          </div>
          <button className="how" onClick={() => c.open('help')}>
            <CircleHelp size={20} />
            {t('common.help')}
          </button>
        </div>
      </main>
    </>
  )
}

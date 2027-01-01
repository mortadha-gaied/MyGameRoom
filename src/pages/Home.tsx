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
import { Pixel, Logo } from '../assets/Pixel'

export function Home({ c }: { c: Controller }) {
  const dark = c.prefs.theme === 'dark'
  return (
    <>
      <header className="home-bar">
        <button
          className="profile tool"
          onClick={() => c.open('profile')}
          aria-label={'Edit nickname, ' + c.name}
        >
          <Pixel name="cat" size={30} />
          <span className="truncate">{c.name}</span>
          <Pencil size={14} />
        </button>
        <div className="flex tools">
          <a href="./" className="tool" aria-label="Game menu" title="Game menu">
            <LayoutGrid />
          </a>
          <button
            className="tool"
            onClick={() => c.open('stats')}
            aria-label="Personal statistics"
            title="Statistics"
          >
            <ChartNoAxesColumn strokeWidth={3} />
          </button>
          <button
            className="tool"
            onClick={() => c.configure({ theme: dark ? 'light' : 'dark' })}
            aria-label={dark ? 'Light theme' : 'Dark theme'}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          <button className="tool" onClick={() => c.open('settings')} aria-label="Settings">
            <Settings />
          </button>
        </div>
      </header>
      <main className="home">
        <div className="title-block">
          <Logo />
          <p className="tagline">4 digits. 2 players. 1 winner.</p>
        </div>
        <div className="menu">
          {!c.online && (
            <div className="offline">
              <WifiOff size={16} />
              Online rooms need internet access
            </div>
          )}
          <button disabled={!c.online} className="main-action primary" onClick={() => c.startRoom()}>
            <Pixel name="swords" size={35} />
            Create Room
            <ChevronRight />
          </button>
          <button disabled={!c.online} className="main-action secondary" onClick={() => c.open('join')}>
            <Pixel name="door" size={34} />
            Join Room
            <ChevronRight />
          </button>
          <div className="modes grid grid-cols-3">
            <button onClick={() => c.open('ai')}>
              <Pixel name="bot" size={37} />
              Play vs AI
            </button>
            <button onClick={() => c.start('solo')}>
              <Pixel name="target" size={39} />
              Solo
            </button>
            <button onClick={() => c.open('local')}>
              <Pixel name="pair" size={40} />
              Local 2P
            </button>
          </div>
          <button className="how" onClick={() => c.open('help')}>
            <CircleHelp size={20} />
            How to Play
          </button>
        </div>
      </main>
    </>
  )
}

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
  profile: 'Your nickname',
  join: 'Join Room',
  help: 'How to Play',
  stats: 'Personal stats',
  settings: 'Settings',
  ai: 'Play vs AI',
  local: 'Local 2P',
  leave: 'Leave game?',
  install: 'Install Digit Duel',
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
      Nickname <small>(optional)</small>
      <input
        placeholder={panel === 'join' ? 'Player 2' : 'Player 1'}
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
          <h2 id="panelTitle">{titles[panel]}</h2>
          <button aria-label="Close" className="close" onClick={close}>
            <X />
          </button>
        </div>
        {panel === 'help' && (
          <>
            <p>
              Choose a secret of four different digits. The first digit must be 1–9. Once locked, your
              secret stays the same.
            </p>
            <p>Guess your rival’s secret. Both guesses stay hidden until both players lock in.</p>
            <div className="inset stack">
              <div className="flex justify-between">
                <span>Secret</span>
                <strong className="tracking-widest">5831</strong>
              </div>
              <div className="flex items-center justify-between">
                <span>Guess</span>
                <strong className="tracking-widest">1537</strong>
                <Feedback value={{ exact: 1, misplaced: 2 }} />
              </div>
              <Legend />
            </div>
            <p>
              One digit is in the right place, two belong elsewhere, and one is absent. Dots are grouped
              by color and never point to individual digits.
            </p>
            <p>
              Get four exact matches to win. If both players solve it in the same round, it’s a draw.
            </p>
            <button className="primary" onClick={close}>
              Got it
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
            <button className="primary">Save nickname</button>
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
              Room code
              <input
                className="code"
                value={code}
                maxLength={6}
                placeholder="K7M4P2"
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
            {code && !validCode(code) && (
              <p className="hint">Use 6 letters or digits, excluding I, O, 0 and 1.</p>
            )}
            {nickname}
            {!c.online && <p>Connect to the internet to join a room.</p>}
            <button disabled={!c.online || !validCode(code)} className="primary">
              Join Room
            </button>
          </form>
        )}
        {panel === 'ai' && (
          <>
            <div className="mx-auto">
              <Pixel name="bot" size={58} />
            </div>
            <p>Pick a difficulty and race the computer to crack the code.</p>
            <div className="flex gap-2">
              {(['Easy', 'Medium', 'Hard'] as const).map((l) => (
                <button
                  key={l}
                  className="choice flex-1"
                  aria-pressed={level === l}
                  onClick={() => setLevel(l)}
                >
                  {l}
                </button>
              ))}
            </div>
            <button className="primary" onClick={() => c.start('ai', level)}>
              Start game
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
            <p>Pass one device between players. Keep each secret and guess private.</p>
            <label>
              Player 1
              <input
                placeholder="Player 1"
                value={name}
                maxLength={18}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label>
              Player 2
              <input
                placeholder="Player 2"
                value={second}
                maxLength={18}
                onChange={(e) => setSecond(e.target.value)}
              />
            </label>
            <button className="primary">Start game</button>
          </form>
        )}
        {panel === 'stats' && (
          <>
            <div className="grid grid-cols-2 gap-2">
              {[
                ['Matches', total],
                ['Win rate', Math.round((100 * wins) / (total || 1)) + '%'],
                ['Wins', wins],
                ['Losses', losses],
                ['Draws', draws],
                ['Win streak', streak],
                ['Avg. rounds to win', wins ? (winningRounds / wins).toFixed(1) : '—'],
                ['Best win', best ? best + ' round' + (best === 1 ? '' : 's') : '—'],
              ].map(([key, value]) => (
                <div className="stat inset" key={key}>
                  <small>{key}</small>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>
            <p className="text-sm">Completed games on this browser. Local matches count for Player 1.</p>
          </>
        )}
        {panel === 'settings' && (
          <div className="stack">
            <button className="setting" onClick={() => c.open('profile')}>
              <Pencil />
              Nickname<span className="truncate">{c.name}</span>
              <ChevronRight />
            </button>
            <button className="setting" onClick={() => c.configure({ theme: dark ? 'light' : 'dark' })}>
              {dark ? <Moon /> : <Sun />}Theme<span>{dark ? 'Dark' : 'Light'}</span>
            </button>
            <button
              className="setting"
              aria-pressed={c.prefs.vibrate}
              onClick={() => c.configure({ vibrate: !c.prefs.vibrate })}
            >
              <Smartphone />
              Vibration<span>{c.prefs.vibrate ? 'On' : 'Off'}</span>
            </button>
            <button className="setting" onClick={() => c.open('stats')}>
              <ChartNoAxesColumn />
              Personal stats
              <span />
              <ChevronRight />
            </button>
            <button className="setting" onClick={() => c.open('install')}>
              <Download />
              Install game
              <span />
              <ChevronRight />
            </button>
            <p className="text-sm">Vibration works on supported devices.</p>
          </div>
        )}
        {panel === 'install' && (
          <>
            <p>Open the game online once to save the offline modes.</p>
            <p>
              <strong>iPhone or iPad</strong>
              <br />
              In Safari, tap Share, then Add to Home Screen.
            </p>
            <p>
              <strong>Android</strong>
              <br />
              In Chrome, open the menu and select Install app or Add to Home screen.
            </p>
            <button className="primary" onClick={close}>
              Got it
            </button>
          </>
        )}
        {panel === 'leave' && (
          <>
            <p>This ends the current game. Your unfinished match won’t count in your statistics.</p>
            <button className="primary" onClick={close}>
              <Check size={18} />
              Keep playing
            </button>
            <button className="quiet" onClick={c.home}>
              Leave game
            </button>
          </>
        )}
      </div>
    </dialog>
  )
}

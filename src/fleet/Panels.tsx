import { useRef, useEffect, useState, type ReactNode } from 'react'
import { X, ChevronDown, Check, Lock } from 'lucide-react'
import { type Controls, type Pane } from './useFleet'
import {
  defaults,
  ships,
  powers,
  labels,
  help,
  validRules,
  type Rules,
  type Difficulty,
  type Ability,
  type Power,
} from './rules'
import { accuracy, duration, favorite } from './stats'
import { pastedCode } from '../utils/invitation'
import { validCode } from '../multiplayer/protocol'

const headings = {
  ai: 'Play against AI',
  host: 'Create room',
  local: 'Local multiplayer',
  stats: 'Service record',
  settings: 'Settings',
  help: 'How to play',
  join: 'Join room',
  exit: 'Leave battle?',
}
function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: number
  options: number[]
  onChange: (n: number) => void
}) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {options.map((n) => (
          <option key={n} value={n}>
            {n === 0 && label === 'Turn timer'
              ? 'Off'
              : n === 0 && label === 'Uses'
                ? 'Unlimited'
                : label === 'Turn timer'
                  ? n + ' sec'
                  : n}
          </option>
        ))}
      </select>
    </label>
  )
}
const range = (n: number) => Array.from({ length: n + 1 }, (_, i) => i)
function Configure({ c, mode }: { c: Controls; mode: 'host' | 'ai' | 'local' }) {
  const [r, set] = useState(defaults)
  const [name, first] = useState(c.prefs.name)
  const [rival, second] = useState('')
  function patch(v: Partial<Rules>) {
    set({ ...r, ...v })
  }
  const ability = (k: Power, v: Partial<Ability>) =>
    patch({ abilities: { ...r.abilities, [k]: { ...r.abilities[k], ...v } } })
  return (
    <form
      className="fc-form"
      onSubmit={(e) => {
        e.preventDefault()
        if (!validRules(r)) return
        c.configure({ name: name.trim() })
        c.start(mode === 'host' ? 'online' : mode, r, '', rival.trim() || 'Player 2', name)
      }}
    >
      <div className="fc-fields">
        <label>
          {mode === 'local' ? 'Player 1' : 'Nickname (optional)'}
          <input
            placeholder="Player 1"
            value={name}
            maxLength={18}
            onChange={(e) => first(e.target.value)}
          />
        </label>
        {mode === 'local' && (
          <label>
            Player 2
            <input
              placeholder="Player 2"
              value={rival}
              maxLength={18}
              onChange={(e) => second(e.target.value)}
            />
          </label>
        )}
      </div>
      <div className="fc-switch">
        {[true, false].map((t) => (
          <button
            type="button"
            key={String(t)}
            aria-pressed={r.tactical === t}
            onClick={() => patch({ tactical: t })}
          >
            {t ? 'Tactical' : 'Standard'}
          </button>
        ))}
      </div>
      <p className="fc-note">
        {r.tactical
          ? 'Use energy to scan, strike, shield and repair.'
          : 'One shot per turn. No energy or abilities.'}
      </p>
      <div>
        <h4>Grid size</h4>
        <div className="fc-switch">
          {([7, 9, 12] as const).map((n) => (
            <button type="button" key={n} onClick={() => patch({ size: n })} aria-pressed={r.size === n}>
              {n} × {n}
            </button>
          ))}
        </div>
      </div>
      <div>
        <h4>{mode === 'ai' ? 'AI difficulty' : 'Difficulty'}</h4>
        <div className="fc-switch">
          {(['Easy', 'Medium', 'Hard'] as Difficulty[]).map((d) => (
            <button
              type="button"
              key={d}
              onClick={() => patch({ difficulty: d })}
              aria-pressed={r.difficulty === d}
            >
              {d}
            </button>
          ))}
        </div>
        {mode !== 'ai' && (
          <p className="fc-note">
            Easy highlights nearby targets. Hard removes targeting hints and orientation guides.
          </p>
        )}
      </div>
      <details>
        <summary>
          Custom battle <ChevronDown />
        </summary>
        <div className="fc-form">
          <div className="fc-fields">
            <Select
              label="Turn timer"
              options={[0, 15, 30, 60, 90]}
              value={r.timer}
              onChange={(timer) => patch({ timer })}
            />
            <Select
              label="Best of"
              options={[1, 3, 5]}
              value={r.bestOf}
              onChange={(n) => patch({ bestOf: n as Rules['bestOf'] })}
            />
          </div>
          <h4>Ship classes · {r.types.length} selected</h4>
          <div className="fc-checks">
            {ships.map((ship, i) => (
              <label key={i}>
                <input
                  type="checkbox"
                  checked={r.types.includes(i)}
                  disabled={r.types.length === 1 && r.types[0] === i}
                  onChange={(e) =>
                    patch({
                      types: e.target.checked ? [...r.types, i].sort() : r.types.filter((t) => t !== i),
                    })
                  }
                />
                {ship.name} ({ship.length})
              </label>
            ))}
          </div>
          {r.tactical && (
            <>
              <div className="fc-fields">
                <Select
                  label="Start energy"
                  options={range(r.capacity)}
                  value={r.initial}
                  onChange={(initial) => patch({ initial })}
                />
                <Select
                  label="Per turn"
                  options={range(10)}
                  value={r.income}
                  onChange={(income) => patch({ income })}
                />
                <Select
                  label="Capacity"
                  options={range(20).slice(1)}
                  value={r.capacity}
                  onChange={(capacity) => patch({ capacity, initial: Math.min(r.initial, capacity) })}
                />
              </div>
              {powers.map((k) => {
                const spec = r.abilities[k]
                return (
                  <div key={k} className="fc-ability">
                    <label>
                      <input
                        type="checkbox"
                        checked={spec.enabled}
                        onChange={(e) => ability(k, { enabled: e.target.checked })}
                      />
                      {labels[k]}
                    </label>
                    {spec.enabled && (
                      <div className="fc-fields">
                        <Select
                          label="Cost"
                          value={spec.cost}
                          options={range(20)}
                          onChange={(cost) => ability(k, { cost })}
                        />
                        <Select
                          label="Cooldown"
                          value={spec.cooldown}
                          options={range(10)}
                          onChange={(cooldown) => ability(k, { cooldown })}
                        />
                        <Select
                          label="Uses"
                          value={spec.limit}
                          options={range(10)}
                          onChange={(limit) => ability(k, { limit })}
                        />
                      </div>
                    )}
                    {spec.enabled && spec.cost > r.capacity && (
                      <p className="fc-note fc-warn">Cost exceeds energy capacity.</p>
                    )}
                  </div>
                )
              })}
            </>
          )}
        </div>
      </details>
      <button className="fc-main" disabled={mode === 'host' && !c.online}>
        {mode === 'host' ? 'Create room' : 'Start battle'}
      </button>
    </form>
  )
}
function Join({ c }: { c: Controls }) {
  const [code, set] = useState(c.invite || '')
  const [name, rename] = useState(c.prefs.name)
  return (
    <form
      className="fc-form"
      onSubmit={(e) => {
        e.preventDefault()
        if (!validCode(code)) return
        c.configure({ name: name.trim() })
        c.start('online', defaults(), code, '', name)
      }}
    >
      <label>
        Room code
        <input
          value={code}
          maxLength={6}
          autoCapitalize="characters"
          placeholder="K7M4P2"
          onChange={(e) => set(e.target.value.toUpperCase().trim())}
          onPaste={(e) => {
            const k = pastedCode(e.clipboardData.getData('text'))
            if (k) {
              e.preventDefault()
              set(k)
            }
          }}
        />
      </label>
      {code && !validCode(code) && (
        <p className="fc-note">Enter a six-character code without I, O, 0 or 1.</p>
      )}
      <label>
        Nickname (optional)
        <input
          placeholder="Player 2"
          maxLength={18}
          value={name}
          onChange={(e) => rename(e.target.value)}
        />
      </label>
      <button className="fc-main" disabled={!c.online || !validCode(code)}>
        Join room
      </button>
    </form>
  )
}
function Switch({
  children,
  checked,
  toggle,
  lock = false,
}: {
  children: ReactNode
  checked: boolean
  toggle: () => void
  lock?: boolean
}) {
  return (
    <button className="fc-line fc-setting" aria-pressed={checked} onClick={toggle} disabled={lock}>
      {children}
      {lock ? <Lock /> : checked ? <Check /> : <span>Off</span>}
    </button>
  )
}
function Settings({ c }: { c: Controls }) {
  const { opts, prefs, stats } = c
  const unlocks = [
    ['color', 'Amber ship paint', 1],
    ['sea', 'Arctic ocean', 2],
    ['title', 'Admiral title', 3],
    ['icon', 'Anchor emblem', 4],
    ['reticle', 'Gold targeting', 5],
  ] as const
  return (
    <div className="fc-form">
      <label>
        Nickname
        <input
          placeholder="Player 1"
          maxLength={18}
          defaultValue={prefs.name}
          onChange={(e) => c.configure({ name: e.target.value.trim() })}
        />
      </label>
      <Switch
        checked={prefs.theme === 'light'}
        toggle={() => c.configure({ theme: prefs.theme === 'light' ? 'dark' : 'light' })}
      >
        Light theme
      </Switch>
      <Switch checked={opts.sound} toggle={() => c.settingsChange({ sound: !opts.sound })}>
        Sound effects
      </Switch>
      <Switch checked={prefs.vibrate} toggle={() => c.configure({ vibrate: !prefs.vibrate })}>
        Vibration
      </Switch>
      <Switch checked={opts.reduce} toggle={() => c.settingsChange({ reduce: !opts.reduce })}>
        Reduce motion
      </Switch>
      <h4>Animation intensity</h4>
      <div className="fc-switch">
        {['Off', 'Low', 'Full'].map((t, i) => (
          <button
            key={i}
            aria-pressed={opts.motion === i}
            onClick={() => c.settingsChange({ motion: i })}
          >
            {t}
          </button>
        ))}
      </div>
      <h4>Cosmetics · {stats.games} battles completed</h4>
      {unlocks.map(([key, label, n]) => (
        <Switch
          key={key}
          checked={opts[key]}
          lock={stats.games < n}
          toggle={() => c.settingsChange({ [key]: !opts[key] })}
        >
          {label}
          {stats.games < n ? ' · ' + n + ' played' : ''}
        </Switch>
      ))}
      <p className="fc-note">
        To install Game Room, use Add to Home Screen in Safari’s Share menu or Install app in Chrome.
      </p>
    </div>
  )
}
function Stats({ c }: { c: Controls }) {
  const s = c.stats,
    p = favorite(s)
  const values = [
    ['Battles', s.games],
    ['Wins', s.wins],
    ['Losses', s.games - s.wins],
    ['Win rate', accuracy(s.games, s.wins)],
    ['Accuracy', accuracy(s.shots, s.hits)],
    ['Ships sunk', s.ships],
    ['Favorite ability', p ? labels[p] : '—'],
    ['Best streak', s.longest],
    ['Avg. time', s.games ? duration(s.duration / s.games) : '—'],
  ]
  return (
    <>
      <div className="fc-stats">
        {values.map(([name, val]) => (
          <div key={name}>
            <span>{name}</span>
            <strong>{val}</strong>
          </div>
        ))}
      </div>
      <p className="fc-note">
        Completed battles on this device. Local play counts for Player 1. Unlock free cosmetics in
        Settings.
      </p>
    </>
  )
}
export function Panel({ c, pane }: { c: Controls; pane: NonNullable<Pane> }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  const close = () => c.open(null)
  return (
    <dialog
      ref={ref}
      aria-label={headings[pane]}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="fc-panel">
        <div className="fc-line">
          <h2>{headings[pane]}</h2>
          <button className="fc-square" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {pane === 'join' ? (
          <Join c={c} />
        ) : pane === 'stats' ? (
          <Stats c={c} />
        ) : pane === 'settings' ? (
          <Settings c={c} />
        ) : pane === 'exit' ? (
          <>
            <p>Leaving ends this battle. Unfinished games don’t count toward your record.</p>
            <button className="fc-main" onClick={close}>
              Keep playing
            </button>
            <button className="fc-wide" onClick={c.home}>
              Leave battle
            </button>
          </>
        ) : pane === 'help' ? (
          <div className="fc-form">
            <p>
              Place every ship by tapping or dragging. Rotate before you place it, or select a placed
              ship to move it. Ready locks your fleet.
            </p>
            <p>
              First turn is random. Use one action per turn, even after a hit. Destroy every section of
              every enemy ship to win.
            </p>
            <p>
              Choose a target, review the cyan preview, then confirm. Red crosses are hits and dots are
              misses. You may target repaired or shield-blocked cells again. Area strikes skip resolved
              cells.
            </p>
            <p>
              Standard battles use one free attack. Tactical battles add energy at the start of each
              turn. Cooldowns count your own turns. When a timer expires, a random shot fires.
            </p>
            <p>
              Dotted rings suggest nearby targets on Easy and possible continuations of a line of hits on
              Medium. Hard hides these hints. They use only previous hits.
            </p>
            {powers.map((k) => (
              <p key={k}>
                <b>
                  {labels[k]} · {defaults().abilities[k].cost} energy
                </b>
                <br />
                {help[k]}
              </p>
            ))}
            <p>
              Custom battles can change the costs, cooldowns and usage limits. Local play uses private
              handovers. For online play, share your code or link with a trusted friend.
            </p>
            <button className="fc-main" onClick={close}>
              Got it
            </button>
          </div>
        ) : (
          <Configure c={c} mode={pane} />
        )}
      </div>
    </dialog>
  )
}

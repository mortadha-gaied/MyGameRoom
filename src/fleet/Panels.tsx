import { accuracy, duration, f, shipName, title, help } from './text'
import { t, Language } from '../i18n'
import { useRef, useEffect, useState, type ReactNode } from 'react'
import { X, ChevronDown, Check, Lock } from 'lucide-react'
import { type Controls, type Pane } from './useFleet'
import {
  defaults,
  ships,
  powers,
  validRules,
  type Rules,
  type Difficulty,
  type Ability,
  type Power,
} from './rules'
import { favorite } from './stats'
import { pastedCode } from '../utils/invitation'
import { validCode } from '../multiplayer/protocol'

const heading = (pane: NonNullable<Pane>) =>
  pane === 'settings' || pane === 'help' ? t('common.' + pane) : f(pane)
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
      {f(label)}
      <select value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {options.map((n) => (
          <option key={n} value={n}>
            {n === 0 && label === 'timer'
              ? t('common.off')
              : n === 0 && label === 'limit'
                ? t('fleetClash.unlimited')
                : label === 'timer'
                  ? f('seconds', { count: n })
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
          {mode === 'local' ? t('common.p1') : t('common.optional')}
          <input
            placeholder={t('common.p1')}
            value={name}
            maxLength={18}
            onChange={(e) => first(e.target.value)}
          />
        </label>
        {mode === 'local' && (
          <label>
            {t('common.p2')}
            <input
              placeholder={t('common.p2')}
              value={rival}
              maxLength={18}
              onChange={(e) => second(e.target.value)}
            />
          </label>
        )}
      </div>
      <div className="fc-switch">
        {[true, false].map((enabled) => (
          <button
            type="button"
            key={String(enabled)}
            aria-pressed={r.tactical === enabled}
            onClick={() => patch({ tactical: enabled })}
          >
            {enabled ? t('fleetClash.tactical') : t('fleetClash.standard')}
          </button>
        ))}
      </div>
      <p className="fc-note">{r.tactical ? f('tacticalHint') : t('fleetClash.standardHint')}</p>
      <div>
        <h4>{t('fleetClash.size')}</h4>
        <div className="fc-switch">
          {([7, 9, 12] as const).map((n) => (
            <button type="button" key={n} onClick={() => patch({ size: n })} aria-pressed={r.size === n}>
              <bdi dir="ltr">{f('grid', { n })}</bdi>
            </button>
          ))}
        </div>
      </div>
      <div>
        <h4>{mode === 'ai' ? t('fleetClash.aiLevel') : t('fleetClash.level')}</h4>
        <div className="fc-switch">
          {(['Easy', 'Medium', 'Hard'] as Difficulty[]).map((d) => (
            <button
              type="button"
              key={d}
              onClick={() => patch({ difficulty: d })}
              aria-pressed={r.difficulty === d}
            >
              {t('common.' + d)}
            </button>
          ))}
        </div>
        {mode !== 'ai' && <p className="fc-note">{f('levelHint')}</p>}
      </div>
      <details>
        <summary>
          {f('custom')} <ChevronDown />
        </summary>
        <div className="fc-form">
          <div className="fc-fields">
            <Select
              label="timer"
              options={[0, 15, 30, 60, 90]}
              value={r.timer}
              onChange={(timer) => patch({ timer })}
            />
            <Select
              label="best"
              options={[1, 3, 5]}
              value={r.bestOf}
              onChange={(n) => patch({ bestOf: n as Rules['bestOf'] })}
            />
          </div>
          <h4>{f('classes', { count: r.types.length })}</h4>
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
                {f('classSize', { ship: shipName(i), length: ship.length })}
              </label>
            ))}
          </div>
          {r.tactical && (
            <>
              <div className="fc-fields">
                <Select
                  label="initial"
                  options={range(r.capacity)}
                  value={r.initial}
                  onChange={(initial) => patch({ initial })}
                />
                <Select
                  label="income"
                  options={range(10)}
                  value={r.income}
                  onChange={(income) => patch({ income })}
                />
                <Select
                  label="capacity"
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
                      {title(k)}
                    </label>
                    {spec.enabled && (
                      <div className="fc-fields">
                        <Select
                          label="cost"
                          value={spec.cost}
                          options={range(20)}
                          onChange={(cost) => ability(k, { cost })}
                        />
                        <Select
                          label="cooldown"
                          value={spec.cooldown}
                          options={range(10)}
                          onChange={(cooldown) => ability(k, { cooldown })}
                        />
                        <Select
                          label="limit"
                          value={spec.limit}
                          options={range(10)}
                          onChange={(limit) => ability(k, { limit })}
                        />
                      </div>
                    )}
                    {spec.enabled && spec.cost > r.capacity && (
                      <p className="fc-note fc-warn">{t('fleetClash.capacityHint')}</p>
                    )}
                  </div>
                )
              })}
            </>
          )}
        </div>
      </details>
      <button className="fc-main" disabled={mode === 'host' && !c.online}>
        {mode === 'host' ? t('fleetClash.host') : t('fleetClash.start')}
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
        {t('lobby.code')}
        <input
          value={code}
          maxLength={6}
          dir="ltr"
          autoCapitalize="characters"
          placeholder={t('lobby.example')}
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
      {code && !validCode(code) && <p className="fc-note">{t('lobby.invalid')}</p>}
      <label>
        {t('common.optional')}
        <input
          placeholder={t('common.p2')}
          maxLength={18}
          value={name}
          onChange={(e) => rename(e.target.value)}
        />
      </label>
      <button className="fc-main" disabled={!c.online || !validCode(code)}>
        {t('fleetClash.join')}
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
      {lock ? <Lock /> : checked ? <Check /> : <span>{t('common.off')}</span>}
    </button>
  )
}
function Settings({ c }: { c: Controls }) {
  const { opts, prefs, stats } = c
  const unlocks = [
    ['color', t('fleetClash.paint'), 1],
    ['sea', t('fleetClash.arctic'), 2],
    ['title', t('fleetClash.title'), 3],
    ['icon', t('fleetClash.icon'), 4],
    ['reticle', t('fleetClash.gold'), 5],
  ] as const
  return (
    <div className="fc-form">
      <Language full />
      <label>
        {t('common.name')}
        <input
          placeholder={t('common.p1')}
          maxLength={18}
          defaultValue={prefs.name}
          onChange={(e) => c.configure({ name: e.target.value.trim() })}
        />
      </label>
      <Switch
        checked={prefs.theme === 'light'}
        toggle={() => c.configure({ theme: prefs.theme === 'light' ? 'dark' : 'light' })}
      >
        {t('settings.lightTheme')}
      </Switch>
      <Switch checked={opts.sound} toggle={() => c.settingsChange({ sound: !opts.sound })}>
        {t('settings.sound')}
      </Switch>
      <Switch checked={prefs.vibrate} toggle={() => c.configure({ vibrate: !prefs.vibrate })}>
        {t('settings.vibrate')}
      </Switch>
      <Switch checked={opts.reduce} toggle={() => c.settingsChange({ reduce: !opts.reduce })}>
        {t('settings.reduce')}
      </Switch>
      <h4>{t('settings.motion')}</h4>
      <div className="fc-switch">
        {[t('common.off'), t('settings.low'), t('settings.full')].map((t, i) => (
          <button
            key={i}
            aria-pressed={opts.motion === i}
            onClick={() => c.settingsChange({ motion: i })}
          >
            {t}
          </button>
        ))}
      </div>
      <h4>{f('cosmetics', { count: stats.games })}</h4>
      {unlocks.map(([key, label, n]) => (
        <Switch
          key={key}
          checked={opts[key]}
          lock={stats.games < n}
          toggle={() => c.settingsChange({ [key]: !opts[key] })}
        >
          {stats.games < n ? f('unlock', { name: label, count: n }) : label}
        </Switch>
      ))}
      <p className="fc-note">{t('settings.installNote')}</p>
    </div>
  )
}
function Stats({ c }: { c: Controls }) {
  const s = c.stats,
    p = favorite(s)
  const values = [
    [t('fleetClash.battles'), s.games],
    [t('statistics.wins'), s.wins],
    [t('statistics.losses'), s.games - s.wins],
    [t('statistics.rate'), accuracy(s.games, s.wins)],
    [t('fleetClash.accuracy'), accuracy(s.shots, s.hits)],
    [t('fleetClash.sunk'), s.ships],
    [t('fleetClash.favorite'), p ? title(p) : t('common.empty')],
    [t('fleetClash.streak'), s.longest],
    [t('fleetClash.average'), s.games ? duration(s.duration / s.games) : t('common.empty')],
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
      <p className="fc-note">{f('note')}</p>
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
      aria-label={heading(pane)}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="fc-panel">
        <div className="fc-line">
          <h2>{heading(pane)}</h2>
          <button className="fc-square" aria-label={t('common.close')} onClick={close}>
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
            <p>{t('fleetClash.exitNote')}</p>
            <button className="fc-main" onClick={close}>
              {t('results.keep')}
            </button>
            <button className="fc-wide" onClick={c.home}>
              {t('fleetClash.leave')}
            </button>
          </>
        ) : pane === 'help' ? (
          <div className="fc-form">
            {['place', 'win', 'aim', 'energy', 'hints'].map((k) => (
              <p key={k}>{f('guide.' + k)}</p>
            ))}
            {powers.map((k) => (
              <p key={k}>
                <b>
                  {f('abilityCost', {
                    name: title(k),
                    cost: (c.m?.rules || defaults()).abilities[k].cost,
                  })}
                </b>
                <br />
                {help(k)}
              </p>
            ))}
            <p>{f('guide.custom')}</p>
            <button className="fc-main" onClick={close}>
              {t('common.ack')}
            </button>
          </div>
        ) : (
          <Configure c={c} mode={pane} />
        )}
      </div>
    </dialog>
  )
}

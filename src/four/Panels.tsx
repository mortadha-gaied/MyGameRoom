import { useState, useRef, useEffect } from 'react'
import {
  Check,
  ChevronRight,
  Minus,
  Plus,
  X,
  Volume2,
  Vibrate,
  Eye,
  Sparkles,
  Palette,
  MoveDown,
  Timer,
  Medal,
} from 'lucide-react'
import { Language, t } from '../i18n'
import { pastedCode } from '../utils/invitation'
import { validCode } from '../multiplayer/protocol'
import {
  bounds,
  defaults,
  formats,
  presets,
  required,
  timers,
  validRules,
  type Rules,
  type Level,
} from './engine'
import { themes, materials, type Controls, type Panel } from './useFour'
import { Disc } from './Board'

const headings = {
  ai: 'common.ai',
  host: 'lobby.create',
  join: 'lobby.join',
  local: 'four.local',
  custom: 'four.custom',
  rules: 'common.help',
  stats: 'statistics.title',
  styles: 'four.style',
  settings: 'common.settings',
  exit: 'results.exit',
}
export function duration(ms: number) {
  const elapsed = Math.max(0, Math.floor(ms / 1000))
  return t('common.time', {
    minutes: Math.floor(elapsed / 60),
    seconds: String(elapsed % 60).padStart(2, '0'),
  })
}
function ThemeList({ c }: { c: Controls }) {
  return (
    <div className={'fr-themes fr-' + c.look.material}>
      {themes.map((theme) => (
        <button
          type="button"
          key={theme}
          className={'fr-skin fr-' + theme}
          aria-pressed={c.look.theme === theme}
          onClick={() => c.style({ theme })}
        >
          <span className="fr-swatch">
            <Disc seat={0} />
            <Disc seat={1} />
          </span>
          <span>{t('four.themes.' + theme)}</span>
        </button>
      ))}
    </div>
  )
}
function Styles({ c }: { c: Controls }) {
  return (
    <>
      <h3>{t('four.theme')}</h3>
      <ThemeList c={c} />
      <h3>{t('four.finish')}</h3>
      <div className="fr-materials">
        {materials.map((material) => (
          <button
            key={material}
            className={'fr-' + material}
            aria-pressed={material === c.look.material}
            onClick={() => c.style({ material })}
          >
            <span>
              <Disc seat={0} />
            </span>
            {t('four.materials.' + material)}
          </button>
        ))}
      </div>
      <Toggle c={c} option="symbols" />
      <p>{t('four.cosmetic')}</p>
    </>
  )
}
function Toggle({ c, option }: { c: Controls; option: 'sound' | 'symbols' | 'reduce' | 'vibrate' }) {
  const checked = option === 'vibrate' ? c.prefs.vibrate : c.look[option]
  const Icon = { sound: Volume2, symbols: Eye, reduce: Sparkles, vibrate: Vibrate }[option]
  return (
    <button
      type="button"
      className="fr-toggle"
      aria-pressed={checked}
      onClick={() =>
        option === 'vibrate' ? c.configure({ vibrate: !checked }) : c.style({ [option]: !checked })
      }
    >
      <Icon />
      {t(option === 'symbols' ? 'four.symbols' : 'settings.' + option)}
      <i />
    </button>
  )
}
function Join({ c }: { c: Controls }) {
  const [name, setName] = useState(c.prefs.name)
  const [code, setCode] = useState(c.invite || '')
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (c.online && validCode(code)) c.start('online', defaults, 'Medium', name, '', code)
      }}
    >
      <label>
        {t('lobby.code')}
        <input
          dir="ltr"
          className="code"
          maxLength={6}
          autoComplete="off"
          autoCapitalize="characters"
          value={code}
          onChange={(e) => setCode(e.target.value.trim().toUpperCase())}
          onPaste={(e) => {
            const key = pastedCode(e.clipboardData.getData('text'))
            if (key) {
              e.preventDefault()
              setCode(key)
            }
          }}
          placeholder={t('lobby.example')}
        />
      </label>
      {code && !validCode(code) && <p>{t('lobby.invalid')}</p>}
      <label>
        {t('common.optional')}
        <input
          maxLength={18}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t('common.p2')}
        />
      </label>
      <p>{t(c.online ? 'four.timeout' : 'lobby.needNet')}</p>
      <button className="fr-action" disabled={!validCode(code) || !c.online}>
        {t('lobby.join')}
      </button>
    </form>
  )
}
function Configure({ c, initial }: { c: Controls; initial: 'custom' | 'host' | 'ai' | 'local' }) {
  const [mode, setMode] = useState(initial === 'custom' ? 'local' : initial)
  const [name, first] = useState(c.prefs.name)
  const [rival, second] = useState('')
  const [level, choose] = useState<Level>('Medium')
  const [preset, pick] = useState(initial === 'custom' ? 'custom' : 'classic')
  const [r, change] = useState<Rules>(defaults)
  const patch = (values: Partial<Rules>) => {
    const next = { ...r, ...values }
    next.goal = Math.min(next.goal, next.columns, next.rows)
    change(next)
  }
  return (
    <form
      className="fr-config"
      onSubmit={(e) => {
        e.preventDefault()
        if (validRules(r)) c.start(mode === 'host' ? 'online' : mode, r, level, name, rival)
      }}
    >
      {initial === 'custom' && (
        <div className="fr-choice">
          {(['local', 'ai', 'host'] as const).map((m) => (
            <button
              type="button"
              key={m}
              aria-pressed={mode === m}
              disabled={m === 'host' && !c.online}
              onClick={() => setMode(m)}
            >
              {t(m === 'local' ? 'common.local' : m === 'host' ? 'four.online' : 'common.ai')}
            </button>
          ))}
        </div>
      )}
      <div className="fr-fields">
        <label>
          {t(mode === 'local' ? 'common.p1' : 'common.optional')}
          <input
            maxLength={18}
            value={name}
            onChange={(e) => first(e.target.value)}
            placeholder={t('common.p1')}
          />
        </label>
        {mode === 'local' && (
          <label>
            {t('common.p2')}
            <input
              maxLength={18}
              value={rival}
              onChange={(e) => second(e.target.value)}
              placeholder={t('common.p2')}
            />
          </label>
        )}
      </div>
      {mode === 'ai' && (
        <div className="fr-choice">
          {(['Easy', 'Medium', 'Hard'] as const).map((l) => (
            <button type="button" key={l} aria-pressed={l === level} onClick={() => choose(l)}>
              {t('common.' + l)}
            </button>
          ))}
        </div>
      )}
      <div className="fr-row">
        <h3>{t('four.format')}</h3>
        <strong>{t('four.target', { goal: r.goal })}</strong>
      </div>
      <div className="fr-choice fr-presets">
        {Object.entries(presets).map(([key, p]) => (
          <button
            type="button"
            key={key}
            aria-pressed={preset === key}
            onClick={() => {
              pick(key)
              patch(p)
            }}
          >
            {t('four.' + key)}
            <small dir="ltr">{t('four.size', p)}</small>
          </button>
        ))}
        <button type="button" aria-pressed={preset === 'custom'} onClick={() => pick('custom')}>
          {t('higherOrLower.Custom')}
          <small dir="ltr">{t('four.size', { columns: r.columns, rows: r.rows })}</small>
        </button>
      </div>
      {preset === 'custom' && (
        <div className="fr-steppers">
          {(['columns', 'rows', 'goal'] as const).map((field) => {
            const [min, bound] = bounds[field],
              max = field === 'goal' ? Math.min(r.columns, r.rows, bound) : bound
            return (
              <div className="fr-row" key={field}>
                <span>{t('four.' + field)}</span>
                <div dir="ltr">
                  <button
                    type="button"
                    aria-label={t('four.less', { field: t('four.' + field) })}
                    disabled={r[field] <= min}
                    onClick={() => patch({ [field]: r[field] - 1 })}
                  >
                    <Minus />
                  </button>
                  <b>{r[field]}</b>
                  <button
                    type="button"
                    aria-label={t('four.more', { field: t('four.' + field) })}
                    disabled={r[field] >= max}
                    onClick={() => patch({ [field]: r[field] + 1 })}
                  >
                    <Plus />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
      <h3>{t('four.series')}</h3>
      <div className="fr-choice">
        {formats.map((best) => (
          <button
            type="button"
            key={best}
            aria-pressed={r.best === best}
            onClick={() => patch({ best })}
          >
            {best === 1 ? t('four.single') : t('four.best', { count: best })}
          </button>
        ))}
      </div>
      <h3>{t('four.first')}</h3>
      <div className="fr-choice">
        {(['random', 0, 1] as const).map((start) => (
          <button
            type="button"
            key={start}
            aria-pressed={r.start === start}
            onClick={() => patch({ start })}
          >
            {start === 'random'
              ? t('common.random')
              : start === 0
                ? name.trim() || t('common.p1')
                : mode === 'ai'
                  ? t('four.cpu')
                  : mode === 'host'
                    ? t('lobby.guest')
                    : rival.trim() || t('common.p2')}
          </button>
        ))}
      </div>
      <h3>{t('four.timer')}</h3>
      <div className="fr-choice fr-timers">
        {timers.map((timer) => (
          <button
            type="button"
            key={timer}
            aria-pressed={r.timer === timer}
            onClick={() => patch({ timer })}
          >
            {timer ? t('four.seconds', { count: timer }) : t('common.off')}
          </button>
        ))}
      </div>
      {!!r.timer && <p>{t('four.timeout')}</p>}
      <h3>{t('four.theme')}</h3>
      <ThemeList c={c} />
      <div className="fr-start">
        <button className="fr-action" disabled={!validRules(r) || (mode === 'host' && !c.online)}>
          {t(mode === 'host' ? 'lobby.create' : 'common.start')}
          <ChevronRight />
        </button>
      </div>
    </form>
  )
}
function RulesView({ c }: { c: Controls }) {
  const r = c.match?.board.rules ?? defaults
  return (
    <>
      <p className="fr-guide">
        <MoveDown />
        {t('four.place')}
      </p>
      <p className="fr-guide">
        <Medal />
        {t('four.rules', { goal: r.goal, wins: required(r) })}
      </p>
      <p className="fr-guide">
        <Timer />
        {t('four.timeout')}
      </p>
      <p>{t('four.access')}</p>
      <button className="fr-action" onClick={() => c.open(null)}>
        {t('common.ack')}
      </button>
    </>
  )
}
function Stats({ c }: { c: Controls }) {
  const s = c.stats,
    total = s.wins + s.losses + s.draws
  const list = [
    ['four.total', total],
    ['statistics.wins', s.wins],
    ['statistics.losses', s.losses],
    ['statistics.draws', s.draws],
    ['statistics.rate', t('common.percent', { value: Math.round((s.wins * 100) / (total || 1)) })],
    ['statistics.streak', s.streak],
    ['four.moves', s.moves],
    ['statistics.duration', duration(s.duration)],
  ] as const
  return (
    <>
      <div className="fr-stats">
        {list.map(([k, v]) => (
          <div key={k}>
            {t(k)}
            <b dir="ltr">{v}</b>
          </div>
        ))}
      </div>
      <p>{t('statistics.note')}</p>
    </>
  )
}
export function Sheet({ c, panel }: { c: Controls; panel: Panel }) {
  const ref = useRef<HTMLDialogElement>(null)
  const close = () => c.open(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className="fr-sheet"
      onCancel={close}
      aria-label={t(headings[panel])}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <section>
        <div className="fr-row fr-sheet-head">
          <h2>{t(headings[panel])}</h2>
          <button className="fr-icon" aria-label={t('common.close')} onClick={close}>
            <X />
          </button>
        </div>
        {panel === 'join' ? (
          <Join c={c} />
        ) : panel === 'styles' ? (
          <Styles c={c} />
        ) : panel === 'rules' ? (
          <RulesView c={c} />
        ) : panel === 'stats' ? (
          <Stats c={c} />
        ) : panel === 'exit' ? (
          <>
            <p>{t('results.exitNote')}</p>
            <button className="fr-action" onClick={close}>
              {t('results.keep')}
            </button>
            <button className="fr-secondary" onClick={c.home}>
              {t('results.leave')}
            </button>
          </>
        ) : panel === 'settings' ? (
          <>
            <Language full />
            <button className="fr-toggle" onClick={() => c.open('styles')}>
              <Palette />
              {t('four.style')}
              <ChevronRight />
            </button>
            {(['sound', 'vibrate', 'symbols', 'reduce'] as const).map((k) => (
              <Toggle key={k} c={c} option={k} />
            ))}
            <button className="fr-action" onClick={close}>
              <Check />
              {t('common.ack')}
            </button>
          </>
        ) : (
          <Configure c={c} initial={panel} />
        )}
      </section>
    </dialog>
  )
}

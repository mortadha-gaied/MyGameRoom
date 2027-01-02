import { useRef, useState, useEffect } from 'react'
import {
  X,
  ChevronRight,
  Check,
  Minus,
  Plus,
  Lightbulb,
  Volume2,
  Sparkles,
  Vibrate,
  Settings,
  PawPrint,
  Languages,
  BookOpen,
  Heart,
  Flame,
} from 'lucide-react'
import { Language, t } from '../i18n'
import { validCode } from '../multiplayer/protocol'
import { pastedCode } from '../utils/invitation'
import { colors, gear, pets, themes, type Look, type Match } from './engine'
import { categories, defaults, langs, pool, presets, validRules, type Level, type Rules } from './words'
import { Pet } from './Pet'
import { asset, l, nameOf } from './labels'
import type { Controls } from './useLava'

export function Pets({ value, change }: { value: Look; change: (v: Look) => void }) {
  return (
    <div className="lr-stack lr-custom">
      <div className="lr-pets">
        {pets.map((pet) => (
          <button
            type="button"
            key={pet}
            aria-pressed={value.pet === pet}
            onClick={() => change({ ...value, pet })}
          >
            <Pet look={{ ...value, pet }} />
            <span>{l('pets.' + pet)}</span>
          </button>
        ))}
      </div>
      <h3>{l('color')}</h3>
      <div className="lr-group">
        {colors.map((color) => (
          <button
            type="button"
            key={color}
            aria-pressed={value.color === color}
            onClick={() => change({ ...value, color })}
          >
            <i className={'lr-dot lr-dot-' + color} />
            {l('colors.' + color)}
          </button>
        ))}
      </div>
      <h3>{l('gear')}</h3>
      <div className="lr-group wrap">
        {gear.map((item) => (
          <button
            type="button"
            key={item}
            aria-pressed={value.item === item}
            onClick={() => change({ ...value, item })}
          >
            {l('items.' + item)}
          </button>
        ))}
      </div>
    </div>
  )
}
export function PetChoice({ value, change }: { value: Look; change: (v: Look) => void }) {
  const [editing, edit] = useState(false)
  return (
    <>
      <button className="lr-choice" type="button" aria-expanded={editing} onClick={() => edit(!editing)}>
        <span className="lr-portrait">
          <Pet look={value} />
        </span>
        <span>
          {l('pet')}
          <small>{l('pets.' + value.pet)}</small>
        </span>
        <ChevronRight />
      </button>
      {editing && <Pets value={value} change={change} />}
    </>
  )
}
type Setup = 'ai' | 'local' | 'solo' | 'host' | 'join'
function Config({ c, mode }: { c: Controls; mode: Setup }) {
  const [name, first] = useState(c.prefs.name),
    [rival, second] = useState('')
  const [look, choose] = useState(c.skin.look)
  const [level, setLevel] = useState<Level>('Medium')
  const [code, enter] = useState(c.invite || '')
  const [preset, setPreset] = useState('Normal')
  const [r, set] = useState<Rules>({ ...defaults, hints: mode === 'solo' })
  const local = mode === 'local',
    join = mode === 'join',
    host = mode === 'host'
  const empty = (mode === 'solo' || mode === 'ai') && pool(r).length === 0
  const enabled = validRules(r) && !empty && (!join || validCode(code)) && (!(host || join) || c.online)
  const patch = (v: Partial<Rules>) => set({ ...r, ...v })
  return (
    <form
      className="lr-stack lr-config"
      onSubmit={(e) => {
        e.preventDefault()
        if (enabled)
          c.start(host || join ? 'online' : mode, r, look, name, rival, level, join ? code : '')
      }}
    >
      {join && (
        <label>
          {t('lobby.code')}
          <input
            className="code"
            dir="ltr"
            autoComplete="off"
            maxLength={6}
            placeholder={t('lobby.example')}
            value={code}
            onChange={(e) => enter(e.target.value.toUpperCase().trim())}
            onPaste={(e) => {
              const key = pastedCode(e.clipboardData.getData('text'))
              if (key) {
                enter(key)
                e.preventDefault()
              }
            }}
          />
        </label>
      )}
      {join && code && !validCode(code) && <p>{t('lobby.invalid')}</p>}
      {mode !== 'solo' && (
        <div className="lr-row">
          <label>
            {t(local ? 'common.p1' : 'common.optional')}
            <input
              maxLength={18}
              value={name}
              placeholder={t(join ? 'common.p2' : 'common.p1')}
              onChange={(e) => first(e.target.value)}
            />
          </label>
          {local && (
            <label>
              {t('common.p2')}
              <input
                maxLength={18}
                placeholder={t('common.p2')}
                value={rival}
                onChange={(e) => second(e.target.value)}
              />
            </label>
          )}
        </div>
      )}
      <PetChoice value={look} change={choose} />
      {!join && (
        <>
          {mode === 'ai' && (
            <>
              <h3>{l('level')}</h3>
              <div className="lr-group">
                {(['Easy', 'Medium', 'Hard'] as const).map((x) => (
                  <button type="button" key={x} aria-pressed={x === level} onClick={() => setLevel(x)}>
                    {t('common.' + x)}
                  </button>
                ))}
              </div>
            </>
          )}
          <h3>
            <Languages />
            {l('wordLang')}
          </h3>
          <div className="lr-group lr-langs">
            {langs.map((lang) => (
              <button
                type="button"
                key={lang}
                aria-pressed={r.lang === lang}
                onClick={() => patch({ lang })}
              >
                {l('lang.' + lang)}
              </button>
            ))}
          </div>
          <h3>{l('difficulty')}</h3>
          <div className="lr-group lr-presets">
            {[...Object.keys(presets), 'Custom'].map((k) => (
              <button
                type="button"
                key={k}
                aria-pressed={preset === k}
                onClick={() => {
                  setPreset(k)
                  if (k !== 'Custom') patch(presets[k as keyof typeof presets])
                }}
              >
                {t((k === 'Easy' || k === 'Hard' ? 'common.' : 'higherOrLower.') + k)}
              </button>
            ))}
          </div>
          {preset === 'Custom' ? (
            <div className="lr-steps">
              {(['min', 'max', 'lives'] as const).map((key) => {
                const min = key === 'lives' ? 4 : key === 'max' ? r.min : 3,
                  max = key === 'lives' ? 8 : key === 'min' ? r.max : 15
                return (
                  <div className="lr-line" key={key}>
                    {l(key)}
                    <div dir="ltr" className="lr-row">
                      <button
                        type="button"
                        className="lr-icon"
                        disabled={r[key] <= min}
                        aria-label={t('four.less', { field: l(key) })}
                        onClick={() => patch({ [key]: r[key] - 1 })}
                      >
                        <Minus />
                      </button>
                      <b>{r[key]}</b>
                      <button
                        type="button"
                        className="lr-icon"
                        disabled={r[key] >= max}
                        aria-label={t('four.more', { field: l(key) })}
                        onClick={() => patch({ [key]: r[key] + 1 })}
                      >
                        <Plus />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="lr-line lr-info">
              {l('range', { min: r.min, max: r.max })}
              <span>
                <Heart />
                {l('lives')} {r.lives}
              </span>
            </div>
          )}
          <label className="lr-line">
            {l('category')}
            <select
              value={r.category}
              onChange={(e) => patch({ category: e.target.value as Rules['category'] })}
            >
              {categories.map((x) => (
                <option key={x} value={x}>
                  {l('categories.' + x)}
                </option>
              ))}
            </select>
          </label>
          {empty && <p className="lr-error">{l('noWords')}</p>}
          {r.category !== 'off' && mode !== 'solo' && <p>{l('categoryTip')}</p>}
          <h3>{t('four.series')}</h3>
          <div className="lr-group">
            {[1, 3, 5, 7].map((x) => (
              <button
                type="button"
                key={x}
                aria-pressed={r.best === x}
                onClick={() => patch({ best: x })}
              >
                {x === 1 ? t('four.single') : t('four.best', { count: x })}
              </button>
            ))}
          </div>
          <h3>{t('four.timer')}</h3>
          <div className="lr-group lr-times">
            {[0, 15, 30, 60].map((x) => (
              <button
                type="button"
                key={x}
                aria-pressed={r.timer === x}
                onClick={() => patch({ timer: x })}
              >
                {x ? t('four.seconds', { count: x }) : t('common.off')}
              </button>
            ))}
          </div>
          {r.timer > 0 && <p>{l('timer')}</p>}
          <button
            type="button"
            className="lr-toggle"
            aria-pressed={r.hints}
            onClick={() => patch({ hints: !r.hints })}
          >
            <Lightbulb />
            {l('hints')}
            <i />
          </button>
          {r.hints && <p>{l('hintRule')}</p>}
        </>
      )}
      <div className="lr-start">
        <button className="lr-action" disabled={!enabled}>
          {t(host ? 'lobby.create' : join ? 'lobby.join' : 'common.start')}
          <ChevronRight />
        </button>
      </div>
    </form>
  )
}
function Guide({ s }: { s: Match | null }) {
  const lang = s?.rules.lang
  return (
    <>
      <p>
        <PawPrint />
        {l('rule1')}
      </p>
      <p>
        <Heart />
        {l('rule2')}
      </p>
      <p>
        <BookOpen />
        {l('rule3')}
      </p>
      <p>
        <Languages />
        {l(lang ?? 'en')}
      </p>
      {!lang && (
        <>
          <p>{l('fr')}</p>
          <p>{l('ar')}</p>
        </>
      )}
      <p>
        <Lightbulb />
        {l('hintRule')}
      </p>
      <p>
        <Flame />
        {l('timer')}
      </p>
    </>
  )
}
function History({ s }: { s: Match }) {
  return (
    <div className="lr-history">
      {s.people.map((p, i) =>
        i && s.mode === 'solo' ? null : (
          <section key={i}>
            <h3>{t('higherOrLower.guesses', { name: nameOf(s, i ? 1 : 0) })}</h3>
            {!p.guesses.length && <p>{t('numbers.empty')}</p>}
            <div className="lr-log" dir={s.rules.lang === 'ar' ? 'rtl' : 'ltr'}>
              {p.guesses.map((g) => (
                <span key={g.letter} className={g.hits.length ? 'hit' : 'miss'}>
                  {g.letter}
                  {g.hits.length ? <Check /> : <X />}
                </span>
              ))}
            </div>
          </section>
        )
      )}
    </div>
  )
}
function Stats({ c }: { c: Controls }) {
  const s = c.stats,
    n = s.wins + s.losses + s.draws
  return (
    <>
      <div className="lr-stats">
        {Object.entries({
          games: n,
          wins: s.wins,
          losses: s.losses,
          draws: s.draws,
          streak: s.streak,
          rate: t('common.percent', { value: Math.round((s.wins * 100) / (n || 1)) }),
        }).map(([key, v]) => (
          <div key={key}>
            {t('statistics.' + key)}
            <strong>{v}</strong>
          </div>
        ))}
      </div>
      <p>{t('statistics.note')}</p>
    </>
  )
}
function SettingsView({ c }: { c: Controls }) {
  return (
    <>
      <Language full />
      <button className="lr-choice" onClick={() => c.open('theme')}>
        <Settings />
        {l('theme')}
        <ChevronRight />
      </button>
      {(['sound', 'vibrate', 'reduce'] as const).map((k) => {
        const Icon = k === 'sound' ? Volume2 : k === 'reduce' ? Sparkles : Vibrate
        const value = k === 'vibrate' ? c.prefs.vibrate : c.skin[k]
        return (
          <button
            key={k}
            aria-pressed={value}
            className="lr-toggle"
            onClick={() =>
              k === 'vibrate' ? c.configure({ vibrate: !value }) : c.stylePet({ [k]: !value })
            }
          >
            <Icon />
            {t('settings.' + k)}
            <i />
          </button>
        )
      })}
    </>
  )
}
export function Panel({ c }: { c: Controls }) {
  const ref = useRef<HTMLDialogElement>(null)
  const close = () => c.open(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  const panel = c.panel!
  const title = {
    ai: t('common.ai'),
    solo: t('numbers.practice'),
    local: t('four.local'),
    host: t('lobby.create'),
    join: t('lobby.join'),
    stats: t('statistics.title'),
    pet: l('pet'),
    theme: l('theme'),
    settings: t('common.settings'),
    rules: t('common.help'),
    exit: t('results.exit'),
    history: t('numbers.history'),
  }[panel]
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className="lr-sheet"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <section className="lr-card lr-stack">
        <div className="lr-line">
          <h2>{title}</h2>
          <button className="lr-icon" aria-label={t('common.close')} onClick={close}>
            <X />
          </button>
        </div>
        {panel === 'exit' ? (
          <>
            <p>{t('results.exitNote')}</p>
            <button className="lr-action" onClick={close}>
              {t('results.keep')}
            </button>
            <button className="lr-button" onClick={c.home}>
              {t('results.leave')}
            </button>
          </>
        ) : panel === 'history' ? (
          <History s={c.s!} />
        ) : panel === 'stats' ? (
          <Stats c={c} />
        ) : panel === 'settings' ? (
          <SettingsView c={c} />
        ) : panel === 'rules' ? (
          <Guide s={c.s} />
        ) : panel === 'pet' ? (
          <Pets value={c.skin.look} change={(look) => c.stylePet({ look })} />
        ) : panel === 'theme' ? (
          <>
            <div className="lr-themes">
              {themes.map((theme) => (
                <button
                  className="lr-choice"
                  aria-pressed={theme === c.skin.theme}
                  key={theme}
                  onClick={() => c.stylePet({ theme })}
                >
                  <img src={asset(theme)} alt="" />
                  {l('themes.' + theme)}
                  {c.skin.theme === theme && <Check />}
                </button>
              ))}
            </div>
            <p>{l('themeNote')}</p>
          </>
        ) : (
          <Config c={c} mode={panel} />
        )}
        {['rules', 'pet', 'theme', 'settings'].includes(panel) && (
          <button className="lr-action" onClick={close}>
            <Check />
            {t('common.ack')}
          </button>
        )}
      </section>
    </dialog>
  )
}

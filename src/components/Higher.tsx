import { useState } from 'react'
import { ArrowBigUp, ArrowBigDown, Check } from 'lucide-react'
import { t, player } from '../i18n'
import { limits, remaining, presets, type HigherRules } from '../game/higher'
import type { Game } from '../types/game'
import type { Controller } from '../hooks/useGame'

export function formatRange(bounds: { low: number; high: number }) {
  const value = t('higherOrLower.limits', bounds)
  return '\u2066' + value + '\u2069'
}
export function HigherSetup({ c }: { c: Controller }) {
  const [custom, setCustom] = useState(!Object.values<number>(presets).includes(c.rules.digits))
  const { digits, assist } = c.rules
  return (
    <div className="higher-setup">
      <div className="flex gap-2">
        <select
          aria-label={t('higherOrLower.preset')}
          value={custom ? 'custom' : digits}
          onChange={(e) => {
            setCustom(e.target.value === 'custom')
            if (e.target.value !== 'custom') c.setRules({ ...c.rules, digits: Number(e.target.value) })
          }}
        >
          {Object.entries(presets).map(([key, n]) => (
            <option key={key} value={n}>
              {t(key === 'Easy' || key === 'Hard' ? 'common.' + key : 'higherOrLower.' + key)} ·{' '}
              {t('higherOrLower.length', { count: n })}
            </option>
          ))}
          <option value="custom">{t('higherOrLower.Custom')}</option>
        </select>
        {custom && (
          <select
            aria-label={t('higherOrLower.digits')}
            value={digits}
            onChange={(e) => c.setRules({ ...c.rules, digits: Number(e.target.value) })}
          >
            {Array.from({ length: 9 }, (_, i) => (
              <option key={i}>{i + 1}</option>
            ))}
          </select>
        )}
      </div>
      <Range rules={c.rules} />
      <label>
        <input
          type="checkbox"
          checked={assist}
          onChange={(e) => c.setRules({ ...c.rules, assist: e.target.checked })}
        />
        {t('higherOrLower.assist')}
      </label>
    </div>
  )
}
export function Range({ rules }: { rules: HigherRules }) {
  return (
    <div className="range">{t('higherOrLower.range', { range: formatRange(limits(rules.digits)) })}</div>
  )
}
export function HigherHistory({ g }: { g: Game }) {
  const [opponent, toggle] = useState(false)
  const other = g.mode !== 'solo' && opponent
  const attempts = g.rounds.map((r) => (Boolean(g.seat) !== other ? r.theirs! : r.mine))
  const bounds = remaining(g.higher!.digits, attempts)
  return (
    <section className="higher-history" aria-label={t('numbers.history')}>
      {g.mode !== 'solo' && (
        <div className="history-tabs">
          {[false, true].map((alt, i) => (
            <button key={i} aria-pressed={alt === other} onClick={() => toggle(alt)}>
              {g.mode === 'local'
                ? t('higherOrLower.guesses', {
                    name: player(alt !== Boolean(g.seat) ? g.rival : g.name),
                  })
                : t(alt ? 'higherOrLower.enemy' : 'higherOrLower.mine')}
            </button>
          ))}
        </div>
      )}
      <div className="scroll" aria-live="polite" tabIndex={0}>
        {!attempts.length && <p className="text-center text-sm p-2">{t('numbers.empty')}</p>}
        {[...attempts].reverse().map((a, i) => {
          const Icon =
            a.feedback === 'HIGHER' ? ArrowBigUp : a.feedback === 'LOWER' ? ArrowBigDown : Check
          return (
            <div className="higher-entry" key={attempts.length - i}>
              <small>{t('numbers.round', { round: attempts.length - i })}</small>
              <b dir="ltr">{a.digits}</b>
              <strong className={String(a.feedback)}>
                <Icon aria-hidden="true" />
                {t('higherOrLower.' + a.feedback)}
              </strong>
            </div>
          )
        })}
      </div>
      {g.higher?.assist && !g.result && bounds.low <= bounds.high && (
        <div className="range">{t('higherOrLower.remaining', { range: formatRange(bounds) })}</div>
      )}
    </section>
  )
}

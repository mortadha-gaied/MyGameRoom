import { t } from '../i18n'
import { randomSecret, limits, validate, type HigherRules } from '../game/higher'
import { formatRange } from './Higher'
import { Dice5, Eye, EyeOff, Delete, LockKeyhole, SendHorizontal } from 'lucide-react'
import { useEffect, useState } from 'react'
import { allowed } from '../game/numbers'

export function Keypad({
  secret,
  submit,
  paused,
  rules,
}: {
  secret: boolean
  submit: (digits: string) => void
  paused: boolean
  rules?: HigherRules
}) {
  const [digits, set] = useState('')
  const [masked, mask] = useState(false)
  const length = rules?.digits ?? 4
  const can = (digit: string) =>
    rules ? digits.length < length && !!(digits || digit !== '0') : allowed(digits, digit)
  const [warning, warn] = useState('')
  function press(key: string) {
    warn('')
    if (key === 'Clear' || key === 'Escape') set('')
    else if (key === 'Backspace' || key === 'Delete') set(digits.slice(0, -1))
    else if (key === 'Enter') {
      if (validate(digits, rules)) submit(digits)
      else warn(rules ? 'higherOrLower.invalid' : 'digitDuel.length')
    } else if (can(key)) set(digits + key)
    else if (!digits && key === '0') warn('numbers.zero')
    else if (rules) warn('higherOrLower.invalid')
    else if (digits.includes(key)) warn('digitDuel.duplicate')
  }
  useEffect(() => {
    if (paused) return
    const keydown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLSelectElement ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        !/^(\d|Backspace|Delete|Enter)$/.test(e.key)
      )
        return
      if (
        e.key === 'Enter' &&
        e.target instanceof HTMLButtonElement &&
        e.target.matches(':focus-visible')
      )
        return
      e.preventDefault()
      press(e.key)
    }
    document.addEventListener('keydown', keydown)
    return () => document.removeEventListener('keydown', keydown)
  })
  return (
    <div className="keypad">
      <div
        className="inputs"
        dir="ltr"
        aria-label={masked ? t('numbers.secret') : t('numbers.entered', { digits })}
        aria-live="polite"
      >
        {Array.from({ length }, (_, i) => i).map((i) => (
          <span key={i} className={digits.length === i ? 'focus' : ''}>
            {digits[i] ? (masked ? '•' : digits[i]) : ''}
          </span>
        ))}
      </div>
      <p className={'hint ' + (warning ? 'warn' : '')} aria-live="polite">
        {rules
          ? t(warning || 'higherOrLower.hint', { range: formatRange(limits(length)) })
          : warning
            ? t(warning)
            : secret
              ? t('digitDuel.unique')
              : t('digitDuel.start')}
      </p>
      {secret && rules && (
        <div className="secret-tools">
          <button
            onClick={() => {
              set(randomSecret(length))
              warn('')
            }}
          >
            <Dice5 />
            {t('higherOrLower.random')}
          </button>
          <button aria-label={t(masked ? 'numbers.show' : 'numbers.hide')} onClick={() => mask(!masked)}>
            {masked ? <Eye /> : <EyeOff />}
          </button>
        </div>
      )}
      <div className="keys" dir="ltr">
        {[...'123456789', 'Clear', '0', 'Delete'].map((k) => (
          <button
            key={k}
            type="button"
            aria-label={k.length > 1 ? t('common.' + k.toLowerCase()) : k}
            className={'key ' + (k.length > 1 ? 'edit' : '')}
            disabled={k.length > 1 ? !digits : !can(k)}
            onClick={(e) => {
              press(k)
              e.currentTarget.blur()
            }}
          >
            {k === 'Delete' ? (
              <Delete size={22} className="mx-auto" />
            ) : k === 'Clear' ? (
              t('common.clear')
            ) : (
              k
            )}
          </button>
        ))}
      </div>
      <button
        className="primary w-full mt-4"
        disabled={!validate(digits, rules)}
        onClick={() => press('Enter')}
      >
        {secret ? (
          <>
            <LockKeyhole size={18} />
            {t('numbers.lock')}
          </>
        ) : (
          <>
            <SendHorizontal size={19} />
            {t('numbers.send')}
          </>
        )}
      </button>
    </div>
  )
}

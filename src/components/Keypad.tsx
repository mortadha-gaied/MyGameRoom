import { Delete, LockKeyhole, SendHorizontal } from 'lucide-react'
import { useEffect, useState } from 'react'
import { allowed, valid } from '../game/numbers'

export function Keypad({
  secret,
  submit,
  paused,
}: {
  secret: boolean
  submit: (digits: string) => void
  paused: boolean
}) {
  const [digits, set] = useState('')
  const [warning, warn] = useState('')
  function press(key: string) {
    warn('')
    if (key === 'Clear' || key === 'Escape') set('')
    else if (key === 'Backspace' || key === 'Delete') set(digits.slice(0, -1))
    else if (key === 'Enter') {
      if (valid(digits)) submit(digits)
      else warn('Enter four different digits first.')
    } else if (allowed(digits, key)) set(digits + key)
    else if (!digits && key === '0') warn('The first digit cannot be zero.')
    else if (digits.includes(key)) warn('Use each digit only once.')
  }
  useEffect(() => {
    if (paused) return
    const keydown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || !/^(\d|Backspace|Delete|Enter)$/.test(e.key)) return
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
      <div className="inputs" aria-label={'Entered digits ' + digits} aria-live="polite">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={digits.length === i ? 'focus' : ''}>
            {digits[i] || ''}
          </span>
        ))}
      </div>
      <p className={'hint ' + (warning ? 'warn' : '')} aria-live="polite">
        {warning ||
          (secret
            ? 'Four unique digits. No leading zero.'
            : 'Use four different digits. Start with 1–9.')}
      </p>
      <div className="keys">
        {[...'123456789', 'Clear', '0', 'Delete'].map((k) => (
          <button
            key={k}
            type="button"
            aria-label={k}
            className={'key ' + (k.length > 1 ? 'edit' : '')}
            disabled={k.length > 1 ? !digits : !allowed(digits, k)}
            onClick={(e) => {
              press(k)
              e.currentTarget.blur()
            }}
          >
            {k === 'Delete' ? <Delete size={22} className="mx-auto" /> : k}
          </button>
        ))}
      </div>
      <button className="primary w-full mt-4" disabled={!valid(digits)} onClick={() => press('Enter')}>
        {secret ? (
          <>
            <LockKeyhole size={18} />
            Lock secret
          </>
        ) : (
          <>
            <SendHorizontal size={19} />
            Submit guess
          </>
        )}
      </button>
    </div>
  )
}

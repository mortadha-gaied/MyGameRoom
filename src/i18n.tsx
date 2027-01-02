import { useSyncExternalStore } from 'react'
import uk from './assets/flags/gb.svg'
import france from './assets/flags/fr.svg'
import tunisia from './assets/flags/tn.svg'

type Catalog = { language: { name: string; direction: string } }
type Values = Record<string, string | number>
const files = import.meta.glob<Catalog>('./locales/*.json', { eager: true, import: 'default' })
export const languages = Object.fromEntries(
  Object.entries(files).map(([path, d]) => [path.split('/').pop()!.split('.')[0], d])
)
const key = 'arena-language'
let current = 'en'
try {
  const last = localStorage.getItem(key)
  if (last && Object.hasOwn(languages, last)) current = last
} catch {
  /* Volatile preferences */
}
const listeners = new Set<() => void>()
const subscribe = (cb: () => void) => {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}
export function useLocale() {
  return useSyncExternalStore(subscribe, () => current)
}
export function changeLanguage(code: string) {
  if (!Object.hasOwn(languages, code)) return
  current = code
  try {
    localStorage.setItem(key, code)
  } catch {
    /* In-memory language still works */
  }
  listeners.forEach((fn) => fn())
}
const rules = new Map<string, Intl.PluralRules>()
function lookup(code: string, id: string, args: Values) {
  let value: unknown = languages[code]
  for (const segment of id.split('.')) {
    if (!value || typeof value !== 'object' || !Object.hasOwn(value, segment)) return
    value = (value as Record<string, unknown>)[segment]
  }
  if (value && typeof value === 'object' && typeof args.count === 'number') {
    if (!rules.has(code)) rules.set(code, new Intl.PluralRules(code))
    const forms = value as Record<string, string>
    value = forms[rules.get(code)!.select(args.count)] || forms.other
  }
  return typeof value === 'string' && value.trim() ? value : undefined
}
export function translate(code: string, id: string, args: Values = {}) {
  const template = lookup(code, id, args) || lookup('en', id, args) || id
  return template.replace(/{{(\w+)}}/g, (_, name) => String(args[name] ?? ''))
}
export const t = (id: string, args?: Values) => translate(current, id, args)
export function player(name: string) {
  if (name === 'Player 1') return t('common.p1')
  if (name === 'Player 2') return t('common.p2')
  return name
}
const flags: Record<string, string> = { en: uk, fr: france, ar: tunisia }
const codes = [...new Set([...Object.keys(flags), ...Object.keys(languages)])].filter(
  (code) => languages[code]
)

export function Language({ full = false }: { full?: boolean }) {
  const value = useLocale()
  const label = t('language.select')
  return (
    <div className={full ? 'language expanded' : 'language'} role="group" aria-label={label}>
      {full && <strong>{label}</strong>}
      <div className="flag-strip" dir="ltr">
        {codes.map((code) => {
          const { name, direction } = languages[code].language
          return (
            <button
              type="button"
              key={code}
              lang={code}
              title={name}
              aria-label={name}
              aria-pressed={code === value}
              onClick={() => changeLanguage(code)}
            >
              {flags[code] ? <img src={flags[code]} alt="" width="27" height="18" /> : <b>{code}</b>}
              <span dir={direction}>{name}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

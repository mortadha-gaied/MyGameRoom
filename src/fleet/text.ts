import { t, player } from '../i18n'
import type { Match } from './protocol'
import { bombSize, mineLimit, type Kind, type Seat } from './rules'

export const f = (id: string, args?: Record<string, string | number>) => t('fleetClash.' + id, args)
export const shipName = (type: number) => f('ships.' + type)
export const title = (kind: Kind) => f('abilities.' + kind)
export const help = (kind: Kind) => f('help.' + kind, { count: bombSize, limit: mineLimit })
export const sailor = (s: Match, side: Seat) =>
  s.mode === 'ai' && side === 1
    ? t('common.computer', { level: t('common.' + s.rules.difficulty) })
    : player(s.names[side])
export const accuracy = (shots: number, hits: number) =>
  t('common.percent', { value: Math.round((100 * hits) / (shots || 1)) })
export function duration(ms: number) {
  const s = Math.max(0, Math.round(ms / 1000))
  return t('common.time', { minutes: Math.floor(s / 60), seconds: String(s % 60).padStart(2, '0') })
}

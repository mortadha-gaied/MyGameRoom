import { t, player } from '../i18n'
import type { Match, Seat } from './engine'
export const tr = (key: string, args?: Record<string, string | number>) => t('penaltyDuel.' + key, args)
export const nickname = (s: Match, i: Seat) =>
  i && s.mode === 'ai'
    ? t('common.computer', { level: t('common.' + s.level) })
    : i && s.mode === 'practice'
      ? tr('trainer')
      : player(s.names[i])
export const format = (n: number) => tr('format.' + n)
export const time = (sec: number) =>
  t('common.time', { minutes: Math.floor(sec / 60), seconds: String(sec % 60).padStart(2, '0') })

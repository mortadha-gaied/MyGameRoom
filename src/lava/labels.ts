import { player, t } from '../i18n'
import type { Match, Side } from './engine'
export const l = (key: string, vars?: Record<string, number | string>) => t('lavaRescue.' + key, vars)
export const nameOf = (s: Match, i: Side) =>
  i && s.mode === 'ai'
    ? t('common.computer', { level: t('common.' + s.level) })
    : player(s.people[i].name)
export const asset = (name: string) => import.meta.env.BASE_URL + 'lava-' + name + '.webp'

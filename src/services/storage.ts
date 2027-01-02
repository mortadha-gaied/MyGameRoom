import type { Game } from '../types/game'

export interface Preferences {
  name: string
  theme: 'dark' | 'light'
  vibrate: boolean
}
export const defaults: Preferences = { name: '', theme: 'dark', vibrate: true }
export const initialStats = {
  wins: 0,
  losses: 0,
  draws: 0,
  winningRounds: 0,
  best: 0,
  streak: 0,
  recent: [] as string[],
}
export type Stats = typeof initialStats

export function load<T>(key: string, fallback: T, temporary = false): T {
  try {
    const data = (temporary ? sessionStorage : localStorage).getItem('digit:v1:' + key)
    return data ? JSON.parse(data) : fallback
  } catch {
    return fallback
  }
}

export function save(key: string, value: unknown, temporary = false) {
  try {
    const store = temporary ? sessionStorage : localStorage
    if (value === null) store.removeItem('digit:v1:' + key)
    else store.setItem('digit:v1:' + key, JSON.stringify(value))
  } catch {
    /* Storage may be disabled. Keep in-memory play available. */
  }
}
export function record(
  stats: Stats,
  game: Pick<Game, 'id' | 'result'> & { rounds: { length: number } }
): Stats {
  if (!game.result || game.result === 'invalid' || stats.recent.includes(game.id)) return stats
  const next = { ...stats, recent: [...stats.recent.slice(-49), game.id] }
  if (game.result === 'win') {
    next.wins++
    next.streak++
    next.winningRounds += game.rounds.length
    next.best = Math.min(next.best || Infinity, game.rounds.length)
  } else {
    next.streak = 0
    if (game.result === 'loss') next.losses++
    else next.draws++
  }
  return next
}

import type { Battle } from './engine'
import { type Power, powers, other, type Seat } from './rules'
import { type Match } from './protocol'
export const baseStats = {
  games: 0,
  wins: 0,
  shots: 0,
  hits: 0,
  ships: 0,
  streak: 0,
  longest: 0,
  duration: 0,
  powers: {} as Partial<Record<Power, number>>,
  recent: [] as string[],
}
export type Stats = typeof baseStats
export const accuracy = (shots: number, hits: number) => Math.round((100 * hits) / (shots || 1)) + '%'
export function duration(ms: number) {
  const s = Math.max(0, Math.round(ms / 1000))
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')
}
export const favorite = (stats: Stats) =>
  [...powers]
    .sort((a, b) => (stats.powers[b] || 0) - (stats.powers[a] || 0))
    .find((p) => stats.powers[p])
export function totals(b: Battle, side: Seat) {
  const moves = b.log.filter((e) => e.side === side)
  const shots = moves.flatMap((e) => e.report.shots)
  const hits = shots.filter((s) => s.mark === 'hit').length
  const used = Object.values(b.meters[side].uses).reduce((sum, n) => sum + n, 0)
  return { shots: shots.length, hits, ships: b.boards[other(side)].sunk.length, used }
}
export function recordBattle(stats: Stats, s: Match): Stats {
  if (!s.game || s.phase !== 'summary' || stats.recent.includes(s.id)) return stats
  const side = s.mode === 'local' ? 0 : s.me
  const t = totals(s.game, side),
    win = s.game.winner === side,
    streak = win ? stats.streak + 1 : 0
  const counts = { ...stats.powers }
  for (const k of powers) counts[k] = (counts[k] || 0) + (s.game.meters[side].uses[k] || 0)
  return {
    games: stats.games + 1,
    wins: stats.wins + Number(win),
    streak,
    longest: Math.max(streak, stats.longest),
    shots: stats.shots + t.shots,
    hits: stats.hits + t.hits,
    ships: stats.ships + t.ships,
    duration: stats.duration + s.ended - s.started,
    powers: counts,
    recent: [...stats.recent.slice(-64), s.id],
  }
}

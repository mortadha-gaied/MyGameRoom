import { type Match, roundKey } from './session'
import { initialStats, record } from '../services/storage'

export const emptyStats = { ...initialStats, moves: 0, duration: 0 }
export function recordRound(stats: typeof emptyStats, s: Match) {
  const g = s.board
  if (g.result === null || s.invalid) return stats
  const result = g.result === 'draw' ? 'draw' : g.result === s.me ? 'win' : 'loss'
  const updated = record(stats, { id: roundKey(s), result, rounds: g.moves })
  return updated === stats
    ? stats
    : {
        ...updated,
        moves: stats.moves + g.moves.length,
        duration: stats.duration + Math.max(0, g.ended - g.started),
      }
}

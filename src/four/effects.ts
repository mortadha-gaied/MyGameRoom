import { sound } from '../services/audio'
import type { Game, Seat } from './engine'

export function tap() {
  sound(510, 310, 0.045, 0, false, 0.022)
}
export function preview() {
  sound(780, 860, 0.04, 0, false, 0.018)
}
export const fallTime = (row: number) => Math.round(165 + 92 * Math.sqrt(row + 1))
export function dropSound(g: Game, me: Seat, local: boolean, still: boolean) {
  const last = g.moves.at(-1)!
  const delay = still ? 0 : (fallTime(Math.floor(last.index / g.rules.columns)) * 0.76) / 1000
  if (!still) sound(740, 170, delay, 0, false, 0.03)
  // A short filtered click, a hollow body resonance, then a softer rebound.
  sound(2400, 530, 0.063, delay, true, 0.29)
  sound(355, 123, 0.13, delay, false, 0.16)
  sound(1700, 680, 0.05, delay + 0.092, true, 0.105)
  if (g.result === null) sound(460, 580, 0.08, delay + 0.135, false, 0.028)
  else if (g.result === 'draw') sound(420, 410, 0.33, delay + 0.12, false, 0.065)
  else if (local || g.result === me) {
    sound(420, 1360, 0.45, delay + 0.1, false, 0.08)
    sound(1900, 6600, 0.5, delay + 0.17, true, 0.045)
  } else {
    sound(365, 76, 0.5, delay + 0.1, false, 0.1)
    sound(240, 70, 0.32, delay + 0.24, true, 0.08)
  }
}

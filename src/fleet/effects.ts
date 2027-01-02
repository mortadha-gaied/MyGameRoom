import type { Event } from './engine'
import { sound } from '../services/audio'
export { unlock } from '../services/audio'
export function cue(event: Event) {
  const { action, report } = event
  if (action.kind === 'radar') {
    sound(1000, 820, 0.6, 0)
    sound(850, 750, 0.5, 0.26, false, 0.035)
    return
  }
  if (action.kind === 'mine') {
    sound(140, 650, 0.4, 0)
    sound(520, 740, 0.24, 0.08)
    return
  }
  if (report.shots.some((s) => s.mark === 'mine')) {
    sound(450, 26, 0.78, 0.12, true, 0.37)
    sound(160, 31, 0.6, 0.16, false, 0.19)
  }
  sound(200, action.kind === 'line' ? 850 : 3000, 0.32, 0, true, 0.17)
  if (report.shots.some((s) => s.mark === 'hit')) {
    sound(190, 36, 0.54, 0.14, false, 0.17)
    sound(1600, 110, report.losses.length ? 1 : 0.48, 0.15, true, 0.38)
    if (report.losses.length) sound(160, 26, 0.7, 0.34, false, 0.14)
  } else sound(1000, 4900, 0.47, 0.19, true, 0.18)
}
export function finale(win: boolean) {
  sound(win ? 280 : 440, win ? 1100 : 55, 0.78, 0.15)
  sound(win ? 660 : 200, win ? 1900 : 35, 0.88, 0.31, true, 0.22)
}

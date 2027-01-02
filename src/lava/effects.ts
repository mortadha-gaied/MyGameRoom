import { sound } from '../services/audio'

export function bubble() {
  sound(190, 570, 0.082, 0, false, 0.016)
  sound(120, 198, 0.13, 0.13, false, 0.021)
}
export function response(hit: boolean) {
  if (hit) {
    sound(710, 1260, 0.19, 0, false, 0.068)
    sound(1330, 1510, 0.18, 0.11, false, 0.038)
  } else {
    sound(388, 161, 0.25, 0, false, 0.074)
    for (let i = 0; i < 4; i++) sound(1260, 420, 0.09, 0.18 + i * 0.08, true, 0.11)
    sound(620, 420, 0.15, 0.54, false, 0.033)
    bubble()
  }
}
export function finale(win: boolean) {
  if (win) {
    sound(240, 1390, 0.53, 0.12, false, 0.07)
    sound(1400, 8500, 0.6, 0.16, true, 0.045)
    sound(1700, 1020, 0.16, 0.4, false, 0.025)
  } else {
    sound(900, 240, 0.4, 0.64, true, 0.21)
    sound(135, 434, 0.22, 0.69, false, 0.07)
    sound(298, 118, 0.34, 0.86, false, 0.044)
  }
}

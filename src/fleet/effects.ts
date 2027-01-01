import type { Event } from './engine'
import { recon } from './rules'

let context: AudioContext | undefined
export function unlock() {
  if (!window.AudioContext) return
  try {
    context ??= new AudioContext()
    if (context.state === 'suspended') void context.resume()
  } catch {
    /* A browser can disallow audio playback. */
  }
}
// Shape short bursts of filtered noise and frequency sweeps in response to play.
function sound(f: number, end: number, seconds: number, delay: number, noise = false, level = 0.09) {
  const ctx = context
  if (!ctx || ctx.state !== 'running') return
  const now = ctx.currentTime + delay
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(level, now + 0.015)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds)
  gain.connect(ctx.destination)
  const src = noise ? ctx.createBufferSource() : ctx.createOscillator()
  if ('buffer' in src) {
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    src.buffer = buffer
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(f, now)
    filter.frequency.exponentialRampToValueAtTime(end, now + seconds)
    src.connect(filter).connect(gain)
  } else {
    src.frequency.setValueAtTime(f, now)
    src.frequency.exponentialRampToValueAtTime(end, now + seconds)
    src.connect(gain)
  }
  src.start(now)
  src.stop(now + seconds)
}
export function cue(event: Event) {
  const { action, report } = event
  if (recon(action.kind)) {
    sound(1000, 820, 0.6, 0)
    sound(850, 750, 0.5, 0.26, false, 0.035)
    return
  }
  if (action.kind === 'shield' || report.shots.some((s) => s.mark === 'blocked')) {
    sound(140, 650, 0.4, 0)
    sound(520, 740, 0.24, 0.08)
    return
  }
  if (action.kind === 'repair') {
    sound(400, 1450, 0.3, 0)
    sound(2400, 900, 0.3, 0.04, true)
    return
  }
  sound(200, action.kind === 'torpedo' ? 850 : 3000, 0.32, 0, true, 0.17)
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

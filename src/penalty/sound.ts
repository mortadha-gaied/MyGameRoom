import { audioContext, sound } from '../services/audio'
let samples: Promise<AudioBuffer> | undefined
const active = new Set<AudioBufferSourceNode>()
export function hush() {
  for (const source of active) source.stop()
  active.clear()
}
export function crowd(volume: number, cheer = 0) {
  const ctx = audioContext()
  if (!ctx) return
  let player: AudioBufferSourceNode | undefined,
    closed = false
  samples ??= fetch(import.meta.env.BASE_URL + 'penalty-crowd.wav')
    .then((r) => r.arrayBuffer())
    .then((data) => ctx.decodeAudioData(data))
  void samples
    .then((buffer) => {
      if (closed || document.hidden) return
      const src = (player = ctx.createBufferSource())
      src.buffer = buffer
      const gain = ctx.createGain(),
        now = ctx.currentTime
      gain.gain.setValueAtTime(0, now)
      gain.gain.linearRampToValueAtTime(volume, now + 0.13)
      src.connect(gain).connect(ctx.destination)
      active.add(src)
      src.onended = () => active.delete(src)
      if (!cheer) {
        src.loop = true
        src.loopStart = 1.24
        src.loopEnd = 4.39
        src.start(now, 1.24)
      } else {
        gain.gain.setValueAtTime(volume, now + cheer * 0.55)
        gain.gain.linearRampToValueAtTime(0, now + cheer)
        src.start(now, 5.04, cheer)
      }
    })
    .catch(() => {
      samples = undefined
    })
  return () => {
    closed = true
    player?.stop()
  }
}
export function whistle() {
  sound(3330, 3450, 0.24, 0, false, 0.033)
  sound(3220, 3370, 0.27, 0, false, 0.025)
}
export function step() {
  sound(193, 94, 0.11, 0, true, 0.16)
  sound(3600, 850, 0.09, 0, true, 0.1)
}
export function contact() {
  sound(160, 45, 0.24, 0, false, 0.25)
  sound(2000, 230, 0.17, 0, true, 0.48)
}
export function impact(goal: boolean, end: boolean) {
  if (goal) {
    sound(3600, 810, 0.45, 0, true, 0.3)
    crowd(0.72, end ? 4.6 : 1.85)
  } else {
    sound(580, 91, 0.13, 0, true, 0.62)
    sound(260, 74, 0.14, 0, false, 0.21)
    sound(780, 245, 1.24, 0.11, true, 0.32)
    sound(510, 267, 1.01, 0.13, true, 0.26)
    if (end) crowd(0.66, 4.5)
  }
  if (end) {
    sound(3080, 3040, 0.39, 0.35, false, 0.027)
    sound(3050, 3210, 0.62, 0.75, false, 0.025)
  }
}

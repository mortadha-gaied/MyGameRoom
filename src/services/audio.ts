let context: AudioContext | undefined
export const audioContext = () => context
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
export function sound(
  f: number,
  end: number,
  seconds: number,
  delay: number,
  noise = false,
  level = 0.09
) {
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

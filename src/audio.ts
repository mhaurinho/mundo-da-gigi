// Sons sintetizados com WebAudio (sem arquivos)
import { useGame } from './store'
import { duckMusic } from './music'

let ctx: AudioContext | null = null
let master: GainNode | null = null

export function initAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      ctx = new AC()
      master = ctx.createGain()
      master.gain.value = useGame.getState().muted ? 0 : 1
      master.connect(ctx.destination)
    }
    if (ctx.state === 'suspended') void ctx.resume()
  } catch {
    ctx = null
  }
}

function ok() {
  return ctx && !useGame.getState().muted
}

function blip(freq: number, dur: number, type: OscillatorType, vol: number, when = 0, slideTo?: number) {
  if (!ok() || !ctx) return
  const t = ctx.currentTime + when
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(master ?? ctx.destination)
  o.start(t)
  o.stop(t + dur + 0.05)
}

export function meow(pitch = 1, when = 0, len = 1) {
  if (!ok() || !ctx) return
  const t = ctx.currentTime + when
  const o = ctx.createOscillator()
  const f = ctx.createBiquadFilter()
  const g = ctx.createGain()
  o.type = 'sawtooth'
  const base = 520 * pitch
  o.frequency.setValueAtTime(base * 0.8, t)
  o.frequency.linearRampToValueAtTime(base * 1.5, t + 0.14 * len)
  o.frequency.linearRampToValueAtTime(base * 0.7, t + 0.5 * len)
  f.type = 'bandpass'
  f.Q.value = 4
  f.frequency.setValueAtTime(700, t)
  f.frequency.linearRampToValueAtTime(1900, t + 0.16 * len)
  f.frequency.linearRampToValueAtTime(900, t + 0.5 * len)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(0.28, t + 0.05)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55 * len)
  o.connect(f).connect(g).connect(master ?? ctx.destination)
  o.start(t)
  o.stop(t + 0.6 * len + 0.05)
}

/** Cantoria: sequência de miados em tons diferentes. Os tempos casam com a animação (emotes.ts). */
export const SONG: { t: number; p: number; len: number }[] = [
  { t: 0.0, p: 1.0, len: 0.9 },
  { t: 0.85, p: 1.3, len: 0.8 },
  { t: 1.6, p: 0.92, len: 0.8 },
  { t: 2.4, p: 1.55, len: 1.5 },
]

let noiseBuf: AudioBuffer | null = null
function noise() {
  if (!ctx) return null
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const d = noiseBuf.getChannelData(0)
    let last = 0
    for (let i = 0; i < d.length; i++) {
      last = (last + 0.04 * (Math.random() * 2 - 1)) / 1.04 // ruído "marrom"
      d[i] = last * 6
    }
  }
  return noiseBuf
}

/** Ronronar: ruído grave modulado por tremolo ~25Hz + oscilador grave. Retorna função para interromper. */
export function purr(dur = 4): () => void {
  if (!ok() || !ctx || !master) return () => {}
  const t = ctx.currentTime
  const out = ctx.createGain()
  out.gain.setValueAtTime(0.0001, t)
  out.gain.exponentialRampToValueAtTime(1, t + 0.5)
  out.gain.setValueAtTime(1, t + dur - 0.7)
  out.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  out.connect(master)
  const src = ctx.createBufferSource()
  src.buffer = noise()
  src.loop = true
  const bp = ctx.createBiquadFilter()
  bp.type = 'bandpass'
  bp.frequency.value = 170
  bp.Q.value = 0.9
  const am = ctx.createGain()
  am.gain.value = 0.5
  const lfo = ctx.createOscillator()
  lfo.frequency.value = 25
  const lfoDepth = ctx.createGain()
  lfoDepth.gain.value = 0.45
  lfo.connect(lfoDepth).connect(am.gain)
  src.connect(bp).connect(am).connect(out)
  const o = ctx.createOscillator()
  o.type = 'sawtooth'
  o.frequency.value = 50
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 220
  const og = ctx.createGain()
  og.gain.value = 0.1
  const lfo2 = ctx.createGain()
  lfo2.gain.value = 0.08
  lfo.connect(lfo2).connect(og.gain)
  o.connect(lp).connect(og).connect(out)
  for (const n of [src, lfo, o]) { n.start(t); n.stop(t + dur + 0.1) }
  let stopped = false
  return () => {
    if (stopped || !ctx) return
    stopped = true
    const n = ctx.currentTime
    out.gain.cancelScheduledValues(n)
    out.gain.setValueAtTime(Math.max(0.0001, out.gain.value), n)
    out.gain.exponentialRampToValueAtTime(0.0001, n + 0.25)
  }
}

export const sfx = {
  chomp() {
    blip(320, 0.08, 'square', 0.08)
    blip(400, 0.08, 'square', 0.08, 0.1)
    blip(620, 0.14, 'triangle', 0.1, 0.2, 900)
  },
  jump() {
    blip(300, 0.16, 'sine', 0.12, 0, 640)
  },
  pop() {
    blip(500, 0.1, 'sine', 0.12, 0, 900)
  },
  crash() {
    blip(160, 0.25, 'sawtooth', 0.1, 0, 60)
    blip(220, 0.2, 'square', 0.06, 0.08, 80)
  },
  turbo() {
    ;[0, 1, 2, 3, 4].forEach((i) => blip(300 + i * 130, 0.12, 'square', 0.07, i * 0.07))
  },
  fanfare() {
    duckMusic(1800)
    const n = [523, 659, 784, 1047, 784, 1047, 1319]
    n.forEach((f, i) => blip(f, 0.22, 'triangle', 0.14, i * 0.13))
  },
  missionPop() {
    blip(660, 0.09, 'sine', 0.14, 0, 880)
    blip(990, 0.14, 'triangle', 0.12, 0.09, 1320)
    blip(1480, 0.2, 'sine', 0.08, 0.2)
  },
  twinkle() {
    ;[1568, 2093, 2637, 3136].forEach((f, i) => blip(f, 0.32, 'sine', 0.1, i * 0.07))
    blip(1046, 0.5, 'triangle', 0.06, 0.05, 2093)
  },
  portal() {
    blip(180, 1.2, 'sine', 0.1, 0, 1400)
    ;[523, 659, 784, 988, 1175, 1319, 1568].forEach((f, i) => {
      blip(f, 0.8, 'triangle', 0.08, 0.1 + i * 0.09)
      blip(f * 2, 0.6, 'sine', 0.04, 0.12 + i * 0.09)
    })
  },
  boop() {
    blip(700, 0.1, 'sine', 0.1, 0, 500)
  },
}

// mute: um ganho mestre silencia tudo (inclusive sons já agendados, como o ronronar)
if (typeof window !== 'undefined') {
  useGame.subscribe((st, prev) => {
    if (st.muted !== prev.muted && master && ctx) master.gain.setTargetAtTime(st.muted ? 0 : 1, ctx.currentTime, 0.02)
  })
}

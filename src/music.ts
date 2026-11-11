// Trilha sonora: playlist em loop (track1 → track2 → track1...), separada dos efeitos sonoros.
// No mundo mágico toca APENAS track2 em loop, com fade entre os mundos.
import { useGame } from './store'

const TRACKS = ['/assets/music/track1.mp3', '/assets/music/track2.mp3']
const BASE_VOL = 0.35
const DUCK_VOL = 0.15

let audio: HTMLAudioElement | null = null
let idx = 0
let started = false
let duckTimer: ReturnType<typeof setTimeout> | null = null
let ducked = false
let magic = false
let fadeMul = 1
let fadeIv: ReturnType<typeof setInterval> | null = null
let swapTimer: ReturnType<typeof setTimeout> | null = null

function vol() {
  return (ducked ? DUCK_VOL : BASE_VOL) * fadeMul
}

function ensure() {
  if (audio) return audio
  audio = new Audio(TRACKS[idx])
  audio.preload = 'auto'
  audio.volume = vol()
  audio.loop = magic
  audio.addEventListener('ended', () => {
    if (magic) return
    idx = (idx + 1) % TRACKS.length
    if (!audio) return
    audio.src = TRACKS[idx]
    if (useGame.getState().musicOn) void audio.play().catch(() => {})
  })
  return audio
}

function sync() {
  if (!started) return
  const a = ensure()
  if (useGame.getState().musicOn) void a.play().catch(() => {})
  else a.pause()
}

function fadeTo(target: number, ms: number, done?: () => void) {
  if (fadeIv) clearInterval(fadeIv)
  const from = fadeMul
  const t0 = performance.now()
  fadeIv = setInterval(() => {
    const k = Math.min(1, (performance.now() - t0) / ms)
    fadeMul = from + (target - from) * k
    if (audio) audio.volume = Math.max(0, Math.min(1, vol()))
    if (k >= 1) {
      if (fadeIv) clearInterval(fadeIv)
      fadeIv = null
      done?.()
    }
  }, 40)
}

/** Troca de mundo: fade out (~1s) da faixa atual, depois fade in da faixa do mundo novo. */
export function setMagicMusic(on: boolean) {
  magic = on
  if (swapTimer) clearTimeout(swapTimer)
  if (!started || !audio) {
    idx = on ? 1 : 0
    return
  }
  fadeTo(0, 1000, () => {
    const a = ensure()
    idx = on ? 1 : 0
    a.loop = on
    a.src = TRACKS[idx]
    if (useGame.getState().musicOn) void a.play().catch(() => {})
    fadeTo(1, 1000)
  })
}

/** Chamar dentro de um gesto do usuário (clique em "Brincar com a Gigi"). */
export function startMusic() {
  started = true
  sync()
}

/** Abaixa a música enquanto a fanfarra toca e depois volta ao normal. */
export function duckMusic(ms = 1800) {
  ducked = true
  if (audio) audio.volume = Math.max(0, Math.min(1, vol()))
  if (duckTimer) clearTimeout(duckTimer)
  duckTimer = setTimeout(() => {
    ducked = false
    if (audio) audio.volume = Math.max(0, Math.min(1, vol()))
  }, ms)
}

if (typeof window !== 'undefined') {
  useGame.subscribe((st, prev) => {
    if (st.musicOn !== prev.musicOn) sync()
  })
}

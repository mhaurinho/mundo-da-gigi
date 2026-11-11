import { game } from './game'
import { useGame, type EmoteKind } from './store'
import { meow, purr, SONG, initAudio } from './audio'
import { emit } from './Effects'
import { completeMission } from './missions'

export const EMOTES: { kind: EmoteKind; icon: string; label: string; key: number }[] = [
  { kind: 'lie', icon: '💤', label: 'Deitar', key: 1 },
  { kind: 'sing', icon: '🎵', label: 'Cantar', key: 2 },
  { kind: 'lick', icon: '🧼', label: 'Lamber', key: 3 },
  { kind: 'knead', icon: '🍞', label: 'Amassar', key: 4 },
  { kind: 'purr', icon: '💗', label: 'Ronronar', key: 5 },
]

const DUR: Record<EmoteKind, number> = { lie: Infinity, sing: 3.9, lick: 4.8, knead: 5.2, purr: 4 }
const MSG: Record<EmoteKind, string> = {
  lie: 'Gigi deitou para um cochilo... 💤',
  sing: 'Gigi está cantando uma serenata! 🎵😽',
  lick: 'Gigi se lambendo toda elegante 🧼✨',
  knead: 'Amassando pãozinho... 🍞💕',
  purr: 'Prrrrrr... Gigi está ronronando 💗',
}

let stopPurr: (() => void) | null = null

export function startEmote(kind: EmoteKind) {
  const gs = useGame.getState()
  if (gs.screen !== 'play' || game.frozen || game.hidden) return
  if (game.crazyT > 0) {
    gs.say('A Gigi está doidona demais pra isso 🌿😵')
    return
  }
  initAudio()
  stopEmote(false)
  game.emote = kind
  game.emoteT = 0
  game.vel.set(0, 0, 0)
  gs.setEmoteUi(kind)
  gs.say(MSG[kind])
  if (kind === 'sing') SONG.forEach((n) => meow(n.p, n.t, n.len))
  if (kind === 'purr') stopPurr = purr(DUR.purr)
}

export function stopEmote(clearUi = true) {
  if (stopPurr) { stopPurr(); stopPurr = null }
  if (!game.emote) return
  game.emote = null
  if (clearUi) useGame.getState().setEmoteUi(null)
}

export function toggleEmote(kind: EmoteKind) {
  if (game.emote === kind) stopEmote()
  else startEmote(kind)
}

let fxT = 0

/** Avança o tempo do emote, termina quando acaba e emite partículas. */
export function updateEmote(dt: number) {
  const k = game.emote
  if (!k) return
  if (game.frozen || game.hidden) { stopEmote(); return }
  game.emoteT += dt
  const t = game.emoteT
  fxT -= dt
  const hx = game.pos.x + Math.sin(game.heading) * 0.9
  const hz = game.pos.z + Math.cos(game.heading) * 0.9
  if (k === 'lie' && fxT <= 0) {
    fxT = 0.85
    emit('zzz', hx, game.pos.y + 0.9, hz, 1, 0.2)
  } else if (k === 'sing' && fxT <= 0 && mouthOpen(t) > 0.3) {
    fxT = 0.2
    emit('note', hx, game.pos.y + 1.6, hz, 1, 1.2)
  } else if (k === 'lick' && fxT <= 0) {
    fxT = 0.28
    emit('star', hx, game.pos.y + 1.5, hz, 2, 0.8, 0.6)
  } else if (k === 'knead' && fxT <= 0) {
    fxT = 0.55
    emit('heart', game.pos.x, game.pos.y + 1.1, game.pos.z, 1, 0.6)
  } else if (k === 'purr' && fxT <= 0) {
    fxT = 0.4
    emit('heart', hx, game.pos.y + 1.1, hz, 1, 0.5, 0.7)
  }
  if (k === 'sing' && t > 2.4) completeMission('sing')
  if (t >= DUR[k]) {
    if (k === 'purr') useGame.getState().addHappiness(2)
    stopEmote()
  }
}

/** 0..1 abertura da boca durante a cantoria. */
export function mouthOpen(t: number) {
  for (const n of SONG) {
    const d = t - n.t
    const len = 0.55 * n.len + 0.1
    if (d >= 0 && d < len) return Math.sin((d / len) * Math.PI)
  }
  return 0
}

export interface Pose {
  drop: number
  pitch: number
  legs: [number, number, number, number]
  headX: number
  headY: number
  eye: number
  curl: number
  mouth: number
  shake: number
  bob: number
}
const pose: Pose = { drop: 0, pitch: 0, legs: [0, 0, 0, 0], headX: 0, headY: 0, eye: 1, curl: 0, mouth: 0, shake: 0, bob: 0 }

/** Pose-alvo (espaço do corpo) para cada emote; reutiliza o mesmo objeto. */
export function poseFor(k: EmoteKind, t: number, time: number): Pose {
  const p = pose
  p.drop = 0; p.pitch = 0; p.headX = 0; p.headY = 0; p.eye = 1; p.curl = 0; p.mouth = 0; p.shake = 0; p.bob = 0
  p.legs[0] = p.legs[1] = p.legs[2] = p.legs[3] = 0
  switch (k) {
    case 'lie': {
      p.drop = 0.34
      p.legs[0] = p.legs[1] = -1.35
      p.legs[2] = p.legs[3] = 1.05
      p.headX = 0.12
      p.headY = Math.sin(time * 0.5) * 0.12
      p.eye = Math.sin(time * 0.9) > 0.92 ? 0.55 : 0.12
      p.curl = 1
      p.bob = Math.sin(time * 1.6) * 0.012
      break
    }
    case 'sing': {
      const m = mouthOpen(t)
      p.pitch = -0.3 - m * 0.08
      p.legs[0] = p.legs[1] = 0.3
      p.legs[2] = p.legs[3] = 0.05
      p.headX = -0.45 - m * 0.2
      p.headY = Math.sin(t * 2.2) * 0.18
      p.eye = 0.2 + (1 - m) * 0.1
      p.mouth = m
      p.bob = m * 0.07
      break
    }
    case 'lick': {
      p.pitch = -0.5
      p.legs[0] = -1.9 + Math.sin(t * 9) * 0.3 // pata levantada
      p.legs[1] = 0.5
      p.legs[2] = p.legs[3] = -1.0
      p.headX = 0.38 + Math.sin(t * 9) * 0.12
      p.headY = 0.32
      p.eye = 0.22
      break
    }
    case 'knead': {
      p.drop = 0.3
      const a = Math.sin(t * 7)
      p.legs[0] = -1.15 + a * 0.5
      p.legs[1] = -1.15 - a * 0.5
      p.legs[2] = p.legs[3] = 1.05
      p.pitch = a * 0.035
      p.headX = 0.2 + Math.abs(a) * 0.05
      p.eye = 0.2
      p.curl = 0.3
      p.bob = Math.abs(a) * 0.015
      break
    }
    case 'purr': {
      p.drop = 0.3
      p.legs[0] = p.legs[1] = -0.95
      p.legs[2] = p.legs[3] = 1.0
      p.headX = -0.08
      p.eye = 0.12
      p.curl = 0.6
      p.shake = 0.014
      p.bob = Math.sin(time * 5) * 0.01
      break
    }
  }
  return p
}

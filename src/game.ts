import * as THREE from 'three'

/** Estado mutável de alta frequência (fora do React). */
export const game = {
  pos: new THREE.Vector3(0, 0, 8),
  vel: new THREE.Vector3(),
  heading: Math.PI, // olhando para a loja (-z)
  speed: 0,
  vy: 0,
  grounded: true,
  crazyT: 0,
  hopT: 0, // pulinho feliz ao comer
  pawAt: -10, // impacto real com brinquedo: patada curta
  frozen: false,
  hidden: false,
  time: 0,
  landedAt: 0,
  jumpedAt: 0,
  emote: null as null | 'lie' | 'sing' | 'lick' | 'knead' | 'purr',
  emoteT: 0,
  flying: false,
  camSnap: false,
  portalCd: 0, // segundos até o portal poder ser usado de novo
}

export function resetGameState() {
  game.pos.set(0, 0, 8)
  game.vel.set(0, 0, 0)
  game.crazyT = 0
  game.hopT = 0
  game.pawAt = -10
  game.frozen = false
  game.hidden = false
  game.emote = null
  game.emoteT = 0
  game.flying = false
}

if (typeof window !== 'undefined') (window as unknown as { __game: typeof game }).__game = game

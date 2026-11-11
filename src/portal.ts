import * as THREE from 'three'
import { game } from './game'
import { useGame } from './store'
import { sfx, meow } from './audio'
import { setMagicMusic } from './music'
import { emit } from './Effects'
import { completeMission } from './missions'
import { MO, M_SPAWN } from './magicData'

/** Abertura da casinha do arranhador (posição no mundo normal). */
export const PORTAL_DOOR = { x: -0.05, z: 0.95 }
export const NORMAL_RETURN = new THREE.Vector3(-0.05, 0, 3.0)

let seq = 1

/** Viaja entre o mundo normal e o sonho mágico (transição ~1,5s). */
export function travel(to: 'normal' | 'magic') {
  const gs = useGame.getState()
  const name = ({ valentina: 'Valentina', gigi: 'Gigi', dexter: 'Dexter' } as const)[gs.selectedCat]
  if (gs.transition || gs.screen === 'start') return
  game.frozen = true
  game.vel.set(0, 0, 0)
  game.emote = null
  useGame.setState({ transition: { id: seq++, to }, privacy: false })
  sfx.portal()
  setMagicMusic(to === 'magic')
  setTimeout(() => {
    if (to === 'magic') {
      game.pos.set(MO.x + M_SPAWN.x, MO.y + M_SPAWN.y, MO.z + M_SPAWN.z)
      game.flying = true
      game.grounded = false
      game.vy = 0
      game.heading = Math.PI
    } else {
      game.pos.copy(NORMAL_RETURN)
      game.flying = false
      game.grounded = true
      game.vy = 0
      game.heading = 0
    }
    game.hidden = false
    game.camSnap = true
    game.portalCd = 3
    useGame.setState({ world: to })
  }, 750)
  setTimeout(() => {
    game.frozen = false
    useGame.setState({ transition: null })
    if (to === 'magic') {
      completeMission('portal')
      useGame.getState().say(`${name}, bem-vindo(a) ao Sonho Mágico! Voe e encontre as 7 estrelas-peixe ⭐🐟`)
    } else {
      useGame.getState().say('De volta ao mundo da Boutique 🏠')
    }
  }, 1550)
}

/** Coleta da estrela-peixe nº i (local). */
export function collectStar(i: number) {
  const gs = useGame.getState()
  if (gs.stars.includes(i)) return
  const stars = [...gs.stars, i]
  useGame.setState({ stars })
  sfx.twinkle()
  meow(1.5, 0.05, 0.6)
  emit('star', game.pos.x, game.pos.y + 1.2, game.pos.z, 26, 3, 1)
  emit('confetti', game.pos.x, game.pos.y + 1.2, game.pos.z, 30, 2, 0.7)
  game.hopT = 0.9
  if (stars.length >= 7) setTimeout(crownCeremony, 700)
  else gs.say(`${({ valentina: 'Valentina', gigi: 'Gigi', dexter: 'Dexter' } as const)[gs.selectedCat]} caçou uma estrela-peixe! ✨ (${stars.length}/7)`)
}

function crownCeremony() {
  const gs = useGame.getState()
  useGame.setState({ crown: true })
  sfx.fanfare()
  sfx.twinkle()
  meow(1.2)
  const name = ({ valentina: 'Valentina', gigi: 'Gigi', dexter: 'Dexter' } as const)[gs.selectedCat]
  gs.say(`${name}, convidado de honra do Sonho Mágico da Gigi! 👑`)
  completeMission('queen')
  gs.addHappiness(20)
  let n = 0
  const iv = setInterval(() => {
    const a = (n / 24) * Math.PI * 2
    const r = 2 + (n % 6)
    emit('star', game.pos.x + Math.cos(a) * r, game.pos.y + 1 + Math.sin(n) * 2, game.pos.z + Math.sin(a) * r, 14, 1.4, 0.9)
    emit('confetti', game.pos.x + Math.cos(a) * r * 0.6, game.pos.y + 3, game.pos.z + Math.sin(a) * r * 0.6, 24, 1.2, 0.8)
    if (n % 3 === 0) game.hopT = 0.9
    if (++n > 40) clearInterval(iv)
  }, 110)
}

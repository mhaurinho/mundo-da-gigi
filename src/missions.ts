import { useGame, MISSIONS, TOY_MISSION_IDS } from './store'
import { game } from './game'
import { emit } from './Effects'
import { sfx, meow } from './audio'

let toastSeq = 1

/** Completa uma missão (idempotente): ✅ + toast + bônus de felicidade. */
export function completeMission(id: string) {
  const gs = useGame.getState()
  if (gs.done[id]) return
  const def = MISSIONS.find((m) => m.id === id)
  if (!def) return
  const done = { ...gs.done, [id]: true }
  useGame.setState({ done, missionToast: { id: toastSeq++, text: def.label } })
  sfx.missionPop()
  emit('star', game.pos.x, game.pos.y + 1.4, game.pos.z, 12, 2.2)
  emit('confetti', game.pos.x, game.pos.y + 1.4, game.pos.z, 26, 1.6)
  gs.addHappiness(5)
  gs.addPaws(15, `Missão: ${def.label}`)
  if (TOY_MISSION_IDS.every((toyId) => done[toyId])) toysDone()
  if (MISSIONS.every((m) => done[m.id])) allDone()
}

/** Registra um produto experimentado (por variante). 5 diferentes = missão. */
export function tryProduct(variant: string) {
  const gs = useGame.getState()
  if (gs.tried.includes(variant)) return
  const tried = [...gs.tried, variant]
  useGame.setState({ tried })
  if (tried.length >= 5) completeMission('try5')
}

function toysDone() {
  setTimeout(() => {
    const name = ({ valentina: 'Valentina', gigi: 'Gigi', dexter: 'Dexter' } as const)[useGame.getState().selectedCat]
    useGame.getState().say(`${name} é a campeã das brincadeiras! 🏆`)
    meow(1.25)
    emit('confetti', game.pos.x, game.pos.y + 1.5, game.pos.z, 72, 3.2, 1.7)
  }, 450)
}

function allDone() {
  setTimeout(() => {
    const name = ({ valentina: 'Valentina', gigi: 'Gigi', dexter: 'Dexter' } as const)[useGame.getState().selectedCat]
    useGame.getState().say(`Todas as missões completas! ${name} é uma lenda 🏆🧡`)
    meow(1.2)
    let n = 0
    const iv = setInterval(() => {
      const a = Math.random() * 6.28
      const r = 1 + Math.random() * 6
      emit('confetti', game.pos.x + Math.cos(a) * r, 6 + Math.random() * 3, game.pos.z + Math.sin(a) * r, 22, 0.5, 0.1)
      if (++n > 22) clearInterval(iv)
    }, 160)
  }, 900)
}

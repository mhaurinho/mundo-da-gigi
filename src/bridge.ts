import { useGame, type TimeOfDay } from './store'
import { completeMission } from './missions'
import { emit } from './Effects'
import { game } from './game'
import { meow, sfx } from './audio'

/**
 * Ponte bidirecional Tamagotchi Real entre Central Boutique do Gato / LitterWatch
 * e o Mundo da Gigi 3D (via window.postMessage).
 */
export function attachCentralBridge(): () => void {
  const onMessage = (ev: MessageEvent) => {
    const data = ev.data
    if (!data || typeof data !== 'object' || typeof data.type !== 'string') return
    const gs = useGame.getState()

    if (data.type === 'LITTERWATCH_VISIT') {
      if (gs.screen === 'start') gs.start()
      completeMission('wc')
      gs.addPaws(15, 'LitterWatch visita real')
      gs.addHappiness(5)
      gs.say('📡 LitterWatch detectou visita real! Missão do banheirinho +15 🐾')
      emit('star', game.pos.x, game.pos.y + 1.5, game.pos.z, 18, 2.4)
      emit('confetti', game.pos.x, game.pos.y + 1.6, game.pos.z, 32, 2.0)
      meow(1.18)
      sfx.missionPop()
    } else if (data.type === 'HYDRAWATCH_DRINK') {
      if (gs.screen === 'start') gs.start()
      gs.addPaws(10, 'HydraWatch hidratação real')
      gs.addHappiness(5)
      gs.say('💧 HydraWatch: hidratação na fonte registrada! +10 🐾')
      emit('heart', game.pos.x, game.pos.y + 1.4, game.pos.z, 14, 2.0)
      meow(1.25)
      sfx.pop()
    } else if (data.type === 'SET_TIME_OF_DAY') {
      const t = data.timeOfDay as TimeOfDay
      if (t === 'day' || t === 'sunset' || t === 'night') {
        gs.setTimeOfDay(t)
      }
    }
  }

  window.addEventListener('message', onMessage)
  return () => window.removeEventListener('message', onMessage)
}

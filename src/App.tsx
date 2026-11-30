import { useEffect } from 'react'
import Scene from './Scene'
import { HUD, StartScreen } from './HUD'
import { attachKeyboard } from './input'
import { useGame } from './store'
import { initAudio, meow } from './audio'
import { EMOTES, toggleEmote } from './emotes'
import { attachCentralBridge } from './bridge'

export default function App() {
  useEffect(() => attachCentralBridge(), [])
  useEffect(() => {
    return attachKeyboard(() => {
      if (useGame.getState().screen === 'start') {
        initAudio()
        useGame.getState().start()
        meow(1)
      }
    })
  }, [])
  useEffect(() => {
    // política de autoplay: o áudio só inicia após o primeiro toque/clique/tecla
    const unlock = () => initAudio()
    const key = (e: KeyboardEvent) => {
      if (e.repeat || useGame.getState().screen !== 'play' || useGame.getState().world !== 'normal') return
      const d = e.code.replace('Numpad', '').replace('Digit', '')
      const em = EMOTES.find((x) => String(x.key) === d)
      if (em) toggleEmote(em.kind)
    }
    window.addEventListener('pointerdown', unlock)
    window.addEventListener('keydown', unlock)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
      window.removeEventListener('keydown', key)
    }
  }, [])
  return (
    <div className="app">
      <Scene />
      <HUD />
      <StartScreen />
    </div>
  )
}

import { useEffect, useState } from 'react'
import { useGame, STAR_TOTAL } from './store'
import { Joystick, ActionButtons, FlyButtons } from './Joystick'
import { isTouch } from './Scene'
import { initAudio, sfx, meow } from './audio'
import { startMusic } from './music'
import { EmoteBar } from './EmoteBar'
import { MissionsButton, MissionsPanel, MissionToast } from './MissionsPanel'

export function StartScreen() {
  const screen = useGame((s) => s.screen)
  const start = useGame((s) => s.start)
  if (screen !== 'start') return null
  const go = () => {
    initAudio()
    startMusic()
    start()
    meow(1)
    sfx.pop()
  }
  return (
    <div className="start">
      <div className="start-card">
        <div className="paws">🐾</div>
        <h1>
          Mundo da <span>Gigi</span> 🐾
        </h1>
        <p className="sub">Um presente para a Boutique do Gato</p>
        <p className="dedic">Feito com carinho para a Camilla 🧡</p>
        <div className="controls">
          {isTouch ? (
            <>
              <div><b>👆 Joystick</b> arraste na esquerda para andar</div>
              <div><b>💨 Correr</b> empurre o joystick até o fim</div>
              <div><b>⬆️ Pular</b> botão do lado direito</div>
              <div><b>😺 Ações</b> deitar, cantar, ronronar... nos botõezinhos</div>
            </>
          ) : (
            <>
              <div><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> ou setas — andar</div>
              <div><kbd>Shift</kbd> — correr</div>
              <div><kbd>Espaço</kbd> — pular</div>
              <div><kbd>1</kbd>–<kbd>5</kbd> — ações da Gigi (deitar, cantar, lamber, amassar, ronronar)</div>
            </>
          )}
        </div>
        <p className="goal">Ajude a Gigi a encontrar os produtos da loja e encher o medidor de felicidade! 🧡</p>
        <button className="play" onClick={go} autoFocus>
          ▶ Brincar com a Gigi
        </button>
        <p className="credit">boutiquedogato.com.br</p>
      </div>
    </div>
  )
}

function Happiness() {
  const h = useGame((s) => s.happiness)
  const snacks = useGame((s) => s.snacks)
  const muted = useGame((s) => s.muted)
  const toggle = useGame((s) => s.toggleMute)
  const musicOn = useGame((s) => s.musicOn)
  const toggleMusic = useGame((s) => s.toggleMusic)
  return (
    <div className="hud-top">
      <div className="panel happy">
        <div className="happy-title">
          <span>Felicidade da Gigi</span>
          <b>{Math.round(h)}%</b>
        </div>
        <div className="bar">
          <div className="fill" style={{ width: `${h}%` }}>
            <div className="shine" />
          </div>
          <div className="hearts">
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className={h >= (i + 1) * 20 ? 'on' : h >= i * 20 + 10 ? 'half' : ''}>♥</span>
            ))}
          </div>
        </div>
        <div className="snacks">🐟 Petiscos comidos: <b>{snacks}</b></div>
      </div>
      <div className="side-btns">
        <button className="panel mute" onClick={toggle} aria-label="som">
          {muted ? '🔇' : '🔊'}
        </button>
        <button className="panel mute" onClick={toggleMusic} aria-label="música" aria-pressed={musicOn}>
          {musicOn ? '🎵' : '🔈'}
        </button>
        <MissionsButton />
      </div>
    </div>
  )
}

function Toast() {
  const toast = useGame((s) => s.toast)
  if (!toast) return null
  return (
    <div className="toast" key={toast.id}>
      {toast.text}
    </div>
  )
}

function Oops() {
  const oops = useGame((s) => s.oops)
  if (!oops) return null
  return (
    <div className="oops" key={oops}>
      Gigi!!! 😤
    </div>
  )
}

function Crazy() {
  const left = useGame((s) => s.crazyLeft)
  if (!left) return null
  return (
    <>
      <div className="crazy-vignette" />
      <div className="crazy-badge">🌿😵 Modo turbo! <b>{left}s</b></div>
    </>
  )
}

function Privacy() {
  const p = useGame((s) => s.privacy)
  if (!p) return null
  return (
    <div className="privacy">
      <div className="privacy-card">
        <div className="big">🙈</div>
        <h2>Momento privacidade</h2>
        <p>A Gigi precisa de um minutinho...</p>
      </div>
    </div>
  )
}

function Win() {
  const screen = useGame((s) => s.screen)
  const keep = useGame((s) => s.keepPlaying)
  if (screen !== 'won') return null
  return (
    <div className="win">
      <div className="win-card">
        <div className="big">😻🧡</div>
        <h2>Camilla, a Gigi está no máximo da felicidade!</h2>
        <p>Obrigado por cuidar tão bem dos gatinhos 🧡</p>
        <a className="play" href="https://boutiquedogato.com.br" target="_blank" rel="noreferrer">
          Visitar boutiquedogato.com.br
        </a>
        <button className="ghost" onClick={keep}>Continuar brincando 🐾</button>
      </div>
    </div>
  )
}

function PortalFx() {
  const tr = useGame((s) => s.transition)
  if (!tr) return null
  return (
    <div className="portal-fx" key={tr.id}>
      <div className="pfx-bg" />
      <div className="pfx-swirl" />
      {Array.from({ length: 30 }, (_, i) => (
        <i key={i} style={{ ['--a' as string]: `${(i / 30) * 360}deg`, ['--d' as string]: `${(i % 6) * 0.05}s`, ['--s' as string]: `${0.6 + (i % 5) * 0.18}` }}>
          {i % 3 === 0 ? '⭐' : '✨'}
        </i>
      ))}
    </div>
  )
}

function StarsHud() {
  const world = useGame((s) => s.world)
  const stars = useGame((s) => s.stars)
  const crown = useGame((s) => s.crown)
  if (world !== 'magic') return null
  return (
    <div className="stars-hud panel">
      <b>⭐ {stars.length}/{STAR_TOTAL}</b>
      <span className="pips">
        {Array.from({ length: STAR_TOTAL }, (_, i) => <i key={i} className={stars.includes(i) ? 'on' : ''}>🐟</i>)}
      </span>
      {crown && <em>👑</em>}
    </div>
  )
}

export function HUD() {
  const screen = useGame((s) => s.screen)
  const world = useGame((s) => s.world)
  const [hint, setHint] = useState(true)
  useEffect(() => {
    if (screen === 'play') {
      setHint(true)
      const t = setTimeout(() => setHint(false), 9000)
      return () => clearTimeout(t)
    }
  }, [screen, world])
  if (screen === 'start') return null
  return (
    <>
      <Happiness />
      <MissionsPanel />
      <Toast />
      <MissionToast />
      <Oops />
      <Crazy />
      <Privacy />
      <StarsHud />
      {hint && screen === 'play' && !isTouch && world === 'magic' && (
        <div className="hint">WASD / setas voam • Espaço sobe • Shift desce — ache as 7 estrelas-peixe! 🌈</div>
      )}
      {hint && screen === 'play' && !isTouch && world === 'normal' && (
        <div className="hint">WASD / setas • Shift corre • Espaço pula • 1–5 ações — encontre os produtos! 🐾</div>
      )}
      {screen === 'play' && world === 'normal' && <EmoteBar />}
      {isTouch && screen === 'play' && (
        <>
          <Joystick />
          {world === 'magic' ? <FlyButtons /> : <ActionButtons />}
        </>
      )}
      <PortalFx />
      <Win />
    </>
  )
}

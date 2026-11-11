import { useEffect, useState } from 'react'
import { CATS, type CatId } from './Cat'
import { useGame, STAR_TOTAL, TOY_MISSION_IDS } from './store'
import { Joystick, ActionButtons, FlyButtons } from './Joystick'
import { isTouch } from './Scene'
import { initAudio, sfx, meow } from './audio'
import { startMusic } from './music'
import { EmoteBar } from './EmoteBar'
import { MissionsButton, MissionsPanel, MissionToast } from './MissionsPanel'
import { resetGameState } from './game'
import UsabilityPanel from './UsabilityPanel'

function CatPreview({ id }: { id: CatId }) {
  return <div className={`cat-preview ${id}`} aria-hidden="true"><i className="cat-tail" /><i className="cat-body" /><i className="cat-head"><b /><b /></i><i className="cat-paws">🐾</i></div>
}

export function StartScreen() {
  const screen = useGame((s) => s.screen)
  const selected = useGame((s) => s.selectedCat)
  const choose = useGame((s) => s.chooseCat)
  const start = useGame((s) => s.start)
  if (screen !== 'start') return null
  const go = () => { initAudio(); startMusic(); start(); meow(1); sfx.pop() }
  return <div className="start"><div className="start-card chooser-card">
    <div className="paws">🐾</div><h1>Quem vai brincar hoje?</h1>
    <p className="sub">Escolha um dos gatinhos da Camilla 🧡</p>
    <div className="cat-cards">
      {(['valentina', 'gigi', 'dexter'] as CatId[]).map((id) => {
        const cat = CATS[id]; const active = selected === id
        return <button key={id} className={`cat-card ${active ? 'selected' : ''}`} onClick={() => choose(id)} aria-pressed={active}>
          {id === 'gigi' && <span className="principal">Principal</span>}<CatPreview id={id} />
          <strong>{cat.name}</strong><small>{cat.profile}</small><span className="card-paws">🐾</span>
        </button>
      })}
    </div>
    <div className="controls compact">{isTouch ? <div><b>👆 Joystick</b> para andar • botão direito para pular</div> : <div><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> andar • <kbd>Shift</kbd> correr • <kbd>Espaço</kbd> pular</div>}</div>
    <button className="play" onClick={go} autoFocus>▶ Brincar com {CATS[selected].name}</button><p className="credit">boutiquedogato.com.br</p>
  </div></div>
}

function Happiness() {
  const h = useGame((s) => s.happiness); const snacks = useGame((s) => s.snacks); const muted = useGame((s) => s.muted)
  const toggle = useGame((s) => s.toggleMute); const musicOn = useGame((s) => s.musicOn); const toggleMusic = useGame((s) => s.toggleMusic)
  const name = CATS[useGame((s) => s.selectedCat)].name
  const toyDone = useGame((s) => TOY_MISSION_IDS.filter((id) => s.done[id]).length)
  const choose = useGame((s) => s.chooseCat); const id = useGame((s) => s.selectedCat)
  const swap = () => { resetGameState(); choose(id) }
  return <div className="hud-top"><div className="panel happy"><div className="happy-title"><span>Felicidade da {name}</span><b>{Math.round(h)}%</b></div><div className="bar"><div className="fill" style={{ width: `${h}%` }}><div className="shine" /></div><div className="hearts">{[0,1,2,3,4].map((i) => <span key={i} className={h >= (i + 1) * 20 ? 'on' : h >= i * 20 + 10 ? 'half' : ''}>♥</span>)}</div></div><div className="snacks">🐟 Petiscos comidos: <b>{snacks}</b></div><div className="snacks toys-count" title="Brincadeiras do Cantinho de Brincar">🧶 Brincadeiras: <b>{toyDone}/5</b></div></div><div className="side-btns"><button className="panel mute" onClick={swap} aria-label="Trocar gatinho" title="Trocar gatinho">🐾</button><button className="panel mute" onClick={toggle} aria-label="som">{muted ? '🔇' : '🔊'}</button><button className="panel mute" onClick={toggleMusic} aria-label="música" aria-pressed={musicOn}>{musicOn ? '🎵' : '🔈'}</button><MissionsButton /></div></div>
}
function Toast() { const toast = useGame((s) => s.toast); return toast ? <div className="toast" key={toast.id}>{toast.text}</div> : null }
function Oops() { const oops = useGame((s) => s.oops); const name = CATS[useGame((s) => s.selectedCat)].name; return oops ? <div className="oops" key={oops}>{name}!!! 😤</div> : null }
function Crazy() { const left = useGame((s) => s.crazyLeft); return left ? <><div className="crazy-vignette" /><div className="crazy-badge">🌿😵 Modo turbo! <b>{left}s</b></div></> : null }
function Privacy() { const p = useGame((s) => s.privacy); const name = CATS[useGame((s) => s.selectedCat)].name; return p ? <div className="privacy"><div className="privacy-card"><div className="big">🙈</div><h2>Momento privacidade</h2><p>{name} precisa de um minutinho...</p></div></div> : null }
function Win() { const screen = useGame((s) => s.screen); const keep = useGame((s) => s.keepPlaying); const name = CATS[useGame((s) => s.selectedCat)].name; if (screen !== 'won') return null; return <div className="win"><div className="win-card"><div className="big">😻🧡</div><h2>Camilla, {name} está no máximo da felicidade!</h2><p>Obrigado por cuidar tão bem dos gatinhos 🧡</p><a className="play" href="https://boutiquedogato.com.br" target="_blank" rel="noreferrer">Visitar boutiquedogato.com.br</a><button className="ghost" onClick={keep}>Continuar brincando 🐾</button></div></div> }
function PortalFx() { const tr = useGame((s) => s.transition); return tr ? <div className="portal-fx" key={tr.id}><div className="pfx-bg" /><div className="pfx-swirl" />{Array.from({ length: 30 }, (_, i) => <i key={i} style={{ ['--a' as string]: `${(i / 30) * 360}deg`, ['--d' as string]: `${(i % 6) * 0.05}s`, ['--s' as string]: `${0.6 + (i % 5) * 0.18}` }}>{i % 3 === 0 ? '⭐' : '✨'}</i>)}</div> : null }
function StarsHud() { const world = useGame((s) => s.world); const stars = useGame((s) => s.stars); const crown = useGame((s) => s.crown); return world === 'magic' ? <div className="stars-hud panel"><b>Estrelas-peixe: {stars.length}/{STAR_TOTAL}</b><span className="pips">{Array.from({ length: STAR_TOTAL }, (_, i) => <i key={i} className={stars.includes(i) ? 'on' : ''}>🐟</i>)}</span>{crown && <em>👑</em>}</div> : null }

export function HUD() {
  const screen = useGame((s) => s.screen); const world = useGame((s) => s.world); const [hint, setHint] = useState(true)
  useEffect(() => { if (screen === 'play') { setHint(true); const t = setTimeout(() => setHint(false), 9000); return () => clearTimeout(t) } }, [screen, world])
  if (screen === 'start') return null
  return <><Happiness /><UsabilityPanel /><MissionsPanel /><Toast /><MissionToast /><Oops /><Crazy /><Privacy /><StarsHud />{hint && screen === 'play' && !isTouch && world === 'magic' && <div className="hint">WASD / setas voam • Espaço sobe • Shift desce — ache as 7 estrelas-peixe! 🌈</div>}{hint && screen === 'play' && !isTouch && world === 'normal' && <div className="hint">WASD / setas • Shift corre • Espaço pula • 1–5 ações — encontre os produtos! 🐾</div>}{screen === 'play' && world === 'normal' && <EmoteBar />}{isTouch && screen === 'play' && <>{<Joystick />}{world === 'magic' ? <FlyButtons /> : <ActionButtons />}</>}<PortalFx /><Win /></>
}

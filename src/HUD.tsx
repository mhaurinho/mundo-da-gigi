import { useEffect, useState } from 'react'
import { CATS, type CatId } from './Cat'
import { ACCESSORIES, useGame, STAR_TOTAL, TOY_MISSION_IDS } from './store'
import { Joystick, ActionButtons, FlyButtons } from './Joystick'
import { isTouch } from './Scene'
import { initAudio, sfx, meow } from './audio'
import { startMusic } from './music'
import { EmoteBar } from './EmoteBar'
import { MissionsButton, MissionsPanel, MissionToast } from './MissionsPanel'
import { resetGameState } from './game'
import UsabilityPanel from './UsabilityPanel'

function CatPreview({ id }: { id: CatId }) {
  return (
    <div className={`cat-preview ${id}`} aria-hidden="true">
      <i className="cat-tail" />
      <i className="cat-body" />
      <i className="cat-head"><b /><b /></i>
      <i className="cat-paws">🐾</i>
    </div>
  )
}

function captureBrandedPhoto(catName: string) {
  const glCanvas = document.querySelector('canvas') as HTMLCanvasElement | null
  if (!glCanvas) return
  try {
    const out = document.createElement('canvas')
    const w = glCanvas.width || 1280
    const h = glCanvas.height || 720
    out.width = w
    out.height = h
    const ctx = out.getContext('2d')
    if (!ctx) return
    ctx.drawImage(glCanvas, 0, 0, w, h)

    // Branded Boutique do Gato bottom postcard ribbon
    const barH = Math.max(54, Math.round(h * 0.085))
    const grad = ctx.createLinearGradient(0, h - barH, w, h)
    grad.addColorStop(0, 'rgba(11, 16, 23, 0.9)')
    grad.addColorStop(1, 'rgba(24, 34, 48, 0.9)')
    ctx.fillStyle = grad
    ctx.fillRect(0, h - barH, w, barH)

    ctx.fillStyle = '#F47B20'
    ctx.fillRect(0, h - barH, w, 4)

    ctx.fillStyle = '#FFFFFF'
    ctx.font = `800 ${Math.max(18, Math.round(barH * 0.36))}px Nunito, Segoe UI, sans-serif`
    ctx.fillText(`🐾 Mundo da Gigi 3D — ${catName} na Boutique do Gato`, 24, h - Math.round(barH * 0.4))

    ctx.fillStyle = '#7FE3E3'
    ctx.font = `700 ${Math.max(14, Math.round(barH * 0.26))}px Nunito, Segoe UI, sans-serif`
    const tag = 'boutiquedogato.com.br • Cupom GIGI10'
    const tw = ctx.measureText(tag).width
    ctx.fillText(tag, Math.max(24, w - tw - 24), h - Math.round(barH * 0.4))

    const link = document.createElement('a')
    link.download = `mundo-da-gigi-${catName.toLowerCase()}.png`
    link.href = out.toDataURL('image/png')
    link.click()
  } catch {
    // ignore canvas security errors
  }
}

export function StartScreen() {
  const screen = useGame((s) => s.screen)
  const selected = useGame((s) => s.selectedCat)
  const choose = useGame((s) => s.chooseCat)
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
      <div className="start-card chooser-card">
        <div className="paws">🐾</div>
        <h1>Quem vai brincar hoje?</h1>
        <p className="sub">Escolha um dos gatinhos da Camilla 🧡</p>
        <div className="cat-cards">
          {(['valentina', 'gigi', 'dexter'] as CatId[]).map((id) => {
            const cat = CATS[id]
            const active = selected === id
            return (
              <button
                key={id}
                className={`cat-card ${active ? 'selected' : ''}`}
                onClick={() => choose(id)}
                aria-pressed={active}
              >
                {id === 'gigi' && <span className="principal">Principal</span>}
                <CatPreview id={id} />
                <strong>{cat.name}</strong>
                <small>{cat.profile}</small>
                <span className="card-paws">🐾</span>
              </button>
            )
          })}
        </div>
        <div className="controls compact">
          {isTouch ? (
            <div><b>👆 Joystick</b> para andar • botão direito para pular</div>
          ) : (
            <div>
              <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> andar • <kbd>Shift</kbd> correr • <kbd>Espaço</kbd> pular
            </div>
          )}
        </div>
        <button className="play" onClick={go} autoFocus>
          ▶ Brincar com {CATS[selected].name}
        </button>
        <p className="credit">v9 • Dia/Noite • Laser 🔴 • Guarda-Roupa 3D • boutiquedogato.com.br</p>
      </div>
    </div>
  )
}

function WardrobePanel() {
  const open = useGame((s) => s.wardrobeOpen)
  const setOpen = useGame((s) => s.setWardrobeOpen)
  const accessories = useGame((s) => s.accessories)
  const toggleAccessory = useGame((s) => s.toggleAccessory)
  const name = CATS[useGame((s) => s.selectedCat)].name
  if (!open) return null

  return (
    <div className="panel missions wardrobe-panel">
      <div className="m-head">
        <b>🎀 Guarda-Roupa de {name}</b>
        <button onClick={() => setOpen(false)} aria-label="fechar guarda-roupa">✕</button>
      </div>
      <ul>
        {ACCESSORIES.map((item) => {
          const equipped = accessories.includes(item.id)
          return (
            <li
              key={item.id}
              className={`wardrobe-item ${equipped ? 'ok' : ''}`}
              onClick={() => {
                toggleAccessory(item.id)
                sfx.pop()
              }}
            >
              <span className="mi">{item.icon}</span>
              <span className="mt">
                <strong>{item.label}</strong>
                <small className="w-desc">{item.desc}</small>
              </span>
              <span className="w-pill">{equipped ? 'Usando' : 'Equipar'}</span>
            </li>
          )
        })}
      </ul>
      <p className="m-foot">Clique em qualquer acessório para vestir no gato 3D!</p>
    </div>
  )
}

function Happiness() {
  const h = useGame((s) => s.happiness)
  const snacks = useGame((s) => s.snacks)
  const paws = useGame((s) => s.paws)
  const muted = useGame((s) => s.muted)
  const toggle = useGame((s) => s.toggleMute)
  const musicOn = useGame((s) => s.musicOn)
  const toggleMusic = useGame((s) => s.toggleMusic)
  const timeOfDay = useGame((s) => s.timeOfDay)
  const cycleTime = useGame((s) => s.cycleTimeOfDay)
  const laserActive = useGame((s) => s.laserActive)
  const toggleLaser = useGame((s) => s.toggleLaser)
  const wardrobeOpen = useGame((s) => s.wardrobeOpen)
  const setWardrobeOpen = useGame((s) => s.setWardrobeOpen)
  const triggerPhotoFlash = useGame((s) => s.triggerPhotoFlash)
  const say = useGame((s) => s.say)
  const world = useGame((s) => s.world)

  const id = useGame((s) => s.selectedCat)
  const name = CATS[id].name
  const article = id === 'dexter' ? 'do' : 'da'
  const toyDone = useGame((s) => TOY_MISSION_IDS.filter((mid) => s.done[mid]).length)
  const choose = useGame((s) => s.chooseCat)
  const swap = () => {
    resetGameState()
    choose(id)
  }

  const timeIcon = timeOfDay === 'day' ? '☀️' : timeOfDay === 'sunset' ? '🌅' : '🌙'
  const timeLabel = timeOfDay === 'day' ? 'Dia' : timeOfDay === 'sunset' ? 'Pôr do Sol' : 'Noite Estrelada'

  const takePhoto = () => {
    triggerPhotoFlash()
    sfx.pop()
    captureBrandedPhoto(name)
    say(`📸 Cartão-postal de ${name} salvo! Poste marcando @boutiquedogato 🧡`)
  }

  return (
    <div className="hud-top">
      <div className="panel happy">
        <div className="happy-title">
          <span>Felicidade {article} {name}</span>
          <b>{Math.round(h)}%</b>
        </div>
        <div className="bar">
          <div className="fill" style={{ width: `${h}%` }}>
            <div className="shine" />
          </div>
          <div className="hearts">
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className={h >= (i + 1) * 20 ? 'on' : h >= i * 20 + 10 ? 'half' : ''}>
                ♥
              </span>
            ))}
          </div>
        </div>
        <div className="stats-row">
          <div className="snacks">🐟 Petiscos: <b>{snacks}</b></div>
          <div className="snacks">🐾 Patas: <b>{paws}</b></div>
          <div className="snacks toys-count" title="Brincadeiras do Cantinho de Brincar">
            🧶 <b>{toyDone}/5</b>
          </div>
        </div>
      </div>

      <div className="side-btns">
        <div className="side-row">
          <button className="panel mute" onClick={swap} aria-label="Trocar gatinho" title="Trocar gatinho">
            🐾
          </button>
          <button
            className="panel mute"
            onClick={() => {
              cycleTime()
              sfx.pop()
            }}
            aria-label={`Clima: ${timeLabel}`}
            title={`Alternar clima (${timeLabel})`}
          >
            {timeIcon}
          </button>
          {world === 'normal' && (
            <button
              className={`panel mute ${laserActive ? 'laser-on' : ''}`}
              onClick={() => {
                toggleLaser()
                sfx.pop()
              }}
              aria-label="Mini-game Laser Vermelho"
              title="Mini-game Laser Vermelho"
            >
              🔴
            </button>
          )}
          <button
            className={`panel mute ${wardrobeOpen ? 'open' : ''}`}
            onClick={() => setWardrobeOpen(!wardrobeOpen)}
            aria-label="Guarda-Roupa 3D"
            title="Guarda-Roupa 3D"
          >
            🎀
          </button>
          <button className="panel mute" onClick={takePhoto} aria-label="Modo Foto" title="Tirar Foto Postal">
            📸
          </button>
        </div>

        <div className="side-row">
          <button className="panel mute" onClick={toggle} aria-label="som">
            {muted ? '🔇' : '🔊'}
          </button>
          <button className="panel mute" onClick={toggleMusic} aria-label="música" aria-pressed={musicOn}>
            {musicOn ? '🎵' : '🔈'}
          </button>
          <MissionsButton />
        </div>
      </div>
    </div>
  )
}

function Toast() {
  const toast = useGame((s) => s.toast)
  return toast ? <div className="toast" key={toast.id}>{toast.text}</div> : null
}
function Oops() {
  const oops = useGame((s) => s.oops)
  const name = CATS[useGame((s) => s.selectedCat)].name
  return oops ? <div className="oops" key={oops}>{name}!!! 😤</div> : null
}
function Crazy() {
  const left = useGame((s) => s.crazyLeft)
  return left ? (
    <>
      <div className="crazy-vignette" />
      <div className="crazy-badge">🌿😵 Modo turbo! <b>{left}s</b></div>
    </>
  ) : null
}
function Privacy() {
  const p = useGame((s) => s.privacy)
  const name = CATS[useGame((s) => s.selectedCat)].name
  return p ? (
    <div className="privacy">
      <div className="privacy-card">
        <div className="big">🙈</div>
        <h2>Momento privacidade</h2>
        <p>{name} precisa de um minutinho...</p>
      </div>
    </div>
  ) : null
}
function PhotoFlash() {
  const flash = useGame((s) => s.photoFlash)
  return flash ? <div className="photo-flash" key={flash} /> : null
}
function Win() {
  const screen = useGame((s) => s.screen)
  const keep = useGame((s) => s.keepPlaying)
  const name = CATS[useGame((s) => s.selectedCat)].name
  const [copied, setCopied] = useState(false)
  if (screen !== 'won') return null

  const copyCoupon = async () => {
    try {
      await navigator.clipboard.writeText('GIGI10')
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div className="win">
      <div className="win-card">
        <div className="big">😻🧡</div>
        <h2>Camilla, {name} está no máximo da felicidade!</h2>
        <p>Obrigado por cuidar tão bem dos gatinhos 🧡</p>
        <div className="coupon-box">
          <span>🎁 Cupom exclusivo desbloqueado:</span>
          <button type="button" onClick={() => void copyCoupon()}>
            <strong>GIGI10</strong> • {copied ? 'Copiado! ✅' : '10% OFF (Copiar)'}
          </button>
        </div>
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
  return tr ? (
    <div className="portal-fx" key={tr.id}>
      <div className="pfx-bg" />
      <div className="pfx-swirl" />
      {Array.from({ length: 30 }, (_, i) => (
        <i
          key={i}
          style={{
            ['--a' as string]: `${(i / 30) * 360}deg`,
            ['--d' as string]: `${(i % 6) * 0.05}s`,
            ['--s' as string]: `${0.6 + (i % 5) * 0.18}`,
          }}
        >
          {i % 3 === 0 ? '⭐' : '✨'}
        </i>
      ))}
    </div>
  ) : null
}
function StarsHud() {
  const world = useGame((s) => s.world)
  const stars = useGame((s) => s.stars)
  const crown = useGame((s) => s.crown)
  return world === 'magic' ? (
    <div className="stars-hud panel">
      <b>Estrelas-peixe: {stars.length}/{STAR_TOTAL}</b>
      <span className="pips">
        {Array.from({ length: STAR_TOTAL }, (_, i) => (
          <i key={i} className={stars.includes(i) ? 'on' : ''}>🐟</i>
        ))}
      </span>
      {crown && <em>👑</em>}
    </div>
  ) : null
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
      <UsabilityPanel />
      <MissionsPanel />
      <WardrobePanel />
      <Toast />
      <MissionToast />
      <Oops />
      <Crazy />
      <Privacy />
      <StarsHud />
      <PhotoFlash />
      {hint && screen === 'play' && !isTouch && world === 'magic' && (
        <div className="hint">WASD / setas voam • Espaço sobe • Shift desce — ache as 7 estrelas-peixe! 🌈</div>
      )}
      {hint && screen === 'play' && !isTouch && world === 'normal' && (
        <div className="hint">WASD / setas • Shift corre • Espaço pula • 1–5 ações • 🔴 Laser • 🎀 Acessórios! 🐾</div>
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

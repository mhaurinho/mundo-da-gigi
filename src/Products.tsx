import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { P, canvasTex, Decal, roundRect, COLORS, loadTex } from './P'
import { PICKUPS, type PickupDef, LITTER, LITTER_DOOR, makeRng, resolveCollisions, randomFreeSpot, ISLAND_R } from './layout'
import { game } from './game'
import { useGame } from './store'
import { emit } from './Effects'
import { sfx, meow } from './audio'
import { completeMission, tryProduct } from './missions'

const catName = () => ({ valentina: 'Valentina', gigi: 'Gigi', dexter: 'Dexter' } as const)[useGame.getState().selectedCat]

// ------------------------------------------------------------ rótulos / textura
function label(key: string, w: number, h: number, bg: string, fg: string, lines: string[], sizes: number[], accent?: string) {
  return canvasTex(key, w, h, (c) => {
    c.fillStyle = bg
    c.fillRect(0, 0, w, h)
    if (accent) {
      c.fillStyle = accent
      c.fillRect(0, h * 0.62, w, h * 0.12)
    }
    c.fillStyle = fg
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    let y = h * 0.22
    lines.forEach((t, i) => {
      c.font = `800 ${sizes[i]}px "Trebuchet MS", system-ui, sans-serif`
      c.fillText(t, w / 2, y)
      y += sizes[i] * 1.15
    })
  })
}

function FloatLabel({ text, refEl }: { text: string; refEl: React.RefObject<HTMLDivElement | null> }) {
  return (
    <Html center position={[0, 1.2, 0]} zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
      <div ref={refEl} className="label3d" style={{ opacity: 0 }}>{text}</div>
    </Html>
  )
}

// ------------------------------------------------------------ pickup genérico
interface PickupProps {
  def: PickupDef
  children: React.ReactNode
  onCollect: (def: PickupDef) => void
  radius?: number
  lift?: number
  respawn?: number
}

function Pickup({ def, children, onCollect, radius = 1.3, lift = 0.95, respawn = 14 }: PickupProps) {
  const root = useRef<THREE.Group>(null)
  const float = useRef<THREE.Group>(null)
  const halo = useRef<THREE.Mesh>(null)
  const lbl = useRef<HTMLDivElement>(null)
  const st = useRef({ active: true, back: 0, pop: 1 })
  const seed = useMemo(() => Math.random() * 6, [])

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const s = st.current
    const g = game
    if (!s.active) {
      if (g.time >= s.back) {
        s.active = true
        s.pop = 0
        root.current!.visible = true
      }
      return
    }
    const f = float.current!
    f.position.y = lift + Math.sin(g.time * 2.2 + seed) * 0.13
    f.rotation.y += dt * 0.9
    if (s.pop < 1) {
      s.pop = Math.min(1, s.pop + dt * 2.5)
      const p = s.pop
      root.current!.scale.setScalar(p < 1 ? 1 + Math.sin(p * Math.PI) * 0.35 * p - (1 - p) * 0.9 : 1)
    }
    const hs = 1 + Math.sin(g.time * 3 + seed) * 0.08
    halo.current!.scale.set(hs, hs, hs)
    const dx = g.pos.x - def.x, dz = g.pos.z - def.z
    const d = Math.hypot(dx, dz)
    if (lbl.current) {
      const o = THREE.MathUtils.clamp((13 - d) / 5, 0, 1)
      lbl.current.style.opacity = String(o)
      lbl.current.style.transform = `translateY(${-Math.sin(g.time * 2 + seed) * 3}px) scale(${0.85 + o * 0.15})`
    }
    if (d < radius && g.pos.y < 1.5 && !g.frozen && useGame.getState().screen === 'play') {
      s.active = false
      s.back = g.time + respawn
      root.current!.visible = false
      onCollect(def)
    }
  })

  return (
    <group ref={root} position={[def.x, 0, def.z]}>
      <mesh ref={halo} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, 0]}>
        <ringGeometry args={[0.65, 0.85, 14]} />
        <meshBasicMaterial color="#ffd23f" transparent opacity={0.8} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.07, 0]}>
        <circleGeometry args={[0.65, 14]} />
        <meshBasicMaterial color="#fff3b0" transparent opacity={0.35} />
      </mesh>
      <group ref={float} position={[0, lift, 0]} scale={1.35}>{children}</group>
      <FloatLabel text={def.label} refEl={lbl} />
    </group>
  )
}

// ------------------------------------------------------------ modelos
const BRANDS: Record<string, { body: string; dark: string; top: string; text: string; sub: string; accent: string }> = {
  tiki: { body: '#ffc93c', dark: '#e5a91a', top: '#0E8E8E', text: 'TIKI CAT', sub: 'Sachê 🐟', accent: '#0E8E8E' },
  carnilove: { body: '#e8574b', dark: '#c43d33', top: '#2f4a3a', text: 'CARNILOVE', sub: 'Sachê 🍖', accent: '#2f4a3a' },
  wanpy: { body: '#5aaeea', dark: '#3d8cc9', top: '#ffffff', text: 'WANPY', sub: 'Stew 🍲', accent: '#F47B20' },
}

const SACHET_LOGO: Record<string, { file: string; w: number; h: number }> = {
  tiki: { file: 'tiki-cat-logo.png', w: 400, h: 260 },
  carnilove: { file: 'carnilove-logo.png', w: 400, h: 260 },
  wanpy: { file: 'wanpy-logo.png', w: 313, h: 239 },
}

/** Rótulo do sachê: logo real da marca no topo (sobre painel branco) + legenda; wanpy usa a foto do combo. */
function SachetModel({ variant }: { variant: string }) {
  const b = BRANDS[variant]
  const logo = SACHET_LOGO[variant]
  const logoTex = loadTex(logo.file)
  const comboTex = variant === 'wanpy' ? loadTex('combo-wanpy-saches.jpg') : null
  const tex = useMemo(
    () =>
      canvasTex(`sachet2-${variant}`, 256, 360, (c, w, h) => {
        c.fillStyle = b.body
        c.fillRect(0, 0, w, h)
        // painel branco arredondado onde fica o logo
        c.fillStyle = '#ffffff'
        roundRect(c, 14, 14, w - 28, 112, 18)
        c.fill()
        c.fillStyle = b.accent
        c.fillRect(0, h * 0.78, w, h * 0.1)
        c.fillStyle = variant === 'tiki' ? '#23323a' : '#ffffff'
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.font = '800 38px "Trebuchet MS", system-ui, sans-serif'
        c.fillText(b.sub, w / 2, h * 0.93)
        if (variant !== 'wanpy') {
          c.fillStyle = variant === 'tiki' ? '#23323a' : '#fff6e6'
          c.font = '800 34px "Trebuchet MS", system-ui, sans-serif'
          c.fillText(b.text, w / 2, h * 0.5)
        }
      }),
    [variant, b],
  )
  const lw = 0.5
  const lh = (lw * logo.h) / logo.w
  const face = (z: number, r?: [number, number, number]) => (
    <group position={[0, 0, z]} rotation={r}>
      <Decal tex={tex} size={[0.58, 0.82]} p={[0, 0, 0]} />
      <Decal tex={logoTex} size={[lw, Math.min(lh, 0.27)]} p={[0, 0.27, 0.002]} order={2} />
      {comboTex && <Decal tex={comboTex} size={[0.44, 0.44]} p={[0, -0.12, 0.002]} order={2} />}
    </group>
  )
  return (
    <group rotation={[0.1, 0, 0.08]}>
      <P k="box" a={[0.64, 0.9, 0.15]} c={b.body} />
      <P k="box" a={[0.68, 0.09, 0.2]} c={b.dark} p={[0, 0.5, 0]} />
      <P k="box" a={[0.68, 0.09, 0.2]} c={b.dark} p={[0, -0.5, 0]} />
      {face(0.076)}
      {face(-0.076, [0, Math.PI, 0])}
    </group>
  )
}

/** Embalagem plana com foto real do produto na frente e atrás. */
function PhotoPack({ file, size, depth = 0.14, body = '#ffffff', rot = [0.1, 0, 0.08] }: { file: string; size: [number, number]; depth?: number; body?: string; rot?: [number, number, number] }) {
  const tex = loadTex(file)
  return (
    <group rotation={rot}>
      <P k="box" a={[size[0], size[1], depth]} c={body} />
      <Decal tex={tex} size={[size[0] * 0.96, size[1] * 0.96]} p={[0, 0, depth / 2 + 0.003]} />
      <Decal tex={tex} size={[size[0] * 0.96, size[1] * 0.96]} p={[0, 0, -depth / 2 - 0.003]} r={[0, Math.PI, 0]} />
    </group>
  )
}

function CreamyModel({ variant }: { variant: string }) {
  const stixTex = useMemo(
    () =>
      canvasTex('stix2', 200, 380, (c, w, h) => {
        c.fillStyle = '#0E8E8E'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#F47B20'
        c.fillRect(0, h * 0.62, w, h * 0.14)
        c.fillStyle = '#ffffff'
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.font = '800 54px "Trebuchet MS", system-ui'
        c.fillText('STIX', w / 2, h * 0.69)
        c.font = '40px system-ui'
        c.fillText('🐾', w / 2, h * 0.88)
      }),
    [],
  )
  const tikiLogo = loadTex('tiki-cat-logo.png')
  if (variant === 'stix') {
    return (
      <group rotation={[0.1, 0, 0.1]}>
        <P k="box" a={[0.5, 0.95, 0.12]} c="#0E8E8E" />
        <Decal tex={stixTex} size={[0.46, 0.88]} p={[0, 0, 0.065]} />
        <Decal tex={stixTex} size={[0.46, 0.88]} p={[0, 0, -0.065]} r={[0, Math.PI, 0]} />
        <Decal tex={tikiLogo} size={[0.44, 0.286]} p={[0, 0.12, 0.068]} order={2} />
        <Decal tex={tikiLogo} size={[0.44, 0.286]} p={[0, 0.12, -0.068]} r={[0, Math.PI, 0]} order={2} />
        <P k="cyl" a={[0.06, 0.06, 0.55, 6]} c="#ff9e4a" p={[0.15, 0.7, 0.05]} r={[0, 0, -0.25]} />
        <P k="cyl" a={[0.06, 0.06, 0.5, 6]} c="#ffd23f" p={[-0.05, 0.68, 0.05]} r={[0, 0, 0.1]} />
      </group>
    )
  }
  return (
    <group>
      {/* tubinhos coloridos atrás da embalagem real */}
      {['#ff7aa2', '#ffb347', '#7bdff2'].map((c, i) => (
        <group key={i} rotation={[0, 0, (i - 1) * 0.35]} position={[(i - 1) * 0.2, 0.08, -0.12]}>
          <P k="cyl" a={[0.075, 0.075, 0.62, 7]} c="#fffaf0" />
          <P k="cyl" a={[0.078, 0.078, 0.24, 7]} c={c} p={[0, -0.1, 0]} />
          <P k="cone" a={[0.05, 0.1, 6]} c={c} p={[0, -0.36, 0]} r={[Math.PI, 0, 0]} />
        </group>
      ))}
      <PhotoPack file="creamy-wanpy.jpg" size={[0.82, 0.82]} rot={[0.08, 0, 0.1]} />
    </group>
  )
}

function CatnipModel() {
  const tex = loadTex('yeowww-catnip.jpg')
  return (
    <group>
      <P k="cyl" a={[0.4, 0.4, 0.72, 8]} c="#88e59a" e="#2a7a3a" />
      <P k="cyl" a={[0.42, 0.42, 0.14, 8]} c="#0E8E8E" p={[0, 0.42, 0]} />
      <Decal tex={tex} size={[0.62, 0.62]} p={[0, -0.02, 0.405]} />
      {[0, 1, 2, 3, 4].map((i) => (
        <group key={i} rotation={[0, 0, (i - 2) * 0.55]} position={[0, 0.55, 0]}>
          <P k="oct" a={[0.14, 0]} c={i % 2 ? '#4ccf6c' : '#7be08a'} p={[0, 0.22, 0]} s={[0.6, 1.5, 0.3]} />
        </group>
      ))}
    </group>
  )
}

function YogurtModel() {
  const tex = loadTex('yowup-iogurte.jpg')
  return (
    <group rotation={[0.08, 0, 0.04]}>
      <P k="box" a={[0.7, 0.7, 0.3]} c="#fffdf8" />
      <P k="box" a={[0.72, 0.07, 0.32]} c={COLORS.orange} p={[0, 0.385, 0]} />
      <Decal tex={tex} size={[0.66, 0.66]} p={[0, 0, 0.153]} />
      <Decal tex={tex} size={[0.66, 0.66]} p={[0, 0, -0.153]} r={[0, Math.PI, 0]} />
      <P k="box" a={[0.05, 0.4, 0.02]} c={COLORS.orange} p={[0.15, 0.62, 0]} r={[0, 0, -0.3]} />
      <P k="sphere" a={[0.08, 6, 4]} c={COLORS.orange} p={[0.23, 0.83, 0]} s={[1, 1.4, 0.4]} />
    </group>
  )
}

function ChuruModel() {
  return (
    <group>
      {/* tubinhos de churu */}
      {['#ff9e4a', '#ffd23f'].map((c, i) => (
        <group key={i} rotation={[0, 0, (i ? 1 : -1) * 0.55]} position={[(i ? 1 : -1) * 0.28, 0.0, -0.1]}>
          <P k="cyl" a={[0.06, 0.06, 0.6, 7]} c="#fffaf0" />
          <P k="cyl" a={[0.064, 0.064, 0.2, 7]} c={c} p={[0, 0.2, 0]} />
          <P k="cone" a={[0.045, 0.1, 6]} c={c} p={[0, 0.36, 0]} />
        </group>
      ))}
      <PhotoPack file="churu-atum-salmao.jpg" size={[0.8, 0.8]} rot={[0.08, 0, -0.08]} />
    </group>
  )
}

function WandModel({ wiggle }: { wiggle: React.RefObject<THREE.Group | null> }) {
  return (
    <group rotation={[0, 0, 0.5]}>
      <P k="cyl" a={[0.035, 0.045, 1.5, 5]} c={COLORS.teal} />
      <P k="cyl" a={[0.055, 0.055, 0.4, 6]} c={COLORS.orange} p={[0, -0.55, 0]} />
      <P k="cyl" a={[0.008, 0.008, 0.7, 3]} c="#ffffff" p={[0, 0.9, 0]} cast={false} />
      <group ref={wiggle} position={[0, 1.3, 0]}>
        <P k="sphere" a={[0.07, 5, 4]} c="#ffd23f" p={[0, 0.05, 0]} />
        {[-1, 0, 1].map((i) => (
          <P key={i} k="cone" a={[0.07, 0.4, 3]} c={['#ff6f91', '#7bdff2', '#ffb347'][i + 1]} p={[i * 0.12, 0.28, 0]} r={[0, 0, -i * 0.5]} s={[1, 1, 0.3]} />
        ))}
      </group>
    </group>
  )
}

// ------------------------------------------------------------ comportamentos
const MESSAGES: Record<string, (name: string) => string> = {
  tiki: (name) => `${name} amou o sachê Tiki Cat! 😻 (+10)`,
  carnilove: (name) => `${name} devorou o sachê Carnilove! 🍖 (+10)`,
  wanpy: (name) => `Wanpy Stew deixou ${name} ronronando! 💕 (+10)`,
  creamy: (name) => `${name} lambeu o Creamy Wanpy até o fim! 😋 (+15)`,
  stix: (name) => `Tiki Cat Stix: patinha de ${name} na boca, coração cheio! 💛 (+15)`,
  yogurt: (name) => `Iogurte funcional: barriguinha feliz para ${name}! 🥛 (+10)`,
  churu: (name) => `Churu Atum e Salmão! ${name} lambeu até o último pedacinho 🐟😍 (+15)`,
}

function collectFood(def: PickupDef) {
  const gs = useGame.getState()
  const pts = def.kind === 'creamy' || def.kind === 'churu' ? 15 : 10
  gs.eat()
  gs.addHappiness(pts)
  gs.say(MESSAGES[def.variant]?.(catName()) ?? `${catName()} amou! 😻`)
  game.hopT = 0.9
  emit('heart', game.pos.x, game.pos.y + 1.4, game.pos.z, def.kind === 'creamy' || def.kind === 'churu' ? 14 : 7, 1.3)
  emit('star', game.pos.x, game.pos.y + 1, game.pos.z, 5, 1.5)
  sfx.chomp()
  setTimeout(() => meow(1.15), 220)
  tryProduct(def.variant)
}

function collectCatnip() {
  const gs = useGame.getState()
  game.crazyT = 8
  gs.setCrazyLeft(8)
  gs.addHappiness(5)
  gs.say(`Catnip Yeowww ativado... ${catName()} entrou no modo turbo 🌿😵`)
  emit('leaf', game.pos.x, game.pos.y + 1, game.pos.z, 20, 2.5)
  emit('star', game.pos.x, game.pos.y + 1, game.pos.z, 14, 3)
  sfx.turbo()
  setTimeout(() => meow(0.8), 400)
  tryProduct('catnip')
  completeMission('catnip')
}

// ---- varinha: mini-caçada
function Wand({ def }: { def: PickupDef }) {
  const root = useRef<THREE.Group>(null)
  const float = useRef<THREE.Group>(null)
  const wiggle = useRef<THREE.Group>(null)
  const halo = useRef<THREE.Mesh>(null)
  const lbl = useRef<HTMLDivElement>(null)
  const rng = useMemo(() => makeRng(1234), [])
  const st = useRef({
    mode: 'idle' as 'idle' | 'chase' | 'gone',
    x: def.x, z: def.z,
    t0: 0, back: 0, dirA: 0, ang: 0,
  })

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const s = st.current
    const g = game
    const r = root.current!
    if (s.mode === 'gone') {
      if (g.time >= s.back) {
        const spot = randomFreeSpot(rng, { x: g.pos.x, z: g.pos.z, d: 14 })
        s.x = spot.x; s.z = spot.z
        s.mode = 'idle'
        r.visible = true
        r.scale.setScalar(0.01)
      }
      return
    }
    // surge/cresce
    if (r.scale.x < 1) r.scale.setScalar(Math.min(1, r.scale.x + dt * 2.5))
    const dx = s.x - g.pos.x, dz = s.z - g.pos.z
    const d = Math.hypot(dx, dz)
    const playing = useGame.getState().screen === 'play' && !g.frozen
    let hop = 0

    if (s.mode === 'idle') {
      if (playing && d < 2.0) {
        s.mode = 'chase'
        s.t0 = g.time
        s.dirA = Math.atan2(dz, dx)
        useGame.getState().say(`A varinha fugiu! Corre, ${catName()}! 🏃💨 (segure Shift / empurre o joystick)`)
        sfx.pop()
      }
    } else if (playing) {
      const el = g.time - s.t0
      // direção de fuga + desvio lateral + empurrão para o centro quando perto da borda
      let ax = dx / (d || 1), az = dz / (d || 1)
      const side = Math.sin(g.time * 2.6) * 0.9
      ax += -az * side * 0.6
      az += ax * side * 0.6
      const rr = Math.hypot(s.x, s.z)
      if (rr > ISLAND_R - 9) {
        const pull = (rr - (ISLAND_R - 9)) / 9
        ax += (-s.x / rr) * pull * 2.2
        az += (-s.z / rr) * pull * 2.2
      }
      const l = Math.hypot(ax, az) || 1
      const flee = d < 12 ? 1 : 0.2
      const speed = (6.0 + Math.min(el * 0.05, 0.6)) * flee
      const prevX = s.x, prevZ = s.z
      s.x += (ax / l) * speed * dt
      s.z += (az / l) * speed * dt
      const q = { x: s.x, z: s.z }
      resolveCollisions(q, 0.5)
      // bateu em algo -> escorrega para o lado
      if (Math.hypot(q.x - s.x, q.z - s.z) > 0.01) {
        q.x += (-az / l) * speed * dt * 0.8
        q.z += (ax / l) * speed * dt * 0.8
        resolveCollisions(q, 0.5)
      }
      s.x = q.x; s.z = q.z
      s.ang = Math.atan2(s.x - prevX, s.z - prevZ)
      hop = Math.abs(Math.sin(g.time * 9)) * 0.35

      if (el > 0.9 && d < 1.15 && g.pos.y < 1.6) {
        // pegou!
        s.mode = 'gone'
        s.back = g.time + 9
        r.visible = false
        const gs = useGame.getState()
        gs.addHappiness(25)
        gs.say(`${catName()} PEGOU a varinha! Que caçador(a)! 🎉😸 (+25)`)
        game.hopT = 1
        emit('confetti', game.pos.x, game.pos.y + 1.2, game.pos.z, 60, 2.2)
        emit('heart', game.pos.x, game.pos.y + 1.5, game.pos.z, 10, 1.4)
        sfx.fanfare()
        meow(1.2)
        completeMission('wand')
        return
      }
      if (el > 28) {
        s.mode = 'idle'
        const spot = randomFreeSpot(rng, { x: g.pos.x, z: g.pos.z, d: 10 })
        s.x = spot.x; s.z = spot.z
        useGame.getState().say('A varinha cansou de correr e se escondeu... tente de novo! 🪄')
      }
    }

    r.position.set(s.x, 0, s.z)
    const f = float.current!
    f.position.y = 0.95 + Math.sin(g.time * 2.2) * 0.13 + hop
    if (s.mode === 'chase') f.rotation.y += (s.ang - f.rotation.y) * 0.2
    else f.rotation.y += dt * 0.9
    if (wiggle.current) wiggle.current.rotation.z = Math.sin(g.time * (s.mode === 'chase' ? 22 : 6)) * 0.35
    halo.current!.visible = s.mode === 'idle'
    if (lbl.current) {
      const o = THREE.MathUtils.clamp((13 - d) / 5, 0, 1)
      lbl.current.style.opacity = String(o)
      const txt = s.mode === 'chase' ? 'Pega a varinha! 🏃' : def.label
      if (lbl.current.textContent !== txt) lbl.current.textContent = txt
    }
  })

  return (
    <group ref={root} position={[def.x, 0, def.z]}>
      <mesh ref={halo} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, 0]}>
        <ringGeometry args={[0.65, 0.85, 14]} />
        <meshBasicMaterial color="#ff9fc0" transparent opacity={0.8} />
      </mesh>
      <group ref={float} scale={1.3}>
        <WandModel wiggle={wiggle} />
      </group>
      <FloatLabel text={def.label} refEl={lbl} />
    </group>
  )
}

// ---- banheiro fechado (Areia Cats Best)
function LitterBox() {
  const root = useRef<THREE.Group>(null)
  const lbl = useRef<HTMLDivElement>(null)
  const st = useRef({ mode: 'idle' as 'idle' | 'in', t: 0, cool: 0, shake: 0 })
  const dome = useMemo(() => {
    const g = new THREE.SphereGeometry(1.15, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2)
    g.scale(1, 0.95, 1)
    return g
  }, [])
  const bagTex = loadTex('cats-best-original.jpg')
  const doorTex = useMemo(() => canvasTex('wc', 256, 100, (c, w, h) => {
    roundRect(c, 4, 4, w - 8, h - 8, 20)
    c.fillStyle = '#fff6e6'
    c.fill()
    c.fillStyle = COLORS.teal
    c.font = '800 46px "Trebuchet MS", system-ui'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText('🙈 WC', w / 2, h / 2 + 2)
  }), [])

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const s = st.current
    const g = game
    const gs = useGame.getState()
    const d = Math.hypot(g.pos.x - LITTER_DOOR.x, g.pos.z - LITTER_DOOR.z)
    if (lbl.current) lbl.current.style.opacity = String(THREE.MathUtils.clamp((13 - d) / 5, 0, 1))
    if (s.mode === 'idle') {
      s.shake = Math.max(0, s.shake - dt)
      if (gs.screen === 'play' && !g.frozen && g.time > s.cool && d < 1.25) {
        s.mode = 'in'
        s.t = 0
        g.frozen = true
        g.vel.set(0, 0, 0)
        g.hidden = true
        gs.setPrivacy(true)
        sfx.pop()
        emit('star', LITTER_DOOR.x, 0.8, LITTER_DOOR.z, 5, 1.2)
      }
    } else {
      s.t += dt
      s.shake = 1
      if (s.t > 3.0) {
        s.mode = 'idle'
        s.cool = g.time + 22
        g.frozen = false
        g.hidden = false
        g.pos.x = LITTER_DOOR.x - 0.6
        g.pos.z = LITTER_DOOR.z
        g.heading = -Math.PI / 2
        g.hopT = 0.9
        gs.setPrivacy(false)
        gs.addHappiness(5)
        gs.say(`${catName()} saiu do banheiro aliviado(a) e elegante 😌✨ (+5)`)
        emit('heart', g.pos.x, 1.2, g.pos.z, 6, 1.2)
        emit('star', g.pos.x, 1, g.pos.z, 8, 2)
        meow(1.0)
        completeMission('wc')
      }
    }
    if (root.current) {
      const k = st.current.mode === 'in' ? 0.03 : 0
      root.current.position.x = LITTER.x + Math.sin(g.time * 55) * k
      root.current.rotation.z = Math.sin(g.time * 48) * k * 0.6
    }
  })

  return (
    <>
      <group ref={root} position={[LITTER.x, 0, LITTER.z]} rotation={[0, LITTER.rot, 0]}>
        <P k="box" a={[2.1, 0.5, 2.1]} c={COLORS.teal} p={[0, 0.25, 0]} />
        <mesh geometry={dome} position={[0, 0.5, 0]} material={new THREE.MeshLambertMaterial({ color: '#fff1dc', flatShading: true })} castShadow />
        <P k="torus" a={[0.52, 0.09, 5, 10]} c={COLORS.orange} p={[0, 0.62, 1.1]} />
        <mesh position={[0, 0.62, 1.07]}>
          <circleGeometry args={[0.52, 10]} />
          <meshBasicMaterial color="#2b1f2e" />
        </mesh>
        <Decal tex={doorTex} size={[0.9, 0.35]} p={[0, 1.4, 0.82]} r={[-0.9, 0, 0]} />
        <P k="cyl" a={[0.1, 0.1, 0.12, 5]} c={COLORS.orange} p={[0, 1.1, 0]} />
        <mesh position={[0, 0, 0]} />
      </group>
      {/* saco de areia Cats Best */}
      <group position={[LITTER.x + 0.2, 0, LITTER.z + 2.6]} rotation={[0, -0.5, 0]}>
        <P k="box" a={[1.0, 1.25, 0.5]} c="#e9f5e1" p={[0, 0.63, 0]} r={[0, 0, 0.04]} />
        <P k="box" a={[1.05, 0.1, 0.55]} c="#c7dcb8" p={[0, 1.27, 0]} />
        <Decal tex={bagTex} size={[0.96, 0.96]} p={[0, 0.6, 0.255]} r={[0, 0, 0.04]} />
        <Html center position={[0, 2.0, 0]} zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
          <div ref={lbl} className="label3d" style={{ opacity: 0 }}>Areia Cats Best 🙈</div>
        </Html>
      </group>
    </>
  )
}

// ------------------------------------------------------------ montagem
export default function Products() {
  useEffect(() => () => void 0, [])
  return (
    <>
      {PICKUPS.map((def) => {
        switch (def.kind) {
          case 'sachet':
            return (
              <Pickup key={def.id} def={def} onCollect={collectFood}>
                <SachetModel variant={def.variant} />
              </Pickup>
            )
          case 'creamy':
            return (
              <Pickup key={def.id} def={def} onCollect={collectFood} lift={1.0}>
                <CreamyModel variant={def.variant} />
              </Pickup>
            )
          case 'churu':
            return (
              <Pickup key={def.id} def={def} onCollect={collectFood} lift={1.0}>
                <ChuruModel />
              </Pickup>
            )
          case 'yogurt':
            return (
              <Pickup key={def.id} def={def} onCollect={collectFood}>
                <YogurtModel />
              </Pickup>
            )
          case 'catnip':
            return (
              <Pickup key={def.id} def={def} onCollect={collectCatnip} respawn={22} radius={1.5}>
                <CatnipModel />
              </Pickup>
            )
          case 'wand':
            return <Wand key={def.id} def={def} />
        }
      })}
      <LitterBox />
    </>
  )
}

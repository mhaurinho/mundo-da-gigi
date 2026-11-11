import { completeMission } from './missions'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { P, canvasTex, Decal, roundRect, COLORS } from './P'
import { SHOP, SHELVES } from './layout'
import { game } from './game'
import { useGame } from './store'
import { emit } from './Effects'
import { sfx } from './audio'

const WALL_H = 4.8

function SignBoard() {
  const tex = useMemo(
    () =>
      canvasTex('sign', 1024, 256, (c, w, h) => {
        c.clearRect(0, 0, w, h)
        roundRect(c, 8, 8, w - 16, h - 16, 40)
        c.fillStyle = COLORS.teal
        c.fill()
        c.lineWidth = 12
        c.strokeStyle = COLORS.orange
        c.stroke()
        c.fillStyle = '#ffffff'
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.font = '800 88px "Trebuchet MS", system-ui, sans-serif'
        c.fillText('Boutique do Gato', w / 2 + 10, h / 2 - 4)
        c.font = '80px system-ui'
        c.fillText('🐱', 92, h / 2 - 2)
        c.font = '70px system-ui'
        c.fillText('🐾', w - 90, h / 2 + 2)
      }),
    [],
  )
  return (
    <group position={[0, 3.95, SHOP.hd + 0.12]}>
      <P k="box" a={[6.5, 1.65, 0.16]} c="#8b5a3a" />
      <Decal tex={tex} size={[6.3, 1.57]} p={[0, 0, 0.09]} />
    </group>
  )
}

function Awning() {
  const n = 9
  return (
    <group position={[0, 3.0, SHOP.hd]} rotation={[0.3, 0, 0]}>
      {Array.from({ length: n }, (_, i) => {
        const x = (i - (n - 1) / 2) * 1.15
        const col = i % 2 ? '#fff6e6' : COLORS.orange
        return (
          <group key={i}>
            <P k="box" a={[1.15, 0.08, 2.0]} c={col} e={i % 2 ? '#6b5f4a' : '#5a2a05'} p={[x, 0, 1.0]} />
            <P k="cyl" a={[0.575, 0.575, 0.07, 8]} c={col} e={i % 2 ? '#6b5f4a' : '#5a2a05'} p={[x, -0.1, 2.0]} r={[Math.PI / 2, 0, 0]} s={[1, 1, 1.2]} />
          </group>
        )
      })}
    </group>
  )
}

function Chimney() {
  const puffs = useRef<(THREE.Mesh | null)[]>([])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    puffs.current.forEach((p, i) => {
      if (!p) return
      const k = (t * 0.35 + i / 4) % 1
      p.position.set(Math.sin(k * 5 + i) * 0.25 + k * 0.8, k * 3, 0)
      p.scale.setScalar(0.25 + k * 0.7)
      ;(p.material as THREE.MeshLambertMaterial).opacity = 0.75 * (1 - k)
    })
  })
  return (
    <group position={[-3.6, 6.1, -1.3]}>
      <P k="box" a={[0.9, 1.6, 0.9]} c="#d9674a" />
      <P k="box" a={[1.05, 0.2, 1.05]} c={COLORS.teal} p={[0, 0.85, 0]} />
      <group position={[0, 1.0, 0]}>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} ref={(m) => { puffs.current[i] = m }}>
            <icosahedronGeometry args={[1, 0]} />
            <meshLambertMaterial color="#ffffff" flatShading transparent opacity={0.6} depthWrite={false} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

export function ShopBuilding() {
  const gable = useMemo(() => {
    const s = new THREE.Shape()
    const hw = SHOP.hd
    s.moveTo(-hw, 0)
    s.lineTo(hw, 0)
    s.lineTo(0, 2.5)
    s.closePath()
    const g = new THREE.ExtrudeGeometry(s, { depth: 10.8, bevelEnabled: false })
    g.translate(0, 0, -5.4)
    g.rotateY(Math.PI / 2)
    return g
  }, [])
  const openTex = useMemo(
    () =>
      canvasTex('open', 256, 128, (c, w, h) => {
        roundRect(c, 4, 4, w - 8, h - 8, 24)
        c.fillStyle = '#fff6e6'
        c.fill()
        c.lineWidth = 8
        c.strokeStyle = COLORS.orange
        c.stroke()
        c.fillStyle = COLORS.teal
        c.font = '800 54px "Trebuchet MS", system-ui'
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.fillText('ABERTO', w / 2, h / 2 + 2)
      }),
    [],
  )
  const slope = Math.atan2(2.5, SHOP.hd)
  const slabLen = Math.hypot(SHOP.hd, 2.5) + 0.7
  const fz = SHOP.hd
  return (
    <group position={[SHOP.x, 0, SHOP.z]}>
      {/* corpo */}
      <P k="box" a={[11, WALL_H, 7]} c="#fff1dc" p={[0, WALL_H / 2, 0]} recv />
      <P k="box" a={[11.3, 0.6, 7.3]} c={COLORS.teal} p={[0, 0.3, 0]} recv />
      {[-1, 1].map((sx) => (
        <P key={sx} k="box" a={[0.5, WALL_H, 0.5]} c={COLORS.teal} p={[sx * 5.5, WALL_H / 2, fz]} />
      ))}
      {[-1, 1].map((sx) => (
        <P key={sx} k="box" a={[0.5, WALL_H, 0.5]} c={COLORS.teal} p={[sx * 5.5, WALL_H / 2, -fz]} />
      ))}
      {/* telhado */}
      <mesh geometry={gable} position={[0, WALL_H, 0]} material={new THREE.MeshLambertMaterial({ color: '#fff1dc', flatShading: true })} castShadow />
      <P k="box" a={[12.4, 0.3, slabLen]} c={COLORS.orange} p={[0, WALL_H + 1.35, fz / 2 + 0.2]} r={[slope, 0, 0]} />
      <P k="box" a={[12.4, 0.3, slabLen]} c="#e0690f" p={[0, WALL_H + 1.35, -fz / 2 - 0.2]} r={[-slope, 0, 0]} />
      <P k="box" a={[12.6, 0.34, 0.55]} c={COLORS.teal} p={[0, WALL_H + 2.62, 0]} />
      {/* orelhinhas de gato no telhado */}
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * 4.3, WALL_H + 2.75, 0.2]} rotation={[0, 0, -sx * 0.18]}>
          <P k="cone" a={[0.95, 1.6, 3]} c="#23232b" r={[0, Math.PI / 2, 0]} s={[1, 1, 0.7]} />
          <P k="cone" a={[0.55, 1.0, 3]} c="#ff9db5" p={[0, -0.12, 0.16]} r={[0, Math.PI / 2, 0]} s={[1, 1, 0.4]} cast={false} />
        </group>
      ))}
      <Chimney />
      {/* porta */}
      <P k="box" a={[2.15, 2.75, 0.14]} c={COLORS.orange} p={[0, 1.37, fz + 0.02]} />
      <P k="box" a={[1.7, 2.45, 0.2]} c={COLORS.teal} p={[0, 1.22, fz + 0.06]} />
      <P k="box" a={[1.0, 0.9, 0.22]} c="#bfeff2" e="#7fd6dc" p={[0, 1.65, fz + 0.07]} cast={false} />
      <P k="box" a={[0.08, 0.9, 0.24]} c={COLORS.teal} p={[0, 1.65, fz + 0.075]} cast={false} />
      <P k="sphere" a={[0.09, 6, 5]} c="#ffd23f" p={[0.55, 1.0, fz + 0.2]} />
      <Decal tex={openTex} size={[0.85, 0.42]} p={[0, 0.82, fz + 0.175]} />
      <P k="box" a={[1.9, 0.05, 1.0]} c={COLORS.orange} p={[0, 0.04, fz + 1.0]} cast={false} recv />
      <P k="box" a={[1.5, 0.02, 0.6]} c="#ffd9a8" p={[0, 0.075, fz + 1.0]} cast={false} />
      <SignBoard />
      <Awning />
      {/* janelas laterais */}
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * 5.55, 2.2, 0]}>
          <P k="box" a={[0.12, 1.5, 2.3]} c={COLORS.orange} />
          <P k="box" a={[0.2, 1.2, 2.0]} c="#bfeff2" e="#7fd6dc" cast={false} />
          <P k="box" a={[0.22, 1.2, 0.08]} c={COLORS.orange} cast={false} />
          <P k="box" a={[0.5, 0.12, 2.4]} c={COLORS.teal} p={[sx * 0.2, -0.8, 0]} />
        </group>
      ))}
      {/* vasos */}
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * 1.6, 0, fz + 0.55]}>
          <P k="cyl" a={[0.38, 0.28, 0.55, 7]} c={COLORS.orange} p={[0, 0.28, 0]} />
          <P k="ico" a={[0.5, 0]} c="#58c26a" p={[0, 0.85, 0]} />
          <P k="oct" a={[0.12, 0]} c="#ff8fb1" p={[0.2, 1.2, 0.1]} />
          <P k="oct" a={[0.12, 0]} c="#ffe066" p={[-0.2, 1.15, -0.1]} />
        </group>
      ))}
    </group>
  )
}

// ---------- prateleiras com caixinhas (física fake) ----------
interface Box {
  hx: number; hy: number; hz: number // casa (local)
  x: number; y: number; z: number
  vx: number; vy: number; vz: number
  rx: number; ry: number; rz: number
  wx: number; wy: number; wz: number
  color: string; lid: string
  fallen: boolean
}

const BOX_COLORS: [string, string][] = [
  ['#F47B20', '#ffd9a8'], ['#0E8E8E', '#bfeff2'], ['#ff8fb1', '#fff1f5'], ['#ffd23f', '#fff6c8'], ['#8fd3ff', '#eaf7ff'],
]

function Shelf({ cfg }: { cfg: (typeof SHELVES)[number] }) {
  const boxes = useMemo<Box[]>(() => {
    const out: Box[] = []
    let n = 0
    for (const py of [0.31, 0.85, 1.41]) {
      for (const px of [-0.85, 0, 0.85]) {
        const [color, lid] = BOX_COLORS[n++ % BOX_COLORS.length]
        const hx = px, hy = py, hz = 0
        out.push({ hx, hy, hz, x: hx, y: hy, z: hz, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, wx: 0, wy: 0, wz: 0, color, lid, fallen: false })
      }
    }
    return out
  }, [])
  const refs = useRef<(THREE.Group | null)[]>([])
  const st = useRef({ knocked: false, resetAt: 0, popT: 1 })

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const s = st.current
    const g = game
    const lx = g.pos.x - cfg.x
    const lz = g.pos.z - cfg.z
    if (!s.knocked) {
      const dx = Math.max(Math.abs(lx) - cfg.hw, 0)
      const dz = Math.max(Math.abs(lz) - cfg.hd, 0)
      if (Math.hypot(dx, dz) < 0.75 && g.speed > 6.2 && g.pos.y < 1.5 && useGame.getState().screen === 'play') {
        s.knocked = true
        s.resetAt = g.time + 9
        for (const b of boxes) {
          const ax = b.x - lx, az = b.z - lz
          const l = Math.hypot(ax, az) || 1
          b.vx = (ax / l) * (2 + Math.random() * 3) + g.vel.x * 0.25
          b.vz = (az / l) * (2 + Math.random() * 3) + g.vel.z * 0.35
          b.vy = 2.5 + Math.random() * 3.5
          b.wx = (Math.random() - 0.5) * 12
          b.wy = (Math.random() - 0.5) * 8
          b.wz = (Math.random() - 0.5) * 12
          b.fallen = true
        }
        const gs = useGame.getState()
        gs.showOops()
        completeMission('shelf')
        gs.addHappiness(5)
        gs.say('Gigi derrubou as caixinhas! Mas o coraçãozinho ficou feliz 😹 (+5)')
        sfx.crash()
        emit('star', cfg.x, 1.4, cfg.z, 10, 2.5, 1)
      }
    } else if (g.time > s.resetAt) {
      s.knocked = false
      s.popT = 0
      for (const b of boxes) {
        b.x = b.hx; b.y = b.hy; b.z = b.hz
        b.rx = b.ry = b.rz = 0
        b.fallen = false
      }
    }
    if (s.popT < 1) s.popT = Math.min(1, s.popT + dt * 2.2)
    const pop = s.popT < 1 ? 1 + Math.sin(s.popT * Math.PI) * 0.25 : 1
    const popScale = s.popT < 1 ? Math.min(1, s.popT * 3) * pop : 1

    boxes.forEach((b, i) => {
      const gr = refs.current[i]
      if (!gr) return
      if (b.fallen) {
        b.vy -= 16 * dt
        b.x += b.vx * dt
        b.y += b.vy * dt
        b.z += b.vz * dt
        b.rx += b.wx * dt
        b.ry += b.wy * dt
        b.rz += b.wz * dt
        if (b.y < 0.17 - 0) {
          b.y = 0.17
          if (Math.abs(b.vy) > 1.2) b.vy = -b.vy * 0.38
          else b.vy = 0
          b.vx *= 0.7
          b.vz *= 0.7
          b.wx *= 0.55
          b.wy *= 0.7
          b.wz *= 0.55
          if (b.vy === 0) {
            // assenta de forma "plana"
            b.rx += (Math.round(b.rx / (Math.PI / 2)) * (Math.PI / 2) - b.rx) * 0.3
            b.rz += (Math.round(b.rz / (Math.PI / 2)) * (Math.PI / 2) - b.rz) * 0.3
          }
        }
      }
      gr.position.set(b.x, b.y, b.z)
      gr.rotation.set(b.rx, b.ry, b.rz)
      gr.scale.setScalar(b.fallen ? 1 : popScale)
    })
  })

  return (
    <group position={[cfg.x, 0, cfg.z]}>
      <P k="box" a={[0.1, 2.2, 0.8]} c="#b97d4b" p={[-1.3, 1.1, 0]} recv />
      <P k="box" a={[0.1, 2.2, 0.8]} c="#b97d4b" p={[1.3, 1.1, 0]} />
      <P k="box" a={[2.7, 2.2, 0.06]} c="#e7c9a0" p={[0, 1.1, -0.37]} />
      {[0.1, 0.64, 1.2, 1.76, 2.2].map((y, i) => (
        <P key={i} k="box" a={[2.7, 0.08, 0.8]} c={i === 4 ? COLORS.teal : '#d7a46c'} p={[0, y, 0]} />
      ))}
      <P k="box" a={[2.9, 0.18, 0.95]} c={COLORS.orange} p={[0, 2.3, 0]} />
      {boxes.map((b, i) => (
        <group key={i} ref={(g) => { refs.current[i] = g }} position={[b.hx, b.hy, b.hz]}>
          <P k="box" a={[0.5, 0.34, 0.46]} c={b.color} />
          <P k="box" a={[0.52, 0.06, 0.48]} c={b.lid} p={[0, 0.14, 0]} cast={false} />
          <P k="box" a={[0.1, 0.35, 0.47]} c={b.lid} cast={false} />
        </group>
      ))}
    </group>
  )
}

export function Shelves() {
  return (
    <>
      {SHELVES.map((s, i) => (
        <Shelf key={i} cfg={s} />
      ))}
    </>
  )
}

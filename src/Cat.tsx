import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { P } from './P'
import { game } from './game'
import { input, readMove, readFlyY } from './input'
import { groundY, resolveCollisions } from './layout'
import { useGame } from './store'
import { emit } from './Effects'
import { sfx } from './audio'
import { poseFor, stopEmote, updateEmote } from './emotes'
import { MO, M_CENTER, M_BOUND } from './magicData'

export type CatId = 'valentina' | 'gigi' | 'dexter'

export const CATS: Record<CatId, { name: string; profile: string; fur: string; light: string; dark: string; patch: string; eye: string }> = {
  valentina: { name: 'Valentina', profile: 'A charmosa tricolor', fur: '#fdfbf6', light: '#fff7ed', dark: '#7a4a28', patch: '#e99038', eye: '#9be49e' },
  gigi: { name: 'Gigi', profile: 'A dona do mundo mágico', fur: '#8c929c', light: '#efeee5', dark: '#303740', patch: '#58616b', eye: '#c7df5c' },
  dexter: { name: 'Dexter', profile: 'O explorador Frajola', fur: '#23232b', light: '#fdfbf6', dark: '#111118', patch: '#23232b', eye: '#59d36b' },
}
const PINK = '#ff9db5'

const angleDiff = (a: number, b: number) => {
  let d = (b - a) % (Math.PI * 2)
  if (d > Math.PI) d -= Math.PI * 2
  if (d < -Math.PI) d += Math.PI * 2
  return d
}

const TAIL_SEGS = 6

function Tail({ refs, catId }: { refs: React.RefObject<(THREE.Group | null)[]>; catId: CatId }) {
  const cat = CATS[catId]
  // cadeia aninhada de segmentos; cada um rotaciona para a cauda "chicotear"
  const build = (i: number): React.ReactNode => {
    if (i >= TAIL_SEGS) return null
    const last = i === TAIL_SEGS - 1
    return (
      <group ref={(g) => { refs.current[i] = g }} position={[0, i === 0 ? 0 : 0.27, 0]}>
        <P k="cyl" a={[0.075 - i * 0.004, 0.085 - i * 0.004, 0.3, 6]} c={catId === 'dexter' ? (last || i === TAIL_SEGS - 2 ? cat.light : cat.fur) : (catId === 'gigi' ? (i % 2 ? cat.dark : cat.fur) : (i % 3 ? cat.patch : cat.dark))} p={[0, 0.13, 0]} />
        {build(i + 1)}
      </group>
    )
  }
  return <>{build(0)}</>
}

function Crown() {
  const GOLD = '#ffcf33'
  return (
    <group position={[0, 0.4, 0.04]} rotation={[0.12, 0, 0]}>
      <P k="cyl" a={[0.17, 0.19, 0.09, 10]} c={GOLD} e="#8a5a00" p={[0, 0.02, 0]} />
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2
        return (
          <group key={i} position={[Math.sin(a) * 0.175, 0.1, Math.cos(a) * 0.175]}>
            <P k="cone" a={[0.05, 0.17, 4]} c={GOLD} e="#8a5a00" p={[0, 0.07, 0]} />
            <P k="sphere" a={[0.032, 6, 5]} c={i % 2 ? '#ff6fa8' : '#7df9ff'} e={i % 2 ? '#a0204f' : '#1f8fa0'} p={[0, 0.17, 0]} cast={false} />
          </group>
        )
      })}
      <P k="sphere" a={[0.045, 6, 5]} c="#ff5c8a" e="#a0204f" p={[0, 0.02, 0.19]} cast={false} />
    </group>
  )
}

function Shades() {
  return (
    <group position={[0, 0.08, 0.4]}>
      <P k="box" a={[0.2, 0.14, 0.05]} c="#10141c" e="#0a2530" p={[0.18, 0, 0]} cast={false} />
      <P k="box" a={[0.2, 0.14, 0.05]} c="#10141c" e="#0a2530" p={[-0.18, 0, 0]} cast={false} />
      <P k="box" a={[0.18, 0.035, 0.04]} c="#17b9cc" e="#0e8e8e" p={[0, 0.03, 0]} cast={false} />
      <P k="box" a={[0.04, 0.035, 0.34]} c="#17b9cc" p={[0.29, 0.03, -0.15]} cast={false} />
      <P k="box" a={[0.04, 0.035, 0.34]} c="#17b9cc" p={[-0.29, 0.03, -0.15]} cast={false} />
    </group>
  )
}

function BowTie() {
  return (
    <group position={[0, 0.88, 0.88]} rotation={[0.15, 0, 0]}>
      <P k="cone" a={[0.13, 0.22, 4]} c="#f47b20" e="#7a3200" p={[0.12, 0, 0]} r={[0, 0, Math.PI / 2]} cast={false} />
      <P k="cone" a={[0.13, 0.22, 4]} c="#f47b20" e="#7a3200" p={[-0.12, 0, 0]} r={[0, 0, -Math.PI / 2]} cast={false} />
      <P k="sphere" a={[0.06, 6, 5]} c="#ffcf33" e="#8a5a00" p={[0, 0, 0.02]} cast={false} />
    </group>
  )
}

function QuantumCollar() {
  return (
    <group position={[0, 0.94, 0.65]} rotation={[0.55, 0, 0]}>
      <mesh>
        <torusGeometry args={[0.29, 0.042, 8, 20]} />
        <meshStandardMaterial color="#e03131" emissive="#550a0a" roughness={0.35} />
      </mesh>
      <P k="sphere" a={[0.075, 7, 6]} c="#ffcf33" e="#8a5a00" p={[0, -0.3, 0.05]} cast={false} />
      <P k="sphere" a={[0.045, 6, 5]} c="#22d3ee" e="#0899aa" p={[0, -0.32, 0.11]} cast={false} />
    </group>
  )
}

export default function Cat({ catId }: { catId?: CatId }) {
  const selected = useGame((s) => s.selectedCat)
  catId ??= selected
  const cat = CATS[catId]
  const crown = useGame((s) => s.crown)
  const accessories = useGame((s) => s.accessories)
  const blob = useRef<THREE.Mesh>(null)
  const root = useRef<THREE.Group>(null)
  const flip = useRef<THREE.Group>(null)
  const inner = useRef<THREE.Group>(null)
  const head = useRef<THREE.Group>(null)
  const earL = useRef<THREE.Group>(null)
  const earR = useRef<THREE.Group>(null)
  const eyeL = useRef<THREE.Group>(null)
  const eyeR = useRef<THREE.Group>(null)
  const legs = [useRef<THREE.Group>(null), useRef<THREE.Group>(null), useRef<THREE.Group>(null), useRef<THREE.Group>(null)]
  const tail = useRef<(THREE.Group | null)[]>([])
  const tailBase = useRef<THREE.Group>(null)
  const mouth = useRef<THREE.Mesh>(null)

  const st = useRef({
    phase: 0,
    squash: 0,
    blink: 3,
    earT: 2,
    earKick: 0,
    spin: 0,
    flipT: -1,
    autoJump: 0,
    starT: 0,
    idleT: 0,
    sitMix: 0,
    wasGrounded: true,
    crazyShown: 0,
    pm: 0,
    kind: 'lie' as NonNullable<typeof game.emote>,
    fm: 0,
    roll: 0,
    trailT: 0,
    warnT: 0,
  })

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const s = st.current
    const g = game
    g.time += dt
    const screen = useGame.getState().screen
    const playing = screen !== 'start' && !g.frozen

    // ---------- entrada / movimento ----------
    const m = playing ? readMove() : { x: 0, z: 0, mag: 0, run: false }
    if (g.emote && (m.mag > 0.15 || input.jumpQueued)) stopEmote()
    updateEmote(dt)
    const crazy = g.crazyT > 0
    if (crazy) {
      g.crazyT -= dt
      if (g.crazyT <= 0) {
        g.crazyT = 0
        useGame.getState().setCrazyLeft(0)
        useGame.getState().say(`O efeito do Catnip passou... ${cat.name} precisa de um cochilo 😴`)
      } else {
        const left = Math.ceil(g.crazyT)
        if (left !== s.crazyShown) {
          s.crazyShown = left
          useGame.getState().setCrazyLeft(left)
        }
      }
    }
    if (g.portalCd > 0) g.portalCd -= dt
    if (g.flying) {
      const fy = playing ? readFlyY() : 0
      const spd = 11
      const k = 1 - Math.exp(-(m.mag || fy ? 4.5 : 3) * dt)
      g.vel.x += (m.x * spd * m.mag - g.vel.x) * k
      g.vel.z += (m.z * spd * m.mag - g.vel.z) * k
      g.vel.y += (fy * 7.5 - g.vel.y) * k
      g.pos.addScaledVector(g.vel, dt)
      // limites suaves do sonho: esfera de raio ~80 em volta do centro
      const cx = MO.x + M_CENTER.x, cy = MO.y + M_CENTER.y, cz = MO.z + M_CENTER.z
      const dx = g.pos.x - cx, dy = g.pos.y - cy, dz = g.pos.z - cz
      const dist = Math.hypot(dx, dy, dz)
      const soft = M_BOUND - 12
      if (dist > soft) {
        const over = (dist - soft) / 12
        const push = over * over * 26 * dt
        g.vel.x -= (dx / dist) * push * 4
        g.vel.y -= (dy / dist) * push * 4
        g.vel.z -= (dz / dist) * push * 4
        s.warnT -= dt
        if (s.warnT <= 0 && playing) {
          s.warnT = 5
          useGame.getState().say('✨ O sonho termina aqui...')
        }
        if (dist > M_BOUND) {
          g.pos.x = cx + (dx / dist) * M_BOUND
          g.pos.y = cy + (dy / dist) * M_BOUND
          g.pos.z = cz + (dz / dist) * M_BOUND
        }
      }
      g.speed = Math.hypot(g.vel.x, g.vel.z)
    } else {
      const base = m.run ? 8.6 : 4.8
      const maxSpeed = base * (crazy ? 2 : 1) * (m.mag || 0)
      const tx = m.x * maxSpeed
      const tz = m.z * maxSpeed
      const k = 1 - Math.exp(-(m.mag ? 9 : 12) * dt)
      g.vel.x += (tx - g.vel.x) * k
      g.vel.z += (tz - g.vel.z) * k
      g.pos.x += g.vel.x * dt
      g.pos.z += g.vel.z * dt
      resolveCollisions(g.pos as unknown as { x: number; z: number }, 0.5)
      g.speed = Math.hypot(g.vel.x, g.vel.z)
    }

    // rotação para a direção do movimento
    if (g.speed > 0.4) {
      const target = Math.atan2(g.vel.x, g.vel.z)
      g.heading += angleDiff(g.heading, target) * (1 - Math.exp(-14 * dt))
    }

    // pulo
    const gy = g.flying ? 0 : groundY(g.pos.x, g.pos.z)
    if (g.flying) {
      g.grounded = false
      g.vy = 0
    }
    if (!g.flying && playing && input.jumpQueued && g.grounded) {
      g.vy = crazy ? 9.5 : 7.6
      g.grounded = false
      s.squash = -0.28 // antecipação rápida
      g.jumpedAt = g.time
      sfx.jump()
      if (crazy) s.flipT = 0
    }
    input.jumpQueued = false

    // cambalhotas automáticas no modo doidona
    if (crazy && playing && !g.flying) {
      s.autoJump -= dt
      if (s.autoJump <= 0 && g.grounded) {
        s.autoJump = 1.1 + Math.random() * 0.8
        g.vy = 8.2
        g.grounded = false
        s.flipT = 0
        sfx.jump()
      }
    }

    if (g.flying) {
      // voando: sem gravidade
    } else if (!g.grounded) {
      g.vy -= 22 * dt
      g.pos.y += g.vy * dt
      if (g.pos.y <= gy) {
        g.pos.y = gy
        g.grounded = true
        s.squash = -0.34 - Math.min(0.2, Math.abs(g.vy) * 0.01)
        g.vy = 0
        g.landedAt = g.time
        if (g.speed > 5) emit('star', g.pos.x, 0.1, g.pos.z, 3, 1.2, 0.3)
      }
    } else {
      g.pos.y += (gy - g.pos.y) * (1 - Math.exp(-18 * dt))
      if (g.pos.y > gy + 0.01 && gy < g.pos.y - 0.4) g.grounded = false
    }

    // ---------- animação ----------
    const root3 = root.current!
    const inner3 = inner.current!
    const flip3 = flip.current!

    root3.visible = !g.hidden
    if (blob.current) blob.current.visible = !g.flying
    root3.position.set(g.pos.x, g.pos.y, g.pos.z)
    root3.rotation.y = g.heading

    // squash & stretch
    const stretchTarget = g.flying ? 0 : g.grounded ? 0 : THREE.MathUtils.clamp(g.vy * 0.025, -0.15, 0.22)
    s.squash += (stretchTarget - s.squash) * (1 - Math.exp(-(g.grounded ? 11 : 6) * dt))
    const sy = 1 + s.squash
    const sxz = 1 - s.squash * 0.55
    root3.scale.set(sxz * 1.3, sy * 1.3, sxz * 1.3)

    // ciclo de caminhada
    const moving = g.speed > 0.5
    s.phase += dt * (3 + g.speed * 1.9)
    const swing = moving && g.grounded ? Math.min(1, g.speed / 4) * (0.55 + g.speed * 0.04) : 0
    const idleBreath = Math.sin(g.time * 2) * 0.012
    legs.forEach((l, i) => {
      const o = i === 0 || i === 3 ? 0 : Math.PI
      const target = g.grounded ? Math.sin(s.phase + o) * swing : (i < 2 ? -0.7 : 0.8) // no ar: patas esticam
      l.current!.rotation.x += (target - l.current!.rotation.x) * (1 - Math.exp(-20 * dt))
    })

    // bounce ao andar + pulinho feliz
    let bounce = moving && g.grounded ? Math.abs(Math.sin(s.phase)) * 0.07 * Math.min(1.5, g.speed / 4) : idleBreath
    let happyWiggle = 0
    if (g.hopT > 0) {
      const t = 1 - g.hopT / 0.9
      bounce += Math.abs(Math.sin(t * Math.PI * 2.5)) * 0.42 * (1 - t * 0.5)
      happyWiggle = Math.sin(t * 24) * 0.25 * (1 - t)
      g.hopT -= dt
    }
    inner3.position.y = -0.7 + bounce
    inner3.rotation.z = happyWiggle + (moving ? Math.sin(s.phase) * 0.03 : 0)
    // inclina levemente pra frente ao correr
    inner3.rotation.x = g.grounded ? -Math.min(0.2, g.speed * 0.018) : -g.vy * 0.015

    // cambalhota / giros doidos
    if (s.flipT >= 0) {
      s.flipT += dt / 0.72
      flip3.rotation.x = -s.flipT * Math.PI * 2
      if (s.flipT >= 1) { s.flipT = -1; flip3.rotation.x = 0 }
    }
    if (crazy) {
      s.spin += dt * 13
      flip3.rotation.y = s.spin
      flip3.rotation.z = Math.sin(g.time * 9) * 0.25
      s.starT -= dt
      if (s.starT <= 0) {
        s.starT = 0.07
        const a = Math.random() * 6.28
        emit('star', g.pos.x + Math.cos(a) * 0.9, g.pos.y + 0.6 + Math.random() * 1.2, g.pos.z + Math.sin(a) * 0.9, 1, 0.6, 0.6)
        if (Math.random() < 0.6) emit('leaf', g.pos.x + Math.cos(a) * 0.7, g.pos.y + 0.5 + Math.random(), g.pos.z + Math.sin(a) * 0.7, 1, 0.8, 0.6)
      }
    } else if (flip3.rotation.y !== 0 || flip3.rotation.z !== 0) {
      flip3.rotation.y = 0
      flip3.rotation.z = 0
      s.spin = 0
    }

    // cabeça: olha em volta quando parada, balança ao correr
    const hd = head.current!
    s.idleT += dt
    hd.rotation.y = !moving ? Math.sin(g.time * 0.8) * 0.35 * Math.min(1, s.idleT * 0.3) : 0
    hd.rotation.x = (moving ? 0.05 : Math.sin(g.time * 1.3) * 0.06) + (g.hopT > 0 ? -0.25 : 0)
    if (moving) s.idleT = 0

    // orelhas mexem
    s.earT -= dt
    if (s.earT <= 0) { s.earT = 1.5 + Math.random() * 3; s.earKick = 1 }
    s.earKick = Math.max(0, s.earKick - dt * 3)
    const flick = Math.sin(s.earKick * 18) * s.earKick * 0.4
    const wind = moving ? -Math.min(0.45, g.speed * 0.04) : 0
    earL.current!.rotation.z = 0.28 + flick + Math.sin(g.time * 2.1) * 0.03
    earR.current!.rotation.z = -0.28 - flick * 0.4 - Math.sin(g.time * 2.4) * 0.03
    earL.current!.rotation.x = wind
    earR.current!.rotation.x = wind

    // piscar / olhos felizes
    s.blink -= dt
    let eyeY = 1
    if (s.blink <= 0) { eyeY = 0.1; if (s.blink < -0.12) s.blink = 2 + Math.random() * 3 }
    if (g.hopT > 0) eyeY = 0.18
    const crazyEye = crazy ? 1 + Math.sin(g.time * 20) * 0.25 : 1
    eyeL.current!.scale.set(crazyEye, eyeY * crazyEye, 1)
    eyeR.current!.scale.set(crazyEye, eyeY * crazyEye, 1)

    // cauda: chicote em onda
    const fast = Math.min(1, g.speed / 6)
    const waveAmp = 0.22 + (crazy ? 0.25 : 0) + (g.hopT > 0 ? 0.25 : 0)
    const waveSpd = 2.6 + (g.hopT > 0 ? 6 : 0) + (crazy ? 8 : 0)
    tailBase.current!.rotation.x = -(0.75 + fast * 0.55) // erguida; mais horizontal correndo
    tail.current.forEach((seg, i) => {
      if (!seg) return
      seg.rotation.y = Math.sin(g.time * waveSpd - i * 0.7) * waveAmp
      seg.rotation.x = i === 0 ? 0 : 0.17 + Math.sin(g.time * 1.3 - i * 0.5) * 0.04 // curva pra cima
    })

    // ---------- voo: patas esticadas, cauda esticada, ondulação do corpo ----------
    s.fm += ((g.flying ? 1 : 0) - s.fm) * (1 - Math.exp(-8 * dt))
    if (s.fm < 0.004) s.fm = 0
    if (s.fm > 0) {
      const fm = s.fm
      const L = THREE.MathUtils.lerp
      const hs = Math.hypot(g.vel.x, g.vel.z)
      const fast = Math.min(1, hs / 8)
      const flutter = Math.sin(g.time * 7) * 0.07
      legs.forEach((l, i) => {
        const tgt = i < 2 ? -1.3 + flutter : 1.25 - flutter
        l.current!.rotation.x = L(l.current!.rotation.x, tgt, fm)
      })
      const pitch = THREE.MathUtils.clamp(-g.vel.y * 0.06, -0.55, 0.55) + fast * 0.14
      inner3.rotation.x = L(inner3.rotation.x, pitch, fm)
      inner3.position.y = L(inner3.position.y, -0.7 + Math.sin(g.time * 3.2) * 0.07, fm)
      // inclinação lateral ao curvar
      let rollT = 0
      if (hs > 0.6) rollT = THREE.MathUtils.clamp(-angleDiff(g.heading, Math.atan2(g.vel.x, g.vel.z)) * 0.8, -0.55, 0.55)
      s.roll += (rollT - s.roll) * (1 - Math.exp(-6 * dt))
      inner3.rotation.z = L(inner3.rotation.z, s.roll + Math.sin(g.time * 2.4) * 0.06, fm)
      flip3.rotation.z = 0
      flip3.rotation.y = 0
      hd.rotation.y = L(hd.rotation.y, 0, fm)
      hd.rotation.x = L(hd.rotation.x, -0.12 - pitch * 0.4, fm)
      earL.current!.rotation.x = L(earL.current!.rotation.x, -0.55, fm)
      earR.current!.rotation.x = L(earR.current!.rotation.x, -0.55, fm)
      tailBase.current!.rotation.x = L(tailBase.current!.rotation.x, -1.5, fm)
      tail.current.forEach((seg, i) => {
        if (!seg) return
        seg.rotation.y = L(seg.rotation.y, Math.sin(g.time * 5 - i * 0.8) * 0.32, fm)
        seg.rotation.x = L(seg.rotation.x, i === 0 ? 0 : 0.03 + Math.sin(g.time * 3 - i * 0.6) * 0.05, fm)
      })
      eyeL.current!.scale.y = L(eyeL.current!.scale.y, 1, fm * 0.5)
      eyeR.current!.scale.y = L(eyeR.current!.scale.y, 1, fm * 0.5)
      // brilhos saindo da cauda
      if (g.flying && !g.hidden) {
        s.trailT -= dt
        if (s.trailT <= 0) {
          s.trailT = hs > 1 || Math.abs(g.vel.y) > 1 ? 0.045 : 0.18
          const bx = g.pos.x - Math.sin(g.heading) * 1.0
          const bz = g.pos.z - Math.cos(g.heading) * 1.0
          emit('star', bx, g.pos.y + 1.0, bz, 1, 0.5, 0.2)
          if (Math.random() < 0.35) emit('confetti', bx, g.pos.y + 1.0, bz, 1, 0.4, 0.1)
        }
      }
    }

    // A 280 ms front-paw swipe only after actual toy contact, never on proximity alone.
    const pawAge = g.time - g.pawAt
    if (pawAge >= 0 && pawAge < .28 && !g.flying && !g.emote) {
      const swipe = Math.sin(pawAge / .28 * Math.PI)
      legs[0].current!.rotation.x = -1.45 * swipe
      hd.rotation.x -= swipe * .12
    }

    // ---------- emotes: mistura a pose procedural por cima da animação normal ----------
    if (g.emote) s.kind = g.emote
    s.pm += ((g.emote ? 1 : 0) - s.pm) * (1 - Math.exp(-9 * dt))
    if (s.pm < 0.004) s.pm = 0
    const mx = s.pm
    if (mx > 0) {
      const p = poseFor(s.kind, g.emoteT, g.time)
      const L = THREE.MathUtils.lerp
      inner3.position.y = L(inner3.position.y, -0.7 - p.drop + p.bob, mx)
      inner3.position.x = Math.sin(g.time * 58) * p.shake * mx
      inner3.rotation.x = L(inner3.rotation.x, p.pitch, mx)
      inner3.rotation.z = L(inner3.rotation.z, 0, mx)
      legs.forEach((l, i) => { l.current!.rotation.x = L(l.current!.rotation.x, p.legs[i], mx) })
      hd.rotation.x = L(hd.rotation.x, p.headX, mx)
      hd.rotation.y = L(hd.rotation.y, p.headY, mx)
      const ey = L(eyeL.current!.scale.y, p.eye, mx)
      eyeL.current!.scale.y = ey
      eyeR.current!.scale.y = ey
      // cauda: enrola ao redor do corpo quando deitada
      const cu = p.curl * mx
      if (cu > 0) {
        tailBase.current!.rotation.x = L(tailBase.current!.rotation.x, -1.5, cu)
        tail.current.forEach((seg, i) => {
          if (!seg) return
          seg.rotation.y = L(seg.rotation.y, 0, cu)
          seg.rotation.x = L(seg.rotation.x, 0, cu)
          seg.rotation.z = i === 0 ? 0 : L(seg.rotation.z, 0.62 + Math.sin(g.time * 1.4) * 0.04, cu)
        })
      }
      if (mouth.current) mouth.current.scale.setScalar(Math.max(0.001, p.mouth))
    } else {
      inner3.position.x = 0
      if (mouth.current && mouth.current.scale.x > 0.002) mouth.current.scale.setScalar(0.001)
      tail.current.forEach((seg) => { if (seg && seg.rotation.z !== 0) seg.rotation.z = 0 })
    }
  })

  const eye = (side: 1 | -1, ref: React.RefObject<THREE.Group | null>) => (
    <group position={[side * 0.185, 0.075, 0.345]} ref={ref}>
      <P k="sphere" a={[0.105, 12, 10]} c={cat.eye} e="#1e6b2a" s={[1, 1.14, 0.58]} cast={false} />
      <P k="sphere" a={[0.056, 10, 8]} c="#111" s={[0.55, 1.28, 0.52]} p={[0, 0, 0.046]} cast={false} />
      <P k="sphere" a={[0.025, 6, 5]} c="#fff" e="#ffffff" p={[0.028, 0.042, 0.072]} cast={false} />
      <P k="sphere" a={[0.012, 5, 4]} c="#fff" e="#ffffff" p={[-0.022, -0.028, 0.068]} cast={false} />
    </group>
  )

  const leg = (ref: React.RefObject<THREE.Group | null>, x: number, z: number) => (
    <group ref={ref} position={[x, 0.62, z]}>
      <P k="cyl" a={[0.105, 0.09, 0.5, 10]} c={catId === 'dexter' ? cat.fur : (catId === 'gigi' ? cat.fur : cat.light)} p={[0, -0.25, 0]} />
      <P k="cyl" a={[0.108, 0.116, 0.22, 10]} c={cat.light} p={[0, -0.5, 0]} />
      <P k="sphere" a={[0.128, 10, 8]} c={cat.light} p={[0, -0.6, 0.05]} s={[1, 0.62, 1.3]} />
    </group>
  )

  return (
    <group ref={root}>
      {/* sombra "blob" extra, barata */}
      <mesh ref={blob} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[0.85, 16]} />
        <meshBasicMaterial color="#000" transparent opacity={0.16} depthWrite={false} />
      </mesh>
      <group ref={flip} position={[0, 0.7, 0]}>
        <group ref={inner} position={[0, -0.7, 0]}>
          {/* corpo mais arredondado e fofo */}
          <P k="sphere" a={[1, 16, 12]} c={cat.fur} p={[0, 0.78, 0]} s={[0.5, 0.46, 0.8]} />
          <P k="sphere" a={[1, 12, 10]} c={cat.light} p={[0, 0.58, 0.08]} s={[0.4, 0.3, 0.62]} />
          {/* peitinho branco */}
          <P k="sphere" a={[0.36, 12, 10]} c={cat.light} p={[0, 0.82, 0.6]} s={[0.95, 1.15, 0.8]} />
          {accessories.includes('collar') && <QuantumCollar />}
          {accessories.includes('bowtie') && <BowTie />}
          {/* Listras rajadas suaves da Gigi acompanhando a curvatura do corpo (sem blocos saltados!) */}
          {catId === 'gigi' && [-0.32, 0.0, 0.28].map((z, idx) => {
            const factor = Math.sqrt(Math.max(0.2, 1 - (z / 0.8) ** 2))
            return (
              <P
                key={`stripe-${idx}`}
                k="sphere"
                a={[1, 14, 10]}
                c={cat.dark}
                p={[0, 0.83, z]}
                s={[0.506 * factor, 0.425 * factor, 0.088]}
                cast={false}
              />
            )
          })}
          {catId === 'valentina' && <>
            <P k="sphere" a={[0.27, 10, 8]} c={cat.patch} p={[0.3, 0.9, 0.16]} s={[1.15, .65, 1]} cast={false} />
            <P k="sphere" a={[0.23, 10, 8]} c={cat.dark} p={[-0.26, 0.66, -0.26]} s={[1.05, .55, 1]} cast={false} />
          </>}
          {/* cabeça */}
          <group ref={head} position={[0, 1.12, 0.78]}>
            <P k="sphere" a={[0.43, 16, 12]} c={cat.fur} s={[1.12, 0.95, 1]} />
            {/* Marquinhas rajadas "M" suaves na testa da Gigi (rentes à cabeça) */}
            {catId === 'gigi' && [-0.095, 0, 0.095].map((x, idx) => (
              <P
                key={`face-stripe-${idx}`}
                k="sphere"
                a={[1, 8, 6]}
                c={cat.dark}
                p={[x, 0.255, 0.285 - Math.abs(x) * 0.22]}
                r={[0.52, 0, x * -1.6]}
                s={[0.026, 0.095, 0.028]}
                cast={false}
              />
            ))}
            {catId === 'valentina' && <><P k="sphere" a={[0.2, 10, 8]} c={cat.patch} p={[0.18, 0.15, 0.34]} s={[1, .8, .35]} cast={false} /><P k="sphere" a={[0.14, 10, 8]} c={cat.dark} p={[-0.24, 0.2, 0.31]} s={[1, .8, .35]} cast={false} /></>}
            {/* bochechas e focinho brancos */}
            <P k="sphere" a={[0.2, 12, 8]} c={cat.light} p={[0, -0.1, 0.34]} s={[1.25, 0.85, 0.85]} />
            <P k="sphere" a={[0.13, 10, 8]} c={cat.light} p={[0, -0.2, 0.3]} s={[1.5, 0.8, 1]} />
            <P k="sphere" a={[0.048, 8, 6]} c={PINK} p={[0, -0.02, 0.5]} s={[1.3, 0.9, 0.9]} cast={false} />
            {/* boca */}
            <P k="box" a={[0.012, 0.07, 0.01]} c="#555" p={[0, -0.1, 0.5]} cast={false} />
            <mesh ref={mouth} position={[0, -0.2, 0.46]} scale={0.001}>
              <sphereGeometry args={[0.11, 10, 8]} />
              <meshBasicMaterial color="#6b1f33" />
            </mesh>
            {crown || accessories.includes('crown') ? <Crown /> : null}
            {accessories.includes('shades') ? <Shades /> : null}
            {eye(1, eyeL)}
            {eye(-1, eyeR)}
            {/* orelhas suaves */}
            <group ref={earL} position={[0.27, 0.34, 0.0]}>
              <P k="cone" a={[0.175, 0.36, 6]} c={cat.fur} p={[0, 0.15, 0]} r={[0, Math.PI / 2, 0]} s={[1, 1, 0.78]} />
              <P k="cone" a={[0.105, 0.24, 6]} c={PINK} p={[0, 0.12, 0.04]} r={[0, Math.PI / 2, 0]} s={[1, 1, 0.5]} cast={false} />
            </group>
            <group ref={earR} position={[-0.27, 0.34, 0.0]}>
              <P k="cone" a={[0.175, 0.36, 6]} c={cat.fur} p={[0, 0.15, 0]} r={[0, Math.PI / 2, 0]} s={[1, 1, 0.78]} />
              <P k="cone" a={[0.105, 0.24, 6]} c={PINK} p={[0, 0.12, 0.04]} r={[0, Math.PI / 2, 0]} s={[1, 1, 0.5]} cast={false} />
            </group>
            {/* bigodes */}
            {[-1, 1].map((sd) =>
              [0.04, -0.02, -0.08].map((dy, i) => (
                <P key={`${sd}${i}`} k="box" a={[0.34, 0.008, 0.008]} c="#ffffff" p={[sd * 0.3, -0.1 + dy, 0.36]} r={[0, sd * (0.25 + i * 0.05), (i - 1) * 0.12 * sd]} cast={false} />
              )),
            )}
          </group>
          {/* patas */}
          {leg(legs[0], 0.24, 0.5)}
          {leg(legs[1], -0.24, 0.5)}
          {leg(legs[2], 0.24, -0.5)}
          {leg(legs[3], -0.24, -0.5)}
          {/* cauda */}
          <group position={[0, 0.8, -0.72]}>
            <group ref={tailBase} rotation={[0.4, 0, 0]}>
              <Tail refs={tail} catId={catId} />
            </group>
          </group>
        </group>
      </group>
    </group>
  )
}

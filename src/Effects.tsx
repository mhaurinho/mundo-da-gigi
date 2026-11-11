import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useQuality } from './quality'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export type FxKind = 'heart' | 'star' | 'confetti' | 'leaf' | 'zzz' | 'note'

interface Particle {
  alive: boolean
  x: number; y: number; z: number
  vx: number; vy: number; vz: number
  life: number; max: number
  size: number
  rot: number; vr: number
  grav: number
  color: THREE.Color
}

const CAP: Record<FxKind, number> = { heart: 80, star: 120, confetti: 360, leaf: 80, zzz: 24, note: 40 }
const pools: Record<FxKind, Particle[]> = {
  heart: [], star: [], confetti: [], leaf: [], zzz: [], note: [],
}
for (const k of Object.keys(pools) as FxKind[]) {
  for (let i = 0; i < CAP[k]; i++)
    pools[k].push({ alive: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, size: 1, rot: 0, vr: 0, grav: 0, color: new THREE.Color() })
}
const cursor: Record<FxKind, number> = { heart: 0, star: 0, confetti: 0, leaf: 0, zzz: 0, note: 0 }

const PALETTES: Record<FxKind, string[]> = {
  heart: ['#ff5c8a', '#ff7aa2', '#ff9bb8', '#ff4d6d'],
  star: ['#ffe066', '#fff3a3', '#ffd23f', '#ffffff'],
  confetti: ['#F47B20', '#0E8E8E', '#ffd23f', '#ff6f91', '#7bdff2', '#b2f7a5', '#c7a6ff'],
  leaf: ['#6ee26e', '#9cf29c', '#3fbf5f', '#c8ffb0'],
  zzz: ['#ffffff', '#cfe6ff', '#e6d9ff'],
  note: ['#F47B20', '#0E8E8E', '#ff5c8a', '#ffd23f', '#7a5cff'],
}

export function emit(kind: FxKind, x: number, y: number, z: number, count: number, spread = 1, up = 1) {
  if (useQuality.getState().mode === 'light') count = Math.max(1, Math.ceil(count * .45))
  const pool = pools[kind]
  const pal = PALETTES[kind]
  for (let i = 0; i < count; i++) {
    const p = pool[cursor[kind]]
    cursor[kind] = (cursor[kind] + 1) % pool.length
    const a = Math.random() * Math.PI * 2
    const sp = (0.4 + Math.random()) * spread
    p.alive = true
    p.x = x + (Math.random() - 0.5) * 0.4
    p.y = y + Math.random() * 0.3
    p.z = z + (Math.random() - 0.5) * 0.4
    p.vx = Math.cos(a) * sp
    p.vz = Math.sin(a) * sp
    p.rot = Math.random() * 6.28
    p.vr = (Math.random() - 0.5) * (kind === 'confetti' ? 14 : 3)
    p.color.set(pal[Math.floor(Math.random() * pal.length)])
    if (kind === 'heart') {
      p.vy = (1.6 + Math.random() * 1.6) * up
      p.max = 1.3 + Math.random() * 0.7
      p.size = 0.22 + Math.random() * 0.18
      p.grav = -0.5
    } else if (kind === 'star') {
      p.vy = (1 + Math.random() * 3) * up
      p.max = 0.7 + Math.random() * 0.6
      p.size = 0.15 + Math.random() * 0.14
      p.grav = 3
    } else if (kind === 'confetti') {
      p.vy = (4 + Math.random() * 6) * up
      p.max = 1.8 + Math.random() * 1.4
      p.size = 0.14 + Math.random() * 0.1
      p.grav = 9
      p.vx *= 2.2
      p.vz *= 2.2
    } else if (kind === 'zzz') {
      p.vx = 0.25 + Math.random() * 0.2
      p.vz = 0
      p.vy = 0.75 * up
      p.max = 2.4
      p.size = 0.38 + Math.random() * 0.12
      p.grav = 0
      p.vr = 0
    } else if (kind === 'note') {
      p.vx = Math.cos(a) * 0.7 * spread
      p.vz = Math.sin(a) * 0.7 * spread
      p.vy = (1.3 + Math.random() * 0.8) * up
      p.max = 1.7 + Math.random() * 0.6
      p.size = 0.36 + Math.random() * 0.12
      p.grav = -0.1
      p.vr = 0
      p.rot = (Math.random() - 0.5) * 0.5
    } else {
      p.vy = (0.8 + Math.random() * 1.8) * up
      p.max = 1 + Math.random() * 0.8
      p.size = 0.14 + Math.random() * 0.1
      p.grav = 0.5
    }
    p.life = p.max
  }
}

function heartGeometry() {
  const s = new THREE.Shape()
  s.moveTo(0, -0.5)
  s.bezierCurveTo(-0.15, -0.3, -0.6, -0.1, -0.6, 0.2)
  s.bezierCurveTo(-0.6, 0.55, -0.2, 0.62, 0, 0.35)
  s.bezierCurveTo(0.2, 0.62, 0.6, 0.55, 0.6, 0.2)
  s.bezierCurveTo(0.6, -0.1, 0.15, -0.3, 0, -0.5)
  return new THREE.ShapeGeometry(s, 3)
}

function starGeometry() {
  const s = new THREE.Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 0.55 : 0.24
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2
    const x = Math.cos(a) * r, y = Math.sin(a) * r
    if (i === 0) s.moveTo(x, y)
    else s.lineTo(x, y)
  }
  return new THREE.ShapeGeometry(s)
}

function zGeometry() {
  const s = new THREE.Shape()
  const pts: [number, number][] = [[-0.5, 0.5], [0.5, 0.5], [0.5, 0.3], [-0.12, -0.3], [0.5, -0.3], [0.5, -0.5], [-0.5, -0.5], [-0.5, -0.3], [0.12, 0.3], [-0.5, 0.3]]
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)))
  return new THREE.ShapeGeometry(s)
}

function noteGeometry() {
  const head = new THREE.Shape()
  head.absellipse(-0.18, -0.38, 0.22, 0.16, 0, Math.PI * 2, false, 0.5)
  const stem = new THREE.Shape()
  stem.moveTo(0.0, -0.34)
  stem.lineTo(0.0, 0.6)
  stem.lineTo(0.09, 0.6)
  stem.lineTo(0.09, -0.34)
  const flag = new THREE.Shape()
  flag.moveTo(0.09, 0.6)
  flag.bezierCurveTo(0.3, 0.4, 0.5, 0.35, 0.42, 0.0)
  flag.bezierCurveTo(0.4, 0.25, 0.25, 0.3, 0.09, 0.28)
  return mergeGeometries([new THREE.ShapeGeometry(head, 10), new THREE.ShapeGeometry(stem), new THREE.ShapeGeometry(flag, 6)])!
}

const _o = new THREE.Object3D()

function ParticleLayer({ kind, geometry, billboard }: { kind: FxKind; geometry: THREE.BufferGeometry; billboard: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const camera = useThree((s) => s.camera)
  const material = useMemo(
    () => new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }),
    [],
  )
  useFrame((_, dtRaw) => {
    const m = ref.current
    if (!m) return
    const dt = Math.min(dtRaw, 0.05)
    const pool = pools[kind]
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i]
      if (p.alive) {
        p.life -= dt
        if (p.life <= 0) p.alive = false
        else {
          p.vy -= p.grav * dt
          if (kind === 'confetti') {
            p.vx *= 1 - 1.2 * dt
            p.vz *= 1 - 1.2 * dt
            if (p.y < 0.05) { p.y = 0.05; p.vy = 0; p.vx *= 0.8; p.vz *= 0.8; p.vr *= 0.8 }
          }
          if (kind === 'zzz' || kind === 'note') p.vx += Math.cos(p.life * 4 + p.rot * 9) * 0.9 * dt
          p.x += p.vx * dt
          p.y += p.vy * dt
          p.z += p.vz * dt
          p.rot += p.vr * dt
        }
      }
      if (!p.alive) {
        _o.scale.setScalar(0)
        _o.position.set(0, -50, 0)
      } else {
        const t = p.life / p.max
        // pop-in rápido, some no fim
        const sc = p.size * Math.min(1, (1 - t) * 8) * Math.min(1, t * 3)
        _o.position.set(p.x, p.y, p.z)
        if (billboard) {
          _o.quaternion.copy(camera.quaternion)
          _o.rotateZ(kind === 'heart' ? Math.sin(p.rot) * 0.3 : kind === 'zzz' || kind === 'note' ? Math.sin(p.life * 3 + p.rot) * 0.25 : p.rot)
        } else {
          _o.rotation.set(p.rot * 1.3, p.rot, p.rot * 0.7)
        }
        _o.scale.setScalar(sc)
      }
      _o.updateMatrix()
      m.setMatrixAt(i, _o.matrix)
      m.setColorAt(i, p.color)
    }
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  })
  return <instancedMesh ref={ref} args={[geometry, material, CAP[kind]]} frustumCulled={false} />
}

export function Effects() {
  const heart = useMemo(heartGeometry, [])
  const star = useMemo(starGeometry, [])
  const conf = useMemo(() => new THREE.PlaneGeometry(1, 0.6), [])
  const leaf = useMemo(() => new THREE.CircleGeometry(0.6, 4), [])
  const zz = useMemo(zGeometry, [])
  const note = useMemo(noteGeometry, [])
  return (
    <>
      <ParticleLayer kind="heart" geometry={heart} billboard />
      <ParticleLayer kind="star" geometry={star} billboard />
      <ParticleLayer kind="confetti" geometry={conf} billboard={false} />
      <ParticleLayer kind="leaf" geometry={leaf} billboard={false} />
      <ParticleLayer kind="zzz" geometry={zz} billboard />
      <ParticleLayer kind="note" geometry={note} billboard />
    </>
  )
}

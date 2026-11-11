import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { P, canvasTex, roundRect, COLORS } from './P'
import { game } from './game'

const ORBIT_R = 25
const ALT = 15
const SPEED = 0.15 // rad/s
const BAN_W = 11
const BAN_H = 3.3
const GAP = 3.4

function useBannerTextures() {
  return useMemo(() => {
    const front = canvasTex('banner', 2048, 614, (c, w, h) => {
      c.fillStyle = '#F47B20'
      c.fillRect(0, 0, w, h)
      // bordas e listras
      c.fillStyle = '#ffffff'
      c.fillRect(0, 0, w, 22)
      c.fillRect(0, h - 22, w, 22)
      c.fillStyle = 'rgba(255,255,255,0.18)'
      for (let x = -h; x < w; x += 120) {
        c.beginPath()
        c.moveTo(x, h)
        c.lineTo(x + 60, h)
        c.lineTo(x + 60 + h, 0)
        c.lineTo(x + h, 0)
        c.fill()
      }
      c.fillStyle = '#ffffff'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.shadowColor = 'rgba(120,50,0,0.45)'
      c.shadowBlur = 0
      c.shadowOffsetY = 8
      c.font = '900 230px "Trebuchet MS", "Arial Black", system-ui, sans-serif'
      c.fillText('BOUTIQUE DO GATO 🧡', w / 2, h * 0.38)
      c.font = '800 160px "Trebuchet MS", system-ui, sans-serif'
      c.fillText('boutiquedogato.com.br', w / 2, h * 0.76)
    })
    const back = front.clone()
    back.wrapS = THREE.RepeatWrapping
    back.repeat.x = -1
    back.offset.x = 1
    back.needsUpdate = true
    return { front, back }
  }, [])
}

/** Aviãozinho low-poly em órbita rebocando uma faixa da Boutique do Gato. */
export default function Airplane() {
  const root = useRef<THREE.Group>(null)
  const prop = useRef<THREE.Group>(null)
  const bank = useRef<THREE.Group>(null)
  const shadow = useRef<THREE.Mesh>(null)
  const { front, back } = useBannerTextures()

  const bannerGeo = useMemo(() => new THREE.PlaneGeometry(BAN_W, BAN_H, 16, 4), [])
  const base = useMemo(() => Float32Array.from(bannerGeo.attributes.position.array as ArrayLike<number>), [bannerGeo])
  const ropes = useMemo(() => {
    const mk = (y: number) => {
      const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -0.05, -1.0), new THREE.Vector3(0, y, -GAP)])
      return new THREE.Line(g, new THREE.LineBasicMaterial({ color: '#fff4e0' }))
    }
    return [mk(BAN_H / 2 - 0.1), mk(-BAN_H / 2 + 0.1)]
  }, [])

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const t = game.time
    const a = t * SPEED
    const x = Math.cos(a) * ORBIT_R
    const z = Math.sin(a) * ORBIT_R
    const y = ALT + Math.sin(t * 0.7) * 0.6
    const r = root.current
    if (!r) return
    r.position.set(x, y, z)
    // direção da tangente (sentido crescente de a): (-sin a, cos a); +z local = frente
    r.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a))
    if (bank.current) {
      bank.current.rotation.z = -0.28 + Math.sin(t * 1.3) * 0.06
      bank.current.rotation.x = Math.sin(t * 0.9) * 0.04
    }
    if (prop.current) prop.current.rotation.z += dt * 40
    if (shadow.current) shadow.current.position.set(x, 0.05, z)
    // faixa ondulando: deslocamento em z local cresce com a distância ao avião
    const pos = bannerGeo.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3]
      const k = (bx + BAN_W / 2) / BAN_W // 0 perto do avião -> 1 ponta
      pos.setZ(i, Math.sin(t * 4.2 - bx * 0.9) * 0.35 * k * k + Math.sin(t * 2.1 - bx * 0.4) * 0.12 * k)
      pos.setY(i, base[i * 3 + 1] + Math.sin(t * 2.6 - bx * 0.5) * 0.12 * k)
    }
    pos.needsUpdate = true
  })

  return (
    <>
      <mesh ref={shadow} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
        <circleGeometry args={[1.6, 14]} />
        <meshBasicMaterial color="#000" transparent opacity={0.12} depthWrite={false} />
      </mesh>
      <group ref={root} scale={1.5}>
        <group ref={bank}>
          {/* fuselagem */}
          <P k="cyl" a={[0.42, 0.34, 2.0, 8]} c={COLORS.orange} r={[Math.PI / 2, 0, 0]} cast={false} />
          <P k="cone" a={[0.34, 0.9, 8]} c="#ffffff" p={[0, 0, 1.4]} r={[Math.PI / 2, 0, 0]} cast={false} s={[1, 1, 1]} />
          <P k="cyl" a={[0.43, 0.43, 0.12, 8]} c="#ffffff" p={[0, 0, 0.62]} r={[Math.PI / 2, 0, 0]} cast={false} />
          {/* cabine */}
          <P k="sphere" a={[0.3, 8, 6]} c="#7fdcf0" e="#1d6a80" p={[0, 0.38, 0.0]} s={[1, 0.85, 1.5]} cast={false} />
          {/* asas */}
          <P k="box" a={[4.6, 0.1, 0.95]} c={COLORS.teal} p={[0, 0.02, 0.15]} cast={false} />
          <P k="box" a={[4.6, 0.11, 0.2]} c="#ffffff" p={[0, 0.02, 0.5]} cast={false} />
          <P k="box" a={[4.6, 0.1, 0.9]} c={COLORS.teal} p={[0, 0.78, 0.15]} cast={false} />
          <P k="box" a={[0.06, 0.76, 0.06]} c="#ffffff" p={[1.0, 0.4, 0.15]} cast={false} />
          <P k="box" a={[0.06, 0.76, 0.06]} c="#ffffff" p={[-1.0, 0.4, 0.15]} cast={false} />
          <P k="box" a={[0.06, 0.76, 0.06]} c="#ffffff" p={[1.9, 0.4, 0.15]} cast={false} />
          <P k="box" a={[0.06, 0.76, 0.06]} c="#ffffff" p={[-1.9, 0.4, 0.15]} cast={false} />
          {/* cauda */}
          <P k="box" a={[1.7, 0.08, 0.6]} c={COLORS.teal} p={[0, 0.05, -1.05]} cast={false} />
          <P k="box" a={[0.08, 0.7, 0.7]} c="#ffffff" p={[0, 0.4, -1.0]} r={[-0.2, 0, 0]} cast={false} />
          <P k="box" a={[0.09, 0.3, 0.4]} c={COLORS.orange} p={[0, 0.62, -1.0]} r={[-0.2, 0, 0]} cast={false} />
          {/* rodas */}
          {[-1, 1].map((sd) => (
            <group key={sd}>
              <P k="box" a={[0.06, 0.5, 0.06]} c="#444" p={[sd * 0.4, -0.4, 0.35]} r={[0, 0, sd * 0.25]} cast={false} />
              <P k="cyl" a={[0.2, 0.2, 0.1, 8]} c="#222" p={[sd * 0.5, -0.65, 0.35]} r={[0, 0, Math.PI / 2]} cast={false} />
            </group>
          ))}
          {/* hélice */}
          <group position={[0, 0, 1.88]}>
            <P k="sphere" a={[0.12, 6, 5]} c="#ffd23f" cast={false} />
            <group ref={prop}>
              <P k="box" a={[1.5, 0.14, 0.04]} c="#2b2b33" cast={false} />
              <P k="box" a={[0.14, 1.5, 0.04]} c="#2b2b33" cast={false} />
            </group>
          </group>
          {/* faixa */}
          {ropes.map((l, i) => (
            <primitive key={i} object={l} />
          ))}
          <group position={[0, -0.1, -GAP - BAN_W / 2]} rotation={[0, Math.PI / 2, 0]}>
            <mesh geometry={bannerGeo}>
              <meshBasicMaterial map={front} side={THREE.FrontSide} toneMapped={false} />
            </mesh>
            <mesh geometry={bannerGeo}>
              <meshBasicMaterial map={back} side={THREE.BackSide} toneMapped={false} />
            </mesh>
          </group>
        </group>
      </group>
    </>
  )
}

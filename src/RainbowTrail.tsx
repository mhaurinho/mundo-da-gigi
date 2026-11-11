import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { game } from './game'

const N = 60 // amostras do rastro
const STEP = 0.032 // segundos entre amostras
const BANDS = ['#ff2d4b', '#ff8a1c', '#ffe53a', '#3be35c', '#2fa8ff', '#9a5cff']
const B = BANDS.length

const _t = new THREE.Vector3()
const _c = new THREE.Vector3()
const _side = new THREE.Vector3(1, 0, 0)
const _up = new THREE.Vector3()
const _col = new THREE.Color()
const _cr = new THREE.Vector3()

/** Rastro de arco-íris estilo Nyan Cat: fita em faixas que acompanha o caminho e esmaece. */
export default function RainbowTrail() {
  const pts = useRef<THREE.Vector3[]>(Array.from({ length: N }, () => new THREE.Vector3()))
  const acc = useRef(0)
  const alpha = useRef(0)
  const fresh = useRef(true)

  const { band, glow } = useMemo(() => {
    // fita principal: B faixas, cada faixa = N linhas x 2 vértices
    const bp = new Float32Array(B * N * 2 * 3)
    const bc = new Float32Array(B * N * 2 * 4)
    const idx: number[] = []
    for (let b = 0; b < B; b++) {
      _col.set(BANDS[b])
      for (let i = 0; i < N; i++) for (let k = 0; k < 2; k++) {
        const v = (b * N + i) * 2 + k
        bc[v * 4] = _col.r; bc[v * 4 + 1] = _col.g; bc[v * 4 + 2] = _col.b; bc[v * 4 + 3] = 1
      }
      for (let i = 0; i < N - 1; i++) {
        const a = (b * N + i) * 2, c = (b * N + i + 1) * 2
        idx.push(a, a + 1, c, a + 1, c + 1, c)
      }
    }
    const g1 = new THREE.BufferGeometry()
    g1.setAttribute('position', new THREE.BufferAttribute(bp, 3))
    g1.setAttribute('color', new THREE.BufferAttribute(bc, 4))
    g1.setIndex(idx)
    g1.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6)
    const m1 = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false })

    // brilho: fita larga aditiva com cores girando
    const gp = new Float32Array(N * 3 * 3)
    const gc = new Float32Array(N * 3 * 4)
    const gi: number[] = []
    for (let i = 0; i < N - 1; i++) {
      const a = i * 3, c = (i + 1) * 3
      gi.push(a, a + 1, c, a + 1, c + 1, c, a + 1, a + 2, c + 1, a + 2, c + 2, c + 1)
    }
    const g2 = new THREE.BufferGeometry()
    g2.setAttribute('position', new THREE.BufferAttribute(gp, 3))
    g2.setAttribute('color', new THREE.BufferAttribute(gc, 4))
    g2.setIndex(gi)
    g2.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6)
    const m2 = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })
    return { band: { g: g1, m: m1 }, glow: { g: g2, m: m2 } }
  }, [])

  const bandMesh = useRef<THREE.Mesh>(null)
  const glowMesh = useRef<THREE.Mesh>(null)

  useFrame(({ camera, clock }, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const P = pts.current
    // ponto de saída: atrás do corpo da Gigi
    const hx = Math.sin(game.heading), hz = Math.cos(game.heading)
    _c.set(game.pos.x - hx * 0.85, game.pos.y + 1.0, game.pos.z - hz * 0.85)
    if (fresh.current || P[0].distanceToSquared(_c) > 36) {
      for (const p of P) p.copy(_c)
      fresh.current = false
    }
    acc.current += dt
    while (acc.current >= STEP) {
      acc.current -= STEP
      for (let i = N - 1; i > 0; i--) P[i].copy(P[i - 1])
    }
    P[0].copy(_c)

    const spd = Math.hypot(game.vel.x, game.vel.y, game.vel.z)
    const want = game.flying && !game.hidden ? Math.min(1, spd / 2.5) : 0
    alpha.current += (want - alpha.current) * (1 - Math.exp(-(want > alpha.current ? 10 : 5) * dt))
    const vis = alpha.current > 0.01
    if (bandMesh.current) bandMesh.current.visible = vis
    if (glowMesh.current) glowMesh.current.visible = vis
    if (!vis) return

    const bp = band.g.attributes.position as THREE.BufferAttribute
    const bc = band.g.attributes.color as THREE.BufferAttribute
    const gp = glow.g.attributes.position as THREE.BufferAttribute
    const gc = glow.g.attributes.color as THREE.BufferAttribute
    const t = clock.elapsedTime
    _up.set(0, 1, 0).applyQuaternion(camera.quaternion)

    for (let i = 0; i < N; i++) {
      const prev = P[Math.max(0, i - 1)], next = P[Math.min(N - 1, i + 1)]
      _t.copy(prev).sub(next)
      _c.copy(camera.position).sub(P[i])
      const sd = _cr.crossVectors(_t, _c)
      if (sd.lengthSq() > 1e-8) _side.copy(sd.normalize())
      const u = i / (N - 1)
      const taper = Math.pow(1 - u, 0.55) * 0.85 + 0.15
      const half = 0.62 * taper
      const wave = Math.sin(t * 9 - i * 0.5) * 0.08 * (0.3 + u)
      const px = P[i].x + _up.x * wave, py = P[i].y + _up.y * wave, pz = P[i].z + _up.z * wave
      const fade = Math.pow(1 - u, 1.15) * alpha.current
      for (let b = 0; b < B; b++) {
        const o0 = -half + (2 * half * b) / B
        const o1 = -half + (2 * half * (b + 1)) / B
        const v = (b * N + i) * 2
        bp.setXYZ(v, px + _side.x * o0, py + _side.y * o0, pz + _side.z * o0)
        bp.setXYZ(v + 1, px + _side.x * o1, py + _side.y * o1, pz + _side.z * o1)
        bc.setW(v, fade)
        bc.setW(v + 1, fade)
      }
      const gh = half * 2.1
      gp.setXYZ(i * 3, px - _side.x * gh, py - _side.y * gh, pz - _side.z * gh)
      gp.setXYZ(i * 3 + 1, px, py, pz)
      gp.setXYZ(i * 3 + 2, px + _side.x * gh, py + _side.y * gh, pz + _side.z * gh)
      _col.setHSL((t * 0.5 - i * 0.025) % 1, 1, 0.6)
      const ga = fade * 0.3
      gc.setXYZW(i * 3, _col.r, _col.g, _col.b, 0)
      gc.setXYZW(i * 3 + 1, _col.r, _col.g, _col.b, ga)
      gc.setXYZW(i * 3 + 2, _col.r, _col.g, _col.b, 0)
    }
    bp.needsUpdate = true
    bc.needsUpdate = true
    gp.needsUpdate = true
    gc.needsUpdate = true
  })

  return (
    <>
      <mesh ref={glowMesh} geometry={glow.g} material={glow.m} frustumCulled={false} renderOrder={6} />
      <mesh ref={bandMesh} geometry={band.g} material={band.m} frustumCulled={false} renderOrder={7} />
    </>
  )
}

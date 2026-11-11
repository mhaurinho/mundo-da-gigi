import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { game } from './game'
import { useGame } from './store'
import { makeRng } from './layout'
import { GlowPoints, Mesher, jitter } from './MagicFx'
import {
  MO, M_CENTER, ISLANDS, STAR_POS, MOON, MOON_R, YARN, CUSHIONS, ARCH, type IslandSpec,
} from './magicData'
import { collectStar, travel } from './portal'

type V3 = [number, number, number]

// ---------------------------------------------------------------------------
// materiais compartilhados
// ---------------------------------------------------------------------------
const litMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: '#1d1450' })
const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })

// ---------------------------------------------------------------------------
// Céu noturno: gradiente + nebulosa + via-láctea + estrelinhas procedurais
// ---------------------------------------------------------------------------
const SKY_VERT = 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }'
const SKY_FRAG = /* glsl */ `
  uniform float uTime; varying vec3 vD;
  float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x){
    vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p){ float a = 0.5; float s = 0.0; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 11.0; a *= 0.5; } return s; }
  void main(){
    vec3 d = normalize(vD); float h = d.y;
    vec3 deep = vec3(0.012, 0.016, 0.085);
    vec3 mid = vec3(0.09, 0.04, 0.28);
    vec3 hor = vec3(0.42, 0.16, 0.5);
    vec3 c = mix(hor, mid, smoothstep(-0.12, 0.28, h));
    c = mix(c, deep, smoothstep(0.12, 0.95, h));
    c = mix(c, vec3(0.05, 0.03, 0.2), smoothstep(-0.05, -0.7, h));
    // nebulosas coloridas
    float n1 = fbm(d * 2.2 + vec3(0.0, uTime * 0.006, 0.0));
    float n2 = fbm(d * 3.6 + 9.0);
    vec3 neb = mix(vec3(1.0, 0.25, 0.75), vec3(0.2, 0.65, 1.0), n2);
    c += neb * smoothstep(0.45, 0.9, n1) * 0.3;
    c += vec3(0.4, 0.2, 0.9) * smoothstep(0.5, 0.9, n2) * 0.12;
    // via-láctea
    float band = dot(d, normalize(vec3(0.35, 0.75, 0.55)));
    float mw = exp(-band * band * 14.0);
    c += vec3(0.75, 0.6, 1.0) * mw * (0.25 + 0.75 * fbm(d * 9.0)) * 0.3;
    // estrelinhas procedurais
    vec3 g = d * 240.0; vec3 cell = floor(g); float sv = hash(cell);
    vec3 f = fract(g) - 0.5; float dd = length(f);
    float s1 = step(0.9935, sv) * smoothstep(0.38, 0.0, dd);
    float tw = 0.6 + 0.4 * sin(uTime * (1.5 + sv * 3.0) + sv * 100.0);
    c += vec3(1.0, 0.95, 0.9) * s1 * tw * 1.2;
    vec3 g2 = d * 110.0; float sv2 = hash(floor(g2) + 3.7);
    float s2 = step(0.985, sv2) * smoothstep(0.35, 0.0, length(fract(g2) - 0.5));
    c += mix(vec3(0.7, 0.8, 1.0), vec3(1.0, 0.8, 0.9), sv2 * 20.0 - floor(sv2 * 20.0)) * s2 * 0.9;
    gl_FragColor = vec4(c, 1.0);
  }
`

function MagicSky() {
  const sky = useRef<THREE.Mesh>(null)
  const stars = useRef<THREE.Points>(null)
  const skyMat = useMemo(
    () => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uTime: { value: 0 } }, vertexShader: SKY_VERT, fragmentShader: SKY_FRAG }),
    [],
  )
  const { geo, mat } = useMemo(() => {
    const n = 700
    const rnd = makeRng(777)
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n), ph = new Float32Array(n)
    const pal = ['#ffffff', '#fff3c4', '#cfe0ff', '#ffc8ec', '#c8fff4'].map((c) => new THREE.Color(c))
    for (let i = 0; i < n; i++) {
      const u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, r = Math.sqrt(1 - u * u)
      pos[i * 3] = Math.cos(a) * r * 170
      pos[i * 3 + 1] = u * 170
      pos[i * 3 + 2] = Math.sin(a) * r * 170
      const c = pal[Math.floor(rnd() * pal.length)]
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b
      size[i] = 1.5 + Math.pow(rnd(), 3) * 5
      ph[i] = rnd() * 100
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aColor', new THREE.BufferAttribute(col, 3))
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
    g.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1))
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5)
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uPx: { value: 1 } },
      vertexShader: `attribute vec3 aColor; attribute float aSize; attribute float aPhase; uniform float uTime; uniform float uPx; varying vec3 vC; varying float vA;
        void main(){ vC = aColor; vA = 0.55 + 0.45 * sin(uTime * (1.0 + fract(aPhase) * 2.5) + aPhase); gl_PointSize = aSize * uPx; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec3 vC; varying float vA; void main(){ vec2 q = gl_PointCoord - 0.5; float d = length(q); float g = smoothstep(0.5, 0.0, d); float cr = max(0.0, 1.0 - abs(q.x) * 10.0) * max(0.0, 1.0 - abs(q.y) * 2.4) + max(0.0, 1.0 - abs(q.y) * 10.0) * max(0.0, 1.0 - abs(q.x) * 2.4); float a = (g * g + cr * 0.6) * vA; gl_FragColor = vec4(vC * a, a); }`,
    })
    return { geo: g, mat: m }
  }, [])
  useFrame(({ camera, clock, gl }) => {
    const t = clock.elapsedTime
    skyMat.uniforms.uTime.value = t
    mat.uniforms.uTime.value = t
    mat.uniforms.uPx.value = gl.getPixelRatio()
    sky.current?.position.copy(camera.position)
    stars.current?.position.copy(camera.position)
  })
  return (
    <>
      <mesh ref={sky} material={skyMat} renderOrder={-10} frustumCulled={false}>
        <sphereGeometry args={[185, 20, 14]} />
      </mesh>
      <points ref={stars} geometry={geo} material={mat} frustumCulled={false} renderOrder={-9} />
    </>
  )
}

// ---------------------------------------------------------------------------
// Estrelas cadentes
// ---------------------------------------------------------------------------
function ShootingStars() {
  const refs = useRef<(THREE.Mesh | null)[]>([])
  const st = useRef(Array.from({ length: 3 }, (_, i) => ({ t: -1 - i * 2.5, u: 0, v: 0, du: 0, dv: 0, ang: 0 })))
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
        uniforms: { uA: { value: 1 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'varying vec2 vUv; uniform float uA; void main(){ float l = pow(vUv.x, 2.5); float w = smoothstep(0.5, 0.0, abs(vUv.y - 0.5)); float a = l * w * uA; gl_FragColor = vec4(vec3(1.0, 0.95, 0.85) * a * 1.6, a); }',
      }),
    [],
  )
  const _r = useMemo(() => new THREE.Vector3(), [])
  const _u = useMemo(() => new THREE.Vector3(), [])
  const _f = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ camera }, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    st.current.forEach((s, i) => {
      const m = refs.current[i]
      if (!m) return
      s.t += dt
      if (s.t < 0) { m.visible = false; return }
      if (s.t === dt || s.t < dt * 1.01) {
        s.u = -60 + Math.random() * 120
        s.v = 25 + Math.random() * 45
        const a = (Math.random() * 0.6 + 0.2) * Math.PI
        s.ang = -a
        s.du = Math.cos(a) * 95 * (Math.random() < 0.5 ? -1 : 1)
        s.dv = -Math.sin(a) * 55
      }
      if (s.t > 1.1) { s.t = -(2 + Math.random() * 5); m.visible = false; return }
      s.u += s.du * dt
      s.v += s.dv * dt
      _r.set(1, 0, 0).applyQuaternion(camera.quaternion)
      _u.set(0, 1, 0).applyQuaternion(camera.quaternion)
      _f.set(0, 0, -1).applyQuaternion(camera.quaternion)
      m.visible = true
      m.position.copy(camera.position).addScaledVector(_f, 150).addScaledVector(_r, s.u).addScaledVector(_u, s.v)
      m.quaternion.copy(camera.quaternion)
      m.rotateZ(Math.atan2(s.dv, s.du))
      m.scale.set(26, 0.7, 1)
      ;(m.material as THREE.ShaderMaterial).uniforms.uA.value = Math.sin(Math.min(1, s.t / 1.1) * Math.PI)
    })
  })
  return (
    <>
      {[0, 1, 2].map((i) => (
        <mesh key={i} ref={(m) => { refs.current[i] = m }} material={mat.clone()} frustumCulled={false} renderOrder={-8}>
          <planeGeometry args={[1, 1]} />
        </mesh>
      ))}
    </>
  )
}

// ---------------------------------------------------------------------------
// Aurora boreal: cortinas onduladas e translúcidas ao redor do céu
// ---------------------------------------------------------------------------
const AUR_VERT = /* glsl */ `
  uniform float uTime; uniform float uSeed; varying vec2 vUv;
  void main(){
    vUv = uv; vec3 p = position;
    float w = sin(uv.x * 17.0 + uTime * 0.45 + uSeed) * 6.0 + sin(uv.x * 38.0 - uTime * 0.7 + uSeed * 2.0) * 2.4;
    float k = 1.0 + 0.045 * sin(uv.x * 11.0 + uTime * 0.3 + uSeed);
    p.xz *= k;
    p.y += w * (0.35 + uv.y);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`
const AUR_FRAG = /* glsl */ `
  uniform float uTime; uniform float uSeed; uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uC3; varying vec2 vUv;
  void main(){
    float x = vUv.x; float y = vUv.y;
    float rays = 0.5 + 0.5 * sin(x * 140.0 + sin(x * 23.0 + uTime * 0.5 + uSeed) * 4.0 + uTime * 0.25);
    rays = pow(rays, 1.6);
    float rays2 = 0.5 + 0.5 * sin(x * 63.0 - uTime * 0.35 + uSeed * 3.0);
    float fadeY = smoothstep(0.0, 0.22, y) * smoothstep(1.0, 0.3, y);
    float fadeX = smoothstep(0.0, 0.12, x) * smoothstep(1.0, 0.88, x);
    float shimmer = 0.75 + 0.25 * sin(uTime * 1.3 + x * 30.0 + uSeed);
    vec3 col = mix(uC1, uC2, smoothstep(0.1, 0.6, y));
    col = mix(col, uC3, smoothstep(0.55, 1.0, y));
    float a = (0.18 + 0.82 * rays) * (0.55 + 0.45 * rays2) * fadeY * fadeX * shimmer;
    gl_FragColor = vec4(col * a * 0.9, a * 0.8);
  }
`

function Aurora() {
  const defs = useMemo(
    () => [
      { th: 0.2, len: 1.9, y: 62, c: ['#2dffa0', '#27c8ff', '#c05cff'], seed: 0 },
      { th: 2.6, len: 1.5, y: 70, c: ['#ff5cd6', '#9a6cff', '#38d9ff'], seed: 3.1 },
      { th: 4.1, len: 1.8, y: 58, c: ['#6dffd0', '#2fe0a0', '#ff8ae2'], seed: 6.3 },
      { th: 5.5, len: 1.1, y: 74, c: ['#38d9ff', '#7a7cff', '#ff6cc8'], seed: 9.2 },
    ],
    [],
  )
  const mats = useMemo(
    () =>
      defs.map(
        (d) =>
          new THREE.ShaderMaterial({
            transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
            uniforms: {
              uTime: { value: 0 }, uSeed: { value: d.seed },
              uC1: { value: new THREE.Color(d.c[0]) }, uC2: { value: new THREE.Color(d.c[1]) }, uC3: { value: new THREE.Color(d.c[2]) },
            },
            vertexShader: AUR_VERT, fragmentShader: AUR_FRAG,
          }),
      ),
    [defs],
  )
  useFrame(({ clock }) => mats.forEach((m) => (m.uniforms.uTime.value = clock.elapsedTime)))
  return (
    <group position={[MO.x + M_CENTER.x, MO.y + M_CENTER.y, MO.z + M_CENTER.z]}>
      {defs.map((d, i) => (
        <mesh key={i} material={mats[i]} position={[0, d.y - 20, 0]} frustumCulled={false} renderOrder={-6}>
          <cylinderGeometry args={[128, 128, 62, 72, 10, true, d.th, d.len]} />
        </mesh>
      ))}
    </group>
  )
}

// ---------------------------------------------------------------------------
// Lua grande low-poly com gatinho em silhueta
// ---------------------------------------------------------------------------
function Moon() {
  const moon = useMemo(() => {
    const m = new Mesher()
    const rnd = makeRng(5)
    m.add(jitter(new THREE.IcosahedronGeometry(MOON_R, 2), 0.22), '#fff1c9', [0, 0, 0], [0, 0, 0], 1, 0.035)
    // crateras
    for (let i = 0; i < 16; i++) {
      const u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, r = Math.sqrt(1 - u * u)
      const d = new THREE.Vector3(Math.cos(a) * r, u, Math.sin(a) * r)
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)
      const e = new THREE.Euler().setFromQuaternion(q)
      const cr = 0.8 + rnd() * 1.7
      m.add(new THREE.CylinderGeometry(cr, cr * 1.05, 0.5, 9), '#e6d3a4', [d.x * (MOON_R - 0.1), d.y * (MOON_R - 0.1), d.z * (MOON_R - 0.1)], [e.x, e.y, e.z], 1, 0.03)
    }
    // gatinho sentado na borda (silhueta)
    const cat = new THREE.Vector3(0.25, -0.5, 0.82).normalize()
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), cat)
    const e = new THREE.Euler().setFromQuaternion(q)
    const base = cat.clone().multiplyScalar(MOON_R + 0.3)
    const off = (x: number, y: number, z: number): V3 => {
      const v = new THREE.Vector3(x, y, z).applyQuaternion(q).add(base)
      return [v.x, v.y, v.z]
    }
    const K = '#2c2442'
    m.add(new THREE.SphereGeometry(0.8, 7, 5), K, off(0, 0.7, 0), [e.x, e.y, e.z], [1, 1.2, 0.9], 0)
    m.add(new THREE.SphereGeometry(0.5, 7, 5), K, off(0, 1.7, 0.1), [e.x, e.y, e.z], 1, 0)
    m.add(new THREE.ConeGeometry(0.2, 0.42, 3), K, off(-0.28, 2.15, 0.1), [e.x, e.y, e.z], 1, 0)
    m.add(new THREE.ConeGeometry(0.2, 0.42, 3), K, off(0.28, 2.15, 0.1), [e.x, e.y, e.z], 1, 0)
    m.add(new THREE.CylinderGeometry(0.1, 0.12, 1.6, 5), K, off(0.85, 0.5, -0.1), [e.x, e.y, e.z + 0.9], 1, 0)
    return m.build()
  }, [])
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false }), [])
  const ref = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => { if (ref.current) ref.current.rotation.y = clock.elapsedTime * 0.01 })
  return (
    <group position={[MOON.x, MOON.y, MOON.z]}>
      <mesh ref={ref} geometry={moon} material={mat} />
      <GlowPoints positions={[0, 0, 0, 0, 0, 0, 0, 0, 0]} colors={['#fff0c8', '#c9b8ff', '#ffd9f2']} size={[78, 150, 260]} mode="halo" />
    </group>
  )
}

// ---------------------------------------------------------------------------
// Ilhas flutuantes
// ---------------------------------------------------------------------------
const PALS = [
  { grass: '#6d5be0', grass2: '#9484ff', dirt: '#4a3a8a', rock: '#3b3278', rock2: '#5a4ea0' },
  { grass: '#3f86e8', grass2: '#74b4ff', dirt: '#2f5aa0', rock: '#2b4a8a', rock2: '#4a6cb4' },
  { grass: '#a35ce0', grass2: '#c694ff', dirt: '#6a3a9a', rock: '#4c2d82', rock2: '#6e4ca8' },
  { grass: '#2fb0a8', grass2: '#66dccb', dirt: '#26707a', rock: '#27506e', rock2: '#40789a' },
]
const CRYS = ['#7df9ff', '#ff8ae2', '#b69cff', '#fff27a', '#8affc0']
const PINKS = ['#ff7eb6', '#ff9ad0', '#f26ac2', '#ffa6c9']
const BULBS = ['#ff8ae2', '#7df9ff', '#fff27a', '#b69cff']

function buildIsland(sp: IslandSpec) {
  const rnd = makeRng(sp.seed)
  const lit = new Mesher()
  const glow = new Mesher()
  const pal = PALS[sp.hue % PALS.length]
  const r = sp.r
  const halos: { p: V3; c: string; s: number }[] = []
  const sparks: V3[] = []
  const TOP = 0.5

  lit.add(jitter(new THREE.CylinderGeometry(r, r * 0.93, 1.0, 11, 1), r * 0.06, 0.25), pal.grass, [0, 0, 0], [0, rnd() * 3, 0], 1, 0.06)
  lit.add(jitter(new THREE.CylinderGeometry(r * 0.93, r * 0.82, 0.9, 11, 1), r * 0.07, 0.3), pal.dirt, [0, -0.95, 0], [0, rnd() * 3, 0], 1, 0.08)
  const h = r * 1.7
  lit.add(jitter(new THREE.ConeGeometry(r * 0.82, h, 9, 3), r * 0.17), pal.rock, [0, -1.4 - h / 2, 0], [Math.PI, rnd() * 3, 0], 1, 0.1)
  for (let i = 0; i < 4; i++) {
    const a = rnd() * Math.PI * 2, rr = r * (0.25 + rnd() * 0.45)
    lit.add(jitter(new THREE.IcosahedronGeometry(r * (0.12 + rnd() * 0.12), 0), 0.1), pal.rock2, [Math.cos(a) * rr, -1.7 - h * (0.2 + rnd() * 0.35), Math.sin(a) * rr], [rnd() * 3, rnd() * 3, rnd() * 3], [1, 1.3, 1], 0.1)
  }
  // cristais pendurados embaixo
  for (let i = 0; i < 3; i++) {
    const a = rnd() * Math.PI * 2, rr = r * (0.2 + rnd() * 0.5), s = 0.5 + rnd() * 0.6
    const y = -1.6 - h * (0.35 + rnd() * 0.3)
    glow.add(new THREE.OctahedronGeometry(1), CRYS[Math.floor(rnd() * CRYS.length)], [Math.cos(a) * rr, y, Math.sin(a) * rr], [Math.PI, 0, 0], [0.28 * s, 1.1 * s, 0.28 * s], 0.18)
  }
  // manchas de grama clara
  for (let i = 0; i < 4; i++) {
    const a = rnd() * Math.PI * 2, rr = r * Math.sqrt(rnd()) * 0.7
    lit.add(new THREE.CylinderGeometry(r * (0.12 + rnd() * 0.18), r * 0.2, 0.06, 7), pal.grass2, [Math.cos(a) * rr, TOP + 0.01, Math.sin(a) * rr], [0, rnd() * 3, 0], 1, 0.05)
  }

  const taken: [number, number, number][] = []
  if (sp.central) {
    taken.push([ARCH.x, ARCH.z, 5.5], [3.6, 3.4, 3.2])
  }
  const spot = (minR: number, maxR: number, clear: number): [number, number] | null => {
    for (let k = 0; k < 30; k++) {
      const a = rnd() * Math.PI * 2, rr = minR + rnd() * (maxR - minR)
      const x = Math.cos(a) * rr, z = Math.sin(a) * rr
      if (taken.every(([tx, tz, tr]) => Math.hypot(x - tx, z - tz) > tr + clear)) {
        taken.push([x, z, clear])
        return [x, z]
      }
    }
    return null
  }

  // árvores cor-de-rosa
  for (let i = 0; i < sp.trees; i++) {
    const sp2 = spot(r * 0.25, r * 0.78, 1.6)
    if (!sp2) continue
    const s = 0.9 + rnd() * 0.7
    const [x, z] = sp2
    const pc = PINKS[Math.floor(rnd() * PINKS.length)]
    lit.add(new THREE.CylinderGeometry(0.18 * s, 0.28 * s, 1.8 * s, 6), '#8d5a78', [x, TOP + 0.9 * s, z], [0, 0, 0.06], 1, 0.05)
    lit.add(jitter(new THREE.IcosahedronGeometry(1.35 * s, 1), 0.2), pc, [x, TOP + 2.35 * s, z], [0, rnd() * 3, 0], [1, 0.85, 1], 0.07)
    lit.add(jitter(new THREE.IcosahedronGeometry(0.95 * s, 1), 0.15), '#ffc2e0', [x + 0.25 * s, TOP + 3.2 * s, z - 0.1 * s], [0, rnd() * 3, 0], 1, 0.07)
    for (let b = 0; b < 6; b++) {
      const u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, rr = Math.sqrt(1 - u * u)
      glow.add(new THREE.IcosahedronGeometry(0.1, 0), '#fff4a8', [x + Math.cos(a) * rr * 1.4 * s, TOP + 2.35 * s + u * 1.15 * s, z + Math.sin(a) * rr * 1.4 * s], [0, 0, 0], 1, 0)
    }
    halos.push({ p: [x, TOP + 2.4 * s, z], c: '#ff8ac8', s: 5 * s })
  }
  // cristais brilhantes
  for (let i = 0; i < sp.crystals; i++) {
    const c = spot(r * 0.2, r * 0.82, 1.3)
    if (!c) continue
    const [x, z] = c
    const col = CRYS[Math.floor(rnd() * CRYS.length)]
    const n = 2 + Math.floor(rnd() * 3)
    for (let k = 0; k < n; k++) {
      const s = 0.55 + rnd() * 0.9
      const dx = (rnd() - 0.5) * 0.9, dz = (rnd() - 0.5) * 0.9
      glow.add(new THREE.OctahedronGeometry(1), k === 0 ? col : CRYS[Math.floor(rnd() * CRYS.length)], [x + dx, TOP + s * 0.95, z + dz], [(rnd() - 0.5) * 0.4, rnd() * 3, (rnd() - 0.5) * 0.4], [0.32 * s, 1.15 * s, 0.32 * s], 0.2)
    }
    halos.push({ p: [x, TOP + 1.1, z], c: col, s: 4.2 })
    sparks.push([x, TOP + 0.6, z])
  }
  // flores brilhantes e tufos
  const nf = 9 + Math.floor(r)
  for (let i = 0; i < nf; i++) {
    const a = rnd() * Math.PI * 2, rr = r * Math.sqrt(rnd()) * 0.85
    const x = Math.cos(a) * rr, z = Math.sin(a) * rr
    if (taken.some(([tx, tz, tr]) => Math.hypot(x - tx, z - tz) < tr * 0.8)) continue
    const fh = 0.35 + rnd() * 0.4
    lit.add(new THREE.CylinderGeometry(0.025, 0.035, fh, 4), '#3fd0a0', [x, TOP + fh / 2, z], [0, 0, 0], 1, 0.05)
    glow.add(new THREE.IcosahedronGeometry(0.13 + rnd() * 0.06, 0), BULBS[Math.floor(rnd() * BULBS.length)], [x, TOP + fh + 0.06, z], [0, 0, 0], 1, 0.08)
  }
  for (let i = 0; i < 12; i++) {
    const a = rnd() * Math.PI * 2, rr = r * Math.sqrt(rnd()) * 0.9
    lit.add(new THREE.ConeGeometry(0.1, 0.5 + rnd() * 0.3, 4), '#55e0b8', [Math.cos(a) * rr, TOP + 0.25, Math.sin(a) * rr], [0, rnd() * 3, 0], 1, 0.1)
  }
  for (let i = 0; i < 3; i++) {
    const a = rnd() * Math.PI * 2, rr = r * (0.55 + rnd() * 0.35)
    lit.add(jitter(new THREE.IcosahedronGeometry(0.35 + rnd() * 0.3, 0), 0.08), pal.rock2, [Math.cos(a) * rr, TOP + 0.15, Math.sin(a) * rr], [rnd() * 3, rnd() * 3, 0], [1, 0.7, 1], 0.08)
  }

  if (sp.central) {
    // caminha mágica da Gigi
    const bx = 3.6, bz = 3.4
    lit.add(new THREE.CylinderGeometry(2.0, 2.2, 0.4, 14), '#ffd6ec', [bx, TOP + 0.2, bz], [0, 0, 0], 1, 0.03)
    lit.add(new THREE.TorusGeometry(2.05, 0.42, 6, 18), '#ff8ac0', [bx, TOP + 0.45, bz], [Math.PI / 2, 0, 0], 1, 0.05)
    lit.add(new THREE.CylinderGeometry(1.7, 1.7, 0.3, 14), '#c9a6ff', [bx, TOP + 0.5, bz], [0, 0, 0], 1, 0.03)
    lit.add(new THREE.SphereGeometry(1.2, 9, 5), '#7de3ff', [bx + 0.3, TOP + 0.62, bz + 0.2], [0, 0.4, 0], [1, 0.22, 0.8], 0.05)
    lit.add(new THREE.SphereGeometry(0.6, 8, 6), '#ffffff', [bx - 1.0, TOP + 0.8, bz - 0.5], [0, 0.5, 0], [1.4, 0.5, 0.9], 0.04)
    // arquinho de estrelinhas sobre a cama
    for (let i = 0; i < 5; i++) {
      const a = -0.9 + i * 0.45
      glow.add(new THREE.OctahedronGeometry(0.2, 0), i % 2 ? '#fff27a' : '#ffb3ec', [bx - 1.9 * Math.sin(a + 1.5) * 0.1 + Math.sin(a) * 1.8, TOP + 2.7 + Math.cos(a) * 0.6, bz - 1.2], [0, 0, 0], [1, 1.4, 1], 0.1)
    }
    halos.push({ p: [bx, TOP + 1.2, bz], c: '#ffb3ec', s: 7 })
  }

  halos.forEach((hh) => sparks.length < 14 && hh.s > 4 && sparks.push([hh.p[0], TOP + 0.4, hh.p[2]]))
  return {
    lit: lit.build(),
    glow: glow.build(),
    halos: { pos: halos.flatMap((x) => x.p), col: halos.map((x) => x.c), size: halos.map((x) => x.s) },
    sparks,
  }
}

function Island({ sp }: { sp: IslandSpec }) {
  const g = useMemo(() => buildIsland(sp), [sp])
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const o = ref.current
    if (!o) return
    o.position.y = sp.y + Math.sin(t * 0.55 + sp.seed) * 0.7
    o.rotation.y = Math.sin(t * 0.12 + sp.seed) * 0.05
  })
  return (
    <group ref={ref} position={[sp.x, sp.y, sp.z]}>
      <mesh geometry={g.lit} material={litMat} />
      <mesh geometry={g.glow} material={glowMat} />
      {g.halos.col.length > 0 && <GlowPoints positions={g.halos.pos} colors={g.halos.col} size={g.halos.size} mode="halo" />}
    </group>
  )
}

function IslandSparkles() {
  const data = useMemo(() => {
    const pos: number[] = []
    const cols: string[] = []
    ISLANDS.forEach((sp) => {
      const g = buildSparkPoints(sp)
      g.forEach((p) => { pos.push(sp.x + p[0], sp.y + p[1], sp.z + p[2]); cols.push(CRYS[Math.floor((p[0] * 7 + p[2] * 3 + 100) % CRYS.length)]) })
    })
    return { pos, cols }
  }, [])
  return <GlowPoints positions={data.pos} colors={data.cols} size={1.4} mode="rise" rise={4} sway={0.5} speed={0.18} />
}
function buildSparkPoints(sp: IslandSpec): V3[] {
  const rnd = makeRng(sp.seed + 1)
  const out: V3[] = []
  const n = 8 + Math.floor(sp.r)
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, rr = sp.r * Math.sqrt(rnd()) * 0.85
    out.push([Math.cos(a) * rr, 0.6, Math.sin(a) * rr])
  }
  return out
}

// ---------------------------------------------------------------------------
// Novelos de lã gigantes (ocos: dá pra ver o que tem dentro!)
// ---------------------------------------------------------------------------
function Yarn({ def, idx }: { def: (typeof YARN)[number]; idx: number }) {
  const geo = useMemo(() => {
    const m = new Mesher()
    const rnd = makeRng(900 + idx)
    const n = def.r > 3.5 ? 18 : 13
    for (let i = 0; i < n; i++) {
      m.add(new THREE.TorusGeometry(def.r, def.r * 0.05, 5, 30), def.cols[i % def.cols.length], [0, 0, 0], [rnd() * Math.PI, rnd() * Math.PI, rnd() * Math.PI], 1, 0.1)
    }
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(def.r * 0.9, -def.r * 0.3, 0),
      new THREE.Vector3(def.r * 1.3, -def.r * 0.8, def.r * 0.4),
      new THREE.Vector3(def.r * 1.9, -def.r * 0.9, def.r * 1.2),
      new THREE.Vector3(def.r * 2.3, -def.r * 1.4, def.r * 0.6),
      new THREE.Vector3(def.r * 2.9, -def.r * 1.3, def.r * 1.4),
    ])
    m.add(new THREE.TubeGeometry(curve, 24, def.r * 0.045, 5), def.cols[0], [0, 0, 0], [0, 0, 0], 1, 0.05)
    return m.build()
  }, [def, idx])
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const o = ref.current
    if (!o) return
    o.position.y = def.p[1] + Math.sin(t * 0.5 + idx * 2) * 0.9
    o.rotation.y = t * 0.13 + idx
    o.rotation.z = Math.sin(t * 0.3 + idx) * 0.15
  })
  return (
    <group ref={ref} position={def.p}>
      <mesh geometry={geo} material={litMat} />
    </group>
  )
}

// ---------------------------------------------------------------------------
// Almofadas flutuantes (instanciadas)
// ---------------------------------------------------------------------------
const CUSH_COLS = ['#ffc2e2', '#c8b6ff', '#b8f0ff', '#ffe9a8', '#ffd0b0', '#c4ffd9']
function Cushions() {
  const ref = useRef<THREE.InstancedMesh>(null)
  const geo = useMemo(() => {
    const m = new Mesher()
    m.add(new THREE.SphereGeometry(1, 10, 7), '#ffffff', [0, 0, 0], [0, 0, 0], [1.5, 0.5, 1.5], 0.04)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.add(new THREE.IcosahedronGeometry(0.24, 0), '#f2f2f2', [sx * 1.32, 0, sz * 1.32], [0, 0, 0], 1, 0.04)
    m.add(new THREE.SphereGeometry(0.13, 6, 4), '#d6d6d6', [0, 0.5, 0], [0, 0, 0], 1, 0)
    m.add(new THREE.SphereGeometry(0.13, 6, 4), '#d6d6d6', [0, -0.5, 0], [0, 0, 0], 1, 0)
    return m.build()
  }, [])
  const o = useMemo(() => new THREE.Object3D(), [])
  useLayoutEffect(() => {
    const m = ref.current!
    CUSHIONS.forEach((_, i) => m.setColorAt(i, new THREE.Color(CUSH_COLS[i % CUSH_COLS.length])))
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }, [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const m = ref.current
    if (!m) return
    CUSHIONS.forEach((p, i) => {
      o.position.set(p[0] + Math.sin(t * 0.2 + i) * 0.8, p[1] + Math.sin(t * 0.6 + i * 1.7) * 0.9, p[2] + Math.cos(t * 0.17 + i) * 0.8)
      o.rotation.set(Math.sin(t * 0.4 + i) * 0.25, t * 0.2 + i * 1.3, Math.cos(t * 0.35 + i) * 0.2)
      o.scale.setScalar(1.05 + (i % 3) * 0.25)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={ref} args={[geo, litMat, CUSHIONS.length]} frustumCulled={false} />
}

// ---------------------------------------------------------------------------
// Peixes dourados nadando pelo ar em cardumes
// ---------------------------------------------------------------------------
let fishGeoCache: THREE.BufferGeometry | null = null
export function fishGeometry() {
  if (fishGeoCache) return fishGeoCache
  const m = new Mesher()
  m.add(new THREE.SphereGeometry(0.5, 8, 5), '#ffbf3a', [0, 0, 0], [0, 0, 0], [0.55, 0.78, 1.35], 0.05)
  m.add(new THREE.ConeGeometry(0.34, 0.7, 4), '#ff8a1c', [0, 0, -0.95], [Math.PI / 2, 0, 0], [0.18, 1, 1], 0.05)
  m.add(new THREE.ConeGeometry(0.2, 0.5, 3), '#ff8a1c', [0, 0.46, 0.05], [0, 0, 0], [0.2, 1, 1.4], 0.05)
  m.add(new THREE.SphereGeometry(0.07, 5, 4), '#2a1a10', [0.2, 0.1, 0.5], [0, 0, 0], 1, 0)
  m.add(new THREE.SphereGeometry(0.07, 5, 4), '#2a1a10', [-0.2, 0.1, 0.5], [0, 0, 0], 1, 0)
  fishGeoCache = m.build()
  return fishGeoCache
}
const fishMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: '#7a4208' })

const SCHOOLS = [
  { c: [12, 16, 22] as V3, ring: 5.2, speed: 0.55, n: 12, tilt: 1.2 },
  { c: [-6, 28, -14] as V3, ring: 17, speed: 0.2, n: 10, tilt: 4 },
  { c: [30, 22, 6] as V3, ring: 13, speed: -0.26, n: 10, tilt: 3 },
  { c: [-22, -3, -2] as V3, ring: 14, speed: 0.23, n: 9, tilt: 3 },
]
const TOTAL_FISH = SCHOOLS.reduce((a, s) => a + s.n, 0)

function fishAt(si: number, i: number, t: number, out: THREE.Vector3) {
  const s = SCHOOLS[si]
  const th = t * s.speed + (i - s.n / 2) * 0.045 * (s.ring < 8 ? 2.2 : 1)
  const r = s.ring + Math.sin(t * 1.1 + i * 1.7) * 1.4
  out.set(
    s.c[0] + Math.cos(th) * r,
    s.c[1] + Math.sin(t * 0.8 + i * 2.1) * 1.6 + Math.sin(th) * s.tilt,
    s.c[2] + Math.sin(th) * r * 0.85,
  )
}

function FishSchools() {
  const ref = useRef<THREE.InstancedMesh>(null)
  const o = useMemo(() => new THREE.Object3D(), [])
  const a = useMemo(() => new THREE.Vector3(), [])
  const b = useMemo(() => new THREE.Vector3(), [])
  useLayoutEffect(() => {
    const m = ref.current!
    const cols = ['#ffffff', '#ffe6c2', '#ffd6d6', '#fff0a8']
    for (let i = 0; i < TOTAL_FISH; i++) m.setColorAt(i, new THREE.Color(cols[i % cols.length]))
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }, [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const m = ref.current
    if (!m) return
    let k = 0
    SCHOOLS.forEach((s, si) => {
      for (let i = 0; i < s.n; i++, k++) {
        fishAt(si, i, t, a)
        fishAt(si, i, t + 0.05, b)
        b.sub(a)
        const len = b.length() || 1
        o.position.copy(a)
        o.rotation.order = 'YXZ'
        o.rotation.set(-Math.asin(b.y / len), Math.atan2(b.x, b.z), Math.sin(t * 9 + i * 1.9) * 0.18)
        o.scale.setScalar(1.0 + (i % 4) * 0.12)
        o.updateMatrix()
        m.setMatrixAt(k, o.matrix)
      }
    })
    m.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={ref} args={[fishGeometry(), fishMat, TOTAL_FISH]} frustumCulled={false} />
}

// ---------------------------------------------------------------------------
// Portal de volta: arco-íris brilhante com redemoinho
// ---------------------------------------------------------------------------
const SWIRL_FRAG = /* glsl */ `
  uniform float uTime; varying vec2 vP;
  void main(){
    vec2 p = vP - vec2(0.0, 1.9);
    float r = length(p); float a = atan(p.y, p.x);
    float s = sin(a * 3.0 + r * 3.2 - uTime * 1.6) * 0.5 + 0.5;
    float s2 = sin(a * 5.0 - r * 5.0 + uTime * 2.1) * 0.5 + 0.5;
    vec3 c = mix(vec3(0.35, 0.1, 0.8), vec3(1.0, 0.45, 0.85), s);
    c = mix(c, vec3(0.45, 0.95, 1.0), s2 * 0.55);
    c += vec3(1.0, 0.9, 0.55) * pow(s * s2, 3.0) * 0.8;
    c += vec3(1.0) * exp(-r * 1.2) * 0.35;
    gl_FragColor = vec4(c, 0.88);
  }
`
const RAINBOW = ['#ff3b5c', '#ff9a1f', '#ffe53a', '#3be35c', '#2fa8ff', '#6a5cff', '#c05cff']

function Arch() {
  const hC = 1.6
  const rIn = 4.2 - 6 * 0.27
  const geo = useMemo(() => {
    const m = new Mesher()
    RAINBOW.forEach((c, i) => {
      const R = 4.2 - i * 0.27
      m.add(new THREE.TorusGeometry(R, 0.17, 6, 26, Math.PI), c, [0, hC, 0], [0, 0, 0], 1, 0)
      for (const sx of [-1, 1]) m.add(new THREE.CylinderGeometry(0.17, 0.17, hC, 6), c, [sx * R, hC / 2, 0], [0, 0, 0], 1, 0)
    })
    // base de pedra e estrelas no topo
    m.add(new THREE.CylinderGeometry(0.5, 0.65, 0.35, 7), '#8a7ad8', [-4.1, 0.05, 0], [0, 0, 0], 1, 0.05)
    m.add(new THREE.CylinderGeometry(0.5, 0.65, 0.35, 7), '#8a7ad8', [4.1, 0.05, 0], [0, 0, 0], 1, 0.05)
    m.add(new THREE.OctahedronGeometry(0.5, 0), '#fff27a', [0, hC + 4.55, 0], [0, 0, 0], [1, 1.3, 0.5], 0.1)
    return m.build()
  }, [])
  const swirl = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-rIn, 0)
    s.lineTo(-rIn, hC)
    s.absarc(0, hC, rIn, Math.PI, 0, true)
    s.lineTo(rIn, 0)
    s.closePath()
    const g = new THREE.ShapeGeometry(s, 24)
    const pos = g.attributes.position
    const p = new Float32Array(pos.count * 2)
    for (let i = 0; i < pos.count; i++) { p[i * 2] = pos.getX(i); p[i * 2 + 1] = pos.getY(i) }
    g.setAttribute('aP', new THREE.BufferAttribute(p, 2))
    return g
  }, [rIn])
  const mat = useMemo(
    () => new THREE.ShaderMaterial({
      transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false,
      uniforms: { uTime: { value: 0 } },
      vertexShader: 'attribute vec2 aP; varying vec2 vP; void main(){ vP = aP; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: SWIRL_FRAG,
    }),
    [],
  )
  useFrame(({ clock }) => { mat.uniforms.uTime.value = clock.elapsedTime })
  const sp = useMemo(() => {
    const pos: number[] = []
    for (let i = 0; i < 36; i++) {
      const a = Math.random() * Math.PI, r = rIn * Math.random()
      pos.push(Math.cos(a) * r, hC + Math.sin(a) * r * 0.7 - 1.2, 0.2)
    }
    return pos
  }, [rIn])
  return (
    <group position={[ARCH.x, ARCH.y, ARCH.z]}>
      <mesh geometry={geo} material={glowMat} />
      <mesh geometry={swirl} material={mat} />
      <GlowPoints positions={[0, hC + 0.6, 0.3]} colors={['#ff9ae8']} size={20} mode="halo" />
      <GlowPoints positions={sp} colors={['#ffe66b', '#ff9ae8', '#7df9ff']} size={1.2} mode="rise" rise={3.5} sway={0.6} speed={0.3} />
    </group>
  )
}

// ---------------------------------------------------------------------------
// Estrelas-peixe colecionáveis
// ---------------------------------------------------------------------------
function starFrame() {
  const shape = (R: number) => {
    const s = new THREE.Shape()
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? R : R * 0.46
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2
      const x = Math.cos(a) * r, y = Math.sin(a) * r
      if (i === 0) s.moveTo(x, y)
      else s.lineTo(x, y)
    }
    s.closePath()
    return s
  }
  const outer = shape(1.15)
  outer.holes.push(shape(0.66))
  const g = new THREE.ExtrudeGeometry(outer, { depth: 0.22, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1 })
  g.translate(0, 0, -0.11)
  return g
}
let starGeoCache: THREE.BufferGeometry | null = null
const starMat = new THREE.MeshBasicMaterial({ color: '#ffd23f', toneMapped: false, fog: false })
const beamMat = new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })

function StarFish({ idx }: { idx: number }) {
  const p = STAR_POS[idx]
  const root = useRef<THREE.Group>(null)
  const spin = useRef<THREE.Group>(null)
  const fish = useRef<THREE.Group>(null)
  starGeoCache ??= starFrame()
  const beam = useMemo(() => new THREE.CylinderGeometry(0.07, 0.07, 36, 6, 1, true), [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (root.current) root.current.position.y = p[1] + Math.sin(t * 1.4 + idx) * 0.35
    if (spin.current) {
      spin.current.rotation.y = t * 1.6 + idx
      spin.current.scale.setScalar(1 + Math.sin(t * 3 + idx) * 0.05)
    }
    if (fish.current) fish.current.rotation.z = Math.sin(t * 5 + idx) * 0.18
    if (game.frozen) return
    const dx = game.pos.x - (MO.x + p[0]), dy = game.pos.y - (MO.y + p[1]) - 1, dz = game.pos.z - (MO.z + p[2])
    if (dx * dx + dy * dy + dz * dz < 2.9 * 2.9) collectStar(idx)
  })
  return (
    <group ref={root} position={p}>
      <mesh geometry={beam} material={beamMat} position={[0, 4, 0]} frustumCulled={false} />
      <group ref={spin} scale={1.35}>
        <mesh geometry={starGeoCache} material={starMat} />
        <group ref={fish} scale={0.62} rotation={[0, Math.PI / 2, 0]} position={[0, -0.05, 0]}>
          <mesh geometry={fishGeometry()} material={glowMat} />
        </group>
      </group>
      <GlowPoints positions={[0, 0, 0]} colors={['#ffd95a']} size={7} mode="halo" />
      <GlowPoints positions={[-1, -0.4, 0, 1, 0, 0.4, 0, 0.6, -0.5, 0.5, -0.8, 0.5, -0.6, 0.2, -0.8, 0.3, 0.9, 0.3]} colors={['#fff7b0', '#ffd95a', '#ffffff']} size={0.85} mode="rise" rise={2.4} sway={0.5} speed={0.35} />
    </group>
  )
}

function StarFishes() {
  const got = useGame((s) => s.stars)
  return (
    <>
      {STAR_POS.map((_, i) => (got.includes(i) ? null : <StarFish key={i} idx={i} />))}
    </>
  )
}

// ---------------------------------------------------------------------------
// Vagalumes
// ---------------------------------------------------------------------------
function Fireflies() {
  const pos = useMemo(() => {
    const rnd = makeRng(4242)
    const out: number[] = []
    for (let i = 0; i < 260; i++) {
      const u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, r = Math.sqrt(1 - u * u), d = 14 + rnd() * 62
      out.push(Math.cos(a) * r * d, M_CENTER.y + u * d * 0.7, Math.sin(a) * r * d)
    }
    return out
  }, [])
  return <GlowPoints positions={pos} colors={['#ffe27a', '#ffd04a', '#ffb3f0', '#9dfcff']} size={[0.55, 0.8, 0.45]} mode="wander" sway={2.6} />
}

// ---------------------------------------------------------------------------
// Luz e lógica do mundo mágico
// ---------------------------------------------------------------------------
function Lights() {
  const pl = useRef<THREE.PointLight>(null)
  const dir = useMemo(() => {
    const d = new THREE.Vector3().copy(MOON).sub(M_CENTER).normalize().multiplyScalar(100)
    return [d.x, d.y, d.z] as V3
  }, [])
  useFrame(() => {
    pl.current?.position.set(game.pos.x, game.pos.y + 2.2, game.pos.z + 2.5)
  })
  return (
    <>
      <hemisphereLight args={['#9e94ff', '#34227a', 1.7]} />
      <directionalLight position={dir} color="#d6e2ff" intensity={1.7} />
      <directionalLight position={[-dir[0] * 0.4, -30, 60]} color="#ff7ad9" intensity={0.5} />
      <pointLight ref={pl} color="#ffe3fb" intensity={22} distance={16} decay={2} />
    </>
  )
}

function Logic() {
  const near = useRef(0)
  useFrame((_, dt) => {
    if (!game.flying) return
    const dx = game.pos.x - (MO.x + ARCH.x), dy = game.pos.y - (MO.y + ARCH.y + 2.3), dz = game.pos.z - (MO.z + ARCH.z)
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz)
    near.current -= dt
    if (d < 7 && near.current <= 0 && game.portalCd <= 0 && !game.frozen) {
      near.current = 10
      useGame.getState().say('🌈 Portal de volta: voe para dentro do arco!')
    }
    if (d < 2.9 && game.portalCd <= 0 && !game.frozen && !useGame.getState().transition) travel('normal')
  })
  return null
}

export default function MagicWorld() {
  useEffect(() => {
    return () => {
      // nada a liberar: geometrias/materiais são reaproveitados
    }
  }, [])
  return (
    <>
      <MagicSky />
      <ShootingStars />
      <Lights />
      <Aurora />
      <group position={[MO.x, MO.y, MO.z]}>
        <Moon />
        {ISLANDS.map((sp, i) => <Island key={i} sp={sp} />)}
        <IslandSparkles />
        {YARN.map((y, i) => <Yarn key={i} def={y} idx={i} />)}
        <Cushions />
        <FishSchools />
        <Arch />
        <StarFishes />
        <Fireflies />
      </group>
      <Logic />
    </>
  )
}

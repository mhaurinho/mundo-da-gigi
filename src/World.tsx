import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { P, geo, mat, canvasTex, Decal, roundRect, COLORS } from './P'
import { GlowPoints } from './MagicFx'
import { game } from './game'
import { useGame } from './store'
import { completeMission } from './missions'
import {
  ISLAND_R, PATHS, RING, trees, bushes, flowers, rocks, TOWER, BED, POND, LAMPS, makeRng,
} from './layout'

// ---------- instancing ----------
interface Item { x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number; col: THREE.Color }

function Inst({ g, items, cast = true, recv = false }: { g: THREE.BufferGeometry; items: Item[]; cast?: boolean; recv?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = ref.current!
    const o = new THREE.Object3D()
    items.forEach((it, i) => {
      o.position.set(it.x, it.y, it.z)
      o.rotation.set(0, it.ry, 0)
      o.scale.set(it.sx, it.sy, it.sz)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
      m.setColorAt(i, it.col)
    })
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
    m.computeBoundingSphere()
  }, [items])
  if (!items.length) return null
  return <instancedMesh ref={ref} args={[g, mat('#ffffff'), items.length]} castShadow={cast} receiveShadow={recv} />
}

const hsl = (h: number, s: number, l: number) => new THREE.Color().setHSL(h, s, l)

function Vegetation() {
  const data = useMemo(() => {
    const trunks: Item[] = []
    const pine1: Item[] = [], pine2: Item[] = [], pine3: Item[] = []
    const round1: Item[] = [], round2: Item[] = []
    const cher1: Item[] = [], cher2: Item[] = []
    const trunkCol = new THREE.Color('#9a6a47')
    for (const t of trees) {
      const s = t.s
      const it = (y: number, k: number, col: THREE.Color, sy = 1): Item => ({ x: t.x, y: y * s, z: t.z, sx: s * k, sy: s * k * sy, sz: s * k, ry: t.rot, col })
      trunks.push({ x: t.x, y: 0.55 * s, z: t.z, sx: s, sy: s, sz: s, ry: t.rot, col: trunkCol })
      if (t.type === 'pine') {
        const c = hsl(0.38 + t.tint * 0.04, 0.45, 0.42 + t.tint * 0.08)
        const c2 = c.clone().offsetHSL(0, 0, 0.05)
        const c3 = c.clone().offsetHSL(0, 0, 0.1)
        pine1.push(it(1.5, 1, c))
        pine2.push(it(2.35, 1, c2))
        pine3.push(it(3.1, 1, c3))
      } else if (t.type === 'round') {
        const c = hsl(0.27 + t.tint * 0.08, 0.5, 0.52 + t.tint * 0.08)
        round1.push(it(2.05, 1, c, 0.9))
        round2.push(it(2.85, 0.65, c.clone().offsetHSL(0, 0, 0.05)))
      } else {
        const c = hsl(0.95 + t.tint * 0.04, 0.75, 0.8 + t.tint * 0.06)
        cher1.push(it(2.05, 1, c, 0.9))
        cher2.push(it(2.8, 0.65, c.clone().offsetHSL(0, 0, 0.04)))
      }
    }
    const bush: Item[] = bushes.map((b) => ({ x: b.x, y: 0.28 * b.s, z: b.z, sx: b.s, sy: b.s * 0.75, sz: b.s, ry: b.tint * 6, col: hsl(0.3 + b.tint * 0.06, 0.5, 0.45 + b.tint * 0.1) }))
    const rock: Item[] = rocks.map((r) => ({ x: r.x, y: 0.22 * r.s, z: r.z, sx: r.s, sy: r.s * 0.7, sz: r.s * 1.1, ry: r.rot, col: hsl(0.1, 0.05, 0.62 + (r.rot % 1) * 0.1) }))
    const stems: Item[] = flowers.map((f) => ({ x: f.x, y: f.h / 2, z: f.z, sx: 1, sy: f.h, sz: 1, ry: 0, col: new THREE.Color('#5fb85a') }))
    const heads: Item[] = flowers.map((f) => ({ x: f.x, y: f.h + 0.03, z: f.z, sx: 1, sy: 0.7, sz: 1, ry: f.x * 3, col: new THREE.Color(f.color) }))
    const centers: Item[] = flowers.map((f) => ({ x: f.x, y: f.h + 0.1, z: f.z, sx: 1, sy: 1, sz: 1, ry: 0, col: new THREE.Color('#ffcf40') }))
    return { trunks, pine1, pine2, pine3, round1, round2, cher1, cher2, bush, rock, stems, heads, centers }
  }, [])
  const g = useMemo(() => ({
    trunk: geo('cyl', [0.14, 0.22, 1.1, 5]),
    p1: geo('cone', [1.25, 1.7, 6]),
    p2: geo('cone', [0.98, 1.5, 6]),
    p3: geo('cone', [0.65, 1.2, 6]),
    ball: geo('ico', [1.2, 0]),
    ball2: geo('ico', [1, 0]),
    bush: geo('ico', [0.8, 0]),
    rock: geo('dode', [0.7, 0]),
    stem: geo('cyl', [0.012, 0.015, 1, 3]),
    head: geo('oct', [0.11, 0]),
    center: geo('sphere', [0.045, 4, 3]),
  }), [])
  return (
    <>
      <Inst g={g.trunk} items={data.trunks} />
      <Inst g={g.p1} items={data.pine1} />
      <Inst g={g.p2} items={data.pine2} />
      <Inst g={g.p3} items={data.pine3} />
      <Inst g={g.ball} items={data.round1} />
      <Inst g={g.ball2} items={data.round2} />
      <Inst g={g.ball} items={data.cher1} />
      <Inst g={g.ball2} items={data.cher2} />
      <Inst g={g.bush} items={data.bush} />
      <Inst g={g.rock} items={data.rock} />
      <Inst g={g.stem} items={data.stems} cast={false} />
      <Inst g={g.head} items={data.heads} cast={false} />
      <Inst g={g.center} items={data.centers} cast={false} />
    </>
  )
}

// ---------- chão ----------
function Ground() {
  const patches = useMemo(() => {
    const r = makeRng(7)
    return Array.from({ length: 34 }, (_, i) => {
      const a = r() * 6.28
      const d = Math.sqrt(r()) * (ISLAND_R - 4)
      return { x: Math.cos(a) * d, z: Math.sin(a) * d, s: 1.8 + r() * 3.5, c: i % 2 ? '#9adf74' : '#7fc65c', rot: r() * 6 }
    })
  }, [])
  const foam = useRef<THREE.Mesh>(null)
  const water = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (foam.current) foam.current.scale.setScalar(1 + Math.sin(t * 0.8) * 0.012)
    if (water.current) water.current.position.y = -1.6 + Math.sin(t * 0.6) * 0.04
  })
  return (
    <>
      {/* ilha */}
      <mesh
        position={[0, -0.7, 0]}
        geometry={geo('cyl', [ISLAND_R, ISLAND_R - 0.6, 1.4, 30])}
        material={[mat('#c99a6b'), mat(COLORS.grass), mat('#b98556')]}
        receiveShadow
      />
      <mesh position={[0, -4.4, 0]} geometry={geo('cyl', [ISLAND_R - 0.6, ISLAND_R - 12, 6, 14])} material={mat('#a9744a')} />
      <mesh position={[0, -8, 0]} geometry={geo('cone', [ISLAND_R - 12, 10, 8])} rotation={[Math.PI, 0, 0]} material={mat('#8f5f3c')} />
      {/* água */}
      <mesh ref={water} position={[0, -1.6, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[260, 24]} />
        <meshLambertMaterial color="#7fd8e6" flatShading />
      </mesh>
      <mesh ref={foam} position={[0, -1.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[ISLAND_R - 0.3, ISLAND_R + 2.2, 30]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.35} />
      </mesh>
      {/* manchas de grama */}
      {patches.map((p, i) => (
        <mesh key={i} position={[p.x, 0.015, p.z]} rotation={[-Math.PI / 2, 0, p.rot]} receiveShadow geometry={geo('plane', [1, 1])} scale={[p.s, p.s, 1]} material={mat(p.c)}>
        </mesh>
      ))}
      {/* pedrinhas na borda */}
      <Rim />
    </>
  )
}

function Rim() {
  const items = useMemo<Item[]>(() => {
    const r = makeRng(11)
    return Array.from({ length: 46 }, (_, i) => {
      const a = (i / 46) * 6.283 + r() * 0.1
      const d = ISLAND_R + 0.3 + r() * 1.2
      const s = 0.8 + r() * 1.4
      return { x: Math.cos(a) * d, y: -0.6 + s * 0.2, z: Math.sin(a) * d, sx: s, sy: s * 0.8, sz: s, ry: r() * 6, col: hsl(0.08, 0.1, 0.5 + r() * 0.15) }
    })
  }, [])
  return <Inst g={geo('dode', [1, 0])} items={items} />
}

// ---------- caminhos ----------
function Paths() {
  const segs = useMemo(() => {
    const out: { x: number; z: number; len: number; ang: number; w: number }[] = []
    const dots: [number, number][] = []
    for (const path of PATHS) {
      for (let i = 0; i < path.length - 1; i++) {
        const [ax, az] = path[i], [bx, bz] = path[i + 1]
        const dx = bx - ax, dz = bz - az
        const len = Math.hypot(dx, dz)
        out.push({ x: (ax + bx) / 2, z: (az + bz) / 2, len, ang: Math.atan2(dx, dz), w: 1.7 })
        for (let d = 0.6; d < len; d += 1.25) dots.push([ax + (dx / len) * d, az + (dz / len) * d])
      }
      for (const [x, z] of path) dots.push([x, z])
    }
    return { out, dots }
  }, [])
  const joints = useMemo(() => PATHS.flat(), [])
  const stones = useMemo<Item[]>(() => {
    const r = makeRng(5)
    return segs.dots.map(([x, z]) => ({ x: x + (r() - 0.5) * 0.7, y: 0.07, z: z + (r() - 0.5) * 0.7, sx: 0.28 + r() * 0.2, sy: 1, sz: 0.28 + r() * 0.2, ry: r() * 6, col: new THREE.Color('#f6ecd2') }))
  }, [segs])
  return (
    <>
      {segs.out.map((s, i) => (
        <group key={i} position={[s.x, 0, s.z]} rotation={[0, s.ang, 0]}>
          <P k="box" a={[s.w + 0.35, 0.04, s.len]} c="#d7bb85" p={[0, 0.03, 0]} cast={false} recv />
          <P k="box" a={[s.w, 0.05, s.len]} c="#ecd9a9" p={[0, 0.05, 0]} cast={false} recv />
        </group>
      ))}
      {joints.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <P k="cyl" a={[1.02, 1.02, 0.04, 10]} c="#d7bb85" p={[0, 0.03, 0]} cast={false} recv />
          <P k="cyl" a={[0.85, 0.85, 0.05, 10]} c="#ecd9a9" p={[0, 0.05, 0]} cast={false} recv />
        </group>
      ))}
      {/* anel central */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.035, 0]} receiveShadow>
        <ringGeometry args={[RING.r - RING.w / 2 - 0.2, RING.r + RING.w / 2 + 0.2, 20]} />
        <meshLambertMaterial color="#d7bb85" flatShading />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.055, 0]} receiveShadow>
        <ringGeometry args={[RING.r - RING.w / 2, RING.r + RING.w / 2, 20]} />
        <meshLambertMaterial color="#ecd9a9" flatShading />
      </mesh>
      <Inst g={geo('cyl', [1, 1, 0.04, 6])} items={stones} cast={false} recv />
    </>
  )
}

// ---------- nuvens ----------
function Clouds() {
  const clouds = useMemo(() => {
    const r = makeRng(99)
    return Array.from({ length: 9 }, () => ({
      x: (r() - 0.5) * 220,
      y: 16 + r() * 10,
      z: -70 + r() * 120,
      s: 1.4 + r() * 1.6,
      v: 0.6 + r() * 0.9,
    }))
  }, [])
  const refs = useRef<(THREE.Group | null)[]>([])
  useFrame((_, dt) => {
    clouds.forEach((c, i) => {
      const g = refs.current[i]
      if (!g) return
      c.x += c.v * dt
      if (c.x > 120) c.x = -120
      g.position.x = c.x
    })
  })
  return (
    <>
      {clouds.map((c, i) => (
        <group key={i} ref={(g) => { refs.current[i] = g }} position={[c.x, c.y, c.z]} scale={c.s}>
          <P k="ico" a={[2.2, 1]} c="#ffffff" e="#c8d8ee" s={[1.4, 0.8, 1]} cast={false} />
          <P k="ico" a={[1.7, 1]} c="#ffffff" e="#c8d8ee" p={[2.4, -0.3, 0.2]} s={[1.3, 0.8, 1]} cast={false} />
          <P k="ico" a={[1.6, 1]} c="#ffffff" e="#c8d8ee" p={[-2.5, -0.35, -0.2]} s={[1.3, 0.8, 1]} cast={false} />
          <P k="ico" a={[1.3, 1]} c="#ffffff" e="#c8d8ee" p={[0.6, 0.9, 0]} s={[1.2, 0.8, 1]} cast={false} />
        </group>
      ))}
    </>
  )
}

// ---------- portal secreto na casinha do arranhador ----------
const PORTAL_FRAG = `
  uniform float uTime; varying vec2 vP;
  void main(){
    float r = length(vP); float a = atan(vP.y, vP.x);
    float s = sin(a * 3.0 + r * 9.0 - uTime * 2.4) * 0.5 + 0.5;
    float s2 = sin(a * 2.0 - r * 12.0 + uTime * 3.0) * 0.5 + 0.5;
    vec3 c = mix(vec3(0.18, 0.04, 0.45), vec3(0.75, 0.35, 1.0), s);
    c = mix(c, vec3(1.0, 0.85, 0.4), s2 * s * 0.8);
    c += vec3(1.0, 0.9, 0.7) * exp(-r * 7.0) * 0.8;
    float edge = smoothstep(1.0, 0.8, r);
    gl_FragColor = vec4(c, edge);
  }
`
function PortalDoor() {
  const mat = useMemo(
    () => new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false,
      uniforms: { uTime: { value: 0 } },
      vertexShader: 'varying vec2 vP; void main(){ vP = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: PORTAL_FRAG,
    }),
    [],
  )
  const ring = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    mat.uniforms.uTime.value = clock.elapsedTime
    if (ring.current) ring.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 3) * 0.04)
  })
  const sp = useMemo(() => {
    const out: number[] = []
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.random() * 0.3
      out.push(Math.cos(a) * r, Math.sin(a) * r * 0.8, 0.15 + Math.random() * 0.2)
    }
    return out
  }, [])
  return (
    <group position={[0, 0, 0.77]}>
      <mesh material={mat} renderOrder={3}>
        <circleGeometry args={[0.38, 20]} />
      </mesh>
      <mesh ref={ring} position={[0, 0, 0.01]}>
        <torusGeometry args={[0.39, 0.035, 6, 20]} />
        <meshBasicMaterial color="#d9a6ff" toneMapped={false} />
      </mesh>
      <GlowPoints positions={[0, 0, 0.25]} colors={['#c58bff']} size={1.5} mode="halo" />
      <GlowPoints positions={sp} colors={['#ffe27a', '#c58bff', '#ffffff', '#ff9ae8']} size={0.2} mode="rise" rise={2.6} sway={0.5} speed={0.35} />
    </group>
  )
}

// ---------- torre arranhador + caminha ----------
function Tower() {
  const ball = useRef<THREE.Group>(null)
  const fish = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (ball.current) {
      ball.current.rotation.z = Math.sin(t * 1.6) * 0.35
      ball.current.rotation.x = Math.cos(t * 1.3) * 0.2
    }
    if (fish.current) fish.current.rotation.y = t * 0.8
  })
  const sisal = '#dcb887'
  return (
    <group position={[TOWER.x, 0, TOWER.z]}>
      <P k="cyl" a={[1.9, 2.1, 0.25, 10]} c={COLORS.teal} p={[0, 0.125, 0]} recv />
      <P k="cyl" a={[1.6, 1.6, 0.06, 10]} c="#13a8a8" p={[0, 0.27, 0]} cast={false} />
      {/* casinha */}
      <P k="box" a={[1.5, 1.2, 1.5]} c="#ffd9a8" p={[-0.2, 0.85, 0.2]} r={[0, 0.2, 0]} />
      <P k="cone" a={[1.25, 0.8, 4]} c={COLORS.orange} p={[-0.2, 1.85, 0.2]} r={[0, 0.2 + Math.PI / 4, 0]} />
      <group position={[-0.2, 0.7, 0.2]} rotation={[0, 0.2, 0]}>
        <PortalDoor />
      </group>
      {/* poste central */}
      <P k="cyl" a={[0.32, 0.32, 3.4, 8]} c={sisal} p={[0.45, 1.95, -0.3]} />
      {[0.8, 1.4, 2.0, 2.6, 3.2].map((y) => (
        <P key={y} k="cyl" a={[0.345, 0.345, 0.07, 8]} c="#c49a62" p={[0.45, y, -0.3]} cast={false} />
      ))}
      <P k="cyl" a={[1.05, 1.05, 0.2, 8]} c={COLORS.orange} p={[0.45, 2.1, -0.3]} />
      <P k="cyl" a={[0.85, 0.85, 0.2, 8]} c={COLORS.teal} p={[0.45, 3.62, -0.3]} />
      <P k="cyl" a={[0.65, 0.75, 0.16, 8]} c="#ffe1ec" p={[0.45, 3.78, -0.3]} />
      {/* bolinha pendurada */}
      <group ref={ball} position={[1.3, 2.2, -0.3]}>
        <P k="cyl" a={[0.012, 0.012, 0.8, 3]} c="#ffffff" p={[0, -0.4, 0]} cast={false} />
        <P k="ico" a={[0.22, 0]} c="#ff6f91" p={[0, -0.9, 0]} />
        <P k="cone" a={[0.07, 0.3, 3]} c="#ffd23f" p={[0.1, -1.15, 0]} r={[0, 0, 0.5]} />
      </group>
      {/* peixinho girando no topo */}
      <group ref={fish} position={[0.45, 4.2, -0.3]}>
        <group position={[0.35, 0, 0]}>
          <P k="sphere" a={[0.2, 6, 5]} c="#ff9a3c" s={[1.4, 0.8, 0.5]} />
          <P k="cone" a={[0.14, 0.24, 3]} c="#ff7a1a" p={[-0.32, 0, 0]} r={[0, 0, Math.PI / 2]} s={[1, 1, 0.4]} />
        </group>
      </group>
    </group>
  )
}

function CatBed() {
  const tex = useMemo(
    () =>
      canvasTex('bed', 256, 256, (c, w, h) => {
        c.clearRect(0, 0, w, h)
        c.fillStyle = '#ff8fb1'
        c.font = '700 70px system-ui, sans-serif'
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.fillText('Gigi', w / 2, h / 2 - 20)
        c.font = '60px system-ui'
        c.fillText('🐾', w / 2, h / 2 + 50)
      }),
    [],
  )
  return (
    <group position={[BED.x, 0, BED.z]}>
      <P k="cyl" a={[1.62, 1.62, 0.3, 12]} c="#ffe4d6" p={[0, 0.15, 0]} recv />
      <P k="torus" a={[1.65, 0.3, 6, 14]} c="#ff9e4a" p={[0, 0.28, 0]} r={[Math.PI / 2, 0, 0]} />
      <P k="box" a={[0.9, 0.22, 0.6]} c={COLORS.teal} p={[-0.6, 0.45, -1.0]} r={[0, 0.5, 0.1]} />
      <Decal tex={tex} size={[1.7, 1.7]} p={[0.1, 0.311, 0.1]} r={[-Math.PI / 2, 0, 0.3]} />
    </group>
  )
}

function Pond() {
  const koi = useRef<THREE.Group>(null)
  const pads = useRef<(THREE.Group | null)[]>([])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (koi.current) {
      koi.current.rotation.y = -t * 0.7
      koi.current.position.y = 0.09 + Math.sin(t * 3) * 0.01
    }
    pads.current.forEach((p, i) => p && (p.position.y = 0.1 + Math.sin(t * 1.2 + i * 2) * 0.012))
  })
  const rr = makeRng(3)
  const stones = Array.from({ length: 11 }, (_, i) => {
    const a = (i / 11) * 6.283
    return { x: Math.cos(a) * (POND.r + 0.1), z: Math.sin(a) * (POND.r + 0.1), s: 0.4 + rr() * 0.4 }
  })
  const padPos: [number, number, number][] = [[1.2, 0.8, 0], [-1.4, -0.6, 1], [0.2, -1.6, 2], [-0.5, 1.5, 3]]
  return (
    <group position={[POND.x, 0, POND.z]}>
      <P k="cyl" a={[POND.r, POND.r, 0.1, 14]} c="#5cc8e0" p={[0, 0.05, 0]} cast={false} recv />
      <P k="cyl" a={[POND.r - 0.9, POND.r - 0.9, 0.11, 12]} c="#7fdaf0" p={[0, 0.055, 0]} cast={false} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.115, 0]}><circleGeometry args={[POND.r - 1.05, 14]} /><meshBasicMaterial color="#d9ffff" transparent opacity={.16} depthWrite={false} /></mesh>
      {stones.map((s, i) => (
        <P key={i} k="dode" a={[s.s, 0]} c={i % 2 ? '#c9c3b8' : '#b3ada1'} p={[s.x, s.s * 0.35, s.z]} s={[1, 0.7, 1]} />
      ))}
      {padPos.map(([x, z, i]) => (
        <group key={i} position={[x, 0.1, z]} ref={(g) => { pads.current[i] = g }}>
          <P k="cyl" a={[0.4, 0.4, 0.03, 7]} c="#58c26a" cast={false} />
          {i % 2 === 0 && <P k="oct" a={[0.14, 0]} c="#ff9fc0" p={[0, 0.1, 0]} s={[1, 0.8, 1]} cast={false} />}
        </group>
      ))}
      <group ref={koi} position={[0, 0.09, 0]}>
        <group position={[2.0, 0, 0]}>
          <P k="sphere" a={[0.22, 6, 5]} c="#ff8a3c" s={[1.6, 0.5, 0.7]} cast={false} />
          <P k="cone" a={[0.14, 0.3, 3]} c="#ffffff" p={[-0.38, 0, 0]} r={[0, 0, Math.PI / 2]} s={[1, 1, 0.3]} cast={false} />
        </group>
      </group>
      {/* taboas */}
      {[-0.2, 0.2].map((o, i) => (
        <P key={i} k="cyl" a={[0.04, 0.04, 1.2, 4]} c="#7aa84a" p={[POND.r - 0.6 + o, 0.6, 1.4 + o]} />
      ))}
      <P k="cyl" a={[0.07, 0.07, 0.35, 5]} c="#8a5a3a" p={[POND.r - 0.4, 1.2, 1.6]} />
    </group>
  )
}


function PondLife() {
  const boatA = useRef<THREE.Group>(null)
  const boatB = useRef<THREE.Group>(null)
  const fish = useRef<(THREE.Group | null)[]>([])
  const seen = useRef(false)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const boats = [
      { ref: boatA.current, a: t * 0.34, r: 2.25, phase: 0.1 },
      { ref: boatB.current, a: -t * 0.25 + 2.4, r: 1.45, phase: 1.7 },
    ]
    boats.forEach(({ ref, a, r, phase }) => {
      if (!ref) return
      ref.position.set(Math.cos(a) * r, 0.22 + Math.sin(t * 2.1 + phase) * 0.075, Math.sin(a) * r)
      ref.rotation.set(Math.sin(t * 1.6 + phase) * 0.06, -a + Math.PI / 2, Math.cos(t * 1.9 + phase) * 0.08)
    })
    fish.current.forEach((f, i) => {
      if (!f) return
      const cycle = (t * (0.42 + i * .05) + i * .31) % 1
      const a = i * 2.1
      f.visible = cycle < .45
      const arc = Math.sin(Math.min(1, cycle / .45) * Math.PI)
      f.position.set(Math.cos(a) * (1.1 + i * .34), .13 + arc * (0.85 + i * .08), Math.sin(a) * (1.1 + i * .34))
      f.rotation.z = arc * 0.8 - .35
    })
    const gs = useGame.getState()
    if (!seen.current && gs.screen === 'play' && Math.hypot(game.pos.x - POND.x, game.pos.z - POND.z) < 7) {
      seen.current = true
      const name = ({ valentina: 'Valentina', gigi: 'Gigi', dexter: 'Dexter' } as const)[gs.selectedCat]
      gs.say(`${name} adora ver os barquinhos navegando! ⛵`)
      completeMission('boats')
    }
  })
  const Boat = ({ teal, innerRef }: { teal: boolean; innerRef: React.RefObject<THREE.Group | null> }) => <group ref={innerRef}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, .025, 0]}><circleGeometry args={[.85, 16]} /><meshBasicMaterial color="#113f55" transparent opacity={.18} depthWrite={false} /></mesh>
    <P k="sphere" a={[.48, 7, 5]} c="#9a5e34" p={[0, .13, 0]} s={[1.15, .38, .55]} cast={false} />
    <P k="box" a={[.05, .9, .05]} c="#f5dec1" p={[0, .7, 0]} cast={false} />
    <P k="cone" a={[.42, .7, 4]} c={teal ? '#0e8e8e' : '#f47b20'} p={[.22, .65, 0]} r={[0, 0, Math.PI / 2]} cast={false} />
    {[.45,.7,.95,1.2].map((scale, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, .025, -.38 - i * .16]} scale={scale}><ringGeometry args={[.12, .17, 12]} /><meshBasicMaterial color={teal ? '#a9f0e7' : '#ffe2af'} transparent opacity={.28 - i*.035} depthWrite={false} /></mesh>)}
  </group>
  return <group position={[POND.x, 0, POND.z]}><Boat teal={false} innerRef={boatA} /><Boat teal innerRef={boatB} />{[0,1,2].map(i => <group key={i} ref={(g) => { fish.current[i] = g }}><P k="sphere" a={[.12, 5, 4]} c={i % 2 ? '#ffb347' : '#f47b20'} s={[1.4,.55,.6]} cast={false} /><P k="cone" a={[.09,.18,3]} c="#fff1d6" p={[-.17,0,0]} r={[0,0,Math.PI/2]} cast={false} /><mesh rotation={[-Math.PI/2,0,0]} position={[0,-.1,0]}><ringGeometry args={[.16,.3,10]} /><meshBasicMaterial color="#d9ffff" transparent opacity={.45} /></mesh></group>)}</group>
}

function EdgeGrassAndPetals() {
  const grass = useMemo(() => {
    const r = makeRng(809)
    return Array.from({ length: 100 }, () => { const a = r() * Math.PI * 2, d = 26 + r() * 9; return [Math.cos(a) * d, Math.sin(a) * d, .35 + r() * .45, r()*6] as const })
  }, [])
  const petals = useRef<(THREE.Mesh | null)[]>([])
  useFrame(({ clock }) => petals.current.forEach((p, i) => { if (!p) return; const t = clock.elapsedTime + i; p.position.y = 1.2 + Math.sin(t*.8)*.5; p.position.x += Math.sin(t*.3+i)*.002; p.rotation.set(t*.7, t*.5, Math.sin(t)*.4) }))
  return <><group>{grass.map(([x,z,scale,rot],i) => <group key={i} position={[x,0,z]} rotation={[0,rot,0]}>{[0,1,2].map(j => <P key={j} k="cone" a={[.045, .5*scale, 3]} c={j === 1 ? '#55ae57' : '#76c85f'} p={[(j-1)*.12,.25*scale,0]} r={[0,0,(j-1)*.32]} cast={false} />)}</group>)}</group>{Array.from({length:18},(_,i)=><mesh key={i} ref={m=>{petals.current[i]=m}} position={[-18+(i%6)*6,1.2,10+Math.floor(i/6)*5]}><circleGeometry args={[.09,4]} /><meshBasicMaterial color={i%2?'#ffd2e3':'#fff0a4'} side={THREE.DoubleSide} transparent opacity={.78} /></mesh>)}</>
}

function PlayBall() {
  const ref = useRef<THREE.Group>(null)
  const v = useRef(new THREE.Vector2())
  useFrame((_, dt) => { const o=ref.current; if(!o) return; const dx=o.position.x-game.pos.x,dz=o.position.z-game.pos.z,d=Math.hypot(dx,dz)||1; if(d<1.25 && !game.frozen){v.current.x+=(dx/d)*5*dt;v.current.y+=(dz/d)*5*dt} v.current.multiplyScalar(1-dt*1.7); o.position.x+=v.current.x*dt;o.position.z+=v.current.y*dt;o.rotation.z-=v.current.x*dt*3;o.rotation.x+=v.current.y*dt*3 })
  return <group ref={ref} position={[12,.48,8]}><P k="sphere" a={[.48,8,6]} c="#ff9fc0" s={[1,1,.8]} /><P k="torus" a={[.33,.045,5,10]} c="#ffd23f" r={[Math.PI/2,0,0]} /></group>
}

function Lamps() {
  return (
    <>
      {LAMPS.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <P k="cyl" a={[0.08, 0.12, 2.3, 5]} c="#4a4f5c" p={[0, 1.15, 0]} />
          <P k="cyl" a={[0.22, 0.12, 0.12, 6]} c="#4a4f5c" p={[0, 2.3, 0]} />
          <P k="ico" a={[0.28, 0]} c="#fff2b0" e="#ffd75a" p={[0, 2.62, 0]} cast={false} />
          <P k="cone" a={[0.34, 0.28, 6]} c={COLORS.orange} p={[0, 2.98, 0]} />
        </group>
      ))}
    </>
  )
}

function Butterflies() {
  const refs = useRef<(THREE.Group | null)[]>([])
  const data = useMemo(() => {
    const r = makeRng(42)
    const cols = ['#ffb347', '#ff8fb1', '#8fd3ff', '#c7a6ff', '#ffe066']
    return Array.from({ length: 7 }, (_, i) => ({ cx: (r() - 0.5) * 50, cz: (r() - 0.5) * 50, ph: r() * 6, sp: 0.3 + r() * 0.4, rad: 3 + r() * 5, col: cols[i % cols.length] }))
  }, [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    data.forEach((d, i) => {
      const g = refs.current[i]
      if (!g) return
      const a = t * d.sp + d.ph
      const x = d.cx + Math.cos(a) * d.rad
      const z = d.cz + Math.sin(a * 1.3) * d.rad
      g.position.set(x, 1.2 + Math.sin(t * 1.7 + d.ph) * 0.4, z)
      g.rotation.y = -a * 1.0 + Math.PI
      const fl = Math.sin(t * 22 + i) * 0.9
      ;(g.children[0] as THREE.Object3D).rotation.z = fl
      ;(g.children[1] as THREE.Object3D).rotation.z = -fl
    })
  })
  return (
    <>
      {data.map((d, i) => (
        <group key={i} ref={(g) => { refs.current[i] = g }}>
          <group>
            <mesh position={[0.1, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={geo('plane', [0.2, 0.18])}>
              <meshBasicMaterial color={d.col} side={THREE.DoubleSide} />
            </mesh>
          </group>
          <group>
            <mesh position={[-0.1, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={geo('plane', [0.2, 0.18])}>
              <meshBasicMaterial color={d.col} side={THREE.DoubleSide} />
            </mesh>
          </group>
        </group>
      ))}
    </>
  )
}

export default function World() {
  return (
    <>
      <Ground />
      <Paths />
      <Vegetation />
      <Tower />
      <CatBed />
      <Pond />
      <PondLife />
      <EdgeGrassAndPetals />
      <PlayBall />
      <Lamps />
      <Clouds />
      <Butterflies />
    </>
  )
}
export { roundRect }

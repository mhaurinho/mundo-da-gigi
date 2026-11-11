import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const hash = (x: number, y: number, z: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453
  return s - Math.floor(s)
}

/** Geometria "com cara de low-poly" deformada de forma determinística (vértices iguais se movem juntos). */
export function jitter(g: THREE.BufferGeometry, amt: number, ay = 1) {
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const rx = Math.round(x * 40), ry = Math.round(y * 40), rz = Math.round(z * 40)
    p.setXYZ(
      i,
      x + (hash(rx, ry, rz) - 0.5) * amt,
      y + (hash(rz + 3, rx, ry) - 0.5) * amt * ay,
      z + (hash(ry, rz + 7, rx) - 0.5) * amt,
    )
  }
  p.needsUpdate = true
  return g
}

const _v2 = new THREE.Vector2()
const _m = new THREE.Matrix4()
const _q = new THREE.Quaternion()
const _e = new THREE.Euler()

type V3 = [number, number, number]

/** Junta várias peças coloridas (vertex colors) em UMA geometria => 1 draw call por ilha. */
export class Mesher {
  parts: THREE.BufferGeometry[] = []
  add(g: THREE.BufferGeometry, color: THREE.ColorRepresentation, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: number | V3 = 1, shade = 0.08) {
    const c = g.index ? g.toNonIndexed() : g.clone()
    c.deleteAttribute('uv')
    c.clearGroups()
    _e.set(r[0], r[1], r[2])
    _q.setFromEuler(_e)
    const sv = typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(s[0], s[1], s[2])
    _m.compose(new THREE.Vector3(p[0], p[1], p[2]), _q, sv)
    c.applyMatrix4(_m)
    const col = new THREE.Color(color)
    const n = c.attributes.position.count
    const arr = new Float32Array(n * 3)
    for (let i = 0; i < n; i += 3) {
      const f = 1 + (hash(i * 0.37, p[0] + p[1], p[2] + n) - 0.5) * 2 * shade
      for (let k = 0; k < 3 && i + k < n; k++) {
        arr[(i + k) * 3] = col.r * f
        arr[(i + k) * 3 + 1] = col.g * f
        arr[(i + k) * 3 + 2] = col.b * f
      }
    }
    c.setAttribute('color', new THREE.BufferAttribute(arr, 3))
    this.parts.push(c)
    return this
  }
  build() {
    const g = mergeGeometries(this.parts, false)!
    this.parts.forEach((x) => x.dispose())
    g.computeBoundingSphere()
    return g
  }
}

// ---------------------------------------------------------------------------
// Pontos brilhantes (halos, vagalumes, brilhos subindo). Um único draw call.
// ---------------------------------------------------------------------------
const VERT = /* glsl */ `
  attribute float aSize; attribute float aPhase; attribute vec3 aColor;
  uniform float uTime; uniform float uScale; uniform float uMode; uniform float uRise; uniform float uSway; uniform float uSpeed;
  varying vec3 vC; varying float vA; varying float vPh;
  void main(){
    vec3 p = position;
    float a = 1.0; float sz = aSize;
    if (uMode > 0.5) {
      float life = fract(uTime * uSpeed + aPhase);
      p.y += life * uRise;
      p.x += sin(uTime * 0.9 + aPhase * 40.0) * uSway * (0.3 + life);
      p.z += cos(uTime * 0.7 + aPhase * 31.0) * uSway * (0.3 + life);
      a = smoothstep(0.0, 0.12, life) * smoothstep(1.0, 0.55, life);
      sz *= 0.6 + 0.8 * (1.0 - life);
    } else if (uMode < -0.5) {
      // vagalumes: vagam livremente
      p.x += sin(uTime * 0.35 + aPhase * 50.0) * uSway + sin(uTime * 0.8 + aPhase * 9.0) * 0.8;
      p.y += sin(uTime * 0.28 + aPhase * 37.0) * uSway * 0.6;
      p.z += cos(uTime * 0.31 + aPhase * 23.0) * uSway + cos(uTime * 0.7 + aPhase * 5.0) * 0.8;
      a = 0.55 + 0.45 * sin(uTime * 2.0 + aPhase * 60.0);
    } else {
      a = 0.8 + 0.2 * sin(uTime * 1.7 + aPhase * 30.0);
      sz *= 0.92 + 0.08 * sin(uTime * 2.0 + aPhase * 20.0);
    }
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(sz * uScale / max(0.1, -mv.z), 1.0, 220.0);
    vC = aColor; vA = a; vPh = aPhase;
  }
`
const FRAG = /* glsl */ `
  uniform float uMode;
  varying vec3 vC; varying float vA; varying float vPh;
  void main(){
    vec2 q = gl_PointCoord - 0.5;
    float d = length(q);
    float g = smoothstep(0.5, 0.0, d);
    float core = g * g;
    float cross = 0.0;
    if (uMode > 0.5) {
      float c1 = pow(max(0.0, 1.0 - abs(q.x) * 9.0), 2.0) * max(0.0, 1.0 - abs(q.y) * 2.2);
      float c2 = pow(max(0.0, 1.0 - abs(q.y) * 9.0), 2.0) * max(0.0, 1.0 - abs(q.x) * 2.2);
      cross = (c1 + c2) * 0.9;
    }
    float a = (core + cross + g * 0.25) * vA;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vC * a, a);
  }
`

export interface GlowProps {
  positions: number[]
  colors: string[] // por ponto (cicla)
  size: number | number[]
  /** 'halo' fixo pulsando | 'rise' brilhos subindo | 'wander' vagalumes */
  mode?: 'halo' | 'rise' | 'wander'
  rise?: number
  sway?: number
  speed?: number
  position?: V3
}

export function GlowPoints({ positions, colors, size, mode = 'halo', rise = 3, sway = 0.4, speed = 0.25, position }: GlowProps) {
  const { geometry, material } = useMemo(() => {
    const n = positions.length / 3
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    const sz = new Float32Array(n)
    const ph = new Float32Array(n)
    const col = new Float32Array(n * 3)
    const tmp = new THREE.Color()
    for (let i = 0; i < n; i++) {
      sz[i] = Array.isArray(size) ? size[i % size.length] : size
      ph[i] = hash(i * 1.7, positions[i * 3], positions[i * 3 + 2])
      tmp.set(colors[i % colors.length])
      col[i * 3] = tmp.r
      col[i * 3 + 1] = tmp.g
      col[i * 3 + 2] = tmp.b
    }
    g.setAttribute('aSize', new THREE.BufferAttribute(sz, 1))
    g.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1))
    g.setAttribute('aColor', new THREE.BufferAttribute(col, 3))
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5)
    const m = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uScale: { value: 600 },
        uMode: { value: mode === 'rise' ? 1 : mode === 'wander' ? -1 : 0 },
        uRise: { value: rise },
        uSway: { value: sway },
        uSpeed: { value: speed },
      },
    })
    return { geometry: g, material: m }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useFrame(({ clock, gl, camera }) => {
    const u = material.uniforms
    u.uTime.value = clock.elapsedTime
    const h = gl.getDrawingBufferSize(_v2).y
    u.uScale.value = h / (2 * Math.tan(((camera as THREE.PerspectiveCamera).fov * Math.PI) / 360))
  })
  return <points geometry={geometry} material={material} position={position} frustumCulled={false} renderOrder={5} />
}

import * as THREE from 'three'
import type { ThreeElements } from '@react-three/fiber'

// ---------- cache de geometrias / materiais (low-poly flat shaded) ----------
type Kind = 'box' | 'sphere' | 'cyl' | 'cone' | 'ico' | 'oct' | 'dode' | 'torus' | 'plane'

const geoCache = new Map<string, THREE.BufferGeometry>()

export function geo(kind: Kind, a: number[]): THREE.BufferGeometry {
  const key = kind + a.join(',')
  let g = geoCache.get(key)
  if (g) return g
  switch (kind) {
    case 'box':
      g = new THREE.BoxGeometry(a[0], a[1], a[2])
      break
    case 'sphere':
      g = new THREE.SphereGeometry(a[0], a[1] ?? 8, a[2] ?? 6)
      break
    case 'cyl':
      g = new THREE.CylinderGeometry(a[0], a[1], a[2], a[3] ?? 8, 1)
      break
    case 'cone':
      g = new THREE.ConeGeometry(a[0], a[1], a[2] ?? 6, 1)
      break
    case 'ico':
      g = new THREE.IcosahedronGeometry(a[0], a[1] ?? 0)
      break
    case 'oct':
      g = new THREE.OctahedronGeometry(a[0], a[1] ?? 0)
      break
    case 'dode':
      g = new THREE.DodecahedronGeometry(a[0], a[1] ?? 0)
      break
    case 'torus':
      g = new THREE.TorusGeometry(a[0], a[1], a[2] ?? 5, a[3] ?? 10)
      break
    case 'plane':
      g = new THREE.PlaneGeometry(a[0], a[1])
      break
  }
  geoCache.set(key, g)
  return g
}

const matCache = new Map<string, THREE.Material>()

export function mat(color: string, emissive?: string, opacity = 1): THREE.MeshLambertMaterial {
  const key = `${color}|${emissive ?? ''}|${opacity}`
  let m = matCache.get(key)
  if (!m) {
    m = new THREE.MeshLambertMaterial({
      color,
      flatShading: true,
      emissive: emissive ?? '#000000',
      transparent: opacity < 1,
      opacity,
    })
    matCache.set(key, m)
  }
  return m as THREE.MeshLambertMaterial
}

export const basicMat = (color: string, opacity = 1, side: THREE.Side = THREE.FrontSide) =>
  new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, side })

type V3 = [number, number, number]

interface PProps extends Omit<ThreeElements['mesh'], 'args' | 'ref'> {
  k: Kind
  a: number[]
  c: string
  e?: string
  p?: V3
  r?: V3
  s?: V3 | number
  cast?: boolean
  recv?: boolean
}

/** Pequena primitiva low-poly (mesh) com geometria/material compartilhados. */
export function P({ k, a, c, e, p, r, s, cast = true, recv = false, ...rest }: PProps) {
  return (
    <mesh
      geometry={geo(k, a)}
      material={mat(c, e)}
      position={p}
      rotation={r}
      scale={s}
      castShadow={cast}
      receiveShadow={recv}
      {...rest}
    />
  )
}

// ---------- texturas de canvas (rótulos, placas) ----------
const texCache = new Map<string, THREE.CanvasTexture>()

export function canvasTex(
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): THREE.CanvasTexture {
  let t = texCache.get(key)
  if (t) return t
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  const ctx = cv.getContext('2d')!
  draw(ctx, w, h)
  t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  texCache.set(key, t)
  return t
}

/** Plano com textura de canvas (unlit, nítido). */
export function Decal({
  tex,
  size,
  p,
  r,
  order = 0,
}: {
  tex: THREE.Texture
  size: [number, number]
  p: V3
  r?: V3
  order?: number
}) {
  return (
    <mesh position={p} rotation={r} renderOrder={order}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={tex} transparent toneMapped={false} />
    </mesh>
  )
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

export const COLORS = {
  orange: '#F47B20',
  teal: '#0E8E8E',
  cream: '#FFF1DC',
  grass: '#8fd16a',
}

// ---------- texturas de arquivo (/assets) ----------
const fileTexCache = new Map<string, THREE.Texture>()
const texLoader = new THREE.TextureLoader()

/** Carrega uma imagem de /assets com sRGB e anisotropia (cache; não suspende). */
export function loadTex(file: string, anisotropy = 16): THREE.Texture {
  let t = fileTexCache.get(file)
  if (t) return t
  t = texLoader.load(`/assets/${file}`)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = anisotropy
  t.generateMipmaps = true
  t.minFilter = THREE.LinearMipmapLinearFilter
  fileTexCache.set(file, t)
  return t
}

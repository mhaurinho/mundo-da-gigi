// Layout estático do mundo + colisões (determinístico)
export const ISLAND_R = 38

export function makeRng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export interface Circle { x: number; z: number; r: number }
export interface Rect { x: number; z: number; hw: number; hd: number }

export const circles: Circle[] = []
export const rects: Rect[] = []

// ---------- elementos fixos ----------
export const SHOP = { x: 0, z: -19, hw: 5.5, hd: 3.5 }
export const SHELVES = [
  { x: -3.7, z: -14.7, hw: 1.3, hd: 0.45 },
  { x: 3.7, z: -14.7, hw: 1.3, hd: 0.45 },
]
export const DOOR = { x: 0, z: -15 }
export const TOWER = { x: 0, z: 0 }
export const BED = { x: -4.4, z: 3.2, r: 1.9 }
export const POND = { x: -15, z: -11, r: 3.8 }
export const LITTER = { x: 21, z: -10, rot: -Math.PI / 2 }
export const LITTER_DOOR = { x: 19.2, z: -10 }
export const BILLBOARD_RIO = { x: 6.6, z: -12.6, rot: -0.32, w: 3.3, h: 4.2 }
export const BILLBOARD_LOGO = { x: 12.4, z: -13.6, rot: -0.45, w: 2.5 }
export const SPAWN = { x: 0, z: 7 }
export const LAMPS: [number, number][] = [[-3.2, -9], [3.2, -9], [8, 8], [-9, 11]]
export const TOY_GARDEN = { x: 14, z: -6.3, r: 5.6 }

rects.push(
  { x: SHOP.x, z: SHOP.z, hw: SHOP.hw, hd: SHOP.hd },
  ...SHELVES,
)
circles.push(
  { x: TOWER.x, z: TOWER.z, r: 1.1 },
  { x: POND.x, z: POND.z, r: POND.r - 0.4 },
  { x: LITTER.x, z: LITTER.z, r: 1.35 },
  { x: LITTER.x + 0.2, z: LITTER.z + 2.6, r: 0.6 }, // saco de areia
  ...LAMPS.map(([x, z]) => ({ x, z, r: 0.3 })),
)
// pernas dos outdoors (colisão)
for (const [b, half] of [[BILLBOARD_RIO, BILLBOARD_RIO.w / 2 - 0.35], [BILLBOARD_LOGO, BILLBOARD_LOGO.w / 2 - 0.25]] as const) {
  for (const sd of [-1, 1]) circles.push({ x: b.x + Math.cos(b.rot) * half * sd, z: b.z - Math.sin(b.rot) * half * sd, r: 0.24 })
}

// ---------- caminhos ----------
export const PATHS: [number, number][][] = [
  [[0, -14.8], [0, -9], [0, -5]], // loja -> centro
  [[5, 0], [10, 1.5], [16, 3]], // catnip
  [[-5, -0.5], [-10, -2], [-18, -4]], // varinha
  [[0, 5], [1, 10], [4, 15]], // sul
  [[3.5, -5.5], [8, -7], [10, -7]], // sachê leste
  [[2.5, -7.5], [12, -9.5], [19, -10]], // banheiro
  [[-2, 6], [-8, 9], [-13, 11]],
]
export const RING = { r: 4.9, w: 1.3 }

export function distToSegment(px: number, pz: number, a: [number, number], b: [number, number]) {
  const abx = b[0] - a[0], abz = b[1] - a[1]
  const l2 = abx * abx + abz * abz
  let t = l2 ? ((px - a[0]) * abx + (pz - a[1]) * abz) / l2 : 0
  t = Math.max(0, Math.min(1, t))
  return Math.hypot(px - (a[0] + abx * t), pz - (a[1] + abz * t))
}

function distToPaths(x: number, z: number) {
  let d = Math.abs(Math.hypot(x, z) - RING.r) - RING.w / 2
  for (const path of PATHS) for (let i = 0; i < path.length - 1; i++) d = Math.min(d, distToSegment(x, z, path[i], path[i + 1]))
  return d
}

// ---------- pickups ----------
export type PickupKind = 'sachet' | 'creamy' | 'catnip' | 'yogurt' | 'wand' | 'churu'
export interface PickupDef {
  id: string
  kind: PickupKind
  variant: string
  x: number
  z: number
  label: string
}

export const PICKUPS: PickupDef[] = [
  { id: 's1', kind: 'sachet', variant: 'tiki', x: 9, z: -7.5, label: 'Sachê Tiki Cat' },
  { id: 's2', kind: 'sachet', variant: 'carnilove', x: -9.5, z: 8.5, label: 'Sachê Carnilove' },
  { id: 's3', kind: 'sachet', variant: 'wanpy', x: 8.5, z: 12, label: 'Sachê Wanpy Stew' },
  { id: 'c1', kind: 'creamy', variant: 'creamy', x: 4.2, z: 15.5, label: 'Creamy Wanpy' },
  { id: 'c2', kind: 'creamy', variant: 'stix', x: -14, z: 12, label: 'Tiki Cat Stix' },
  { id: 'n1', kind: 'catnip', variant: 'catnip', x: 17, z: 3.4, label: 'Catnip Yeowww' },
  { id: 'y1', kind: 'yogurt', variant: 'yogurt', x: -8, z: -8, label: 'Iogurte funcional' },
  { id: 'y2', kind: 'yogurt', variant: 'yogurt', x: 22, z: 12, label: 'Iogurte funcional' },
  { id: 's4', kind: 'sachet', variant: 'tiki', x: -22, z: 0, label: 'Sachê Tiki Cat' },
  { id: 'h1', kind: 'churu', variant: 'churu', x: -5.5, z: 16, label: 'Churu Atum e Salmão' },
  { id: 'w1', kind: 'wand', variant: 'wand', x: -18.5, z: -4, label: 'Varinha para gatos' },
]

for (const p of PICKUPS) if (p.kind !== 'wand') { /* itens colecionáveis não bloqueiam */ }

// ---------- vegetação ----------
export type TreeType = 'pine' | 'round' | 'cherry'
export interface Tree { x: number; z: number; type: TreeType; s: number; rot: number; tint: number }
export interface Bush { x: number; z: number; s: number; tint: number }
export interface Flower { x: number; z: number; h: number; color: string }
export interface Rock { x: number; z: number; s: number; rot: number }

const rnd = makeRng(20240611)

function free(x: number, z: number, margin: number) {
  if (distToPaths(x, z) < margin) return false
  if (Math.hypot(x - TOWER.x, z - TOWER.z) < 6.8 + margin * 0.3) return false
  if (Math.hypot(x - BED.x, z - BED.z) < BED.r + margin) return false
  if (Math.hypot(x - SPAWN.x, z - SPAWN.z) < 3) return false
  if (Math.hypot(x - TOY_GARDEN.x, z - TOY_GARDEN.z) < TOY_GARDEN.r + margin) return false
  if (Math.abs(x - SHOP.x) < SHOP.hw + margin + 1.5 && z < SHOP.z + SHOP.hd + margin + 4 && z > SHOP.z - SHOP.hd - margin) return false
  if (Math.hypot(x - POND.x, z - POND.z) < POND.r + margin) return false
  if (Math.hypot(x - LITTER.x, z - LITTER.z) < 4.5 + margin * 0.3) return false
  for (const p of PICKUPS) if (Math.hypot(x - p.x, z - p.z) < 3 + margin * 0.3) return false
  for (const [lx, lz] of LAMPS) if (Math.hypot(x - lx, z - lz) < 1.5) return false
  if (Math.hypot(x - BILLBOARD_RIO.x, z - BILLBOARD_RIO.z) < 4 + margin * 0.3) return false
  if (Math.hypot(x - BILLBOARD_LOGO.x, z - BILLBOARD_LOGO.z) < 3 + margin * 0.3) return false
  return true
}

export const trees: Tree[] = []
{
  let tries = 0
  while (trees.length < 78 && tries++ < 3000) {
    const ang = rnd() * Math.PI * 2
    const rad = 9 + Math.sqrt(rnd()) * 27.5
    const x = Math.cos(ang) * rad
    const z = Math.sin(ang) * rad
    if (!free(x, z, 2.4)) continue
    if (trees.some((t) => Math.hypot(t.x - x, t.z - z) < 3.2)) continue
    const q = rnd()
    trees.push({
      x, z,
      type: q < 0.42 ? 'pine' : q < 0.8 ? 'round' : 'cherry',
      s: 0.85 + rnd() * 0.7,
      rot: rnd() * 6.28,
      tint: rnd(),
    })
  }
  for (const t of trees) circles.push({ x: t.x, z: t.z, r: 0.5 * t.s })
}

export const bushes: Bush[] = []
{
  let tries = 0
  while (bushes.length < 40 && tries++ < 2000) {
    const ang = rnd() * Math.PI * 2
    const rad = 6 + Math.sqrt(rnd()) * 31
    const x = Math.cos(ang) * rad
    const z = Math.sin(ang) * rad
    if (!free(x, z, 1.4)) continue
    if (trees.some((t) => Math.hypot(t.x - x, t.z - z) < 1.8)) continue
    bushes.push({ x, z, s: 0.6 + rnd() * 0.6, tint: rnd() })
  }
  for (const b of bushes) circles.push({ x: b.x, z: b.z, r: 0.55 * b.s })
}

export const rocks: Rock[] = []
{
  let tries = 0
  while (rocks.length < 16 && tries++ < 1500) {
    const ang = rnd() * Math.PI * 2
    const rad = 8 + Math.sqrt(rnd()) * 29
    const x = Math.cos(ang) * rad
    const z = Math.sin(ang) * rad
    if (!free(x, z, 1.5)) continue
    if (trees.some((t) => Math.hypot(t.x - x, t.z - z) < 1.8)) continue
    rocks.push({ x, z, s: 0.5 + rnd() * 0.8, rot: rnd() * 6 })
  }
  for (const r of rocks) circles.push({ x: r.x, z: r.z, r: 0.6 * r.s })
}

const FLOWER_COLORS = ['#ff8fb1', '#ffd54a', '#ffffff', '#ff9a5a', '#c7a6ff', '#ff6f91']
export const flowers: Flower[] = []
{
  let tries = 0
  while (flowers.length < 190 && tries++ < 4000) {
    // agrupa em canteiros
    const ang = rnd() * Math.PI * 2
    const rad = 3 + Math.sqrt(rnd()) * 33
    const x = Math.cos(ang) * rad
    const z = Math.sin(ang) * rad
    if (!free(x, z, 0.9)) continue
    const col = FLOWER_COLORS[Math.floor(rnd() * FLOWER_COLORS.length)]
    const n = 1 + Math.floor(rnd() * 4)
    for (let i = 0; i < n; i++) {
      const fx = x + (rnd() - 0.5) * 1.6
      const fz = z + (rnd() - 0.5) * 1.6
      if (Math.hypot(fx, fz) > ISLAND_R - 1.5) continue
      if (!free(fx, fz, 0.6)) continue
      flowers.push({ x: fx, z: fz, h: 0.3 + rnd() * 0.25, color: rnd() < 0.2 ? FLOWER_COLORS[Math.floor(rnd() * 6)] : col })
    }
  }
}

// ---------- colisão ----------
export function groundY(x: number, z: number) {
  return Math.hypot(x - BED.x, z - BED.z) < BED.r - 0.4 ? 0.3 : 0
}

export function resolveCollisions(p: { x: number; z: number }, radius = 0.4) {
  for (const c of circles) {
    const dx = p.x - c.x, dz = p.z - c.z
    const min = c.r + radius
    const d2 = dx * dx + dz * dz
    if (d2 < min * min) {
      const d = Math.sqrt(d2) || 0.0001
      p.x = c.x + (dx / d) * min
      p.z = c.z + (dz / d) * min
    }
  }
  for (const r of rects) {
    const cx = Math.max(r.x - r.hw, Math.min(r.x + r.hw, p.x))
    const cz = Math.max(r.z - r.hd, Math.min(r.z + r.hd, p.z))
    const dx = p.x - cx, dz = p.z - cz
    const d2 = dx * dx + dz * dz
    if (d2 < radius * radius) {
      if (d2 > 1e-6) {
        const d = Math.sqrt(d2)
        p.x = cx + (dx / d) * radius
        p.z = cz + (dz / d) * radius
      } else {
        // dentro: empurra pra fora pelo eixo mais próximo
        const ox = r.hw - Math.abs(p.x - r.x), oz = r.hd - Math.abs(p.z - r.z)
        if (ox < oz) p.x = r.x + Math.sign(p.x - r.x || 1) * (r.hw + radius)
        else p.z = r.z + Math.sign(p.z - r.z || 1) * (r.hd + radius)
      }
    }
  }
  const d = Math.hypot(p.x, p.z)
  const max = ISLAND_R - 1.2
  if (d > max) {
    p.x = (p.x / d) * max
    p.z = (p.z / d) * max
  }
}

export function randomFreeSpot(rand: () => number, minFromGigi?: { x: number; z: number; d: number }) {
  for (let i = 0; i < 60; i++) {
    const a = rand() * Math.PI * 2
    const r = 6 + Math.sqrt(rand()) * 24
    const x = Math.cos(a) * r, z = Math.sin(a) * r
    if (minFromGigi && Math.hypot(x - minFromGigi.x, z - minFromGigi.z) < minFromGigi.d) continue
    const q = { x, z }
    resolveCollisions(q, 0.8)
    if (Math.hypot(q.x - x, q.z - z) < 0.05) return q
  }
  return { x: 10, z: 10 }
}

import * as THREE from 'three'

/** Origem do mundo mágico (longe do mundo normal para nada interagir entre os dois). */
export const MO = new THREE.Vector3(1000, 100, 0)
/** Centro e raio do "mundo" jogável (coordenadas locais). */
export const M_CENTER = new THREE.Vector3(0, 20, 0)
export const M_BOUND = 80
export const M_SPAWN = new THREE.Vector3(0, 4.5, 5)
export const ARCH = new THREE.Vector3(0, 0.5, -6.5)

export interface IslandSpec { x: number; y: number; z: number; r: number; hue: number; trees: number; crystals: number; seed: number; central?: boolean }

export const ISLANDS: IslandSpec[] = [
  { x: 0, y: 0, z: 0, r: 11.5, hue: 0, trees: 3, crystals: 4, seed: 11, central: true },
  { x: 29, y: 8, z: -13, r: 6, hue: 1, trees: 2, crystals: 3, seed: 21 },
  { x: -31, y: 12, z: -6, r: 6.5, hue: 2, trees: 3, crystals: 3, seed: 31 },
  { x: -14, y: 24, z: -30, r: 5, hue: 3, trees: 1, crystals: 3, seed: 41 },
  { x: 18, y: 30, z: -35, r: 4.6, hue: 0, trees: 2, crystals: 2, seed: 51 },
  { x: 38, y: 18, z: 15, r: 5.2, hue: 2, trees: 2, crystals: 3, seed: 61 },
  { x: -34, y: -2, z: 22, r: 5.6, hue: 1, trees: 2, crystals: 3, seed: 71 },
  { x: 8, y: -10, z: 30, r: 4.8, hue: 3, trees: 1, crystals: 2, seed: 81 },
  { x: -8, y: 34, z: 10, r: 4.2, hue: 0, trees: 1, crystals: 3, seed: 91 },
  { x: -42, y: 28, z: -28, r: 3.6, hue: 1, trees: 1, crystals: 2, seed: 101 },
  { x: 24, y: 42, z: -8, r: 3.8, hue: 2, trees: 1, crystals: 3, seed: 111 },
]

/** 7 estrelas-peixe (posições locais). */
export const STAR_POS: [number, number, number][] = [
  [36, 10, -22], // atrás da ilha do leste
  [-22, 6, 18], // dentro do novelo gigante
  [-33, 17, -41], // perto da lua
  [12, 16, 22], // no meio do cardume
  [-8, 40, 10], // no alto, acima da ilha de cima
  [8, -17, 30], // pendurada sob a ilha do sul
  [27, 46, -11], // topo do mundo, entre cristais
]

export const MOON = new THREE.Vector3(-46, 25, -56)
export const MOON_R = 11

export const YARN: { p: [number, number, number]; r: number; cols: string[]; hollow: boolean }[] = [
  { p: [-22, 6, 18], r: 4.6, cols: ['#ff6fa8', '#ffd23f', '#7df9ff', '#ff9a3c'], hollow: true },
  { p: [22, 22, 17], r: 3, cols: ['#ff8ae2', '#b69cff', '#ffffff'], hollow: true },
  { p: [-30, 36, -2], r: 2.6, cols: ['#7df9ff', '#3aa8ff', '#9affc8'], hollow: true },
  { p: [47, -5, -3], r: 3.2, cols: ['#ffb36b', '#ff6f91', '#ffe66b'], hollow: true },
]

export const CUSHIONS: [number, number, number][] = [
  [10, 6, 12], [-14, 9, 6], [17, 14, -12], [-20, 18, -16], [3, 22, -14], [34, 28, 2], [-26, 24, 12], [-4, -5, -6],
]

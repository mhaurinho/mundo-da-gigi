import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import Cat from './Cat'
import World from './World'
import Products from './Products'
import { ShopBuilding, Shelves } from './Shop'
import { Effects, emit } from './Effects'
import Billboards from './Billboards'
import MagicWorld from './MagicWorld'
import RainbowTrail from './RainbowTrail'
import Toys from './Toys'
import WorldEnhancements from './WorldEnhancements'
import { PORTAL_DOOR, travel } from './portal'
import { game } from './game'
import { useGame } from './store'
import { sfx, meow } from './audio'
import { adjustCamera, cameraControl, cameraOffset } from './cameraControl'
import { useQuality } from './quality'

export const isTouch = typeof window !== 'undefined' && (matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window)

const SKY_THEMES = {
  day: { top: '#58b8ff', mid: '#a8dcff', bot: '#e9f7ff', bg: '#bfe6ff', fog: '#dff3ff', sunColor: '#ffe8c7', sunInt: 2.15, hemiTop: '#fff4e5', hemiBot: '#a6b8ce', hemiInt: 1.6 },
  sunset: { top: '#2b194d', mid: '#e86832', bot: '#ffd18c', bg: '#f29559', fog: '#f5b282', sunColor: '#ff9d52', sunInt: 2.0, hemiTop: '#ffd1a3', hemiBot: '#57436e', hemiInt: 1.35 },
  night: { top: '#04081b', mid: '#0f1c3f', bot: '#1d2f5c', bg: '#081028', fog: '#101d3f', sunColor: '#9cc4ff', sunInt: 1.05, hemiTop: '#6c8cd5', hemiBot: '#1c2640', hemiInt: 0.9 },
} as const

function Sky() {
  const timeOfDay = useGame((s) => s.timeOfDay)
  const ref = useRef<THREE.Mesh>(null)
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          top: { value: new THREE.Color('#58b8ff') },
          mid: { value: new THREE.Color('#a8dcff') },
          bot: { value: new THREE.Color('#e9f7ff') },
        },
        vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader:
          'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vP; void main(){ float h = normalize(vP).y; vec3 c = mix(bot, mid, smoothstep(-0.05, 0.25, h)); c = mix(c, top, smoothstep(0.2, 0.85, h)); gl_FragColor = vec4(c, 1.0); }',
      }),
    [],
  )
  useEffect(() => {
    const th = SKY_THEMES[timeOfDay]
    mat.uniforms.top.value.set(th.top)
    mat.uniforms.mid.value.set(th.mid)
    mat.uniforms.bot.value.set(th.bot)
  }, [mat, timeOfDay])
  useFrame(({ camera }) => ref.current?.position.copy(camera.position))
  return (
    <mesh ref={ref} material={mat} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[180, 16, 10]} />
    </mesh>
  )
}

function Sun() {
  const pretty = useQuality(s => s.mode === 'pretty')
  const timeOfDay = useGame((s) => s.timeOfDay)
  const th = SKY_THEMES[timeOfDay]
  const light = useRef<THREE.DirectionalLight>(null)
  const target = useMemo(() => new THREE.Object3D(), [])
  useFrame(() => {
    const l = light.current
    if (!l) return
    const sunY = timeOfDay === 'sunset' ? 14 : 26
    l.position.set(game.pos.x + 16, sunY, game.pos.z + 12)
    target.position.set(game.pos.x, 0, game.pos.z)
    target.updateMatrixWorld()
  })
  return (
    <>
      <primitive object={target} />
      <directionalLight
        ref={light}
        target={target}
        color={th.sunColor}
        intensity={th.sunInt}
        castShadow={pretty}
        shadow-mapSize={isTouch ? [1024, 1024] : [2048, 2048]}
        shadow-camera-left={-24}
        shadow-camera-right={24}
        shadow-camera-top={24}
        shadow-camera-bottom={-24}
        shadow-camera-near={1}
        shadow-camera-far={80}
        shadow-bias={-0.0005}
        shadow-normalBias={0.04}
        shadow-radius={2}
      />
    </>
  )
}

const _look = new THREE.Vector3(0, 1, 0)
const _des = new THREE.Vector3()

function GraphicFinish() {
  const gl = useThree(s => s.gl)
  const pretty = useQuality(s => s.mode === 'pretty')
  useEffect(() => {
    gl.toneMapping = pretty ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping
    gl.toneMappingExposure = pretty ? 1.08 : 1
  }, [gl, pretty])
  return null
}

function CameraRig() {
  const { camera, size, gl } = useThree()
  useEffect(() => {
    // Only the canvas owns wheel zoom. HUD/joystick gestures never bubble here.
    const wheel = (e: WheelEvent) => { if (useGame.getState().screen !== 'play') return; e.preventDefault(); adjustCamera(0, 0, Math.sign(e.deltaY)) }
    gl.domElement.addEventListener('wheel', wheel, { passive: false })
    return () => gl.domElement.removeEventListener('wheel', wheel)
  }, [gl])
  const fovRef = useRef(48)
  const orbit = useRef({ ...cameraControl })
  useEffect(() => {
    camera.position.set(0, 14, 34)
  }, [camera])
  useFrame(({ clock }, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const screen = useGame.getState().screen
    const cam = camera as THREE.PerspectiveCamera
    const portrait = size.width / size.height < 0.9
    let lookT: THREE.Vector3
    const magic = useGame.getState().world === 'magic'
    if (screen === 'start') {
      const a = clock.elapsedTime * 0.1 + 0.3
      _des.set(Math.sin(a) * 17, 8.5, 6 + Math.cos(a) * 17)
      lookT = new THREE.Vector3(0, 1.5, 4)
    } else {
      // Interpolate spherical angles, not XYZ: a half-turn cannot cut through the cat.
      const o = orbit.current, k = 1 - Math.exp(-7 * dt)
      const delta = Math.atan2(Math.sin(cameraControl.yaw - o.yaw), Math.cos(cameraControl.yaw - o.yaw))
      o.yaw += delta * k
      o.elevation += (cameraControl.elevation - o.elevation) * k
      o.distance += (cameraControl.distance - o.distance) * k
      const offset = cameraOffset(portrait, o)
      lookT = new THREE.Vector3(game.pos.x, game.pos.y + .9, game.pos.z)
      _des.set(lookT.x + offset.x, lookT.y + offset.y, lookT.z + offset.z)
    }
    const f = 1 - Math.exp(-(screen === 'start' ? 2 : magic ? 4 : 5) * dt)
    if (game.camSnap) {
      game.camSnap = false
      camera.position.copy(_des)
      _look.copy(lookT)
    }
    if (screen === 'start') camera.position.lerp(_des, f)
    else camera.position.copy(_des)
    _look.lerp(lookT, 1 - Math.exp(-8 * dt))
    // Exact player anchor while playing keeps fast flight/turns centered.
    if (screen !== 'start') _look.copy(lookT)
    if (!magic) camera.position.y = Math.max(2.2, camera.position.y)
    camera.lookAt(_look)
    if (screen !== 'start') cameraControl.actualYaw = Math.atan2(camera.position.x - game.pos.x, camera.position.z - game.pos.z)
    const targetFov = (game.crazyT > 0 ? 60 : 48) + Math.min(magic ? 9 : 5, game.speed * (magic ? 0.8 : 0.25))
    fovRef.current += (targetFov - fovRef.current) * (1 - Math.exp(-4 * dt))
    if (Math.abs(cam.fov - fovRef.current) > 0.01) {
      cam.fov = fovRef.current
      cam.updateProjectionMatrix()
    }
  })
  return null
}

/** Aproximar da abertura da casinha do arranhador: convida a entrar; encostar entra. */
function PortalWatcher() {
  const t = useRef(0)
  useFrame((_, dt) => {
    const gs = useGame.getState()
    if (gs.world !== 'normal' || gs.screen !== 'play' || game.frozen || gs.transition || gs.privacy || game.hidden) return
    const d = Math.hypot(game.pos.x - PORTAL_DOOR.x, game.pos.z - PORTAL_DOOR.z)
    t.current -= dt
    if (d < 4.2 && game.pos.z > 0.6 && t.current <= 0 && game.portalCd <= 0) {
      t.current = 12
      gs.say(gs.selectedCat === 'gigi' ? '✨ Entrar no Sonho Mágico da Gigi? Encoste na abertura da casinha!' : '✨ Acompanhar Gigi no Sonho Mágico? Encoste na abertura da casinha!')
    }
    if (d < 1.35 && game.pos.z > 0.5 && game.portalCd <= 0 && game.pos.y < 1) travel('magic')
  })
  return null
}

function Celebration() {
  const screen = useGame((s) => s.screen)
  const t = useRef(0)
  useEffect(() => {
    if (screen === 'won') {
      sfx.fanfare()
      setTimeout(() => meow(1.1), 700)
      emit('confetti', game.pos.x, game.pos.y + 2, game.pos.z, 120, 3)
      emit('heart', game.pos.x, game.pos.y + 1.5, game.pos.z, 30, 2.2)
      game.hopT = 1
    }
  }, [screen])
  useFrame((_, dt) => {
    if (useGame.getState().screen !== 'won') return
    t.current -= dt
    if (t.current <= 0) {
      t.current = 0.25
      const a = Math.random() * 6.28
      const r = 2 + Math.random() * 5
      emit('confetti', game.pos.x + Math.cos(a) * r, 5 + Math.random() * 3, game.pos.z + Math.sin(a) * r, 8, 0.6, 0.1)
      emit('heart', game.pos.x + Math.cos(a) * 1.5, game.pos.y + 1, game.pos.z + Math.sin(a) * 1.5, 2, 1.2)
      if (game.hopT <= 0) game.hopT = 0.9
    }
  })
  return null
}

function SceneContents() {
  const world = useGame((s) => s.world)
  const timeOfDay = useGame((s) => s.timeOfDay)
  const th = SKY_THEMES[timeOfDay]
  const normal = world === 'normal'
  const pretty = useQuality(s => s.mode === 'pretty')
  return (
    <>
      {normal ? (
        <>
          <color key={`bg-${timeOfDay}`} attach="background" args={[th.bg]} />
          <fog key={`fog-${timeOfDay}`} attach="fog" args={[th.fog, 70, 190]} />
          <hemisphereLight args={[pretty ? th.hemiTop : '#fff8ec', pretty ? th.hemiBot : '#acd599', th.hemiInt]} />
          <Sun />
          <Sky />
        </>
      ) : (
        <>
          <color key="bg-m" attach="background" args={['#0a0630']} />
          <fog key="fog-m" attach="fog" args={['#2b1a66', 90, 320]} />
        </>
      )}
      <GraphicFinish />
      <CameraRig />
      <group visible={normal}>
        <World />
        <ShopBuilding />
        <Shelves />
        <Products />
        <Billboards />
        <Toys />
        <WorldEnhancements />
      </group>
      {!normal && <MagicWorld />}
      <RainbowTrail />
      <PortalWatcher />
      <Cat />
      <Effects />
      <Celebration />
    </>
  )
}

export default function Scene() {
  const pretty = useQuality(s => s.mode === 'pretty')
  return (
    <Canvas
      flat
      shadows={pretty ? { type: THREE.PCFShadowMap } : false}
      dpr={pretty ? [1, isTouch ? 1.6 : 2] : 1}
      camera={{ fov: 48, near: 0.5, far: 400, position: [0, 14, 34] }}
      gl={{ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true }}
      style={{ position: 'absolute', inset: 0, touchAction: 'none' }}
    >
      <SceneContents />
    </Canvas>
  )
}

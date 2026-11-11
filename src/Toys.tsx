import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { P, canvasTex, Decal, COLORS } from './P'
import { game } from './game'
import { useGame } from './store'
import { completeMission } from './missions'
import { emit } from './Effects'
import { sfx } from './audio'
import { createImpactGate } from './impactGate'

const impactReady = createImpactGate(.4)
function toyImpact(x: number, y: number, z: number, sound = true) {
  if (!impactReady(game.time)) return
  game.pawAt = game.time
  emit('star', x, y, z, 5, 1.1, .5)
  if (sound) sfx.pop()
}

const AREA = { x: 14, z: -6.3, rx: 4.7, rz: 3.5 }
const name = () => ({ valentina: 'Valentina', gigi: 'Gigi', dexter: 'Dexter' } as const)[useGame.getState().selectedCat]
const inPlay = () => {
  const s = useGame.getState()
  return s.screen === 'play' && s.world === 'normal' && !game.frozen && !game.hidden
}
const localDistance = (x: number, z: number) => Math.hypot(game.pos.x - (AREA.x + x), game.pos.z - (AREA.z + z))

function ToySign() {
  const tex = useMemo(() => canvasTex('toy-sign-v6', 600, 220, (c, w, h) => {
    c.fillStyle = '#fff1dc'; c.fillRect(0, 0, w, h)
    c.strokeStyle = COLORS.orange; c.lineWidth = 18; c.strokeRect(9, 9, w - 18, h - 18)
    c.fillStyle = COLORS.teal; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = '800 52px system-ui, sans-serif'; c.fillText('Cantinho de Brincar', w / 2, h / 2 - 14)
    c.font = '38px system-ui'; c.fillText('🐾  Boutique do Gato  🧶', w / 2, h / 2 + 48)
  }), [])
  return <group position={[AREA.x, 0, AREA.z]}>
    <P k="cyl" a={[AREA.rx + .35, AREA.rx + .35, .08, 12]} c="#f8e6bf" p={[0, .04, 0]} cast={false} recv />
    <P k="cyl" a={[AREA.rx, AREA.rx, .04, 12]} c="#ffecc9" p={[0, .09, 0]} cast={false} recv />
    <P k="box" a={[.1, 1.45, .1]} c="#895837" p={[-3.8, .72, -3.05]} />
    <P k="box" a={[.1, 1.45, .1]} c="#895837" p={[-1.9, .72, -3.05]} />
    <P k="box" a={[2.2, .85, .12]} c="#8b5a3a" p={[-2.85, 1.55, -3.05]} />
    <Decal tex={tex} size={[2.06, .76]} p={[-2.85, 1.55, -2.98]} />
    <P k="cyl" a={[.58, .48, .5, 8]} c="#c9844f" p={[3.55, .28, -2.7]} />
    {['#ff9db5', '#ffd23f', '#7bdff2'].map((c, i) => <P key={c} k="ico" a={[.19, 0]} c={c} p={[3.3 + i * .25, .64, -2.68 + (i % 2) * .18]} />)}
    {[[-3.2, 2.5], [-2.55, 2.65], [-1.9, 2.5]].map(([x, z], i) => <P key={i} k="box" a={[.8, .14, .8]} c={i % 2 ? '#ffb5cb' : '#a8e5e2'} p={[x, .16, z]} r={[0, i * .4, .1]} />)}
  </group>
}

function Balls() {
  const refs = useRef<(THREE.Group | null)[]>([])
  const balls = useRef([
    { x: -2.7, z: -.7, vx: 0, vz: 0, bounce: false, chase: 0, done: false },
    { x: -2.3, z: .2, vx: 0, vz: 0, bounce: false, chase: 0, done: false },
    { x: -2.8, z: 1.05, vx: 0, vz: 0, bounce: false, chase: 0, done: false },
  ])
  const colors = ['#ff6f91', '#ffd23f', '#36bfc0']
  useFrame((_, raw) => {
    const dt = Math.min(raw, .05)
    balls.current.forEach((b, i) => {
      const o = refs.current[i]; if (!o) return
      const gx = AREA.x + b.x, gz = AREA.z + b.z
      const dx = gx - game.pos.x, dz = gz - game.pos.z, d = Math.hypot(dx, dz) || 1
      if (inPlay() && d < 1.15 && game.speed > .45) {
        b.vx += (dx / d) * (4 + game.speed * .32) * dt
        b.vz += (dz / d) * (4 + game.speed * .32) * dt
        b.bounce = false
        toyImpact(gx, .45, gz)
      }
      const moving = Math.hypot(b.vx, b.vz) > .45
      if (inPlay() && d < 3.1 && game.speed > 3.2 && moving && !b.done) b.chase += dt
      else b.chase = Math.max(0, b.chase - dt * .55)
      if (b.chase > 2.3 && !b.done) {
        b.done = true
        useGame.getState().say(`${name()} não larga a bolinha AFP! 🧶`)
        completeMission('toy-ball')
        emit('heart', gx, .9, gz, 9, 1.4)
      }
      b.x += b.vx * dt; b.z += b.vz * dt
      const hitX = Math.abs(b.x) > AREA.rx - .45, hitZ = Math.abs(b.z) > AREA.rz - .45
      if ((hitX || hitZ) && !b.bounce) {
        if (hitX) b.vx *= -0.55
        if (hitZ) b.vz *= -0.55
        b.bounce = true
      }
      b.x = THREE.MathUtils.clamp(b.x, -AREA.rx + .4, AREA.rx - .4)
      b.z = THREE.MathUtils.clamp(b.z, -AREA.rz + .4, AREA.rz - .4)
      b.vx *= Math.max(0, 1 - dt * 1.8); b.vz *= Math.max(0, 1 - dt * 1.8)
      o.position.set(AREA.x + b.x, .42, AREA.z + b.z)
      o.rotation.x += b.vz * dt * 3; o.rotation.z -= b.vx * dt * 3
    })
  })
  return <>{balls.current.map((_, i) => <group name={`toy-ball-${i}`} key={i} ref={(o) => { refs.current[i] = o }}><P k="sphere" a={[.34, 8, 6]} c={colors[i]} /><P k="torus" a={[.23, .035, 5, 9]} c="#fff4d5" r={[Math.PI / 2, 0, 0]} cast={false} /></group>)}</>
}

function Yarn() {
  const ball = useRef<THREE.Group>(null), thread = useRef<THREE.Mesh>(null)
  const st = useRef({ x: -.1, z: 1.75, vx: 0, vz: 0, won: false })
  const target = { x: 2.25, z: 1.7 }
  useFrame((_, raw) => {
    const dt = Math.min(raw, .05), s = st.current, o = ball.current
    if (!o) return
    const gx = AREA.x + s.x, gz = AREA.z + s.z, dx = gx - game.pos.x, dz = gz - game.pos.z, d = Math.hypot(dx, dz) || 1
    if (inPlay() && d < 1.3 && game.speed > .35) { s.vx += dx / d * 5 * dt; s.vz += dz / d * 5 * dt; toyImpact(gx, .5, gz) }
    s.x += s.vx * dt; s.z += s.vz * dt
    if (Math.abs(s.x) > AREA.rx - .6) s.vx *= -.35
    if (Math.abs(s.z) > AREA.rz - .6) s.vz *= -.35
    s.x = THREE.MathUtils.clamp(s.x, -AREA.rx + .55, AREA.rx - .55); s.z = THREE.MathUtils.clamp(s.z, -AREA.rz + .55, AREA.rz - .55)
    s.vx *= Math.max(0, 1 - dt * 1.55); s.vz *= Math.max(0, 1 - dt * 1.55)
    o.position.set(AREA.x + s.x, .55, AREA.z + s.z); o.rotation.x += s.vz * dt * 2.8; o.rotation.z -= s.vx * dt * 2.8
    const sp = Math.hypot(s.vx, s.vz)
    if (thread.current) { thread.current.visible = sp > .18; thread.current.scale.z = Math.min(1.3, sp * .35); thread.current.rotation.y = Math.atan2(s.vx, s.vz); thread.current.position.set(AREA.x + s.x - s.vx * .18, .1, AREA.z + s.z - s.vz * .18) }
    if (!s.won && Math.hypot(s.x - target.x, s.z - target.z) < .82) { s.won = true; completeMission('toy-yarn'); useGame.getState().say(`Mini objetivo: ${name()} levou o novelo para a caminha! 🛏️`); emit('heart', AREA.x + target.x, .9, AREA.z + target.z, 12, 1.6) }
  })
  return <><group position={[AREA.x + target.x, .06, AREA.z + target.z]}><P k="cyl" a={[.82, .82, .05, 10]} c="#9fded8" cast={false} /><P k="torus" a={[.82, .06, 5, 10]} c={COLORS.teal} r={[Math.PI / 2, 0, 0]} /></group><mesh ref={thread} position={[0, .1, 0]}><boxGeometry args={[.035, .025, 1]} /><meshLambertMaterial color="#f5b9d0" /></mesh><group name="toy-yarn" ref={ball}><P k="sphere" a={[.5, 9, 7]} c="#ef91bc" /><P k="torus" a={[.43, .028, 5, 10]} c="#fff1dc" r={[Math.PI / 2, 0, 0]} cast={false} /><P k="torus" a={[.43, .028, 5, 10]} c="#fff1dc" r={[0, Math.PI / 2, 0]} cast={false} /></group></>
}

function Mouse() {
  const ref = useRef<THREE.Group>(null)
  const st = useRef({ x: .55, z: -.95, fleeing: 0, caught: false, seed: 0, started: -10 })
  useFrame((_, raw) => {
    const dt = Math.min(raw, .05), s = st.current, o = ref.current; if (!o) return
    const d = localDistance(s.x, s.z)
    if (inPlay() && !s.caught && !s.fleeing && d < 1.18) { s.fleeing = 5; s.seed = game.time; s.started = game.time; useGame.getState().say('O ratinho Catnip Yeowww fugiu em zigue-zague! 🌿') ; return }
    if (s.fleeing > 0) {
      s.fleeing -= dt
      const a = game.time * 8 + s.seed
      s.x += (Math.cos(a) * 1.7 + .8) * dt; s.z += Math.sin(a * 1.7) * 2.1 * dt
      s.x = THREE.MathUtils.clamp(s.x, -3.6, 3.6); s.z = THREE.MathUtils.clamp(s.z, -2.5, 2.5)
      if (inPlay() && game.time - s.started > .45 && d < .85) { s.caught = true; s.fleeing = 0; toyImpact(AREA.x + s.x, .35, AREA.z + s.z, false); game.crazyT = Math.max(game.crazyT, 8); useGame.getState().setCrazyLeft(Math.ceil(game.crazyT)); completeMission('toy-mouse'); useGame.getState().say(`${name()} alcançou o ratinho Catnip Yeowww! 🌿`); emit('leaf', AREA.x + s.x, .8, AREA.z + s.z, 24, 2.4); sfx.turbo() }
      else if (s.fleeing <= 0) { s.x = .55; s.z = -.95 }
    }
    o.position.set(AREA.x + s.x, .28 + Math.sin(game.time * 10) * .04, AREA.z + s.z); o.rotation.y = Math.sin(game.time * 7) * .35
  })
  return <group ref={ref}><P k="sphere" a={[.2, 6, 5]} c="#f7f1df" s={[1.35, .7, .8]} /><P k="cone" a={[.13, .32, 3]} c="#f7b2c6" p={[-.25, 0, 0]} r={[0, 0, Math.PI / 2]} s={[1, 1, .35]} /><P k="sphere" a={[.035, 5, 4]} c="#382e35" p={[.21, .04, -.1]} /><P k="torus" a={[.28, .018, 4, 8]} c="#eab0c2" p={[-.2, -.02, .1]} r={[0, Math.PI / 2, .5]} cast={false} /></group>
}

function WandGame() {
  const feather = useRef<THREE.Group>(null)
  const st = useRef({ active: false, hits: 0, next: 0, last: -10, done: false })
  const points: [number, number][] = [[1.5, -.8], [2.65, -.1], [1.75, .8], [.75, .15]]
  useFrame((_, raw) => {
    const dt = Math.min(raw, .05), s = st.current, o = feather.current; if (!o) return
    const nearBase = localDistance(1.45, -.2)
    if (inPlay() && nearBase < 2.15 && !s.done) s.active = true
    const p = points[Math.floor(game.time * 1.25) % points.length]
    o.position.set(AREA.x + p[0], .92 + Math.sin(game.time * 7) * .18, AREA.z + p[1]); o.rotation.z = Math.sin(game.time * 8) * .5
    if (s.active && !s.done && inPlay() && game.time > s.next && localDistance(p[0], p[1]) < .78) {
      toyImpact(o.position.x, 1, o.position.z, false); s.hits++; s.next = game.time + .65; s.last = game.time; emit('star', o.position.x, 1, o.position.z, 7, 1.4); sfx.pop()
      if (s.hits >= 3) { s.done = true; useGame.getState().addHappiness(10); completeMission('toy-wand'); useGame.getState().say(`${name()} venceu a varinha para gatos! +15 felicidade 🪶`) }
      else useGame.getState().say(`Patada ${s.hits}/3 na varinha! 🐾`)
    }
    if (s.active && !s.done && game.time - s.last > 7 && s.last > 0) s.active = false
    void dt
  })
  return <><group position={[AREA.x + 1.35, .65, AREA.z - .25]} rotation={[0, 0, -.3]}><P k="cyl" a={[.04, .04, 1.8, 6]} c={COLORS.teal} /><P k="cyl" a={[.06, .06, .45, 6]} c={COLORS.orange} p={[0, -.63, 0]} /></group><group name="toy-feather" ref={feather}><P k="sphere" a={[.08, 5, 4]} c="#ffd23f" /><P k="cone" a={[.16, .52, 3]} c="#ff8fb1" p={[.05, .18, 0]} r={[0, 0, -.4]} s={[1, 1, .3]} /><P k="cone" a={[.14, .44, 3]} c="#7bdff2" p={[-.08, .13, 0]} r={[0, 0, .35]} s={[1, 1, .3]} /></group></>
}

function ToyBoxes() {
  const refs = useRef<(THREE.Group | null)[]>([])
  const st = useRef({ knocked: false, at: 0, reset: 0 })
  const boxes = useMemo(() => [
    { x: 3.0, z: -1.35, c: '#F47B20' }, { x: 3.55, z: -1.35, c: '#0E8E8E' }, { x: 3.25, z: -.78, c: '#ff9db5' }, { x: 3.7, z: -.78, c: '#ffd23f' },
  ], [])
  useFrame((_, raw) => {
    const dt = Math.min(raw, .05), s = st.current
    if (!s.knocked && inPlay() && localDistance(3.35, -1.05) < 1.55 && game.speed > 6) { toyImpact(AREA.x + 3.35, .7, AREA.z - 1.05, false); s.knocked = true; s.at = game.time; s.reset = game.time + 12; completeMission('toy-boxes'); useGame.getState().say(`${name()} fez bagunça na Boutique! 😼`); sfx.crash(); emit('star', AREA.x + 3.35, 1, AREA.z - 1.05, 12, 2) }
    if (s.knocked && game.time > s.reset) { s.knocked = false; useGame.getState().say('As caixinhas se arrumaram magicamente ✨') }
    boxes.forEach((b, i) => { const o = refs.current[i]; if (!o) return; const fallen = s.knocked && game.time > s.at + i * .11; if (fallen && !o.userData.impacted) { o.userData.impacted = true; emit('star', o.position.x, .2, o.position.z, 4, .8, .25) }; if (!fallen) o.userData.impacted = false; const t = fallen ? Math.min(1, (game.time - s.at - i * .11) * 2.5) : 0; const targetX = b.x + (fallen ? (i - 1.5) * .48 : 0); const targetZ = b.z + (fallen ? (i % 2 ? -.62 : .62) : 0); o.position.x += (AREA.x + targetX - o.position.x) * Math.min(1, dt * 6); o.position.z += (AREA.z + targetZ - o.position.z) * Math.min(1, dt * 6); o.position.y += ((fallen ? .25 : .34) - o.position.y) * Math.min(1, dt * 8); o.rotation.z += ((fallen ? (i % 2 ? -.95 : .95) : 0) - o.rotation.z) * Math.min(1, dt * 7); o.rotation.x += ((fallen ? (i - 1.5) * .35 : 0) - o.rotation.x) * Math.min(1, dt * 7); void t })
  })
  return <><P k="box" a={[1.55, .18, 1.25]} c="#8b5a3a" p={[AREA.x + 3.36, .12, AREA.z - 1.05]} /><P k="box" a={[1.7, .08, 1.4]} c="#ffd9a8" p={[AREA.x + 3.36, .24, AREA.z - 1.05]} cast={false} />{boxes.map((b, i) => <group name={`toy-box-${i}`} key={i} ref={(o) => { refs.current[i] = o }} position={[AREA.x + b.x, .34, AREA.z + b.z]}><P k="box" a={[.52, .52, .52]} c={b.c} /><P k="box" a={[.57, .09, .57]} c="#fff1dc" p={[0, .29, 0]} /></group>)}</>
}

function Puzzle() {
  const refs = useRef<(THREE.Group | null)[]>([])
  const st = useRef({ hit: [false, false, false, false], solved: false })
  const pieces = [[-1.0, -2.25], [-.35, -2.25], [-1.0, -1.6], [-.35, -1.6]] as const
  const colors = ['#ff6f91', '#ffd23f', '#7bdff2', '#8fe27d']
  useFrame((_, raw) => {
    const dt = Math.min(raw, .05), s = st.current
    pieces.forEach(([x, z], i) => { if (inPlay() && !s.hit[i] && localDistance(x, z) < .75) { s.hit[i] = true; toyImpact(AREA.x + x, .35, AREA.z + z); emit('star', AREA.x + x, .5, AREA.z + z, 4, .8) }; const o = refs.current[i]; if (o && s.hit[i]) { o.position.y += (.18 - o.position.y) * Math.min(1, dt * 8); o.rotation.y += (Math.PI / 2 - o.rotation.y) * Math.min(1, dt * 6) } })
    if (!s.solved && s.hit.every(Boolean)) { s.solved = true; useGame.getState().addHappiness(10); useGame.getState().say(`${name()} resolveu o quebra-cabeça de petiscos! +10 felicidade 🧩`); emit('heart', AREA.x - .65, 1, AREA.z - 1.9, 18, 1.6) }
  })
  return <group position={[AREA.x, 0, AREA.z]}><P k="box" a={[2.05, .12, 1.9]} c="#5a9d9b" p={[-.68, .08, -1.92]} /><P k="box" a={[1.8, .04, 1.65]} c="#fff1dc" p={[-.68, .16, -1.92]} cast={false} />{pieces.map(([x, z], i) => <group key={i} ref={(o) => { refs.current[i] = o }} position={[x, .2, z]}><P k="cyl" a={[.23, .23, .11, 6]} c={colors[i]} /></group>)}</group>
}

export default function Toys() {
  return <><ToySign /><Balls /><Yarn /><Mouse /><WandGame /><ToyBoxes /><Puzzle /></>
}

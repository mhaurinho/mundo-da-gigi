import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { CATS, type CatId } from './Cat'
import { P } from './P'
import { useGame } from './store'
import { game } from './game'
import { groundY } from './layout'
import { emit } from './Effects'
import { meow, sfx } from './audio'
import { completeMission } from './missions'

/* ============================================================================
   1. NIGHT STARS & GOLDEN FIREFLIES (SUNSET / NIGHT ATMOSPHERE)
============================================================================ */
function NightAtmosphere() {
  const timeOfDay = useGame((s) => s.timeOfDay)
  const fireflyRefs = useRef<(THREE.Mesh | null)[]>([])

  const stars = useMemo(() => {
    return Array.from({ length: 110 }, (_, i) => {
      const a = (i * 2.39996) % (Math.PI * 2)
      const elev = 0.25 + ((i * 37) % 100) / 145
      const r = 135
      return {
        x: Math.cos(a) * Math.cos(elev) * r,
        y: Math.sin(elev) * r,
        z: Math.sin(a) * Math.cos(elev) * r,
        size: 0.45 + (i % 4) * 0.22,
      }
    })
  }, [])

  const fireflies = useMemo(() => {
    return Array.from({ length: 24 }, (_, i) => ({
      baseX: Math.cos(i * 1.1) * (6 + (i % 7) * 2.4),
      baseZ: 4 + Math.sin(i * 1.1) * (6 + (i % 6) * 2.5),
      speed: 0.8 + (i % 5) * 0.28,
      phase: i * 0.7,
    }))
  }, [])

  useFrame(({ clock }) => {
    if (timeOfDay === 'day') return
    const t = clock.elapsedTime
    fireflies.forEach((f, i) => {
      const m = fireflyRefs.current[i]
      if (!m) return
      const x = f.baseX + Math.sin(t * f.speed + f.phase) * 1.6
      const z = f.baseZ + Math.cos(t * f.speed * 0.85 + f.phase) * 1.6
      const y = groundY(x, z) + 0.9 + Math.sin(t * 2.4 + f.phase) * 0.5
      m.position.set(x, y, z)
      const pulse = 0.65 + Math.sin(t * 5 + f.phase) * 0.45
      m.scale.setScalar(pulse)
    })
  })

  if (timeOfDay === 'day') return null

  return (
    <group>
      {/* Twinkling Starfield at Night */}
      {timeOfDay === 'night' &&
        stars.map((s, idx) => (
          <mesh key={idx} position={[s.x, s.y, s.z]}>
            <octahedronGeometry args={[s.size, 0]} />
            <meshBasicMaterial color={idx % 3 === 0 ? '#9be7ff' : '#fff6d6'} />
          </mesh>
        ))}

      {/* Warm Boutique Lantern Glow */}
      <pointLight position={[0, 4.8, -5.5]} color="#ffaa4c" intensity={timeOfDay === 'night' ? 9 : 4} distance={26} />
      <pointLight position={[-12, 3.8, 9]} color="#5eead4" intensity={timeOfDay === 'night' ? 5 : 2} distance={18} />

      {/* Drifting Glowing Fireflies */}
      {fireflies.map((_, i) => (
        <mesh
          key={i}
          ref={(el) => {
            fireflyRefs.current[i] = el
          }}
        >
          <sphereGeometry args={[0.11, 6, 5]} />
          <meshBasicMaterial color={i % 3 === 0 ? '#7ef9ff' : '#ffe066'} />
        </mesh>
      ))}
    </group>
  )
}

/* ============================================================================
   2. RED LASER DOT CHASE MINI-GAME
============================================================================ */
function LaserChaseMiniGame() {
  const active = useGame((s) => s.laserActive)
  const dotRef = useRef<THREE.Group>(null)
  const haloRef = useRef<THREE.Mesh>(null)
  const stateRef = useRef({
    pos: new THREE.Vector2(3.5, 9),
    target: new THREE.Vector2(-4, 11),
    pauseT: 0.4,
    catchCd: 0,
  })

  const pickNewTarget = (awayFromX: number, awayFromZ: number) => {
    for (let attempt = 0; attempt < 8; attempt++) {
      const angle = Math.random() * Math.PI * 2
      const dist = 6 + Math.random() * 9
      const nx = THREE.MathUtils.clamp(Math.cos(angle) * dist, -14, 14)
      const nz = THREE.MathUtils.clamp(8 + Math.sin(angle) * dist, 1, 20)
      if (Math.hypot(nx - awayFromX, nz - awayFromZ) > 5.5) {
        return new THREE.Vector2(nx, nz)
      }
    }
    return new THREE.Vector2((Math.random() - 0.5) * 14, 6 + Math.random() * 10)
  }

  useFrame(({ clock }, dtRaw) => {
    if (!active || !dotRef.current) return
    const dt = Math.min(dtRaw, 0.05)
    const st = stateRef.current
    if (st.catchCd > 0) st.catchCd -= dt

    const distToCat = Math.hypot(game.pos.x - st.pos.x, game.pos.z - st.pos.y)

    // Catch detection!
    if (distToCat < 1.35 && st.catchCd <= 0 && useGame.getState().screen === 'play') {
      st.catchCd = 0.85
      const count = useGame.getState().incrementLaser()
      useGame.getState().addPaws(10, 'Laser vermelho capturado')
      useGame.getState().addHappiness(5)
      emit('star', st.pos.x, groundY(st.pos.x, st.pos.y) + 0.5, st.pos.y, 16, 2.2)
      emit('confetti', st.pos.x, groundY(st.pos.x, st.pos.y) + 0.6, st.pos.y, 18, 1.8)
      sfx.pop()
      meow(1.25)
      useGame.getState().say(`🔴 Pegou o laser! (${count}/3) +10 🐾`)
      if (count >= 3) completeMission('laser')
      st.target = pickNewTarget(game.pos.x, game.pos.z)
      st.pauseT = 0.05
    } else if (distToCat < 3.0 && st.pauseT > 0) {
      // Tease & dart away playfully when cat approaches!
      st.pauseT = 0
      st.target = pickNewTarget(game.pos.x, game.pos.z)
    }

    if (st.pauseT > 0) {
      st.pauseT -= dt
    } else {
      const toT = st.target.clone().sub(st.pos)
      const d = toT.length()
      if (d < 0.35) {
        st.pauseT = 0.75 + Math.random() * 0.75
        st.target = pickNewTarget(st.pos.x, st.pos.y)
      } else {
        const speed = distToCat < 4.5 ? 7.2 : 4.8
        st.pos.addScaledVector(toT.normalize(), Math.min(d, speed * dt))
      }
    }

    const y = groundY(st.pos.x, st.pos.y) + 0.06
    dotRef.current.position.set(st.pos.x, y, st.pos.y)
    if (haloRef.current) {
      const pulse = 1 + Math.sin(clock.elapsedTime * 14) * 0.25
      haloRef.current.scale.set(pulse, pulse, 1)
    }
  })

  if (!active) return null

  return (
    <group ref={dotRef}>
      {/* Core Red Laser Point */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.24, 18]} />
        <meshBasicMaterial color="#ff1e42" />
      </mesh>
      {/* Pulsing Outer Laser Halo */}
      <mesh ref={haloRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[0.3, 0.48, 24]} />
        <meshBasicMaterial color="#ff5c77" transparent opacity={0.75} side={THREE.DoubleSide} />
      </mesh>
      {/* Subtle Point Light Glow */}
      <pointLight color="#ff2442" intensity={3.5} distance={4.5} position={[0, 0.4, 0]} />
    </group>
  )
}

/* ============================================================================
   3. AI COMPANION CATS (THE OTHER 2 CATS STROLLING ALIVE IN THE PARK!)
============================================================================ */
function CompanionCat({
  catId,
  centerX,
  centerZ,
  radiusX,
  radiusZ,
  speed,
  phaseOffset,
}: {
  catId: CatId
  centerX: number
  centerZ: number
  radiusX: number
  radiusZ: number
  speed: number
  phaseOffset: number
}) {
  const cat = CATS[catId]
  const groupRef = useRef<THREE.Group>(null)
  const tailRef = useRef<THREE.Group>(null)
  const greetCd = useRef(0)

  useFrame(({ clock }, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    if (greetCd.current > 0) greetCd.current -= dt
    const t = clock.elapsedTime * speed + phaseOffset
    const x = centerX + Math.cos(t) * radiusX
    const z = centerZ + Math.sin(t) * radiusZ
    const dx = -Math.sin(t) * radiusX * speed
    const dz = Math.cos(t) * radiusZ * speed
    const heading = Math.atan2(dx, dz)
    const bob = Math.abs(Math.sin(clock.elapsedTime * 7 + phaseOffset)) * 0.07

    if (groupRef.current) {
      const gy = groundY(x, z)
      groupRef.current.position.set(x, gy + bob, z)
      groupRef.current.rotation.y = heading
    }
    if (tailRef.current) {
      tailRef.current.rotation.z = Math.sin(clock.elapsedTime * 5 + phaseOffset) * 0.35
    }

    // Friendly greeting when the player cat approaches!
    const dPlayer = Math.hypot(game.pos.x - x, game.pos.z - z)
    if (dPlayer < 2.2 && greetCd.current <= 0 && useGame.getState().screen === 'play') {
      greetCd.current = 11
      emit('heart', x, groundY(x, z) + 1.35, z, 6, 1.4)
      meow(catId === 'dexter' ? 0.88 : 1.15)
      useGame.getState().say(`🐾 ${cat.name} veio dar um ronronar! +5 🐾`)
      useGame.getState().addPaws(5, `Encontro com ${cat.name}`)
    }
  })

  return (
    <group ref={groupRef} scale={0.88}>
      {/* Soft blob shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <circleGeometry args={[0.72, 12]} />
        <meshBasicMaterial color="#000" transparent opacity={0.14} depthWrite={false} />
      </mesh>
      {/* Compact low-poly body */}
      <P k="sphere" a={[1, 8, 6]} c={cat.fur} p={[0, 0.72, 0]} s={[0.46, 0.42, 0.72]} />
      <P k="sphere" a={[0.32, 7, 5]} c={cat.light} p={[0, 0.76, 0.54]} s={[0.9, 1.05, 0.75]} />
      {/* Head */}
      <group position={[0, 1.05, 0.68]}>
        <P k="sphere" a={[0.39, 8, 6]} c={cat.fur} s={[1.1, 0.94, 1]} />
        <P k="sphere" a={[0.18, 6, 5]} c={cat.light} p={[0, -0.09, 0.3]} s={[1.2, 0.82, 0.8]} />
        <P k="sphere" a={[0.04, 5, 4]} c="#ff9db5" p={[0, -0.02, 0.44]} cast={false} />
        <P k="sphere" a={[0.075, 6, 5]} c={cat.eye} p={[0.16, 0.06, 0.3]} cast={false} />
        <P k="sphere" a={[0.075, 6, 5]} c={cat.eye} p={[-0.16, 0.06, 0.3]} cast={false} />
        <P k="cone" a={[0.15, 0.32, 3]} c={cat.fur} p={[0.24, 0.34, 0]} r={[0, Math.PI / 2, 0]} />
        <P k="cone" a={[0.15, 0.32, 3]} c={cat.fur} p={[-0.24, 0.34, 0]} r={[0, Math.PI / 2, 0]} />
      </group>
      {/* Paws */}
      {[
        [0.21, 0.44],
        [-0.21, 0.44],
        [0.21, -0.44],
        [-0.21, -0.44],
      ].map(([lx, lz], idx) => (
        <P key={idx} k="cyl" a={[0.09, 0.09, 0.48, 6]} c={cat.light} p={[lx, 0.28, lz]} />
      ))}
      {/* Wagging Tail */}
      <group ref={tailRef} position={[0, 0.78, -0.65]} rotation={[0.45, 0, 0]}>
        <P k="cyl" a={[0.06, 0.08, 0.85, 6]} c={cat.dark} p={[0, 0.38, 0]} />
      </group>
      {/* Floating Name Pill */}
      <Html position={[0, 1.95, 0]} center distanceFactor={15}>
        <div className="label3d" style={{ fontSize: 11, padding: '3px 9px', opacity: 0.9 }}>
          {cat.name} 🐾
        </div>
      </Html>
    </group>
  )
}

function CompanionCats() {
  const selected = useGame((s) => s.selectedCat)
  const others = (['valentina', 'gigi', 'dexter'] as CatId[]).filter((id) => id !== selected)

  return (
    <group>
      {others[0] && (
        <CompanionCat
          catId={others[0]}
          centerX={-7.5}
          centerZ={6.5}
          radiusX={3.4}
          radiusZ={2.6}
          speed={0.34}
          phaseOffset={0.4}
        />
      )}
      {others[1] && (
        <CompanionCat
          catId={others[1]}
          centerX={8.2}
          centerZ={8.0}
          radiusX={3.2}
          radiusZ={3.2}
          speed={0.28}
          phaseOffset={3.1}
        />
      )}
    </group>
  )
}

export default function WorldEnhancements() {
  return (
    <group>
      <NightAtmosphere />
      <LaserChaseMiniGame />
      <CompanionCats />
    </group>
  )
}

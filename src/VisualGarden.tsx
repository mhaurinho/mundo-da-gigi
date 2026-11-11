import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { game } from './game'
import { useQuality } from './quality'
import { useGame } from './store'
import { BED, POND, TOY_GARDEN, PATHS, RING, circles, rects, trees, makeRng, distToSegment } from './layout'

// One bounded pilot, not a new map-wide biome. Keep the toy play surface empty.
export function inVisualPilot(x: number, z: number) {
  return Math.hypot(x - POND.x, z - POND.z) < 12 || Math.hypot(x - TOY_GARDEN.x, z - TOY_GARDEN.z) < 8
}
function pathDistance(x: number, z: number) {
  let d = Math.abs(Math.hypot(x, z) - RING.r) - RING.w / 2 + .85
  for (const p of PATHS) for (let i = 1; i < p.length; i++) d = Math.min(d, distToSegment(x, z, p[i - 1], p[i]))
  return d
}
function bareGround(x: number, z: number, margin = 0) {
  return Math.hypot(x - POND.x, z - POND.z) > POND.r + .35 + margin &&
    Math.hypot(x - BED.x, z - BED.z) > BED.r + margin &&
    !circles.some(c => Math.hypot(x - c.x, z - c.z) < c.r + margin) &&
    !rects.some(r => Math.abs(x - r.x) < r.hw + margin && Math.abs(z - r.z) < r.hd + margin)
}

// GPU wind; CPU only handles a small, fixed pool of recovering tufts (no React state).
function windMaterial(amount: number, grass = false) {
  const material = new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true })
  const time = { value: 0 }
  material.onBeforeCompile = shader => {
    shader.uniforms.uGardenTime = time
    shader.vertexShader = 'uniform float uGardenTime;\n' + shader.vertexShader
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      float phase = instanceMatrix[3].x * .71 + instanceMatrix[3].z * .43;
      float heightWeight = ${grass ? 'max(position.y, 0.0)' : '(.4 + max(position.y, 0.0) * .3)'};
      transformed.x += sin(uGardenTime * 1.25 + phase) * heightWeight * ${amount.toFixed(3)};
      transformed.z += cos(uGardenTime * .95 + phase) * heightWeight * ${(amount * .45).toFixed(3)};
    `)
  }
  material.customProgramCacheKey = () => `garden-wind-${amount}-${grass}`
  return { material, time }
}

function GrassClusters() {
  const pretty = useQuality(s => s.mode === 'pretty')
  const ref = useRef<THREE.InstancedMesh>(null)
  const data = useMemo(() => {
    const r = makeRng(7081)
    const out: { x: number; z: number; s: number; rot: number; color: THREE.Color; bend: number }[] = []
    // Irregular little islands of grass, with gaps instead of a uniform carpet.
    const centers = Array.from({ length: 52 }, (_, i) => {
      const a = r() * Math.PI * 2
      const radius = i < 34 ? 4.8 + r() * 6.2 : 5.9 + r() * 1.8
      const p = i < 34 ? POND : TOY_GARDEN
      return { x: p.x + Math.cos(a) * radius, z: p.z + Math.sin(a) * radius }
    })
    for (const center of centers) for (let j = 0; j < 9 && out.length < 360; j++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 1.25
      const x = center.x + Math.cos(a) * d, z = center.z + Math.sin(a) * d
      if (pathDistance(x, z) < 1.25 || !bareGround(x, z, .25) || Math.hypot(x - TOY_GARDEN.x, z - TOY_GARDEN.z) < TOY_GARDEN.r + .25) continue
      out.push({ x, z, s: .55 + r() * .55, rot: r() * 6.28, color: new THREE.Color().setHSL(.27 + r() * .055, .40 + r() * .12, .40 + r() * .13), bend: 0 })
    }
    return out
  }, [])
  const geometry = useMemo(() => {
    // Five solid triangular blades in each tuft, sharing one draw call.
    const vertices: number[] = []
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4, x = Math.cos(a) * .13, z = Math.sin(a) * .13, h = .35 + (i % 3) * .1
      const base = [[x - .065, 0, z - .04], [x + .065, 0, z - .04], [x, 0, z + .065]]
      const tip = [x + Math.cos(a) * .13, h, z + Math.sin(a) * .13]
      for (let j = 0; j < 3; j++) vertices.push(...base[j], ...base[(j + 1) % 3], ...tip)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3)); g.computeVertexNormals()
    return g
  }, [])
  const wind = useMemo(() => windMaterial(.16, true), [])
  const object = useMemo(() => new THREE.Object3D(), [])
  useLayoutEffect(() => {
    data.forEach((d, i) => {
      object.position.set(d.x, .025, d.z); object.rotation.set(0, d.rot, 0); object.scale.setScalar(d.s); object.updateMatrix()
      ref.current!.setMatrixAt(i, object.matrix); ref.current!.setColorAt(i, d.color)
    })
    ref.current!.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    ref.current!.instanceMatrix.needsUpdate = true
    ref.current!.computeBoundingSphere()
  }, [data, object])
  useEffect(() => () => { geometry.dispose(); wind.material.dispose() }, [geometry, wind])
  useFrame(({ clock }, dt) => {
    const mesh = ref.current
    if (!mesh || useGame.getState().world !== 'normal') return
    mesh.count = pretty ? data.length : Math.ceil(data.length * .4)
    wind.time.value = clock.elapsedTime
    const interactive = !game.flying && game.grounded && !game.hidden && useGame.getState().screen === 'play'
    let changed = false
    data.forEach((d, i) => {
      const dx = d.x - game.pos.x, dz = d.z - game.pos.z
      const target = interactive ? Math.max(0, 1 - Math.hypot(dx, dz) / 1.3) : 0
      const next = THREE.MathUtils.damp(d.bend, target, target > d.bend ? 13 : 2.2, Math.min(dt, .05))
      if (Math.abs(next - d.bend) < .0003) return
      d.bend = next; changed = true
      // The top leans away while the tuft flattens; recovery lasts about 1.5 seconds.
      object.position.set(d.x + dx * next * .17, .025, d.z + dz * next * .17)
      object.rotation.set(Math.cos(Math.atan2(dx, dz) - d.rot) * next * .8, d.rot, -Math.sin(Math.atan2(dx, dz) - d.rot) * next * .8)
      object.scale.set(d.s * (1 + next * .16), d.s * (1 - next * .65), d.s * (1 + next * .16)); object.updateMatrix()
      mesh.setMatrixAt(i, object.matrix)
    })
    if (changed) mesh.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh name="pilot-grass" ref={ref} args={[geometry, wind.material, data.length]} receiveShadow />
}

export function PilotFoliage() {
  const ref = useRef<THREE.InstancedMesh>(null)
  const wind = useMemo(() => windMaterial(.045), [])
  const geometry = useMemo(() => new THREE.IcosahedronGeometry(1, 0), [])
  const data = useMemo(() => {
    const r = makeRng(7102)
    return trees.filter(t => Math.hypot(t.x - POND.x, t.z - POND.z) < 12).flatMap(t =>
      Array.from({ length: t.type === 'pine' ? 3 : 7 }, (_, i) => {
        const a = i * 2.4 + t.rot, radius = i === 0 ? 0 : .65 + r() * .38
        const pink = t.type === 'cherry'
        return { x: t.x + Math.cos(a) * radius * t.s, z: t.z + Math.sin(a) * radius * t.s,
          y: (i === 0 ? 3.15 : 2.1 + r() * .85) * t.s, s: (.7 + r() * .3) * t.s,
          c: new THREE.Color().setHSL(pink ? .95 + r() * .025 : .29 + r() * .055, pink ? .59 : .42, pink ? .76 + r() * .09 : .43 + r() * .16) }
      }))
  }, [])
  useLayoutEffect(() => {
    const o = new THREE.Object3D()
    data.forEach((d, i) => {
      o.position.set(d.x, d.y, d.z); o.scale.set(d.s, d.s * .85, d.s); o.rotation.y = i * 1.7; o.updateMatrix()
      ref.current!.setMatrixAt(i, o.matrix); ref.current!.setColorAt(i, d.c)
    })
    ref.current!.instanceMatrix.needsUpdate = true; ref.current!.computeBoundingSphere()
  }, [data])
  useEffect(() => () => { geometry.dispose(); wind.material.dispose() }, [geometry, wind])
  useFrame(({ clock }) => { if (useGame.getState().world === 'normal') wind.time.value = clock.elapsedTime })
  // A single instanced shadow submission keeps the original canopy shade readable.
  // Default depth geometry stays still; the tiny visual sway needs no second shader.
  return <instancedMesh name="pilot-foliage" ref={ref} args={[geometry, wind.material, data.length]} castShadow receiveShadow />
}

function FallenLeaves() {
  const ref = useRef<THREE.InstancedMesh>(null)
  const data = useMemo(() => {
    const r = makeRng(7123), out: { x: number; z: number; rot: number; s: number }[] = []
    for (let i = 0; i < 2200 && out.length < 100; i++) {
      const x = -26 + r() * 48, z = -22 + r() * 24, d = pathDistance(x, z)
      if (!inVisualPilot(x, z) || d < .96 || d > 1.65 || !bareGround(x, z, .08)) continue
      out.push({ x, z, rot: r() * 6.28, s: .07 + r() * .07 })
    }
    return out
  }, [])
  useLayoutEffect(() => {
    const o = new THREE.Object3D(), colors = ['#d8ae65', '#edbd80', '#d9a2a3', '#a3bc71']
    data.forEach((d, i) => {
      o.position.set(d.x, .086, d.z); o.rotation.set(0, d.rot, .08); o.scale.set(d.s, .025, d.s * 1.9); o.updateMatrix()
      ref.current!.setMatrixAt(i, o.matrix); ref.current!.setColorAt(i, new THREE.Color(colors[i % colors.length]))
    })
    ref.current!.instanceMatrix.needsUpdate = true; ref.current!.computeBoundingSphere()
  }, [data])
  return <instancedMesh name="pilot-leaves" ref={ref} args={[undefined, undefined, data.length]}><octahedronGeometry args={[1, 0]} /><meshLambertMaterial color="#ffffff" flatShading /></instancedMesh>
}

const PRINT_LIMIT = 48
function PawPrints() {
  const ref = useRef<THREE.InstancedMesh>(null)
  const state = useRef({ x: game.pos.x, z: game.pos.z, next: 0, side: 1 })
  const ages = useMemo(() => new THREE.InstancedBufferAttribute(new Float32Array(PRINT_LIMIT).fill(-100), 1), [])
  const material = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `attribute float born; varying vec2 vUv; varying float vBorn;
      void main(){vUv=uv;vBorn=born;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float uTime; varying vec2 vUv; varying float vBorn;
      float dotP(vec2 p,vec2 c,vec2 s){return 1.-smoothstep(.8,1.,length((p-c)/s));}
      void main(){vec2 p=vUv;float paw=dotP(p,vec2(.5,.35),vec2(.24,.19));
        paw=max(paw,dotP(p,vec2(.20,.61),vec2(.10,.12)));
        paw=max(paw,dotP(p,vec2(.40,.75),vec2(.10,.12)));
        paw=max(paw,dotP(p,vec2(.63,.75),vec2(.10,.12)));
        paw=max(paw,dotP(p,vec2(.82,.59),vec2(.10,.12)));
        float fade=1.-smoothstep(1.4,5.,uTime-vBorn);
        gl_FragColor=vec4(.31,.24,.16,paw*fade*.29);}`,
  }), [])
  useLayoutEffect(() => { ref.current!.geometry.setAttribute('born', ages) }, [ages])
  useEffect(() => () => material.dispose(), [material])
  const o = useMemo(() => new THREE.Object3D(), [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime, s = state.current, gs = useGame.getState()
    material.uniforms.uTime.value = t
    const distance = Math.hypot(game.pos.x - s.x, game.pos.z - s.z)
    const eligible = gs.world === 'normal' && gs.screen === 'play' && !game.flying && game.grounded && !game.frozen && !game.hidden && game.pos.y < .08
    if (!eligible || distance > 3 || !inVisualPilot(game.pos.x, game.pos.z)) { s.x = game.pos.x; s.z = game.pos.z; return }
    if (distance < .48 || game.speed < .6) return
    s.x = game.pos.x; s.z = game.pos.z
    const a = game.heading, x = s.x - Math.sin(a) * .65 + Math.cos(a) * .23 * s.side, z = s.z - Math.cos(a) * .65 - Math.sin(a) * .23 * s.side
    if (!bareGround(x, z, .12) || Math.hypot(x - TOY_GARDEN.x, z - TOY_GARDEN.z) < TOY_GARDEN.r) return
    o.position.set(x, pathDistance(x, z) < .86 ? .105 : .032, z)
    o.rotation.set(-Math.PI / 2, 0, Math.PI - a); o.scale.set(.3, .36, 1); o.updateMatrix()
    ref.current!.setMatrixAt(s.next, o.matrix); ages.setX(s.next, t)
    ages.needsUpdate = true; ref.current!.instanceMatrix.needsUpdate = true
    s.next = (s.next + 1) % PRINT_LIMIT; s.side *= -1
  })
  return <instancedMesh name="pilot-pawprints" ref={ref} args={[undefined, material, PRINT_LIMIT]} frustumCulled={false}><planeGeometry args={[1, 1]} /></instancedMesh>
}

export function PilotWater() {
  const pretty = useQuality(s => s.mode === 'pretty')
  const material = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uRadius: { value: POND.r }, uFinish: { value: 1 } },
    vertexShader: `varying vec2 vP; uniform float uTime; void main(){vP=position.xy;vec3 p=position;
      p.z=sin(p.x*2.6+uTime*.9)*.012+cos(p.y*3.-uTime*.7)*.009;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec2 vP; uniform float uTime; uniform float uRadius; uniform float uFinish;
      void main(){float r=length(vP);float w=sin(vP.x*3.4+sin(vP.y*2.+uTime*.6)+uTime*.8);
        vec3 c=mix(vec3(.09,.52,.52),vec3(.27,.73,.68),.5+.5*sin(vP.y*1.8+w*.35));
        float edge=1.-smoothstep(.10,.50,uRadius-r);
        float ripple=smoothstep(.92,.995,sin(r*15.-uTime*1.1+sin(atan(vP.y,vP.x)*7.)*.5));
        float streak=smoothstep(.97,1.,w)*.09;
        c=mix(c,vec3(.80,.94,.83),edge*(.12+ripple*.34)+streak);
        float glint=pow(max(0.,sin(vP.x*5.2+uTime*.65)*cos(vP.y*4.6-uTime*.4)),18.);
        c+=vec3(.20,.17,.09)*glint*uFinish*(1.-edge);
        gl_FragColor=vec4(c,1.);}`,
  }), [])
  useEffect(() => () => material.dispose(), [material])
  useFrame(({ clock }) => { if (useGame.getState().world === 'normal') { material.uniforms.uTime.value = clock.elapsedTime; material.uniforms.uFinish.value = pretty ? 1 : 0 } })
  return <mesh name="pilot-water" rotation={[-Math.PI / 2, 0, 0]} position={[0, .118, 0]} material={material}><circleGeometry args={[POND.r, 48, 0, Math.PI * 2]} /></mesh>
}

export default function VisualGarden() {
  const pretty = useQuality(s => s.mode === 'pretty')
  return <><GrassClusters /><PilotFoliage />{pretty && <FallenLeaves />}<PawPrints /></>
}

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { P, canvasTex, loadTex, roundRect, COLORS } from './P'
import { BILLBOARD_RIO, BILLBOARD_LOGO } from './layout'
import { game } from './game'
import { useGame } from './store'
import { emit } from './Effects'
import { sfx } from './audio'
import { completeMission } from './missions'

const WOOD = '#9a6a3c'
const WOOD_D = '#7a4f28'

/** Painel que exibe uma imagem real, com moldura de madeira, telhadinho e lâmpadas. */
function Panel({ file, w, h, y }: { file: string; w: number; h: number; y: number }) {
  const tex = loadTex(file, 16)
  return (
    <group position={[0, y, 0]}>
      <P k="box" a={[w + 0.34, h + 0.34, 0.2]} c={WOOD} />
      <P k="box" a={[w + 0.5, 0.14, 0.42]} c={COLORS.orange} p={[0, h / 2 + 0.2, 0.06]} />
      <mesh position={[0, 0, 0.106]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      {/* verso liso */}
      <P k="box" a={[w, h, 0.02]} c="#d9c7a8" p={[0, 0, -0.105]} cast={false} />
      {[-1, 0, 1].map((i) => (
        <group key={i} position={[(i * w) / 2.6, h / 2 + 0.3, 0.3]}>
          <P k="cyl" a={[0.03, 0.03, 0.26, 5]} c="#555" p={[0, -0.08, -0.1]} r={[0.8, 0, 0]} cast={false} />
          <P k="sphere" a={[0.09, 6, 5]} c="#fff6c0" e="#ffe27a" cast={false} />
        </group>
      ))}
    </group>
  )
}

function Legs({ w, h, tall }: { w: number; h: number; tall: number }) {
  const x = w / 2 - 0.3
  return (
    <>
      {[-1, 1].map((sd) => (
        <group key={sd}>
          <P k="box" a={[0.26, tall, 0.26]} c={WOOD_D} p={[sd * x, tall / 2, -0.05]} recv />
          <P k="box" a={[0.5, 0.14, 0.5]} c="#b8b0a4" p={[sd * x, 0.07, -0.05]} />
        </group>
      ))}
      <P k="box" a={[w - 0.2, 0.12, 0.1]} c={WOOD_D} p={[0, tall * 0.55, -0.22]} />
      <P k="box" a={[0.08, tall * 0.55, 0.08]} c={WOOD_D} p={[0, tall * 0.28, -0.22]} cast={false} />
    </>
  )
}

/** Outdoor grande do Rio New Pet + outdoor menor da Boutique do Gato. */
export default function Billboards() {
  const R = BILLBOARD_RIO
  const L = BILLBOARD_LOGO
  const near = useRef({ was: false, cool: 0 })
  const logoPanel = useMemo(
    () =>
      canvasTex('bdg-sign', 512, 120, (c, w, h) => {
        c.fillStyle = '#14171c'
        roundRect(c, 0, 0, w, h, 24)
        c.fill()
        c.fillStyle = COLORS.orange
        roundRect(c, 6, 6, w - 12, h - 12, 20)
        c.fill()
        c.fillStyle = '#ffffff'
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.font = '800 50px "Trebuchet MS", system-ui, sans-serif'
        c.fillText('boutiquedogato.com.br', w / 2, h / 2 + 3)
      }),
    [],
  )
  useFrame(() => {
    const n = near.current
    // perto do outdoor Rio New Pet (olhando o painel de frente)
    const fx = R.x + Math.sin(R.rot) * 3.2
    const fz = R.z + Math.cos(R.rot) * 3.2
    const d = Math.hypot(game.pos.x - fx, game.pos.z - fz)
    const isNear = d < 4.2 && useGame.getState().screen === 'play'
    if (isNear && !n.was && game.time > n.cool) {
      n.cool = game.time + 45
      useGame.getState().say('Rio New Pet — parceiros do bem-estar animal! 🐾')
      sfx.pop()
      emit('heart', R.x + Math.sin(R.rot) * 1.2, 2.4, R.z + Math.cos(R.rot) * 1.2, 6, 1.2)
      completeMission('rio')
    }
    n.was = isNear
  })

  const tall = 1.4
  return (
    <>
      <group position={[R.x, 0, R.z]} rotation={[0, R.rot, 0]}>
        <Legs w={R.w} h={R.h} tall={tall + R.h * 0.2} />
        <Panel file="outdoor-rio-new-pet.jpg" w={R.w} h={R.h} y={tall + R.h / 2 + 0.7} />
      </group>
      <group position={[L.x, 0, L.z]} rotation={[0, L.rot, 0]}>
        <Legs w={L.w} h={L.w} tall={2.0} />
        <Panel file="logo-boutique-1024.jpg" w={L.w - 0.2} h={L.w - 0.2} y={1.5 + (L.w - 0.2) / 2 + 0.55 - 0.3} />
        {/* plaquinha com o endereço */}
        <mesh position={[0, 1.18, 0.14]}>
          <planeGeometry args={[L.w - 0.3, ((L.w - 0.3) * 120) / 512]} />
          <meshBasicMaterial map={logoPanel} toneMapped={false} transparent />
        </mesh>
        <P k="box" a={[L.w - 0.2, ((L.w - 0.2) * 120) / 512 + 0.1, 0.12]} c={WOOD} p={[0, 1.18, 0.05]} />
      </group>
    </>
  )
}

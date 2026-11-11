import { useEffect, useRef, useState } from 'react'
import { adjustCamera, bearingTo, cameraControl, resetCamera } from './cameraControl'
import { useQuality } from './quality'
import { useGame } from './store'
import { game } from './game'
import { POND, TOY_GARDEN } from './layout'
import { PORTAL_DOOR } from './portal'

const destinations = [
  { label: 'Brinquedos', ...TOY_GARDEN, radius: 4.5 },
  // An accessible shore rather than the collision-blocked center of the water.
  { label: 'Lagoa', x: POND.x + POND.r + 1, z: POND.z, radius: 1.8 },
  { label: 'Portal', ...PORTAL_DOOR, radius: 1.4 },
]
export default function UsabilityPanel() {
  const mode = useQuality(s => s.mode), setMode = useQuality(s => s.setMode)
  const world = useGame(s => s.world)
  const [target, setTarget] = useState<number | null>(null)
  const [guide, setGuide] = useState({ distance: 0, angle: 0 })
  const drag = useRef<{ id: number; x: number; y: number } | null>(null)
  useEffect(() => { setTarget(null) }, [world])
  useEffect(() => {
    if (target === null || world !== 'normal') return
    const update = () => {
      const d = destinations[target], dx = d.x - game.pos.x, dz = d.z - game.pos.z
      setGuide({ distance: Math.hypot(dx, dz), angle: bearingTo(dx, dz, cameraControl.actualYaw) })
    }
    update(); const id = window.setInterval(update, 180)
    return () => clearInterval(id)
  }, [target, world])
  const accordion = (event: React.SyntheticEvent<HTMLDetailsElement>) => {
    const current = event.currentTarget
    if (current.open) current.parentElement?.querySelectorAll('details[open]').forEach(other => { if (other !== current) (other as HTMLDetailsElement).open = false })
  }
  const btn = (label: string, text: string, action: () => void) => <button type="button" aria-label={label} title={label} onClick={action}>{text}</button>
  return <aside className="usability" aria-label="Exploração e ajustes">
    <details className="panel camera-tools" onToggle={accordion}>
      <summary>◎ Câmera</summary>
      <div className="camera-grid" role="group" aria-label="Controles da câmera">
        {btn('Girar câmera à esquerda', '↶', () => adjustCamera(-.3))}
        {btn('Elevar câmera', '↑', () => adjustCamera(0, .12))}
        {btn('Girar câmera à direita', '↷', () => adjustCamera(.3))}
        {btn('Aproximar câmera', '+', () => adjustCamera(0, 0, -1.5))}
        {btn('Baixar câmera', '↓', () => adjustCamera(0, -.12))}
        {btn('Afastar câmera', '−', () => adjustCamera(0, 0, 1.5))}
      </div>
      <div className="camera-pad" aria-label="Área de arraste para girar câmera" onPointerDown={e => {
        if (e.button !== 0 || drag.current) return
        drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId)
      }} onPointerMove={e => {
        const p = drag.current; if (!p || e.pointerId !== p.id) return
        adjustCamera((e.clientX - p.x) * .008, (e.clientY - p.y) * .006)
        p.x = e.clientX; p.y = e.clientY
      }} onPointerUp={() => { drag.current = null }} onPointerCancel={() => { drag.current = null }} onLostPointerCapture={() => { drag.current = null }} onWheel={e => { adjustCamera(0, 0, Math.sign(e.deltaY)); e.stopPropagation() }}>Arraste aqui para olhar</div>
      {btn('Restaurar câmera', 'Centralizar', resetCamera)}
      <small>Andar acompanha a direção da câmera.</small>
    </details>
    {world === 'normal' && <details className="panel destinations" onToggle={accordion}><summary>⌁ Destinos</summary><div className="destination-options">{destinations.map((d, i) => <button key={d.label} aria-pressed={target === i} onClick={() => setTarget(target === i ? null : i)}>{d.label}</button>)}</div></details>}
    {target !== null && world === 'normal' && <div className="panel destination-guide" role="status"><span aria-hidden="true" style={{ transform: `rotate(${guide.angle}rad)` }}>↑</span><b>{destinations[target].label}</b><small>{guide.distance <= destinations[target].radius ? 'Chegou!' : `${Math.round(guide.distance)} m`}</small><button aria-label="Cancelar destino" onClick={() => setTarget(null)}>×</button></div>}
    <details className="panel graphics" onToggle={accordion}><summary>◈ Gráficos: {mode === 'light' ? 'Leve' : 'Bonito'}</summary><div className="destination-options"><button aria-pressed={mode === 'light'} onClick={() => setMode('light')}>Leve</button><button aria-pressed={mode === 'pretty'} onClick={() => setMode('pretty')}>Bonito</button></div><small>Aplicado na hora, salvo neste aparelho.</small></details>
  </aside>
}

import { useRef, useState } from 'react'
import { input } from './input'

const R = 56

export function Joystick() {
  const [st, setSt] = useState<{ ox: number; oy: number; kx: number; ky: number } | null>(null)
  const pid = useRef<number | null>(null)

  const move = (e: React.PointerEvent, ox: number, oy: number) => {
    let dx = e.clientX - ox
    let dy = e.clientY - oy
    const l = Math.hypot(dx, dy)
    if (l > R) {
      dx = (dx / l) * R
      dy = (dy / l) * R
    }
    input.joyX = dx / R
    input.joyY = dy / R
    setSt({ ox, oy, kx: dx, ky: dy })
  }

  return (
    <div
      className="joy-zone"
      onPointerDown={(e) => {
        if (pid.current !== null) return
        pid.current = e.pointerId
        e.currentTarget.setPointerCapture(e.pointerId)
        input.joyActive = true
        move(e, e.clientX, e.clientY)
      }}
      onPointerMove={(e) => {
        if (e.pointerId !== pid.current || !st) return
        move(e, st.ox, st.oy)
      }}
      onPointerUp={(e) => {
        if (e.pointerId !== pid.current) return
        pid.current = null
        input.joyActive = false
        input.joyX = input.joyY = 0
        setSt(null)
      }}
      onPointerCancel={() => {
        pid.current = null
        input.joyActive = false
        input.joyX = input.joyY = 0
        setSt(null)
      }}
    >
      {st ? (
        <div className="joy-base" style={{ left: st.ox - R - 6, top: st.oy - R - 6 }}>
          <div className="joy-knob" style={{ transform: `translate(${st.kx}px, ${st.ky}px)` }} />
        </div>
      ) : (
        <div className="joy-hint">
          <div className="joy-base idle"><div className="joy-knob" /></div>
        </div>
      )}
    </div>
  )
}

export function ActionButtons() {
  const [run, setRun] = useState(false)
  return (
    <div className="action-btns">
      <button
        className={`abtn run ${run ? 'on' : ''}`}
        onPointerDown={(e) => {
          e.preventDefault()
          input.runBtn = !input.runBtn
          setRun(input.runBtn)
        }}
      >
        💨<span>Correr</span>
      </button>
      <button
        className="abtn jump"
        onPointerDown={(e) => {
          e.preventDefault()
          input.jumpQueued = true
        }}
      >
        ⬆️<span>Pular</span>
      </button>
    </div>
  )
}

export function FlyButtons() {
  const press = (k: 'upBtn' | 'downBtn', v: boolean) => (e: React.PointerEvent) => {
    e.preventDefault()
    input[k] = v
  }
  return (
    <div className="action-btns fly">
      <button className="abtn up" onPointerDown={press('upBtn', true)} onPointerUp={press('upBtn', false)} onPointerCancel={press('upBtn', false)} onPointerLeave={press('upBtn', false)}>
        ⬆️<span>Subir</span>
      </button>
      <button className="abtn down" onPointerDown={press('downBtn', true)} onPointerUp={press('downBtn', false)} onPointerCancel={press('downBtn', false)} onPointerLeave={press('downBtn', false)}>
        ⬇️<span>Descer</span>
      </button>
    </div>
  )
}

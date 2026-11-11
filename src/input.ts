import { cameraControl, relativeMove } from './cameraControl'

// Estado de entrada compartilhado (teclado + joystick virtual)
export const input = {
  keys: new Set<string>(),
  joyX: 0,
  joyY: 0, // -1..1 (y positivo = para baixo na tela)
  joyActive: false,
  runBtn: false,
  jumpQueued: false,
  upBtn: false,
  downBtn: false,
}

const UP = ['KeyW', 'ArrowUp']
const DOWN = ['KeyS', 'ArrowDown']
const LEFT = ['KeyA', 'ArrowLeft']
const RIGHT = ['KeyD', 'ArrowRight']

const any = (codes: string[]) => codes.some((c) => input.keys.has(c))

export function readMove() {
  let x = (any(RIGHT) ? 1 : 0) - (any(LEFT) ? 1 : 0)
  let z = (any(DOWN) ? 1 : 0) - (any(UP) ? 1 : 0)
  let mag = 0
  let run = input.keys.has('ShiftLeft') || input.keys.has('ShiftRight') || input.runBtn
  if (x !== 0 || z !== 0) {
    const l = Math.hypot(x, z)
    x /= l
    z /= l
    mag = 1
  } else if (input.joyActive) {
    const l = Math.hypot(input.joyX, input.joyY)
    if (l > 0.08) {
      x = input.joyX / l
      z = input.joyY / l
      mag = Math.min(1, l)
      if (l > 0.88) run = true
    }
  }
  return { ...relativeMove(x, z, cameraControl.actualYaw), mag, run }
}

export function attachKeyboard(onEnter?: () => void) {
  const down = (e: KeyboardEvent) => {
    // Keep native button activation and focused UI keys out of gameplay.
    if (e.target instanceof HTMLElement && (e.target.closest('input, select, textarea') || (e.target.closest('button, summary') && (e.code === 'Space' || e.code === 'Enter')))) return
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault()
    if (e.code === 'Space' && !e.repeat) input.jumpQueued = true
    if (e.code === 'Enter' && onEnter) onEnter()
    input.keys.add(e.code)
  }
  const up = (e: KeyboardEvent) => input.keys.delete(e.code)
  const blur = () => input.keys.clear()
  window.addEventListener('keydown', down)
  window.addEventListener('keyup', up)
  window.addEventListener('blur', blur)
  return () => {
    window.removeEventListener('keydown', down)
    window.removeEventListener('keyup', up)
    window.removeEventListener('blur', blur)
  }
}

/** Voo: -1 (descer) .. 1 (subir). Espaço sobe; Shift/C desce. */
export function readFlyY() {
  const up = input.keys.has('Space') || input.upBtn ? 1 : 0
  const down = input.keys.has('ShiftLeft') || input.keys.has('ShiftRight') || input.keys.has('KeyC') || input.downBtn ? 1 : 0
  return up - down
}

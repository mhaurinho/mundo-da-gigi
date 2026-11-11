import test from 'node:test'
import assert from 'node:assert/strict'
import { cameraControl, adjustCamera, resetCamera, cameraOffset, relativeMove, bearingTo } from '../src/cameraControl.ts'

test('orbit and zoom stay bounded, keep target visible and above ground in both layouts', () => {
  resetCamera()
  adjustCamera(10000, -10000, -10000)
  assert.equal(cameraControl.distance, 8)
  assert.equal(cameraControl.elevation, .32)
  for (const portrait of [false, true]) {
    const p = cameraOffset(portrait)
    assert.ok(p.y > 2)
    assert.ok(Math.hypot(p.x, p.y, p.z) <= 30.01)
  }
  adjustCamera(-10000, 10000, 10000)
  assert.equal(cameraControl.distance, 20)
  assert.equal(cameraControl.elevation, 1.05)
  resetCamera()
  assert.equal(cameraControl.yaw, 0)
  assert.equal(cameraControl.distance, 14.5)
})

test('movement and guide share camera-relative orientation', () => {
  const m = relativeMove(0, -1, Math.PI / 2)
  assert.ok(Math.abs(m.x + 1) < 1e-8)
  assert.ok(Math.abs(m.z) < 1e-8)
  assert.ok(Math.abs(bearingTo(-10, 0, Math.PI / 2)) < 1e-8)
  assert.equal(bearingTo(0, -10, 0), 0)
})

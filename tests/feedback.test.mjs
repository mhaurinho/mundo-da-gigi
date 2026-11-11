import test from 'node:test'
import assert from 'node:assert/strict'
import { createImpactGate } from '../src/impactGate.ts'
test('feedback cooldown is shared and never grants a reward', () => {
  const gate = createImpactGate(.4)
  assert.equal(gate(0), true)
  assert.equal(gate(.2), false)
  assert.equal(gate(.4), true)
  assert.equal(gate(.41), false)
  assert.equal(gate(3), true)
})

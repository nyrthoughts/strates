import assert from 'node:assert/strict'
import test from 'node:test'
import { advance, initialize, sample, boundary } from '../lib/bigram.js'

test('A uniform start has log(vocabulary size) loss and normalized updates', () => {
  const initial = initialize(true, [1, 2, 3, 4])
  const after = advance(initial, 3, 100)
  assert.ok(Math.abs(initial.loss[0] - Math.log(9)) < 1e-10)
  assert.ok(after.loss[0] < initial.loss[0])
  assert.equal(initial.steps, 0)
  for (const row of after.probabilities) {
    assert.ok(row.every((x) => x >= 0))
    assert.ok(Math.abs(row.reduce((a, b) => a + b, 0) - 1) < 1e-10)
  }
})

test('A useful immediately preceding word makes the held-out price easier to predict', () => {
  const train = (order) => advance(initialize(order, [1, 1, 1, 1]), 3, 100)
  assert.ok(train(false).loss[2] < train(true).loss[2])
})

test('Sampling stops on the boundary even with an unfinished prefix', () => {
  const state = initialize(false, [1, 1, 1, 1])
  const output = sample(state.probabilities, 1, () => 0.999)
  assert.equal(output.length, 1)
  assert.equal(output[0].id, boundary)
})

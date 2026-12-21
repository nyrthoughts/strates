import assert from 'node:assert/strict'
import test from 'node:test'
import { itinerary, positionPatch, resume, validStep } from '../lib/journey.ts'
import { base } from '../lib/course/base.js'
import { computer } from '../lib/course/computer.js'

const first = { ...base[0].lessons[0], id: '1-1' }
const second = { ...computer(false), id: '1-5' }

test('A returning learner keeps their place when switching languages or reopening the lesson', () => {
  for (const lesson of [first, second]) {
    const route = itinerary(lesson, 15)
    const english = lesson === second ? { ...computer(true), id: second.id } : first
    for (const [n, step] of route.entries()) {
      const saved = positionPatch(lesson, step)
      assert.ok(validStep(saved['position' + lesson.id]))
      assert.equal(resume(english, saved, itinerary(english, 15)), n)
    }
    assert.equal(route.filter((s) => s.kind === 'problem').length, lesson.quiz.length)
    assert.equal(route.at(-1).kind, 'recall')
  }
})

test('Old practice resumes on the first unsolved exercise, or the explanation after both', () => {
  const route = itinerary(first, 15)
  const prior = { 'p1-1': 3, 'ok1-10': true, 'ans1-10': '5', 'recall1-1': 'UTF-8' }
  assert.deepEqual(route[resume(first, prior, route)], { kind: 'problem', index: 1 })
  assert.equal(route[resume(first, { ...prior, 'ok1-11': true }, route)].kind, 'recall')
  assert.equal(prior['recall1-1'], 'UTF-8')
})

test('Legacy guided and reading sessions resume while invalid positions have a safe fallback', () => {
  const route = itinerary(second, 15)
  assert.equal(resume(first, {}, itinerary(first, 15), 12), 12)
  assert.equal(route[resume(second, { 'p1-5': 1, 'read1-5': 2 }, route)].index, 2)
  assert.equal(route[resume(second, { 'position1-5': 'reading-99' }, route)].kind, 'intro')
  for (const bad of ['guide--1', 'intro-1.5', 'unknown-1', false, null, {}]) assert.equal(validStep(bad), false)
})

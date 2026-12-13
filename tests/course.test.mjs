import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { computer } from '../lib/course/computer.js'
import { physics } from '../lib/course/physics.js'
import { neural } from '../lib/course/neural.js'
import { language } from '../lib/course/language.js'
import { multimodal } from '../lib/course/multimodal.js'

async function curriculum(en) {
  const groups = await Promise.all(
    ['base', 'gpu', 'model', 'scale', 'edge'].map(async (key) => {
      const data = await import('../lib/course/' + (en ? 'en/' : '') + key + '.js')
      return data[key]
    }),
  )
  const modules = [...groups.flat(), physics(en), neural(en), language(en), multimodal(en)]
  return modules.flatMap((m, i) => {
    const lessons = i === 0 ? [...m.lessons, computer(en)] : m.lessons
    return lessons.map((l, j) => ({ ...l, id: [i + 1, j + 1].join('-') }))
  })
}

test('Both editions preserve exercise answers, units of computation and lesson addresses', async (t) => {
  const [en, fr] = await Promise.all([curriculum(true), curriculum(false)])
  assert.equal(en.length, fr.length)
  assert.equal(en.length, 54)
  const ids = new Set()
  for (const [i, l] of en.entries()) {
    const peer = fr[i]
    ids.add(l.id)
    assert.equal(l.id, peer.id)
    assert.deepEqual(
      l.quiz.map((x) => x[1]),
      peer.quiz.map((x) => x[1]),
      l.id,
    )
    assert.deepEqual(
      l.lab.controls.map((x) => x.slice(2)),
      peer.lab.controls.map((x) => x.slice(2)),
      l.id,
    )
    for (const language of ['', 'en/']) assert.ok(existsSync('public/scenes/' + language + l.id + '.webp'), l.id)
    for (const edition of [l, peer]) {
      assert.ok(edition.terms.length && edition.refs.length && edition.sections.length >= 2, edition.id)
      for (const [, url] of edition.refs) assert.ok(/^https?:$/.test(new URL(url).protocol), url)
      for (const [, value] of edition.quiz) assert.ok(Number.isFinite(value))
    }
    for (const k of [2, 3, 5]) {
      const inputs = l.lab.controls.map((x) => x[k])
      const outputs = l.lab.calc(...inputs)
      assert.equal(outputs.length, l.lab.metrics.length, l.id)
      assert.ok(outputs.every(Number.isFinite), l.id)
      assert.deepEqual(outputs, peer.lab.calc(...inputs), l.id)
      assert.ok(l.lab.explain(...inputs).length, l.id)
    }
  }
  assert.equal(ids.size, en.length)
  t.diagnostic(
    en.length + ' lessons, ' + en.reduce((n, l) => n + l.quiz.length, 0) + ' graded questions per language',
  )
})

test('A stall has a measurable time cost at a known clock frequency', () => {
  const [cycles, ns] = computer(true).lab.calc(2, 20, 2)
  assert.deepEqual([cycles, ns], [44, 22])
})

test('Halving patch width quadruples positions and increases dense scores sixteenfold', () => {
  const [patch, , context, noise] = multimodal(true).lessons.map((l) => l.lab)
  assert.deepEqual(patch.calc(224, 16), [196, 768, 38416])
  assert.deepEqual(patch.calc(224, 8), [784, 192, 614656])
  assert.deepEqual(context.calc(8, 196, 200), [1768, 280, 221])
  assert.ok(Math.abs(noise.calc(64, -0.5)[1] - 0.625) < 1e-9)
})

// The contract of docs/scenes.md, checked without a browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { Scene } from 'three'
import { createKit } from '../lib/studio/kit.js'
import { clockAt, timeline } from '../lib/studio/clock.js'
import { computer } from '../lib/course/computer.js'
import { physics } from '../lib/course/physics.js'
import { neural } from '../lib/course/neural.js'
import { language } from '../lib/course/language.js'
import { multimodal } from '../lib/course/multimodal.js'

// Scenes whose steps follow something other than the reading sections.
const own = new Set(['1-1', '2-1', 'project', 'tensor4'])
const editable = { '1-1': [0, 1, 0, 0, 0, 0, 0, 1], '2-3': undefined }

const groups = await Promise.all(
  ['base', 'gpu', 'model', 'scale', 'edge'].map(async (key) => (await import(`../lib/course/${key}.js`))[key]),
)
const modules = [...groups.flat(), physics(false), neural(false), language(false), multimodal(false)]
modules[0] = { ...modules[0], lessons: [...modules[0].lessons, computer(false)] }
const sections = new Map(
  modules.flatMap((m, i) => m.lessons.map((l, j) => [`${i + 1}-${j + 1}`, l.sections.length])),
)
const path = (id) => new URL(`../lib/studio/scenes/${id}.js`, import.meta.url)
const written = process.env.SCENES
  ? process.env.SCENES.split(',')
  : [...sections.keys(), 'project', 'tensor4'].filter((id) => existsSync(path(id)))

// Just enough of a canvas to lay out text.
const doc = {
  createElement() {
    const pen = {
      font: '16px x',
      measureText: (s) => ({ width: String(s).length * parseFloat(pen.font.match(/([\d.]+)px/)[1]) * 0.56 }),
    }
    const context = new Proxy(pen, { get: (o, key) => (key in o ? o[key] : () => {}) })
    return { width: 1, height: 1, style: {}, getContext: () => context }
  },
}

async function mount(id, lang) {
  const { default: build } = await import(path(id).href)
  const said = []
  const jumps = []
  const studio = createKit({
    scene: new Scene(),
    doc,
    lang,
    flat: false,
    hooks: {
      say: (text) => said.push(text),
      play: (step, beat = 0) => jumps.push([step, beat, 1]),
      goto: (step, beat = 0, k = 1) => jumps.push([step, beat, k]),
    },
  })
  const config = build(studio.kit)
  const line = timeline(config.steps)
  const draw = (t) => {
    studio.settle(0, true)
    studio.begin()
    config.update(clockAt(line, t, 0))
    studio.commit()
    return studio.items
      .map((item) => {
        const { position: p, rotation: r, scale: s } = item.object
        // Labels get their scale from the camera, not from the scene.
        return [p.x, p.y, p.z, r.x, r.y, r.z, item.canvas ? 0 : s.x, item.alpha, item.shade, item.light]
      })
      .flat()
  }
  return { config, line, draw, said, jumps, studio }
}
const instants = (line) => Array.from({ length: line.total * 40 + 1 }, (_, i) => Math.min(line.total, i / 40))

for (const id of written)
  test(`Scene ${id} keeps its contract`, async () => {
    const shape = {}
    for (const lang of ['fr', 'en']) {
      const { config, line, draw, said, jumps, studio } = await mount(id, lang)
      const where = `${id} ${lang}`
      if (!own.has(id))
        assert.equal(config.steps.length, sections.get(id), `${where}: one step per reading section`)
      shape[lang] = config.steps.map((s) => s.beats.length)
      for (const [i, step] of config.steps.entries()) {
        assert.ok(step.title?.length > 2 && step.title.length <= 42, `${where}: title of step ${i + 1}: ${step.title}`)
        assert.ok(step.beats.length >= 2 && step.beats.length <= 5, `${where}: 2 to 5 beats in step ${i + 1}`)
        for (const { say } of step.beats) {
          const plain = say.replaceAll('**', '')
          assert.ok(plain.length >= 20 && plain.length <= 150, `${where}: ${plain.length} characters: ${plain}`)
          assert.equal(say.split('**').length % 2, 1, `${where}: unbalanced bold: ${say}`)
          assert.ok(!/[—–]/.test(plain), `${where}: dash used as punctuation: ${plain}`)
        }
      }
      // Every shot must show at least one thing.
      for (const { shot } of config.steps.flatMap((s) => s.beats))
        if (shot) {
          const { corners, texts } = studio.extent(shot.on)
          assert.ok(corners.length + texts.length, `${where}: a shot frames nothing`)
        }
      const forward = instants(line).map((t) => {
        const picture = draw(t)
        assert.ok(picture.every(Number.isFinite), `${where}: a position is not a number at ${t}`)
        return picture
      })
      // Scrubbing backwards shows the same pictures.
      for (const [i, t] of [...instants(line).entries()].reverse())
        assert.deepEqual(draw(t), forward[i], `${where}: the picture at ${t} depends on what was shown before`)

      assert.ok(config.hint?.length > 20, `${where}: a hint tells the learner what to try`)
      assert.ok(config.buttons?.length, `${where}: at least one button`)
      for (const [i, button] of config.buttons.entries()) {
        const label = typeof button.label === 'function' ? button.label() : button.label
        assert.ok(label.length <= 34, `${where}: button label too long: ${label}`)
        const before = said.length
        button.run()
        assert.ok(said.length > before && said[said.length - 1], `${where}: button ${i + 1} explains its effect`)
        for (const t of [...jumps.map(([s, b, k]) => line.moment(s, b, k)), ...instants(line).filter((_, j) => j % 8 === 0)])
          assert.ok(draw(t).every(Number.isFinite), `${where}: button ${i + 1} breaks the picture`)
      }
      if (config.edit && editable[id]) {
        config.edit(editable[id])
        assert.ok(draw(1).every(Number.isFinite))
      }
      // Reset gives back the first picture.
      config.reset?.()
      assert.deepEqual(draw(0), forward[0], `${where}: reset() leaves a trace`)
    }
    assert.deepEqual(shape.fr, shape.en, `${id}: both editions have the same beats`)
  })

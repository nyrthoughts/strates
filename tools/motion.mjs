// Check that every beat shows something, with the camera held still.
//   node tools/motion.mjs [ids...] [--lang fr]
// Prints, per beat, the share of the picture that changes. Brackets mark a frozen beat, "!" a jump between two beats.
import { launch, openScene, option, pool, scenes } from './browser.mjs'

const lang = option('lang', 'fr')
const base = option('url', 'http://localhost:4400')
const ids = scenes()
const browser = await launch()
const rows = {}
await pool(ids, 4, async (id) => {
  const { page } = await openScene(browser, { id, lang, w: 728, h: 430, base, scale: 1 })
  rows[id] = await page.evaluate(() => {
    const { studio } = window
    studio.freeze(true)
    const source = document.querySelector('#host canvas')
    const small = Object.assign(document.createElement('canvas'), { width: 364, height: 215 })
    const pen = small.getContext('2d', { willReadFrequently: true })
    const grab = (t) => {
      studio.seek(t)
      pen.fillStyle = '#10283a'
      pen.fillRect(0, 0, 364, 215)
      pen.drawImage(source, 0, 0, 364, 215)
      return pen.getImageData(0, 0, 364, 215).data
    }
    const changed = (a, b) => {
      let count = 0
      for (let i = 0; i < a.length; i += 4)
        if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 30) count++
      return (400 * count) / a.length
    }
    return studio.moments().map((beats) =>
      beats.map(([middle, end]) => {
        const start = 2 * middle - end // 0.03 of the beat
        const at = (k) => start + ((end - start) * (k - 0.03)) / 0.94
        const shots = [0.03, 0.2, 0.4, 0.6, 0.8, 0.97].map((k) => grab(at(k)))
        const steps = shots.slice(1).map((shot, i) => changed(shots[i], shot))
        // A teleport shows up as a large change between two instants 1% apart.
        let jump = 0
        for (let k = 0.05; k < 0.95; k += 0.05) jump = Math.max(jump, changed(grab(at(k)), grab(at(k + 0.004))))
        return { total: steps.reduce((sum, v) => sum + v, 0), jump }
      }),
    )
  })
  await page.close()
})
await browser.close()
let frozen = 0
let jumps = 0
for (const id of ids) {
  const text = rows[id].map((beats) =>
    beats
      .map(({ total, jump }) => {
        if (total < 0.4) frozen++
        if (jump > 4) jumps++
        const value = total.toFixed(1) + (jump > 4 ? '!' : '')
        return total < 0.4 ? `[${value}]` : value
      })
      .join(' '),
  )
  console.log(id.padEnd(8), text.join('  |  '))
}
console.log(`${frozen} frozen beats, ${jumps} jumps, ${ids.length} scenes.`)
process.exitCode = frozen ? 1 : 0

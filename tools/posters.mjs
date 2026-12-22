// Redraw the thumbnails of the course index from the scenes themselves, in both languages.
//   node tools/posters.mjs [ids...]
// Run it after changing a scene. Files go to public/scenes and public/scenes/en, on a transparent background.
import { mkdirSync, writeFileSync } from 'node:fs'
import { launch, openScene, option, pool, scenes } from './browser.mjs'

const base = option('url', 'http://localhost:4400')
// These two scenes have no thumbnail in the app.
const jobs = scenes()
  .filter((id) => id !== 'lamps' && id !== 'project')
  .flatMap((id) => ['fr', 'en'].map((lang) => ({ id, lang })))
const [w, h] = [640, 337]
const browser = await launch()
let bytes = 0
await pool(jobs, 4, async ({ id, lang }) => {
  const { page } = await openScene(browser, { id, lang, w, h, base, scale: 2 })
  const data = await page.evaluate(
    ([w, h]) => {
      window.studio.explore()
      window.studio.freeze(true)
      // Halving a double-size picture smooths the edges.
      const small = Object.assign(document.createElement('canvas'), { width: w, height: h })
      const pen = small.getContext('2d')
      pen.imageSmoothingQuality = 'high'
      pen.drawImage(document.querySelector('#host canvas'), 0, 0, w, h)
      return small.toDataURL('image/webp', 0.86).split(',')[1]
    },
    [w, h],
  )
  const folder = new URL(`../public/scenes/${lang === 'en' ? 'en/' : ''}`, import.meta.url)
  mkdirSync(folder, { recursive: true })
  const file = Buffer.from(data, 'base64')
  bytes += file.length
  writeFileSync(new URL(id + '.webp', folder), file)
  await page.close()
})
await browser.close()
console.log(`${jobs.length} posters, ${Math.round(bytes / 1024)} KB`)

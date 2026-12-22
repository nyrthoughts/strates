// One small picture per beat, all scenes, so a person can look over the whole course in a few minutes.
//   node tools/overview.mjs [ids] --lang fr --out /tmp/overview [--size 728x430] [--jobs 4]
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { flag, launch, openScene, option, pool, scenes } from './browser.mjs'

const lang = option('lang', 'fr')
const out = option('out', 'shots')
const [w, h] = option('size', '728x430').split('x').map(Number)
const base = option('url', 'http://localhost:4400')
const jobs = Number(option('jobs', 4))
const flat = flag('flat')
const ids = scenes()
mkdirSync(out, { recursive: true })
const browser = await launch()
await pool(ids, jobs, async (id) => {
  const { page, errors } = await openScene(browser, { id, lang, w, h, base, flat, scale: 1 })
  const moments = await page.evaluate(() => window.studio.moments())
  const cells = []
  for (const [i, beats] of moments.entries())
    for (const [b, [, end]] of beats.entries()) {
      await page.evaluate((t) => window.studio.seek(t), end)
      const image = await page.locator('#host').screenshot({ type: 'jpeg', quality: 84 })
      cells.push(`<div><img src="data:image/jpeg;base64,${image.toString('base64')}"><b>${i + 1}.${b + 1}</b></div>`)
    }
  await page.close()
  const sheet = await browser.newPage({ viewport: { width: 1500, height: 400 } })
  await sheet.setContent(
    `<style>body{margin:6px;font:12px system-ui}h1{font-size:14px;margin:0 0 4px}.g{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}
     div>div{position:relative}img{width:100%;display:block;background:#10283a}b{position:absolute;left:4px;top:3px;color:#fff}</style>
     <h1>${id} ${lang}</h1><div class="g">${cells.join('')}</div>`,
  )
  await sheet.screenshot({ path: join(out, `${id}.jpg`), type: 'jpeg', quality: 80, fullPage: true })
  await sheet.close()
  console.log(id, cells.length, 'beats', errors.join(' | '))
})
await browser.close()

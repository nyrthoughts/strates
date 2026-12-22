// Photograph 3D scenes, two pictures per beat, and measure their text.
//   node tools/shoot.mjs 1-5 2-1 --lang fr --out /tmp/shots [--size 728x430] [--steps 1,3] [--buttons] [--flat]
// Writes one contact sheet per step: <id>-<lang>-s<step>.jpg, plus <id>-<lang>-buttons.jpg.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { flag, launch, openScene, option, pool, scenes } from './browser.mjs'

const lang = option('lang', 'fr')
const out = option('out', 'shots')
const [w, h] = option('size', '728x430').split('x').map(Number)
const base = option('url', 'http://localhost:4400')
const jobs = Number(option('jobs', 4))
const only = option('steps', '').split(',').filter(Boolean).map(Number)
const buttons = flag('buttons')
const flat = flag('flat')
const quiet = flag('no-images')
const ids = scenes()
mkdirSync(out, { recursive: true })
const browser = await launch()
const small = w < 480

function review({ rows, width, height }) {
  const notes = []
  const name = (r) => `"${r.text.replaceAll('\n', ' ')}"`
  rows.forEach((a, i) => {
    if (a.framed && !a.dim && (a.x < -1 || a.y < -1 || a.x + a.w > width + 1 || a.y + a.h > height + 1)) notes.push(`cut off: ${name(a)}`)
    // A label that leaves with its subject may fade. One that is mostly in the picture must stay whole.
    const [cx, cy] = [a.x + a.w / 2, a.y + a.h / 2]
    if (a.fading && cx > 0 && cx < width && cy > 0 && cy < height) notes.push(`fading at the edge: ${name(a)}`)
    // Dimmed text is background. Phones have a second, larger layout in full screen.
    if (a.framed && !a.dim && a.cap < (small ? 6 : 7.5)) notes.push(`tiny, ${a.cap.toFixed(1)}px capitals: ${name(a)}`)
    for (const b of rows.slice(i + 1)) {
      // A block may pass in front of another block. A label may not cover anything.
      if ((a.dim && b.dim) || (a.kind === 'print' && b.kind === 'print')) continue
      // Text on a block that the shot leaves out is scenery.
      if ([a, b].some((r) => r.kind === 'print' && !r.framed)) continue
      const dx = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)
      const dy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)
      if (dx > 2 && dy > 2 && dx * dy > 0.1 * Math.min(a.w * a.h, b.w * b.h)) notes.push(`overlap: ${name(a)} / ${name(b)}`)
    }
  })
  return notes
}

const report = {}
const esc = (s) => String(s).replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`)
async function photograph(id) {
  let opened
  try {
    opened = await openScene(browser, { id, lang, w, h, base, flat })
  } catch (error) {
    report[id] = { errors: [error.message], notes: [] }
    console.log(error.message)
    return
  }
  const { page, errors } = opened
  const sheets = []
  const shoot = async (cells, caption, text) => {
    const image = quiet ? '' : (await page.locator('#host').screenshot({ type: 'jpeg', quality: 86 })).toString('base64')
    const data = await page.evaluate(() => ({ ...window.studio.inspect(), message: window.state().message }))
    cells.push({ image, caption, text, notes: review(data), calls: data.calls ?? 0, message: data.message })
  }
  const moments = await page.evaluate(() => window.studio.moments())
  const says = await page.evaluate(() => window.studio.captions())
  const titles = await page.evaluate(() => window.state().steps)
  for (const [i, beats] of moments.entries()) {
    if (only.length && !only.includes(i + 1)) continue
    const cells = []
    for (const [b, pair] of beats.entries())
      for (const [j, t] of pair.entries()) {
        await page.evaluate((v) => window.studio.seek(v), t)
        await shoot(cells, `${i + 1}.${b + 1} ${j ? 'end' : 'middle'}`, j ? '' : says[i][b])
      }
    sheets.push(['s' + (i + 1), titles[i], cells])
  }
  if (buttons) {
    const cells = []
    await page.evaluate(() => window.studio.explore())
    await shoot(cells, 'explore')
    const names = await page.evaluate(() => window.state().buttons.map((b) => b.label))
    for (const [i, name] of names.entries()) {
      await page.evaluate(() => (window.studio.reset(), window.studio.explore()))
      await page.evaluate((n) => window.studio.invoke(n), i)
      // Let the change play out, then look at where it settles.
      await page.evaluate(() => window.studio.rate(6))
      await page.waitForFunction(() => !window.state().playing, null, { timeout: 15000 })
      await page.waitForTimeout(900)
      await page.evaluate(() => window.studio.rate(1))
      await shoot(cells, 'button: ' + name)
    }
    sheets.push(['buttons', 'Buttons', cells])
  }
  await page.close()
  if (!quiet) {
    const sheet = await browser.newPage({ viewport: { width: small ? 1300 : 1520, height: 600 } })
    for (const [key, title, cells] of sheets) {
      await sheet.setContent(
        `<style>body{margin:12px;background:#fff;font:14px system-ui}h1{font-size:17px;margin:0 0 8px}
         .g{display:grid;grid-template-columns:repeat(${small ? 4 : 2},1fr);gap:10px}img{width:100%;display:block;background:#10283a}
         p{margin:3px 0 0;line-height:1.3}.n{color:#b00020}</style><h1>${id} · ${lang} · ${esc(key)} · ${esc(title)}</h1><div class="g">` +
          cells
            .map(
              (c) =>
                `<div><img src="data:image/jpeg;base64,${c.image}"><p><b>${esc(c.caption)}</b> ${esc(c.text || '').replaceAll(/\*\*(.+?)\*\*/g, '<b>$1</b>')}</p>${c.message ? `<p>→ ${esc(c.message)}</p>` : ''}${c.notes.map((n) => `<p class="n">${esc(n)}</p>`).join('')}</div>`,
            )
            .join('') +
          '</div>',
      )
      await sheet.screenshot({ path: join(out, `${id}-${lang}-${key}.jpg`), type: 'jpeg', quality: 82, fullPage: true })
    }
    await sheet.close()
  }
  const all = sheets.flatMap(([, , cells]) => cells)
  const notes = [...new Set(all.flatMap((c) => c.notes.map((n) => `${c.caption} ${n}`)))]
  report[id] = { steps: moments.map((b) => b.length), calls: Math.max(...all.map((c) => c.calls)), errors, notes }
  console.log(
    `${id} ${lang} ${w}x${h}: ${moments.length} steps, ${moments.flat().length} beats, ${report[id].calls} draw calls, ${notes.length} text notes, ${errors.length} errors`,
  )
  for (const line of [...errors, ...notes.slice(0, 12)]) console.log('   ' + line)
}
await pool(ids, jobs, photograph)
writeFileSync(join(out, `report-${lang}-${w}.json`), JSON.stringify(report, null, 2))
await browser.close()
const bad = Object.values(report).filter((r) => r.errors.length || r.notes.length).length
console.log(`${ids.length - bad} of ${ids.length} scenes clean.`)
process.exitCode = bad ? 1 : 0

// Shared by the scene tools: options, a headless browser with a real GPU, and a pool of parallel pages.
// Needs a dev server (npm run dev -- --port 4400) and Playwright. Set PLAYWRIGHT and CHROME_BIN if they are not local.
import { readdirSync } from 'node:fs'
import { createRequire } from 'node:module'

const args = process.argv.slice(2)
export const option = (name, fallback) => {
  const i = args.indexOf('--' + name)
  return i < 0 ? fallback : args.splice(i, 2)[1]
}
export const flag = (name) => {
  const i = args.indexOf('--' + name)
  return i >= 0 && !!args.splice(i, 1)
}
// Read the options first: whatever is left is a list of scenes. No list means all of them.
export const scenes = () =>
  args.length
    ? args
    : readdirSync(new URL('../lib/studio/scenes', import.meta.url))
        .filter((f) => f !== 'index.js')
        .map((f) => f.replace('.js', ''))
        .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))

export async function launch() {
  const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright')
  return chromium.launch({
    executablePath: process.env.CHROME_BIN || undefined,
    args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
  })
}
export async function openScene(browser, { id, lang, w, h, base, flat, scale = 1.5 }) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  // Another scene saved during a run must not reload this page.
  await page.addInitScript(() => {
    window.WebSocket = class {
      addEventListener() {}
      send() {}
      close() {}
    }
  })
  await page.goto(`${base}/tools/bench.html?lang=${lang}&id=${id}&w=${w}&h=${h}${flat ? '&flat' : ''}`)
  try {
    await page.waitForFunction(() => window.studio, null, { timeout: 20000 })
  } catch {
    throw new Error(`${id} did not start: ${errors.join(' | ') || 'timeout'}`)
  }
  return { page, errors }
}
export async function pool(list, jobs, run) {
  const queue = [...list]
  await Promise.all(
    Array.from({ length: Math.min(jobs, queue.length) }, async () => {
      while (queue.length) await run(queue.shift())
    }),
  )
}

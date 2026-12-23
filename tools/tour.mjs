// Record the video tour of the lab from the scenes themselves, in both languages.
//   node tools/tour.mjs [--lang fr] [--sheet folder]
// Run it after changing one of the scenes below. Needs ffmpeg. Files go to public/visite.mp4 (French) and public/tour.mp4.
// --sheet only writes one page of pictures per language, to check the tour before recording it.
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launch, openScene, option, pool } from './browser.mjs'

// Each chapter plays a few beats of one scene, [step, beat] to [step, beat], under a single sentence.
const chapters = [
  {
    id: '1-1',
    from: [1, 0],
    to: [1, 2],
    seconds: 9,
    fr: ['Huit interrupteurs, un nombre', 'Chaque **1** allume son groupe de lampes : 8 + 4 + 1 = **13**.'],
    en: ['Eight switches, one number', 'Each **1** lights its group of lamps: 8 + 4 + 1 = **13**.'],
  },
  {
    id: '2-1',
    from: [1, 0],
    to: [1, 2],
    seconds: 10,
    fr: ['Monter un GPU', 'On pose l’**interposeur**, puis la mémoire **HBM**, puis la **puce de calcul**.'],
    en: ['Building a GPU', 'Place the **interposer**, then the **HBM** memory, then the **compute die**.'],
  },
  {
    id: '2-3',
    from: [1, 0],
    to: [1, 1],
    seconds: 8,
    fr: ['Multiplier deux tableaux', 'Une ligne rencontre une colonne : 2 × 3 + 1 × 2 = **8**.'],
    en: ['Multiplying two tables', 'A row meets a column: 2 × 3 + 1 × 2 = **8**.'],
  },
  {
    id: '4-2',
    from: [2, 1],
    to: [2, 2],
    seconds: 8,
    fr: ['Faire attention aux bons mots', 'Le mot **il** retient 73,1 % de Léo et 26,9 % d’Inès.'],
    en: ['Paying attention to the right words', 'The word **he** takes 73.1% from Leo and 26.9% from Ines.'],
  },
  {
    id: '11-3',
    from: [0, 1],
    to: [0, 3],
    seconds: 9,
    fr: ['Choisir le mot suivant', 'Paris a le plus de chances, 60 %. Ici, le tirage au sort désigne **Lyon**.'],
    en: ['Choosing the next word', 'Paris has the best chance, 60%. Here, the random draw picks **Lyon**.'],
  },
  {
    id: '6-1',
    from: [2, 0],
    to: [2, 1],
    seconds: 9,
    fr: ['Huit GPU en anneau', 'À chaque tour, chacun envoie un morceau à son voisin, qui l’**ajoute** au sien.'],
    en: ['Eight GPUs in a ring', 'Each round, every GPU sends one piece to its neighbor, which **adds** it to its own.'],
  },
  {
    id: '8-4',
    from: [1, 1],
    to: [1, 2],
    seconds: 9,
    fr: ['Un robot qui répond à temps', 'Voir, calculer et commander prend 45 ms. La pièce est saisie avant **50 ms**.'],
    en: ['A robot that answers in time', 'Seeing, computing and commanding take 45 ms. The part is picked up before **50 ms**.'],
  },
]
const FPS = 30
const HOLD = 1.1 // The last picture stays still, so the result can be read.
const FADE = 0.3
// The page is 960 x 540 at double density: a 1080p video. The words come first, so the player's controls never hide them.
const [w, h, stage] = [960, 540, 428]

const base = option('url', 'http://localhost:4400')
const only = option('lang')
const sheet = option('sheet')
const languages = ['fr', 'en'].filter((lang) => !only || lang === only)
const total = chapters.reduce((sum, c) => sum + c.seconds, 0)
const starts = chapters.map((_, i) => chapters.slice(0, i).reduce((sum, c) => sum + c.seconds, 0))
const work = mkdtempSync(join(tmpdir(), 'strates-tour-'))
const browser = await launch()

await pool(
  languages.flatMap((lang) => chapters.map((_, i) => [lang, i])),
  5,
  async ([lang, i]) => {
    const { id, from, to, seconds } = chapters[i]
    const { page, errors } = await openScene(browser, { id, lang, w, h: stage, base, scale: 2 })
    await page.setViewportSize({ width: w, height: h })
    await page.evaluate(dress, { lang, w, h, stage, text: chapters[i][lang], spans: chapters.map((c) => c.seconds / total) })
    await page.evaluate(() => document.fonts.ready)
    const count = Math.round(seconds * FPS)
    const first = Math.round(starts[i] * FPS)
    const wanted = sheet ? [0.12, 0.4, 0.7, 0.94].map((k) => Math.round(k * (count - 1))) : [...Array(count).keys()]
    for (const [n, frame] of wanted.entries()) {
      const at = frame / FPS
      await page.evaluate(draw, {
        from,
        to,
        k: Math.min(1, at / (seconds - HOLD)),
        chapter: i,
        done: frame / (count - 1),
        // The tour opens and closes on a full picture.
        fade: Math.min(1, i ? (at + 1 / FPS) / FADE : 1, i < chapters.length - 1 ? (seconds - at) / FADE : 1),
      })
      const name = sheet ? `${lang}-${String(i * 4 + n).padStart(5, '0')}` : `${lang}-${String(first + frame).padStart(5, '0')}`
      await page.screenshot({ path: join(work, name + '.jpg'), type: 'jpeg', quality: 95 })
    }
    if (errors.length) console.log(id, lang, errors.join(' | '))
    await page.close()
  },
)
await browser.close()

const ffmpeg = (...args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' })
for (const lang of languages) {
  const frames = ['-framerate', String(FPS), '-i', join(work, lang + '-%05d.jpg')]
  if (sheet) {
    mkdirSync(sheet, { recursive: true })
    ffmpeg(...frames, '-vf', `scale=640:-1,tile=4x${chapters.length}`, '-frames:v', '1', join(sheet, `tour-${lang}.jpg`))
    continue
  }
  const file = fileURLToPath(new URL(`../public/${lang === 'fr' ? 'visite' : 'tour'}.mp4`, import.meta.url))
  const color = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv']
  const size = 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p'
  ffmpeg(...frames, '-vf', size, '-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-crf', '28', ...color, '-movflags', '+faststart', file)
  console.log(`${file}: ${total} s, ${(statSync(file).size / 1e6).toFixed(1)} MB`)
}
rmSync(work, { recursive: true })

// The two functions below run in the page.

// Put the progress bar, the title and the sentence above the picture.
function dress({ lang, w, h, stage, text: [title, say], spans }) {
  document.documentElement.lang = lang
  const css = document.createElement('style')
  css.textContent = `
    body { width: ${w}px; height: ${h}px; overflow: hidden; font-family: 'DM Sans', sans-serif;
      background: radial-gradient(ellipse at 46% 36%, #22485c 0%, #10283a 52%, #091926 92%) !important; }
    #host { position: absolute; bottom: 0; background: none !important; outline: none; }
    #host canvas { mask-image: linear-gradient(transparent, #000 3%, #000 94%, transparent); }
    #words { position: absolute; inset: 32px 0 auto; text-align: center; color: #dcecf3; }
    #words h1 { margin: 0 0 6px; font-size: 27px; line-height: 1.2; font-weight: 700; color: white; letter-spacing: -0.01em; }
    #words p { margin: 0; font-size: 21px; line-height: 1.35; }
    #words b { color: #ffbe7d; font-weight: 680; }
    #bar { position: absolute; inset: 16px 32px auto; display: flex; gap: 6px; }
    #bar i { height: 4px; border-radius: 2px; background: #ffffff26; overflow: hidden; }
    #bar i::before { content: ''; display: block; height: 100%; width: calc(100% * var(--done, 0)); background: #ff9c62; }`
  document.head.append(css)
  const bold = say.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
  const bar = spans.map((part) => `<i style="flex: ${part}"></i>`).join('')
  document.body.insertAdjacentHTML('beforeend', `<div id="words"><h1>${title}</h1><p>${bold}</p></div><div id="bar">${bar}</div>`)
}
// Show one instant. The scenes depend on time alone, so every frame is exact, however long it takes to draw.
function draw({ from, to, k, chapter, done, fade }) {
  const { studio } = window
  window.span ??= [studio.moments()[from[0]][from[1]], studio.moments()[to[0]][to[1]]].map(([middle, end], i) => {
    const length = (end - middle) / 0.47
    return i ? middle + length * 0.499 : middle - length * 0.5
  })
  const [a, b] = window.span
  studio.seek(a + (b - a) * k)
  document.getElementById('host').style.opacity = fade
  document.getElementById('words').style.opacity = fade
  document.querySelectorAll('#bar i').forEach((part, i) => part.style.setProperty('--done', i < chapter ? 1 : i > chapter ? 0 : done))
  return new Promise((ready) => requestAnimationFrame(() => requestAnimationFrame(ready)))
}

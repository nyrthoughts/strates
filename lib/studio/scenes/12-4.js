// Diffusion in two pictures. A board: photo × 0.8 + noise × 0.6, then a network that guesses the noise.
// A staircase: from pure noise, the same network removes part of the noise at each step.
// Every pixel on screen is computed. The staircase runs a real sampler on a small family of night landscapes.
const SIDE = 16
const COUNT = SIDE * SIDE

function randomSource(seed) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let r = Math.imul(s ^ (s >>> 15), 1 | s)
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}
function gaussian(seed) {
  const random = randomSource(seed)
  return Array.from({ length: COUNT }, () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random()))
}
function uniform(seed, size) {
  const random = randomSource(seed)
  return Array.from({ length: COUNT }, () => (2 * random() - 1) * size)
}

// A night landscape: a moon, two snowy peaks and a lake that reflects the moon. −1 is black, 1 is white.
function landscape(moonX, moonY, left, right) {
  return Array.from({ length: COUNT }, (_, i) => {
    const x = i % SIDE
    const y = Math.floor(i / SIDE)
    if ((x - moonX) ** 2 + (y - moonY) ** 2 < 4) return 1
    if (y >= 12) return Math.abs(x - moonX) < (y % 2 ? 0.6 : 1.6) ? 0.6 : y % 2 ? -0.45 : -0.6
    const a = 7.4 + Math.abs(x - left) * 0.9
    const b = 6.4 + Math.abs(x - right) * 1.1
    const ridge = Math.min(a, b)
    if (y >= ridge) return y < Math.min(10, ridge + 1.6) ? 0.75 : a < b ? -0.05 : -0.25
    return -1 + 0.035 * y
  })
}

// Signal kept at each stage of the staircase.
const KEPT = [0, 0.25, 0.5, 0.75, 1]
let family = null
// The ideal denoiser for this family: the average of all landscapes, weighted by how well each explains the picture.
function generate(seed) {
  if (!family) {
    family = []
    for (let x = 2.5; x < 13; x++)
      for (const y of [1.5, 2.5]) for (let a = 2; a <= 7; a++) for (let b = 8; b <= 13; b++) family.push(landscape(x, y, a, b))
  }
  let state = gaussian(seed)
  const frames = [state]
  const guesses = []
  for (let step = 0; step < 4; step++) {
    const keep = Math.sqrt(KEPT[step])
    const spread = Math.sqrt(1 - KEPT[step])
    const scores = family.map((picture) => {
      let sum = 0
      for (let i = 0; i < COUNT; i++) sum -= (state[i] - keep * picture[i]) ** 2
      return sum / (2 * spread * spread)
    })
    const best = Math.max(...scores)
    const clean = new Array(COUNT).fill(0)
    let total = 0
    scores.forEach((score, j) => {
      const weight = Math.exp(score - best)
      total += weight
      if (weight > 1e-9) for (let i = 0; i < COUNT; i++) clean[i] += weight * family[j][i]
    })
    const guess = state.map((v, i) => (v - (keep * clean[i]) / total) / spread)
    const [nextKeep, nextSpread] = [Math.sqrt(KEPT[step + 1]), Math.sqrt(1 - KEPT[step + 1])]
    state = guess.map((e, i) => (nextKeep * clean[i]) / total + nextSpread * e)
    guesses.push(guess)
    frames.push(state)
  }
  return { frames, guesses }
}

export default function scene(kit) {
  const { t, colors: c, mix, clamp, stagger, bump } = kit
  const DARK = '#06182b'
  const LIGHT = '#fff1d0'
  // Rounded first, so that −0.004 does not show as −0.
  const num = (v, digits = 2) => kit.n(Math.round(v * 10 ** digits) / 10 ** digits + 0, digits)
  // Brightness of a value between −1 and 1. Beyond, the pixel is already black or white.
  const shade = (v) => ((clamp(v, -1, 1) + 1) / 2) ** 1.8

  // ---- Values: the example of the lesson, carried by one pixel of the moon ----------------------------------
  const PIXEL = 2 * SIDE + 9
  const x = landscape(8.5, 2.5, 4, 13)
  const noise = gaussian(5)
  noise[PIXEL] = -1
  // Before training, the guess has nothing to do with the noise. After training, a small error remains.
  const naive = uniform(41, 0.9)
  naive[PIXEL] = 0.5
  const slip = uniform(77, 0.5)
  slip[PIXEL] = 0.5

  const signal = kit.smooth(0.64)
  const accuracy = kit.smooth(0)
  const change = kit.smooth(1)
  const SEEDS = [29, 14, 39, 1]
  let current = 0
  let previous = 0
  const runs = SEEDS.map(() => null)
  const runOf = (i) => (runs[i] ??= generate(SEEDS[i]))

  // ---- The board ---------------------------------------------------------------------------------------------
  const board = kit.group({ at: [0, 5, 0] })
  const wall = kit.wall({ parent: board, w: 13.9, h: 8.7, at: [0.2, -0.1] })
  const COLS = [-4.75, -0.35, 4.05]
  const [TOP, LOW] = [2.15, -2.1]
  const PITCH = 0.175
  const picture = (at) => {
    const [px, py] = [at[0] + ((PIXEL % SIDE) - 7.5) * PITCH, at[1] + (7.5 - Math.floor(PIXEL / SIDE)) * PITCH]
    return {
      tray: kit.block({ parent: board, at: [at[0], at[1], 0.02], size: [2.94, 2.94, 0.1], color: c.deep, radius: 0.04 }),
      cells: kit.cells({ parent: board, at: [at[0], at[1], 0.14], cols: SIDE, rows: SIDE, size: [0.162, 0.162, 0.12], gap: 0.013, plane: 'wall', color: DARK, radius: 0.012, shadow: false }),
      ring: kit.block({ parent: board, at: [px, py, 0.3], size: [0.29, 0.29, 0.08], color: c.value, radius: 0.02, shadow: false }),
      line: kit.path([[px, py - 0.14, 0.32], [px, at[1] - 1.55, 0.32]], { parent: board, color: c.value, width: 0.018 }),
      frame: kit.block({ parent: board, at: [at[0], at[1] - 1.84, 0.14], size: [1.46, 0.66, 0.2], color: c.value, radius: 0.05 }),
      chip: kit.block({ parent: board, at: [at[0], at[1] - 1.84, 0.2], size: [1.36, 0.56, 0.2], color: DARK, face: 'front', text: '1', textSize: 0.42, radius: 0.04 }),
    }
  }
  const name = (at, text) => kit.label({ parent: board, at: [at[0], at[1] + 1.5, 0.3], anchor: 'bottom', style: 'plain', size: 's', text })
  const [photo, grain, mixed] = COLS.map((col) => picture([col, TOP]))
  const [rebuilt, guessed] = COLS.slice(0, 2).map((col) => picture([col, LOW]))
  const third = COLS[2]
  const names = [
    name([COLS[0], TOP], t('clean photo', 'photo nette')),
    name([COLS[1], TOP], t('added noise', 'bruit ajouté')),
    name([third, TOP], t('noisy photo', 'photo bruitée')),
    name([COLS[0], LOW], t('estimated photo', 'photo estimée')),
    name([COLS[1], LOW], t('predicted noise', 'bruit prédit')),
  ]
  const EQUATION = TOP - 1.84
  const plus = kit.label({ parent: board, at: [-2.55, EQUATION, 0.3], style: 'plain', size: 'l', text: '× 0.8  +' })
  const equals = kit.label({ parent: board, at: [1.85, EQUATION, 0.3], style: 'plain', size: 'l', text: '× 0.6  =' })
  // The same line, computed for the followed pixel.
  const worked = kit.label({ parent: board, at: [0.2, LOW + 0.2, 0.3], size: 'xl', color: c.value, text: '0.8 − 0.6 = 0.2' })
  const workedTitle = kit.label({ parent: board, at: [0.2, LOW + 1.1, 0.3], anchor: 'bottom', style: 'plain', color: c.muted, text: t('our pixel', 'notre pixel') })
  // How much of the picture is signal. The rest of the bar is noise.
  const GAUGE = 6.15
  const gaugeBack = kit.block({ parent: board, at: [GAUGE, TOP, 0.1], size: [0.36, 2.8, 0.2], color: '#5b6b78', radius: 0.03 })
  const gauge = kit.block({ parent: board, at: [GAUGE, TOP, 0.14], size: [0.38, 2.8, 0.22], color: LIGHT, radius: 0.03 })
  const gaugeLabel = kit.label({ parent: board, at: [GAUGE, EQUATION, 0.3], style: 'plain', size: 's', text: 'signal\n64 %' })

  // The same photo with less and less signal.
  const LADDER = [1, 0.64, 0.36, 0.16, 0.04]
  const STEP = 2.55
  const ladder = LADDER.map((_, j) => kit.cells({ parent: board, at: [0.2 + (j - 2) * STEP, LOW - 0.1, 0.12], cols: SIDE, rows: SIDE, size: [0.116, 0.116, 0.1], gap: 0.009, plane: 'wall', color: DARK, radius: 0.01, shadow: false }))
  const percent = (v) => `${Math.round(v * 100)}${t('%', '\u00a0%')}`
  const ladderLabels = LADDER.map((a, j) => kit.label({ parent: board, at: [0.2 + (j - 2) * STEP, LOW - 1.2, 0.2], anchor: 'top', text: percent(a), color: j === 1 ? c.value : c.text }))
  const ladderTitle = kit.label({ parent: board, at: [0.2, LOW + 1.5, 0.2], style: 'plain', size: 's', color: c.muted, text: t('share of signal kept', 'part de signal conservée') })

  // The network, drawn as the hourglass that many image models use.
  const hourglass = (parent, k) =>
    [2.6, 1.9, 1.2, 1.9, 2.6].map((h, i) => kit.block({ parent, at: [(i - 2) * 0.56 * k, 0, 0.3 * k], size: [0.42 * k, h * k, 0.6 * k], color: c.weight, radius: 0.05 * k }))
  const netSpot = kit.group({ parent: board, at: [third, LOW, 0] })
  const net = hourglass(netSpot, 1)
  const netLabel = kit.label({ parent: board, at: [third, LOW - 1.84, 0.3], color: c.weight, text: t('network', 'réseau') })
  const intoNet = kit.path([[third, EQUATION - 0.36, 0.35], [third, LOW + 0.75, 0.35]], { parent: board, color: c.text, width: 0.035, arrow: true, beads: 3, beadColor: LIGHT })
  const levelIn = kit.path([[GAUGE, EQUATION - 0.55, 0.35], [GAUGE, LOW, 0.35], [third + 1.45, LOW, 0.35]], { parent: board, color: c.text, width: 0.025, arrow: true })
  const outOfNet = kit.path([[third - 1.45, LOW + 0.55, 0.35], [COLS[1] + 1.62, LOW + 0.55, 0.35]], { parent: board, color: c.text, width: 0.035, arrow: true })
  const gap = kit.label({ parent: board, at: [1.88, LOW - 0.3, 0.4], style: 'plain', size: 's', color: c.alert, text: t('error\n1.5', 'erreur\n1,5') })
  const teach = kit.path([[COLS[1] + 1.6, LOW - 1.1, 0.35], [third - 1.45, LOW - 1.1, 0.35]], { parent: board, color: c.alert, width: 0.035, arrow: true, beads: 4, beadColor: '#ffd0d5' })
  // A copy that travels: the photo picks up the noise on its way to the third picture, then the true noise meets the guess.
  const saved = kit.cells({ parent: board, at: [COLS[1], TOP, 0.5], cols: SIDE, rows: SIDE, size: [0.162, 0.162, 0.12], gap: 0.013, plane: 'wall', color: DARK, radius: 0.012, shadow: false })

  // Back from the guess to the photo.
  const goBack = kit.path([[COLS[1] - 1.55, LOW + 0.55, 0.35], [COLS[0] + 1.62, LOW + 0.55, 0.35]], { parent: board, color: c.text, width: 0.035, arrow: true })
  const formula = kit.label({ parent: board, at: [-2.52, LOW - 1.84, 0.3], style: 'plain', text: '(0.2 + 0.3)\n÷ 0.8 = 0.625' })
  const removed = kit.label({ parent: board, at: [-2.52, LOW + 1.1, 0.4], style: 'plain', size: 's', text: '0.6 × −0.5\n= −0.3' })
  const miss = kit.label({ parent: board, at: [-2.52, LOW - 0.3, 0.4], style: 'plain', size: 's', color: c.alert, text: t('error\n0.375', 'erreur\n0,375') })

  // ---- The staircase -----------------------------------------------------------------------------------------
  const stairs = kit.group({ at: [0, -6, 0] })
  const ground = kit.floor({ parent: stairs, w: 14.2, d: 3, y: -3 })
  const WIDE = 2.6
  const HIGH = 2.4
  const small = 0.132
  const homeX = (i) => (i - 2) * WIDE
  const homeY = (i) => -3 + HIGH * (1 - KEPT[i]) + (SIDE * small) / 2 + 0.1
  const pillars = KEPT.map((a, i) => kit.block({ parent: stairs, at: [homeX(i), -3 + Math.max(0.03, (HIGH * (1 - a)) / 2), 0], size: [2.2, Math.max(0.06, HIGH * (1 - a)), 1.1], color: '#6d7d8a', radius: 0.04 }))
  const levels = KEPT.map((a, i) => kit.label({ parent: stairs, at: [homeX(i), -3.05, 1.5], anchor: 'top', text: i ? percent(1 - a) : t('noise\n100%', 'bruit\n100\u00a0%') }))
  const frames = KEPT.map((_, i) => kit.cells({ parent: stairs, at: [homeX(i), homeY(i), 0.1], cols: SIDE, rows: SIDE, size: [0.122, 0.122, 0.14], gap: 0.01, plane: 'wall', color: DARK, radius: 0.01 }))
  const dust = kit.cells({ parent: stairs, at: [homeX(1), homeY(1), 0.4], cols: SIDE, rows: SIDE, size: [0.122, 0.122, 0.12], gap: 0.01, plane: 'wall', color: DARK, radius: 0.01 })
  const bridgeAt = (i) => [homeX(i) + WIDE / 2, homeY(i) + 1.95, 0.1]
  const bridge = kit.group({ parent: stairs, at: bridgeAt(0) })
  const smallNet = hourglass(bridge, 0.46)
  const reads = kit.path([[-1.3, -0.8, 0.1], [-1.3, 0, 0.1], [-0.72, 0, 0.1]], { parent: bridge, color: c.text, width: 0.03, arrow: true })
  const writes = kit.path([[0.72, 0, 0.1], [1.3, 0, 0.1], [1.3, -1.3, 0.1]], { parent: bridge, color: c.text, width: 0.03, arrow: true })
  const turn = kit.label({ parent: bridge, at: [0, 0.75, 0.2], anchor: 'bottom', color: c.weight, text: t('network\nstep 1', 'réseau\nétape 1') })

  const two = { on: [photo.tray, grain.tray, names[0], names[1], photo.frame, grain.frame], yaw: -10, pitch: 6 }
  // Labels near the edge are part of the subject: otherwise the stage fades them in a short frame.
  const whole = { on: [wall, names, gaugeLabel, formula], yaw: -6, pitch: 5, pad: 0.02 }
  const steps = { on: [ground, levels, frames, bridge], yaw: -12, pitch: 11, pad: 0.02 }

  const paint = (cells, values, extra) => {
    for (let i = 0; i < COUNT; i++) cells.set(i, { color: LIGHT, amount: shade(values[i]), offset: [0, 0, 0.05 * clamp(values[i], -1.5, 1.5)], ...extra?.(i) })
  }
  // The followed pixel stands out in front of its amber ring.
  const paintFollowed = (item, values, mark, extra) => {
    paint(item.cells, values, (i) => ({ ...extra?.(i), ...(i === PIXEL && mark > 0 ? { offset: [0, 0, 0.24 * mark] } : null) }))
    item.ring.fade(mark)
    item.line.fade(mark).draw(mark)
    item.frame.fade(mark)
  }
  const chipOf = (item, v, k, digits = 2) => item.chip.fade(k).tone(LIGHT, shade(v)).write(num(v, digits))

  return {
    steps: [
      {
        title: t('Add noise we know', 'Ajouter un bruit connu'),
        beats: [
          {
            shot: two,
            say: t(
              'This photo is a grid of **256 numbers**, from −1 for black to 1 for white. We follow one pixel of the moon: it holds 1.',
              'Cette photo est une grille de **256 nombres**, de −1 pour le noir à 1 pour le blanc. Suis ce pixel de la lune : il vaut 1.',
            ),
          },
          {
            say: t(
              'We draw 256 random numbers: this is the **noise**. We keep a copy. On our pixel, it holds −1.',
              'On tire 256 nombres au hasard : c’est le **bruit**. On en garde une copie. Sur notre pixel, il vaut −1.',
            ),
          },
          {
            shot: whole,
            say: t(
              'Each pixel mixes the two: photo × 0.8 + noise × 0.6. Ours drops from 1 to **0.2**.',
              'Chaque pixel mélange les deux : photo × 0,8 + bruit × 0,6. Le nôtre passe de 1 à **0,2**.',
            ),
          },
          {
            shot: whole,
            say: t(
              'This mix keeps **64%** of the signal: 0.8 × 0.8. The less we keep, the harder the photo is to recognize.',
              'Ce mélange conserve **64 %** du signal : 0,8 × 0,8. Moins on en garde, plus la photo est difficile à reconnaître.',
            ),
          },
        ],
      },
      {
        title: t('Train a network to guess the noise', 'Entraîner un réseau à deviner le bruit'),
        beats: [
          {
            shot: whole,
            say: t(
              'A **network** receives only the noisy photo and its share of signal. It must guess the noise. At first, it answers at random.',
              'Un **réseau** ne reçoit que la photo bruitée et sa part de signal. Il doit deviner le bruit. Au début, il répond au hasard.',
            ),
          },
          {
            say: t(
              'We kept the true noise, so we can compare. For our pixel: −1 expected, 0.5 predicted, an error of **1.5**.',
              'On a gardé le vrai bruit, donc on peut comparer. Pour notre pixel : −1 attendu, 0,5 prédit, une erreur de **1,5**.',
            ),
          },
          {
            say: t(
              'The errors correct the network. After many photos, its guess looks like the true noise: −0.5 here, an error of **0.5**.',
              'Les erreurs corrigent le réseau. Après beaucoup de photos, il s’approche du vrai bruit : −0,5 ici, une erreur de **0,5**.',
            ),
          },
        ],
      },
      {
        title: t('Create a picture step by step', 'Créer une image étape par étape'),
        beats: [
          {
            shot: steps,
            say: t(
              'To create a picture, there is no photo at the start. We draw **pure noise**, and place it at the top of the stairs.',
              'Pour créer une image, il n’y a aucune photo au départ. On tire du **bruit pur**, placé en haut de l’escalier.',
            ),
          },
          {
            say: t(
              'The network guesses the noise. We remove only part of it, and the picture goes one step down: **75%** noise.',
              'Le réseau devine le bruit. On en retire seulement une partie, et l’image descend d’une marche : **75 %** de bruit.',
            ),
          },
          {
            say: t(
              'In each step, the 256 pixels change **together**. But a step needs the result of the one before, so the steps run one by one.',
              'À chaque étape, les 256 pixels changent **ensemble**. Mais une étape attend le résultat d’avant : elles se font une par une.',
            ),
          },
          {
            shot: whole,
            say: t(
              'Remove all the predicted noise at once, and its error stays in the photo. Our pixel comes back as **0.625** instead of 1.',
              'Retire d’un coup tout le bruit prédit : son erreur reste dans la photo. Notre pixel vaut **0,625** au lieu de 1.',
            ),
          },
        ],
      },
    ],
    explore: [2, 3, 1],
    hint: t(
      'The prediction error stays at 0.5. Predict what happens to the estimated photo when only 4% of signal remains.',
      'L’erreur de prédiction reste à 0,5. Prédis ce que devient la photo estimée quand il ne reste que 4 % de signal.',
    ),
    buttons: [
      ...[0.64, 0.04].map((a) => ({
        label: `Signal : ${percent(a)}`.replace(' :', t(':', '\u00a0:')),
        on: () => signal.target === a,
        run() {
          signal.to(a)
          kit.goto(2, 3, 1)
          kit.say(verdict())
        },
      })),
      {
        label: t('Perfect prediction', 'Prédiction parfaite'),
        on: () => accuracy.target === 1,
        run() {
          accuracy.to(accuracy.target ? 0 : 1)
          kit.goto(2, 3, 1)
          kit.say(verdict())
        },
      },
      {
        label: t('Another starting noise', 'Un autre bruit de départ'),
        on: () => false,
        run() {
          previous = current
          current = (current + 1) % SEEDS.length
          change.set(0)
          change.to(1)
          // Just before the end: the very end already belongs to the next beat and its framing.
          kit.goto(2, 2, 0.97)
          kit.say(
            t(
              'Another noise at the top leads to another picture at the bottom. This small model only knows night landscapes.',
              'Un autre bruit en haut donne une autre image en bas. Ce petit modèle ne connaît que des paysages de nuit.',
            ),
          )
        },
      },
    ],
    reset() {
      signal.set(0.64)
      accuracy.set(0)
      change.set(1)
      current = previous = 0
    },
    update(k) {
      const leave = k(2, 0, 0.05, 0.2)
      const back = k(2, 3, 0.05, 0.2)
      const upper = 1 - leave + back
      const lower = k(2, 0, 0, 0.12) * (1 - k(2, 3, 0.1, 0.25))
      board.fade(upper)
      stairs.fade(lower)
      if (upper > 0) drawBoard(k)
      if (lower > 0) drawStairs(k)
    },
  }

  function estimate(a, precise) {
    const [u, v] = [Math.sqrt(a), Math.sqrt(1 - a)]
    const seen = u - v
    const guess = -1 + 0.5 * (1 - precise)
    return { u, v, seen, guess, part: -v * guess, result: (seen - v * guess) / u }
  }

  function verdict() {
    const { u, result } = estimate(signal.target, accuracy.target)
    const digits = signal.target === 0.64 ? 3 : 2
    if (accuracy.target) return t('With the exact noise, the pixel comes back to 1, even with little signal. Real predictions always keep an error.', 'Avec le bruit exact, le pixel revient à 1, même avec peu de signal. Une vraie prédiction garde toujours une erreur.')
    const [r, e] = [kit.n(result, digits), kit.n(1 - result, digits)]
    return t(
      `The formula divides by ${kit.n(u)}. The same 0.5 of error on the noise gives ${r} instead of 1: an error of ${e}.`,
      `La formule divise par ${kit.n(u)}. La même erreur de 0,5 sur le bruit donne ${r} au lieu de 1 : une erreur de ${e}.`,
    )
  }

  function drawBoard(k) {
    const ending = k.since(2, 3)
    const a = ending ? signal.value : 0.64
    const precise = ending ? accuracy.value : 0
    const { u, v, seen, part, result } = estimate(a, precise)
    const fine = a === 0.64 ? 3 : 2

    // The photo, then the noise. The noise appears pixel by pixel: 256 independent draws.
    const follow = k(0, 0, 0.55, 0.8)
    const sweep = k.raw(0, 0, 0.12, 0.6)
    paintFollowed(photo, x, follow, (i) => ({ offset: [0, 0, 0.05 * x[i] + 0.22 * bump(clamp(sweep * 2.2 - ((i % SIDE) + Math.floor(i / SIDE)) / 25), 0.5)] }))
    chipOf(photo, 1, follow)
    const drawn = k(0, 1, 0.12, 0.65)
    const order = (i) => ((i * 97) % COUNT) / COUNT
    const held = k(0, 1, 0.7, 0.88)
    paintFollowed(grain, noise, held, (i) => ({ scale: clamp(drawn * 6 - order(i) * 5) }))
    grain.cells.fade(drawn > 0 ? 1 : 0)
    chipOf(grain, -1, held)
    names[1].fade(k(0, 1, 0.05, 0.15))

    // A copy of the photo slides over the noise, picks up its share of it, then lands in the third frame.
    const open = k(0, 2, 0, 0.15)
    const legs = [k(0, 2, 0.2, 0.38), k(0, 2, 0.48, 0.68)]
    const landed = k(0, 2, 0.67, 0.7)
    const y = x.map((value, i) => u * value + v * noise[i])
    mixed.tray.fade(open)
    names[2].fade(open)
    paintFollowed(mixed, y, k(0, 2, 0.72, 0.88))
    mixed.cells.fade(landed)
    chipOf(mixed, seen, k(0, 2, 0.72, 0.88))
    plus.write(`× ${num(u)}  +`).fade(k(0, 2, 0.2, 0.32))
    equals.write(`× ${num(v)}  =`).fade(k(0, 2, 0.46, 0.58))
    const spelled = k(0, 2, 0.74, 0.88) * (1 - k(0, 3, 0, 0.1))
    worked.write(`${num(0.8)} − ${num(0.6)} = ${num(0.2)}`).fade(spelled)
    workedTitle.fade(spelled)
    const measured = k(0, 3, 0.02, 0.14)
    for (const item of [gaugeBack, gauge, gaugeLabel]) item.fade(measured)
    gauge.stretch(a * k(0, 3, 0.06, 0.25))
    gaugeLabel.write(`signal\n${percent(a)}`)

    // One photo slides to the right and loses its signal on the way. It leaves a copy at each stop.
    const shown = k(0, 3, 0.1, 0.2) * (1 - k(1, 0, 0, 0.1))
    const travel = k.raw(0, 3, 0.25, 0.85) * 4
    if (shown > 0)
      ladder.forEach((cells, j) => {
        const spot = Math.min(travel, j)
        const from = Math.floor(spot)
        const level = mix(LADDER[from], LADDER[Math.min(4, from + 1)], spot - from)
        const [p, q] = [Math.sqrt(level), Math.sqrt(1 - level)]
        paint(cells, x.map((value, i) => p * value + q * noise[i]))
        cells.move((spot - j) * STEP, 0, 0.02 * j).fade(j === 0 || travel > j - 1 ? shown : 0)
        ladderLabels[j].fade(shown * clamp((travel - j) * 6 + 1))
      })
    else [...ladder, ...ladderLabels].forEach((item) => item.fade(0))
    ladderTitle.fade(shown)
    // The eye follows the strip while it grows, then the whole sum lights up again.
    if (k.on(0, 3)) kit.focus(0.55 * bump(k.raw(0, 3, 0.18, 0.97), 0.1), wall, mixed.tray, mixed.cells, names[2], gaugeBack, gauge, gaugeLabel, ladder, ladderLabels, ladderTitle)

    // The network sees the noisy photo and answers with 256 numbers.
    const built = k(1, 0, 0.06, 0.2)
    const answer = k(1, 0, 0.62, 0.82)
    const learned = k(1, 2, 0.25, 0.75)
    netSpot.fade(built)
    netLabel.fade(built)
    intoNet.fade(built).draw(k(1, 0, 0.2, 0.38)).flow(k.raw(1, 0, 0.3, 0.7) * 2, bump(k.raw(1, 0, 0.3, 0.7), 0.2))
    levelIn.fade(built).draw(k(1, 0, 0.26, 0.46))
    outOfNet.fade(built).draw(k(1, 0, 0.56, 0.66))
    const work = k.raw(1, 0, 0.36, 0.64)
    const tuning = k.raw(1, 2, 0.12, 0.8)
    net.forEach((slab, i) => slab.glow(Math.max(bump(clamp(work * 2 - i * 0.2), 0.4), 0.8 * bump(tuning, 0.15) * (0.5 + 0.5 * Math.sin(tuning * 40 + i)))))
    guessed.tray.fade(built)
    names[4].fade(built)
    const guess = noise.map((value, i) => mix(naive[i], value + slip[i] * (1 - precise), learned))
    const marked = k(1, 0, 0.78, 0.92)
    // Wrong pixels turn red while the true noise passes over them.
    const land = k(1, 1, 0.15, 0.5)
    const wrong = k(1, 1, 0.5, 0.65) * (1 - k(1, 2, 0.55, 0.9))
    paintFollowed(guessed, guess, marked, (i) => {
      const error = clamp(Math.abs(guess[i] - noise[i]) / 1.6)
      return wrong > 0 && i !== PIXEL ? { color: c.alert, amount: mix(shade(guess[i]), 0.15 + 0.85 * error, wrong) } : {}
    })
    guessed.cells.fade(answer)
    chipOf(guessed, guess[PIXEL], marked)
    if (land > 0) {
      paint(saved, noise)
      saved.move(0, (LOW - TOP) * land, 0).fade(1 - k(1, 1, 0.48, 0.6))
    } else if (legs[0] > 0 && landed < 1) {
      const stir = k(0, 2, 0.34, 0.5)
      paint(saved, x.map((value, i) => mix(1, u, stir) * value + stir * v * noise[i]))
      saved.place(mix(mix(COLS[0], COLS[1], legs[0]), COLS[2], legs[1]), TOP, mix(mix(0.2, 0.6, clamp(legs[0] * 4)), 0.2, clamp(legs[1] * 4 - 3))).fade(1 - landed)
    } else saved.fade(0)
    const counted = k(1, 1, 0.6, 0.74)
    gap.write(`${t('error', 'erreur')}\n${num(Math.abs(guess[PIXEL] + 1))}`, guess[PIXEL] < -0.995 ? c.compute : c.alert).fade(counted)
    const correct = k(1, 2, 0.06, 0.2) * (1 - k(1, 2, 0.8, 0.92))
    teach.fade(correct).draw(k(1, 2, 0.06, 0.2)).flow(5 * k.raw(1, 2, 0.12, 0.85), correct)

    // Remove the predicted noise in one go: subtract, then divide by the signal coefficient.
    const undo = k(2, 3, 0.4, 0.62)
    const ready = k(2, 3, 0.25, 0.38)
    rebuilt.tray.fade(ready)
    names[3].fade(ready)
    goBack.fade(ready).draw(k(2, 3, 0.32, 0.45))
    formula
      // Two short lines, so that the longest numbers stay clear of the tags on a phone.
      .write(`(${num(seen)} ${part < 0 ? '−' : '+'} ${num(Math.abs(part))})\n÷ ${num(u)} = ${num(result, fine)}`)
      .fade(k(2, 3, 0.45, 0.58))
    removed.write(`${num(v)} × ${num(guess[PIXEL])}\n= ${num(v * guess[PIXEL])}`).fade(k(2, 3, 0.36, 0.48))
    const clean = y.map((value, i) => (value - v * guess[i]) / u)
    const seenAgain = k(2, 3, 0.62, 0.76)
    paintFollowed(rebuilt, clean, seenAgain, () => ({ scale: undo }))
    rebuilt.cells.fade(undo > 0 ? 1 : 0)
    chipOf(rebuilt, result, seenAgain, fine)
    const lost = Math.abs(1 - result)
    miss.write(`${t('error', 'erreur')}\n${num(lost, fine)}`, lost < 0.005 ? c.compute : c.alert).fade(k(2, 3, 0.72, 0.84))

    if (k.step === 1) kit.focus(0.6 * k(1, 0, 0.05, 0.2), wall, mixed.tray, mixed.cells, mixed.ring, mixed.line, mixed.frame, mixed.chip, gauge, gaugeBack, gaugeLabel, netSpot, netLabel, intoNet, levelIn, outOfNet, Object.values(guessed), names[2], names[4], gap, teach, saved, k.beat > 0 ? [Object.values(grain), names[1]] : [])
  }

  function drawStairs(k) {
    const now = runOf(current)
    const old = previous === current ? now : runOf(previous)
    // Progress along the stairs: 0 at the top, 4 at the bottom.
    const start = [0.2, 0.08, 0.37, 0.66]
    const end = [0.85, 0.34, 0.63, 0.92]
    const done = [0, 1, 2, 3].map((i) => k.raw(2, i ? 2 : 1, start[i], end[i]))
    const falling = k(2, 0, 0.35, 0.8)
    // Each picture starts on the stair above and comes down to its own.
    const descent = (d) => kit.ease(clamp((d - 0.36) / 0.38))
    const onTheWay = (i, go) => [homeX(i) - WIDE * (1 - go), mix(homeY(i - 1), homeY(i), go * go), 0.1 + 0.35 * (1 - go)]

    pillars.forEach((pillar, i) => pillar.stretch(k(2, 0, 0.08 + 0.05 * i, 0.3 + 0.05 * i)))
    levels.forEach((label, i) => label.fade(i ? kit.ease(clamp(done[i - 1] * 4 - 3)) : k(2, 0, 0.25, 0.35)))
    pillars.forEach((pillar, i) => pillar.dim(i ? 0.5 * (1 - clamp(done[i - 1] * 4 - 2)) : 0))

    frames.forEach((cells, i) => {
      const seed = kit.ease(stagger(change.value, i, 5, 0.6))
      const values = now.frames[i].map((value, j) => mix(old.frames[i][j], value, seed))
      if (i === 0) {
        paint(cells, values, (j) => {
          const land = kit.ease(clamp(falling * 2.2 - (((j * 97) % COUNT) / COUNT) * 1.2))
          return { offset: [0, 2.2 * (1 - land), 0.05 * clamp(values[j], -1.5, 1.5)], scale: clamp(land * 5) }
        })
        cells.fade(falling > 0 ? 1 : 0)
        return
      }
      // The picture leaves the stair above, loses part of its noise on the way, and lands one stair below.
      const go = descent(done[i - 1])
      const before = now.frames[i - 1]
      const lerped = go < 1 ? values.map((value, j) => mix(before[j], value, clamp(go * 1.6 - 0.4))) : values
      if (go > 0) paint(cells, lerped)
      cells.place(...onTheWay(i, go)).fade(go > 0 ? 1 : 0)
    })

    // A quarter of the starting noise leaves at each step: 64 grains out of 256 fall to the ground.
    const active = done.findIndex((d) => d > 0 && d < 1)
    const fall = active < 0 ? 0 : clamp((done[active] - 0.62) / 0.38)
    if (fall > 0) {
      const removed = now.guesses[active]
      const [left, high, front] = onTheWay(active + 1, descent(done[active]))
      for (let j = 0; j < COUNT; j++) {
        const order = ((j * 97) % COUNT) / COUNT
        const own = clamp((fall - 0.25 * ((order * 4) % 1)) / 0.6)
        const down = Math.min(7 * own * own, high + (7.5 - Math.floor(j / SIDE)) * small + 2.9)
        dust.set(j, { color: LIGHT, amount: shade(removed[j]), offset: [0, -down, 1.1 * own], scale: Math.floor(order * 4) === active && own > 0 ? 1.1 : 0 })
      }
      dust.place(left, high, front + 0.2).fade(1 - kit.ease(clamp((fall - 0.8) / 0.2)))
    } else dust.fade(0)

    // One network for all the steps: it moves along with the picture.
    const at = done.reduce((sum, d, i) => sum + (i ? kit.ease(clamp(d * 5)) : 0), 0)
    const [i, part] = [Math.min(3, Math.floor(at)), at - Math.floor(at)]
    const [p, q] = [bridgeAt(i), bridgeAt(Math.min(3, i + 1))]
    const present = k(2, 1, 0.02, 0.16)
    bridge.place(mix(p[0], q[0], part), mix(p[1], q[1], part), p[2]).fade(present)
    const busy = done[Math.round(at)] ?? 0
    smallNet.forEach((slab, j) => slab.glow(bump(clamp((busy - 0.18) * 3 - j * 0.12), 0.4)))
    // An arrow that has barely started is only a dot, so it stays hidden until it has a length.
    const read = kit.ease(clamp((busy - 0.1) * 6))
    const written = kit.ease(clamp((busy - 0.3) * 6))
    reads.draw(read).fade(clamp((read - 0.04) * 12))
    writes.draw(written).fade(clamp((written - 0.04) * 12))
    turn.write(t(`network\nstep ${Math.round(at) + 1}`, `réseau\nétape ${Math.round(at) + 1}`))
  }
}

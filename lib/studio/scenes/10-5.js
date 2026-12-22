// A dark stripe on a label, read as 0 0 1 1 0. The filter gives 0 1 0 −1, the memory 0 0 1 1.5 0.75, the tree 1. Then the label slides one step left.
export default function scene(kit) {
  const { t, n, colors: c, mix, clamp } = kit
  // Steps between the first position of the label and the one the learner picks. The lesson ends one step to the left.
  const slide = kit.smooth(-1)
  const STRIPE = [2, 3]

  // ---- What each method computes, for a label moved by s steps. Between two steps, mix both answers.
  const between = (s, f) => {
    const low = Math.floor(s)
    return mix(f(low), f(Math.min(low + 1, 1)), s - low)
  }
  const pixel = (i, s) => between(s, (m) => (STRIPE.includes(i - m) ? 1 : 0))
  const rise = (i, s) => pixel(i + 1, s) - pixel(i, s)
  const largest = (s) => between(s, (m) => Math.max(...[0, 1, 2, 3].map((i) => rise(i, m))))
  // Share of dark pixel j that is still in memory at time i.
  const share = (j, i, s) => between(s, (m) => (j + m >= 0 && i >= j + m ? 0.5 ** (i - j - m) : 0))
  const memory = (i, s) => share(2, i, s) + share(3, i, s)
  const tree = (s) => between(s, (m) => (pixel(1, m) ? 0 : pixel(2, m)))

  kit.wall({ w: 15, h: 9.6, at: [0.1, 0.4] })

  // ---- The label on its conveyor. The camera reads five fixed spots.
  const P = 1.3
  const X = (i) => -4.55 + P * i
  const TOP = 2.7
  const spots = [0, 1, 2, 3, 4].map((i) =>
    kit.block({ at: [X(i), 1.9, 0.3], size: [1.22, 0.42, 0.6], color: c.base, face: 'front', text: String(i + 1), textSize: 0.3, textColor: c.muted }),
  )
  const tiles = Array.from({ length: 8 }, (_, a) => {
    const j = a - 1
    const dark = STRIPE.includes(j)
    return kit.block({ at: [X(j), TOP, 0.3], size: [1.22, 1.08, 0.24], color: dark ? '#0d1721' : c.metal, face: 'front', text: dark ? '1' : '0', textSize: 0.62, radius: 0.03 })
  })
  const beam = kit.block({ at: [X(0), TOP, 0.55], size: [0.09, 1.35, 0.08], color: c.value, shadow: false })
  const eye = kit.group({ at: [X(2), 3.95, 0.5] })
  kit.block({ parent: eye, size: [1.5, 0.62, 0.7], color: c.metal, metal: 0.3 })
  kit.block({ parent: eye, at: [0, 0, 0.42], turn: [Math.PI / 2, 0, 0], size: [0.44, 0.16, 0.44], color: c.deep, round: true })
  const outline = (width, color) =>
    [
      [-width / 2, -0.6, 0],
      [width / 2, -0.6, 0],
      [width / 2, 0.6, 0],
      [-width / 2, 0.6, 0],
      [-width / 2, -0.6, 0],
    ].reduce((group, _, i, all) => {
      if (i) kit.path([all[i - 1], all[i]], { parent: group, color, width: 0.08 })
      return group
    }, kit.group({ at: [X(0), TOP, 0.52] }))
  const note = kit.label({ at: [3.6, TOP, 0.4], text: t('1 = dark', '1 = foncé') })

  // ---- The filter: two weights in a frame that slides over two pixels.
  const filter = outline(2 * P, c.weight)
  const weights = ['× −1', '× 1'].map((text, i) =>
    kit.block({ parent: filter, at: [(i - 0.5) * P, 0.94, 0], size: [1.2, 0.58, 0.3], color: c.weight, face: 'front', text, textSize: 0.38 }),
  )
  const ZERO = 0.72
  const middle = (i) => X(i) + P / 2
  const axis = kit.block({ at: [X(2), ZERO, 0.1], size: [5.6, 0.05, 0.1], color: c.muted, shadow: false })
  const outputs = [0, 1, 2, 3].map((i) =>
    kit.block({ at: [middle(i), ZERO, 0.35], size: [0.94, 0.48, 0.3], color: c.base, face: 'front', text: '0', textSize: 0.36 }),
  )
  const sum = kit.label({ at: [X(2), -0.3, 0.6], text: t('right − left: 0 − 0 = 0', 'droite − gauche : 0 − 0 = 0') })

  // ---- The memory: one bar per pixel read. Each dark pixel keeps its own slice.
  const GROUND = -1.2
  const TALL = 0.74
  const OLDER = '#3f7fc4'
  const slices = [0, 1, 2, 3, 4].map((i) =>
    [OLDER, c.memory].map((color) => kit.block({ at: [X(i), GROUND, 0.35], size: [0.86, 1, 0.4], color, radius: 0.02 })),
  )
  const shelf = kit.block({ at: [X(2), GROUND - 0.03, 0.3], size: [6.5, 0.06, 0.5], color: c.muted, shadow: false })
  const states = [0, 1, 2, 3, 4].map((i) =>
    kit.block({ at: [X(i), GROUND - 0.33, 0.35], size: [1.06, 0.46, 0.3], color: c.memory, face: 'front', text: '0', textSize: 0.34 }),
  )
  const reader = outline(1.26, c.memory)
  // The pixel that enters the memory carries its number.
  const entering = [0, 1, 2, 3, 4].map((i) => kit.token({ at: [X(i), TOP, 1.25], text: STRIPE.includes(i) ? '1' : '0' }))

  // ---- The tree: one question, then an answer.
  const ROOT = [-3.75, -2.85, 0.35]
  const LEAF = { yes: [0.52, -2.45, 0.35], no: [0.52, -3.3, 0.35] }
  const root = kit.block({ at: ROOT, size: [2.8, 0.66, 0.4], color: c.compute, face: 'front', text: t('pixel 2 dark?', 'pixel 2 foncé ?'), textSize: 0.34 })
  const leaves = Object.entries(LEAF).map(([key, at]) =>
    kit.block({ at, size: [2.14, 0.6, 0.4], color: c.base, face: 'front', text: key === 'yes' ? '0' : 'pixel 3', textSize: 0.36 }),
  )
  const branch = (key, color, width, z) =>
    kit.path([[-2.35, ROOT[1], z], [-1.95, ROOT[1], z], [-1.35, LEAF[key][1], z], [-0.55, LEAF[key][1], z]], { color, width })
  const branches = ['yes', 'no'].map((key) => branch(key, c.muted, 0.05, 0.3))
  const routes = ['yes', 'no'].map((key) => branch(key, c.compute, 0.1, 0.34))
  const words = ['yes', 'no'].map((key) =>
    kit.label({ at: [-0.98, LEAF[key][1] + (key === 'yes' ? 0.13 : -0.13), 0.4], anchor: key === 'yes' ? 'bottom' : 'top', style: 'plain', size: 's', text: key === 'yes' ? t('yes', 'oui') : t('no', 'non') }),
  )
  const marble = kit.ball({ at: ROOT, r: 0.2, color: c.value })
  const look = outline(1.26, c.compute)

  // ---- One result per method, on the right.
  const RX = 3.6
  const heads = [
    [t('Filter', 'Filtre'), c.weight, 1.1],
    [t('Memory h', 'Mémoire h'), c.memory, -0.58],
    [t('Tree', 'Arbre'), c.compute, -2.5],
  ].map(([text, color, y]) => kit.block({ at: [RX, y, 0.3], size: [3.4, 0.6, 0.4], color, face: 'front', text, textSize: 0.36 }))
  const results = [0.4, -1.28, -3.2].map((y) => kit.label({ at: [RX, y, 0.5], size: 'l', text: `${n(0.75)} → ${n(0.375)}` }))

  const label = { on: [[-5.3, 1.35, 0, 1.4, 4.3, 0.6]], yaw: -16, pitch: 10, pad: 0.05 }
  const close = { on: [[-5.3, -0.6, 0, 1.4, 4, 0.6]], yaw: -5, pitch: 6, pad: 0.04 }
  const wide = { on: [[-5.3, -1.85, 0, 5.4, 3.95, 0.6]], yaw: 4, pitch: 5, pad: 0.03 }
  const whole = { on: [[-5.3, -3.68, 0, 5.4, 3.95, 0.6]], yaw: 3, pitch: 4, pad: 0.02 }

  return {
    steps: [
      {
        title: t('Slide one test along the label', 'Glisser un test sur l’étiquette'),
        beats: [
          {
            shot: label,
            say: t(
              'A label rolls under a camera. The camera reads five pixels: **1** for a dark one, **0** for a light one.',
              'Une étiquette passe sous une caméra. La caméra lit cinq pixels : **1** pour un foncé, **0** pour un clair.',
            ),
          },
          {
            shot: close,
            say: t(
              'A **filter** covers two pixels. Its weights, −1 and 1, subtract the left pixel from the right one: 0 − 0 = 0.',
              'Un **filtre** couvre deux pixels. Ses poids, −1 et 1, soustraient le pixel gauche du pixel droit : 0 − 0 = 0.',
            ),
          },
          {
            say: t(
              'It moves one step and does the same sum again. It gives **1** where the stripe starts and **−1** where it ends.',
              'Il avance d’un cran et refait le même calcul. Il donne **1** au début de la bande et **−1** à la fin.',
            ),
          },
          {
            say: t(
              'Keep the largest result: **1**, a stripe starts here. Using the same weights everywhere makes a **convolutional layer**.',
              'On garde le plus grand résultat : **1**, une bande commence ici. Réutiliser les mêmes poids partout forme une **couche convolutive**.',
            ),
          },
        ],
      },
      {
        title: t('Read in order, with a memory', 'Lire dans l’ordre, avec une mémoire'),
        beats: [
          {
            shot: wide,
            say: t(
              'A **recurrent network** reads one pixel at a time and keeps a memory, h. Two light pixels leave h at 0.',
              'Un **réseau récurrent** lit un pixel à la fois et garde une mémoire, h. Deux pixels clairs laissent h à 0.',
            ),
          },
          {
            say: t(
              'At each pixel, halve h, then add the pixel: 0 ÷ 2 + 1 = 1. At the next dark one, 1 ÷ 2 + 1 = **1.5**.',
              'À chaque pixel, on divise h par 2, puis on ajoute le pixel : 0 ÷ 2 + 1 = 1. Au suivant, 1 ÷ 2 + 1 = **1,5**.',
            ),
          },
          {
            say: t(
              'The last pixel is light: h falls to **0.75**. The older dark pixel now counts for 0.25, the recent one for 0.5.',
              'Le dernier pixel est clair : h tombe à **0,75**. L’ancien pixel foncé compte pour 0,25, le plus récent pour 0,5.',
            ),
          },
        ],
      },
      {
        title: t('Ask questions, then move the label', 'Poser des questions, puis décaler'),
        beats: [
          {
            shot: whole,
            say: t(
              'A **decision tree** asks fixed questions. Is pixel 2 dark? No, so it answers with pixel 3: **1**, stripe found.',
              'Un **arbre de décision** pose des questions fixes. Le pixel 2 est-il foncé ? Non, il répond donc par le pixel 3 : **1**, bande trouvée.',
            ),
          },
          {
            say: t(
              'The label slides one step left. The same filter passes over it and finds 1 again: its maximum stays at **1**.',
              'L’étiquette glisse d’un cran à gauche. Le même filtre repasse et trouve encore 1 : son maximum reste à **1**.',
            ),
          },
          {
            say: t(
              'Pixel 2 is now dark, so the tree answers **0** and misses the stripe. Its fixed question always looks at the same place.',
              'Le pixel 2 est maintenant foncé : l’arbre répond **0** et rate la bande. Sa question fixe regarde toujours au même endroit.',
            ),
          },
          {
            say: t(
              'The memory reads the row again. The stripe comes earlier, so h is halved twice after it: it ends at **0.375**, no longer 0.75.',
              'La mémoire relit la ligne. La bande passe plus tôt, h est donc divisé deux fois après elle : il finit à **0,375** et non plus à 0,75.',
            ),
          },
        ],
      },
    ],
    explore: [2, 3, 1],
    hint: t(
      'Find the position of the label where the filter misses the start of the stripe too.',
      'Trouve la position de l’étiquette où le filtre rate lui aussi le début de la bande.',
    ),
    buttons: [
      [0, '0 0 1 1 0', t('First position: the filter gives 1, h ends at 0.75 and the tree answers 1. All three react to the stripe.', 'Première position : le filtre donne 1, h finit à 0,75 et l’arbre répond 1. Les trois réagissent à la bande.')],
      [-1, '0 1 1 0 0', t('One step left: the filter still gives 1. The tree answers 0, and h ends at 0.375.', 'Un cran à gauche : le filtre donne toujours 1. L’arbre répond 0 et h finit à 0,375.')],
      [1, '0 0 0 1 1', t('One step right: the filter still gives 1. Pixels 2 and 3 are light, so the tree answers 0. The stripe has just passed: h = 1.5.', 'Un cran à droite : le filtre donne toujours 1. Les pixels 2 et 3 sont clairs, l’arbre répond 0. La bande vient de passer : h = 1,5.')],
      [-2, '1 1 0 0 0', t('Two steps left: the start of the stripe is at the very edge. No pair goes from 0 to 1, so the maximum falls to 0.', 'Deux crans à gauche : la bande commence tout au bord. Aucune paire ne passe de 0 à 1 : le maximum tombe à 0.')],
    ].map(([value, label, message]) => ({
      label,
      on: () => slide.target === value,
      run() {
        slide.to(value)
        kit.goto(2, 3)
        kit.say(message)
      },
    })),
    reset() {
      slide.set(-1)
    },
    update(k) {
      const own = k(2, 3, 0.94, 0.97)
      const s = mix(-k(2, 1, 0.06, 0.28), slide.value, own)

      // ---- The label rolls in, then a beam reads it.
      const roll = s + 3 * (1 - k(0, 0, 0.04, 0.46))
      const read = k.raw(0, 0, 0.54, 0.9)
      beam.place(mix(X(-0.5), X(4.5), read), TOP, 0.55).fade(k.on(0, 0) ? Math.min(1, k.raw(0, 0, 0.5, 0.54) * (1 - k.raw(0, 0, 0.9, 0.95))) : 0)
      eye.fade(1 - k(0, 1, 0, 0.12)).turn(0, 0.3 * (read - 0.5) * (k.on(0, 0) ? 1 : 0), 0)
      tiles.forEach((tile, a) => {
        const at = a - 1 + roll
        const known = read * 5 > at + 0.5 || k.step + k.beat > 0
        const dark = STRIPE.includes(a - 1)
        tile
          .place(X(at), TOP, 0.3)
          .fade(clamp(Math.min(at + 1, 5 - at)))
          .write(known ? (dark ? '1' : '0') : '', dark ? c.value : undefined)
      })
      note
        .write(k.step === 2 && k.beat > 0 ? t('before → after', 'avant → après') : t('1 = dark', '1 = foncé'))
        .fade(k(1, 0, 0.1, 0.25))

      // ---- The filter passes over the label, twice in the story.
      const again = k.step === 2
      const q = again ? 3 * k(2, 1, 0.44, 0.82) : k(0, 2, 0.08, 0.22) + k(0, 2, 0.36, 0.5) + k(0, 2, 0.64, 0.78) - 2 * k(0, 3, 0.14, 0.42)
      const pass = again ? k(2, 1, 0.32, 0.4) * (1 - k(2, 2, 0, 0.08)) : k(0, 1, 0.06, 0.2) * (1 - k(1, 0, 0, 0.08))
      filter.move(P / 2 + P * q, 0.5 * (1 - (again ? 1 : k(0, 1, 0.06, 0.24))), 0).fade(pass)
      const cleared = k(2, 1, 0, 0.08)
      const kept = again ? 1 - cleared + k(2, 1, 0.82, 0.9) : k(0, 3, 0.12, 0.28)
      axis.fade(k(0, 1, 0.3, 0.45))
      outputs.forEach((plate, i) => {
        const value = rise(i, s)
        const first = i ? k(0, 2, 0.23 + 0.28 * (i - 1), 0.33 + 0.28 * (i - 1)) : k(0, 1, 0.62, 0.78)
        const second = k(2, 1, 0.42 + 0.1267 * i, 0.5 + 0.1267 * i)
        const down = again && k.beat > 0 && cleared === 1 ? second : first
        const best = Math.max(0, value) * kept
        plate
          .place(middle(i), mix(2, ZERO + 0.4 * value, down), mix(1, 0.35, down ** 4))
          .write(n(Math.round(value)))
          .tone(best > 0.02 ? c.compute : value < 0 ? c.muted : c.value, best > 0.02 ? 1 : Math.abs(value))
          .glow(0.5 * best * (k.on(0, 3) ? 1 : 0))
          .fade(Math.min(1, 4 * first) * (1 - cleared) + Math.min(1, 4 * second))
      })
      const pair = Math.min(3, Math.round(q))
      // The operation first. Its result shows up when the plate lands.
      const done = pair ? k(0, 2, 0.23 + 0.28 * (pair - 1), 0.33 + 0.28 * (pair - 1)) : k(0, 1, 0.62, 0.78)
      sum
        .write(
          k.since(0, 3) && k(0, 3, 0.12, 0.16) > 0.5
            ? ['maximum = ', ['1', c.compute]]
            : [
                t('right − left: ', 'droite − gauche : '),
                [n(pixel(pair + 1, 0)), c.value],
                ' − ',
                [n(pixel(pair, 0)), c.value],
                done > 0.95 ? ` = ${n(rise(pair, 0))}` : '',
              ],
        )
        .fade(k(0, 1, 0.44, 0.56) * (1 - k(1, 0, 0, 0.08)))

      // ---- The memory. In column i, what was in h slides over and halves, then pixel i drops on top.
      const wiped = k(2, 1, 0, 0.08)
      // Until the second reading, the columns still show the first position of the label.
      const rerun = again && k.beat > 1
      const at = again && !rerun ? 0 : s
      const steady = Math.round(at)
      const carry = rerun
        ? [0, 1, 2, 3, 4].map((i) => k(2, 3, 0.12 + 0.148 * i, 0.19 + 0.148 * i))
        : [k(1, 0, 0.3, 0.42), k(1, 0, 0.56, 0.7), k(1, 1, 0.1, 0.22), k(1, 1, 0.48, 0.62), k(1, 2, 0.1, 0.36)]
      const drop = rerun
        ? [0, 1, 2, 3, 4].map((i) => k(2, 3, 0.18 + 0.148 * i, 0.26 + 0.148 * i))
        : [k(1, 0, 0.42, 0.5), k(1, 0, 0.7, 0.78), k(1, 1, 0.24, 0.4), k(1, 1, 0.66, 0.84), k(1, 2, 0.36, 0.46)]
      const seen = k(1, 0, 0.08, 0.22)
      const fade = again && k.beat === 1 ? 1 - wiped : 1
      shelf.fade(seen)
      slices.forEach((pairOf, i) => {
        let under = 0
        pairOf.forEach((slice, a) => {
          const j = STRIPE[a]
          const fresh = j + steady === i
          const moving = carry[i] < 1 || drop[i] < 1
          const full = share(j, i, at)
          const tall = !moving || fresh || !i ? full : mix(share(j, i - 1, at), full, carry[i])
          const x = !moving || fresh ? X(i) : mix(X(i - 1), X(i), carry[i])
          const rest = GROUND + (under + tall / 2) * TALL
          slice.object.scale.y = Math.max(0.001, tall * TALL)
          slice
            .place(x, fresh && moving ? mix(TOP, rest, drop[i]) : rest, fresh && moving ? 0.9 : 0.35 + 0.002 * i)
            .tone(c.value, fresh && moving ? 1 - drop[i] ** 6 : 0)
            .fade(tall > 0.004 ? fade * Math.min(1, 6 * (fresh ? drop[i] : carry[i])) : 0)
          under += tall
        })
      })
      states.forEach((state, i) => state.write(n(memory(i, steady), 4)).fade(fade * clamp(drop[i] * 3 - 2)))
      reader
        .move(P * (carry[1] + carry[2] + carry[3] + carry[4]), 0, 0)
        .fade(again ? (k.on(2, 3) ? k(2, 3, 0.04, 0.12) * (1 - k(2, 3, 0.87, 0.92)) : 0) : k(1, 0, 0.16, 0.28))
      entering.forEach((tag, i) => {
        const u = drop[i]
        const value = pixel(i, steady)
        const onto = GROUND + (memory(i, at) - value / 2) * TALL
        tag
          .write(n(value))
          .place(X(i), mix(TOP, value ? onto : GROUND + memory(i, at) * TALL + 0.2, u), 1.25)
          .fade((k.step === 1 || k.on(2, 3)) && u > 0 && u < 1 ? Math.min(1, 8 * u, 6 * (1 - u)) : 0)
      })

      // ---- The tree. A marble follows the answer, and a frame shows the pixel being read.
      const shown = k(2, 0, 0.04, 0.18)
      ;[root, ...leaves, ...branches].forEach((item) => item.fade(shown))
      const yes = pixel(1, s)
      const start = rerun ? k(2, 2, 0.08, 0.18) : k(2, 0, 0.2, 0.28) * (1 - wiped)
      const fall = rerun ? k(2, 2, 0.34, 0.6) : wiped < 1 ? k(2, 0, 0.42, 0.66) : 0
      const trace = rerun ? 1 : 1 - wiped
      const way = [yes, 1 - yes]
      routes.forEach((route, i) => route.draw(fall).fade(k.step === 2 && fall > 0 ? way[i] * trace : 0))
      words.forEach((word, i) => word.write(i ? t('no', 'non') : t('yes', 'oui'), way[i] > 0.5 && fall > 0.2 ? c.compute : c.text).fade(shown))
      const [a, b] = routes.map((route) => route.at(0.92 * fall))
      marble.place(mix(b.x, a.x, yes), mix(b.y, a.y, yes), 0.55).fade(k.step === 2 ? start : 0)
      const landed = rerun ? k(2, 2, 0.6, 0.7) : k(2, 0, 0.66, 0.76) * (1 - wiped)
      leaves.forEach((leaf, i) => leaf.tone(c.value, landed * way[i]))
      leaves[1].write(landed * way[1] > 0.5 ? `pixel 3 = ${n(pixel(2, Math.round(s)))}` : 'pixel 3')
      look.move(P * (1 + fall * (1 - yes)), 0, 0).fade(k.step === 2 ? start * (1 - k(2, 3, 0, 0.06)) : 0)

      // ---- Results. After the label moves, each line shows before and after.
      // An operation is written in the order it happens: halve, add the pixel, read the result.
      const work = (half, add, result, now, adds, ends) => [half, ...(now > adds ? [' + ', [add, c.value]] : []), now > ends ? ` = ${n(result)}` : '']
      const compare = (before, now, ready, good) => (ready ? [before, ' → ', [now, good ? c.compute : c.alert]] : [before, ' → '])
      heads[0].fade(k(1, 0, 0.02, 0.18))
      heads[1].fade(k(1, 0, 0.06, 0.22))
      heads[2].fade(shown)
      const moved = again && k.beat > 0
      results[0].write(moved ? compare('1', n(largest(Math.round(s))), k(2, 1, 0.82, 0.88) > 0.5, largest(s) > 0.5) : 'maximum = 1').fade(k(1, 0, 0.1, 0.25))
      results[1]
        .write(
          moved
            ? [n(0.75), ' → ', ...(k(2, 3, 0.84, 0.88) > 0.5 ? [[n(memory(4, steady), 4), c.memory]] : [])]
            : again || k.on(1, 0)
              ? `h = ${n(again ? 0.75 : 0)}`
              : k.on(1, 1)
                ? k.raw(1, 1) < 0.46
                  ? work('0 ÷ 2', '1', 1, k.raw(1, 1), 0.24, 0.39)
                  : work('1 ÷ 2', '1', 1.5, k.raw(1, 1), 0.66, 0.83)
                : k.raw(1, 2) < 0.62
                  ? work(`${n(1.5)} ÷ 2`, '0', 0.75, k.raw(1, 2), 0.36, 0.46)
                  : [[n(0.25), '#7fb2ea'], ' + ', [n(0.5), c.memory], ` = ${n(0.75)}`],
        )
        .fade(k(1, 0, 0.1, 0.25))
      results[2]
        .write(moved ? compare('1', n(tree(Math.round(s))), k(2, 2, 0.68, 0.74) > 0.5, tree(s) > 0.5) : t('answer = 1', 'réponse = 1'))
        .fade(k(2, 0, 0.74, 0.84))

      // ---- Light on the method at work.
      const row = [[axis, outputs, heads[0], results[0]], [shelf, slices, states, heads[1], results[1]], [root, leaves, branches, words, heads[2], results[2]]]
      // For each beat, the rows at rest. The last picture lights the three of them.
      const NONE = [0, 0, 0]
      const rest = [[NONE, NONE, NONE, NONE], [[1, 0, 0], [1, 0, 0], [1, 0, 0]], [[1, 1, 0], [0, 1, 1], [1, 1, 0], [1, 0, 1]]]
      const now = rest[k.step][k.beat]
      const before = k.beat ? rest[k.step][k.beat - 1] : k.step ? rest[k.step - 1].at(-1) : NONE
      const turn = k(k.step, k.beat, 0, 0.1)
      row.forEach((items, i) => {
        const amount = mix(before[i], now[i], turn) * (1 - k(2, 3, 0.86, 0.94))
        items.flat(3).forEach((item) => {
          // Once the maximum is chosen, the other results stay in the background.
          const lesser = !moved && k.since(0, 3) && outputs.includes(item) && rise(outputs.indexOf(item), 0) < 1 ? 0.6 * k(0, 3, 0.1, 0.3) : 0
          const dimmed = Math.max(0.7 * amount, lesser)
          if (dimmed > 0) item.dim(dimmed)
        })
      })
    },
  }
}

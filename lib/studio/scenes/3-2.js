// Batch threshold. One load of weights is the foundation of a building, each row of the batch is a floor,
// and the inputs and outputs of the rows are its windows. Work is the volume, traffic is the surface.
export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, stagger, bump } = kit
  const RIDGE = 990 / 3.35
  // The learner changes the size of the batch and the width of the layer.
  const batch = kit.smooth(1024)
  const width = kit.smooth(512)
  const reached = (s) => (Math.abs(s.value - s.target) < 0.004 * s.target ? s.target : s.value)
  const intensity = (b, d) => b / (1 + (2 * b) / d)
  const unit = t('FLOP/B', 'FLOP/o')

  kit.wall({ w: 13.4, h: 7.7, z: -1.75, at: [0.1, 3.7] })
  kit.floor({ w: 13.4, d: 4.2, at: [0.1, 0.35] })

  // ---- The building. Its base is a square of 8 by 8 tiles, and so are its proportions. ----
  const side = 2.6
  const tile = side / 8
  const ground = 0.36
  const angle = 0.65
  const place = [-3.3, 0.3]
  const site = kit.group({ at: [place[0], 0, place[1]], turn: [0, angle, 0] })
  // From the building's own axes to the scene.
  const world = (x, y, z) => [
    place[0] + x * Math.cos(angle) + z * Math.sin(angle),
    y,
    place[1] - x * Math.sin(angle) + z * Math.cos(angle),
  ]
  kit.block({ parent: site, at: [0, 0.03, 0], size: [side + 0.3, 0.06, side + 0.3], color: c.deep })
  const weights = kit.cells({ parent: site, at: [0, 0.2, 0], cols: 4, rows: 4, size: [0.58, 0.28, 0.58], gap: 0.07, color: c.weight })
  const products = kit.cells({ parent: site, at: [0, ground + 0.24, 0], cols: 4, rows: 4, layers: 4, size: [0.53, 0.44, 0.53], gap: 0.12, color: c.compute })
  const inputs = kit.cells({ parent: site, at: [-2.75, ground + 0.24, 0], cols: 1, rows: 4, layers: 4, size: [0.44, 0.44, 0.53], gap: 0.12, color: c.value })
  const tallest = 16 * tile
  const volume = kit.block({ parent: site, at: [0, ground + tallest / 2, 0], size: [side, tallest, side], color: c.compute, radius: 0.03 })
  const beyond = kit.block({ parent: site, at: [0, ground + tallest + 2, 0], size: [side, 4, side], color: c.compute, radius: 0.03, shadow: false })
  // One line every 32 rows, so that the volume reads as a stack of floors.
  const lines = kit.cells({ parent: site, at: [0, ground, 0], cols: 1, rows: 1, layers: 32, size: [side + 0.03, 0.022, side + 0.03], gap: tile / 2 - 0.022, radius: 0, color: c.deep, shadow: false })
  const facade = (at, turn) => {
    const face = kit.group({ parent: site, at, turn: [0, turn, 0] })
    return kit.cells({ parent: face, at: [0, ground + tallest / 2, 0], cols: 8, rows: 16, plane: 'wall', size: [tile - 0.1, tile - 0.1, 0.1], gap: 0.1, radius: 0.02, color: c.value })
  }
  const facades = [facade([-side / 2 - 0.02, 0, 0], -Math.PI / 2), facade([0, 0, side / 2 + 0.02], 0)]
  // Where a window stands in the scene: side 0 holds the inputs, side 1 the outputs.
  const windowAt = (s, col, row) => {
    const along = (col - 3.5) * tile
    const y = ground + (row + 0.5) * tile
    return s ? world(along, y, side / 2 + 0.1) : world(-side / 2 - 0.1, y, along)
  }
  const floors = kit.label({ at: [place[0], 6, place[1]], anchor: 'bottom', text: t('1,024 rows', '1 024 lignes') })
  const wide = kit.label({ at: world(0, 0.05, side / 2 + 0.35), anchor: 'top', color: c.weight, text: t('512 × 512 weights', '512 × 512 poids') })
  const inLabel = kit.label({ at: [-4.95, 3.45, 0.6], to: world(-side / 2, 1.3, -0.5), color: c.value, text: t('inputs', 'entrées') })
  const outLabel = kit.label({ at: [-1.75, 3.45, 0.6], to: world(1.05, 1.3, side / 2), color: c.value, text: t('outputs', 'sorties') })

  // ---- Step 1. The memory above the chip, and the account of a single weight on the right. ----
  const first = kit.group()
  const memory = kit.block({ parent: first, at: [place[0], 4.75, -0.9], size: [3.5, 1.5, 1], color: c.memory })
  kit.block({ parent: first, at: [place[0], 4.75, -0.38], size: [3.24, 1.24, 0.08], color: c.deep })
  // The weights stay in the memory. What falls on the chip is a copy.
  const originals = kit.cells({ parent: first, at: [place[0], 4.75, -0.28], cols: 8, rows: 2, plane: 'wall', size: [0.32, 0.46, 0.14], gap: 0.06, color: c.weight })
  const memoryLabel = kit.label({ parent: first, at: [place[0], 5.55, -0.4], anchor: 'bottom', color: c.memory, text: t('HBM memory: the weights', 'mémoire HBM : les poids') })
  const chipLabel = kit.label({ parent: first, at: world(0, 0.05, side / 2 + 0.35), anchor: 'top', color: c.compute, text: t('GPU chip', 'puce du GPU') })
  const once = kit.label({ parent: first, at: [place[0], 3.92, -0.4], anchor: 'top', color: c.weight, text: t('read once', 'lus une fois') })
  const guests = kit.label({ parent: first, at: world(-2.75, 2.8, 0), anchor: 'bottom', color: c.value, text: '4 conversations' })
  const board = kit.block({ parent: first, at: [3.2, 3.38, -1.58], size: [5.5, 5.5, 0.1], color: c.deep })
  const title = kit.label({ parent: first, at: [3.2, 5.7, -1.3], color: c.weight, text: t('count for a single weight', 'le compte d’un seul poids') })
  const slots = [1.25, 2.15].map((x) => kit.block({ parent: first, at: [x, 2.02, -1.49], size: [0.82, 0.82, 0.06], color: c.base, shadow: false }))
  const read = [0, 1].map((i) => kit.block({ parent: first, at: [1.25 + i * 0.9, 2.02, -1.25], size: [0.82, 0.82, 0.6], color: c.weight }))
  const readLabel = kit.label({ parent: first, at: [1.7, 1.46, -1.2], anchor: 'top', color: c.weight, text: t('2 bytes read', '2 octets lus') })
  const flops = Array.from({ length: 8 }, (_, i) =>
    kit.block({
      parent: first,
      at: [4.25 + (i % 2) * 0.9, 2.02 + Math.floor(i / 2) * 0.9, -1.25],
      size: [0.82, 0.82, 0.6],
      color: c.compute,
      face: 'front',
      text: i % 2 ? '+' : '×',
      textSize: 0.6,
    }),
  )
  const flopLabel = kit.label({ parent: first, at: [4.7, 1.46, -1.2], anchor: 'top', color: c.compute, text: '8 FLOP' })
  const quotient = kit.label({ parent: first, at: [3.2, 0.2, 1], size: 'l', text: `8 ÷ 2 = 4 ${unit}` })

  // ---- Steps 2 and 3. Intensity against the size of the batch. ----
  const chart = kit.plot({
    at: [3.35, 4.72, -1.6],
    w: 5.7,
    h: 3.4,
    x: [0, 1100],
    y: [0, 345],
    yLabel: t('FLOP per byte', 'FLOP par octet'),
  })
  // Under the axis: past the end of the arrow, a phone would cut it.
  kit.label({ parent: chart, at: chart.p(790, -14, 0), anchor: 'top', style: 'plain', size: 's', color: c.muted, text: t('rows in the batch', 'lignes dans le lot') })
  const alone = chart.curve([[0, 0], [340, 340]], { color: c.weight, width: 0.045, smooth: false })
  const ridge = kit.path([chart.p(0, RIDGE, 0.05), chart.p(1100, RIDGE, 0.05)], { parent: chart, color: c.text, width: 0.03 })
  const ridgeLabel = kit.label({ parent: chart, at: chart.p(660, RIDGE + 8, 0.1), anchor: 'bottom', text: t('ridge: 295.5', 'coude : 295,5') })
  const limit = kit.path([chart.p(0, 256, 0.05), chart.p(1100, 256, 0.05)], { parent: chart, color: c.alert, width: 0.03 })
  const limitLabel = kit.label({ parent: chart, at: chart.p(465, 249, 0.1), anchor: 'top', color: c.alert, text: t('limit: 256', 'limite : 256') })
  // The drop line ties the point to the number of rows on the axis.
  const drop = kit.block({ parent: chart, at: chart.p(0, 172.5, 0.03), size: [0.025, 3.4, 0.025], color: c.muted, shadow: false })
  const trace = kit.cells({ parent: chart, at: [0, 0, 0.08], cols: 90, rows: 1, size: [0.08, 0.08, 0.08], gap: 0, radius: 0.03, color: c.value })
  const dot = chart.dot(1024, 204.8, { r: 0.16 })
  const dotLabel = kit.token({ parent: chart, at: chart.p(1024, 188, 0.3), anchor: 'top', size: 'l', text: '204,8' })
  const mark = chart.dot(256, 128, { r: 0.11 })
  const markLabel = kit.label({ parent: chart, at: chart.p(285, 92, 0.3), anchor: 'left', color: c.value, text: '128' })
  const rule = kit.label({ at: [3.3, 1.2, -1.2], text: t('295.5 × 2 bytes ÷ 2 FLOP\n≈ 296 rows', '295,5 × 2 octets ÷ 2 FLOP\n≈ 296 lignes') })

  // The traffic laid flat: one square of weights, then one square per 256 rows.
  const small = 0.115
  const flatX = 0.35
  const flatY = 1.9
  const squares = kit.cells({ at: [flatX + 20 * small, flatY, -1.4], cols: 40, rows: 8, plane: 'wall', size: [0.095, 0.095, 0.12], gap: 0.02, radius: 0.015, color: c.value })
  const step = 8 * small + 0.1
  const nextSquare = kit.cells({ at: [flatX + 5 * step + 4 * small, flatY, -1.4], cols: 8, rows: 8, plane: 'wall', size: [0.095, 0.095, 0.12], gap: 0.02, radius: 0.015, color: c.value })
  const onceLabel = kit.label({ at: [flatX + 8 * small, 1.02, -1.2], anchor: 'right', color: c.weight, text: t('weights: 1', 'poids : 1') })
  const moreLabel = kit.label({ at: [flatX + step, 1.02, -1.2], anchor: 'left', color: c.value, text: 'activations : 1,156' })
  const equation = kit.label({ at: [3.2, 0.2, 1], size: 'l', text: '1 024 ÷ (1 + 4) = 204,8' })

  // 296 rows: scattered between conversations, or the lines of one text.
  const paper = '#53708a'
  const page = kit.block({ at: [place[0], 4.6, -0.6], size: [4.3, 2.5, 0.1], color: paper })
  const cards = kit.cells({ at: [place[0], 4.6, -0.55], cols: 23, rows: 13, plane: 'wall', size: [0.15, 0.15, 0.06], gap: 0.04, radius: 0.02, color: paper, shadow: false })
  const rows = kit.cells({ at: [place[0], 4.6, -0.48], cols: 37, rows: 8, plane: 'wall', size: [0.078, 0.08, 0.05], gap: 0.026, radius: 0.015, color: c.value, shadow: false })
  const owner = kit.label({ at: [place[0], 5.98, -0.4], anchor: 'bottom', text: t('296 conversations\n1 row each', '296 conversations\n1 ligne chacune') })

  const near = { on: [[-5.9, -0.2, -1.7, 5.9, 6.1, 1.6]], yaw: -5, pitch: 11, pad: 0.03 }
  const opening = { on: [[-5.8, -0.55, -1.7, 6.35, 7.1, 1.6]], yaw: -5, pitch: 11, pad: 0.03 }

  return {
    steps: [
      {
        title: t('One load for the whole batch', 'Un chargement pour tout le lot'),
        beats: [
          {
            shot: near,
            say: t(
              'Before any calculation, the GPU copies the weights of the layer from its memory. Each weight takes **2 bytes**.',
              'Avant de calculer, le GPU copie les poids de la couche depuis sa mémoire. Chaque poids occupe **2 octets**.',
            ),
          },
          {
            say: t(
              'One conversation brings one row of numbers. Each weight does one multiplication and one addition: **1 FLOP/B**.',
              'Une conversation apporte une ligne de nombres. Chaque poids sert à une multiplication et une addition : **1 FLOP/o**.',
            ),
          },
          {
            say: t(
              'Group four conversations in a **batch**. The weights are read once and used four times: **4 FLOP/B**.',
              'Regroupe quatre conversations dans un lot, un **batch**. Les poids sont lus une fois et servent quatre fois : **4 FLOP/o**.',
            ),
          },
        ],
      },
      {
        title: t('Climbing to the ridge', 'Monter jusqu’au coude'),
        beats: [
          {
            shot: opening,
            say: t(
              'Keep adding rows. Each one adds a thin floor and 1 FLOP/B. With 150 rows, the count reaches **150 FLOP/B**.',
              'Continue d’ajouter des lignes. Chacune ajoute un étage très fin et 1 FLOP/o. Avec 150 lignes, on atteint **150 FLOP/o**.',
            ),
          },
          {
            say: t(
              'The H100 ridge sits at 295.5. It takes **296 rows** to reach it. This is the critical batch size, **B_crit**.',
              'Le coude du H100 se trouve à 295,5. Il faut **296 lignes** pour l’atteindre : c’est le lot critique, **B_crit**.',
            ),
          },
          {
            say: t(
              '296 rows are not always 296 conversations. While reading a text, one conversation brings **one row per token**.',
              '296 lignes ne font pas toujours 296 conversations. Pendant la lecture d’un texte, une seule apporte **une ligne par token**.',
            ),
          },
        ],
      },
      {
        title: t('Every floor needs its windows', 'Chaque étage a ses fenêtres'),
        beats: [
          {
            shot: opening,
            say: t(
              'One cost was missing. Each row also has inputs to read and outputs to write. These **activations** are the windows.',
              'Il manquait un coût. Chaque ligne a aussi ses entrées à lire et ses sorties à écrire. Ces **activations** sont les fenêtres.',
            ),
          },
          {
            say: t(
              'With 256 rows, the windows cover as much as the weights. Traffic doubles: 256 ÷ (1 + 1) = **128 FLOP/B**.',
              'Avec 256 lignes, les fenêtres couvrent autant que les poids. Le trafic double : 256 ÷ (1 + 1) = **128 FLOP/o**.',
            ),
          },
          {
            say: t(
              'Take four times more rows. The windows now cover 4 times the weights: 1,024 ÷ (1 + 4) = **204.8 FLOP/B**.',
              `Prends quatre fois plus de lignes. Les fenêtres couvrent 4 fois les poids : ${n(1024)} ÷ (1 + 4) = **204,8 FLOP/o**.`,
            ),
          },
          {
            say: t(
              'Every 256 extra rows add one more square of traffic. The curve stays under **256**, so it never reaches the ridge.',
              'Chaque tranche de 256 lignes ajoute un carré de trafic. La courbe reste sous **256** : elle n’atteint jamais le coude.',
            ),
          },
        ],
      },
    ],
    explore: [2, 3, 1],
    hint: t(
      'No batch crosses the ridge at width 512. Switch to 4,096, then compare 296 and 346 rows.',
      'À la largeur 512, aucun lot ne franchit le coude. Passe à 4 096, puis compare 296 et 346 lignes.',
    ),
    buttons: [
      ...[296, 346, 1024].map((value) => ({
        label: t('Batch: ', 'Lot : ') + n(value) + t(' rows', ' lignes'),
        on: () => batch.target === value,
        run() {
          kit.goto(2, 3)
          batch.to(value)
          kit.say(explain())
        },
      })),
      {
        label: t('Width 4,096', 'Largeur 4 096'),
        on: () => width.target === 4096,
        run() {
          kit.goto(2, 3)
          width.to(width.target === 512 ? 4096 : 512)
          kit.say(explain())
        },
      },
    ],
    reset() {
      batch.set(1024)
      width.set(512)
    },
    update(k) {
      firstStep(k)
      const state = growth(k)
      building(k, state)
      graph(k, state)
      ledger(k, state)
      readers(k)
    },
  }

  // How many times the bytes of the weights the activations add, with enough digits to redo the division.
  function ratioOf(b, d, exact) {
    const extra = (2 * b) / d
    if (!exact) return n(extra, 2)
    const same = (digits) => (b / (1 + Number(extra.toFixed(digits)))).toFixed(1) === intensity(b, d).toFixed(1)
    return n(extra, same(3) ? 3 : 4)
  }

  function explain() {
    const b = batch.target
    const d = width.target
    const value = intensity(b, d)
    const sum = `${n(b)} ÷ (1 + ${ratioOf(b, d, true)}) = ${n(value, 1)} ${unit}`
    if (d === 512)
      return t(
        `${sum}, below the ridge. At this width, even a huge batch stays under 256.`,
        `${sum}, sous le coude. À cette largeur, même un lot immense reste sous 256.`,
      )
    const flat = t('The base is 8 times wider, so the building looks flat and has few windows.', 'Le sol est 8 fois plus large : l’immeuble paraît plat et a peu de fenêtres.')
    return value < RIDGE
      ? t(`${flat} ${sum}, still below 295.5.`, `${flat} ${sum}, encore sous 295,5.`)
      : t(`${flat} ${sum}. The ridge is crossed: compute sets the speed.`, `${flat} ${sum}. Le coude est franchi : le calcul fixe la vitesse.`)
  }

  function firstStep(k) {
    const shown = 1 - k(1, 0, 0, 0.1)
    first.fade(shown)
    // Copies of the weights fall out of the memory onto the chip.
    for (let i = 0; i < 16; i++) {
      const fall = stagger(k(0, 0, 0.18, 0.66), i, 16, 0.75)
      const home = weights.homes[i]
      const from = originals.home(i)
      // The site is turned: bring the starting point into its axes.
      const [dx, dz] = [from.x - place[0], from.z + 0.2 - place[1]]
      const local = [dx * Math.cos(angle) - dz * Math.sin(angle), from.y - 0.2, dx * Math.sin(angle) + dz * Math.cos(angle)]
      // Down and forward first, so that a copy never crosses the memory.
      const side = kit.ease(fall * 1.6)
      weights.set(i, {
        offset: [(local[0] - home.x) * (1 - side), local[1] * (1 - fall), (local[2] - home.z) * (1 - side)],
        scale: mix(0.5, 1, fall) * clamp(fall * 14),
      })
      originals.set(i, { color: '#ffffff', amount: 0.6 * bump(clamp(fall * 1.2), 0.35) })
    }
    memory.glow(0.5 * bump(k.raw(0, 0, 0.1, 0.7), 0.25))
    once.fade(k(0, 2, 0.72, 0.84))
    // The weight at the front corner is the one the board follows. It stays lighter than the others.
    const marked = k(0, 0, 0.58, 0.66)
    weights.set(12, { color: '#ffffff', amount: 0.55 * marked * shown })
    const corner = (y) => world(-0.975, y, 0.975)
    read.forEach((cube, i) => {
      const go = k(0, 0, 0.64 + i * 0.06, 0.84 + i * 0.06)
      fly(cube, corner(0.45), [1.25 + i * 0.9, 2.02, -1.25], go)
    })
    readLabel.write(k(0, 0, 0.82, 0.88) > 0.5 ? t('2 bytes read', '2 octets lus') : t('0 bytes read', '0 octet lu'))
    const crowd = k.since(0, 2)
    const walk = world(mix(-2.75, 1.2, k(0, 1, 0.18, 0.62)), 1.2, 0)
    guests
      .write(crowd ? '4 conversations' : '1 conversation')
      .place(crowd ? -4.35 : Math.max(-4.8, walk[0]), crowd ? 3.05 : walk[1], crowd ? 0.6 : walk[2])
      .fade(k(0, 1, 0.02, 0.12) * (1 - k(0, 1, 0.54, 0.6) + k(0, 2, 0.02, 0.12)) * (1 - k(0, 2, 0.7, 0.78)))

    // Each row sweeps over the weights and leaves one product per weight.
    for (let r = 0; r < 4; r++) {
      const [beat, from, to] = r === 0 ? [1, 0.18, 0.62] : [2, 0.14 + (r - 1) * 0.18, 0.42 + (r - 1) * 0.18]
      const run = k(0, beat, from, to)
      const x = mix(-2.75, 1.2, run)
      for (let j = 0; j < 4; j++) {
        inputs.set(inputs.index(0, j, r), { offset: [x + 2.75, 0, 0], scale: (1 - clamp((x - 0.95) / 0.25)) * (r ? k(0, 2, 0, 0.1) : k(0, 1, 0, 0.12)) })
        for (let i = 0; i < 4; i++)
          products.set(products.index(i, j, r), {
            scale: clamp((x - products.homes[i].x) / 0.3 + 0.2),
            color: '#ffffff',
            amount: i === 0 && j === 3 ? 0.5 : 0,
          })
      }
      const landed = k(0, beat, from + 0.06, Math.min(0.94, to + 0.08))
      ;[0, 1].forEach((i) => fly(flops[r * 2 + i], corner(ground + 0.24 + r * 0.56), [4.25 + i * 0.9, 2.02 + r * 0.9, -1.25], landed, 2.4))
    }
    inputs.fade(shown)
    const count = k(0, 1, 0.68, 0.72) < 1 ? 0 : k.since(0, 2) ? 1 + [0, 1, 2].filter((r) => k(0, 2, 0.42 + r * 0.18, 0.5 + r * 0.18) > 0.5).length : 1
    flopLabel.write(`${count * 2} FLOP`)
    quotient.write([`${count * 2} ÷ 2 = `, [`${count} ${unit}`, c.compute]]).fade(k(0, 1, 0.74, 0.84))
    // The toy building shrinks when the learner steps back to a real layer.
    const back = k(1, 0, 0.02, 0.18)
    products.fade(1 - k(1, 0, 0.12, 0.2))
    for (let i = 0; i < 64; i++) {
      const layer = Math.floor(i / 16)
      if (back) products.set(i, { offset: [0, -(layer * 0.56 + 0.2) * back, 0], stretch: mix(1, 0.05, back) })
    }
  }

  function fly(cube, from, to, go, height = 0.7) {
    const arc = bump(go, 0.5)
    cube.move((from[0] - to[0]) * (1 - go), (from[1] - to[1]) * (1 - go) + height * arc, (from[2] - to[2]) * (1 - go) + 0.7 * arc)
    cube.size(mix(0.45, 1, go)).fade(clamp(go * 8))
  }

  // Rows and width at this instant, and how much of the traffic counts.
  function growth(k) {
    const d = reached(width)
    let b = mix(4, 150, k(1, 0, 0.25, 0.85))
    b = mix(b, 296, k(1, 1, 0.3, 0.75))
    b = mix(b, 256, k(2, 0, 0.05, 0.2))
    b = mix(b, reached(batch), k(2, 2, 0.1, 0.7))
    const counted = k(2, 1, 0.5, 0.78)
    return { b, d, counted, high: (8 * b) / d, value: mix(b, intensity(b, d), counted) }
  }

  function building(k, { b, d, high }) {
    const built = k(1, 0, 0.14, 0.22)
    volume.stretch(high / 16).fade(built)
    lines.fade(built)
    for (let i = 0; i < 32; i++) lines.set(i, { scale: i > 0 && i / 2 < high - 0.05 ? 1 : 0 })
    const open = k(2, 0, 0.25, 0.85)
    facades.forEach((face, s) => {
      face.fade(k(2, 0, 0.2, 0.24))
      for (let row = 0; row < 16; row++)
        for (let col = 0; col < 8; col++) {
          const height = clamp(high - row)
          const lit = k.step > 2 || k.beat > 0 ? 1 : stagger(open, row * 8 + (s ? col : 7 - col), 32, 0.9)
          face.set(face.index(col, 15 - row), { stretch: height, scale: height > 0.02 ? lit : 0 })
        }
    })
    const top = ground + high * tile
    floors.place(place[0], top + 0.55, place[1]).write(n(Math.round(b)) + t(' rows', ' lignes') + (k.step === 1 && b === 296 ? ' = B_crit' : '')).fade(k(1, 0, 0.22, 0.3))
    wide.write(`${n(d, 0)} × ${n(d, 0)} ${t('weights', 'poids')}`).fade(k(2, 1, 0.02, 0.14))
    const named = k(2, 0, 0.5, 0.65) * (1 - k(2, 1, 0, 0.1))
    inLabel.fade(named)
    outLabel.fade(named)
    // The tower continues beyond the picture without helping.
    const usual = d === 512 && b === 1024 ? 1 : 0
    const more = k(2, 3, 0.12, 0.7)
    beyond.stretch(more).fade(0.22 * usual * k(2, 3, 0.1, 0.14))
  }

  function graph(k, { b, d, counted, value }) {
    const shown = k(1, 0, 0.12, 0.24)
    chart.fade(shown)
    rule.fade(k(1, 1, 0.72, 0.84) * (1 - k(2, 0, 0, 0.1)))
    if (!shown) return
    const p = (x, y, z) => chart.p(x, Math.min(y, 345), z)
    alone.draw(k.step === 1 ? Math.min(b, 340) / 340 : 1).dim(0.6 * k(2, 1, 0.6, 0.75))
    ridge.draw(k(1, 1, 0.1, 0.3)).fade(k(1, 1, 0.08, 0.12))
    ridgeLabel.fade(k(1, 1, 0.24, 0.34))
    const crossed = value >= RIDGE
    const settled = b === Math.round(b)
    drop.place(chart.p(Math.min(b, 1024), 172.5, 0.03)).stretch(Math.min(value, 340) / 345).fade(0.7)
    dot.place(p(b, value, 0.2)).tone(c.compute, crossed ? 1 : 0)
    dotLabel
      .write((value > 340 ? '↑ ' : '') + n(value, settled && counted % 1 === 0 && k.step === 2 ? 1 : 0), crossed ? c.compute : c.value)
      .place(...chart.p(Math.min(b + 175, 985), Math.max(95, Math.min(value, RIDGE) - 15), 0.3))
    // The curve that counts the windows, redrawn for the chosen width.
    const reachX = k(2, 1, 0.5, 0.78) * 256 + k(2, 2, 0.1, 0.7) * 768 + k(2, 3, 0.12, 0.7) * 76
    trace.fade(k(2, 1, 0.5, 0.56))
    for (let i = 0; i < 90; i++) {
      const x = 1100 * ((i + 0.5) / 90) ** 1.35
      const y = intensity(x, d)
      const at = chart.p(x, y, 0)
      trace.set(i, { offset: [at[0] - trace.homes[i].x, at[1], 0], scale: x <= reachX && y < 340 ? 1 : 0 })
    }
    const narrow = d < 520 ? 1 : 0
    const apart = clamp((b - 600) / 100) * narrow
    mark.fade(k(2, 2, 0.2, 0.3) * apart)
    markLabel.fade(k(2, 2, 0.2, 0.3) * apart)
    limit.draw(k(2, 3, 0.15, 0.6)).fade(k(2, 3, 0.12, 0.16) * narrow)
    limitLabel.fade(k(2, 3, 0.55, 0.68) * narrow)
  }

  function ledger(k, { b, d, high }) {
    const lay = k(2, 1, 0.12, 0.3)
    squares.fade(k(2, 1, 0.1, 0.14))
    for (let i = 0; i < 320; i++) {
      const col = i % 40
      const row = 7 - Math.floor(i / 40)
      const square = Math.floor(col / 8)
      // Two rows per level of windows, inputs then outputs, so that a square fills from the bottom.
      const shift = square * 0.1
      if (!square) {
        squares.set(i, { color: c.weight, scale: stagger(lay, col + row, 15, 0.6), offset: [0, 0, 0] })
        continue
      }
      // Each amber tile is a copy of one window.
      const s = row % 2
      const level = (square - 1) * 4 + Math.floor(row / 2)
      const size = clamp(high - level)
      const go = square === 1 ? stagger(k(2, 1, 0.28, 0.72), level * 8 + (col % 8), 32, 0.85) : stagger(k(2, 2, 0.32, 0.88), level - 4, 12, 0.6)
      const from = windowAt(s, col % 8, level)
      const home = squares.home(i)
      const goal = [home.x + shift, home.y, home.z]
      squares.set(i, {
        offset: goal.map((v, axis) => mix(from[axis], v, go) - home.getComponent(axis) + (axis === 2 ? 1.2 * bump(go, 0.5) : 0)),
        scale: go > 0 && size > 0.02 ? mix(2, 1, go) : 0,
        stretch: size,
      })
    }
    nextSquare.fade(0.3 * k(2, 3, 0.1, 0.14) * (d === 512 && b === 1024 ? 1 : 0))
    for (let i = 0; i < 64; i++) nextSquare.set(i, { scale: stagger(k(2, 3, 0.12, 0.7), i, 64, 0.8) })
    const value = intensity(b, d)
    const still = b === Math.round(b) && d === Math.round(d)
    const extra = ratioOf(b, d, still)
    onceLabel.fade(k(2, 1, 0.14, 0.26))
    moreLabel.write(`${t('activations: ', 'activations : ')}${extra}`).fade(k(2, 1, 0.66, 0.76))
    equation
      .write([`${n(b, 0)} ÷ (`, ['1', c.weight], ' + ', [extra, c.value], ') = ', [n(value, 1), value >= RIDGE ? c.compute : c.value]])
      .fade(k(2, 1, 0.76, 0.86))
  }

  function readers(k) {
    const shown = k(1, 2, 0.04, 0.16) * (1 - k(2, 0, 0, 0.08))
    const gather = k(1, 2, 0.44, 0.84)
    page.fade(k(1, 2, 0.62, 0.84) * (1 - k(2, 0, 0, 0.08)))
    rows.fade(shown)
    cards.fade(shown)
    owner
      .write(gather > 0.5 ? '1 conversation\n296 tokens' : t('296 conversations\n1 row each', '296 conversations\n1 ligne chacune'))
      .fade(shown * (1 - bump(k.raw(1, 2, 0.44, 0.84), 0.3)))
    if (!shown) return
    for (let i = 0; i < 299; i++) {
      // One small card per conversation, each with its own row. Then the rows join the lines of one text.
      const show = i < 296 ? stagger(k(1, 2, 0.05, 0.34), i % 23, 23, 0.8) : 0
      const go = stagger(gather, i, 296, 0.97)
      cards.set(i, { scale: show * (1 - go) })
      if (i > 295) continue
      const from = cards.homes[i]
      const home = rows.homes[i]
      const line = (3.5 - Math.floor(i / 37)) * 0.27
      const arc = bump(go, 0.5)
      rows.set(i, { offset: [(from.x - home.x) * (1 - go), mix(from.y, line, go) - home.y, 0.25 * arc], scale: show })
    }
  }
}

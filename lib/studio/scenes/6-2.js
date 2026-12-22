// What to split: 112 GB of training state on GPUs of 80 GB. Four shelves, then one block of work cut three ways.
export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, stagger, bump } = kit
  const GB = t('GB', 'Go')
  // The learner changes the size of the model and the number of GPUs in the final comparison.
  const billions = kit.smooth(7)
  const cards = kit.smooth(4)
  const LIMIT = 80
  const BYTES = [2, 2, 12] // bytes per parameter: weights, gradients, optimizer
  const HUES = [c.weight, c.value, c.memory]
  const perCard = (level, b, p) => BYTES.reduce((sum, bytes, f) => sum + (b * bytes) / (level > 2 - f ? p : 1), 0)

  // ---- Four shelves. One unit of height is 20 GB. ----
  const SCALE = 0.05
  const X = [-3.975, -1.325, 1.325, 3.975]
  const library = kit.group()
  kit.floor({ parent: library, w: 11.4, d: 5, y: -0.56, at: [0, 0.9] })
  const shelves = X.map((x, i) => {
    const plinth = kit.block({ parent: library, at: [x, -0.28, 0], size: [2.34, 0.56, 1.3], color: c.compute, face: 'front', text: `GPU ${i + 1}`, textSize: 0.36 })
    const frame = [
      kit.block({ parent: library, at: [x, 2, -0.5], size: [2.34, 4, 0.1], color: c.deep }),
      ...[-1, 1].map((s) => kit.block({ parent: library, at: [x + s * 1.12, 2, 0], size: [0.1, 4, 1.05], color: c.base })),
    ]
    // Each family of data is one block, then four volumes once it is shared.
    const names = [t('weights', 'poids'), t('gradients', 'gradients'), t('optimizer', 'optimiseur')]
    const families = BYTES.map((bytes, f) => {
      const h = 7 * bytes * SCALE
      return {
        h,
        text: (b) => `${names[f]}${f < 2 ? ' ' : '\n'}${n(b * bytes)} ${GB}`,
        whole: kit.block({ parent: library, at: [x, h / 2, 0.05], size: [2, h, 0.86], color: HUES[f], face: 'front', text: '', textSize: 0.4 }),
        volumes: [0, 1, 2, 3].map((j) =>
          kit.block({ parent: library, at: [x, h / 8 + (j * h) / 4, 0.05], size: [2, h / 4, 0.86], color: HUES[f], face: 'front', text: '', textSize: 0.34, radius: 0.04 }),
        ),
      }
    })
    const excess = kit.block({ parent: library, at: [x, 4.8, 0.06], size: [2.06, 1.6, 0.92], color: c.alert, face: 'front', text: `+ 32 ${GB}`, textSize: 0.42 })
    const total = kit.label({ parent: library, at: [x, 7 * 16 * SCALE + 0.08, 0.5], anchor: 'bottom', style: 'plain', size: 'l', text: `49 ${GB}` })
    const formula = kit.label({ parent: library, at: [x, 7 * 16 * SCALE + 0.88, 0.5], anchor: 'bottom', style: 'plain', text: '7 × (4+12/4)' })
    return { plinth, frame, families, excess, total, formula }
  })
  const line = kit.path([[-5.35, 4, 0.62], [5.35, 4, 0.62]], { parent: library, color: c.text, width: 0.022 })
  const limit = kit.label({ parent: library, at: [-5.45, 4, 0.62], anchor: 'right', text: `80 ${GB}` })
  const scope = kit.label({ parent: library, at: [1.6, 5.35, 0.62], text: t('needed on each of the 4 GPUs', 'à loger sur chacun des 4 GPU') })
  const reduced = kit.label({ parent: library, at: [-5.45, 2.85, 0.62], anchor: 'right', style: 'plain', size: 's', color: c.muted, text: t('zoomed\nout', 'vue\nréduite') })

  // ---- Step 1. A batch of eight examples, and the average of four gradients. ----
  const pages = Array.from({ length: 8 }, (_, j) =>
    kit.block({ parent: library, at: [(j - 3.5) * 0.68, -0.24, 2.3], size: [0.54, 0.62, 0.08], color: c.text, face: 'front', text: String(j + 1), textSize: 0.38 }),
  )
  const batch = kit.label({ parent: library, at: [0, -0.62, 2.45], anchor: 'top', size: 's', text: t('a batch of 8 examples', 'un lot de 8 exemples') })
  const model = kit.label({ parent: library, at: [0, 4.7, 0.7], text: t('model: 7 billion parameters', 'modèle : 7 milliards de paramètres') })
  const local = [1, 3, 2, 2]
  const slips = X.map((x, i) => kit.token({ parent: library, at: [x, 2.1, 0.7], text: String(local[i]), size: 'l' }))
  const mean = kit.label({ parent: library, at: [0, 4.7, 0.7], text: [t('average: (1 + 3 + 2 + 2) ÷ 4 = ', 'moyenne : (1 + 3 + 2 + 2) ÷ 4 = '), ['2', c.value]] })

  // ---- Step 2. The sum per GPU, and the weights that travel for one layer. ----
  const sum = kit.label({ parent: library, at: [0, 6.1, 0.7], size: 'l', text: `ZeRO 1 : 14 + 14 + 21 = 49 ${GB}` })
  // One layer out of 32 weighs 0.4375 GB. Drawn 20 times larger, it is as wide as a shelf and 0.4375 high.
  const LAYER = 0.4375
  const chips = X.map((x) => kit.block({ parent: library, at: [x, 3, 0.7], size: [0.46, LAYER, 0.5], color: c.weight }))
  const copies = X.map((x) => kit.cells({ parent: library, at: [x, 1.65, 0.2], cols: 4, rows: 1, size: [0.46, LAYER, 0.5], gap: 0.04, color: c.weight }))
  const gathered = kit.label({ parent: library, at: [0, 2.05, 0.9], size: 's', anchor: 'bottom', text: t('temporary copy\n1 layer of 32, zoom × 20', 'copie temporaire\n1 couche sur 32, zoom × 20') })

  // ---- Step 3. The whole computation as a block: matrix columns, layers, positions in the text. ----
  const FAR = 15
  const work = kit.group({ at: [FAR, 0, 0] })
  kit.floor({ parent: work, w: 11, d: 10.4, y: -0.02, at: [0.6, 0.8] })
  const SIZE = 0.62
  const STEP = 0.66
  const APART = 0.52
  const HALF = 1.32
  const cube = kit.cells({ parent: work, at: [0, SIZE / 2, 0], cols: 4, rows: 4, layers: 4, size: [SIZE, SIZE, SIZE], gap: STEP - SIZE, color: c.base })
  const side = (j, open) => (j - 1.5) * (STEP + APART * open)
  const rise = (j, open) => SIZE / 2 + j * (STEP + APART * open)
  const axes = [
    kit.path([[-HALF, 0.06, 1.7], [HALF + 0.2, 0.06, 1.7]], { parent: work, color: c.text, width: 0.035, arrow: true }),
    kit.path([[1.62, 0, HALF], [1.62, 2 * HALF + 0.2, HALF]], { parent: work, color: c.text, width: 0.035, arrow: true }),
    kit.path([[-1.7, 0.06, -HALF - 0.2], [-1.7, 0.06, HALF]], { parent: work, color: c.text, width: 0.035, arrow: true }),
  ]
  const axisLabels = [
    kit.label({ parent: work, at: [0, 0.06, 2.3], anchor: 'top', text: t('matrix columns', 'colonnes des matrices') }),
    kit.label({ parent: work, at: [1.85, HALF, HALF], anchor: 'left', text: t('layers', 'couches') }),
    kit.label({ parent: work, at: [-1.95, 0.06, 0], anchor: 'right', text: t('text', 'texte') }),
  ]
  const owners = X.map((_, i) => kit.label({ parent: work, at: [side(i, 1), 2.8, HALF], anchor: 'bottom', size: 's', text: `GPU ${i + 1}` }))
  const merges = X.map((_, j) =>
    kit.path([[side(0, 1), rise(j, 0), 1.42], [side(3, 1), rise(j, 0), 1.42]], { parent: work, color: c.value, width: 0.05, beads: 4, beadColor: c.text }),
  )
  // The timetable of the pipeline faces the camera. Each row stands at the height of its GPU.
  const upwards = kit.path([[1.62, 0, HALF], [1.62, 4.3, HALF]], { parent: work, color: c.text, width: 0.035, arrow: true })
  const upLabel = kit.label({ parent: work, at: [1.62, 4.55, HALF], anchor: 'bottom', text: t('layers', 'couches') })
  const VIEW = (-32 * Math.PI) / 180
  const table = kit.group({ parent: work, at: [3.25, 0, 3.55], turn: [0, VIEW, 0] })
  const when = (slot) => (slot - 3) * 0.54
  const slots = kit.cells({ parent: table, at: [0, 2, 0], cols: 7, rows: 4, size: [0.48, SIZE, 0.12], gap: 0.06, color: c.deep, plane: 'wall' })
  const runs = Array.from({ length: 16 }, (_, i) => {
    const [gpu, lot] = [i >> 2, i % 4]
    const tile = kit.block({ parent: table, at: [when(gpu + lot), rise(gpu, 1), 0.05], size: [0.48, SIZE, 0.14], color: c.compute, face: 'front', text: String(lot + 1), textSize: 0.42 })
    return { tile, start: gpu + lot }
  })
  const waits = [[1, 3], [5, 0]].map(([slot, gpu]) =>
    kit.label({ parent: table, at: [when(slot), rise(gpu, 1), 0.15], size: 's', style: 'plain', text: t('waiting', 'attente') }),
  )
  // Never shown. The camera uses it to keep the last column in the picture.
  const corner = kit.label({ parent: table, at: [when(6) + 0.2, rise(3, 1) + 0.3, 0], size: 's', text: '' })
  const clock = kit.label({ parent: table, at: [0, -0.12, 0.1], anchor: 'top', text: t('time slot 1 of 7', 'créneau 1 sur 7') })
  const batches = X.map((_, i) => kit.token({ parent: work, at: [0, 0.3, 1.7], text: String(i + 1), size: 'l' }))
  const keys = [0, 1, 2].map((i) =>
    kit.path(
      [[-1.36, 1.6, side(i, 1)], [-2, 1.6, (side(i, 1) + side(i + 1, 1)) / 2], [-1.36, 1.6, side(i + 1, 1)]],
      { parent: work, color: c.value, width: 0.05, smooth: true, beads: 2, beadColor: c.text },
    ),
  )
  const keyLabel = kit.label({ parent: work, at: [-2.1, 0.95, 0], color: c.value, text: t('keys and values', 'clés et valeurs') })

  const batchShot = { on: [[-5.2, -0.6, -0.5, 5.2, 4.9, 2.4], limit, model, batch], yaw: -9, pitch: 13, pad: 0.03 }
  const shelfShot = { on: [[-5.2, -0.6, -0.5, 5.2, 5.7, 0.7], limit, sum], yaw: -7, pitch: 9, pad: 0.04 }
  const roomShot = { on: [[-5.2, -0.6, -0.5, 5.2, 5.1, 0.7], limit], yaw: -7, pitch: 9, pad: 0.04 }
  const cubeShot = { on: [[FAR - 2.1, 0, -1.4, FAR + 2.1, 3, 1.6], axisLabels], yaw: -32, pitch: 24, pad: 0.03 }
  const towerShot = { on: [[FAR - 2.3, 0.2, 1.2, FAR + 1.4, 4.1, 1.4], upLabel, clock, corner], yaw: -32, pitch: 20, pad: 0.03 }
  const textShot = { on: [[FAR - 2.1, 0, -2.1, FAR + 1.4, 3, 2.1], axisLabels[2], keyLabel], yaw: -57, pitch: 22, pad: 0.05 }
  const chartShot = { on: [[-5.2, -0.6, -0.5, 5.2, 5.6, 0.7], limit, scope, shelves.map((s) => [s.total, s.formula])], yaw: 6, pitch: 8, pad: 0.03 }

  const options = () => [Math.round(billions.target), cards.target]
  function compare() {
    const [b, p] = options()
    const levels = [0, 1, 2, 3].map((level) => perCard(level, b, p))
    const first = levels.findIndex((gb) => gb <= LIMIT)
    const size = (level) => `${n(levels[level], 2)} ${GB}`
    kit.goto(2, 4)
    kit.say(
      first === 1
        ? t(
            `What is shared is divided by ${p}. ZeRO 1 needs ${size(1)}: it is the first level that fits in 80 GB.`,
            `Ce qui est partagé est divisé par ${p}. ZeRO 1 demande ${size(1)} : c’est le premier niveau qui tient dans 80 Go.`,
          )
        : t(
            `ZeRO ${first - 1} needs ${size(first - 1)}, too much for 80 GB. ZeRO ${first} goes down to ${size(first)} and fits.`,
            `ZeRO ${first - 1} demande ${size(first - 1)}, trop pour 80 Go. ZeRO ${first} descend à ${size(first)} et tient.`,
          ),
    )
  }

  return {
    steps: [
      {
        title: t('Share the examples', 'Partager les exemples'),
        beats: [
          {
            shot: batchShot,
            say: t(
              'Four GPUs with 80 GB each will train a model of **7 billion parameters**. A batch of eight examples is waiting.',
              'Quatre GPU de 80 Go vont entraîner un modèle de **7 milliards de paramètres**. Un lot de huit exemples les attend.',
            ),
          },
          {
            say: t(
              '**Data parallelism**: each GPU takes two different examples and a full copy of the weights, 14 GB.',
              '**Parallélisme de données** : chaque GPU prend deux exemples différents et une copie des poids, 14 Go.',
            ),
          },
          {
            say: t(
              'Each GPU computes a gradient, the correction to apply. They **average** the four, so all make the same update.',
              'Chaque GPU calcule un gradient, la correction à faire. On prend la **moyenne** des quatre : tous font la même mise à jour.',
            ),
          },
          {
            shot: shelfShot,
            say: t(
              'The optimizer adds 12 bytes per parameter: 84 GB. That makes **112 GB for 80 GB** of room: 32 GB too many on every GPU.',
              'L’optimiseur ajoute 12 octets par paramètre, soit 84 Go. Cela fait **112 Go pour 80 Go** de place : 32 Go de trop sur chaque GPU.',
            ),
          },
        ],
      },
      {
        title: t('Share the training states', 'Partager les états'),
        beats: [
          {
            shot: shelfShot,
            say: t(
              'All four GPUs keep the same 84 GB. Cut this optimizer state into **four volumes** of 21 GB.',
              'Les quatre GPU gardent les mêmes 84 Go. On coupe cet état de l’optimiseur en **quatre volumes** de 21 Go.',
            ),
          },
          {
            say: t(
              '**ZeRO 1**: each GPU keeps one volume and drops the copies. 14 + 14 + 21 = **49 GB**, and it fits.',
              '**ZeRO 1** : chaque GPU garde un seul volume et retire les copies. 14 + 14 + 21 = **49 Go** : ça tient.',
            ),
          },
          {
            shot: roomShot,
            say: t(
              '**ZeRO 2** also shares the gradients: 38.5 GB. **ZeRO 3** shares the weights too: **28 GB** per GPU.',
              '**ZeRO 2** partage aussi les gradients : 38,5 Go. **ZeRO 3** partage aussi les poids : **28 Go** par GPU.',
            ),
          },
          {
            say: t(
              'The price: before each layer, the GPUs gather its weights. For a moment, each one holds a full copy in **temporary memory**.',
              'Le prix : avant chaque couche, les GPU rassemblent ses poids. Un instant, chacun en garde une copie complète en **mémoire temporaire**.',
            ),
          },
        ],
      },
      {
        title: t('Split the computation itself', 'Partager le calcul lui-même'),
        beats: [
          {
            shot: cubeShot,
            say: t(
              'The computation can be split too. Picture a block: matrix **columns**, stacked **layers**, and the **text** in depth.',
              'On peut aussi couper le calcul. Vois-le comme un bloc : les **colonnes** des matrices, les **couches**, et le **texte** en profondeur.',
            ),
          },
          {
            say: t(
              '**Tensor parallelism**: each GPU takes some columns. After each layer, they must combine their results.',
              '**Parallélisme de tenseur** : chaque GPU prend des colonnes. À chaque couche, ils doivent réunir leurs résultats.',
            ),
          },
          {
            shot: towerShot,
            say: t(
              '**Pipeline**: each GPU takes some layers. Small batches climb from one to the next. In red, a GPU waits: a **bubble**.',
              '**Pipeline** : chaque GPU prend des couches. Les petits lots montent d’un étage à l’autre. En rouge, un GPU attend : une **bulle**.',
            ),
          },
          {
            shot: textShot,
            say: t(
              '**Context parallelism**: each GPU takes a stretch of the text. They exchange keys and values for attention.',
              '**Parallélisme de contexte** : chaque GPU prend un morceau du texte. Pour l’attention, ils s’échangent clés et valeurs.',
            ),
          },
          {
            shot: chartShot,
            say: t(
              'Back to our 7 billion parameters. **ZeRO 1 is enough**: 49 GB. Measure its speed before you pay for more exchanges.',
              'Retour à nos 7 milliards de paramètres. **ZeRO 1 suffit** : 49 Go. Mesure sa vitesse avant d’ajouter des échanges.',
            ),
          },
        ],
      },
    ],
    explore: [2, 4, 1],
    hint: t(
      'Move to 13 billion parameters. Predict the first level that fits in 80 GB, then try again with 8 GPUs.',
      'Passe à 13 milliards de paramètres. Prédis le premier niveau qui tient dans 80 Go, puis essaie avec 8 GPU.',
    ),
    buttons: [
      ...[7, 13].map((b) => ({
        label: t(`${b} billion parameters`, `${b} milliards de paramètres`),
        on: () => billions.target === b,
        run() {
          billions.to(b)
          compare()
        },
      })),
      ...[4, 8].map((p) => ({
        label: t(`${p} GPUs`, `${p} GPU`),
        on: () => cards.target === p,
        run() {
          cards.to(p)
          compare()
        },
      })),
    ],
    reset() {
      billions.set(7)
      cards.set(4)
    },
    update,
  }

  function update(k) {
    const away = k(2, 0, 0, 0.1)
    const home = k(2, 4, 0.05, 0.17)
    const chart = k.step === 2 && k.beat >= 1
    library.fade(Math.max(1 - away, home))
    work.fade(k(2, 0, 0.05, 0.17) * (1 - k(2, 4, 0, 0.1)))

    // The final comparison follows the learner's settings. The steps before it keep the lesson's numbers.
    const b = chart ? billions.value : 7
    const p = chart ? cards.value : 4
    const [bAim, pAim] = options()
    const unit = SCALE * Math.min(1, 7 / b)
    const top = LIMIT * unit
    line.move(0, top - 4, 0)
    limit.move(0, top - 4, 0)
    reduced.move(0, top - 4, 0).fade(clamp((b - 7) / 6))
    scope.write(t(`needed on each of the ${pAim} GPUs`, `à loger sur chacun des ${pAim} GPU`)).fade(chart ? k(2, 4, 0.8, 0.9) : 0)
    // A text never sits across the 80 GB line: it moves above it.
    const clear = (at, height) => (at < top && at + height > top ? top + 0.08 : at)
    const best = [0, 1, 2, 3].find((level) => perCard(level, bAim, pAim) <= LIMIT)
    const chosen = k(2, 4, 0.72, 0.84)

    // ---- Fill, then share, each family of data. ----
    const filled = [k(0, 1, 0.5, 0.82), k(0, 2, 0.08, 0.26), k(0, 3, 0.14, 0.56)]
    const cut = [k(1, 2, 0.5, 0.56), k(1, 2, 0.06, 0.12), k(1, 0, 0.24, 0.5)]
    const drop = [k(1, 2, 0.6, 0.8), k(1, 2, 0.16, 0.4), k(1, 1, 0.26, 0.7)]
    const marked = [k(1, 2, 0.54, 0.6), k(1, 2, 0.1, 0.16), k(1, 1, 0.1, 0.24)]
    const lent = k(1, 3, 0.52, 0.76)
    shelves.forEach(({ plinth, frame, families, excess, total: sumLabel, formula }, i) => {
      plinth
        .write(chart ? (i ? `ZeRO ${i}` : t('no ZeRO', 'sans ZeRO')) : `GPU ${i + 1}`)
        .tone(c.base, chart && i !== best ? chosen : 0)
      frame.forEach((part) => part.stretch(top / 4))
      let y = 0
      families.forEach(({ h, whole, volumes, text }, f) => {
        const total = b * BYTES[f] * unit * (chart ? 1 : filled[f])
        const shared = i > 2 - f ? k(2, 4, 0.18 + 0.1 * i, 0.44 + 0.1 * i) : 0
        const share = chart ? shared : drop[f]
        const open = chart ? Math.min(1, shared * 8) : cut[f]
        const mark = chart ? open : marked[f]
        const single = open === 0
        whole.place(whole.rest.position.x, y + h / 2, 0.05).stretch(total / h)
        whole.write(total / h > 0.97 ? text(chart ? bAim : 7) : '').show(single && total > 0.01)
        volumes.forEach((volume, j) => {
          const kept = j === i
          const height = (total / 4) * (kept ? mix(1, 4 / p, share) : 1 - share)
          volume.place(volume.rest.position.x, y + h / 8, 0.05).stretch((height * (1 - 0.05 * open)) / (h / 4))
          // Only the full volumes of the optimizer have room for a text.
          const roomy = f === 2 && height > h / 4 - 0.02
          const name = !chart ? `volume ${j + 1}\n21 ${GB}` : kept && shared === 1 ? `${n((bAim * 12) / pAim)} ${GB}` : ''
          volume.write(roomy ? name : '')
          volume.tone(c.deep, kept ? 0 : 0.75 * mark).show(!single && height > 0.004)
          if (!single) y += height
        })
        if (single) y += total
      })
      const over = y - top
      const need = perCard(i, bAim, pAim)
      excess
        .place(excess.rest.position.x, top + 0.8, 0.06)
        .stretch(over / 1.6)
        .write(over > 1 && (!chart || !i || !k(2, 4, 0.18 + 0.1 * i, 0.44 + 0.1 * i)) ? `+ ${n(over / unit, 0)} ${GB}` : '')
        .fade(over > 0.02 ? (chart ? 1 : k(0, 3, 0.58, 0.7) * (1 - k(1, 0, 0.06, 0.2))) : 0)
      // The assembled layer is copied to every GPU.
      copies[i].place(mix(0, X[i], lent), mix(2.65, y + 0.24, lent), mix(0.7, 0.2, lent)).fade(chart ? 0 : k(1, 3, 0.5, 0.52))
      const ready = chart ? k(2, 4, 0.4 + 0.1 * i, 0.5 + 0.1 * i) : 0
      const how = [`${bAim} × 16`, `${bAim} × (4+12/${pAim})`, `${bAim} × (2+14/${pAim})`, `${bAim} × 16/${pAim}`][i]
      sumLabel
        .write(`${n(need, 2)} ${GB}`, need > LIMIT ? c.alert : c.text)
        .place(X[i], clear(y + 0.08, 0.66), 0.5)
        .fade(ready)
      formula.write(how).place(X[i], clear(clear(y + 0.08, 0.66) + 0.8, 0.5), 0.5).fade(ready)
    })

    // ---- Step 1. Examples spread out, gradients meet and come back as one average. ----
    const weigh = k.step === 0 && k.beat === 0 ? 0 : 1
    model
      .write(weigh && k(0, 1, 0.42, 0.44) > 0.5 ? [[t('weights', 'poids'), c.weight], t(': 7 billion × 2 bytes = 14 GB', ' : 7 milliards × 2 octets = 14 Go')] : model.initial)
      .fade((1 - bump(k.raw(0, 1, 0.36, 0.5), 0.4)) * (1 - k(0, 2, 0, 0.1)))
    batch.fade(k(0, 0, 0.62, 0.78) * (1 - k(0, 1, 0, 0.1)))
    const spread = k(0, 1, 0.12, 0.46)
    pages.forEach((page, j) => {
      const fall = stagger(k(0, 0, 0.15, 0.75), j, 8)
      page
        .place(mix((j - 3.5) * 0.68, X[j >> 1] + (j % 2 ? 0.36 : -0.36), spread), -0.24 + 1.6 * (1 - fall), 2.3)
        .glow(0.5 * bump(k.raw(0, 2, 0, 0.3), 0.3))
        .fade(clamp(fall * 3) * (1 - k(0, 3, 0, 0.1)))
    })
    const meet = k(0, 2, 0.36, 0.52)
    const spreadBack = k(0, 2, 0.68, 0.84)
    slips.forEach((slip, i) => {
      const averaged = spreadBack > 0
      const toCenter = averaged ? 1 - spreadBack : meet
      slip
        .write(averaged ? '2' : String(local[i]))
        .place(mix(X[i], (i - 1.5) * 1.15, toCenter), mix(2.1, averaged ? 4.1 : 4.7, toCenter), 0.7)
        .fade(averaged ? k(0, 2, 0.68, 0.72) * (1 - k(0, 3, 0, 0.1)) : k(0, 2, 0.24, 0.3) * (1 - k(0, 2, 0.54, 0.6)))
    })
    mean.fade(k(0, 2, 0.52, 0.62) * (1 - k(0, 3, 0, 0.1)))

    // ---- Step 2. The sum follows the shelves. ----
    // It leaves before the shelves move, then comes back with the new total.
    const level = k.step === 0 || !k.since(1, 1) || (k.on(1, 1) && k.k < 0.25) ? 0 : !k.since(1, 2) || (k.on(1, 2) && k.k < 0.17) ? 1 : k.on(1, 2) && k.k < 0.62 ? 2 : 3
    const terms = [[14, 14, 84], [14, 14, 21], [14, 3.5, 21], [3.5, 3.5, 21]][level]
    const all = terms.reduce((a, v) => a + v)
    const seenSum = [
      k(0, 3, 0.6, 0.72) * (1 - k(1, 1, 0.14, 0.25)),
      k(1, 1, 0.68, 0.8) * (1 - k(1, 2, 0.08, 0.17)),
      k(1, 2, 0.36, 0.44) * (1 - k(1, 2, 0.55, 0.62)),
      k(1, 2, 0.76, 0.86),
    ][level]
    sum
      .write([
        level ? `ZeRO ${level}${t(':', ' :')} ` : '',
        ...terms.flatMap((v, f) => [[n(v, 1), HUES[f]], f < 2 ? ' + ' : ' = ']),
        [`${n(all, 1)} ${GB}`, all > LIMIT ? c.alert : c.text],
      ])
      .place(0, level ? 4.75 : 6.1, 0.7)
      .fade(chart ? 0 : seenSum)
    const lift = k(1, 3, 0.14, 0.42)
    chips.forEach((chip, i) =>
      chip
        .place(mix(X[i], (i - 1.5) * 0.5, lift), mix(0.2, 2.65, lift), 0.7)
        .fade(k(1, 3, 0.08, 0.14) * (1 - k(1, 3, 0.52, 0.54)))
        .glow(0.3),
    )
    gathered.place(0, mix(2.95, 2.25, lent), 0.9).fade(chart ? 0 : k(1, 3, 0.4, 0.5))

    // ---- Step 3. One block of work, three ways to cut it. ----
    const wide = k(2, 1, 0.1, 0.3) * (1 - k(2, 2, 0, 0.16))
    const tall = k(2, 2, 0.12, 0.34) * (1 - k(2, 3, 0, 0.18))
    const deep = k(2, 3, 0.14, 0.4)
    const sweep = [k.raw(2, 0, 0.16, 0.42), k.raw(2, 0, 0.4, 0.66), k.raw(2, 0, 0.64, 0.9)]
    const slot = k.raw(2, 2, 0.28, 0.9) * 6.5
    const now = Math.floor(slot)
    const layerDone = (j) => k(2, 1, 0.3 + j * 0.15, 0.36 + j * 0.15)
    for (let layer = 0; layer < 4; layer++)
      for (let row = 0; row < 4; row++)
        for (let col = 0; col < 4; col++) {
          const at = [col, layer, row]
          let color = c.compute
          let amount = 1
          if (k.on(2, 0)) {
            const lit = sweep.map((s, axis) => 0.85 * bump(clamp(s * 1.9 - at[axis] * 0.3), 0.35))
            amount = Math.max(...lit, 0.3 * k(2, 0, 0.8, 0.95))
          } else if (k.on(2, 1)) amount = Math.max(0.3, layerDone(layer))
          else if (k.on(2, 2)) {
            const busy = now - layer >= 0 && now - layer < 4
            const calm = mix(1, 0.3, k(2, 2, 0, 0.16))
            const begun = k(2, 2, 0.24, 0.3)
            if (busy) amount = mix(calm, 1, begun)
            else [color, amount] = begun < 0.3 ? [c.compute, calm * (1 - begun / 0.3)] : [c.alert, (0.8 * (begun - 0.3)) / 0.7]
          } else if (k.on(2, 3) && layer < 3) {
            // The GPUs that were waiting at the end of the pipeline get back to work.
            const back = k(2, 3, 0, 0.2)
            ;[color, amount] = back < 0.45 ? [c.alert, 0.8 * (1 - back / 0.45)] : [c.compute, (back - 0.45) / 0.55]
          }
          cube.set(cube.index(col, row, layer), {
            offset: [(col - 1.5) * APART * wide, layer * APART * tall, (row - 1.5) * APART * deep],
            color,
            amount,
          })
        }
    // One axis stays per cut. Everything that belongs to a cut leaves before the next one opens.
    const cutting = k.step === 2 ? Math.min(k.beat, 3) : 0
    const arrive = k(2, cutting, 0, 0.12)
    const leave = 1 - k(2, cutting, 0, 0.09)
    axes.forEach((axis, i) => {
      const own = i + 1 === cutting && cutting !== 2
      const before = (i === cutting - 2 && cutting !== 3) || cutting === 1
      const shown = cutting === 0 ? 1 : own ? (cutting === 1 ? 1 : arrive) : before ? 1 - arrive : 0
      axis.draw(k(2, 0, 0.14 + i * 0.24, 0.3 + i * 0.24)).fade(shown)
      axisLabels[i].fade(shown * k(2, 0, 0.2 + i * 0.24, 0.32 + i * 0.24))
    })
    const seen = leave > 0 ? cutting - 1 : cutting
    owners.forEach((owner, i) => {
      if (seen === 2) owner.place(-1.75, rise(i, tall), HALF)
      else if (seen === 3) owner.place(-HALF, 2 * HALF + 0.16, side(i, deep))
      else owner.place(side(i, wide), 2 * HALF + 0.16, HALF)
      owner.fade(seen < 1 ? 0 : seen < cutting ? leave : [0, wide, tall, deep][seen])
    })
    merges.forEach((path, j) => {
      const drawn = k(2, 1, 0.36 + j * 0.15, 0.44 + j * 0.15)
      path.draw(drawn).fade(1 - k(2, 2, 0, 0.09)).flow(k.seconds * 0.4, drawn > 0.99 ? 1 : 0)
    })
    const ended = 1 - k(2, 3, 0, 0.09)
    clock.write(t(`time slot ${now + 1} of 7`, `créneau ${now + 1} sur 7`)).fade(k(2, 2, 0.2, 0.28) * ended)
    upwards.draw(k(2, 2, 0.1, 0.3)).fade(k(2, 2, 0.08, 0.12) * ended)
    corner.fade(0)
    upLabel.fade(k(2, 2, 0.24, 0.32) * ended)
    table.fade(k(2, 2, 0.16, 0.26) * ended)
    // One column per time slot. It fills when the slot begins, and stays.
    const reached = (column) => clamp((slot - column) * 6 + (column ? 0 : 1)) * k(2, 2, 0.24, 0.3)
    for (let i = 0; i < 28; i++) {
      const [column, gpu] = [i % 7, 3 - Math.floor(i / 7)]
      slots.set(i, { offset: [0, rise(gpu, 1) - slots.home(i).y, 0], color: c.alert, amount: 0.85 * reached(column) })
    }
    runs.forEach(({ tile, start }) => tile.fade(reached(start)))
    waits.forEach((label, i) => label.fade(reached(i ? 6 : 2)))
    batches.forEach((token, i) => {
      const stage = slot - i
      const seat = Math.floor(stage)
      const moveUp = clamp((stage - seat) * 4 - 3)
      const level = clamp(seat + moveUp, 0, 3.6)
      const present = seat >= 4 ? 0 : seat === 3 ? 1 - moveUp : 1
      token.place(0, rise(level, tall), 1.75).fade(clamp(stage * 6) * present * ended)
    })
    keys.forEach((path, i) => path.draw(k(2, 3, 0.42 + i * 0.1, 0.54 + i * 0.1)).flow(k.seconds * 0.5, k(2, 3, 0.68, 0.78)))
    keyLabel.fade(k(2, 3, 0.62, 0.74))
  }
}

// A reading room: 32 readers are query heads, a book is one KV head (a page K, a page V, 512 bytes).
// Sharing books and thinning them takes one token from 16,384 to 2,048 bytes per layer.
export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, ease, stagger, bump } = kit
  const ramp = (x, a, b) => ease((x - a) / (b - a))
  const bytes = (v) => n(v) + t(' bytes', ' octets')
  const colon = t(': ', ' : ')
  // The learner chooses how many readers share a book, and the bits per number.
  const level = kit.smooth(1)
  const bits = kit.smooth(8)
  const names = ['MHA', 'GQA', 'MQA']
  const counts = [32, 8, 1]

  // Eight desks in two rows, four readers behind each desk. Desk 5 is the one we visit.
  const near = 5
  const TOP = 0.34
  const desk = (d) => [(d % 4) * 3.04 - 4.56, TOP, d < 4 ? -1.1 : 1.5]
  const seat = (d, s) => [desk(d)[0] + (s - 1.5) * 0.7, TOP, desk(d)[2]]
  const center = [0, 1.15, 0.15]
  // Readers sit this far behind the middle of their desk.
  const BACK = 0.88
  const all = Array.from({ length: 32 }, (_, i) => [i >> 2, i & 3])
  const [nx, , nz] = desk(near)

  const ground = kit.floor({ w: 12.9, d: 4.7, at: [0, -0.15] })
  const wall = kit.wall({ w: 12.9, h: 5.2, z: -2.5, at: [0, 2.6] })
  const desks = Array.from({ length: 8 }, (_, d) => {
    const [x, , z] = desk(d)
    return kit.block({ at: [x, TOP / 2, z], size: [2.86, TOP, 0.84], color: c.base })
  })
  const people = (size) => kit.cells({ cols: 32, rows: 1, size, color: c.compute, radius: 0.12 })
  const bodies = people([0.44, 0.8, 0.3])
  const faces = people([0.32, 0.32, 0.3])
  const asks = [0, 1, 2, 3].map((s) => {
    const [x, , z] = seat(near, s)
    return kit.block({ at: [x, 0.66, z - BACK + 0.18], size: [0.46, 0.36, 0.06], color: c.compute, face: 'front', text: 'Q' + (s + 1), textSize: 0.27 })
  })

  // Books: a dark cover and two open pages. The desk we visit has letters on them, the others are plain.
  const THICK = 0.18
  const COVER = 0.04
  const page = (color) => kit.cells({ cols: 32, rows: 1, size: [0.28, THICK, 0.54], color, radius: 0.03 })
  const pages = [page(c.memory), page(c.value)]
  const covers = kit.cells({ cols: 32, rows: 1, size: [0.66, COVER, 0.62], color: c.deep, radius: 0.02 })
  const book = (at) => {
    const group = kit.group({ at })
    kit.block({ parent: group, at: [0, COVER / 2, 0], size: [0.66, COVER, 0.62], color: c.deep })
    const sides = ['K', 'V'].map((text, j) =>
      kit.block({ parent: group, at: [(j - 0.5) * 0.3, COVER + THICK / 2, 0], turn: [0, 0, j ? -0.1 : 0.1], size: [0.28, THICK, 0.54], color: j ? c.value : c.memory, text, textSize: 0.24 }),
    )
    return Object.assign(group, { sides })
  }
  const books = [0, 1, 2, 3].map((s) => book(seat(near, s)))
  const lectern = kit.block({ at: [0, center[1] / 2, center[2]], size: [1.7, center[1], 0.76], color: c.base })

  // A thin line says who reads which book. In the room, one line stands for the four readers of a desk.
  const looks = asks.map((_, s) => {
    const x = seat(near, s)[0]
    const side = s < 2 ? -1 : 1
    return kit.path([[x, 0.46, nz - BACK + 0.22], [nx + side * (s % 3 ? 0.17 : 0.36), 0.42, nz - (s % 3 ? 0.31 : 0.1)]], { color: c.text, width: 0.018 })
  })
  const line = (d, out) => {
    const [x, , z] = desk(d)
    const ends = [[x, 1.3, z - BACK], [x > 0 ? 0.36 : -0.36, center[1] + 0.2, center[2] + (d < 4 ? -0.12 : 0.12)]]
    return kit.path(out ? ends.reverse() : ends, { color: out ? c.weight : c.compute, width: 0.028 })
  }
  const sight = Array.from({ length: 8 }, (_, d) => line(d, false))
  const rebuilt = Array.from({ length: 8 }, (_, d) => line(d, true))

  // The same book, enlarged beside the desk: 128 numbers per page, and two layers because a number takes two bytes.
  const PITCH = 0.135
  const numbers = (cols, options) => kit.cells({ cols, rows: 16, layers: 2, plane: 'wall', size: [0.112, 0.112, 0.17], gap: PITCH - 0.112, radius: 0.02, ...options })
  const stage = [1.75, 1.36, 1.5]
  const big = kit.group({ at: stage })
  kit.block({ parent: big, at: [0, 0, -0.16], size: [2.6, 2.4, 0.08], color: c.deep })
  const bigPages = [c.memory, c.value].map((color, j) => numbers(8, { parent: big, at: [(j - 0.5) * 1.24, 0, 0], color }))
  const heads = ['K', 'V'].map((name, j) =>
    kit.label({ parent: big, at: [(j - 0.5) * 1.24, 1.24, 0], anchor: 'bottom', style: 'plain', color: j ? c.value : c.memory, text: `${name}${colon}128` }),
  )
  const weigh = (size) => t(`2 pages × 128 numbers\n× ${size} byte${size > 1 ? 's' : ''} = ${256 * size} bytes`, `2 pages × 128 nombres\n× ${size} octet${size > 1 ? 's' : ''} = ${256 * size} octets`)
  const weight = kit.label({ at: [stage[0], 3.02, stage[2]], anchor: 'bottom', text: weigh(2), color: c.memory })
  const split = kit.label({
    at: [nx, 1.6, nz - BACK],
    anchor: 'bottom',
    color: c.memory,
    text: t(`32 heads ÷ 4 = 8 books\n8 × 512 = ${bytes(4096)}`, `32 têtes ÷ 4 = 8 livres\n8 × 512 = ${bytes(4096)}`),
  })

  // MLA, on a bench in front of the wall: a learned matrix turns the token into one short summary.
  const HEIGHT = 1.85
  const bench = kit.group({ at: [0.2, 0, 0.4] })
  const token = (options) => kit.block({ parent: bench, at: [-4.25, HEIGHT, 0], size: [1.3, 0.76, 0.4], color: c.value, face: 'front', text: 'token', textSize: 0.36, ...options })
  const source = token()
  const input = token()
  const matrix = kit.block({ parent: bench, at: [-2.2, HEIGHT, 0], size: [1.7, 2.3, 0.8], color: c.weight, face: 'front', text: t('learned\nmatrix', 'matrice\napprise'), textSize: 0.34 })
  const gist = numbers(32, { parent: bench, at: [1.12, HEIGHT, 0], color: c.memory })
  const spot = numbers(4, { parent: bench, at: [4.0, HEIGHT, 0], color: c.memory })
  const notes = [
    kit.label({ parent: bench, at: [0.4, HEIGHT - 1.2, 0], anchor: 'top', text: t('summary of K and V\n512 numbers', 'résumé de K et V\n512 nombres') }),
    kit.label({ parent: bench, at: [4.0, HEIGHT - 1.2, 0], anchor: 'top', text: t('position\n64 numbers', 'position\n64 nombres') }),
    kit.label({ parent: bench, at: [1.7, HEIGHT + 1.3, 0], anchor: 'bottom', size: 'l', color: c.memory, text: t(`(512 + 64) × 2 bytes = ${bytes(1152)}`, `(512 + 64) × 2 octets = ${bytes(1152)}`) }),
  ]
  // The same summary at the scale of the room, next to a book it is 2.25 times as wide.
  const summary = kit.block({ at: [-0.1, center[1] + THICK / 2, center[2]], size: [1.16, THICK, 0.54], color: c.memory })
  const place = kit.block({ at: [0.59, center[1] + THICK / 2, center[2]], size: [0.145, THICK, 0.54], color: c.memory })

  // The wall keeps the score, in bytes for one token and one layer.
  const base = 1.75
  const tall = 2.25
  const Z = -2.25
  const chart = kit.group()
  const score = [
    ['MHA', 16384],
    ['GQA', 4096],
    ['MQA', 512],
    ['MLA', 1152],
    ['GQA 8 bits', 2048],
  ].map(([name, value], i) => {
    const x = (i - 2) * 2.48
    const color = c.memory
    return {
      value,
      bar: kit.block({ parent: chart, at: [x, base + tall / 2, Z], size: [1.5, tall, 0.4], color }),
      name: kit.block({ parent: chart, at: [x, base - 0.27, Z], size: [2.34, 0.48, 0.3], color: c.base, face: 'front', text: name, textSize: 0.38 }),
      label: kit.label({ parent: chart, at: [x, base, Z - 0.2], anchor: 'bottom', style: 'plain', text: n(value), color }),
      x,
    }
  })
  const headline = kit.block({ parent: chart, at: [0, 4.82, Z], size: [12.5, 0.62, 0.2], color: c.deep, face: 'front', text: '', textSize: 0.44 })
  const unit = kit.label({ parent: chart, at: [-3.9, 4.2, Z], anchor: 'left', style: 'plain', size: 's', color: c.muted, text: t('bytes for 1 token, 1 layer', 'octets pour 1 token, 1 couche') })
  const ratio = kit.label({ parent: chart, at: [score[4].x, 0, Z - 0.2], anchor: 'bottom', size: 's', color: c.compute, text: '÷ 8' })

  // Quantization: two rulers with 16 levels, and four numbers to round.
  const L = 4.1
  const at = (value, max) => -L + (2 * L * value) / max
  const rulers = [
    [100, 3.02, '6,67', '6.67', c.alert],
    [1, 1.3, '0,067', '0.067', c.compute],
  ].map(([max, y, fr, en, color]) => {
    const group = kit.group({ at: [0, y, Z] })
    kit.block({ parent: group, size: [2 * L + 0.2, 0.08, 0.14], color: c.metal })
    const pegs = kit.cells({ parent: group, at: [0, 0.1, 0.04], cols: 16, rows: 1, size: [0.12, 0.34, 0.18], gap: (2 * L) / 15 - 0.12, color: c.metal })
    const ends = [0, max].map((v) => kit.label({ parent: group, at: [at(v, max), -0.12, 0.1], anchor: 'top', style: 'plain', text: n(v) }))
    const gap = kit.label({ parent: group, at: [0, -0.12, 0.1], anchor: 'top', style: 'plain', text: [t('16 levels, one step = ', '16 niveaux, un cran = '), [t(en, fr), color]] })
    return { group, pegs, ends, gap, y }
  })
  const samples = [0.2, 0.4, 0.8, 100]
  const chips = samples.map((value, i) =>
    kit.block({ at: [i < 3 ? -2.6 + i * 1.9 : L, 4.5, Z + 0.15], size: [1.58, 0.52, 0.26], color: c.value, face: 'front', text: n(value), textSize: 0.36 }),
  )

  // Another way to remember: a pile that grows, or a notebook of fixed size.
  const STEP = 0.27
  const pile = [0, 1].map((j) =>
    kit.cells({ at: [-2.4 + (j - 0.5) * 0.92, (STEP - 0.04) / 2, 0.4], cols: 1, rows: 1, layers: 8, size: [0.9, STEP - 0.04, 1.2], gap: 0.04, color: j ? c.value : c.memory }),
  )
  const notebook = kit.block({ at: [2.4, 0.13, 0.4], size: [1.84, 0.26, 1.2], color: c.memory })
  const rows = kit.cells({ at: [2.4, 0.3, 0.4], cols: 6, rows: 4, size: [0.22, 0.08, 0.2], gap: 0.06, color: c.memory })
  const rain = [-2.4, 2.4].map((x) => kit.cells({ at: [x, 0, 0.4], cols: 1, rows: 1, layers: 8, size: [0.5, 0.3, 0.3], gap: 0, color: c.value }))
  const captions = [-2.4, 2.4].map((x, i) =>
    kit.label({ at: [x, 2.75, 0.4], text: i ? t('SSM: fixed size', 'SSM : taille fixe') : t('KV cache: 8 entries', 'cache KV : 8 entrées'), color: i ? c.compute : c.alert }),
  )
  const read = [-2.4, 2.4].map((x) => kit.label({ at: [x, -0.05, 1.3], anchor: 'top', text: t('8 tokens read', '8 tokens lus') }))

  const table = [nx - 1.5, 0, nz - 1, nx + 1.5, 1.2, nz + 0.45]
  const close = { on: [table], yaw: -8, pitch: 30, pad: 0.04 }
  const enlarge = { on: [table, big, weight], yaw: -10, pitch: 16, pad: 0.03 }
  const group = { on: [table, split], yaw: -8, pitch: 34, pad: 0.03 }
  const room = { on: [ground, wall], yaw: -4, pitch: 26, pad: -0.03 }
  const work = { on: [source, matrix, gist, spot, notes], yaw: -10, pitch: 9, pad: 0.03 }
  const board = { on: [[-5.05, 0.7, Z, 5.05, 4.8, Z + 0.2]], yaw: 0, pitch: 4, pad: 0.03 }
  const single = { on: [pile, captions[0], read[0]], yaw: -10, pitch: 16 }
  const compare = { on: [pile, notebook, captions, read], yaw: -10, pitch: 16 }

  return {
    steps: [
      {
        title: t('Share the books', 'Partager les livres'),
        beats: [
          {
            shot: close,
            say: t(
              'Four attention **heads**, four questions **Q**. Each gets its own book: a page of keys **K**, a page of values **V**.',
              'Quatre **têtes** d’attention, quatre questions **Q**. Chacune a son livre : une page de clés **K**, une page de valeurs **V**.',
            ),
          },
          {
            shot: enlarge,
            say: t(
              'A page holds 128 numbers of 2 bytes. With its two pages, one book weighs **512 bytes**.',
              'Une page contient 128 nombres de 2 octets. Avec ses deux pages, un livre pèse **512 octets**.',
            ),
          },
          {
            shot: room,
            say: t(
              'In classic attention, **MHA**, 32 heads need 32 books. One token takes **16,384 bytes** in each layer.',
              'Dans l’attention classique, **MHA**, 32 têtes ont besoin de 32 livres. Un token occupe **16 384 octets** dans chaque couche.',
            ),
          },
          {
            shot: group,
            say: t(
              'With **GQA**, four heads share one book and keep their own questions. Eight books are enough: **4,096 bytes**.',
              'Avec **GQA**, quatre têtes partagent un livre et gardent chacune leur question. Huit livres suffisent : **4 096 octets**.',
            ),
          },
          {
            shot: room,
            say: t(
              'With **MQA**, all 32 heads read one book: **512 bytes**. With a single source, check the quality of the answers.',
              'Avec **MQA**, les 32 têtes lisent un seul livre : **512 octets**. Avec une source unique, vérifie la qualité des réponses.',
            ),
          },
        ],
      },
      {
        title: t('Keep a summary', 'Garder un résumé'),
        beats: [
          {
            shot: work,
            say: t(
              'Another idea, **MLA**: a learned matrix sums up the token in one shorter row of numbers, shared by K and V.',
              'Autre idée, **MLA** : une matrice apprise résume le token en une suite de nombres plus courte, commune à K et à V.',
            ),
          },
          {
            say: t(
              'Here the summary has 512 numbers, plus 64 for the position. At 2 bytes each: **1,152 bytes**.',
              'Ici, le résumé compte 512 nombres, plus 64 pour la position. À 2 octets chacun : **1 152 octets**.',
            ),
          },
          {
            shot: room,
            say: t(
              'To read, other learned matrices draw from it what each head needs. Only the **summary** stays in memory.',
              'Pour lire, d’autres matrices apprises en tirent ce qu’il faut à chaque tête. Seul le **résumé** reste en mémoire.',
            ),
          },
        ],
      },
      {
        title: t('Write each number with fewer bits', 'Écrire chaque nombre avec moins de bits'),
        beats: [
          {
            shot: enlarge,
            say: t(
              'Another lever: write each number in **8 bits**, one byte, instead of 16. The shared book gets half as thick: **256 bytes**.',
              'Autre levier : écrire chaque nombre sur **8 bits**, soit un octet, au lieu de 16. Le livre partagé devient deux fois plus mince : **256 octets**.',
            ),
          },
          {
            shot: board,
            say: t(
              'Beware of **outliers**. With 16 levels from 0 to 100, one step is 6.67, so 0.2, 0.4 and 0.8 all become 0.',
              'Attention aux **valeurs extrêmes**. Avec 16 niveaux de 0 à 100, un cran vaut 6,67. Les nombres 0,2 ; 0,4 et 0,8 deviennent tous 0.',
            ),
          },
          {
            say: t(
              'Give small values **their own scale**, from 0 to 1. One step is now 0.067, and the three numbers differ again.',
              'Donne aux petites valeurs **leur propre échelle**, de 0 à 1. Un cran vaut 0,067 et les trois nombres redeviennent différents.',
            ),
          },
        ],
      },
      {
        title: t('Change how history is kept', 'Changer la manière de mémoriser'),
        beats: [
          {
            shot: single,
            say: t(
              'Every cache so far still grows: each token read adds its own keys and values. **The pile follows the text**.',
              'Tous ces caches grandissent encore : chaque token lu ajoute ses clés et ses valeurs. **La pile suit le texte**.',
            ),
          },
          {
            shot: compare,
            say: t(
              'An **SSM** keeps a notebook of fixed size and rewrites it at each token. Test what this summary can still recover.',
              'Un **SSM** garde un carnet de taille fixe et le réécrit à chaque token. Teste ce que ce résumé permet de retrouver.',
            ),
          },
          {
            shot: room,
            say: t(
              'Back to the cache: four times fewer books, then half as thick. From 16,384 bytes to 4,096, then **2,048**: eight times less.',
              'Retour au cache : quatre fois moins de livres, puis deux fois plus minces. De 16 384 octets à 4 096, puis **2 048** : huit fois moins.',
            ),
          },
        ],
      },
    ],
    explore: [3, 2, 1],
    hint: t(
      'Change the number of readers per book, then the bits. Which setting gives the smallest cache, and what does it give up?',
      'Change le nombre de lecteurs par livre, puis les bits. Quel réglage donne le cache le plus petit, et que perd-il ?',
    ),
    buttons: [
      ...[
        [0, t('1 reader per book (MHA)', '1 lecteur par livre (MHA)')],
        [1, t('4 readers per book (GQA)', '4 lecteurs par livre (GQA)')],
        [2, t('32 readers per book (MQA)', '32 lecteurs par livre (MQA)')],
      ].map(([value, label]) => ({
        label,
        on: () => level.target === value,
        run() {
          kit.goto(3, 2)
          level.to(value)
          tell()
        },
      })),
      {
        label: t('16 bits per number', '16 bits par nombre'),
        on: () => bits.target === 16,
        run() {
          kit.goto(3, 2)
          bits.to(bits.target === 16 ? 8 : 16)
          tell(true)
        },
      },
    ],
    reset() {
      level.set(1)
      bits.set(8)
    },
    update,
  }

  function tell(precision) {
    const count = counts[level.target]
    const size = bits.target * 32
    const total = `${count} × ${size} = ${bytes(count * size)}`
    if (precision)
      return kit.say(
        bits.target === 16
          ? t(`Two bytes per number: ${total}. Twice as much as with 8 bits, and finer rounding.`, `Deux octets par nombre : ${total}. C’est deux fois plus qu’avec 8 bits, avec un arrondi plus fin.`)
          : t(`One byte per number: ${total}. Half as much as with 16 bits, and coarser rounding.`, `Un octet par nombre : ${total}. C’est deux fois moins qu’avec 16 bits, avec un arrondi plus grossier.`),
      )
    kit.say(
      [
        t(`Each head has its own book: ${total}. The largest of the three choices, with the most varied sources.`, `Chaque tête a son livre : ${total}. C’est le plus gros des trois partages, avec les sources les plus variées.`),
        t(`Four heads share a book: ${total}. Four times less than MHA at the same precision.`, `Quatre têtes partagent un livre : ${total}. C’est quatre fois moins que MHA à précision égale.`),
        t(`One book for all 32 heads: ${total}. The smallest of the three, but every head depends on the same source.`, `Un livre pour les 32 têtes : ${total}. C’est le plus petit des trois, mais toutes les têtes dépendent de la même source.`),
      ][level.target],
    )
  }

  function update(k) {
    const last = k.on(3, 2)
    // The room leaves during the MLA bench, the rulers and the piles.
    const inside = 1 - clamp(k(2, 1, 0, 0.1) - k(3, 2, 0, 0.12))
    const lab = k.step === 1 ? k(1, 0, 0, 0.12) * (1 - k(1, 2, 0, 0.12)) : 0
    const here = inside * (1 - lab)
    // One desk alone when we look closely, all eight otherwise.
    const opened = k.step === 0 ? k(0, 2, 0.05, 0.4) : k.step === 2 ? 1 - k(2, 0, 0, 0.14) : 1
    const present = (d) => (d === near ? 1 : stagger(opened, d, 8, 0.7))

    // Readers stand up from the floor, so a head never floats above a missing body.
    ;[ground, wall].forEach((item) => item.fade(1))
    desks.forEach((item, d) => item.fade(here * present(d)))
    const beside = k.on(0, 3) ? k(0, 3, 0, 0.15) : k.on(0, 4) ? 1 - k(0, 4, 0, 0.15) : 0
    const quiet = 0.45 * (k.step === 0 ? opened * (1 - beside) : k.step === 2 ? 1 - k(2, 0, 0, 0.15) : 1)
    ;[bodies, faces].forEach((cells, j) => {
      cells.fade(here).dim(quiet)
      all.forEach(([d, s], i) => {
        const [x, , z] = seat(d, s)
        const home = cells.home(i)
        const scale = present(d)
        cells.set(i, { offset: [x - home.x, (j ? 0.98 : 0.4) * scale - home.y, z - BACK - home.z], scale, color: c.deep, amount: d === near ? 0 : 0.85 * beside })
      })
    })
    const reading = (k.step === 0 && k.beat !== 2 && !(k.beat === 4 && k.k > 0.15)) || k.on(2, 0)
    asks.forEach((item) => item.fade(reading ? here : 0))

    // Where the books are: 0 = one per reader, 1 = one per desk, 2 = one for the room.
    // The last picture replays the whole calculation: join the books, then make them thinner.
    const swap = k.on(2, 0) ? k.raw(2, 0, 0, 0.16) * 2 : 2
    const shared = last ? level.value * k(3, 2, 0.24, 0.48) : k.step === 0 ? k(0, 3, 0.18, 0.55) + k(0, 4, 0.3, 0.62) : k.step === 1 ? (k.beat < 2 ? 2 : 0) : swap < 1 ? 0 : 1
    const thick = last ? mix(1, bits.value / 16, k(3, 2, 0.58, 0.8)) : k.step === 2 ? mix(1, 0.5, k(2, 0, 0.56, 0.82)) : 1
    // MLA rebuilds K and V while reading. They are pale because nobody stores them.
    const ghost = 0.4 * k(1, 2, 0.48, 0.75)
    const presence = k.step === 1 ? (k.beat === 2 ? ghost : k.beat === 0 ? here : 0) : k.on(2, 0) ? (swap < 1 ? 0.4 * (1 - swap) : swap - 1) : here
    // The books nobody needs any more leave first. The one that stays then slides to the middle.
    const u = clamp(shared)
    const v = clamp(shared - 1)
    const spotOf = (d, s) => {
      const slide = ramp(u, 0.5, 1)
      const fly = ramp(v, 0.4, 1)
      const [x, y, z] = seat(d, s).map((p, i) => mix(mix(p, desk(d)[i], slide), center[i], fly))
      const leaving = s === 1 ? (d === near ? 0 : ramp(v, 0, 0.5)) : ramp(u, 0, 0.6)
      return [x, y + 0.35 * leaving + 0.6 * (4 * fly * (1 - fly)), z]
    }
    const visible = (d, s) => {
      const alone = s === 1 ? 1 : 1 - stagger(clamp(u / 0.6), s ? s - 1 : 0, 3, 0.5)
      const unique = d === near && s === 1 ? 1 : 1 - stagger(clamp(v / 0.5), d, 8, 0.6)
      return present(d) * alone * unique
    }
    ;[...pages, covers].forEach((cells, j) => {
      const cover = j === 2
      cells.fade(presence)
      if (beside) cells.dim(0.6 * beside)
      all.forEach(([d, s], i) => {
        const [x, y, z] = spotOf(d, s)
        const home = cells.home(i)
        cells.set(i, {
          offset: [x + (cover ? 0 : (j - 0.5) * 0.3) - home.x, y + (cover ? COVER / 2 : COVER + THICK / 2) - home.y, z - home.z],
          scale: d === near ? 0 : visible(d, s),
          stretch: cover ? 1 : thick,
        })
      })
    })
    books.forEach((group, s) => {
      const arrive = stagger(k(0, 0, 0.2, 0.85), s, 4, 0.3)
      const [x, y, z] = spotOf(near, s)
      group
        .place(x, y + 0.7 * (1 - arrive), z + 0.4 * (1 - arrive))
        .size(Math.max(visible(near, s), 0.001))
        .fade(presence * ramp(arrive, 0, 0.3))
      group.sides.forEach((side, j) => side.stretch(thick).write(reading ? 'KV'[j] : ''))
    })
    lectern.fade(here * (last ? ramp(shared, 1.05, 1.5) : k.step === 0 ? k(0, 4, 0.1, 0.26) : k.step === 1 ? 1 : 1 - k(2, 0, 0, 0.12)))
    looks.forEach((path, s) => path.draw(stagger(k(0, 3, 0.52, 0.8), s, 4, 0.6)).fade(k.on(0, 3) ? 1 : k.on(0, 4) ? 1 - k(0, 4, 0, 0.12) : 0))
    split.fade(k.on(0, 3) ? k(0, 3, 0.62, 0.78) : k.on(0, 4) ? 1 - k(0, 4, 0, 0.08) : 0)
    sight.forEach((path) => {
      const on = last ? ramp(shared, 1.8, 2) : k.step === 0 ? k(0, 4, 0.6, 0.82) : k.on(1, 0) ? 1 : 0
      path.fade(on * here).draw(on)
    })
    rebuilt.forEach((path, d) => {
      const send = k.on(1, 2) ? stagger(k(1, 2, 0.28, 0.62), d, 8, 0.7) : k.on(2, 0) ? 1 : 0
      path.draw(send).fade(k.on(2, 0) ? 1 - k(2, 0, 0, 0.1) : send ? 1 : 0)
    })

    // The enlarged book grows out of the book on the desk.
    const show = k.on(0, 1) ? k(0, 1, 0.06, 0.42) : k.on(0, 2) ? 1 - k(0, 2, 0, 0.08) : k.on(2, 0) ? k(2, 0, 0.14, 0.46) : k.on(2, 1) ? 1 - k(2, 1, 0, 0.08) : 0
    const from = k.step === 0 ? seat(near, 3) : desk(near)
    const grow = k.on(0, 2) || k.on(2, 1) ? 1 : show
    big.place(...stage.map((v, i) => mix(from[i] + (i === 1 ? 0.2 : 0), v, grow))).size(mix(0.22, 1, grow)).fade(k.on(0, 2) || k.on(2, 1) ? show : ramp(show, 0, 0.2))
    const lit = k.step === 0 ? k(0, 1, 0.4, 0.68) : 1
    const lost = k(2, 0, 0.56, 0.82)
    bigPages.forEach((cells, j) => {
      for (let i = 0; i < cells.count; i++) {
        const row = Math.floor((i % 128) / 8)
        const on = stagger(lit, row, 16, 0.5)
        // The second byte of each number leaves, one row after the other.
        const gone = i >= 128 ? stagger(lost, row, 16, 0.4) : 0
        cells.set(i, { color: gone ? c.alert : c.base, amount: gone ? Math.min(1, gone * 5) : 0.65 * (1 - on), offset: [0, 0.1 * gone, 0.9 * gone], scale: 1 - ramp(gone, 0.45, 1) })
      }
    })
    heads.forEach((label) => label.fade((k.step === 0 ? k(0, 1, 0.4, 0.54) : k(2, 0, 0.36, 0.46)) * show))
    weight.write(weigh(k.step === 2 && lost > 0.6 ? 1 : 2)).fade((k.step === 0 ? k(0, 1, 0.64, 0.78) : k(2, 0, 0.36, 0.48)) * show)
    if (k.on(0, 1) || k.on(2, 0)) {
      const model = k.step === 0 ? books[3] : books[1]
      model.sides.forEach((side) => side.glow(0.6 * bump(clamp(show), 0.25)))
      kit.focus(0.5 * show, ground, wall, big, weight, model, desks[near])
    }
    if (k.on(0, 3)) kit.focus(0.35 * beside, ground, wall, desks[near], asks, books, looks, split, bodies, faces, pages, covers)

    // MLA. The token goes through the matrix, and its summary comes out column by column.
    bench.fade(lab)
    source.dim(0.55 * k(1, 0, 0.3, 0.42))
    const slide = k(1, 0, 0.14, 0.36)
    input.move(2.05 * slide, 0, 0.02).fade(1 - ramp(slide, 0.7, 1))
    matrix.glow(0.8 * bump(k.raw(1, 0, 0.26, 0.86), 0.2))
    const stream = k(1, 0, 0.34, 0.93)
    for (let i = 0; i < gist.count; i++) {
      const col = i % 32
      const u = stagger(stream, 31 - col, 32, 0.75)
      const home = gist.homes[i].x + 1.12
      gist.set(i, { offset: [(-1.6 - home) * (1 - u), 0, 0], scale: ramp(u, 0, 0.15) })
    }
    const added = k(1, 1, 0.14, 0.42)
    for (let i = 0; i < spot.count; i++) {
      const u = stagger(added, 15 - Math.floor((i % 64) / 4), 16, 0.6)
      spot.set(i, { scale: u, offset: [0, 0.5 * (1 - u), 0] })
    }
    notes[0].write(k.since(1, 1) ? notes[0].initial : t('summary of K and V', 'résumé de K et V')).fade(k(1, 0, 0.74, 0.86) * lab)
    notes[1].fade(k(1, 1, 0.36, 0.48) * lab)
    notes[2].fade(k(1, 1, 0.6, 0.74) * lab)
    gist.glow(0.5 * bump(k.raw(1, 1, 0.5, 0.95), 0.3))
    spot.glow(0.5 * bump(k.raw(1, 1, 0.5, 0.95), 0.3))
    const stored = k.on(1, 2) ? k(1, 2, 0.04, 0.16) : k.on(2, 0) ? 1 - k(2, 0, 0, 0.12) : 0
    ;[summary, place].forEach((item) => item.fade(stored).glow(k.on(1, 2) ? 0.5 * k(1, 2, 0.72, 0.9) : 0))

    // The score on the wall. The newest bar is bright, the earlier ones step back.
    chart.fade(here * (k.on(0, 3) ? 1 - k(0, 3, 0, 0.12) : k.on(0, 4) ? k(0, 4, 0, 0.12) : k.step === 2 ? 1 - k(2, 0, 0, 0.12) : 1))
    const grown = [k(0, 2, 0.42, 0.85), k(0, 4, 0.04, 0.24), k(0, 4, 0.62, 0.88), k(1, 2, 0.08, 0.3), k(3, 2, 0.02, 0.14)]
    const newest = grown.reduce((best, g, i) => (g > 0 ? i : best), 0)
    const size = last ? thick * 512 : 512
    const count = shared <= 1 ? mix(32, 8, clamp(shared)) : mix(8, 1, clamp(shared - 1))
    let tip = 0
    score.forEach(({ bar, name, label, value, x }, i) => {
      const v = i === 4 ? count * size : value
      const h = (v / 16384) * (i === 4 ? 1 : grown[i])
      const back = i < newest ? (i === 0 ? 0.25 : 0.4) : 0
      bar.stretch(h).fade(i === 4 ? grown[4] : grown[i] > 0 ? 1 : 0).dim(back).glow(i === newest ? 0.25 : 0)
      name.fade(ramp(grown[i], 0, 0.03)).dim(back)
      tip = base + tall * h + 0.05
      label.write(n(i === 4 ? Math.round(v) : value)).place(x, tip, Z - 0.2).fade(ramp(grown[i], 0.4, 0.9)).dim(back)
    })
    const joined = Math.round(shared)
    const thin = thick < 0.75
    if (last) score[4].name.write(`${names[joined]} ${thin ? 8 : 16} bits`)
    const factor = 16384 / (counts[level.target] * bits.target * 32)
    ratio.write(`MHA ÷ ${n(factor)}`).place(score[4].x, tip + 0.9, Z - 0.2).fade(last && factor > 1 ? k(3, 2, 0.82, 0.92) : 0)
    const sum = (v, each) => `${v} ${t(v > 1 ? 'books' : 'book', v > 1 ? 'livres' : 'livre')} × ${each}${t(' bytes', ' octets')} = ${bytes(v * each)}`
    headline.write(
      last
        ? sum(counts[joined], thin ? 256 : 512)
        : k.on(1, 2) || k.on(2, 0)
          ? t(`MLA: 1 summary = ${bytes(1152)}`, `MLA : 1 résumé = ${bytes(1152)}`)
          : grown[2] > 0.1
            ? sum(1, 512)
            : k.on(0, 4)
              ? sum(8, 512)
              : grown[0] > 0.3
                ? sum(32, 512)
                : '',
    )
    headline.fade(k(0, 2, 0.4, 0.55))
    unit.fade(k(0, 2, 0.4, 0.55))

    // Rulers. A number drops onto the nearest level. The first ruler makes room for the second.
    const wide = k(2, 1, 0.08, 0.2) * (1 - k(3, 0, 0, 0.08))
    const fine = k(2, 2, 0.14, 0.32) * (1 - k(3, 0, 0, 0.08))
    const low = 0.72 * (1 - k(2, 2, 0, 0.32))
    rulers.forEach(({ group, y }, i) => group.place(0, y - (i ? 0 : low), Z).fade(i ? fine : wide))
    const fall = k(2, 1, 0.35, 0.72)
    const save = k(2, 2, 0.36, 0.82)
    chips.forEach((chip, i) => {
      const value = samples[i]
      const x = chip.rest.position.x
      if (i === 3) {
        chip.place(x, mix(4.5, 3.62, fall) - low, Z + 0.15).fade(wide).tone(c.compute, ramp(fall, 0.9, 1))
        return
      }
      const u = stagger(fall, i, 3, 0.6)
      const v = stagger(save, i, 3, 0.4)
      const stack = [at(0, 100) + 0.4, 3.62 + 0.56 * i]
      chip
        .place(mix(mix(x, stack[0], u), at(value, 1), v), mix(mix(4.5, stack[1], u) - low, rulers[1].y + 0.6, v), Z + 0.15 + 0.6 * v * (1 - v))
        .fade(wide)
        .tone(v > 0.5 ? c.compute : c.alert, v > 0.5 ? ramp(v, 0.5, 1) : ramp(u, 0.85, 1) * (1 - ramp(v, 0.1, 0.5)))
        .write(v > 0.9 ? `${n(value)} → ${n(value)}` : u > 0.9 ? `${n(value)} → 0` : n(value))
    })
    rulers[0].pegs.set(0, { color: c.alert, amount: ramp(fall, 0.8, 1) }).set(15, { color: c.compute, amount: ramp(fall, 0.8, 1) })
    ;[3, 6, 12].forEach((i, j) => rulers[1].pegs.set(i, { color: c.compute, amount: ramp(stagger(save, j, 3, 0.4), 0.8, 1) }))

    // A pile that grows, then a notebook that does not.
    const scene = k(3, 0, 0.02, 0.14) * (1 - k(3, 2, 0, 0.1))
    const heard = [k.raw(3, 0, 0.18, 0.85) * 8, k.raw(3, 1, 0.2, 0.85) * 8]
    const second = k(3, 1, 0.02, 0.16)
    pile.forEach((cells) => {
      cells.fade(scene)
      for (let i = 0; i < 8; i++) cells.set(i, { scale: ramp(heard[0] - i, 0.88, 1) })
    })
    rain.forEach((cells, j) => {
      cells.fade(scene)
      for (let i = 0; i < 8; i++) {
        const u = clamp(heard[j] - i)
        const target = j ? 0.45 : 0.25 + STEP * i
        cells.set(i, { offset: [0, mix(3.3, target, Math.min(1, u / 0.9) ** 2) - cells.homes[i].y, 0], scale: u > 0 && u < 1 ? Math.min(1, 6 * u) * (1 - ramp(u, 0.9, 1)) : 0 })
      }
    })
    const done = heard.map((v) => Math.floor(v + 0.06))
    notebook.fade(scene * second)
    rows.fade(scene * second)
    for (let i = 0; i < 24; i++) rows.set(i, { color: c.value, amount: done[1] && (i * 7 + done[1] * 5) % 9 > 4 ? 1 : 0 })
    captions[0].write(t(`KV cache: ${done[0]} ${done[0] === 1 ? 'entry' : 'entries'}`, `cache KV : ${done[0]} entrée${done[0] > 1 ? 's' : ''}`)).fade(scene)
    captions[1].fade(scene * second)
    read.forEach((label, j) => label.write(t(`${done[j]} token${done[j] === 1 ? '' : 's'} read`, `${done[j]} token${done[j] > 1 ? 's lus' : ' lu'}`)).fade(scene * (j ? second : 1)))
  }
}

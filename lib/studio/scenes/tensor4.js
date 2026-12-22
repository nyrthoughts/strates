// K[B, H, T, D]: three bookcases of numbers, the single row they form in memory, and a counter that names each cell.
import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, MeshStandardMaterial } from 'three'

const SHAPE = [3, 3, 4, 4]
const STRIDES = [48, 16, 4, 1]
const COUNT = 144
const digits = (i) => STRIDES.map((stride, axis) => Math.floor(i / stride) % SHAPE[axis])
const name = (i) => `K[${digits(i).join(', ')}]`

export default function scene(kit) {
  const { t, colors: c, mix, stagger, bump, clamp } = kit

  // The cell the learner points at, and the digits that changed to get there.
  const first = 76
  let chosen = first
  let turned = [false, false, true, true]
  const cursor = kit.smooth(first)

  const ground = kit.floor({ w: 11.6, d: 7.6, y: -0.06, at: [0, 0.7] })

  // ---- Three bookcases, three shelves each. On a shelf, T goes from back to front and D from left to right -----------
  const span = 3.1
  const pitch = 0.5
  const deep = 0.42
  const X = (b) => (b - 1) * span
  const Y = (h) => 0.14 + (2 - h) * 1.46
  const Z = -1.2
  const shelves = []
  const boards = []
  for (let b = 0; b < 3; b++) {
    for (let h = 0; h < 3; h++) {
      boards.push(kit.block({ at: [X(b), Y(h) - 0.17, Z], size: [2.18, 0.08, 1.8], color: c.base }))
      shelves.push(
        kit.cells({ at: [X(b), Y(h), Z], cols: 4, rows: 4, size: [0.42, 0.24, 0.34], gap: 0.08, color: c.memory, pick: `shelf${3 * b + h}` }),
      )
    }
    for (const x of [-1, 1])
      boards.push(kit.block({ at: [X(b) + 1.05 * x, 1.44, Z - 0.87], size: [0.07, 3.08, 0.07], color: c.base }))
  }
  const at = (i) => {
    const [b, h, tok, d] = digits(i)
    return [X(b) + (d - 1.5) * pitch, Y(h), Z + (tok - 1.5) * deep]
  }
  const cases = [0, 1, 2].map((b) =>
    kit.label({ at: [X(b), Y(0) + 0.32, Z - 0.9], text: `conversation ${b}`, anchor: 'bottom', style: 'plain', color: c.memory }),
  )
  const heads = [0, 1, 2].map((h) =>
    kit.label({ at: [X(0) - 1.2, Y(h) - 0.1, Z + 0.6], text: t(`head ${h}`, `tête ${h}`), anchor: 'right', style: 'plain', size: 's', color: c.muted }),
  )

  // ---- Memory: the same 144 numbers in a single row. Each bookcase stands above its own third ------------------------
  const step = span / 48
  const rowX = (i) => (i - 71.5) * step
  const rowZ = 0.95
  const rail = kit.block({ at: [0, -0.01, rowZ], size: [span * 3 + 0.14, 0.1, 0.56], color: c.deep })
  const row = kit.cells({ at: [0, 0.16, rowZ], cols: COUNT, rows: 1, size: [step * 0.78, 0.24, 0.42], gap: step * 0.22, radius: 0.01, color: c.memory, pick: 'row' })
  const ends = [
    kit.label({ at: [rowX(0), 0, rowZ + 0.62], text: t('byte 0', 'octet 0'), anchor: 'left', style: 'plain', size: 's', color: c.muted }),
    kit.label({ at: [rowX(143), 0, rowZ + 0.62], text: '287', anchor: 'right', style: 'plain', size: 's', color: c.muted }),
  ]
  // The jumps that lead to K[1, 1, 2, 3].
  const jumps = [[0, 48], [48, 64], [64, 72], [72, 75]].map(([a, b], i) => {
    const high = [0.6, 0.42, 0.3, 0.2][i]
    const points = Array.from({ length: 9 }, (_, j) => {
      const u = j / 8
      return [mix(rowX(a), rowX(b), u), 0.3 + 4 * high * u * (1 - u), rowZ]
    })
    return kit.path(points, { smooth: true, width: 0.035, color: c.value })
  })

  // ---- In front: the counter on the left, a magnifier over 4 neighbours on the right ---------------------------------
  const front = 3.08
  const counter = kit.group({ at: [-3.1, 0, front] })
  const wheel = (i) => (i - 1.5) * 0.8
  const wheels = [0, 1, 2, 3].map((i) =>
    kit.block({ parent: counter, at: [wheel(i), 0.33, 0], size: [0.7, 0.78, 0.4], color: c.base, face: 'front', text: '?', textSize: 0.54 }),
  )
  const letters = STRIDES.map((stride, i) =>
    kit.label({ parent: counter, at: [wheel(i), -0.06, 0.32], text: `${'BHTD'[i]}\n+${stride}`, anchor: 'top', style: 'plain', color: c.text }),
  )
  const brackets = [-1, 1].flatMap((s) => [
    kit.block({ parent: counter, at: [1.74 * s, 0.42, 0], size: [0.07, 0.9, 0.12], color: c.text }),
    ...[-0.415, 0.415].map((y) => kit.block({ parent: counter, at: [1.67 * s, 0.42 + y, 0], size: [0.2, 0.07, 0.12], color: c.text })),
  ])
  const letterK = kit.label({ parent: counter, at: [-1.82, 0.33, 0], text: 'K', anchor: 'right', style: 'plain', size: 'l' })
  const left = kit.label({ parent: counter, at: [2, 0.33, 0], text: t('144 numbers', '144 nombres'), anchor: 'left', size: 'l' })

  const wide = 0.69
  const middle = 1.75
  const lens = kit.group({ at: [middle, 0, front] })
  const byteX = (j) => (j - 3.5) * wide + (Math.floor(j / 2) - 1.5) * 0.1
  const bytes = Array.from({ length: 8 }, (_, j) =>
    kit.block({ parent: lens, at: [byteX(j), 0.22, 0], size: [wide - 0.04, 0.56, 0.36], color: c.memory, face: 'front', text: '', textSize: 0.38 }),
  )
  const units = kit.label({ parent: lens, at: [0, -0.06, 0.32], text: t('bytes', 'octets'), anchor: 'top', style: 'plain', size: 's', color: c.muted })
  // The beam that links 4 cells of the row to their enlarged copy.
  const shape = new BufferGeometry()
  const corners = new Float32Array(12)
  shape.setAttribute('position', new BufferAttribute(corners, 3))
  shape.setAttribute('normal', new BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 3))
  shape.setIndex([0, 1, 2, 2, 1, 3])
  const sheet = new Mesh(shape, new MeshStandardMaterial({ color: c.memory, side: DoubleSide }))
  sheet.frustumCulled = false
  const beam = kit.custom(sheet)
  const place = kit.label({ at: [0, 0.1, 1.72], text: t('cell 75', 'case 75'), color: c.value })

  const library = { on: [boards, cases, heads, [-3.4, 0, front - 0.4, 2.9, 0.3, front + 0.9]], yaw: -7, pitch: 27, pad: 0.03 }
  const all = { on: [boards, cases, heads, rail, wheels, letterK, letters, bytes], yaw: 0, pitch: 34, pad: 0.03 }

  // Move to another cell. The buttons add a stride, a click picks any cell.
  const moveTo = (i) => {
    const before = digits(chosen)
    chosen = ((i % COUNT) + COUNT) % COUNT
    turned = digits(chosen).map((v, axis) => v !== before[axis])
    kit.goto(2, 1)
    cursor.to(chosen)
  }
  const where = () =>
    t(
      `${name(chosen)}: cell ${chosen}, bytes ${2 * chosen} and ${2 * chosen + 1}.`,
      `${name(chosen)} : case ${chosen}, octets ${2 * chosen} et ${2 * chosen + 1}.`,
    )
  const advance = (stride) => {
    const past = chosen + stride >= COUNT
    moveTo(chosen + stride)
    const changed = turned.filter(Boolean).length
    kit.say(
      `${where()} ${
        past
          ? t('Past cell 143, the counter starts again from 0.', 'Après la case 143, le compteur repart de 0.')
          : changed > 1
            ? t(`${changed} digits of the counter changed.`, `${changed} chiffres du compteur ont changé.`)
            : t('A single digit of the counter changed.', 'Un seul chiffre du compteur a changé.')
      }`,
    )
  }

  return {
    steps: [
      {
        title: t('Four indices for one cell', 'Quatre indices pour une case'),
        beats: [
          {
            shot: library,
            say: t(
              'This 4D tensor is laid out as three bookcases. Index **B** picks a conversation: from 144 numbers down to 48.',
              'Ce tenseur 4D est rangé dans trois étagères. L’indice **B** choisit une conversation : de 144 nombres, on passe à 48.',
            ),
          },
          {
            say: t(
              '**H** picks a head: one shelf of 16 numbers. Indices start at 0, so H = 1 is the second shelf.',
              '**H** choisit une tête : un plateau de 16 nombres. Les indices partent de 0, donc H = 1 désigne le deuxième.',
            ),
          },
          {
            say: t(
              '**T** picks a token: one row of 4 numbers. Finally, **D** picks one cell. It is called K[1, 1, 2, 3].',
              '**T** choisit un token : une rangée de 4 nombres. Enfin, **D** choisit une case. Elle s’appelle K[1, 1, 2, 3].',
            ),
          },
        ],
      },
      {
        title: t('In memory, a single row', 'En mémoire, une seule rangée'),
        beats: [
          {
            shot: all,
            say: t(
              'Memory has no bookcase and no shelf. It lines up the 144 numbers in **a single row**.',
              'La mémoire n’a ni étagère ni plateau. Elle aligne les 144 nombres sur **une seule rangée**.',
            ),
          },
          {
            say: t(
              'Follow the storage order. **D** changes at every cell. T changes every 4 cells, H every 16 and B every 48.',
              'Suis l’ordre de rangement. **D** change à chaque case. T change toutes les 4 cases, H toutes les 16, B toutes les 48.',
            ),
          },
          {
            say: t(
              'To reach K[1, 1, 2, 3], skip 1 × 48, then 1 × 16, then 2 × 4, then 3 cells. You land on cell **75**.',
              'Pour trouver K[1, 1, 2, 3], saute 1 × 48, puis 1 × 16, puis 2 × 4, puis 3 cases. Tu arrives à la case **75**.',
            ),
          },
          {
            say: t(
              'Each number takes 2 bytes. Cell 75 therefore starts at byte 2 × 75 = **150**. The whole row takes 288 bytes.',
              'Chaque nombre occupe 2 octets. La case 75 commence donc à l’octet 2 × 75 = **150**. La rangée entière occupe 288 octets.',
            ),
          },
        ],
      },
      {
        title: t('Move like a counter', 'Avancer comme un compteur'),
        beats: [
          {
            say: t(
              'Go to the next number. D was at 3, its maximum. It returns to 0 and **T moves up**: K[1, 1, 3, 0].',
              'Passe au nombre suivant. D valait 3, son maximum. Il revient à 0 et **T avance** : K[1, 1, 3, 0].',
            ),
          },
          {
            say: t(
              'One step on D moves 1 cell ahead. On T it is 4 cells, on H 16, on B 48. These jumps are called **strides**.',
              'Un pas sur D avance de 1 case. Sur T, c’est 4 cases, sur H 16, sur B 48. Ces écarts s’appellent des **strides**.',
            ),
          },
        ],
      },
    ],
    explore: [2, 1, 1],
    hint: t(
      'Click a cell on a shelf. The counter gives its indices, and the row gives its bytes. Then move it with the buttons.',
      'Clique sur une case d’un plateau. Le compteur donne ses indices, la rangée donne ses octets. Avance ensuite avec les boutons.',
    ),
    buttons: [
      [1, t('Next number', 'Nombre suivant')],
      [4, t('Next token', 'Token suivant')],
      [16, t('Next head', 'Tête suivante')],
      [48, t('Next conversation', 'Conversation suivante')],
    ].map(([stride, label]) => ({
      label,
      on: () => false,
      run: () => advance(stride),
    })),
    pick(key, cell) {
      const i = key === 'row' ? cell : 16 * Number(key.slice(5)) + cell
      moveTo(i)
      turned = [true, true, true, true]
      kit.say(where())
    },
    reset() {
      chosen = first
      turned = [false, false, true, true]
      cursor.set(first)
    },
    update(k) {
      ground.fade(1)
      const free = k.on(2, 1)
      const run = k(1, 1, 0.12, 0.9)
      const next = k.since(2, 0) && k.raw(2, 0, 0, 1) > 0.42
      // The story reads cell 75, runs from 64 to 75 to show the order, then moves to 76.
      const here = free ? chosen : k.on(1, 1) ? 64 + Math.min(11, Math.floor(run * 11.999)) : next ? first : 75
      const pointer = free ? cursor.value : k.step === 2 ? 75 + k(2, 0, 0.36, 0.5) : here
      const index = digits(here)

      // How far each index has narrowed the choice.
      const known = [k(0, 0, 0.3, 0.6), k(0, 1, 0.2, 0.5), k(0, 2, 0.12, 0.34), k(0, 2, 0.52, 0.74)]
      const lined = k(1, 0, 0.12, 0.84)
      const inMemory = k(1, 0, 0.02, 0.1)

      // Last beat: each stride in turn shows the cell it would reach.
      const reach = STRIDES.map((stride, i) => ({
        cell: (here + stride) % COUNT,
        u: bump(k.raw(2, 1, 0.08 + 0.2 * (3 - i), 0.28 + 0.2 * (3 - i)), 0.25),
      }))
      const look = (i) => {
        const target = reach.find(({ cell, u }) => u > 0 && cell === i)
        if (target) return { color: c.value, amount: target.u, up: target.u }
        const cell = digits(i)
        const miss = cell.findIndex((v, axis) => v !== index[axis])
        if (miss < 0) return { color: known[3] > 0.02 ? c.value : c.text, amount: known[3] > 0.02 ? known[3] : 0.45 * known[2], up: known[3] }
        if (miss === 3) return { color: c.text, amount: 0.45 * known[2], up: 0 }
        return { color: c.deep, amount: [0.7, 0.52, 0.26][miss] * known[miss], up: 0 }
      }
      for (let i = 0; i < COUNT; i++) {
        const { color, amount, up } = look(i)
        shelves[Math.floor(i / 16)].set(i % 16, { color, amount, offset: [0, 0.16 * up, 0], scale: 1 + 0.1 * up })
        // The copy leaves its shelf and lands in the row, in storage order.
        const u = stagger(lined, i, COUNT, 0.72)
        const [x, y, z] = at(i)
        const home = [rowX(i), 0.16, rowZ]
        row.set(i, {
          color,
          amount,
          offset: [(x - home[0]) * (1 - u), (y + 0.2 - home[1]) * (1 - u) + 1.2 * u * (1 - u), (z + 0.1 - home[2]) * (1 - u)],
          scale: u > 0 ? 1 : 0,
          stretch: 1 + 1.3 * up * u,
        })
      }
      row.fade(inMemory)
      rail.fade(inMemory)
      // The label of the chosen cell takes their place when it comes near.
      ends.forEach((label, i) => label.fade(k(1, 0, 0.8, 0.92) * clamp((Math.abs(pointer - 143 * i) - 56) / 8)))
      heads.forEach((label, h) => label.dim(h === index[1] ? 0 : 0.6 * known[1]))
      cases.forEach((label, b) => label.dim(b === index[0] ? 0 : 0.6 * known[0]))

      // The counter. It starts in the middle, then makes room for the magnifier.
      counter.move(mix(mix(2.1, 3.1, k(1, 0, 0, 0.2)), 0, k(1, 3, 0, 0.18)))
      const fresh = free ? turned : k.step === 2 ? [false, false, next, next] : [false, false, false, false]
      wheels.forEach((block, i) => {
        const found = known[i]
        const rising = k.step === 0 && (i === k.beat || (k.beat === 2 && i === 3))
        const lit = rising ? found : k.on(1, 1) && i === 3 ? 1 : fresh[i] ? 1 : 0
        block
          .write(found > 0.5 ? String(index[i]) : '?')
          .tone(c.value, k.on(2, 1) && reach.some(({ u }) => u > 0) ? reach[i].u : lit)
          .move(0, 0.3 * (rising ? Math.sin(Math.PI * found) : reach[i].u), 0)
      })
      const remaining = known[3] > 0.5 ? 1 : known[2] > 0.5 ? 4 : known[1] > 0.5 ? 16 : known[0] > 0.5 ? 48 : 144
      left
        .write(remaining === 1 ? t('1 number', '1 nombre') : t(`${remaining} numbers`, `${remaining} nombres`), remaining === 1 ? c.value : c.text)
        .fade(1 - k(1, 0, 0, 0.08))

      // The four jumps.
      const away = 1 - k(1, 3, 0, 0.12)
      const hops = [0, 1, 2, 3].map((i) => k(1, 2, 0.1 + 0.17 * i, 0.25 + 0.17 * i))
      const counted = STRIDES.map((stride, i) => stride * [1, 1, 2, 3][i])
      const total = counted.reduce((acc, v, i) => acc + v * hops[i], 0)
      jumps.forEach((path, i) => {
        path.draw(hops[i]).fade(hops[i] > 0 ? away : 0)
      })

      // The magnifier.
      const zoom = k(1, 3, 0.1, 0.4)
      const group = Math.floor(here / 4) * 4
      const slide = clamp(pointer, 0, COUNT - 1)
      const from = rowX(free ? Math.floor(clamp(Math.round(slide), 0, COUNT - 1) / 4) * 4 : group)
      corners.set([
        from - step / 2, 0.06, rowZ + 0.26,
        from + 3.5 * step, 0.06, rowZ + 0.26,
        mix(from - step / 2, middle + byteX(0) - wide / 2, zoom), 0.06, mix(rowZ + 0.26, front - 0.2, zoom),
        mix(from + 3.5 * step, middle + byteX(7) + wide / 2, zoom), 0.06, mix(rowZ + 0.26, front - 0.2, zoom),
      ])
      shape.attributes.position.needsUpdate = true
      beam.fade(0.2 * zoom)
      bytes.forEach((block, j) => {
        const mine = group + Math.floor(j / 2) === here
        const u = stagger(k(1, 3, 0.28, 0.62), j, 8)
        block
          .write(String(2 * group + j))
          .tone(c.value, mine ? k(1, 3, 0.62, 0.72) : 0)
          .move(0, (mine ? 0.12 * k(1, 3, 0.62, 0.72) : 0) - 0.3 * (1 - u), 0)
          .fade(u)
      })
      units.fade(k(1, 3, 0.6, 0.7))
      const told = k(1, 3, 0.7, 0.78) > 0.5
      const landed = hops.filter((u) => u > 0.9).length
      const adding = k.on(1, 2) && k.raw(1, 2) > 0.04
      place
        .write(
          adding
            ? `${counted.slice(0, landed).join(' + ') || 0}${landed === 4 ? t(' = cell 75', ' = case 75') : ''}`
            : told
            ? t(`cell ${here}: bytes ${2 * here} and ${2 * here + 1}`, `case ${here} : octets ${2 * here} et ${2 * here + 1}`)
            : t(`cell ${here}`, `case ${here}`),
        )
        .move(clamp(rowX(adding ? total : pointer), -3.4, 3.4))
        .fade(k(1, 1, 0.02, 0.1))

      // The stride joins its letter when its jump is shown.
      letters.forEach((label, i) => {
        if (k(2, 1, 0.08 + 0.2 * (3 - i), 0.14 + 0.2 * (3 - i)) < 0.5) label.write('BHTD'[i])
      })
    },
  }
}

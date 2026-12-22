// Quantization: a weight is a ball that rolls into the nearest dip of a ruler with eight marks.
// 0.37 at step 0.1 lands on code 4 and reads back 0.4. A step of 0.5 reaches 3 but merges 0.37 and 0.58.
import { BufferAttribute, BufferGeometry, Mesh, MeshStandardMaterial } from 'three'

// ---- The ruler ---------------------------------------------------------------------------------------------
// Between two marks stands a ridge, exactly halfway. A ball therefore rolls to the nearest mark.

const SLOPE = 0.7
const FINE = 10
const halfGap = (marks, i, side) => {
  const j = i + side
  return Math.abs(j < 0 ? marks[1] - marks[0] : j > 7 ? marks[7] - marks[6] : marks[j] - marks[i]) / 2
}
// Height of the ruler above its shelf at x. Zero outside the ruler.
function profile(marks, thick, x) {
  let near = 0
  for (let i = 1; i < 8; i++) if (Math.abs(x - marks[i]) < Math.abs(x - marks[near])) near = i
  const half = halfGap(marks, near, x < marks[near] ? -1 : 1)
  const u = Math.abs(x - marks[near]) / half
  return u > 1.0001 ? 0 : thick + SLOPE * half * u * u
}
// Height of the center of a ball of radius r that touches the ruler or the shelf at x.
function rest(marks, thick, x, r) {
  let top = 0
  for (let i = -20; i <= 20; i++) {
    const dx = (r * i) / 20
    top = Math.max(top, profile(marks, thick, x + dx) + Math.sqrt(r * r - dx * dx))
  }
  return top
}
function rulerMesh(color, depth) {
  const columns = 16 * (FINE + 1)
  const position = new Float32Array((columns * 4 + 8) * 3)
  const normal = new Float32Array(position.length)
  const index = []
  for (let h = 0; h < 16; h++)
    for (let s = 0; s < FINE; s++) {
      const a = (h * (FINE + 1) + s) * 4
      const b = a + 4
      index.push(a, b, a + 1, b, b + 1, a + 1, a + 2, a + 3, b + 2, b + 2, a + 3, b + 3)
    }
  const cap = columns * 4
  index.push(cap, cap + 1, cap + 2, cap + 2, cap + 1, cap + 3, cap + 4, cap + 6, cap + 5, cap + 6, cap + 7, cap + 5)
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(position, 3))
  geometry.setAttribute('normal', new BufferAttribute(normal, 3))
  geometry.setIndex(index)
  const mesh = new Mesh(geometry, new MeshStandardMaterial({ color, metalness: 0.05, roughness: 0.5, envMapIntensity: 0.5 }))
  mesh.castShadow = mesh.receiveShadow = true
  mesh.frustumCulled = false
  const z = depth / 2
  let key = ''
  const carve = (marks, thick) => {
    const next = marks.join() + thick
    if (next === key) return
    key = next
    const put = (v, x, y, zz, nx, ny, nz) => {
      position.set([x, y, zz], v * 3)
      normal.set([nx, ny, nz], v * 3)
    }
    for (let h = 0; h < 16; h++) {
      const i = h >> 1
      const right = h % 2
      const half = halfGap(marks, i, right ? 1 : -1)
      for (let s = 0; s <= FINE; s++) {
        // From left to right: ridge to dip, then dip to ridge.
        const u = right ? s / FINE : s / FINE - 1
        const x = marks[i] + u * half
        const y = thick + SLOPE * half * u * u
        const slope = 2 * SLOPE * u
        const long = Math.hypot(slope, 1)
        const v = (h * (FINE + 1) + s) * 4
        put(v, x, y, z, -slope / long, 1 / long, 0)
        put(v + 1, x, y, -z, -slope / long, 1 / long, 0)
        put(v + 2, x, y, z, 0, 0, 1)
        put(v + 3, x, 0, z, 0, 0, 1)
      }
    }
    for (const [offset, i, side] of [[cap, 0, -1], [cap + 4, 7, 1]]) {
      const half = halfGap(marks, i, side)
      const x = marks[i] + side * half
      const y = thick + SLOPE * half
      put(offset, x, y, -z, side, 0, 0)
      put(offset + 1, x, 0, -z, side, 0, 0)
      put(offset + 2, x, y, z, side, 0, 0)
      put(offset + 3, x, 0, z, side, 0, 0)
    }
    geometry.attributes.position.needsUpdate = true
    geometry.attributes.normal.needsUpdate = true
    geometry.boundingBox = geometry.boundingSphere = null
  }
  return { mesh, carve }
}

export default function scene(kit) {
  const { t, n, colors: c, clamp, mix, ease, stagger, bump } = kit
  const codes = [0, 1, 2, 3, 4, 5, 6, 7]
  // One unit of value is 12 units long on every shelf, so distances can be compared.
  const X = (value) => 12 * value
  const even = (step) => codes.map((i) => X(i * step))
  // The positive values of a 4-bit float with 2 exponent bits and 1 fraction bit.
  const FLOAT = [0, 0.5, 1, 1.5, 2, 3, 4, 6]
  const WEIGHT = 0.37

  // The learner chooses the step. `act` replays lift, stretch and fall after each choice.
  let step = 0.1
  let before = 0.1
  const act = kit.smooth(1)

  // The whole scene is drawn large, then reduced, so that close views stay sharp.
  const world = kit.group({ at: [-6.3, 1.2, 0] })
  world.rest.scale.setScalar(0.3)
  const box = (options) => kit.block({ parent: world, face: 'front', ...options })
  const tag = (options) => kit.label({ parent: world, ...options })

  kit.wall({ parent: world, w: 64, h: 48, z: -1.5, at: [20.5, 0] })
  const LOW = -14
  const FP = -4.25
  const shelf = (w, x, y) => box({ at: [x, y - 0.2, 0], size: [w, 0.4, 2.6], color: c.base })
  const shelfA = shelf(46, 20.8, 0)
  const shelfB = shelf(46, 20.8, LOW)
  const shelfF = shelf(10.6, 4.2, FP)

  const ruler = (y, marks, thick) => {
    const { mesh, carve } = rulerMesh('#456d8c', 1.7)
    carve(marks, thick)
    return Object.assign(kit.custom(mesh, { parent: world, at: [0, y, 0] }), { carve })
  }
  const rulerA = ruler(0, even(0.1), 0.95)
  const rulerB = ruler(LOW, even(0.5), 2.6)
  const rulerF = ruler(FP, FLOAT.map((v) => X(v * 0.1)), 1.6)
  const codeA = codes.map((i) => box({ at: [X(i / 10), 0.47, 0.9], size: [0.86, 0.7, 0.16], color: c.deep, text: String(i), textSize: 0.52 }))
  const valueA = codes.map((i) => box({ at: [X(i / 10), -0.82, 0.9], size: [1.04, 0.62, 0.16], color: c.base, text: n(i / 10), textSize: 0.42 }))
  const codeB = codes.map((i) => box({ at: [X(i / 2), LOW + 1.25, 0.95], size: [3.4, 2, 0.2], color: c.deep, text: String(i), textSize: 1.5 }))
  const valueB = codes.map((i) => box({ at: [X(i / 2), LOW - 1.75, 0.95], size: [4.4, 1.9, 0.2], color: c.base, text: n(i / 2), textSize: 1.35 }))
  // Fraction bit 0 on the upper row, fraction bit 1 on the lower row.
  const codeF = FLOAT.map((v, i) => box({ at: [X(v / 10), FP + (i % 2 ? 0.4 : 1.13), 0.9], size: [i ? 0.98 : 0.56, 0.64, 0.16], color: c.deep, text: n(v), textSize: 0.48 }))

  // Four bits and the calculation they stand for.
  const bit = (x, y, color) => box({ at: [x, y, 0], size: [0.86, 0.95, 0.4], color, text: '0', textSize: 0.62, shadow: false })
  const bits = [0, 1, 2, 3].map((i) => bit(-0.1 + i * 0.96, 4.85, c.memory))
  const formula = tag({ at: [3.95, 4.85, 0], anchor: 'left', size: 'l', text: '4 × 0,1 = 0,4' })
  const stride = kit.path([[X(0.1), 1.9, 0], [X(0.2), 1.9, 0]], { parent: world, color: c.value, width: 0.05, arrow: true })
  const strideLabel = tag({ at: [X(0.15), 2.25, 0], anchor: 'bottom', text: t('step ', 'pas ') + n(0.1), color: c.value })

  // Weights are balls. Every ball has radius 1 and takes its size from the picture.
  const ball = () => kit.ball({ parent: world, r: 1, color: c.weight })
  const [main, high, twin, highB, mainB, twinB, tinyA, topA, tinyF, topF] = Array.from({ length: 10 }, ball)
  const pin = (color) => box({ size: [0.06, 8, 0.06], color, shadow: false })
  const line = (color, size) => box({ size: [1, size, size], color, shadow: false })
  const pinFrom = pin(c.weight)
  const pinTo = pin(c.memory)
  const gap = line(c.alert, 0.16)
  const from = tag({ at: [X(WEIGHT), 3.5, 0], style: 'solid', color: c.weight, text: n(WEIGHT) })
  const read = tag({ at: [X(0.4) + 0.65, 3.5, 0], style: 'solid', color: c.memory, text: n(0.4) })
  const gapLabel = tag({ at: [X(0.4) + 1.35, 3.5, 0], anchor: 'left', color: c.alert, text: t('error ', 'erreur ') + n(0.03) })
  const lastLabel = tag({ at: [X(0.7), -0.5, 0.9], anchor: 'top', size: 's', text: t('last mark ', 'dernier cran ') + n(0.7) })

  // Seen from further away: the two shelves.
  const pinHigh = pin(c.weight)
  const wide = line(c.alert, 0.5)
  const farTag = (options) => tag({ size: 'm', ...options })
  const highFrom = farTag({ at: [36, 7, 0], style: 'solid', color: c.weight, text: '3' })
  const wideLabel = farTag({ at: [22.5, 3.1, 0], anchor: 'bottom', color: c.alert, text: `3 → ${n(0.7)}   ${t('error', 'erreur')} ${n(2.3)}` })
  const titleA = farTag({ at: [22.5, 8, 0], size: 'l', text: t('group 1, scale ', 'groupe 1, échelle ') + n(0.1) })
  const titleB = farTag({ at: [21.5, LOW + 7.6, 0], size: 'l', text: t('group 2, scale ', 'groupe 2, échelle ') + n(0.5) })
  const pairs = (a, b) => `${n(0.37)} → ${n(a)}\n${n(0.58)} → ${n(b)}`
  const pairA = farTag({ at: [-1.4, 5.6, 0], anchor: 'left', text: pairs(0.4, 0.6) })
  const pairB = farTag({ at: [6, LOW + 6.1, 0], anchor: 'bottom', color: c.alert, text: pairs(0.5, 0.5) })
  const fineErrors = farTag({ at: [22.5, 3.1, 0], anchor: 'bottom', color: c.compute, text: t('errors 0.03 and 0.02', 'erreurs 0,03 et 0,02') })
  const highTo = farTag({ at: [36, LOW + 6.1, 0], anchor: 'bottom', color: c.compute, text: '3 → 3' })

  // Bits shared between sign, exponent and fraction. One cell is one bit.
  const role = { sign: c.metal, power: c.value, detail: c.memory }
  const formats = [
    ['BF16', 8, 7],
    [['FP8 ', ['E4', c.value], ['M3', c.memory]], 4, 3],
    [['FP4 ', ['E2', c.value], ['M1', c.memory]], 2, 1],
  ].map(([name, power, detail], i) => {
    const y = 16 - i * 3.3
    const total = 1 + power + detail
    const cells = Array.from({ length: total }, (_, j) =>
      box({ at: [j * 0.95 + (j > 0 ? 0.25 : 0) + (j > power ? 0.25 : 0), y, 0], size: [0.85, 1.5, 0.5], color: c.base, shadow: false }),
    )
    const middle = (a, b) => (cells[a].rest.position.x + cells[b].rest.position.x) / 2
    const counts = [
      [0, 0, 'sign', 1],
      [1, power, 'power', power],
      [power + 1, total - 1, 'detail', detail],
    ].map(([a, b, key, value], j) => {
      const words = [t('sign', 'signe'), t('exponent, ', 'exposant, ') + '8 bits', 'fraction, 7 bits']
      // On the first row, the words need more room than the single bit of the sign.
      const aside = i ? 0 : [-0.55, 0.35, 0.1][j]
      return tag({ at: [middle(a, b) + aside, y + 0.85, 0.2], anchor: 'bottom', size: 'm', style: 'plain', color: role[key], text: i ? String(value) : words[j] })
    })
    const title = tag({ at: [-0.8, y, 0], anchor: 'right', text: name })
    const sum = tag({ at: [cells[total - 1].rest.position.x + 0.8, y, 0], anchor: 'left', style: 'plain', text: `= ${total} bits` })
    return { cells, counts, title, sum, power }
  })

  // INT4 above FP4, each with its four bits on the right.
  const side = 11.55
  const titleInt = tag({ at: [side, 2.1, 0], size: 'l', text: 'INT4' })
  const titleFp = tag({ at: [side, FP + 2.35, 0], size: 'l', text: 'FP4' })
  const bitsF = [c.metal, c.value, c.value, c.memory].map((color, i) => bit(side - 1.44 + i * 0.96, FP + 1.1, color))
  const shown = (a, b) => `${n(a)} → ${n(b)}`
  // Each label stands beside its ball. It names the weight, then what the format makes of it.
  const resultTinyA = tag({ at: [1.15, 2.25, 0], anchor: 'left', text: shown(0.04, 0), color: c.alert })
  const resultTopA = tag({ at: [7.75, 2.25, 0], anchor: 'right', text: shown(0.7, 0.7), color: c.compute })
  const resultTinyF = tag({ at: [1.15, FP + 2.75, 0], anchor: 'left', text: shown(0.04, 0.05), color: c.compute })
  const resultTopF = tag({ at: [7.75, FP + 3.05, 0], anchor: 'right', text: shown(0.7, 0.6), color: c.alert })

  // W4A16: code × scale gives the weight back, then it meets a 16-bit activation. It takes the place of the FP4 ruler.
  const ROW = -3.75
  const chain = [
    ['code 4\n4 bits', c.memory, 0.7, 2.4],
    [t('scale\n', 'échelle\n') + n(0.1), c.base, 3.625, 2.1],
    [n(0.4) + '\n16 bits', c.weight, 6.4, 2.1],
    ['2\n16 bits', c.value, 9.4, 2.55],
    [n(0.8), c.compute, 12.55, 2.1],
  ].map(([text, color, x, w], i) => box({ at: [x, ROW, 0], size: [w, 1.9, 0.6], color, text, textSize: i === 4 ? 1.1 : 0.58, shadow: false }))
  const signs = ['×', '=', '×', '='].map((text, i) => tag({ at: [[2.24, 5.01, 7.79, 11.09][i], ROW, 0.2], style: 'plain', size: 'xl', text }))
  const named4 = tag({ at: [0.7, ROW + 1.15, 0], anchor: 'bottom', text: [['W4', c.memory], t(': weight', ' : poids')] })
  const named16 = tag({ at: [9.4, ROW + 1.15, 0], anchor: 'bottom', text: [['A16', c.value], t(': activation', ' : activation')] })
  const exact = tag({ at: [9.6, ROW - 1.15, 0], anchor: 'top', text: t('without rounding: ', 'sans arrondi : ') + `${n(WEIGHT)} × 2 = ${n(0.74)}` })
  const origin = tag({ at: [X(0.4), 2, 0], anchor: 'bottom', style: 'solid', color: c.weight, text: n(WEIGHT) })

  const near = { on: [rulerA, codeA, valueA, bits, formula], yaw: -6, pitch: 12, pad: 0.05 }
  const far = { on: [shelfA, shelfB, valueB, highFrom, titleA, titleB, wideLabel, pairA, pairB, highTo, fineErrors], yaw: -6, pitch: 8, pad: 0.035 }
  const alone = { on: [rulerA, highFrom, titleA, wideLabel, lastLabel], yaw: -6, pitch: 8, pad: 0.05 }
  const layout = { on: formats.map((f) => [f.cells, f.counts, f.title, f.sum]), yaw: -10, pitch: 10, pad: 0.04 }
  const compare = { on: [codeA, codeF, shelfF, bitsF, titleInt, titleFp, resultTinyA, resultTopA, resultTinyF, resultTopF], yaw: -7, pitch: 11, pad: 0.04 }
  const product = { on: [codeA, chain, named4, named16, exact, origin, titleInt], yaw: -7, pitch: 10, pad: 0.035 }

  // Stretch a thin block between two points.
  const span = (bar, x0, x1, y) => {
    bar.place((x0 + x1) / 2, y, 0)
    bar.mesh.scale.x = Math.max(Math.abs(x1 - x0), 0.001)
    return bar
  }
  const post = (item, x, y0, y1) => {
    return item.place(x, y0 + 4, 0).stretch((y1 - y0) / 8)
  }
  // Fall on the ruler, then settle in a dip. `aside` leaves room for a second ball.
  const settle = (item, { y, marks, thick, r, x, to, high: top, aside = 0 }, fall, roll) => {
    const swing = Math.cos(roll * Math.PI * 2.5) * (1 - roll) ** 2
    const at = mix(to + aside, x, swing)
    item.place(at, y + mix(top, rest(marks, thick, at, r), fall * fall), 0).size(r)
    return item
  }

  return {
    steps: [
      {
        title: t('Round to the nearest mark', 'Arrondir au cran le plus proche'),
        beats: [
          {
            shot: near,
            say: t(
              'Four bits give **16 codes**. Here are codes 0 to 7, each with its own mark. The others serve negative numbers.',
              'Quatre bits forment **16 codes**. Voici les codes 0 à 7, chacun avec son cran. Les autres servent aux nombres négatifs.',
            ),
          },
          {
            say: t(
              'Choose a **step**, also called a scale. With a step of 0.1, code 4 means 4 × 0.1 = 0.4.',
              'On choisit un **pas**, appelé aussi échelle. Avec un pas de 0,1, le code 4 veut dire 4 × 0,1 = 0,4.',
            ),
          },
          {
            say: t(
              'The weight 0.37 falls at 0.37 ÷ 0.1 = 3.7, between two marks. It rolls to the nearest one: **code 4**.',
              'Le poids 0,37 tombe à 0,37 ÷ 0,1 = 3,7, entre deux crans. Il roule vers le plus proche\u00a0: le **code 4**.',
            ),
          },
          {
            say: t(
              'Memory keeps only the code. Reading it back gives 0.4 instead of 0.37. This gap of **0.03** is the rounding error.',
              'La mémoire ne garde que le code. En le relisant, on trouve 0,4 au lieu de 0,37. Cet écart de **0,03** est l’erreur d’arrondi.',
            ),
          },
        ],
      },
      {
        title: t('Reach far or stay precise', 'Aller loin ou rester précis'),
        beats: [
          {
            shot: alone,
            say: t(
              'A weight of 3 arrives. The last mark is 0.7, so 3 is stored as 0.7. This **saturation** makes an error of 2.3.',
              'Arrive un poids de 3. Le dernier cran vaut 0,7, donc 3 s’écrit 0,7. Cette **saturation** crée une erreur de 2,3.',
            ),
          },
          {
            shot: far,
            say: t(
              'Now take a **step of 0.5**. The same eight marks stretch to 3.5, and 3 falls exactly on code 6.',
              'Prenons un **pas de 0,5**. Les huit mêmes crans s’étirent jusqu’à 3,5, et 3 tombe pile sur le code 6.',
            ),
          },
          {
            say: t(
              'But the marks are now far apart. 0.37 and 0.58 end up on **the same mark**, 0.5. Nothing separates them any more.',
              'Mais les crans sont maintenant très écartés. 0,37 et 0,58 finissent **au même cran**, 0,5. Plus rien ne les distingue.',
            ),
          },
          {
            say: t(
              'The remedy is **one scale per group** of weights: 0.1 for the small ones, 0.5 for the 3. It costs a few more bytes.',
              'Le remède\u00a0: **une échelle par groupe** de poids. 0,1 pour les petits, 0,5 pour le 3. Cela coûte quelques octets de plus.',
            ),
          },
        ],
      },
      {
        title: t('Floats use uneven marks', 'Les flottants ont des crans inégaux'),
        beats: [
          {
            shot: layout,
            say: t(
              'A **float** shares out its bits: a sign, an exponent for the order of magnitude, a fraction for the details.',
              'Un nombre **flottant** partage ses bits\u00a0: un signe, un exposant pour l’ordre de grandeur, une fraction pour les détails.',
            ),
          },
          {
            shot: compare,
            say: t(
              'With two exponent bits and one fraction bit, eight marks remain, but uneven: **tight near zero**, then wider and wider.',
              'Avec deux bits d’exposant et un de fraction, il reste huit crans, mais inégaux\u00a0: **serrés près de zéro**, puis plus larges.',
            ),
          },
          {
            say: t(
              'At scale 0.1, the small weight 0.04 becomes 0 in INT4 but **0.05 in FP4**. At the far end, FP4 turns 0.7 into 0.6.',
              'À l’échelle 0,1, le petit poids 0,04 devient 0 en INT4, mais **0,05 en FP4**. À l’autre bout, FP4 change 0,7 en 0,6.',
            ),
          },
          {
            shot: product,
            say: t(
              '**W4A16**: a weight stored on 4\u00a0bits. The GPU reads 4 × 0.1 = 0.4, then multiplies it by a 16-bit activation: 0.8.',
              '**W4A16**\u00a0: un poids stocké sur 4\u00a0bits. Le GPU relit 4 × 0,1 = 0,4, puis le multiplie par une activation sur 16\u00a0bits\u00a0: 0,8.',
            ),
          },
        ],
      },
    ],
    explore: [0, 3, 1],
    hint: t(
      'Try another step for the weight 0.37. Before you click, predict the error. Does a finer step always help?',
      'Essaie un autre pas pour le poids 0,37. Prédis l’erreur avant de cliquer. Un pas plus fin aide-t-il toujours\u00a0?',
    ),
    buttons: [
      [
        0.1,
        t(
          '0.37 ÷ 0.1 = 3.7, so code 4. It reads back 0.4 and the error is 0.03.',
          '0,37 ÷ 0,1 = 3,7, donc le code 4. On relit 0,4 et l’erreur vaut 0,03.',
        ),
      ],
      [
        0.05,
        t(
          '0.37 ÷ 0.05 = 7.4, so code 7, the last one. It reads back 0.35 and the error drops to 0.02.',
          '0,37 ÷ 0,05 = 7,4, donc le code 7, le dernier. On relit 0,35 et l’erreur tombe à 0,02.',
        ),
      ],
      [
        0.01,
        t(
          '0.37 ÷ 0.01 = 37, but codes stop at 7. It reads back 0.07. The finest step gives the largest error, 0.3.',
          '0,37 ÷ 0,01 = 37, mais les codes s’arrêtent à 7. On relit 0,07. Le pas le plus fin donne la plus grande erreur, 0,3.',
        ),
      ],
      [
        0.5,
        t(
          '0.37 ÷ 0.5 = 0.74, so code 1. The marks are so far apart that it reads back 0.5. The error grows to 0.13.',
          '0,37 ÷ 0,5 = 0,74, donc le code 1. Les crans sont si écartés qu’on relit 0,5. L’erreur monte à 0,13.',
        ),
      ],
    ].map(([value, message]) => ({
      label: t('Step ', 'Pas de ') + n(value),
      on: () => step === value,
      run() {
        kit.goto(0, 3)
        if (step !== value) {
          before = step
          step = value
          act.set(0)
          act.to(1)
        }
        kit.say(message)
      },
    })),
    reset() {
      step = before = 0.1
      act.set(1)
    },
    update(k) {
      const all = [main, high, twin, highB, mainB, twinB, tinyA, topA, tinyF, topF]
      for (const item of all) item.fade(0)
      const later = k.since(1)
      const third = k.since(2)

      // ---- The learner's step, on the picture that ends step 1 only.
      const chosen = k.on(0, 3) ? k(0, 3, 0, 0.1) : k.step === 1 ? 1 - k(1, 0, 0, 0.1) : 0
      const time = act.value >= 1 ? 9 : -Math.log(1 - act.value) / 8
      const phase = (a, b) => ease((time - a) / (b - a))
      const wish = Math.exp(mix(Math.log(before), Math.log(step), phase(0.12, 0.45)))
      const size = Math.exp(mix(Math.log(0.1), Math.log(wish), chosen))
      const custom = chosen > 0 && (step !== 0.1 || time < 1)
      const code = Math.min(7, Math.round(WEIGHT / (custom ? step : 0.1) + 1e-9))
      const back = code * size
      const lifted = custom ? phase(0, 0.15) * (1 - phase(0.45, 0.6)) : 0
      const settled = custom ? phase(0.6, 0.85) : 1

      // ---- Step 1. Codes, then values, then one weight.
      const marksA = even(size)
      rulerA.carve(marksA, 0.95)
      const count = Math.min(7, Math.floor(k.raw(0, 0, 0.12, 0.8) * 8))
      const counting = k.on(0, 0)
      const reveal = k(0, 1, 0.12, 0.6)
      const four = k(0, 1, 0.66, 0.78)
      const landed = k(0, 2, 0.72, 0.84)
      const away = k(1, 0, 0, 0.12)
      const face = clamp(size / 0.1, 0.1, 1.6)
      codeA.forEach((tile, i) => {
        const lit = counting
          ? i === count ? 1 : 0
          : k.on(0, 1) ? (i === 4 ? four : 0)
          : k.on(0, 2) ? (i === 4 ? landed : 0)
          : k.on(0, 3) ? (i === code ? settled : 0)
          : 0
        tile.place(marksA[i], 0.47, 0.9).size(Math.min(1, 1.25 * face))
        tile.tone(c.memory, lit).glow(0.5 * lit)
        // The digits are too small to read from far away.
        if (k.step === 1) tile.write('')
        if (custom) tile.fade(face < 0.45 ? 0 : 1 - ease(marksA[i] - 8.6))
      })
      const wideEnough = clamp((face - 0.75) * 4)
      valueA.forEach((tile, i) => {
        const born = stagger(reveal, i, 8)
        const lit = i !== (k.on(0, 3) ? code : 4) ? 0 : k.on(0, 1) ? four : k.on(0, 3) ? k(0, 3, 0.35, 0.5) * settled : 0
        tile.place(marksA[i], -0.82 - 0.4 * (1 - born), 0.9).write(n(i * size)).fade(born * (1 - away) * (custom ? wideEnough * (1 - ease(marksA[i] - 8.6)) : 1))
        tile.tone(c.memory, lit).glow(0.4 * lit)
      })
      const step01 = k(0, 1, 0.05, 0.2) * (1 - k(0, 3, 0, 0.1))
      stride.draw(k(0, 1, 0.05, 0.2)).fade(step01)
      strideLabel.fade(step01)

      // The four bits. In step 3 they stand next to their ruler and always read as a code.
      const binary = (value) => value.toString(2).padStart(4, '0')
      const pairing = k.on(2, 1) && k(2, 1, 0.54, 0.56) > 0.5
      const paired = Math.min(7, Math.floor(k.raw(2, 1, 0.55, 0.93) * 8))
      const firstDrop = k.on(2, 2) && k(2, 2, 0.74, 0.8) < 0.5
      const waiting = (k.on(2, 2) && k(2, 2, 0.4, 0.48) < 0.5) || (k.on(2, 3) && k(2, 3, 0.24, 0.32) < 0.5)
      const word = third
        ? k.on(2, 3) ? 4 : k.on(2, 2) ? (firstDrop ? 0 : 7) : pairing ? paired : 0
        : counting ? count : k.on(0, 1) ? (four > 0.5 ? 4 : 7) : k.on(0, 2) ? (landed > 0.5 ? 4 : 0) : code
      const known = third ? !waiting : !k.on(0, 2) || landed > 0.5
      bits.forEach((tile, i) => {
        const digit = binary(word)[i]
        if (third) tile.place(side - 1.44 + i * 0.96, 0.75, 0)
        tile.write(known ? digit : '?').fade(third ? k(2, 1, 0, 0.1) : 1 - away)
        tile.tone(c.base, third || (known && digit === '1') ? 0 : 0.6)
      })
      const divide = `${n(WEIGHT)} ÷ ${n(0.1)} = ${n(3.7)}`
      formula
        .write(
          counting
            ? k(0, 0, 0.82, 0.86) > 0.5 ? '4 bits, 16 codes' : 'code ' + count
            : k.on(0, 1)
              ? four > 0.5 ? `4 × ${n(0.1)} = ${n(0.4)}` : 'code × ' + n(0.1)
              : k.on(0, 2)
                ? landed > 0.5 ? `${n(3.7)} → code 4` : divide
                : k(0, 3, 0.3, 0.4) > 0.5 ? `${code} × ${n(custom ? step : 0.1)} = ${n(back)}` : 'code ' + code,
        )
        .fade(1 - away)

      const hover = 2.55
      const falling = custom ? Math.max(1 - lifted, 0) : k(0, 2, 0.34, 0.48)
      const rolling = custom ? settled : k(0, 2, 0.48, 0.74)
      if (k.step < 2 && k.since(0, 2)) {
        settle(main, { y: 0, marks: marksA, thick: 0.95, r: mix(0.36, 0.6, k(1, 0, 0, 0.12)), x: X(WEIGHT), to: X(custom ? back : 0.4), high: hover }, falling, rolling)
        main.fade(k(0, 2, 0.04, 0.12)).glow(0.25)
      }
      const measure = k(0, 3, 0.4, 0.7) * settled
      const shift = k(0, 3, 0.05, 0.25)
      const way = back < WEIGHT ? -1 : 1
      const target = X(back)
      from.place(X(WEIGHT) - 0.65 * way * shift, 3.5, 0).fade(k(0, 2, 0.04, 0.12) * (1 - away))
      read.write(n(back)).place(target + 0.65 * way, 3.5, 0).fade(k(0, 3, 0.4, 0.5) * settled * (1 - away))
      const low = (x) => profile(marksA, 0.95, x)
      post(pinFrom, X(WEIGHT), low(X(WEIGHT)), 3.05).fade(k(0, 2, 0.48, 0.56) * (1 - away))
      post(pinTo, target, low(target), 3.05).fade(k(0, 3, 0.3, 0.4) * settled * (1 - away))
      span(gap, X(WEIGHT), mix(X(WEIGHT), target, measure), 2.95).fade((measure > 0.01 ? 1 : 0) * (1 - away))
      gapLabel
        .write(t('error ', 'erreur ') + n(Math.abs(back - WEIGHT)))
        .place(Math.max(X(WEIGHT), target) + 1.35, 3.5, 0)
        .fade(k(0, 3, 0.68, 0.78) * settled * (1 - away))
      lastLabel.fade(k.step === 1 ? k(1, 0, 0.14, 0.24) * (1 - k(1, 1, 0, 0.1)) : 0)

      // ---- Step 2. Two shelves, the same weights, two steps.
      const inFar = k.step === 1
      const fineMarks = even(0.1)
      const groups = k(1, 3, 0.12, 0.6)
      const dropHigh = k(1, 0, 0.2, 0.34)
      const pull = k(1, 0, 0.42, 0.74)
      if (inFar) {
        const x = mix(36, X(0.7), pull)
        // It shrinks to the size of its neighbours before they join it, so that none hides another.
        const r = mix(1, 0.6, k(1, 2, 0, 0.12))
        const y = mix(6, rest(fineMarks, 0.95, x, r), dropHigh * dropHigh)
        // In the last beat, this ball joins the one on the lower shelf.
        high
          .place(mix(x, 36, groups), mix(y, LOW + rest(even(0.5), 2.6, 36, 1), groups), 2.4 * 4 * groups * (1 - groups))
          .size(mix(r, 1, groups))
          .fade(k(1, 0, 0.1, 0.16) * (1 - k(1, 3, 0.58, 0.62)))
          .glow(0.25)
      }
      const farOut = 1 - k(2, 0, 0, 0.08)
      const seen = (a) => (inFar ? a : 0)
      const saturated = 1 - k(1, 3, 0.05, 0.15)
      highFrom.fade(seen(k(1, 0, 0.1, 0.16) * saturated))
      post(pinHigh, 36, 0, 6).fade(seen(dropHigh * saturated))
      span(wide, 36, mix(36, X(0.7) + 1.05, pull), 1.4).fade(seen((pull > 0.01 ? 1 : 0) * saturated))
      wideLabel.fade(seen(k(1, 0, 0.72, 0.82) * saturated))

      const copy = k(1, 1, 0.06, 0.24)
      const stretch = k(1, 1, 0.24, 0.52)
      const stepB = mix(0.1, 0.5, stretch)
      const marksB = even(stepB)
      const thickB = mix(0.95, 2.6, stretch)
      const baseB = mix(0, LOW, copy)
      const hasB = seen(k(1, 1, 0.04, 0.07))
      rulerB.carve(marksB, thickB)
      rulerB.place(0, baseB, 0.02 + 2 * copy * (1 - copy)).fade(hasB)
      codeB.forEach((tile, i) => {
        const lit = i === 6 ? k(1, 1, 0.78, 0.88) : i === 1 ? k(1, 2, 0.56, 0.66) * (1 - k(1, 3, 0.1, 0.3)) : 0
        tile.place(marksB[i], baseB + mix(0.47, 1.25, stretch), 0.95 + 2 * copy * (1 - copy)).size(mix(0.24, 1, stretch)).fade(hasB)
        tile.write(stretch > 0.4 ? String(i) : '').tone(c.memory, lit).glow(0.5 * lit)
      })
      valueB.forEach((tile, i) => {
        const born = seen(stagger(k(1, 1, 0.46, 0.68), i, 8))
        const lit = i === 6 ? k(1, 1, 0.78, 0.88) : i === 1 ? k(1, 2, 0.56, 0.66) * (1 - k(1, 3, 0.1, 0.3)) : 0
        tile.fade(born).tone(c.memory, lit).glow(0.3 * lit)
      })
      const longRuler = { y: LOW, marks: even(0.5), thick: 2.6 }
      if (inFar) {
        settle(highB, { ...longRuler, r: 1, x: 36, to: 36, high: 7 }, k(1, 1, 0.62, 0.76), 1).fade(k(1, 1, 0.52, 0.6)).glow(0.25)
        const drop = k(1, 2, 0.26, 0.4)
        const roll = k(1, 2, 0.4, 0.62)
        const show = k(1, 2, 0.1, 0.18)
        settle(twin, { y: 0, marks: fineMarks, thick: 0.95, r: 0.6, x: X(0.58), to: X(0.6), high: 4 }, drop, roll).fade(show).glow(0.25)
        // The two balls on the lower shelf go back up to the ruler that suits them.
        const up = (item, x, to, side) => {
          settle(item, { ...longRuler, r: 0.8, x: X(x), to: 6, aside: side * 0.8, high: 5.1 }, drop, roll)
          const p = item.object.position
          item
            .place(mix(p.x, X(to), groups), mix(p.y, rest(fineMarks, 0.95, X(to), 0.6), groups), 2.4 * 4 * groups * (1 - groups))
            .size(mix(0.8, 0.6, groups))
            .fade(show * (1 - k(1, 3, 0.58, 0.62)))
            .glow(0.25)
        }
        up(mainB, 0.37, 0.4, -1)
        up(twinB, 0.58, 0.6, 1)
      }
      fineErrors.fade(seen(k(1, 3, 0.66, 0.78)))
      highTo.fade(seen(k(1, 1, 0.8, 0.9)))
      // The two weights are named before they fall, then each ruler shows what it makes of them.
      const sorted = k(1, 2, 0.62, 0.68) > 0.5
      for (const label of [pairA, pairB]) label.write(sorted ? label.initial : `${n(0.37)}\n${n(0.58)}`, sorted ? undefined : c.weight)
      pairA.fade(seen(k(1, 2, 0.1, 0.18)))
      pairB.fade(seen(k(1, 2, 0.1, 0.18) * saturated))
      const named = k(1, 3, 0.6, 0.7)
      titleA.write(named > 0.5 ? titleA.initial : t('step ', 'pas ') + n(0.1)).fade(seen(k(1, 0, 0.02, 0.12)))
      titleB.write(named > 0.5 ? titleB.initial : t('step ', 'pas ') + n(0.5)).fade(seen(k(1, 1, 0.44, 0.54)))
      titleB.place(mix(21.5, 16.5, named), LOW + 7.6, 0)
      for (const title of [titleA, titleB]) title.write(title.wanted, named > 0.5 ? c.compute : c.text)

      // ---- Step 3. Bits of a float, uneven marks, and the product.
      const bitsGone = third ? 1 - k(2, 1, 0.02, 0.1) : 0
      formats.forEach(({ cells, counts, title, sum, power }) => {
        const paint = [k(2, 0, 0.12, 0.26), k(2, 0, 0.32, 0.56), k(2, 0, 0.62, 0.84)]
        cells.forEach((cell, j) => {
          const part = j === 0 ? 0 : j <= power ? 1 : 2
          const inside = part === 1 ? (j - 1) / power : part === 2 ? (j - power - 1) / (cells.length - power - 1) : 0
          const on = part ? clamp(paint[part] * 2 - inside) : paint[0]
          cell.tone([role.sign, role.power, role.detail][part], on).move(0, 0, 0.35 * bump(on, 0.4)).fade(bitsGone)
        })
        counts.forEach((label, part) => label.fade(paint[part] * bitsGone))
        title.fade(bitsGone)
        sum.fade(k(2, 0, 0.84, 0.92) * bitsGone)
      })

      // The same four bits point to a mark on each ruler.
      const pattern = pairing ? paired : firstDrop ? 1 : k.since(2, 2) ? 7 : 0
      if (pairing) codeA[pattern].tone(c.memory).glow(0.5)
      if (k.on(2, 2)) for (const [i, at] of [[0, 0.4], [7, 0.7]]) codeA[i].tone(c.memory, k(2, 2, at, at + 0.08)).glow(0.4 * k(2, 2, at, at + 0.08))
      const slide = k(2, 1, 0.12, 0.4)
      const morph = k(2, 1, 0.34, 0.54)
      const marksF = FLOAT.map((v, i) => X(mix(i, v, morph) / 10))
      const goneF = 1 - k(2, 3, 0, 0.12)
      const hasF = third ? k(2, 1, 0.08, 0.14) * goneF : 0
      // Each tile turns over when the scale multiplies it. INT4 shows its codes again for the product.
      const flip = (tile, i, plain, scaled) => {
        const there = stagger(k(2, 2, 0.02, 0.2), i, 8)
        const again = stagger(k(2, 3, 0, 0.14), i, 8)
        const p = again > 0 ? 1 - again : there
        tile.write(n(p > 0.5 ? scaled : plain))
        if (p > 0 && p < 1) tile.turn(p < 0.5 ? p * Math.PI : (p - 1) * Math.PI)
      }
      if (k.since(2, 2)) codeA.forEach((tile, i) => flip(tile, i, i, i / 10))
      for (const [title, name] of [[titleInt, 'INT4'], [titleFp, 'FP4']])
        title.write(k.on(2, 2) && k(2, 2, 0.02, 0.1) > 0.5 ? `${name} × ${n(0.1)}` : name)
      const baseF = mix(0, FP, slide)
      const thickF = mix(0.95, 1.6, morph)
      rulerF.carve(marksF, thickF)
      rulerF.place(0, baseF, 0.03 + 2 * slide * (1 - slide)).fade(hasF)
      shelfF.fade(third ? k(2, 1, 0.1, 0.3) * goneF : 0)
      codeF.forEach((tile, i) => {
        const lit = pairing && i === pattern ? 1 : 0
        const y = mix(0.47, i % 2 ? 0.4 : 1.13, morph)
        const hit = (i === 1 ? k(2, 2, 0.4, 0.48) : i === 7 ? k(2, 2, 0.72, 0.8) : 0) * (1 - k(2, 3, 0, 0.1))
        tile.place(marksF[i], baseF + y, 0.93 + 2 * slide * (1 - slide)).write(n(morph > 0.5 ? FLOAT[i] : i)).fade(hasF)
        if (k.on(2, 2)) flip(tile, i, FLOAT[i], FLOAT[i] / 10)
        else if (k.on(2, 3)) tile.write(n(FLOAT[i] / 10))
        tile.tone(c.memory, Math.max(lit, hit)).glow(0.4 * Math.max(lit, hit))
      })
      bitsF.forEach((tile, i) => {
        const value = i === 0 ? 0 : i === 3 ? pattern & 1 : (pattern >> (3 - i)) & 1
        tile.write(waiting ? '?' : String(value)).fade(third ? k(2, 1, 0.3, 0.42) * goneF : 0)
      })
      titleInt.fade(third ? k(2, 1, 0.02, 0.1) : 0)
      titleFp.fade(third ? k(2, 1, 0.3, 0.42) * goneF : 0)
      if (third) {
        const show = k(2, 2, 0.04, 0.12) * (1 - k(2, 3, 0, 0.08))
        const first = [k(2, 2, 0.24, 0.34), k(2, 2, 0.34, 0.48)]
        const second = [k(2, 2, 0.56, 0.66), k(2, 2, 0.66, 0.8)]
        const intRuler = { y: 0, marks: fineMarks, thick: 0.95, r: 0.36, high: 2.1 }
        const floatRuler = { y: FP, marks: FLOAT.map((v) => X(v / 10)), thick: 1.6, r: 0.36, high: 3 }
        settle(tinyA, { ...intRuler, x: X(0.04), to: 0 }, ...first).fade(show)
        settle(tinyF, { ...floatRuler, high: 2.6, x: X(0.04), to: X(0.05) }, ...first).fade(show)
        settle(topA, { ...intRuler, x: X(0.7), to: X(0.7) }, ...second).fade(show)
        settle(topF, { ...floatRuler, x: X(0.7), to: X(0.6) }, ...second).fade(show)
        for (const [label, value, at] of [[resultTinyA, 0.04, 0.46], [resultTinyF, 0.04, 0.46], [resultTopA, 0.7, 0.78], [resultTopF, 0.7, 0.78]]) {
          const done = k(2, 2, at, at + 0.06)
          label.write(done > 0.5 ? label.initial : n(value), done > 0.5 ? undefined : c.weight).fade(show)
        }
        // The weight 0.37 comes back for the product.
        settle(main, { ...intRuler, high: 2, x: X(WEIGHT), to: X(0.4) }, k(2, 3, 0.1, 0.2), k(2, 3, 0.2, 0.32)).fade(k(2, 3, 0.02, 0.08)).glow(0.25)
        origin.place(main.object.position.x, main.object.position.y + 0.6, 0)
      } else for (const label of [resultTinyA, resultTinyF, resultTopA, resultTopF]) label.fade(0)

      const grown = [0.26, 0.42, 0.52, 0.62, 0.76].map((a) => (third ? k(2, 3, a, a + 0.1) : 0))
      const lent = third ? k(2, 3, 0.2, 0.28) * (1 - k(2, 3, 0.9, 1)) : 0
      if (third) codeA[4].tone(c.memory, k(2, 3, 0.24, 0.3)).glow(0.5 * lent)
      chain.forEach((item, i) => {
        // The code leaves the ruler. The other factors arrive from the front.
        if (i === 0) item.place(mix(X(0.4), item.rest.position.x, grown[0]), mix(0.47, ROW, grown[0]), 1.4 * (1 - grown[0]) + 1.5 * grown[0] * (1 - grown[0])).size(mix(0.4, 1, grown[0]))
        else item.move(0, -0.5 * (1 - grown[i]), 0)
        item.fade(i ? grown[i] : third ? k(2, 3, 0.24, 0.28) : 0)
      })
      signs.forEach((label, i) => label.fade(grown[i + 1]))
      named4.fade(third ? k(2, 3, 0.36, 0.42) : 0)
      named16.fade(grown[3])
      exact.fade(third ? k(2, 3, 0.86, 0.94) : 0)
      origin.fade(third ? k(2, 3, 0.02, 0.08) : 0)
      if (third) kit.focus(0.5 * k(2, 3, 0.3, 0.45), chain, signs, named4, named16, exact, origin, codeA[4], main, bits, titleInt)
      shelfB.fade(inFar || !later ? 1 : farOut)
    },
  }
}

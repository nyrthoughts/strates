// Predict the next word: tokens, a table lookup, two scores, then a wheel of fortune whose sectors are the chances.
// Scores 2 and 1 give 73% and 27%. At temperature 0.5 they become 4 and 2, and blue rises to 88%.
import { BoxGeometry, BufferAttribute, BufferGeometry, Mesh, MeshStandardMaterial, Vector3 } from 'three'

const surface = (color) => new MeshStandardMaterial({ color, metalness: 0.05, roughness: 0.46, envMapIntensity: 0.5 })

// A band that can lie flat or close into a ring. u runs along it, and it bends around the point above its middle.
function ribbon(color, sections = 72) {
  const rows = sections + 1
  const faces = [
    [[-1, 1], [1, 1], [0, 1]],
    [[-1, -1], [1, -1], [0, -1]],
    [[1, 1], [1, -1], [1, 0]],
    [[-1, 1], [-1, -1], [-1, 0]],
  ]
  const count = rows * 8 + 8
  const geometry = new BufferGeometry()
  const position = new BufferAttribute(new Float32Array(count * 3), 3)
  const normal = new BufferAttribute(new Float32Array(count * 3), 3)
  geometry.setAttribute('position', position)
  geometry.setAttribute('normal', normal)
  const mesh = new Mesh(geometry, surface(color))
  mesh.castShadow = true
  mesh.receiveShadow = true
  mesh.frustumCulled = false

  // Height and depth of the band are h and d. bend goes from 0 (flat) to 1 (closed ring of length total).
  mesh.shape = ({ x, y, z, from, to, h, d, bend, total }) => {
    const curve = (2 * Math.PI * bend) / total
    const point = (u, v) => {
      const angle = curve * u
      const across = curve > 1e-5 ? Math.sin(angle) / curve : u
      const rise = curve > 1e-5 ? (1 - Math.cos(angle)) / curve : 0
      return [x + across - v * Math.sin(angle), y + rise + v * Math.cos(angle)]
    }
    let i = 0
    for (const [a, b, [side, front]] of faces)
      for (let row = 0; row < rows; row++) {
        const u = from + ((to - from) * row) / sections
        for (const [v, w] of [a, b]) {
          const [px, py] = point(u, (v * h) / 2)
          position.setXYZ(i, px, py, z + (w * d) / 2)
          normal.setXYZ(i++, -side * Math.sin(curve * u), side * Math.cos(curve * u), front)
        }
      }
    for (const [u, way] of [[from, -1], [to, 1]])
      for (const [v, w] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const [px, py] = point(u, (v * h) / 2)
        position.setXYZ(i, px, py, z + (w * d) / 2)
        normal.setXYZ(i++, way * Math.cos(curve * u), way * Math.sin(curve * u), 0)
      }
    position.needsUpdate = true
    normal.needsUpdate = true
    geometry.boundingBox = null
    geometry.boundingSphere = null
    return point
  }
  mesh.shape({ x: 0, y: 0, z: 0, from: -1, to: 1, h: 1, d: 1, bend: 0, total: 2 })
  // Triangles face the way their normal points.
  const index = []
  const corner = (i) => new Vector3().fromBufferAttribute(position, i)
  const quad = (a, b, c, d) => {
    const out = corner(b).sub(corner(a)).cross(corner(c).sub(corner(a)))
    if (out.dot(new Vector3().fromBufferAttribute(normal, a)) > 0) index.push(a, b, c, a, c, d)
    else index.push(a, c, b, a, d, c)
  }
  for (let face = 0; face < 4; face++)
    for (let row = 0; row < sections; row++) {
      const a = (face * rows + row) * 2
      quad(a, a + 1, a + 3, a + 2)
    }
  for (const start of [rows * 8, rows * 8 + 4]) quad(start, start + 1, start + 2, start + 3)
  geometry.setIndex(index)
  return mesh
}

export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, ease, stagger, bump } = kit
  // The two endings wear the color they name.
  const INK = [c.memory, '#93a0a9']
  const ending = [t('blue', 'bleu'), t('gray', 'gris')]
  const pct = (v) => n(v * 100, 0) + t('%', ' %')
  const chance = (temperature) => 1 / (1 + Math.exp(-1 / temperature))
  // 2.718 is worth three decimals. Larger numbers need two.
  const short = (v) => n(v, v < 5 ? 3 : 2)

  // The learner sets the temperature, and may spin the wheel again. spot is the place that stops under the pointer.
  const heat = kit.smooth(0.5)
  const LANDING = 0.35
  const spot = kit.smooth(LANDING)

  kit.floor({ w: 14.4, d: 4, y: -3.5, at: [0.1, 0.2] })

  // The sentence stands on a shelf. Price tags under it carry the dictionary numbers.
  const T = (i) => -5 + 1.95 * i
  const shelf = kit.block({ at: [-1.1, 2.29, 0.1], size: [9.8, 0.1, 1], color: c.metal })
  const word = (i, text, color) => kit.block({ at: [T(i), 2.76, 0.2], size: [1.75, 0.82, 0.6], color, face: 'front', text, textSize: 0.46 })
  const words = [t('The', 'Le'), t('sky', 'ciel'), t('is', 'est')].map((text, i) => word(i, text, c.base))
  const slots = [3, 4].map((i) => word(i, '?', c.deep))
  const tokenNames = words.map((_, i) => kit.label({ at: [T(i), 2.1, 0.7], anchor: 'top', color: c.value, text: 'token' }))
  const tag = (i, text) => kit.block({ at: [T(i), 1.95, 0.5], size: [0.95, 0.52, 0.12], color: c.value, face: 'front', text, textSize: 0.38 })
  const ids = [7, 12, 4]
  const tags = ids.map((id, i) => tag(i, String(id)))
  const newTag = tag(3, '9')
  const blades = [0, 1].map((i) => kit.block({ at: [T(i) + 0.975, 2.85, 0.3], size: [0.07, 1.3, 1.1], color: c.value, shadow: false }))

  // The learned table: fourteen rows of numbers, one per dictionary entry. A row is copied, never taken away.
  const TABLE = [2.25, -1.05]
  const ROWS = 14
  const cell = [0.42, 0.22, 0.24]
  const DARK = '#3c3468'
  const shadeOf = (i) => 0.15 + 0.85 * ((((i * 7919) % 97) * 31) % 97) / 97
  // Without WebGL, faces are painted from far to near by their middle. The board needs a margin to stay behind its cells.
  const back = kit.block({ at: [...TABLE, kit.flat ? -0.6 : 0], size: [3.1, 4.05, 0.2], color: c.deep })
  const table = kit.cells({ at: [...TABLE, 0.2], cols: 6, rows: ROWS, size: cell, gap: 0.05, color: DARK, plane: 'wall' })
  const tableName = kit.label({ at: [TABLE[0], 1.12, 0.3], anchor: 'bottom', color: c.weight, text: t('learned table', 'tableau appris') })
  const rowY = (id) => TABLE[1] - (id - 1 - (ROWS - 1) / 2) * 0.27
  const edge = TABLE[0] - 1.65
  const rowNames = [1, ROWS].map((id) => kit.label({ at: [edge, rowY(id), 0.3], anchor: 'right', style: 'plain', size: 's', color: c.muted, text: String(id) }))
  const keys = ids.map((id) => kit.token({ at: [edge, rowY(id), 0.6], anchor: 'right', size: 's', text: String(id) }))
  const vectors = ids.map(() => kit.cells({ at: [0, 0, 0], cols: 6, rows: 1, size: cell, gap: 0.05, color: DARK }))

  const vectorNames = ids.map((_, i) => kit.label({ at: [T(i), -0.92, 0.5], anchor: 'top', size: 's', color: c.weight, text: t('vector', 'vecteur') }))

  // The model swallows the three vectors and gives back two numbers.
  const MODEL = [T(1), -1.25]
  const engine = kit.block({ at: [...MODEL, 0.2], size: [5.65, 0.8, 0.84], color: c.base, face: 'front', text: t('model', 'modèle'), textSize: 0.42 })
  const SUMMARY = [T(1) - 0.5, T(1) + 0.5]
  const summaryName = kit.label({ at: [T(1) - 1.15, -2.45, 0.5], anchor: 'right', text: t('summary', 'résumé') })

  // Two candidates. Each has its score, a bar for that score, and a bar for exp of the gap. Both bars share one scale.
  const LANE = [0.35, -1.35]
  const HALF = 0.34
  const start = -3.25
  const WIDE = 0.36
  const names = ending.map((text, i) => kit.block({ at: [-5.2, LANE[i], 0.2], size: [1.55, 1.05, 0.5], color: INK[i], face: 'front', text, textSize: 0.44 }))
  const numbers = [2, 1].map((value, i) =>
    kit.block({ at: [-3.86, LANE[i], 0.25], size: [0.84, 0.84, 0.5], color: c.value, face: 'front', text: String(value), textSize: 0.54 }),
  )
  const bar = (color, y) => {
    const mesh = new Mesh(new BoxGeometry(1, 0.38, 0.4).translate(0.5, 0, 0), surface(color))
    mesh.castShadow = true
    const item = kit.custom(mesh, { at: [start, y, 0.25] })
    item.span = (from, length, thick = 1) => {
      mesh.scale.x = Math.max(length, 0.001)
      mesh.scale.y = thick
      return item.place(start + from, y, 0.25).fade(length > 0.004 ? 1 : 0)
    }
    return item
  }
  const common = LANE.map((y) => bar(c.value, y + HALF))
  const extra = bar(c.value, LANE[0] + HALF)
  const powers = LANE.map((y, i) => bar(INK[i], y - HALF))
  // The close-up has room for large notes. The wide view needs small ones.
  const note = (size, x, y, text) => kit.label({ at: [start + x + 0.12, y, 0.5], anchor: 'left', style: 'plain', size, text })
  const notes = [
    {
      score: LANE.map((y, i) => note('l', 2 - i, y + HALF, i ? '2 × 0 + 1 × 1 = 1' : '2 × 1 + 1 × 0 = 2')),
      power: LANE.map((y, i) => note('l', i ? 1 : 2.718, y - HALF, i ? 'exp(0) = 1' : 'exp(1) = 2,718')),
    },
    {
      score: LANE.map((y, i) => note('m', WIDE * (i ? 2 : 4), y + HALF, i ? '1 ÷ 0,5 = 2' : '2 ÷ 0,5 = 4')),
      power: LANE.map((y, i) => note('m', WIDE * (i ? 1 : 7.39), y - HALF, i ? 'exp(0) = 1' : 'exp(2) = 7,39')),
    },
  ]
  const gapName = kit.label({ at: [start + 1, LANE[0] + 0.96, 0.5], anchor: 'left', style: 'plain', color: c.value, text: t('gap 1', 'écart 1') })

  // A thermometer holds the temperature. It divides both scores.
  const tube = kit.block({ at: [-5.6, -2.66, 0.3], size: [0.36, 0.96, 0.3], color: c.base, radius: 0.1 })
  const bulb = kit.ball({ at: [-5.6, -3.18, 0.36], r: 0.26, color: c.value })
  const mercury = kit.block({ at: [-5.6, -2.59, 0.47], size: [0.16, 0.74, 0.08], color: c.value, shadow: false })
  const heatName = kit.label({ at: [-5.25, -2.6, 0.5], anchor: 'left', style: 'plain', color: c.value, text: t('temperature 0.5', 'température 0,5') })
  const divisors = LANE.map(() => kit.token({ at: [-2.3, -2.6, 1], anchor: 'left', text: '÷ 0,5' }))
  const ratio = kit.label({ at: [-1.05, -2.6, 0.5], anchor: 'left', style: 'plain', text: t('7.39 ÷ 8.39 = 88%', '7,39 ÷ 8,39 = 88 %') })

  // One band, always the same: two exp bars, then 100% of a strip, then a full turn of the wheel.
  const HUB = [4.35, -0.72]
  const R = 1.4
  const L = 2 * Math.PI * R
  const FLAT = [-1.6, -2.78]
  const stand = [
    kit.block({ at: [HUB[0], -2.1, -0.35], size: [0.4, 2.8, 0.2], color: c.metal }),
    kit.block({ at: [HUB[0], -3.41, -0.1], size: [2.4, 0.18, 1.3], color: c.metal }),
  ]
  const disc = kit.block({ at: [...HUB, -0.12], size: [3.95, 0.2, 3.95], round: true, color: c.deep, turn: [Math.PI / 2, 0, 0], pick: 'wheel' })
  const pointer = kit.path([[HUB[0], 1.72, 0.6], [HUB[0], 1.16, 0.6]], { color: c.text, width: 0.06, arrow: true })
  const wheel = kit.group({ at: [...HUB, 0] })
  const bands = INK.map((color) => kit.custom(ribbon(color), { parent: wheel, pick: 'wheel' }))
  const pegs = Array.from({ length: 12 }, (_, i) => {
    const a = (i * Math.PI) / 6
    return kit.ball({ parent: wheel, at: [1.72 * Math.sin(a), 1.72 * Math.cos(a), 0.44], r: 0.06, color: c.text, shadow: false })
  })
  const hub = kit.block({ at: [...HUB, 0.3], size: [1.66, 0.4, 1.66], round: true, color: c.base, turn: [Math.PI / 2, 0, 0], text: '', textSize: 0.46, pick: 'wheel' })
  const shares = INK.map(() => kit.label({ at: [...HUB, 0.7], text: '88 %' }))
  const stripShares = INK.map((_, i) => kit.label({ at: [i ? 1.6 : -2.8, FLAT[1], 0.7], size: 'l', text: i ? '27 %' : '2,718 ÷ 3,718 = 73 %' }))
  const totalNote = kit.label({ at: [-2.1, FLAT[1], 0.5], anchor: 'left', style: 'plain', size: 'l', text: '2,718 + 1 = 3,718' })

  // Words drawn by the wheel.
  const drawn = [0, 1, 2].map((i) => kit.block({ at: [-5.1 + 1.75 * i, FLAT[1], 0.25], size: [1.6, 0.66, 0.4], color: c.base, face: 'front', text: ending[0], textSize: 0.4 }))
  const drawsName = kit.label({ at: [-5.9, -2.2, 0.4], anchor: 'left', style: 'plain', size: 's', color: c.muted, text: t('draws', 'tirages') })
  const added = kit.block({ at: [T(3), 2.76, 0.2], size: [1.75, 0.82, 0.6], color: c.base, face: 'front', text: ending[0], textSize: 0.46, shadow: false })

  const sentence = { on: [words, slots[0], tokenNames], yaw: -9, pitch: 5, pad: 0.05 }
  const lookup = { on: [words, slots[0], tags, back, tableName, [-6, -3.2, 0, 3.85, 3.2, 0.5]], yaw: -6, pitch: 6, pad: 0.03 }
  const close = { on: [names, numbers, notes[0].score, notes[0].power, [-6, -2, 0, 0, 1.3, 0.5]], yaw: -5, pitch: 4, pad: 0.04 }
  const strip = { on: [names, numbers, [-6, -3.3, 0, 2.85, 1.3, 0.5]], yaw: -4, pitch: 5, pad: 0.03 }
  const show = { on: [words, slots, tags, names, numbers, disc, stand, pointer, hub, tube, bulb, notes[1].power], yaw: -4, pitch: 6, pad: 0.03 }

  const spinAgain = () => {
    const p = chance(heat.target)
    let place = Math.random()
    // Never stop exactly on the line between two sectors.
    if (Math.abs(place - p) < 0.03) place = p + (place < p ? -0.03 : 0.03)
    spot.set(clamp(place, 0.03, 0.97))
    kit.play(2, 3)
    const often = Math.round(100 * (1 - p))
    kit.say(
      t(
        `A new draw, with the same chances: blue ${pct(p)}, gray ${pct(1 - p)}. In 100 draws, expect about ${often} grays.`,
        `Nouveau tirage, mêmes chances : bleu ${pct(p)}, gris ${pct(1 - p)}. Sur 100 tirages, gris sort environ ${often} fois.`,
      ),
    )
  }

  return {
    steps: [
      {
        title: t('Text becomes numbers', 'Le texte devient des nombres'),
        beats: [
          {
            shot: sentence,
            say: t(
              'The model first cuts the text into pieces called **tokens**. Here, each word is one token.',
              'Le modèle découpe d’abord le texte en morceaux appelés **tokens**. Ici, chaque mot est un token.',
            ),
          },
          {
            shot: lookup,
            say: t(
              'Each token has a dictionary **ID**: 7, 12 and 4. It says which row to read in a table, not what the word means.',
              'Chaque token a un **numéro** de dictionnaire : 7, 12 et 4. Il dit quelle ligne lire dans un tableau, pas ce que le mot veut dire.',
            ),
          },
          {
            say: t(
              'Copy rows 7, 12 and 4. Each one holds learned numbers: the starting **vector** of its token.',
              'On copie les lignes 7, 12 et 4. Chacune contient des nombres appris : le **vecteur** de départ de son token.',
            ),
          },
          {
            say: t(
              'The model combines the three vectors into a **summary** of the text. Here it is just two numbers: **2** and **1**.',
              'Le modèle combine les trois vecteurs en un **résumé** du texte. Ici, il tient en deux nombres : **2** et **1**.',
            ),
          },
        ],
      },
      {
        title: t('From scores to chances', 'Des scores aux chances'),
        beats: [
          {
            shot: close,
            say: t(
              'A dot product gives each ending a **score**: 2 for “blue”, 1 for “gray”. These are not chances yet.',
              'Un produit scalaire donne un **score** à chaque suite : 2 pour « bleu », 1 pour « gris ». Ce ne sont pas encore des chances.',
            ),
          },
          {
            say: t(
              'Only the **gap** matters. Take 1 away from both scores: 1 is left for blue and 0 for gray.',
              'Seul l’**écart** compte. On retire 1 aux deux scores : il reste 1 pour bleu et 0 pour gris.',
            ),
          },
          {
            say: t(
              'The **exp** function makes any number positive: 1 becomes 2.718 and 0 becomes 1. So gray keeps a chance.',
              'La fonction **exp** rend tout nombre positif : 1 devient 2,718 et 0 devient 1. Gris garde donc une chance.',
            ),
          },
          {
            shot: strip,
            say: t(
              'End to end, the bars measure 3.718. That is 100%: blue fills **73%** and gray **27%**. This is **softmax**.',
              'Bout à bout, les barres mesurent 3,718. C’est 100 % : bleu en occupe **73 %** et gris **27 %**. C’est la fonction **softmax**.',
            ),
          },
        ],
      },
      {
        title: t('Draw, add, start again', 'Tirer, ajouter, recommencer'),
        beats: [
          {
            shot: show,
            say: t(
              'Close the strip into a wheel and spin it. Blue has the most room, yet the wheel can stop on **gray**.',
              'On referme la bande en roue et on la lance. Bleu a le plus de place, mais la roue peut s’arrêter sur **gris**.',
            ),
          },
          {
            say: t(
              'Spin again: gray once more, then blue. The wheel has **no memory**, its chances stay 73% and 27%.',
              'On relance : encore gris, puis bleu. La roue n’a **pas de mémoire**, ses chances restent 73 % et 27 %.',
            ),
          },
          {
            say: t(
              '**Temperature** divides the scores. At 0.5 they become 4 and 2. The gap doubles and blue rises to **88%**.',
              'La **température** divise les scores. À 0,5, ils deviennent 4 et 2. L’écart double et bleu monte à **88 %**.',
            ),
          },
          {
            say: t(
              'The drawn word joins the sentence. The model reads it all again to predict the next one: **autoregressive** generation.',
              'Le mot tiré rejoint la phrase. Le modèle relit tout pour prédire le suivant : c’est la génération **autorégressive**.',
            ),
          },
        ],
      },
    ],
    explore: [2, 3, 1],
    hint: t(
      'Predict blue’s chance at temperature 3, then check. Set it back to 0.5 and spin until gray comes up.',
      'Prédis la chance de bleu à température 3, puis vérifie. Reviens à 0,5 et relance jusqu’à voir sortir gris.',
    ),
    buttons: [
      ...[
        [0.5, t('The choice gets sharper.', 'Le choix devient plus net.')],
        [1, t('The scores stay as they are.', 'Les scores restent tels quels.')],
        [3, t('The two chances get closer.', 'Les deux chances se rapprochent.')],
      ].map(([value, why]) => ({
        label: t('Temperature ', 'Température ') + n(value),
        on: () => heat.target === value,
        run() {
          kit.goto(2, 3)
          heat.to(value)
          spot.to(LANDING)
          const p = chance(value)
          kit.say(
            t(
              `The gap is 1 ÷ ${n(value)} = ${n(1 / value)}. Blue ${pct(p)}, gray ${pct(1 - p)}. ${why}`,
              `L’écart vaut 1 ÷ ${n(value)} = ${n(1 / value)}. Bleu ${pct(p)}, gris ${pct(1 - p)}. ${why}`,
            ),
          )
        },
      })),
      { label: t('Spin the wheel', 'Lancer la roue'), on: () => false, run: spinAgain },
    ],
    pick: spinAgain,
    reset() {
      heat.set(0.5)
      spot.set(LANDING)
    },
    update(k) {
      // The thermometer moves first. The scores follow once the division reaches them.
      const cooler = (amount) => Math.exp(Math.log(heat.value) * amount)
      const shownHeat = cooler(k(2, 2, 0.16, 0.3))
      const heated = k(2, 2, 0.5, 0.72)
      const temperature = cooler(heated)
      const gap = 1 / temperature
      const power = Math.exp(gap)
      const p = power / (power + 1)

      // Step 1. Cut the sentence, name the pieces, hang the numbers.
      const cut = [k(0, 0, 0.3, 0.45), k(0, 0, 0.5, 0.65)]
      words.forEach((block, i) => {
        const apart = [0.2 * cut[0], 0, -0.2 * cut[1]][i]
        block.move([0.2, 0, -0.2][i] - apart).glow(0.7 * bump(k.raw(0, 0, 0.4 + i * 0.14, 0.72 + i * 0.14), 0.3))
        tokenNames[i].fade(k(0, 0, 0.58 + i * 0.08, 0.68 + i * 0.08) * (1 - k(0, 1, 0.02, 0.1)))
      })
      // The sentence leaves the picture during the close-up on the two rows.
      const kept = 1 - k(1, 0, 0, 0.12) * (1 - k(2, 0, 0, 0.14))
      for (const item of [shelf, ...words]) item.fade(kept)
      blades.forEach((blade, i) => {
        const fall = k(0, 0, 0.16 + i * 0.2, 0.34 + i * 0.2)
        blade.move(0, 1.2 * (1 - fall)).fade(k(0, 0, 0.12 + i * 0.2, 0.2 + i * 0.2) * (1 - k(0, 0, 0.42 + i * 0.2, 0.52 + i * 0.2)))
      })
      tags.forEach((block, i) => {
        const hang = k(0, 1, 0.12 + i * 0.13, 0.26 + i * 0.13)
        block.move(0, 0.75 * (1 - hang), -0.5 * (1 - hang)).fade(clamp(hang * 2) * kept)
      })

      // The table lights up once each token has its number. A number finds its row, and a copy of the row leaves.
      const gone = k(1, 0, 0, 0.14)
      const shown = k(0, 1, 0, 0.16)
      const asleep = 0.75 * (1 - k(0, 1, 0.55, 0.75))
      const digest = k(0, 3, 0.02, 0.16)
      for (const item of [back, table, tableName, ...rowNames]) item.dim(Math.max(asleep, 0.6 * digest)).fade(shown * (1 - gone))
      const searching = k(0, 2, 0.02, 0.12)
      for (let i = 0; i < 6 * ROWS; i++)
        table.set(i, { color: c.weight, amount: shadeOf(i) * (ids.includes(Math.floor(i / 6) + 1) ? 1 : 1 - 0.75 * searching) })
      // The last row number makes room for the three numbers that arrive.
      rowNames[1].fade(shown * (1 - searching))
      vectors.forEach((row, i) => {
        const found = k(0, 2, 0.07 + i * 0.24, 0.18 + i * 0.24)
        const pour = k(0, 2, 0.18 + i * 0.24, 0.38 + i * 0.24)
        const sink = k(0, 3, 0.14 + i * 0.07, 0.4 + i * 0.07)
        for (let j = 0; j < 6; j++) {
          const go = stagger(pour, j, 6, 0.6)
          const rest = row.home(j)
          const column = Math.max(MODEL[1], 1.3 - 0.375 * j - 2.7 * sink)
          const swallowed = sink > 0 && column === MODEL[1]
          const x = mix(TABLE[0] + (j - 2.5) * 0.47, T(i), go)
          const y = mix(rowY(ids[i]), column, go) + 0.5 * go * (1 - go)
          row.set(j, { color: c.weight, amount: shadeOf((ids[i] - 1) * 6 + j), offset: [x - rest.x, y - rest.y, 0.34 + 3 * go * (1 - go) - rest.z], scale: swallowed ? 0 : 1 + 0.48 * go })
        }
        row.glow(0.8 * bump(k.raw(0, 2, 0.14 + i * 0.24, 0.42 + i * 0.24), 0.3)).fade(found > 0.98 ? 1 - k(0, 3, 0.5, 0.54) : 0)
        vectorNames[i].fade(k(0, 2, 0.36 + i * 0.24, 0.44 + i * 0.24) * (1 - k(0, 3, 0, 0.08)))
        // The number stays beside its row, so the learner can check the match.
        const lift = 4 * found * (1 - found)
        keys[i].place(mix(T(i) + 0.2, edge, found), mix(1.95, rowY(ids[i]), found), 0.6 + 0.5 * lift).dim(0.6 * digest).fade((found > 0 ? 1 : 0) * (1 - gone))
      })

      // The model works, and the summary comes out: two numbers that become the two scores.
      const work = bump(k.raw(0, 3, 0.26, 0.74), 0.25)
      engine.fade(digest * (1 - gone)).move(0, -0.4 * (1 - digest)).tone(c.compute, 0.85 * work).glow(0.5 * work)
      const made = k(0, 3, 0.58, 0.78)
      const sent = [k(1, 0, 0.12, 0.3), k(1, 0, 0.34, 0.52)]
      // Both numbers rise into the close-up, so the second one waits in full view.
      const waiting = mix(mix(MODEL[1], -2.45, made), -1.7, k(1, 0, 0.08, 0.2))
      numbers.forEach((block, i) => {
        block
          .place(mix(SUMMARY[i], -3.86, sent[i]), mix(waiting, LANE[i], sent[i]), 0.25 + 2.4 * sent[i] * (1 - sent[i]))
          .fade(made > 0 ? 1 : 0)
          .glow(0.6 * bump(k.raw(0, 3, 0.7, 1), 0.3))
      })
      summaryName.fade(k(0, 3, 0.76, 0.86) * (1 - k(1, 0, 0.02, 0.1)))

      // Step 2. Scores as lengths. The part they share goes out, the gap stays lit, and exp turns it into a positive length.
      const unit = mix(1, WIDE, k(2, 0, 0, 0.2))
      const step = unit * gap
      names.forEach((block, i) => block.fade(k(1, 0, 0.04, 0.16)).move(-0.8 * (1 - k(1, 0, 0.04, 0.18))))
      const grown = [k(1, 0, 0.3, 0.46), k(1, 0, 0.52, 0.66)]
      const shared = k(1, 1, 0.2, 0.42)
      common.forEach((item, i) => item.span(0, step * (i ? grown[1] : clamp(grown[0] * 2)), 1 - 0.55 * shared).tone(c.base, shared))
      extra.span(step, step * clamp(grown[0] * 2 - 1)).glow(0.5 * bump(k.raw(1, 1, 0.3, 1), 0.25))
      // The division takes the place of the old calculation, then the new one is written.
      const replaced = 1 - k(2, 2, 0.28, 0.36) + k(2, 2, 0.66, 0.74)
      gapName
        .place(start + step, LANE[0] + 0.96, 0.5)
        .write(t('gap ', 'écart ') + n(gap))
        .fade(k(1, 1, 0.42, 0.55) * (1 - k(2, 0, 0, 0.05) + k(2, 0, 0.24, 0.34)) * replaced)

      // A note first shows the dot product, then the subtraction, then the division by the temperature.
      const turned = k(1, 1, 0.24, 0.56)
      const value = [power, 1]
      const risen = [k(1, 2, 0.15, 0.45), k(1, 2, 0.5, 0.75)]
      const amber = (v) => [String(v), c.value]
      const purple = (v) => [String(v), c.weight]
      const scoreText = (i) =>
        heated > 0
          ? `${2 - i} ÷ ${n(temperature)} = ${n((2 - i) * gap)}`
          : turned < 0.5
            ? [amber(2), ' × ', purple(1 - i), ' + ', amber(1), ' × ', purple(i), ` = ${2 - i}`]
            : `${2 - i} − 1 = ${1 - i}`
      powers.forEach((item, i) => item.span(0, unit * value[i] * risen[i]))
      const seen = [1 - k(2, 0, 0, 0.05), k(2, 0, 0.24, 0.34)]
      notes.forEach(({ score, power: labels }, size) =>
        [0, 1].forEach((i) => {
          score[i]
            .place(start + step * (2 - i) + 0.12, LANE[i] + HALF, 0.5)
            .write(scoreText(i))
            .fade(k(1, 0, 0.46 + i * 0.2, 0.56 + i * 0.2) * Math.min(1, Math.abs(1 - 2 * turned) * 1.5) * seen[size] * replaced)
          labels[i]
            .place(start + unit * value[i] + 0.12, LANE[i] - HALF, 0.5)
            .write(['exp(', [n(i ? 0 : gap), c.value], `) = ${short(value[i])}`])
            .fade(clamp(risen[i] * 4 - 3) * seen[size])
        }),
      )

      // The band. Each bar goes down, then left, blue first. full: stretched to 100%. bent: closed into a ring.
      const full = k(1, 3, 0.55, 0.8)
      const bent = k(2, 0, 0.04, 0.32)
      const length = mix(power + 1, L, full)
      const parts = [[0, p], [p, 1]]
      const height = mix(mix(0.38, 0.9, full), 0.9, bent)
      // It slides right before it curls, so its left end stays clear of the two rows.
      const origin = [mix(FLAT[0], HUB[0], 1 - (1 - bent) ** 2.5) - HUB[0], mix(FLAT[1], HUB[1] - R, bent) - HUB[1]]
      const middles = bands.map((band, i) => {
        const [a, b] = parts[i]
        // On the strip, u is measured from the middle of the full 100%.
        const from = -L / 2 + a * length
        const to = -L / 2 + b * length
        const lowered = k(1, 3, 0.06 + i * 0.14, 0.2 + i * 0.14)
        const joined = k(1, 3, 0.12 + i * 0.14, 0.24 + i * 0.14)
        const inRow = start - FLAT[0]
        const u0 = mix(inRow, from, joined)
        const u1 = mix(inRow + value[i], to, joined)
        const y = mix(LANE[i] - HALF - HUB[1], origin[1], lowered)
        const point = band.mesh.shape({ x: origin[0], y, z: 0.27 + 0.6 * bump(lowered, 0.3) + 0.7 * bump(k.raw(2, 0, 0.01, 0.34), 0.25), from: u0, to: u1, h: height, d: 0.4, bend: bent, total: L })
        band.fade(k.since(1, 3) && lowered > 0 ? 1 : 0)
        if (kit.flat) {
          band.mesh.userData.curve = bent > 0.2 ? Array.from({ length: 25 }, (_, j) => new Vector3(...point(mix(u0, u1, j / 24), 0), 0.5)) : null
          band.mesh.userData.drawn = 1
        }
        return point((u0 + u1) / 2, 0)
      })
      totalNote
        .place(FLAT[0] - L / 2 + length + 0.15, FLAT[1], 0.5)
        .write(`${short(power)} + 1 = ${short(power + 1)}`)
        .fade(k(1, 3, 0.37, 0.43) * (1 - k(1, 3, 0.53, 0.58)))
      stripShares.forEach((label, i) =>
        label
          .write(i ? pct(1 - p) : `${short(power)} ÷ ${short(power + 1)} = ${pct(p)}`)
          .fade(k(1, 3, 0.76, 0.86) * (1 - k(2, 0, 0, 0.04))),
      )

      // Step 3. The wheel turns clockwise. f counts turns, and its fraction is the place under the pointer.
      const turnOf = (s, b, from, to) => 1 - (1 - ease(k.raw(s, b, from, to))) ** 1.7
      const windows = [[2, 0, 0.38, 0.74], [2, 1, 0.05, 0.36], [2, 1, 0.48, 0.79], [2, 3, 0.05, 0.38]]
      const places = [0.9, 0.86, LANDING, spot.value]
      const f = windows.reduce((at, window, i) => mix(at, 2 * (i + 1) + places[i], turnOf(...window)), 0)
      wheel.turn(0, 0, -2 * Math.PI * f)
      const moving = windows.reduce((most, window) => Math.max(most, bump(k.raw(...window), 0.06)), 0)
      const ready = k(2, 0, 0.2, 0.34)
      for (const item of [disc, pointer, hub, ...stand, ...pegs]) item.fade(ready)
      const stopped = windows.filter((window) => k.raw(...window) >= 1).length
      const under = (place) => (place < p ? 0 : 1)
      const result = stopped ? under(places[stopped - 1]) : -1
      const still = 1 - moving
      const known = result >= 0 && still > 0.9
      hub.write(known ? ending[result] : '').tone(known ? INK[result] : c.base, known ? 1 : 0).glow(0.4 * windows.reduce((most, [s, b, , to]) => Math.max(most, bump(k.raw(s, b, to, to + 0.14), 0.3)), 0))
      shares.forEach((label, i) => {
        const [x, y] = middles[i]
        const a = -2 * Math.PI * f
        label
          .write(pct(i ? 1 - p : p))
          .place(HUB[0] + x * Math.cos(a) - y * Math.sin(a), HUB[1] + x * Math.sin(a) + y * Math.cos(a), 0.7)
          .fade((stopped ? 1 : 0) * still * (1 - bump(k.raw(2, 3, 0.4, 0.62), 0.15)))
      })

      // Each result leaves the hub and joins the row of draws.
      const leave = [k(2, 0, 0.78, 0.92), k(2, 1, 0.37, 0.47), k(2, 1, 0.81, 0.93)]
      const cleared = k(2, 2, 0, 0.08)
      drawn.forEach((block, i) => {
        const go = leave[i]
        const which = places[i] < chance(1) ? 0 : 1
        block
          .place(mix(HUB[0], -5.1 + 1.75 * i, go), mix(HUB[1], FLAT[1], Math.sqrt(go)), 0.25 + 3 * go * (1 - go) + 0.5 * (1 - go))
          .write(ending[which])
          .tone(INK[which])
          .fade(go > 0 ? 1 - cleared : 0)
      })
      drawsName.fade(k(2, 0, 0.74, 0.84) * (1 - cleared))

      // The thermometer takes the place of the draws. Its value flies to both scores and divides them.
      const warm = k(2, 2, 0.06, 0.16)
      for (const item of [tube, bulb]) item.fade(warm)
      mercury.fade(warm).stretch(shownHeat / 3.2)
      heatName.write(t('temperature ', 'température ') + n(shownHeat)).fade(warm)
      divisors.forEach((token, i) => {
        const fly = k(2, 2, 0.32, 0.5)
        token
          .write(`÷ ${n(heat.value)}`)
          .place(mix(-2.3, start + WIDE * (2 - i) + 0.12, fly), mix(-2.6, LANE[i] + HALF + 0.12, fly), 0.7 + 1.6 * fly * (1 - fly))
          .fade(k(2, 2, 0.28, 0.33) * (1 - k(2, 2, 0.54, 0.62)))
      })
      ratio
        .write([[short(power), INK[0]], ` ÷ ${short(power + 1)} = `, [pct(p), INK[0]]])
        .fade(k(2, 2, 0.74, 0.86))

      // The last draw enters the sentence. The model reads every word again, then a new place opens.
      const enter = k(2, 3, 0.42, 0.6)
      const last = under(spot.value)
      added
        .place(mix(HUB[0], T(3), enter), mix(HUB[1], 2.76, enter), 0.2 + 3 * enter * (1 - enter) + 0.6 * (1 - enter))
        .write(ending[last])
        .tone(INK[last])
        .fade(enter > 0 ? 1 : 0)
      slots[0].fade(kept * (1 - k(2, 3, 0.52, 0.6)))
      newTag.write(last ? '5' : '9').fade(k(2, 3, 0.58, 0.64))
      if (k.on(2, 3))
        [...words, added].forEach((block, i) => {
          const read = bump(k.raw(2, 3, 0.62 + i * 0.05, 0.76 + i * 0.05), 0.35)
          block.glow(read).lift(0.1 * read)
        })
      slots[1].fade(k(2, 3, 0.82, 0.92))

      // Eyes on the wheel while it turns, then on the rows when temperature changes them.
      const rows = [names, numbers, common, extra, powers, gapName, notes.flatMap(({ score, power: labels }) => [...score, ...labels])]
      const aside = 0.6 * k(2, 0, 0.02, 0.2) * (1 - k(2, 2, 0, 0.14))
      if (aside > 0) for (const item of rows.flat()) item.dim(aside)
      shelf.dim(0.3)
    },
  }
}

// One neuron: a box becomes a point, its weighted marks lift it, and the bias sets the level it must reach.
// Boxes (0, 2), (1, 1), (2, 0). Weights 2 and 1, bias −3: scores −1, 0, 1. After one correction: 0, 2, 4.
import { BoxGeometry, Color, Mesh, MeshStandardMaterial } from 'three'

export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, ease, stagger, bump } = kit
  // The learner's neuron: weight of a scratch, threshold, and a scale applied to everything.
  const scratch = kit.smooth(2)
  const level = kit.smooth(3)
  const scale = kit.smooth(1)
  let chosen = [1, 1]

  // Faces tilted towards the light need a darker color to look the same as the others.
  const soft = (color) => '#' + new Color(color).lerp(new Color('#0b1b29'), 0.3).getHexString()
  const samples = [
    [0, 2],
    [1, 1],
    [2, 0],
  ]

  // ---- The map. x counts scratches, y counts stains. A pillar is as tall as 2x + y. ----
  const X = (x) => 0.9 + 1.36 * x
  const Z = (y) => 2.3 - 1.2 * y
  const MID = X(1.5)
  const U = 0.3
  const GROUND = 0.07
  const TALL = 13 * U + GROUND
  const ground = kit.floor({ w: 13.4, d: 7.7, at: [-0.55, 0.55] })
  const map = kit.block({ at: [MID, 0.01, -0.1], size: [5.6, 0.02, 6.1], color: c.deep, shadow: false })
  const spots = Array.from({ length: 20 }, (_, i) => [i % 4, Math.floor(i / 4)])
  const pillars = spots.map(([x, y], i) =>
    kit.block({ at: [X(x), TALL / 2, Z(y)], size: [0.88, TALL, 0.8], color: c.base, text: '', textSize: 0.56, pick: i }),
  )
  // Text painted on the floor: the block that carries it lies just under the surface.
  const paint = (x, z, w, text, color = c.muted, turn = 0) =>
    kit.block({ at: [x, -0.012, z], size: [w, 0.02, 0.6], turn: [0, turn, 0], color: c.plate, text, textSize: 0.5, textColor: color, shadow: false })
  const axis = [
    ...[0, 1, 2, 3].map((v) => paint(X(v), 3.6, 0.6, String(v))),
    ...[0, 1, 2, 3, 4].map((v) => paint(X(0) - 0.92, Z(v), 0.5, String(v))),
  ]
  const titles = [
    paint(MID, 4.09, 2.9, t('scratches x', 'rayures x'), c.text),
    paint(X(0) - 1.5, -0.1, 2.9, t('stains y', 'taches y'), c.text, Math.PI / 2),
  ]

  // The threshold is a sheet of glass. A pillar that reaches it scores 0 or more.
  // It overhangs the front, so that its edge does not cross the numbers of the first row.
  const [BACK, FRONT] = [-3.1, 3.5]
  const glass = kit.group({ at: [MID, 0, (BACK + FRONT) / 2] })
  const deep = FRONT - BACK
  const pane = kit.block({ parent: glass, size: [5.5, 0.03, deep], color: c.weight, shadow: false })
  ;[
    [0, deep / 2, 5.56, 0.06],
    [0, -deep / 2, 5.56, 0.06],
    [2.75, 0, 0.06, deep],
    [-2.75, 0, 0.06, deep],
  ].forEach(([x, z, w, d]) => kit.block({ parent: glass, at: [x, 0, z], size: [w, 0.05, d], color: c.weight, shadow: false }))
  const TAG = t(1.9, 1.35)
  const plaque = kit.block({ at: [0.4 - TAG / 2, 1, FRONT], size: [TAG, 0.46, 0.05], turn: [-0.7, 0, 0], face: 'front', color: soft(c.weight), text: '', textSize: 0.36 })

  // Where the glass meets the slope. It follows the weights, so its length and angle change.
  const boundary = kit.custom(new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial({ color: c.value, roughness: 0.4 })))
  boundary.material.depthTest = false
  boundary.mesh.renderOrder = 10
  const pivot = kit.ball({ at: [X(0), 1, Z(3)], r: 0.13 })
  const lineLabel = kit.label({ at: [X(0) - 0.35, 2, -2.9], anchor: 'bottom', color: c.value, text: 'y = 3 − 2x' })
  // Part of the line a·x + b·y = k that lies on the map, from the back to the front.
  const crossing = (a, b, k) => {
    const points = [-0.5, 3.5].map((x) => [x, (k - a * x) / b]).filter(([, y]) => y >= -0.5 && y <= 4.5)
    if (a > 1e-3) points.push(...[-0.5, 4.5].map((y) => [(k - b * y) / a, y]).filter(([x]) => x >= -0.5 && x <= 3.5))
    points.sort((p, q) => p[0] - q[0])
    return points.length > 1 ? [points[0], points[points.length - 1]] : null
  }

  // ---- The neuron's desk, tilted towards the reader. ----
  const TILT = 0.7
  const BIG = 1.2
  const AT = [-3.98, 2.2, 1.15]
  const desk = kit.group({ at: AT, turn: [-TILT, 0, 0] })
  desk.rest.scale.setScalar(BIG)
  const onDesk = (x, y, z) => [
    AT[0] + BIG * x,
    AT[1] + BIG * (y * Math.cos(TILT) + z * Math.sin(TILT)),
    AT[2] + BIG * (z * Math.cos(TILT) - y * Math.sin(TILT)),
  ]
  const board = kit.block({ parent: desk, at: [0, 0, -0.1], size: [4.5, 4.6, 0.2], color: c.deep, radius: 0.09, rough: 0.8 })
  const chip = (x, y, w, color, text) =>
    kit.block({ parent: desk, at: [x, y, 0.1], size: [w, 0.5, 0.2], color: soft(color), face: 'front', text, textSize: 0.34 })
  const word = (x, y, w, text, color = c.text, textSize = 0.3) =>
    kit.block({ parent: desk, at: [x, y, -0.012], size: [w, 0.4, 0.02], color: c.deep, face: 'front', text, textSize, textColor: color, shadow: false, rough: 0.8 })

  // First page of the desk: the table of counts, one row per box.
  const PAGE = [0.62, -0.46, -1.54]
  const TALLY = [0, 1.48]
  const tableHeads = [
    word(-1.45, 1.7, 1.2, t('box', 'boîte'), c.muted),
    ...[t('scratches\nx', 'rayures\nx'), t('stains\ny', 'taches\ny')].map((text, i) =>
      kit.block({ parent: desk, at: [TALLY[i], 1.72, -0.012], size: [1.4, 0.8, 0.02], color: c.deep, face: 'front', text, textSize: 0.29, textColor: c.text, shadow: false, rough: 0.8 }),
    ),
  ]
  const lines = PAGE.map((y) => kit.block({ parent: desk, at: [0, y + 0.56, 0.01], size: [4.1, 0.02, 0.02], color: c.base, shadow: false }))

  // Second page: one box goes through the neuron. One row per input, then the total.
  const ROW = [1.42, 0.82, 0.22]
  const LOW = [-0.42, -0.96, -1.5, -2.03]
  const COL = { value: 0.02, weight: 0.92, points: 1.82 }
  const names = [t('scratches x', 'rayures x'), t('stains y', 'taches y'), t('bias', 'biais')].map((text, i) => word(-1.32, ROW[i], 1.7, text))
  const heads = [
    word(-1.32, 2, 1.7, ''),
    word(COL.value, 2, 0.95, '', c.muted, 0.245),
    word(COL.weight, 2, 0.95, '', c.muted, 0.245),
    word(COL.points, 2, 0.84, '', c.muted, 0.245),
  ]
  const values = [0, 1, 2].map((i) => chip(COL.value, ROW[i], 0.66, i === 2 ? c.base : c.value, '1'))
  const weights = [0, 1, 2].map((i) => chip(COL.weight, ROW[i], 0.66, c.weight, '2'))
  const points = [0, 1, 2].map((i) => chip(COL.points, ROW[i], 0.66, c.base, '2'))
  const signs = [0, 1].map((i) => [word((COL.value + COL.weight) / 2, ROW[i], 0.23, '×'), word((COL.weight + COL.points) / 2, ROW[i], 0.23, '=')])
  const rule = kit.block({ parent: desk, at: [0, -0.13, 0.02], size: [4.1, 0.03, 0.03], color: c.muted })
  const lowNames = ['score z', t('answer', 'réponse'), t('label', 'étiquette'), t('error', 'erreur')].map((text, i) => word(-1.32, LOW[i], 1.7, text))
  const total = chip(COL.points, LOW[0], 0.66, c.value, '0')
  const answer = chip(0.92, LOW[1], 2.46, c.base, '')
  const truth = chip(0.92, LOW[2], 2.46, c.compute, t('1: recheck', '1 : à contrôler'))
  const fixes = [0, 1, 2].map((i) => kit.token({ parent: desk, at: [COL.points, ROW[i], 0.3], size: 's', text: `+ 1 × ${i === 1 ? 0 : 1}` }))
  const error = chip(0.92, LOW[3], 2.46, c.alert, '1 − 0 = 1')

  // Last page: three boxes, two neurons, six scores. A row of counts meets a column of weights.
  const GRID = [-0.8, -1.38, -1.96]
  const gridHeads = ['x', 'y'].map((text, i) => word(-1.22 + 0.55 * i, -0.36, 0.4, text, c.muted, 0.28))
  const before = [2, 1, -3].map((v, i) => chip(COL.value, ROW[i], 0.66, c.weight, n(v)))
  // The counts serve the first page and the last one.
  const counts = samples.map((s, i) => s.map((v, j) => chip(-1.22 + 0.55 * j, GRID[i], 0.5, c.value, String(v))))
  const old = samples.map(([x, y], i) => 2 * x + y - 3).map((z, i) => chip(COL.value, GRID[i], 0.66, z >= 0 ? c.compute : c.base, n(z)))
  const fresh = samples.map(([x, y]) => 3 * x + y - 2).map((z, i) => chip(COL.weight, GRID[i], 0.66, z >= 0 ? c.compute : c.base, n(z)))
  const answers = ['0 → 1', '1 → 1', '1 → 1'].map((text, i) => word(COL.points, GRID[i], 0.84, text, i ? c.text : c.alert))

  // ---- Boxes with visible marks. A white line is a scratch, a dark spot is a stain. ----
  const parcel = ([x, y], at, parent) => {
    const group = kit.group({ at, parent })
    kit.block({ parent: group, size: [1.2, 0.88, 0.86], color: c.copper, rough: 0.8 })
    kit.block({ parent: group, at: [0, 0.44, 0], size: [0.22, 0.02, 0.87], color: '#e6bd8d' })
    const marks = [...Array(x).fill('scratch'), ...Array(y).fill('stain')]
    marks.forEach((kind, i) => {
      const dx = marks.length > 1 ? (i ? 0.28 : -0.28) : 0
      if (kind === 'scratch') kit.block({ parent: group, at: [dx, 0, 0.44], size: [0.1, 0.66, 0.03], color: c.text, turn: [0, 0, -0.5] })
      else kit.block({ parent: group, at: [dx, 0, 0.44], size: [0.38, 0.03, 0.38], round: true, color: '#33180c', rough: 1, turn: [Math.PI / 2, 0, 0] })
    })
    return group
  }
  const icons = samples.map((s, i) => parcel(s, [-1.45, PAGE[i], 0.26], desk))
  const LARGE = 1.4
  const start = [0.95, 2.95, 4.95].map((x) => [x, 0.44 * LARGE, 1.5])
  const parcels = samples.map((s, i) => parcel(s, start[i]))
  const carried = samples.map((s) => s.map((v) => kit.token({ at: [0, 0, 0], size: 'l', text: String(v) })))
  const tags = samples.map((s, i) => kit.label({ at: [X(s[0]), 1, Z(s[1])], anchor: 'bottom', size: 's', text: `(${s})` }))
  const missed = parcel([1, 0], [X(1), 1, Z(0)])
  const verdict = kit.token({ at: [X(1), 1, Z(0)], size: 's', text: t('label: 1', 'étiquette : 1'), color: c.compute })
  // Purple slabs lift a box: 2 points per scratch, 1 point per stain.
  const slabs = samples.map(([x, y]) =>
    [...Array(x).fill(true), ...Array(y).fill(false)].map((big) => ({
      big,
      block: kit.block({ at: [X(x), 1.5 * U, Z(y)], size: [0.82, 3 * U, 0.72], color: c.weight }),
      points: kit.block({ at: [X(x), 0, Z(y)], size: [0.5, 0.28, 0.01], face: 'front', color: c.weight, text: '2', textSize: 0.32, shadow: false }),
    })),
  )
  const pin = kit.token({ at: [X(1), 1, Z(1)], anchor: 'top', size: 12, text: '(1, 1)' })
  const swept = kit.token({ at: [X(0), 1, Z(2)], anchor: 'top', size: 12, text: '(0, 2)', color: c.alert })

  const wide = (top) => [-6.4, 0, 4.1, 5.5, top, -2.8]
  const intro = { on: [board, [0.05, 0, 2.2, 5.85, 1.3, 0.8]], yaw: -4, pitch: 34, pad: 0.05 }
  const place = { on: [wide(1.2), board], yaw: -5, pitch: 42, pad: 0.03 }
  const relief = { on: [wide(2.7), board], yaw: -5, pitch: 44, pad: 0.03 }
  const both = { on: [wide(2.3), board, lineLabel], yaw: -4, pitch: 52, pad: 0.03 }
  const close = { on: [board, [-6.4, 0, 3, X(1) + 0.5, 1.6, 0.4]], yaw: -4, pitch: 42 }

  return {
    steps: [
      {
        title: t('From a box to a score', 'De la boîte au score'),
        beats: [
          {
            shot: intro,
            say: t(
              'Count the marks on each box: scratches in column **x**, stains in column **y**. These are its **features**.',
              'Compte les défauts de chaque boîte : les rayures en colonne **x**, les taches en colonne **y**. Ce sont ses **caractéristiques**.',
            ),
          },
          {
            shot: place,
            say: t(
              'The two counts work like an address. Each box takes its place on the map: (0, 2), (1, 1) or (2, 0).',
              'Ces deux nombres servent d’adresse. Chaque boîte prend sa place sur la carte : (0, 2), (1, 1) ou (2, 0).',
            ),
          },
          {
            say: t(
              'A scratch lifts the box by 2, a stain by 1. These multipliers are the **weights** of the neuron.',
              'Une rayure soulève la boîte de 2, une tache de 1. Ces multiplicateurs sont les **poids** du neurone.',
            ),
          },
          {
            say: t(
              'The **bias** −3 sets the threshold at 3. The score z = 2x + y − 3 is the gap between the top of the pile and that level.',
              'Le **biais** −3 place le seuil à 3. Le score z = 2x + y − 3 mesure l’écart entre le haut de la pile et ce niveau.',
            ),
          },
        ],
      },
      {
        title: t('A straight boundary', 'Une frontière droite'),
        beats: [
          {
            shot: relief,
            say: t(
              'Every possible box gets its score. From 0 up, the **perceptron** answers 1: recheck. Below 0, it answers 0.',
              'Chaque boîte possible reçoit son score. À partir de 0, le **perceptron** répond 1 : à contrôler. Sinon, il répond 0.',
            ),
          },
          {
            shot: both,
            say: t(
              'The scores equal to 0 lie on a **straight line**: y = 3 − 2x. It separates the two answers.',
              'Les scores égaux à 0 se trouvent sur une **droite** : y = 3 − 2x. Elle sépare les deux réponses.',
            ),
          },
          {
            say: t(
              'Lower the bias to −4: the threshold rises. The whole line shifts by one stain and keeps the **same slope**.',
              'Baisse le biais à −4 : le seuil monte. Toute la droite se décale d’une tache et garde la **même pente**.',
            ),
          },
          {
            say: t(
              'Return to −3 and raise the scratch weight to 3. The line **pivots** around its point on the y axis.',
              'Reviens à −3 et monte le poids des rayures à 3. La droite **pivote** autour de son point sur l’axe y.',
            ),
          },
        ],
      },
      {
        title: t('Learn from one mistake', 'Apprendre d’une erreur'),
        beats: [
          {
            shot: place,
            say: t(
              'A person gave this box the **label** 1: recheck. Its score is −1, so the neuron answers 0. A mistake.',
              'Une personne a donné à cette boîte l’**étiquette** 1 : à contrôler. Son score vaut −1, le neurone répond 0. Erreur.',
            ),
          },
          {
            shot: close,
            say: t(
              'Each weight gains rate × **error × input**. Here the rate is 1. For the bias, the input is always 1.',
              'Chaque poids gagne taux × **erreur × entrée**. Ici, le taux vaut 1. Pour le biais, l’entrée vaut toujours 1.',
            ),
          },
          {
            shot: both,
            say: t(
              'The new score is 3 + 0 − 2 = **1**: corrected. But box (0, 2), with its two stains, now reaches the threshold too.',
              'Le nouveau score vaut 3 + 0 − 2 = **1** : corrigé. Mais la boîte (0, 2), avec ses deux taches, atteint maintenant le seuil.',
            ),
          },
          {
            say: t(
              'Score three boxes at once: one row per box, one column of weights per neuron, plus the bias. This is a **matrix product**.',
              'Calcule trois boîtes d’un coup : une ligne par boîte, une colonne de poids par neurone, plus le biais. C’est un **produit matriciel**.',
            ),
          },
        ],
      },
    ],
    explore: [1, 1, 1],
    hint: t(
      'Raise the threshold to 4. Which scratch weight brings box (1, 1) back to 0? Click other pillars to read their score.',
      'Monte le seuil à 4. Quel poids des rayures ramène la boîte (1, 1) à 0 ? Clique sur d’autres piliers pour lire leur score.',
    ),
    buttons: [
      {
        label: t('Threshold: 4', 'Seuil : 4'),
        on: () => level.target === 4,
        run() {
          kit.goto(1, 1)
          level.to(level.target === 4 ? 3 : 4)
          kit.say(
            level.target === 4
              ? t(`Every score drops by ${n(scale.target, 1)} and the line keeps its slope. ${tell()}`, `Chaque score baisse de ${n(scale.target, 1)} et la droite garde sa pente. ${tell()}`)
              : t(`Back to a threshold of ${n(3 * scale.target, 1)}. ${tell()}`, `Retour au seuil de ${n(3 * scale.target, 1)}. ${tell()}`),
          )
        },
      },
      ...[3, 0].map((value) => ({
        label: t('Scratch weight: ', 'Poids des rayures : ') + value,
        on: () => scratch.target === value,
        run() {
          kit.goto(1, 1)
          scratch.to(scratch.target === value ? 2 : value)
          const now = scratch.target
          const each = n(now * scale.target, 1)
          kit.say(
            now === 3
              ? t(`Each scratch adds ${each} points. The line pivots. ${tell()}`, `Chaque rayure ajoute ${each} points. La droite pivote. ${tell()}`)
              : now === 0
                ? t(`This neuron no longer sees scratches: only stains count. ${tell()}`, `Ce neurone ne voit plus les rayures : seules les taches comptent. ${tell()}`)
                : t(`The scratch weight is back to ${each}. ${tell()}`, `Le poids des rayures revient à ${each}. ${tell()}`),
          )
        },
      })),
      {
        label: t('Halve everything', 'Tout diviser par 2'),
        on: () => scale.target === 0.5,
        run() {
          kit.goto(1, 1)
          scale.to(scale.target === 1 ? 0.5 : 1)
          kit.say(
            scale.target === 1
              ? t(`Weights and bias are back to full size. ${tell()}`, `Poids et biais reprennent leur valeur. ${tell()}`)
              : t('Weights, bias and scores are halved. The line and every answer stay the same.', 'Poids, biais et scores sont divisés par 2. La droite et toutes les réponses restent les mêmes.'),
          )
        },
      },
    ],
    pick(i) {
      chosen = spots[i]
      kit.goto(1, 1)
      kit.say(tell())
    },
    reset() {
      scratch.set(2)
      level.set(3)
      scale.set(1)
      chosen = [1, 1]
    },
    update(k) {
      // Without WebGL, faces are sorted by their center: large plates would cover what stands on them.
      if (kit.flat) for (const plate of [ground, map, board]) plate.fade(0)
      // The lesson takes over from the learner's settings when it changes the neuron itself.
      const lead = k(1, 2, 0, 0.1)
      const near = (v) => Math.round(v * 2) / 2
      const own = [scratch.value * scale.value, scale.value, level.value * scale.value].map((v, i) => mix(v, [2, 1, 3][i], lead))
      const steeper = k(1, 3, 0.35, 0.8) - k(2, 0, 0, 0.12) + k(2, 2, 0.2, 0.5)
      const higher = k(1, 2, 0.25, 0.75) - k(1, 3, 0.05, 0.22) - k(2, 2, 0.2, 0.5)
      const [w, b, h] = [own[0] + steeper, own[1], own[2] + higher]
      // Text shows whole steps while the shapes glide.
      const [W, B, H] = [near(own[0]) + Math.round(steeper), near(own[1]), near(own[2]) + Math.round(higher)]
      const score = (x, y) => W * x + B * y - H
      // The last step keeps the previous page of the desk until that page has faded out.
      const learned = k.since(2) && k.raw(2, 0, 0, 0.1) >= 1
      const table = k(2, 3, 0, 0.12)

      // ---- The map appears once the boxes need an address. ----
      const laid = k(0, 1, 0, 0.14)
      if (!kit.flat) map.fade(laid)
      axis.forEach((text) => text.fade(laid))

      // Step 1. Count the marks into the table, find the place on the map, then lift each box by its points.
      const s1 = k(0, 2, 0.18, 0.42)
      const s2 = k(0, 2, 0.54, 0.78)
      const raise = k(0, 3, 0.12, 0.5)
      const shown = k(0, 3, 0.6, 0.72)
      const open = 1 - k(0, 2, 0, 0.1)
      tableHeads.forEach((head) => head.fade(open))
      lines.forEach((line) => line.fade(open))
      icons.forEach((icon) => icon.size(0.62).fade(open))
      samples.forEach(([x, y], i) => {
        const from = 0.08 + 0.28 * i
        const count = bump(k.raw(0, 0, from, from + 0.3), 0.3)
        const fly = k(0, 1, 0.16 + 0.22 * i, 0.4 + 0.22 * i)
        const pile = U * (w * x * s1 + b * y * s2)
        const landed = [X(x), GROUND + 0.27 + pile, Z(y)]
        const p = start[i].map((v, j) => mix(v, landed[j], fly))
        parcels[i].place(p[0], p[1] + 3.6 * fly * (1 - fly) + 0.16 * count, p[2]).size(mix(LARGE, 0.62, fly))
        parcels[i].fade(1 - k(1, 0, 0.02, 0.14))

        // Two numbers leave the box and land in its row. The row belongs to the box until the neuron takes one.
        const trip = k(0, 0, from + 0.05, from + 0.22)
        const arrived = k(0, 0, from + 0.21, from + 0.24)
        carried[i].forEach((token, j) => {
          const cell = onDesk(TALLY[j], PAGE[i], 0.3)
          const mark = [start[i][0] + (j ? 0.4 : -0.4), 0.8, start[i][2] + 0.7]
          const q = mark.map((v, a) => mix(v, cell[a], trip))
          token.place(q[0], q[1] + 2.4 * trip * (1 - trip), q[2]).fade(k(0, 0, from, from + 0.05) * (1 - arrived))
        })
        const taken = i === 1 ? k(0, 2, 0.02, 0.12) : 0
        counts[i].forEach((block, j) => {
          if (table > 0) block.fade(k(2, 3, 0.2 + 0.04 * i, 0.28 + 0.04 * i))
          else
            block
              .place(mix(TALLY[j], COL.value, taken), mix(PAGE[i], ROW[j], taken), 0.1)
              .size(mix(1.45, 1, taken))
              .fade(i === 1 ? arrived * (1 - k(0, 2, 0.12, 0.15)) : arrived * open)
              .glow(0.7 * bump(k.raw(0, 1, 0.1 + 0.22 * i, 0.46 + 0.22 * i), 0.25))
        })

        const studied = i === 1 && k.since(0, 2) && shown <= 0.5
        tags[i]
          .write(shown > 0.5 ? `z = ${n(score(x, y), 1)}` : `(${x}, ${y})`, shown > 0.5 && score(x, y) >= 0 ? c.compute : studied ? c.value : c.text)
          .place(p[0], p[1] + 0.36, p[2])
          .fade(k(0, 1, 0.38 + 0.22 * i, 0.46 + 0.22 * i) * (1 - k(1, 0, 0.02, 0.12)))

        let floor = GROUND
        slabs[i].forEach(({ big, block, points: label }) => {
          const tall = U * (big ? w * s1 : b * s2)
          block.place(X(x), floor + 1.5 * U, Z(y)).stretch(Math.max(0, tall - 0.025) / (3 * U)).fade(tall > 0.02 && k.step === 0 ? 1 : 0)
          label
            .write(n(big ? W : B, 1))
            .place(X(x), floor + tall / 2, Z(y) + 0.362)
            .fade((big ? k(0, 2, 0.38, 0.46) : k(0, 2, 0.74, 0.82)) * (k.step === 0 && tall > 0.12 ? 1 : 0))
          floor += tall
        })
      })

      // The map. Pillars rise from the front corner to the back one.
      const wave = k.raw(1, 0, 0.12, 0.75)
      const now = learned ? [1, 0] : chosen
      // Direction of a rising score on the floor. The boundary is at a right angle to it.
      const [gx, gz] = [w / 1.36, -b / 1.2].map((v) => v / Math.hypot(w / 1.36, b / 1.2))
      const drawn = k(1, 1, 0.22, 0.65)
      pillars.forEach((pillar, i) => {
        const [x, y] = spots[i]
        const up = stagger(wave, x + y, 8, 0.6)
        const z = w * x + b * y - h
        const yes = ease(1 + z / b) * up
        pillar.fade(laid).stretch((GROUND + U * (w * x + b * y) * up) / TALL).tone(c.compute, yes)
        if (score(x, y) === 0) pillar.glow(bump(k.raw(1, 1, 0.1, 0.8), 0.3))
        const text = up > 0.7 ? n(score(x, y), 1) : ''
        pillar.write(text, yes > 0.5 ? undefined : c.text)
        // The boundary crosses the pillars that score 0, so their number stands beside it.
        const aside = 0.27 * drawn * clamp(1.6 - (2 * Math.abs(z)) / b)
        pillar.print.mesh.position.x = clamp(aside * gx, -0.24, 0.24)
        pillar.print.mesh.position.z = clamp(aside * gz, -0.235, 0.235)
      })
      const height = GROUND + h * U * raise
      glass.place(MID, height - 0.03, (BACK + FRONT) / 2).fade(k(0, 3, 0.08, 0.2))
      pane.fade(0.24 * k(0, 3, 0.08, 0.2))
      plaque
        .write(t('threshold ', 'seuil ') + n(H, 1))
        .place(0.4 - TAG / 2, height - 0.2, FRONT + 0.1)
        .fade(k(0, 3, 0.5, 0.6))

      // The boundary line, computed from the current weights.
      const ends = crossing(w, b, h)
      if (ends && drawn > 0) {
        const [p, q] = ends.map(([x, y]) => [X(x), Z(y)])
        const tip = [mix(p[0], q[0], drawn), mix(p[1], q[1], drawn)]
        const [dx, dz] = [tip[0] - p[0], tip[1] - p[1]]
        boundary.place((p[0] + tip[0]) / 2, height + 0.04, (p[1] + tip[1]) / 2).turn(0, -Math.atan2(dz, dx), 0)
        boundary.object.scale.set(Math.max(Math.hypot(dx, dz), 0.01), 0.05, 0.09)
        boundary.glow(0.25)
      } else boundary.fade(0)
      const slope = near(W / B)
      lineLabel
        .write(slope ? `y = ${n(near(H / B), 1)} − ${slope === 1 ? '' : n(slope, 1)}x` : `y = ${n(near(H / B), 1)}`)
        .fade(k(1, 1, 0.65, 0.78) * (1 - k(2, 0, 0, 0.1)) + k(2, 2, 0.5, 0.6))
      pivot.place(X(0), height + 0.06, Z(h / b)).fade(k(1, 3, 0.24, 0.34) * (1 - k(2, 0, 0, 0.1))).glow(0.6)

      // ---- The desk computes one box: the chosen one, then the box that was misjudged. ----
      const calc = k(0, 2, 0.04, 0.14)
      const seen = k.step === 0 ? k(0, 2, 0.12, 0.15) : learned ? k(2, 0, 0.56, 0.66) * (1 - table) : 1 - k(2, 0, 0, 0.09)
      const rows = [k(0, 2, 0.38, 0.46), k(0, 2, 0.74, 0.82), k(0, 3, 0.44, 0.54)]
      const landedFix = k(2, 1, 0.68, 0.76)
      const applied = k(2, 2, 0.18, 0.28)
      const gain = learned && k.step === 2 && !k.since(2, 2) ? (landedFix > 0.5 ? 1 : 0) : 0
      const [dx, dy] = [now[0], now[1]]
      const shownWeights = learned ? [k.since(2, 2) ? 3 : 2 + gain, 1, k.since(2, 2) ? -2 : -3 + gain] : [W, B, -H]
      const entered = [k(0, 2, 0.1, 0.18), k(0, 2, 0.46, 0.54), k(0, 3, 0.04, 0.12)]
      weights.forEach((block, i) => block.write(n(shownWeights[i], 1)).fade(entered[i]))
      names.forEach((name, i) => name.fade(i === 2 ? entered[2] : calc))
      const fixing = k(2, 1, 0, 0.1) * (1 - applied)
      // The camera is close to the desk during the correction: the frame would cut the axis titles.
      titles.forEach((title) => title.fade(laid * (1 - fixing)))
      values.forEach((block, i) => block.write(i === 2 ? '1' : String(now[i])).fade(i === 2 ? fixing : seen))
      signs.forEach((pair, i) => pair.forEach((sign, j) => sign.fade((j ? (k.step === 0 ? rows[i] : seen) : seen * entered[i]) * (1 - fixing))))
      const terms = [shownWeights[0] * dx, shownWeights[1] * dy, shownWeights[2]]
      points.forEach((block, i) => block.write(n(terms[i], 1)).fade((k.step === 0 ? rows[i] : seen) * (1 - fixing)))
      const z = terms[0] + terms[1] + terms[2]
      const done = (k.step === 0 ? k(0, 3, 0.6, 0.72) : seen) * (1 - k(2, 1, 0.56, 0.66) * (1 - k(2, 2, 0.45, 0.55)))
      total.write(n(z, 1)).fade(done).glow(bump(k.raw(0, 3, 0.6, 1), 0.3))
      const wrong = learned && !k.since(2, 2)
      const replied = learned ? k(2, 0, 0.72, 0.8) : 1
      answer
        .write(z >= 0 ? t('1: recheck', '1 : à contrôler') : t('0: let through', '0 : laisser passer'))
        .tone(soft(z >= 0 ? c.compute : wrong ? c.alert : c.base), 1)
        .fade((k.step === 0 ? 0 : k.step === 1 ? k(1, 0, 0.75, 0.85) : seen * replied) * (learned ? done : 1))
      const judged = learned ? k(2, 0, 0.5, 0.54) * (1 - table) : 0
      truth.fade(judged)
      lowNames[0].fade(k.step === 0 ? k(0, 3, 0.52, 0.62) : 1 - table)
      lowNames[1].fade(k.step === 0 ? 0 : k.step === 1 ? k(1, 0, 0.7, 0.8) : 1 - table)
      lowNames[2].fade(learned ? k(2, 0, 0.3, 0.4) * (1 - table) : 0)
      rule.fade(k(0, 3, 0.52, 0.62))
      const ending = k(2, 3, 0.06, 0.16)
      const title = learned ? (seen > 0.5 ? '(1, 0)' : '') : `(${now[0]}, ${now[1]})`
      heads[0].write(title && ending < 0.5 ? t('box ', 'boîte ') + title : t('neuron', 'neurone'), title && ending < 0.5 ? c.value : c.weight).fade(calc)
      heads[1].write(ending > 0.5 ? t('before', 'avant') : seen > 0.5 ? (fixing > 0.5 ? t('input', 'entrée') : t('count', 'nombre')) : '').fade(calc)
      heads[2].write(ending > 0.5 ? t('after', 'après') : t('weight', 'poids')).fade(calc)
      heads[3].write(ending > 0.5 ? t('answer', 'réponse') : fixing > 0.5 ? t('add', 'ajout') : seen > 0.5 ? 'points' : '').fade(k.step === 0 ? rows[0] : 1)
      const top = (x, y) => GROUND + U * (w * x + b * y) + 0.02
      pin
        .write(`(${now[0]}, ${now[1]})`)
        .place(X(now[0]), top(...now), Z(now[1]) + 0.36)
        .fade(learned ? k(2, 2, 0.1, 0.2) * (1 - table) : k(1, 0, 0.8, 0.9) * seen)

      // While weights change, show which ones.
      weights[0].glow(bump(k.raw(0, 2, 0.1, 0.5), 0.2) + bump(k.raw(1, 3, 0.3, 1), 0.2))
      weights[1].glow(bump(k.raw(0, 2, 0.45, 0.85), 0.2))
      weights[2].glow(bump(k.raw(0, 3, 0.05, 0.6), 0.2) + bump(k.raw(1, 2, 0.15, 1), 0.2))

      // Step 3. A labelled box contradicts the neuron. The correction goes into the weights, then into the map.
      const drop = k(2, 0, 0.12, 0.3)
      const home = [X(1), GROUND + U * w + 0.27, Z(0)]
      const present = learned ? k(2, 0, 0.1, 0.17) * (1 - k(2, 2, 0.02, 0.14)) : 0
      missed.place(home[0], home[1] + mix(2.2, 0, drop), home[2]).size(0.62).fade(present)
      // The label travels from the box to its row on the desk.
      const post = k(2, 0, 0.34, 0.5)
      const tie = [home[0], home[1] + mix(2.2, 0, drop) + 0.62, home[2]]
      const slot = onDesk(0.92, LOW[2], 0.3)
      const v = tie.map((a, i) => mix(a, slot[i], post))
      verdict.place(v[0], v[1] + 2.4 * post * (1 - post), v[2]).fade(present * (1 - k(2, 0, 0.5, 0.55)))
      if (learned) pillars[1].tone(c.alert, k(2, 0, 0.72, 0.82) * (1 - k(2, 2, 0.4, 0.5)) * 0.85)
      if (k.since(2, 2)) pillars[1].tone(c.compute, k(2, 2, 0.4, 0.5))
      for (const item of [error, lowNames[3]]) item.fade(k(2, 1, 0.08, 0.2) * (1 - k(2, 2, 0, 0.1)))
      fixes.forEach((token, i) => {
        const slide = k(2, 1, 0.55 + 0.03 * i, 0.72 + 0.03 * i)
        token
          .place(mix(COL.points + 0.1, COL.weight, slide), ROW[i], 0.35)
          .fade(k(2, 1, 0.2 + 0.08 * i, 0.3 + 0.08 * i) * (1 - k(2, 1, 0.7 + 0.03 * i, 0.77 + 0.03 * i)))
        if (k.on(2, 1)) {
          values[i].glow(bump(k.raw(2, 1, 0.16 + 0.08 * i, 0.42 + 0.08 * i), 0.3))
          weights[i].glow(bump(k.raw(2, 1, 0.66, 1), 0.2))
        }
      })
      swept.place(X(0), top(0, 2), Z(2) + 0.36).fade(k(2, 2, 0.62, 0.74))
      if (k.since(2, 2)) pillars[8].glow(0.8 * bump(k.raw(2, 2, 0.5, 1), 0.2))

      // The three boxes line up on the desk. Each score is one row times one column.
      const cols = [k(2, 3, 0.4, 0.54), k(2, 3, 0.64, 0.78)]
      gridHeads.forEach((head) => head.fade(k(2, 3, 0.18, 0.26)))
      samples.forEach(([x, y], i) => {
        if (table > 0) {
          const away = k(2, 3, 0.08 + 0.04 * i, 0.26 + 0.04 * i)
          const from = [X(x), GROUND + U * (w * x + b * y) + 0.27, Z(y)]
          const to = onDesk(-1.86, GRID[i], 0.2)
          const p = from.map((a, j) => mix(a, to[j], away))
          parcels[i].place(p[0], p[1] + 2.4 * away * (1 - away), p[2]).size(mix(0.62, 0.48, away)).turn(-TILT * away, 0, 0).fade(k(2, 3, 0.02, 0.08))
        }
        before[i].fade(k(2, 3, 0.1, 0.2)).glow(bump(k.raw(2, 3, 0.34, 0.6), 0.25))
        old[i].fade(clamp(cols[0] * 3 - i))
        fresh[i].fade(clamp(cols[1] * 3 - i))
        answers[i].fade(k(2, 3, 0.8, 0.88))
        if (k.on(2, 3)) weights[i].glow(bump(k.raw(2, 3, 0.6, 0.86), 0.25))
      })
      if (k.since(2, 1)) kit.focus(0.7 * k(2, 1, 0, 0.12) * (1 - k(2, 2, 0, 0.12)), ground, desk, error, fixes, missed)
      if (k.on(2, 3)) kit.focus(0.6 * k(2, 3, 0, 0.12), ground, desk, parcels, pillars[8], pillars[5], pillars[2], swept, boundary, lineLabel)
    },
  }

  // The calculation of the chosen box, in words.
  function tell() {
    const [x, y] = chosen
    const [w, b, h] = [scratch.target * scale.target, scale.target, level.target * scale.target]
    const z = w * x + b * y - h
    const sum = `${n(w, 1)} × ${x} + ${b === 1 ? '' : n(b, 1) + ' × '}${y} − ${n(h, 1)} = ${n(z, 1)}`
    return z >= 0
      ? t(`Box (${x}, ${y}): ${sum}, recheck.`, `Boîte (${x}, ${y}) : ${sum}, à contrôler.`)
      : t(`Box (${x}, ${y}): ${sum}, let through.`, `Boîte (${x}, ${y}) : ${sum}, elle passe.`)
  }
}

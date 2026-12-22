// A training budget as a slab of bricks: weights wide, tokens deep, three products high.
// 7 × 140 and 14 × 70 billion use the same bricks: 5.88 × 10²¹ FLOP. Serving adds one layer per token.
export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, stagger, bump } = kit
  // The learner sets how many tokens are served (in layers of 70 billion) and whether training reads the text twice.
  const served = kit.smooth(1)
  const twice = kit.smooth(0)

  const kinds = [c.compute, c.weight, c.value] // forward, slope of the weight, signal for the previous layer
  const flop = (v) => `${n(v)} × 10²¹`
  const billion = t('B', ' Md')
  const weights = (v) => t(`${v}B weights`, `${v} Md de poids`)
  const tokens = (v) => t(`${v}B\ntokens`, `${v} Md\nde tokens`)
  kit.floor({ w: 17, d: 14.5, at: [0, -2.3] })

  // ---- Step 1. One weight, one token. Two lanes: the way forward at the back, the way back in front.
  const X = [-4.3, -1.45, 1.4]
  const BACK = -2.1
  const FRONT = 1.8
  const lanes = [
    kit.block({ at: [X[1], 0.03, -2.2], size: [8.7, 0.1, 3.2], color: c.deep, radius: 0.05 }),
    kit.block({ at: [X[1], 0.03, 1.7], size: [8.7, 0.1, 3.7], color: c.deep, radius: 0.05 }),
  ]
  const way = (z, text) => kit.label({ at: [X[0] - 1.35, 0.1, z], anchor: 'left', style: 'plain', size: 's', color: c.muted, text })
  const ways = [way(-0.86, t('forward →', 'aller →')), way(0.08, t('← back', '← retour'))]
  const cell = (x, z, color, text) => kit.block({ at: [x, 0.34, z], size: [2.4, 0.5, 1.8], color, text, textSize: 0.56 })
  const input = cell(X[0], BACK, c.base, 'x = 2')
  const weight = cell(X[1], BACK, c.weight, 'w = 3')
  const output = cell(X[2], BACK, c.compute, '3 × 2 = 6')
  const received = cell(X[2], FRONT, c.base, 'g = 4')
  const forWeight = cell(X[1], FRONT, c.weight, '4 × 2 = 8')
  const forInput = cell(X[0], FRONT, c.value, '4 × 3 = 12')
  const role = (x, z, text) =>
    kit.label({ at: [x, 0.4, z + (z < 0 ? -1 : 1.05)], anchor: z < 0 ? 'bottom' : 'top', style: 'plain', size: 's', text })
  const roles = [
    role(X[0], BACK, t('input', 'entrée')),
    role(X[1], BACK, t('weight', 'poids')),
    role(X[2], BACK, t('output', 'sortie')),
    role(X[2], FRONT, t('incoming slope', 'pente reçue')),
    role(X[1], FRONT, t('weight slope', 'pente du poids')),
    role(X[0], FRONT, t('signal', 'signal')),
  ]
  const wire = (points) => kit.path(points, { color: c.muted, width: 0.04, arrow: true })
  const forth = [0, 1].map((i) => wire([[X[i] + 1.2, 0.4, BACK], [X[i + 1] - 1.22, 0.4, BACK]]))
  const back = [1, 0].map((i) => wire([[X[i + 1] - 1.2, 0.4, FRONT], [X[i] + 1.22, 0.4, FRONT]]))
  const reuse = [
    wire([[X[0] + 0.7, 0.4, BACK + 0.92], [X[1] - 0.5, 0.4, FRONT - 0.95]]),
    wire([[X[1] - 0.5, 0.4, BACK + 0.92], [X[0] + 0.7, 0.4, FRONT - 0.95]]),
  ]
  const factorA = kit.token({ at: [0, 0.8, 0], text: '2' })
  const factorB = kit.token({ at: [0, 0.8, 0], text: '4' })

  // Each product leaves a brick. The three bricks are the cost of one weight for one token.
  const TOWER = [4.5, 0, -0.1]
  const BRICK = 0.76
  const pad = kit.block({ at: [TOWER[0], 0.03, TOWER[2]], size: [2.5, 0.1, 2.1], color: c.deep, radius: 0.05 })
  const tower = kit.group({ at: TOWER })
  const bricks = kinds.map((color, i) =>
    kit.block({ parent: tower, at: [0, 0.44 + i * BRICK, 0], size: [2.2, 0.72, 1.7], color, face: 'front', text: i ? t('back', 'retour') : t('forward', 'aller'), textSize: 0.57 }),
  )
  const sum = kit.label({ at: [TOWER[0], 0.2 + 3 * BRICK, TOWER[2] - 0.85], anchor: 'bottom', size: 'l', text: t('3 products', '3 produits') })
  const machine = [input, weight, output, received, forWeight, forInput, roles, forth, back, reuse, lanes, ways].flat()

  // ---- Steps 2 to 4. A module is 7 × 7 columns: 7 billion weights and 70 billion tokens.
  const P = 0.3
  const M = 7 * P
  const HIGH = 3 * P
  const EDGE = 0.35 // front edge of the training slabs
  const Z = [EDGE - M / 2, EDGE - 1.5 * M]
  const SERVE = EDGE + 1.2 + M / 2 // far enough for four green layers not to hide the training slab
  const XA = -4
  const XB = [-0.3, -0.3 + M]
  const MID = (XB[0] + XB[1]) / 2
  const side = P - 0.038
  const module = (x, y, z, layers = 3) =>
    kit.cells({ at: [x, y + 0.13, z], cols: 7, rows: 7, layers, size: [side, side, side], gap: 0.038, color: c.base })
  const small = Z.map((z) => module(XA, 0, z))
  const large = XB.map((x) => module(x, 0, Z[0]))
  const slice = kit.cells({ at: [XA, 0.13, EDGE - P / 2], cols: 7, rows: 1, layers: 3, size: [side, side, side], gap: 0.038, color: c.base })
  // Four times the budget: the slab first doubles in width, then in depth.
  const wider = Z.map((z) => module(XA + M, 0, z))
  const deeper = [XA, XA + M].flatMap((x) => Z.map((z) => module(x, 0, z - 2 * M)))
  const again = [...Z.map((z) => module(XA, HIGH + 0.05, z)), ...XB.map((x) => module(x, HIGH + 0.05, Z[0]))]
  const plates = [XA, ...XB].map((x) => module(x, 0, SERVE, 4))

  const edge = (points, color) => kit.path(points, { color, width: 0.03 })
  const widthA = edge([[XA - M / 2, 0.03, EDGE + 0.16], [XA + M / 2, 0.03, EDGE + 0.16]], c.weight)
  const depthA = edge([[XA - M / 2 - 0.16, 0.03, EDGE], [XA - M / 2 - 0.16, 0.03, EDGE - 2 * M]], c.text)
  const nameA = kit.label({ at: [XA, 0.02, EDGE + 0.3], anchor: 'top', color: c.weight, text: `N = ${weights(7)}` })
  const textA = kit.label({ at: [XA - M / 2 - 0.35, 0.1, EDGE - M], anchor: 'right', text: `D = ${tokens(140)}` })
  const budget = kit.label({
    at: [XA + M / 2 + 1.05, HIGH + 0.35, EDGE - 1.25 * M],
    anchor: 'left',
    size: 17.5,
    text: `2 × 6 × 7${billion} × 140${billion}\n= ${flop(11.76)} FLOP`,
  })
  const columnNote = kit.label({ at: [XA - 3 * P, HIGH + 0.12, EDGE - P / 2], anchor: 'bottom', style: 'plain', size: 's', color: c.muted, text: t('1 column =\n1B weights', '1 colonne =\n1 Md de poids') })
  const perWeight = kit.label({ at: [XA - M / 2 - 0.2, HIGH / 2, EDGE - P / 2], anchor: 'right', text: t('6 FLOP\nper weight', '6 FLOP\npar poids') })
  const perToken = kit.label({ at: [XA + M / 2 + 0.2, HIGH / 2, EDGE - P / 2], anchor: 'left', size: 17.5, text: t('1 token:\n42B FLOP', '1 token :\n42 Md de FLOP') })
  const scale = kit.label({ at: [XA + M / 2 + 0.35, 0.02, EDGE - 0.15], anchor: 'left', style: 'plain', size: 's', color: c.muted, text: t('1 row =\n10B tokens', '1 rangée =\n10 Md de tokens') })
  const bigName = kit.label({ at: [XA + M / 2, 0.02, EDGE + 0.3], anchor: 'top', color: c.weight, text: `2 × N = ${weights(14)}` })
  const bigText = kit.label({ at: [XA - M / 2 - 0.35, 0.1, EDGE - 2 * M], anchor: 'right', text: `2 × D = ${tokens(280)}` })
  const bigCost = kit.label({ at: [XA + 1.5 * M + 1, 0.4, EDGE - 2 * M], anchor: 'left', size: 17.5, text: `4 × ${flop(5.88)}\n= ${flop(23.52)} FLOP` })
  // A cross on top of the large slab shows four pieces of the first size.
  const cross = [
    [[XA + M / 2, HIGH + 0.02, EDGE - 0.02], [XA + M / 2, HIGH + 0.02, EDGE - 4 * M + 0.12]],
    [[XA - M / 2 + 0.02, HIGH + 0.02, EDGE - 2 * M], [XA + 1.5 * M - 0.08, HIGH + 0.02, EDGE - 2 * M]],
  ].map((points) => edge(points, c.text))
  // From the comparison on, one label under each slab gives both sides, so the slabs keep the width of the picture.
  const sides = (x, weightsB, tokensB) =>
    kit.label({ at: [x, 0.02, EDGE + 0.25], anchor: 'top', text: `${weights(weightsB)}\n${t(`${tokensB}B tokens`, `${tokensB} Md de tokens`)}` })
  const sidesA = sides(XA, 7, 140)
  const sidesB = sides(MID, 14, 70)
  const above = (x, z, weightsB, tokensB) =>
    kit.label({ at: [x, HIGH + 0.2, z], anchor: 'bottom', text: `6 × ${weightsB}${billion} × ${tokensB}${billion}\n= ${flop(5.88)} FLOP` })
  const costA = above(XA, EDGE - 2 * M, 7, 140)
  const costB = above(MID, EDGE - M, 14, 70)
  const equals = kit.label({ at: [(XA + XB[0]) / 2, 0.45, EDGE - 0.6 * M], style: 'plain', size: 'xl', text: '=' })
  // Trials: the same proportions, seven times smaller each way.
  const TRIAL = 3.5
  const trials = [
    [1, 2, XA],
    [2, 1, MID],
  ].map(([cols, rows, x]) => ({
    x,
    cells: kit.cells({ at: [x, 0.13, TRIAL], cols, rows, layers: 3, size: [side, side, side], gap: 0.038, color: c.base }),
    label: kit.label({ at: [x + 0.2 + 0.15 * cols, 0.1, TRIAL], anchor: 'left', color: c.alert, text: t('small trial\nloss?', 'petit essai\nperte ?') }),
  }))

  // Users: for each model, the cost of training stands above its slab, the cost of serving below its green layer.
  const trained = (weightsB, v) => `${weights(weightsB)}\n${t('train:', 'entraîner :')} ${flop(v)}`
  const TWICE = 2 * HIGH + 0.25
  const LEFT = XA - 0.3 // a little apart, so the two labels never touch on a phone
  const RIGHT = MID + 0.3
  const trainA = kit.label({ at: [LEFT, TWICE, EDGE - 2 * M], anchor: 'bottom', text: trained(7, 11.76) })
  const trainB = kit.label({ at: [RIGHT, TWICE, EDGE - M], anchor: 'bottom', text: trained(14, 11.76) })
  const places = [
    [XA, M],
    [MID, 2 * M],
  ].map(([x, w]) => kit.block({ at: [x, 0, SERVE], size: [w + 0.2, 0.06, M + 0.2], color: c.deep, radius: 0.03 }))
  // The total joins the cost of serving once both models have been served.
  const paidFor = (v, sum) => `${t('serve:', 'servir :')} ${v > 0.005 ? flop(v) : 0}${sum ? `\ntotal${t(':', ' :')} ${flop(sum)} FLOP` : ''}`
  const below = (x, v, sum) => kit.label({ at: [x, 0.02, SERVE + M / 2 + 0.25], anchor: 'top', color: c.compute, text: paidFor(v, sum) })
  const serveA = below(LEFT, 3.92, 12.74)
  const serveB = below(RIGHT, 7.84, 13.72)

  const one = { on: [lanes, pad, bricks, sum], yaw: -3, pitch: 47, pad: 0.02 }
  const row = { on: [slice, nameA, perToken, perWeight, columnNote], yaw: -10, pitch: 18, pad: 0.05 }
  const slab = { on: [small, again.slice(0, 2), nameA, textA, scale, budget], yaw: -24, pitch: 35, pad: 0.06 }
  const four = { on: [small, wider, deeper, bigName, bigText, bigCost], yaw: -16, pitch: 46 }
  const two = { on: [small, large, sidesA, sidesB, costA, costB], yaw: -6, pitch: 43, pad: 0.03 }
  const tests = { on: [small, large, costA, costB, trials.map((trial) => [trial.cells, trial.label])], yaw: -6, pitch: 43, pad: 0.03 }
  const pair = { on: [small, large, places, trainA, trainB, serveA, serveB], yaw: -5, pitch: 47, pad: 0.03 }

  // Colors of a stack of layers, and an optional entrance for each cell.
  const paint = (cells, colorOf, enter) => {
    if (cells.alpha < 0.005) return
    for (let i = 0; i < cells.count; i++) {
      const layer = Math.floor(i / (cells.cols * cells.rows))
      const a = enter ? enter(i, layer) : 1
      cells.set(i, { color: colorOf(layer), scale: a, offset: a < 1 ? [0, 0.6 * (1 - a), 0] : null })
    }
  }
  const three = (layer) => kinds[layer]

  return {
    steps: [
      {
        title: t('One product forward, two back', 'Un produit à l’aller, deux au retour'),
        beats: [
          {
            shot: one,
            say: t(
              'On the way forward, the layer multiplies its input by its weight: 3 × 2 = 6. That is **one product**.',
              'À l’aller, la couche multiplie son entrée par son poids : 3 × 2 = 6. Cela fait **un produit**.',
            ),
          },
          {
            say: t(
              'On the way back, a slope comes in: 4. Times the input 2, it gives the **slope of the weight**: 8.',
              'Au retour, une pente arrive : 4. Multipliée par l’entrée 2, elle donne la **pente du poids** : 8.',
            ),
          },
          {
            say: t(
              'The same slope times the weight 3 gives 12, the **signal** for the previous layer. The way back takes two products.',
              'La même pente × le poids 3 donne 12, le **signal** pour la couche d’avant. Le retour demande deux produits.',
            ),
          },
          {
            say: t(
              'In a matrix, each product comes with an addition: 2 operations, or 2 FLOP. One weight costs **6 FLOP** per token.',
              'Dans une matrice, chaque produit va avec une addition : 2 opérations, ou 2 FLOP. Un poids coûte donc **6 FLOP** par token.',
            ),
          },
        ],
      },
      {
        title: t('A slab of work: weights × text', 'Un pavé de calcul : poids × texte'),
        beats: [
          {
            shot: row,
            say: t(
              'A token goes through **every** weight. With 7 billion weights, it costs 6 × 7 = 42 billion FLOP.',
              'Un token passe par **tous** les poids. Avec 7 milliards de poids, il coûte 6 × 7 = 42 milliards de FLOP.',
            ),
          },
          {
            shot: slab,
            say: t(
              'Reading 140 billion tokens makes the slab longer. Its volume, **6 × N × D**, is the training budget: 5.88 × 10²¹ FLOP.',
              'Lire 140 milliards de tokens allonge le pavé. Son volume, **6 × N × D**, est le budget d’entraînement : 5,88 × 10²¹ FLOP.',
            ),
          },
          {
            say: t(
              'Read the same text twice and the work doubles, to 11.76 × 10²¹. The floor area stays the same: **no new text**.',
              'Relis le même texte : le travail double, à 11,76 × 10²¹. La surface au sol ne change pas : **aucun texte nouveau**.',
            ),
          },
        ],
      },
      {
        title: t('One budget, several shapes', 'Un budget, plusieurs formes'),
        beats: [
          {
            shot: four,
            say: t(
              'The Chinchilla study measured a **scaling law**: with 4 times the compute, double both the weights and the text.',
              'L’étude Chinchilla a mesuré une **loi d’échelle** : avec 4 fois plus de calcul, double à la fois les poids et le texte.',
            ),
          },
          {
            shot: two,
            say: t(
              'With a fixed budget, you must choose. To go from 7 to 14 billion weights, **cut the text in half**.',
              'À budget fixe, il faut choisir. Pour passer de 7 à 14 milliards de poids, on **coupe le texte en deux**.',
            ),
          },
          {
            shot: tests,
            say: t(
              'Same bricks, same budget: compute does not say which one learns better. **Small trials** of each shape measure their loss.',
              'Mêmes briques, même budget : le calcul ne dit pas lequel apprend le mieux. De **petits essais** de chaque forme mesurent la perte.',
            ),
          },
        ],
      },
      {
        title: t('Then users arrive', 'Puis les utilisateurs arrivent'),
        beats: [
          {
            shot: pair,
            say: t(
              'Answering users takes the **forward** pass only: 2 FLOP per weight. Serving 70 billion tokens adds 0.98 × 10²¹ FLOP.',
              'Répondre aux utilisateurs ne demande que l’**aller** : 2 FLOP par poids. Servir 70 milliards de tokens ajoute 0,98 × 10²¹ FLOP.',
            ),
          },
          {
            say: t(
              'For the same tokens, the model twice as large costs **twice as much**: 1.96. Total: 7.84 against 6.86 × 10²¹.',
              'Pour les mêmes tokens, le modèle deux fois plus gros coûte **le double** : 1,96. Total : 7,84 contre 6,86 × 10²¹.',
            ),
          },
        ],
      },
    ],
    explore: [3, 1, 1],
    hint: t(
      'Both models cost the same to train. How many tokens served before the large one costs more to serve than to train?',
      'Les deux modèles coûtent autant à entraîner. À partir de combien de tokens le gros coûte-t-il plus à servir qu’à entraîner ?',
    ),
    buttons: [
      ...[0, 1, 4].map((level) => ({
        label: level ? t(`Serve ${70 * level}B tokens`, `Servir ${70 * level} Md de tokens`) : t('Serve nobody', 'Ne servir personne'),
        on: () => served.target === level,
        run() {
          kit.goto(3, 1)
          served.to(level)
          const base = 5.88 * (1 + twice.target)
          const [a, b] = [0.98 * level, 1.96 * level]
          kit.say(
            level === 0
              ? t(
                  `Both totals are equal: ${n(base)} × 10²¹ FLOP. Compute alone cannot choose. Only quality can.`,
                  `Les deux totaux sont égaux : ${n(base)} × 10²¹ FLOP. Le calcul ne les départage pas. Seule la qualité le peut.`,
                )
              : level === 1
                ? t(
                    `Totals: ${n(base + a)} against ${n(base + b)} × 10²¹ FLOP. The gap comes from serving only.`,
                    `Totaux : ${n(base + a)} contre ${n(base + b)} × 10²¹ FLOP. L’écart vient seulement du service.`,
                  )
                : t(
                    `Serving the large model takes ${n(b)} × 10²¹ FLOP, against ${n(base)} to train it. The small model takes half: ${n(a)}.`,
                    `Servir le gros modèle demande ${n(b)} × 10²¹ FLOP, contre ${n(base)} pour l’entraîner. Le petit demande moitié moins : ${n(a)}.`,
                  ),
          )
        },
      })),
      {
        label: t('Read the text twice', 'Lire le texte deux fois'),
        on: () => twice.target === 1,
        run() {
          kit.goto(3, 1)
          twice.to(twice.target ? 0 : 1)
          kit.say(
            twice.target
              ? t(
                  'Training goes from 5.88 to 11.76 × 10²¹ FLOP for both. The slabs get taller, not wider or deeper: no new text.',
                  'L’entraînement passe de 5,88 à 11,76 × 10²¹ FLOP pour les deux. Les pavés montent sans s’étendre : aucun texte nouveau.',
                )
              : t('Back to one reading: 5.88 × 10²¹ FLOP to train each model.', 'Retour à une seule lecture : 5,88 × 10²¹ FLOP pour entraîner chaque modèle.'),
          )
        },
      },
    ],
    reset() {
      served.set(1)
      twice.set(0)
    },
    update(k) {
      // ---- Step 1. Forward, then back twice. Every product sends a brick to the pile.
      const gone = k(1, 0, 0, 0.07)
      const ready = [k(0, 0, 0.47, 0.5), k(0, 1, 0.47, 0.5), k(0, 2, 0.43, 0.46)]
      const results = [output, forWeight, forInput]
      results.forEach((block, i) => block.write(ready[i] > 0.5 ? block.initial : '').tone(c.deep, 1 - ready[i]).glow(bump(k.raw(0, i, 0.45, 0.75), 0.3)))
      const opened = [1, 1, 1, k(0, 1, 0.04, 0.14), k(0, 1, 0.04, 0.14), k(0, 2, 0.02, 0.12)]
      ;[input, weight, output, received, forWeight, forInput].forEach((block, i) => block.fade(opened[i] * (1 - gone)))
      roles.forEach((label, i) => label.fade(opened[i] * (1 - gone)))
      forth.forEach((path) => path.fade(1 - gone))
      back[0].draw(k(0, 1, 0.12, 0.24)).fade(k(0, 1, 0.1, 0.13) * (1 - gone))
      back[1].draw(k(0, 2, 0.06, 0.18)).fade(k(0, 2, 0.04, 0.07) * (1 - gone))
      reuse[0].draw(k(0, 1, 0.14, 0.28)).fade(k(0, 1, 0.12, 0.15) * (1 - k(0, 2, 0, 0.12)))
      reuse[1].draw(k(0, 2, 0.1, 0.24)).fade(k(0, 2, 0.08, 0.11) * (1 - k(0, 3, 0, 0.12)))
      // The lane of the way back waits, half visible, until its slope arrives.
      ;[1, opened[3]].forEach((lit, i) => {
        lanes[i].fade((0.45 + 0.55 * lit) * (1 - gone))
        ways[i].fade((0.45 + 0.55 * lit) * (1 - gone))
      })
      pad.fade(1 - gone)

      factorA.fade(0)
      factorB.fade(0)
      const carry = (tag, beat, from, to, a, z, text) => {
        const u = k(0, beat, from, to)
        const seen = k(0, beat, from - 0.03, from) * (1 - k(0, beat, to, to + 0.03))
        if (seen > 0 && k.on(0, beat)) tag.place(mix(a[0], z[0], u), 0.7 + 0.4 * 4 * u * (1 - u), mix(a[1], z[1], u)).write(text).fade(seen)
      }
      const spot = (i, z, shift = 0) => [X[i] + shift * 0.55, z]
      // The two factors of each product meet on the block that will show the result.
      carry(factorB, 0, 0.18, 0.46, spot(1, BACK), spot(2, BACK, -1), '3')
      carry(factorA, 0, 0.14, 0.46, spot(0, BACK), spot(2, BACK, 1), '2')
      carry(factorB, 1, 0.24, 0.46, spot(2, FRONT), spot(1, FRONT, -1), '4')
      carry(factorA, 1, 0.24, 0.46, spot(0, BACK), spot(1, FRONT, 1), '2')
      carry(factorB, 2, 0.18, 0.42, spot(2, FRONT), spot(0, FRONT, -1), '4')
      carry(factorA, 2, 0.2, 0.42, spot(1, BACK), spot(0, FRONT, 1), '3')

      const homes = [spot(2, BACK), spot(1, FRONT), spot(0, FRONT)]
      const counting = [0, 1, 2].map((i) => k(0, 3, 0.14 + i * 0.16, 0.24 + i * 0.16))
      const shrink = k(1, 0, 0, 0.2)
      bricks.forEach((brick, i) => {
        const u = k(0, i, 0.62, 0.88)
        const rest = 0.44 + i * BRICK
        brick
          .place(mix(homes[i][0] - TOWER[0], 0, u), mix(0.4, rest, u) + 1.5 * 4 * u * (1 - u) * 0.5, mix(homes[i][1] - TOWER[2], 0, u))
          .size(mix(0.6, 1, u))
          .fade(k(0, i, 0.6, 0.63))
          .write(shrink > 0.15 ? '' : counting[i] > 0.5 ? '2 FLOP' : brick.initial)
          .glow(bump(k.raw(0, 3, 0.12 + i * 0.16, 0.34 + i * 0.16), 0.35))
      })
      // The label rides on the pile. It counts the products, then what they cost.
      const landed = [0, 1, 2].map((i) => k(0, i, 0.84, 0.9))
      const pile = landed.reduce((a, v) => a + v, 0)
      const products = Math.max(1, Math.round(pile))
      const counted = counting.filter((v) => v > 0.5).length
      const plural = products > 1 ? 's' : ''
      sum
        .write(counted ? `${2 * counted} FLOP` : t(`${products} product${plural}`, `${products} produit${plural}`))
        .place(TOWER[0], 0.2 + BRICK * Math.max(1, pile), TOWER[2] - 0.85)
        .fade(landed[0] * (1 - gone))
      if (k.on(0, 3)) machine.forEach((item) => item.dim(0.6 * k(0, 3, 0.02, 0.14)))

      // ---- Step 2. The pile takes the size of one column. A line of columns is one token, a thin slice of the slab.
      const thin = 0.12
      const travel = k(1, 0, 0, 0.2) // with the camera, so the pile never leaves the picture
      const seat = [XA - M / 2 + P / 2, -0.03, EDGE - P / 2]
      tower
        .place(mix(TOWER[0], seat[0], travel), mix(0, seat[1], travel) + 0.5 * Math.sin(Math.PI * travel), mix(TOWER[2], seat[2], travel))
        .fade(1 - k(1, 0, 0.3, 0.33))
      tower.object.scale.set(mix(1, side / 2.2, shrink), mix(1, P / BRICK, shrink), mix(1, (thin * side) / 1.7, shrink))
      const line = k(1, 0, 0.34, 0.74)
      const thicken = k(1, 1, 0.08, 0.2)
      slice.fade(k(1, 0, 0.29, 0.31) * (1 - k(1, 1, 0.24, 0.26)))
      slice.object.scale.z = mix(thin, 1, thicken)
      paint(slice, three, (i) => {
        const col = i % 7
        return col === 0 ? 1 : stagger(line, col - 1, 6, 0.4)
      })
      const rows = k(1, 1, 0.26, 0.8)
      small.forEach((cells, half) => {
        cells.fade(k(1, 1, 0.22, 0.24))
        paint(cells, three, rows < 1 && ((i) => {
          const order = half * 7 + 6 - (Math.floor(i / 7) % 7)
          return order === 0 ? 1 : stagger(rows, order - 1, 13, 0.6)
        }))
      })
      const reading = k(1, 2, 0.16, 0.7) * (1 - k(2, 0, 0, 0.12))
      const extra = k.step === 3 ? twice.value : 0
      again.forEach((cells, i) => {
        const a = Math.max(i < 2 ? reading : 0, extra)
        cells.move(0, 0.8 * (1 - a), 0).fade(clamp(a * 4))
        paint(cells, three)
      })

      // ---- Step 3. Four times the budget doubles both sides. Then the same bricks take another shape.
      const stay = 1 - k(2, 1, 0, 0.06)
      const wide = k(2, 0, 0.16, 0.42) * (1 - k(2, 1, 0.09, 0.19))
      const deep = k(2, 0, 0.5, 0.78) * (1 - k(2, 1, 0.01, 0.11))
      wider.forEach((cells) => {
        cells.move(-M * (1 - wide), 0, 0).fade(clamp(wide * 20))
        paint(cells, three)
      })
      deeper.forEach((cells) => {
        cells.move(0, 0, 2 * M * (1 - deep)).fade(clamp(deep * 20))
        paint(cells, three)
      })
      const slide = k(2, 1, 0.21, 0.5)
      const fold = k(2, 1, 0.56, 0.84)
      large.forEach((cells, i) => {
        const hop = 1.3 * 4 * slide * (1 - slide) * 0.6
        const x = mix(XA, XB[0], slide)
        if (i === 0) cells.place(x, 0.13 + hop, Z[0])
        else cells.place(mix(x, XB[1], fold), 0.13 + hop + 1.2 * 4 * fold * (1 - fold), mix(Z[1], Z[0], fold))
        cells.fade(k(2, 1, 0.2, 0.22))
        paint(cells, three)
      })

      const equal = bump(k.raw(2, 2, 0.04, 0.4), 0.3)
      for (const cells of [...small, ...large]) cells.glow(0.5 * equal)
      const trial = k(2, 2, 0.42, 0.76)
      const tested = 1 - k(3, 0, 0, 0.1)
      trials.forEach(({ x, cells, label }, i) => {
        cells.place(x, 0.13 + 4 * trial * (1 - trial), mix(i ? Z[0] : EDGE - M, TRIAL, trial)).fade(k(2, 2, 0.41, 0.44) * tested)
        paint(cells, three)
        label.fade(k(2, 2, 0.76, 0.86) * tested)
      })

      // ---- Step 4. One green layer per 70 billion tokens served.
      const serving = k(3, 0, 0, 0.1)
      places.forEach((place) => place.fade(serving))
      const out = [k(3, 0, 0.2, 0.6), k(3, 1, 0.12, 0.5), k(3, 1, 0.12, 0.5)]
      plates.forEach((cells, i) => {
        const x = i ? XB[i - 1] : XA
        cells.place(x, 0.13, mix(Z[0], SERVE, out[i])).fade(clamp(out[i] * 10))
        paint(cells, () => c.compute, (_, layer) => clamp(served.value - layer))
      })

      // ---- Labels. Step 2: the three sides of the slab, then its volume.
      const once = 5.88
      const measured = 1 - k(2, 0, 0.04, 0.14)
      const single = 1 - k(1, 1, 0, 0.08)
      const times = (amount) => (amount > 0.9 ? '2 × ' : '')
      nameA.fade(k(1, 0, 0.66, 0.76) * measured)
      widthA.fade(k(1, 0, 0.34, 0.4) * measured).draw(line)
      columnNote.fade(k(1, 0, 0.32, 0.42) * single)
      perWeight.fade(k(1, 0, 0.36, 0.46) * single)
      perToken.fade(k(1, 0, 0.76, 0.86) * single)
      scale.fade(k(1, 1, 0.2, 0.3) * (1 - k(2, 0, 0, 0.1)))
      textA.fade(k(1, 1, 0.66, 0.8) * measured)
      depthA.draw(rows).fade(k(1, 1, 0.26, 0.3) * measured)
      budget
        .write(`${times(reading)}6 × 7${billion} × 140${billion}\n= ${flop(once * (reading > 0.9 ? 2 : 1))} FLOP`)
        .fade(k(1, 1, 0.8, 0.9) * measured)
      const quad = stay * k(2, 0, 0.8, 0.9)
      bigName.fade(stay * k(2, 0, 0.36, 0.48))
      bigText.fade(stay * k(2, 0, 0.7, 0.82))
      cross.forEach((path) => path.draw(k(2, 0, 0.78, 0.9)).fade(quad))
      bigCost.fade(quad)

      // The two shapes side by side. When the users arrive, the cost of training stays above each slab.
      const compared = 1 - serving
      sidesA.fade(k(2, 1, 0.14, 0.24) * compared)
      costA.fade(k(2, 1, 0.46, 0.56) * compared)
      sidesB.fade(k(2, 1, 0.84, 0.92) * compared)
      costB.fade(k(2, 1, 0.86, 0.95) * compared)
      equals.fade(k(2, 2, 0.08, 0.2) * compared)
      const layers = served.value
      const paid = once * (1 + extra)
      const billed = k(3, 0, 0.06, 0.18)
      const summed = k(3, 1, 0.68, 0.72) > 0.5
      trainA.place(LEFT, TWICE - HIGH * (1 - extra), EDGE - 2 * M).write(trained(7, paid)).fade(billed)
      trainB.place(RIGHT,TWICE - HIGH * (1 - extra), EDGE - M).write(trained(14, paid)).fade(billed)
      serveA.write(paidFor(0.98 * layers, summed && paid + 0.98 * layers)).fade(k(3, 0, 0.62, 0.74))
      serveB.write(paidFor(1.96 * layers, summed && paid + 1.96 * layers)).fade(k(3, 1, 0.52, 0.62))
    },
  }
}

// From a corpus to tokens. Repetition is the thread: repeated lines, repeated questions, repeated pairs of letters.
// ride, rider and ring go from 13 letters to 10 tokens with ri, then to 8 with de.
export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, ease, stagger, bump } = kit
  // The learner chooses a new word for the frozen rules, or shrinks the token budget.
  let word = 'riding'
  const budget = kit.smooth(8)
  const paper = '#c3d3de'

  // ---- Set 1: one hundred receipts on a desk ---------------------------------------------------------------
  const first = kit.group()
  const desk = kit.floor({ parent: first, w: 13.8, d: 5.2, at: [0.3, 0.1] })
  const RX = [-4.7, -2.35, 0, 2.35]
  const TALL = 3.5
  const farewell = t('Safe\ntrip!', 'Bonne\nroute !')
  const routes = ['Lyon\n→ Vienne', 'Lille\n→ Lens', 'Nantes\n→ Pornic', 'Paris\n→ Meaux']
  const deck = kit.cells({ parent: first, at: [RX[0], TALL / 2, -1.5], cols: 1, rows: 96, size: [2.1, TALL, 0.008], gap: 0.006, color: paper, shadow: false })
  const receipts = routes.map((route, i) => {
    const sheet = kit.group({ parent: first, at: [RX[i], TALL / 2, -0.78 + 0.03 * (3 - i)] })
    kit.block({ parent: sheet, size: [2.1, TALL, 0.03], color: paper })
    kit.block({ parent: sheet, at: [0, 0.42, 0.03], size: [1.94, 1.5, 0.04], color: c.value, face: 'front', text: route, textSize: 0.42 })
    kit.block({ parent: sheet, at: [0, -0.98, 0.03], size: [1.94, 1.24, 0.04], color: c.base, face: 'front', text: farewell, textSize: 0.4 })
    kit.block({ parent: sheet, at: [0, 1.46, 0.03], size: [1.94, 0.46, 0.02], color: paper, face: 'front', text: 'LILO', textSize: 0.4 })
    return sheet
  })
  const hundred = kit.label({ parent: first, at: [-1.17, TALL + 0.2, -1.2], anchor: 'bottom', text: t('100 receipts', '100 reçus') })
  // Every slip has the same thickness, so the height of a pile is an honest count.
  const slipSize = [1.94, 0.03, 0.9]
  const TX = 5.05
  const slips = RX.map((x) => kit.block({ parent: first, at: [x, 0.015, 0.95], size: slipSize, color: c.value }))
  const ones = RX.map((x) => kit.label({ parent: first, at: [x, 0.05, 1.55], anchor: 'top', text: '× 1', color: c.value }))
  const tower = kit.cells({ parent: first, at: [TX, 0.015, 0.95], cols: 1, rows: 1, layers: 100, size: [1.94, 0.026, 0.9], gap: 0.004, color: c.base, shadow: false })
  const flying = RX.map((x) => kit.block({ parent: first, at: [x, 0.62, -0.7], size: [1.94, 0.05, 0.9], color: c.base }))
  const towerLabel = kit.label({ parent: first, at: [TX, 3.15, 0.95], anchor: 'bottom', text: t('Safe trip!\n× 100', 'Bonne route !\n× 100'), color: c.alert })
  const phone = kit.group({ parent: first, at: [TX, 0, -1.1] })
  const shell = kit.block({ parent: phone, at: [0, 1.65, 0], size: [1.9, 3.3, 0.18], color: '#1a2733', radius: 0.05 })
  const display = kit.block({ parent: phone, at: [0, 1.65, 0.1], size: [1.72, 2.9, 0.04], color: c.value, face: 'front', text: t('Price\nin\nLyon?', 'Prix à\nLyon ?'), textSize: 0.42 })
  const filter = kit.label({ parent: first, at: [TX - 0.1, TALL + 0.1, -1.1], anchor: 'bottom', text: t('Filter: under 5 words', 'Filtre : moins de 5 mots'), color: c.alert })
  // The filter throws the phone's question into a bin. Reading the bin again brings it back.
  const bin = kit.group({ parent: first, at: [TX, 0, 0.45] })
  const bags = [
    { at: [0, 0.55, 0.6], size: [2.6, 1.1, 0.12], face: 'front', text: t('rejected', 'rejets'), textSize: 0.5 },
    { at: [0, 0.55, -0.6], size: [2.6, 1.1, 0.12] },
    { at: [-1.24, 0.55, 0], size: [0.12, 1.1, 1.1] },
    { at: [1.24, 0.55, 0], size: [0.12, 1.1, 1.1] },
  ].map((options) => kit.block({ parent: bin, color: c.base, ...options }))
  const lost = kit.label({ parent: first, at: [TX, 0.02, 1.2], anchor: 'top', text: t('3 words: rejected', '3 mots : rejetée'), color: c.alert })

  // ---- Set 2: three trays of questions ---------------------------------------------------------------------
  const second = kit.group()
  const table = kit.floor({ parent: second, w: 13.9, d: 9.4, at: [0, 1.05] })
  const CW = 2.16
  const CD = 1.24
  const tray = (x, cols) => kit.block({ parent: second, at: [x, 0.04, 0], size: [cols * CW + (cols + 1) * 0.14, 0.08, 3 * CD + 0.56], color: c.deep })
  const trays = [tray(-3.98, 2), tray(0, 1), tray(3.98, 2)]
  const spot = (x, cols, i) => [x + ((i % cols) - (cols - 1) / 2) * (CW + 0.14), 0.18, (Math.floor(i / cols) - 1) * (CD + 0.14)]
  const card = (at, text) => kit.block({ parent: second, at, size: [CW, 0.2, CD], color: c.metal, text, textSize: 0.35 })
  const lyon = t('Price\nin Lyon?', 'Prix\nà Lyon ?')
  const flat = t('Flat\ntire', 'Pneu\ncrevé')
  // The two copies stand in the front row of both trays, so a bracket can join each pair without crossing a card.
  const train = [t('Lost\nbike', 'Vélo\nperdu'), t('Pay\nonline?', 'Payer\nen ligne ?'), t('Helmet\nincluded?', 'Casque\ninclus ?'), t('Open\nat night?', 'Ouvert\nle soir ?'), flat, lyon].map((text, i) => card(spot(-3.98, 2, i), text))
  const valid = [t('Bike\nfor kids?', 'Vélo\nenfant ?'), t('Where to\nreturn it?', 'Où le\nrendre ?')].map((text, i) => card(spot(0, 1, i), text))
  const exam = [t('Front\nbasket?', 'Panier\navant ?'), t('Price\nin Lille?', 'Prix\nà Lille ?'), lyon, flat].map((text, i) => card(spot(3.98, 2, i + 2), text))
  const twins = [[5, 2], [4, 3]]
  const roles = [
    [-3.98, t('Training', 'Entraînement'), t('to learn', 'apprendre')],
    [0, 'Validation', t('to choose', 'choisir')],
    [3.98, 'Test', t('to grade', 'noter')],
  ].map(([x, name, role]) => kit.label({ parent: second, at: [x, 0.1, -2.35], anchor: 'bottom', text: `${name}\n${role}` }))
  const links = twins.map(([a, b], i) => {
    const from = train[a].rest.position.x
    const to = exam[b].rest.position.x
    const front = 2.62 + 0.36 * i
    return kit.path([[from, 0.1, 2.1], [from, 0.1, front], [to, 0.1, front], [to, 0.1, 2.1]], { parent: second, color: c.value, width: 0.05, arrow: true })
  })
  const marks = exam.map((item, i) =>
    kit.label({ parent: second, at: [item.rest.position.x + 0.96, 0.35, item.rest.position.z - 0.56], text: i === 1 ? '✗' : '✓', color: i === 1 ? c.alert : c.compute, size: 's' }),
  )
  const grade = kit.label({ parent: second, at: [3.98, 0.2, 3.7], anchor: 'center', size: 'l', text: t('3 / 4 = 75%', '3 / 4 = 75 %') })
  // Two texts laid over each other: 95 groups of five words each, 90 in common, 100 in total.
  const STEP = 0.118
  const strips = [3.3, 4.05].map((z) => kit.cells({ parent: second, at: [0, 0.12, z], cols: 100, rows: 1, size: [0.094, 0.2, 0.52], gap: STEP - 0.094, color: c.base }))
  const legend = kit.label({ parent: second, at: [0, 0.2, 2.68], style: 'plain', text: t('2 texts, 1 bar = 5 words in a row', '2 textes, 1 barre = 5 mots de suite') })
  const overlap = kit.label({ parent: second, at: [0, 0.2, 4.6], anchor: 'top', text: t('90 shared / 100 distinct = 0.90', '90 communs / 100 distincts = 0,90'), color: c.value })

  // ---- Set 3: letter tiles, pair counts and learned rules --------------------------------------------------
  const third = kit.group()
  const panel = kit.wall({ parent: third, w: 16.4, h: 9.4, at: [0, 0] })
  const P = 1.06
  const X0 = -6
  const RY = [2.3, 0.78, -0.74]
  const tint = c.metal
  const words = ['ride', 'rider', 'ring']
  const tileZ = 0.35
  const makeRack = (x, y, letters, pairs, s = 1) => ({
    x,
    y,
    s,
    letters: Array.from({ length: letters }, (_, i) =>
      kit.block({ parent: third, at: [x + i * P * s, y, tileZ], size: [0.92, 0.98, 0.5], color: tint, face: 'front', text: 'r', textSize: 0.62 }),
    ),
    pairs: Array.from({ length: pairs }, (_, i) =>
      kit.block({ parent: third, at: [x + (i + 0.5) * P * s, y, tileZ], size: [1.98, 0.98, 0.5], color: c.weight, face: 'front', text: 'ri', textSize: 0.62 }),
    ),
  })
  const racks = words.map((w, i) => makeRack(X0, RY[i], w.length, 2))
  const ledges = RY.map((y) => kit.block({ parent: third, at: [X0 + 2 * P, y - 0.56, 0.35], size: [5.6, 0.1, 0.8], color: c.deep }))
  const total = kit.label({ parent: third, at: [X0 - 0.5, 3.3, 0.4], anchor: 'left', size: 'l', text: '13 − 3 = 10 tokens' })
  const fresh = makeRack(X0, -2.85, 7, 2)
  const freshLedge = kit.block({ parent: third, at: [X0 + 3 * P, -3.41, 0.35], size: [7.6, 0.1, 0.8], color: c.deep })
  const freshLabel = kit.label({ parent: third, at: [X0 - 0.5, -2.05, 0.4], anchor: 'left', text: t('new word: 5 tokens', 'mot nouveau : 5 tokens') })
  const noRule = kit.label({ parent: third, at: [X0 + 2.5 * P, -3.6, 0.6], anchor: 'top', text: t('d i: no rule', 'd i : aucune règle'), color: c.alert })

  // One board per count. Each pair lists where it occurs: [word, middle of the pair, tiles that hop].
  const CY = [2.5, 1.72, 0.94]
  const tally = (pairs, single) => ({
    rows: pairs.map(([text, places], row) => ({
      chip: kit.block({ parent: third, at: [2.6, CY[row], 0.3], size: [1.5, 0.68, 0.4], color: c.base, face: 'front', text, textSize: 0.5 }),
      cubes: places.map(([r, middle, tiles], j) => ({
        r,
        tiles,
        from: [X0 + middle * P, RY[r], 0.95],
        item: kit.block({ parent: third, at: [3.85 + j * 0.56, CY[row], 0.3], size: [0.44, 0.44, 0.44], color: c.value }),
      })),
      number: kit.block({ parent: third, at: [6.15, CY[row], 0.2], size: [1.1, 0.68, 0.2], color: c.deep, face: 'front', text: '× ' + places.length, textSize: 0.5, textColor: c.value }),
    })),
    rest: kit.label({ parent: third, at: [1.85, CY[pairs.length] ?? 0.2, 0.4], anchor: 'left', style: 'plain', text: single + t(': × 1 each', ' : × 1 chacun'), color: c.muted }),
  })
  const counts = [
    tally(
      [
        ['r i', [[0, 0.5, [0, 1]], [1, 0.5, [0, 1]], [2, 0.5, [0, 1]]]],
        ['i d', [[0, 1.5, [1, 2]], [1, 1.5, [1, 2]]]],
        ['d e', [[0, 2.5, [2, 3]], [1, 2.5, [2, 3]]]],
      ],
      'e r, i n, n g',
    ),
    tally(
      [
        ['ri d', [[0, 1.25, [0, 2]], [1, 1.25, [0, 2]]]],
        ['d e', [[0, 2.5, [2, 3]], [1, 2.5, [2, 3]]]],
      ],
      'e r, ri n, n g',
    ),
  ]
  const pairsTitle = kit.label({ parent: third, at: [1.85, 3.3, 0.4], anchor: 'left', style: 'plain', text: t('neighbors, second count', 'voisins, 2e comptage') })
  const rulesTitle = kit.label({ parent: third, at: [1.85, -0.7, 0.4], anchor: 'left', style: 'plain', text: t('learned rules', 'règles apprises'), color: c.weight })
  const SY = [-1.55, -2.55]
  const slots = SY.map((y) => kit.block({ parent: third, at: [3.8, y, 0.05], size: [5.4, 0.9, 0.12], color: c.deep }))
  const ranks = SY.map((y, i) => kit.label({ parent: third, at: [1.5, y, 0.3], style: 'plain', text: String(i + 1), color: c.weight }))
  const sources = SY.map((y, i) => kit.block({ parent: third, at: [2.6, y, 0.3], size: [1.5, 0.72, 0.4], color: '#7a74b8', face: 'front', text: ['r i', 'd e'][i], textSize: 0.5 }))
  const arrows = SY.map((y) => kit.path([[3.5, y, 0.35], [4.35, y, 0.35]], { parent: third, color: c.weight, width: 0.04, arrow: true }))
  const results = SY.map((y, i) => kit.block({ parent: third, at: [5.35, y, 0.3], size: [1.5, 0.72, 0.4], color: c.weight, face: 'front', text: ['ri', 'de'][i], textSize: 0.5 }))

  // ---- Same set, last step: the same text with three vocabularies ------------------------------------------
  const S = 0.74
  const LY = [2.95, 0, -2.95]
  const starts = words.map((_, w) => -3 + words.slice(0, w).join('').length * P * S + w * 0.26)
  const extra = [0, 1].map((row) => words.map((w, i) => makeRack(starts[i], LY[row], w.length, row ? 1 : 2, S)))
  const letterOrder = ['r', 'i', 'd', 'e', 'n', 'g', 'ri', 'de']
  const drawers = LY.map((y, row) =>
    letterOrder.slice(0, 6 + row).map((text, i) =>
      kit.block({ parent: third, at: [-7.1 + (i % 4) * 0.82, y + 0.36 - Math.floor(i / 4) * 0.82, 0.2], size: [0.75, 0.75, 0.5], color: i > 5 ? c.weight : tint, face: 'front', text, textSize: 0.46 }),
    ),
  )
  const entries = LY.map((y, row) => kit.label({ parent: third, at: [-5.87, y + 0.92, 0.3], anchor: 'bottom', text: t('Vocabulary: ', 'Vocabulaire : ') + (6 + row), color: c.weight }))
  const sums = ['4 + 5 + 4 = 13 tokens', '3 + 4 + 3 = 10 tokens', '2 + 3 + 3 = 8 tokens'].map((text, row) =>
    kit.label({ parent: third, at: [-3.4, LY[row] + 0.72, 0.5], anchor: 'bottom', size: 'm', text }),
  )
  sums.forEach((label) => label.pivot.set(0, 0))
  const rails = LY.map((y) => kit.cells({ parent: third, at: [2, y - 0.56, 0.35], cols: 13, rows: 1, size: [0.75, 0.12, 0.5], gap: 0.075, color: c.deep }))
  const covered = LY.map((y) => kit.label({ parent: third, at: [7.35, y - 0.72, 0.5], anchor: 'top', text: t('13 letters read', '13 lettres lues'), color: c.compute }))
  covered.forEach((label) => label.pivot.set(1, 1))
  // Letters held by each token, in reading order, for the three vocabularies.
  const held = [Array(13).fill(1), [2, 1, 1, 2, 1, 1, 1, 2, 1, 1], [2, 2, 2, 2, 1, 2, 1, 1]]
  // One vector per entry, drawn as four stored numbers. Six, seven, then eight of them: the length of the row is the price.
  const vectors = LY.map((_, row) => kit.cells({ parent: third, at: [0, 0, 0], cols: 4, rows: 6 + row, size: [0.18, 0.34, 0.3], gap: 0.025, color: c.weight }))
  const prices = LY.map((y, row) =>
    kit.label({ parent: third, at: [7.35, y - 0.56, 0.5], anchor: 'top', text: 6 + row + t(' vectors', ' vecteurs'), color: c.weight }),
  )
  prices.forEach((label) => label.pivot.set(1, 1))

  // Draw a word with its merges. one and two are the progress of the rules ri and de, from 0 to 1.
  const spell = (rack, text, { one = 0, two = 0, x = rack.x, y = rack.y, s = rack.s, fade = 1, hop = () => 0, warn = 0, from = 0, limit = 99 } = {}) => {
    rack.letters.forEach((item) => item.fade(0))
    rack.pairs.forEach((item) => item.fade(0))
    let used = 0
    let tokens = from
    for (let i = 0; i < text.length; i++) {
      const pair = text.slice(i, i + 2)
      const u = pair === 'ri' ? one : pair === 'de' ? two : 0
      const visible = (at) => (typeof fade === 'function' ? fade(at) : fade)
      const lit = (index) => clamp(limit - index)
      if (u > 0) {
        const z = tileZ + 0.75 * bump(u, 0.3)
        if (u >= 0.6) {
          const share = lit(tokens++)
          const up = hop(i)
          rack.pairs[used++]
            .write(pair)
            .place(x + (i + 0.5) * P * s, y, z + 0.45 * up)
            .size(s)
            .tone(c.value, up)
            .glow(Math.max(0.6 * up, 0.7 * bump((u - 0.6) / 0.4, 0.3)))
            .fade(visible(i))
            .dim(1 - share)
        } else {
          const shut = 0.07 * ease((u - 0.25) / 0.3) * s
          ;[i, i + 1].forEach((at, j) => {
            const share = lit(tokens++)
            rack.letters[at].write(text[at]).place(x + at * P * s + (j ? -shut : shut), y, z).size(s).tone(c.weight, ease(u / 0.35)).fade(visible(at)).dim(1 - share)
          })
        }
        i++
        continue
      }
      const share = lit(tokens++)
      const up = hop(i)
      const bad = warn && text[i] === 'd' && pair !== 'de' ? warn : warn && text[i - 1] === 'd' && text[i] !== 'e' ? warn : 0
      rack.letters[i]
        .write(text[i])
        .place(x + i * P * s, y, tileZ + 0.45 * Math.max(up, bad))
        .size(s)
        .glow(0.6 * up)
        .tone(bad ? c.alert : c.value, bad || up)
        .fade(visible(i))
        .dim(1 - share)
    }
    return tokens
  }
  const cut = (text) => text.replaceAll('ri', '1').replaceAll('de', '2').length

  const corpus = { on: [receipts, hundred], yaw: -13, pitch: 13 }
  const piles = { on: [receipts, slips, ones, tower, towerLabel], yaw: -11, pitch: 19 }
  const phoning = { on: [receipts, phone, bin, filter, lost], yaw: -11, pitch: 19 }
  const sets = { on: [trays, roles, grade], yaw: 0, pitch: 54, pad: 0.04 }
  const compare = { on: [trays, roles, legend, strips, overlap], yaw: 0, pitch: 54, pad: 0.04 }
  const letters = { on: [racks.map((r) => r.letters), ledges, total], yaw: -14, pitch: 9 }
  const counting = { on: [racks.map((r) => r.letters), ledges, total, counts.map(({ rows, rest }) => [rows.map((row) => [row.chip, row.number]), rest]), slots, pairsTitle], yaw: -6, pitch: 7 }
  const reading = { on: [racks.map((r) => r.letters), total, slots, fresh.letters, freshLedge, freshLabel, noRule], yaw: 5, pitch: 7 }
  const strip = { on: [drawers, extra.map((row) => row.map((r) => r.letters)), rails, entries, sums, covered, prices], yaw: 0, pitch: 5, pad: 0.035 }

  const pick = (text, message) => ({
    label: t('New word: ', 'Mot nouveau : ') + text,
    on: () => word === text,
    run() {
      word = text
      budget.set(8)
      kit.play(2, 4)
      kit.say(message)
    },
  })

  return {
    steps: [
      {
        title: t('What repeats gets practised', 'Ce qui se répète s’apprend'),
        beats: [
          {
            shot: corpus,
            say: t(
              'A **corpus** is a collection of texts. Here, 100 Lilo receipts, each with its own route.',
              'Un **corpus** est un ensemble de textes. Ici, 100 reçus de Lilo, chacun avec son trajet.',
            ),
          },
          {
            shot: piles,
            say: t(
              'Sort the lines. Each route appears once. The closing line comes back **100 times**, so the model practises it 100 times.',
              'On trie les lignes. Chaque trajet apparaît une fois. La formule de fin revient **100 fois** : le modèle s’y exerce 100 fois.',
            ),
          },
          {
            say: t(
              'Keep **one copy**. The calculation you save can go to texts that teach something new.',
              'On garde **une seule copie**. Le calcul économisé peut aller à des textes qui apprennent autre chose.',
            ),
          },
          {
            shot: phoning,
            say: t(
              'A filter against short texts also throws away this phone question. **Read a sample of the rejects** to notice it.',
              'Un filtre contre les textes courts jette aussi cette question de téléphone. **Relis un échantillon des rejets** pour t’en rendre compte.',
            ),
          },
        ],
      },
      {
        title: t('Keep the test out of reach', 'Garder le test à l’écart'),
        beats: [
          {
            shot: sets,
            say: t(
              'Deal the questions into three sets. **Training** fits the weights, **validation** picks a setting, the **test** gives the grade.',
              'On répartit les questions. L’**entraînement** ajuste les poids, la **validation** choisit un réglage, le **test** donne la note.',
            ),
          },
          {
            say: t(
              'Two test questions were already in training. The model recites them and gets **3 out of 4, or 75%**.',
              'Deux questions du test étaient déjà dans l’entraînement. Le modèle les récite et obtient **3 sur 4, soit 75 %**.',
            ),
          },
          {
            shot: compare,
            say: t(
              'To find near copies, compare groups of five words. 90 shared out of 100 distinct is a similarity of **0.90**.',
              'Pour trouver les quasi-copies, compare les groupes de cinq mots. 90 communs sur 100 distincts : similarité de **0,90**.',
            ),
          },
          {
            shot: sets,
            say: t(
              'Each copy joins its original. The test keeps only new questions, and the honest grade is **1 out of 2, or 50%**.',
              'Chaque copie rejoint son original. Le test ne garde que du nouveau, et la vraie note est **1 sur 2, soit 50 %**.',
            ),
          },
        ],
      },
      {
        title: t('Merge the most frequent pair', 'Fusionner la paire la plus fréquente'),
        beats: [
          {
            shot: letters,
            say: t(
              'A model reads numbered pieces of text, called **tokens**. Start with one per letter: 4 + 5 + 4 = **13 tokens**.',
              'Un modèle lit des morceaux de texte numérotés, les **tokens**. Au départ, un par lettre : 4 + 5 + 4 = **13 tokens**.',
            ),
          },
          {
            shot: counting,
            say: t(
              'Count the neighbors inside each word. **r i** appears 3 times. i d and d e appear 2 times each.',
              'On compte les voisins dans chaque mot. **r i** apparaît 3 fois. i d et d e apparaissent 2 fois chacun.',
            ),
          },
          {
            say: t(
              'The most frequent pair becomes a single token, **ri**. Each merge removes one piece: 13 − 3 = **10 tokens**.',
              'La paire la plus fréquente devient un seul token, **ri**. Chaque fusion retire un morceau : 13 − 3 = **10 tokens**.',
            ),
          },
          {
            say: t(
              'Count again. Now ri d and d e are tied, 2 times each. We choose **d e**: 10 − 2 = **8 tokens**.',
              'On recompte. ri d et d e sont à égalité, 2 fois chacun. On choisit **d e** : 10 − 2 = **8 tokens**.',
            ),
            seconds: 10,
          },
          {
            shot: reading,
            get say() {
              if (word === 'grinder')
                return t(
                  'A new word replays the same rules in order. grinder contains r i, then d e, so both rules apply: **5 tokens**.',
                  'Un mot nouveau rejoue les mêmes règles, dans l’ordre. grinder contient r i, puis d e : les deux s’appliquent. **5 tokens**.',
                )
              if (word === 'dire')
                return t(
                  'A new word replays the same rules in order. dire contains neither r i nor d e, so no rule applies: **4 tokens**.',
                  'Un mot nouveau rejoue les mêmes règles, dans l’ordre. dire ne contient ni r i ni d e : rien ne fusionne. **4 tokens**.',
                )
              return t(
                'A new word replays the same rules in order. In riding, d comes before i, so de never forms: **5 tokens**.',
                'Un mot nouveau rejoue les mêmes règles, dans l’ordre. Dans riding, d précède i : de ne se forme pas. **5 tokens**.',
              )
            },
          },
        ],
      },
      {
        title: t('Same text, then same budget', 'Même texte, puis même budget'),
        beats: [
          {
            shot: strip,
            say: t(
              'One text, three vocabularies. With 2 more entries, the same 13 letters go from 13 tokens to **8**.',
              'Un texte, trois vocabulaires. Avec 2 entrées de plus, les mêmes 13 lettres passent de 13 tokens à **8**.',
            ),
          },
          {
            get say() {
              return budget.target === 4
                ? t(
                    'Now stop reading after 4 tokens. With no rule, you read 4 letters. With both rules, you read **8**.',
                    'Arrête maintenant la lecture après 4 tokens. Sans règle, tu lis 4 lettres. Avec les deux règles, tu en lis **8**.',
                  )
                : t(
                    'Now stop reading after 8 tokens. With no rule, you read 8 letters. With both rules, you read **all 13**.',
                    'Arrête maintenant la lecture après 8 tokens. Sans règle, tu lis 8 lettres. Avec les deux règles, tu lis **les 13**.',
                  )
            },
          },
          {
            say: t(
              'The price: each entry needs its own **vector**, a row of numbers to store, plus one output score to compute.',
              'Le prix : chaque entrée demande son **vecteur**, une suite de nombres à stocker, et un score de sortie à calculer.',
            ),
          },
        ],
      },
    ],
    explore: [2, 4, 1],
    hint: t(
      'Predict how the two rules cut each new word, then try it. Which word stays in single letters?',
      'Prédis la découpe de chaque mot nouveau avec les deux règles, puis essaie. Quel mot reste en lettres seules ?',
    ),
    buttons: [
      pick('riding', t('ri forms, then d meets i instead of e. 6 letters, 5 tokens.', 'ri se forme, puis d rencontre i au lieu de e. 6 lettres, 5 tokens.')),
      pick('grinder', t('Both rules apply: g, ri, n, de, r. 7 letters, 5 tokens.', 'Les deux règles s’appliquent : g, ri, n, de, r. 7 lettres, 5 tokens.')),
      pick('dire', t('The letters are there, but in another order. No rule applies: 4 letters, 4 tokens.', 'Les lettres sont là, mais dans un autre ordre. Aucune règle ne s’applique : 4 lettres, 4 tokens.')),
      {
        label: t('Budget: 4 tokens', 'Budget : 4 tokens'),
        on: () => budget.target === 4,
        run() {
          const less = budget.target === 8
          kit.goto(3, 1, 0.98)
          budget.to(less ? 4 : 8)
          kit.say(
            less
              ? t('4 tokens cover 4 letters, then 6 with ri, then 8 with both rules.', '4 tokens couvrent 4 lettres, puis 6 avec ri, puis 8 avec les deux règles.')
              : t('8 tokens cover 8 letters, then 11 with ri, then all 13 with both rules.', '8 tokens couvrent 8 lettres, puis 11 avec ri, puis les 13 avec les deux règles.'),
          )
        },
      },
    ],
    reset() {
      word = 'riding'
      budget.set(8)
    },
    update(k) {
      // Each set slides in from the right and leaves to the left, like scenery on a stage.
      const swap = [k(1, 0, 0, 0.13), k(2, 0, 0, 0.13)]
      first.move(-9 * swap[0], 0, 0).fade(1 - swap[0] * 1.6)
      second.move(9 * (1 - swap[0]) - 9 * swap[1], 0, 0).fade(swap[0] * 1.6 - 0.6 - swap[1] * 1.6)
      third.move(9 * (1 - swap[1]), 0, 0).fade(swap[1] * 1.6 - 0.6)

      // Step 1. The deck opens, then its lines are sorted into piles.
      const open = k(0, 0, 0.2, 0.75)
      deck.place(mix(-1.17, RX[0], open), TALL / 2, -1.5)
      receipts.forEach((sheet, i) => {
        const u = stagger(open, 3 - i, 4, 0.75)
        sheet.place(mix(-1.17, RX[i], i ? u : open), TALL / 2 + (i ? 0.35 * 4 * u * (1 - u) : 0), sheet.rest.position.z + (i ? 0.25 * 4 * u * (1 - u) : 0))
      })
      hundred.place(mix(-1.17, RX[0], open), TALL + 0.2, -1.2).fade(1 - k(0, 1, 0, 0.12))
      const sorted = k(0, 1, 0.16, 0.36)
      slips.forEach((slip, i) => {
        const u = stagger(sorted, i, 4, 0.7)
        slip.place(RX[i], mix(2.1, 0.015, u), mix(-0.6, 0.95, u)).fade(u > 0 ? 1 - k(0, 3, 0, 0.1) : 0)
        ones[i].fade(k(0, 1, 0.32, 0.4) * (1 - k(0, 3, 0, 0.1)))
      })
      const pile = k(0, 1, 0.46, 0.88)
      const kept = k(0, 2, 0.3, 0.72)
      for (let i = 0; i < 100; i++) {
        const u = clamp(pile * 101 - i)
        const gone = i ? clamp(kept * 105 - (100 - i)) : 0
        const last = kept > 0.5 && !i
        tower.set(i, { color: last ? c.value : c.alert, amount: i ? pile : last ? 2 * kept - 1 : pile * (1 - 2 * kept), scale: u * (1 - gone), offset: [0, 0.3 * (1 - u) + 1.6 * gone, 0] })
      }
      flying.forEach((slip, i) => {
        const u = k(0, 1, 0.4 + 0.05 * i, 0.56 + 0.05 * i)
        slip.place(mix(RX[i], TX, u), mix(0.75, 0.1, u) + 1.2 * 4 * u * (1 - u), mix(-0.6, 0.95, u)).fade(u > 0 && u < 1 ? 1 : 0)
      })
      const seen = Math.round(kept > 0 ? mix(100, 1, kept) : 100 * pile)
      towerLabel
        .write(t('Safe trip!\n× ', 'Bonne route !\n× ') + seen, kept > 0.98 ? c.value : c.alert)
        .place(TX, 0.12 + 0.03 * seen, 0.45)
        .fade(k(0, 1, 0.46, 0.54) * (1 - k(0, 3, 0, 0.1)))
      // The filter counts the words of the phone's question, throws it away, then someone reads the rejects.
      const enter = k(0, 3, 0.02, 0.18)
      const judged = k(0, 3, 0.32, 0.4)
      const thrown = k(0, 3, 0.44, 0.6)
      const reread = k(0, 3, 0.7, 0.86)
      const inside = thrown * (1 - reread)
      tower.fade(1 - k(0, 3, 0, 0.1))
      bin.fade(k(0, 3, 0.04, 0.16))
      phone
        .move(mix(3.5, 0, enter), -0.75 * inside + 0.9 * 4 * thrown * (1 - thrown) + 0.25 * reread, 1.55 * thrown)
        .size(1 - 0.4 * inside * thrown)
        .fade(enter)
      display.glow(0.4 * Math.max(enter * (1 - judged), reread)).tone(c.alert, 0.8 * judged * (1 - reread))
      shell.tone(c.alert, 0.35 * judged * (1 - reread))
      bags.forEach((side) => side.tone(c.alert, 0.35 * thrown))
      filter.fade(k(0, 3, 0.18, 0.28))
      lost.write(reread > 0.5 ? t('a useful question', 'une question utile') : lost.initial, reread > 0.5 ? c.compute : c.alert).fade(judged)
      kit.focus(0.55 * k(0, 2, 0, 0.15) * (1 - swap[0]), desk, tower, towerLabel, slips, ones, phone, bin, filter, lost)

      // Step 2. Deal, reveal the copies, measure one, move them.
      const deal = k(1, 0, 0.16, 0.85)
      const order = [train[0], exam[0], valid[0], train[1], exam[1], train[2], valid[1], train[3], exam[2], train[4], exam[3], train[5]]
      order.forEach((item, i) => {
        const u = stagger(deal, i, order.length, 0.72)
        const { x, y, z } = item.rest.position
        // Only the top card of the pile shows its text.
        const buried = u === 0 && i > 0 && stagger(deal, i - 1, order.length, 0.72) === 0
        item.write(buried ? '' : item.initial).place(mix(0, x, u), mix(0.18 + 0.12 * (order.length - i), y, u) + 1.1 * 4 * u * (1 - u), mix(3.6, z, u))
      })
      roles.forEach((label, i) => label.fade(k(1, 0, 0.12 + 0.2 * i, 0.24 + 0.2 * i)))
      const twin = k(1, 1, 0.08, 0.25)
      const join = k(1, 3, 0.2, 0.58)
      twins.forEach(([a, b], i) => {
        const u = stagger(join, i, 2, 0.5)
        train[a].tone(c.value, twin)
        const from = exam[b].rest.position
        const to = train[a].rest.position
        if (k.since(1, 3)) exam[b].place(mix(from.x, to.x + 0.1, u), 0.18 + 0.21 * u + 1.9 * 4 * u * (1 - u), mix(from.z, to.z + 0.1, u))
        exam[b].tone(c.value, twin)
        links[i].draw(k(1, 1, 0.1 + 0.08 * i, 0.32 + 0.08 * i)).fade(k(1, 1, 0.08, 0.12) * (1 - k(1, 2, 0, 0.12)))
      })
      marks.forEach((mark, i) => mark.fade(k(1, 1, 0.44 + 0.07 * i, 0.5 + 0.07 * i) * (i > 1 ? 1 - k(1, 3, 0.12, 0.2) : 1)))
      const clean = k(1, 3, 0.66, 0.76)
      grade.write(clean > 0.5 ? t('1 / 2 = 50%', '1 / 2 = 50 %') : t('3 / 4 = 75%', '3 / 4 = 75 %'), clean > 0.5 ? c.compute : c.text)
      grade.fade(k(1, 1, 0.76, 0.86) * (1 - k(1, 2, 0, 0.08)) + k(1, 3, 0.05, 0.12) * (1 - k(1, 3, 0.58, 0.64)) + clean)
      const lay = k(1, 2, 0.1, 0.42)
      const match = k(1, 2, 0.48, 0.8)
      const strike = 1 - k(1, 3, 0, 0.12)
      strips.forEach((cells, side) => {
        cells.fade(k(1, 2, 0.08, 0.12) * strike)
        for (let i = 0; i < 100; i++) {
          const inside = side ? i > 4 : i < 95
          const shared = i > 4 && i < 95
          const u = clamp(lay * 130 - (side ? 99 - i : i) * 0.3)
          cells.set(i, { scale: inside ? u : 0, color: c.value, amount: shared ? clamp(match * 95 - (i - 5)) : 0 })
        }
      })
      legend.fade(k(1, 2, 0.1, 0.18) * strike)
      overlap.fade(k(1, 2, 0.8, 0.9) * strike)
      kit.focus(0.7 * k(1, 2, 0, 0.1) * (1 - k(1, 3, 0, 0.12)), table, strips, legend, overlap)
      kit.focus(0.55 * k(1, 3, 0, 0.12) * (1 - swap[1]), table, trays, strips, legend, overlap, train[4], train[5], exam, marks, grade, roles[2])

      // Step 3. Letters stand on ledges. Cubes count the pairs, the winner becomes a rule, the tiles obey it.
      const rise = k(2, 0, 0.12, 0.75)
      // The two counts: beat 2 on plain letters, then beat 4 once ri exists.
      const rounds = [
        { beat: 1, at: (row, j) => [0.1, 0.42, 0.6][row] + (row ? 0.08 : 0.1) * j, span: 0.15, rest: 0.84 },
        { beat: 3, at: (row, j) => [0.06, 0.18][row] + 0.06 * j, span: 0.11, rest: 0.33 },
      ]
      const hops = racks.map(() => ({}))
      counts.forEach(({ rows }, round) => {
        const { beat, at, span } = rounds[round]
        rows.forEach(({ cubes }, row) =>
          cubes.forEach(({ r, tiles }, j) => {
            const u = bump(k.raw(2, beat, at(row, j) - 0.03, at(row, j) + span - 0.03), 0.35)
            for (const i of tiles) hops[r][i] = Math.max(hops[r][i] ?? 0, u)
          }),
        )
      })
      const ri = k.raw(2, 2, 0.42, 0.86)
      const de = k.raw(2, 3, 0.64, 0.88)
      const line = (w) => stagger(k.raw(3, 0, 0.04, 0.3), 2 - w, 3, 0.35)
      // The reading head advances from the left until the budget is spent. Afterwards the whole text comes back.
      const spent = budget.value * k.raw(3, 1, 0.15, 0.75)
      // One token at a time, with a short rest on each.
      const stepped = Math.floor(spent) + ease((spent % 1) / 0.6)
      const head = k.on(3, 1) ? (spent > 0 ? stepped : 13 * (1 - k(3, 1, 0, 0.1))) : k.on(3, 2) ? mix(budget.value, 13, k(3, 2, 0, 0.12)) : 99
      const spread = (row, options) => {
        let tokens = 0
        words.forEach((text, w) => {
          tokens = spell(row[w], text, { ...options(w), from: tokens, limit: head })
        })
      }
      spread(racks, (w) => ({
        one: stagger(ri, w, 3, 0.55),
        two: w < 2 ? stagger(de, w, 2, 0.5) : 0,
        x: mix(X0, starts[w], line(w)),
        y: mix(RY[w], LY[2], line(w)),
        s: mix(1, S, line(w)),
        hop: (i) => hops[w][i] ?? 0,
        fade: (i) => k(2, 0, 0.1 + 0.1 * w + 0.03 * i, 0.2 + 0.1 * w + 0.03 * i),
      }))
      racks.forEach((rack, w) => rack.letters.forEach((item, i) => {
        // Letters come from the learner's side and land on their shelf.
        const wait = 1 - stagger(rise, w * 2 + i, 9, 0.8)
        item.lift(0.3 * wait).object.position.z += 1.6 * wait
      }))
      ledges.forEach((ledge) => ledge.fade(1 - k(3, 0, 0, 0.12)))
      // The total falls by one each time a pair closes.
      const closed = words.filter((_, w) => stagger(ri, w, 3, 0.55) >= 0.6).length
      const closedLater = words.filter((_, w) => w < 2 && stagger(de, w, 2, 0.5) >= 0.6).length
      const now = closedLater ? `10 − ${closedLater} = ${10 - closedLater}` : closed ? `13 − ${closed} = ${13 - closed}` : '4 + 5 + 4 = 13'
      total.write(now + ' tokens', c.text).fade(k(2, 0, 0.76, 0.86) * (1 - k(3, 0, 0, 0.12)))

      // Each board stays until the next count, so the learner can check why the winner won.
      const boards = [k(2, 1, 0.01, 0.08) * (1 - k(2, 3, 0, 0.05)), k(2, 3, 0.03, 0.09) * (1 - k(2, 4, 0, 0.12))]
      pairsTitle.write(k.since(2, 3) ? pairsTitle.initial : t('neighbors, first count', 'voisins, 1er comptage')).fade(k(2, 1, 0.01, 0.08) * (1 - k(2, 4, 0, 0.12)))
      counts.forEach(({ rows, rest }, round) => {
        const { beat, at, span, rest: last } = rounds[round]
        const won = round ? k(2, 3, 0.5, 0.58) : k(2, 2, 0.06, 0.16)
        const tie = round ? bump(k.raw(2, 3, 0.34, 0.54), 0.25) : 0
        rows.forEach(({ chip, cubes, number }, row) => {
          const best = row === round
          chip
            .fade(boards[round])
            .tone(c.weight, best ? 0.6 * won : 0)
            .glow(Math.max(0.7 * tie, best && !round ? 0.7 * bump(k.raw(2, 2, 0, 0.32), 0.3) : 0))
          cubes.forEach(({ from, item }, j) => {
            const u = k(2, beat, at(row, j), at(row, j) + span)
            const { x, y, z } = item.rest.position
            item
              .place(mix(from[0], x, u), mix(from[1], y, u), mix(from[2], z, u) + 0.8 * 4 * u * (1 - u))
              .fade(u > 0 ? boards[round] : 0)
              .glow(0.6 * tie)
          })
          const done = at(row, cubes.length - 1) + span - 0.02
          number.fade(k(2, beat, done, done + 0.05) * boards[round])
        })
        rest.fade(k(2, beat, last, last + 0.08) * boards[round])
      })
      const board = 1 - k(3, 0, 0, 0.12)
      rulesTitle.fade(k(2, 2, 0.08, 0.2) * board)
      slots.forEach((slot, i) => {
        const open = i ? k(2, 3, 0.46, 0.52) : k(2, 2, 0.02, 0.12)
        slot.fade(open * board)
        // A copy of the winning pair goes down and becomes the left side of the rule.
        const down = i ? k(2, 3, 0.5, 0.6) : k(2, 2, 0.12, 0.3)
        sources[i].place(2.6 - 2.5 * 4 * down * (1 - down), mix(CY[i], SY[i], down), 0.32 + 0.6 * 4 * down * (1 - down)).fade(down > 0 ? board : 0)
        const born = i ? k(2, 3, 0.58, 0.64) : k(2, 2, 0.3, 0.4)
        arrows[i].draw(born).fade(born * board)
        const turn = i ? k.raw(2, 4, 0.54, 0.86) : k.raw(2, 4, 0.24, 0.5)
        ranks[i].fade(open * board)
        results[i].size(0.6 + 0.4 * born).fade(born * board).glow(k.on(2, 4) ? 0.8 * bump(turn, 0.2) : i ? 0.6 * bump(k.raw(2, 3, 0.58, 0.88), 0.2) : 0.6 * bump(k.raw(2, 2, 0.34, 0.8), 0.2))
      })

      // A new word replays the two rules, in the same order.
      const one = k.raw(2, 4, 0.28, 0.5)
      const two = k.raw(2, 4, 0.58, 0.82)
      const stuck = word.search(/d[^e]/)
      const away = 1 - k(3, 0, 0, 0.12)
      spell(fresh, word, {
        one,
        two,
        fade: (i) => k(2, 4, 0.04 + 0.02 * i, 0.12 + 0.02 * i) * away,
        warn: stuck < 0 ? 0 : k(2, 4, 0.6, 0.7) * (1 - 0.35 * k(2, 4, 0.9, 1)),
      })
      freshLedge.fade(k(2, 4, 0, 0.1) * away)
      noRule.place(X0 + (stuck + 0.5) * P, -3.6, 0.6).fade(stuck < 0 ? 0 : k(2, 4, 0.66, 0.74) * away)
      const pieces = two > 0.6 ? cut(word) : one > 0.6 ? word.replaceAll('ri', '1').length : word.length
      freshLabel.write(t('new word: ', 'mot nouveau : ') + pieces + ' tokens').fade(k(2, 4, 0.14, 0.22) * away)
      kit.focus(0.6 * k(2, 4, 0.02, 0.14) * (1 - k(3, 0, 0, 0.1)), panel, fresh.letters, fresh.pairs, freshLedge, freshLabel, noRule, slots, ranks, sources, arrows, results, rulesTitle)

      // Step 4. The three words line up below. The same letters arrive twice above: untouched, then with ri only.
      extra.forEach((row, r) => {
        spread(row, (w) => ({
          one: r ? stagger(k.raw(3, 0, 0.5, 0.66), w, 3, 0.6) : 0,
          y: LY[r],
          fade: k(3, 0, 0.24 + 0.1 * r + 0.03 * w, 0.32 + 0.1 * r + 0.03 * w),
        }))
        row.forEach((rack, w) => {
          const wait = 1 - k(3, 0, 0.24 + 0.1 * r + 0.03 * w, 0.4 + 0.1 * r + 0.03 * w)
          for (const item of rack.letters) item.lift(0.3 * wait).object.position.z += 1.6 * wait
        })
      })
      const plural = (count, one, many) => n(count) + ' ' + (count === 1 || (!kit.en && count < 2) ? one : many)
      LY.forEach((y, r) => {
        const born = k(3, 0, 0.56 + 0.08 * r, 0.74 + 0.08 * r)
        const send = k.raw(3, 2, 0.12, 0.76)
        drawers[r].forEach((drawer, i) => {
          const u = stagger(born, i, drawers[r].length, 0.8)
          const out = stagger(send, i, 8, 0.6)
          drawer.move(0, 0, 0.9 * (1 - u)).fade(u > 0.02 ? u * 3 : 0).glow(0.6 * bump(clamp(out * 1.4), 0.3))
          // Four numbers leave each entry and lie down under the text.
          for (let j = 0; j < 4; j++) {
            const cell = i * 4 + j
            const home = vectors[r].homes[cell]
            const from = drawer.rest.position
            const x = mix(from.x + (j - 1.5) * 0.17, -3.25 + i * 0.94 + j * 0.205, out)
            const low = mix(from.y, y - 0.68, out)
            vectors[r].set(cell, { offset: [x - home.x, low - home.y, 0.6 + 0.9 * 4 * out * (1 - out) - 0.25 * out - home.z], scale: out > 0 ? 1 : 0 })
          }
        })
        vectors[r].fade(k.since(3, 2) ? 1 : 0)
        prices[r].fade(k(3, 2, 0.76, 0.86))
        const shown = k(3, 0, 0.66 + 0.08 * r, 0.74 + 0.08 * r)
        entries[r].fade(shown)
        const tokens = clamp(Math.round(head), 0, held[r].length)
        sums[r].write(k.on(3, 1) && spent > 0 ? plural(tokens, 'token', 'tokens') : sums[r].initial).fade(shown)
        const count = k(3, 1, 0.12, 0.2) * (1 - k(3, 2, 0, 0.1))
        rails[r].fade(k(3, 0, 0.6, 0.7) * (1 - k(3, 2, 0, 0.1)))
        // The rail lights up under every letter the tokens have covered.
        const read = held[r].reduce((sum, letters, i) => sum + letters * clamp(head - i), 0)
        for (let i = 0; i < 13; i++) rails[r].set(i, { color: c.compute, amount: count * clamp(read - i) })
        const letters = held[r].slice(0, tokens).reduce((sum, v) => sum + v, 0)
        covered[r].write(plural(letters, t('letter read', 'lettre lue'), t('letters read', 'lettres lues'))).fade(count)
      })
    },
  }
}

// Training a next-word decoder on "ride costs eight".
// Set 1 is a staircase: a shifted copy gives the targets, then four rows practise with the future covered.
// Set 2 weighs surprise: each time a chance is halved, the lost half falls and lands as one bit.
export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, ease, stagger, bump } = kit
  // The learner can uncover the next word in row 3, stop giving the true words, or make prices rare.
  let leak = false
  let free = false
  const uncover = kit.smooth(0)
  const rare = kit.smooth(0)

  // ---- Set 1: a staircase of rows --------------------------------------------------------------------------
  const first = kit.group()
  const P = 1.95
  const inX = (j) => -5.2 + P * j
  const guessX = 2.85
  const targetX = 5.5
  const treadY = (r) => 2.2 - 1.35 * r
  const rowY = (r) => treadY(r) + 0.48
  const rowZ = (r) => -1.8 + 1.2 * r
  const start = t('start', 'début')
  const end = t('end', 'fin')
  const words = [start, 'ride', 'costs', 'eight']
  const wordSize = [1.74, 0.96, 0.5]
  const word = (at, text, color = c.metal) =>
    kit.block({ parent: first, at, size: wordSize, color, face: 'front', text, textSize: 0.52 })
  const treads = [0, 1, 2, 3].map((r) =>
    kit.block({ parent: first, at: [-0.1, (treadY(r) - 2.75) / 2, rowZ(r)], size: [13.7, treadY(r) + 2.75, 1.2], color: c.plate, radius: 0.05, rough: 0.75 }),
  )
  // Row r of the exercise. All four rows start inside the first one.
  const inputs = [0, 1, 2, 3].map((r) => words.map((text, j) => word([inX(j), rowY(r), rowZ(r)], text, j ? c.metal : c.base)))
  const lastIn = word([inX(4), rowY(0), rowZ(0)], end, c.base)
  // The copy that slides one slot to the left. Its words are the targets.
  const copy = [...words, end].map((text, i) => word([inX(i - 1), rowY(1), rowZ(1)], text, i % 4 ? c.metal : c.base))
  const guesses = [0, 1, 2, 3].map((r) => word([guessX, rowY(r), rowZ(r)], ['ride', 'costs', 'six', end][r], c.value))
  const courier = word([inX(3), rowY(3), rowZ(3)], 'six', c.alert)
  const covers = [0, 1, 2].map((r) =>
    kit.block({
      parent: first,
      at: [(inX(r + 1) + inX(3)) / 2, rowY(r) + 0.05, rowZ(r) + 0.44],
      size: [(3 - r) * P - 0.08, 1.1, 0.14],
      color: '#3d5f7c',
      face: 'front',
      text: t('hidden', 'caché'),
      textSize: 0.42,
      radius: 0.05,
    }),
  )
  const numbers = [0, 1, 2, 3].map((r) => kit.label({ parent: first, at: [-6.6, rowY(r), rowZ(r) + 0.3], text: String(r + 1), size: 's' }))
  const inputName = kit.label({ parent: first, at: [1.75, rowY(0), rowZ(0) + 0.3], anchor: 'left', style: 'plain', text: t('input', 'entrée') })
  const targetName = kit.label({ parent: first, at: [1.75, rowY(1), rowZ(1) + 0.3], anchor: 'left', style: 'plain', text: t('target', 'cible'), color: c.value })
  const heads = [
    [inX(1.5), t('what the row reads', 'ce que la ligne lit'), c.text],
    [guessX, t('guess', 'réponse'), c.text],
    [targetX, t('target', 'cible'), c.value],
  ].map(([x, text, color]) => kit.label({ parent: first, at: [x, rowY(0) + 0.75, rowZ(0)], anchor: 'bottom', style: 'plain', text, color }))
  const three = kit.label({ parent: first, at: [inX(2), rowY(0) + 0.72, rowZ(0) + 0.2], anchor: 'bottom', text: t('3 words = 3 tokens', '3 mots = 3 tokens') })
  const downs = [0, 1, 2, 3].map((j) =>
    kit.path([[inX(j), treadY(0) - 0.02, rowZ(0) + 0.66], [inX(j), treadY(1) + 1.05, rowZ(0) + 0.72]], { parent: first, color: c.value, width: 0.04, arrow: true }),
  )
  const chances = [
    [1, '1/2'],
    [2, '1/8'],
  ].map(([j, text]) => kit.label({ parent: first, at: [inX(j), treadY(1) - 0.3, rowZ(1) + 0.7], anchor: 'top', text, color: c.value, size: 'l' }))
  // Sixteen equal chances: one row is a half, one cell of that row is an eighth of it.
  const grid = kit.cells({ parent: first, at: [-2.2, treadY(3) + 0.68, rowZ(3)], cols: 8, rows: 2, plane: 'wall', size: [0.78, 0.6, 0.3], gap: 0.06, color: c.base })
  const key = kit.label({ parent: first, at: [-2.2, treadY(3) - 0.22, rowZ(3) + 0.7], anchor: 'top', style: 'plain', text: t('1 cell = 1 chance in 16', '1 case = 1 chance sur 16') })
  const both = kit.label({ parent: first, at: [1.55, treadY(3) + 0.68, rowZ(3)], anchor: 'left', size: 'l', text: '1/2 × 1/8\n= 1/16', color: c.value })
  const runs = [0, 1, 2, 3].map((r) =>
    kit.path([[inX(r) + 0.1, treadY(r) + 0.14, rowZ(r) + 0.56], [guessX - 0.98, treadY(r) + 0.14, rowZ(r) + 0.56]], { parent: first, color: c.compute, width: 0.045, arrow: true }),
  )
  const marks = [0, 1, 2, 3].map((r) => kit.label({ parent: first, at: [(guessX + targetX) / 2, rowY(r), rowZ(r) + 0.3], text: '✓', size: 's', color: c.compute }))
  const tests = [0, 1, 2, 3].map((r) => kit.label({ parent: first, at: [guessX + 1.2, rowY(r), rowZ(r) + 0.3], anchor: 'left', text: t('identical', 'identiques'), color: c.compute }))
  const truth = kit.label({ parent: first, at: [inX(3), treadY(3) - 0.12, rowZ(3) + 0.75], anchor: 'top', text: t('true word', 'vrai mot'), color: c.compute })

  // ---- Set 2: chances that are cut, costs that pile up -----------------------------------------------------
  const second = kit.group()
  const SX = [-5.4, -1.8, 1.8, 5.4]
  const CUBE = 0.9
  const cubeY = (j) => 0.5 + CUBE / 2 + j * 0.94
  const BY = 5.55
  const ground = kit.floor({ parent: second, w: 15, d: 3.4, at: [0, 0.1] })
  const stations = SX.map((x, i) => ({
    x,
    plinth: kit.block({ parent: second, at: [x, 0.25, 0], size: [3.3, 0.5, 1.5], color: c.base, face: 'front', text: ['costs', 'eight', t('both', 'les deux'), t('average', 'moyenne')][i], textSize: 0.42 }),
    slot: kit.block({ parent: second, at: [x, BY, -0.31], size: [3.36, 0.8, 0.2], color: c.deep, shadow: false }),
    bar: kit.cells({ parent: second, at: [x, BY, 0], cols: 16, rows: 1, plane: 'wall', size: [0.18, 0.62, 0.4], gap: 0.02, color: c.value }),
    cubes: [0, 1, 2, 3].map((j) => kit.block({ parent: second, at: [x, cubeY(j), 0], size: [CUBE, CUBE, CUBE], color: c.alert })),
    chance: kit.label({ parent: second, at: [x, BY + 0.46, 0], anchor: 'bottom', text: i > 1 ? '1/2 × 1/8\n= 1/16' : '1/8', color: c.value }),
    cost: kit.label({ parent: second, at: [x, cubeY([0, 2, 3, 1][i]) + 0.55, 0], anchor: 'bottom', text: '3 bits', color: c.alert }),
  }))
  // Step 4: the two models, first on a budget, then on the same two words.
  const LY = [3.7, 0]
  const lanes = kit.group({ parent: second })
  const shelf = kit.block({ parent: lanes, at: [0, LY[0] - 0.12, 0], size: [14, 0.24, 1.7], color: c.plate, rough: 0.7 })
  const CP = 1.2
  const budget = LY.map((y) => kit.cells({ parent: lanes, at: [1.1, y + 0.3, 0], cols: 8, rows: 1, plane: 'wall', size: [1.12, 0.56, 1.1], gap: CP - 1.12, color: c.base }))
  const page = (x, y, text) => kit.block({ parent: lanes, at: [x, y + 1.26, 0.1], size: [0.9, 1.26, 0.12], color: '#c3d3de', face: 'front', text, textSize: 0.56 })
  const pages = [
    Array.from({ length: 8 }, (_, i) => page(1.1 + (i - 3.5) * CP, LY[0], String(i + 1))),
    Array.from({ length: 4 }, (_, i) => page(1.1 + (2 * i - 3) * CP, LY[1], String(i + 1))),
  ]
  const models = [
    kit.block({ parent: lanes, at: [-5.6, LY[0] + 0.6, 0], size: [1.6, 1.2, 1.2], color: c.weight, face: 'front', text: 'A', textSize: 0.7 }),
    kit.block({ parent: lanes, at: [-5.6, LY[1] + 1.2, 0], size: [1.6, 2.4, 1.2], color: c.weight, face: 'front', text: 'B', textSize: 0.7 }),
  ]
  const readings = LY.map((y, i) => kit.label({ parent: lanes, at: [1.1, y + 2.05, 0.1], anchor: 'bottom', text: t(`8 units, ${i ? 4 : 8} pages`, `8 calculs, ${i ? 4 : 8} pages`) }))
  const slabs = [-3.6, 3.6].map((x, i) =>
    kit.block({ parent: second, at: [x, -1.16, 1.1], size: [6.95, 1.82, 1.6], color: '#5a4c8c', face: 'front', text: (i ? 'B' : 'A') + '\n(1 + 3) / 2 = 2 bits\n2² = 4', textSize: 0.42 }),
  )
  const levels = [-3.6, 3.6].map((x) => kit.block({ parent: second, at: [x, 2.38, 0.56], size: [4.9, 0.09, 0.09], color: c.text, radius: 0.03, shadow: false }))
  // A's costs label stands under its line and B's labels stand over theirs, so the two names take opposite sides.
  const levelNames = [-3.6, 3.6].map((x, m) => kit.label({ parent: second, at: [x, 2.4, 0.56], anchor: m ? 'top' : 'bottom', style: 'plain', text: t('average', 'moyenne') }))

  const aside = kit.label({ parent: second, at: [SX[0] + 0.62, cubeY(0), 0.3], anchor: 'left', text: '1 bit', color: c.alert })

  const bits = (v) => n(v, 1) + (kit.en ? (v === 1 ? ' bit' : ' bits') : v < 2 ? ' bit' : ' bits')
  const FRACTIONS = ['1', '1/2', '1/4', '1/8', '1/16']
  // Slices 8 to 15 leave at the first halving, 4 to 7 at the second, and so on. Slice 0 is the last sixteenth.
  const halving = (i) => (i ? 3 - Math.floor(Math.log2(i)) : 9)
  const cut = (station, cuts, falls = true) => {
    for (let i = 1; i < 16; i++) {
      const u = clamp((cuts - halving(i)) / 0.7)
      if (!u) continue
      const home = (i - 7.5) * 0.2
      station.bar.set(i, {
        offset: falls ? [-home * 0.85 * u, (cubeY(halving(i)) - BY) * u * u, 0.35 * u] : [0, -0.9 * u * u, 0.3 * u],
        scale: u > 0.985 ? 0 : falls ? 1 - 0.2 * u : 1 - u,
        color: c.alert,
        amount: u,
      })
    }
  }
  const settled = (cuts) => Math.floor(cuts + 0.9)

  const top = { on: [[-6.2, 0.85, 0, 3.7, 3.3, -1.8], three], yaw: -7, pitch: 17, pad: 0.03 }
  const pairs = { on: [[-6.3, -2, 2.2, 4, 3.4, -1.8], key], yaw: -7, pitch: 17, pad: 0.03 }
  const stairs = { on: [inputs, guesses, numbers, [-6.7, -2.3, 2.3, 6.8, 3.4, -1.8], heads], yaw: -5, pitch: 17, pad: 0.03 }
  const two = { on: [stations.slice(0, 2).map((s) => [s.plinth, s.slot, s.chance, s.cost])], yaw: -8, pitch: 9 }
  const four = { on: [stations.map((s) => [s.plinth, s.slot, s.chance, s.cost])], yaw: 0, pitch: 8, pad: 0.03 }
  const race = { on: [lanes], yaw: -7, pitch: 12 }
  const verdict = { on: [stations.map((s) => [s.slot, s.chance]), slabs], yaw: 0, pitch: 7, pad: 0.03 }

  return {
    steps: [
      {
        title: t('The next word is the target', 'Le mot suivant est la cible'),
        beats: [
          {
            shot: top,
            say: t(
              'The example is “ride costs eight”: 3 words, one token each. Add a **start** mark and an **end** mark.',
              'L’exemple est « ride costs eight » : 3 mots, un token chacun. On ajoute une marque de **début** et une marque de **fin**.',
            ),
          },
          {
            say: t(
              'Copy the row and slide it one slot to the left. Below each word now stands the next one: its **target**.',
              'On copie la ligne et on la décale d’un cran vers la gauche. Sous chaque mot se trouve le suivant : sa **cible**.',
            ),
          },
          {
            shot: pairs,
            say: t(
              'After ride, the model gives costs a chance of 1/2, then eight a chance of 1/8. Both in a row: **1/16**.',
              'Après ride, costs reçoit une probabilité de 1/2, puis eight en reçoit une de 1/8. Les deux à la suite : **1/16**.',
            ),
          },
          {
            say: t(
              'When it writes alone, the model has no targets. Each word it picks climbs up and becomes the next **input**.',
              'Quand il écrit seul, le modèle n’a pas de cible. Chaque mot choisi monte dans la ligne du haut et devient une **entrée**.',
            ),
          },
        ],
      },
      {
        title: t('Four exercises, the future hidden', 'Quatre exercices, le futur caché'),
        beats: [
          {
            shot: stairs,
            say: t(
              'In training, the full sentence is known. Copy the input 4 times, with one target per row: **4 exercises**.',
              'À l’entraînement, la phrase entière est connue. On copie l’entrée 4 fois, avec une cible par ligne : **4 exercices**.',
            ),
          },
          {
            say: t(
              'A **causal mask** hides every word to the right. Row 3 must predict eight without seeing it.',
              'Un **masque causal** cache tous les mots de droite. La ligne 3 doit prédire eight sans le voir.',
            ),
          },
          {
            get say() {
              if (leak)
                return t(
                  'All rows run together. Row 3 sees eight and copies it: a **perfect score** that proves nothing.',
                  'Les lignes calculent ensemble. La ligne 3 voit eight et le copie : un **score parfait** qui ne prouve rien.',
                )
              return free
                ? t(
                    'Each row now waits for the previous guess. Row 4 reads **six**, a wrong price, instead of the true word.',
                    'Chaque ligne attend maintenant la réponse d’avant. La ligne 4 lit **six**, un prix faux, au lieu du vrai mot.',
                  )
                : t(
                    'All rows run together. Row 3 wrongly guesses six, yet row 4 still reads the true word: this is **teacher forcing**.',
                    'Les lignes calculent ensemble. La ligne 3 se trompe avec six, mais la ligne 4 lit le vrai mot : c’est le **teacher forcing**.',
                  )
            },
          },
          {
            get say() {
              if (free)
                return t(
                  'Row 4 has just practised on **six**, a price nobody wrote. True words keep one mistake from spoiling the next exercise.',
                  'La ligne 4 vient de s’exercer sur **six**, un prix que personne n’a écrit. Les vrais mots évitent qu’une erreur gâche l’exercice suivant.',
                )
              return leak
                ? t(
                    'Replace eight with nine at the end. The guess of row 3 changes too: it was reading the answer. There is a **leak**.',
                    'Remplace eight par nine à la fin. La réponse de la ligne 3 change aussi : elle lisait la solution. Il y a une **fuite**.',
                  )
                : t(
                    'To test the mask, replace eight with nine. Rows 1 to 3 give **exactly the same scores**: nothing leaked.',
                    'Pour tester le masque, remplace eight par nine. Les lignes 1 à 3 gardent **exactement les mêmes scores** : rien n’a fuité.',
                  )
            },
          },
        ],
      },
      {
        title: t('Half the chance, one more bit', 'Chance divisée par 2, un bit de plus'),
        beats: [
          {
            shot: two,
            say: t(
              'A certain answer costs 0 bits. Each time the chance of the right word is halved, it costs **1 bit** more.',
              'Une réponse certaine coûte 0 bit. Chaque fois que la chance du bon mot est divisée par deux, le coût monte de **1 bit**.',
            ),
          },
          {
            say: t(
              'The word eight only had 1/8. That takes three halvings, 1/2, 1/4, 1/8. This surprise costs **3 bits**.',
              'Le mot eight n’avait que 1/8. Il faut couper trois fois en deux : 1/2, 1/4, 1/8. Cette surprise coûte **3 bits**.',
            ),
          },
          {
            shot: four,
            say: t(
              'Chances multiply, costs add up. 1/2 × 1/8 = 1/16 becomes 1 + 3 = **4 bits**.',
              'Les chances se multiplient, les coûts s’additionnent. 1/2 × 1/8 = 1/16 devient 1 + 3 = **4 bits**.',
            ),
          },
          {
            say: t(
              'Share 4 bits between 2 words: **2 bits** on average. It is like choosing among 2² = 4 equally likely words: **perplexity**.',
              'On partage 4 bits entre 2 mots : **2 bits** en moyenne. C’est comme hésiter entre 2² = 4 mots aussi probables : la **perplexité**.',
            ),
          },
        ],
      },
      {
        title: t('Same average, different prices', 'Même moyenne, prix différents'),
        beats: [
          {
            shot: race,
            say: t(
              'Two models, the same budget of 8 units. B is twice as large, spends 2 units per page and reads **half as much**.',
              'Deux modèles, le même budget de 8 calculs. B est deux fois plus gros : il dépense 2 calculs par page et lit **deux fois moins**.',
            ),
          },
          {
            shot: verdict,
            say: t(
              'On the same two words, A pays 1 + 3 bits and B pays 2 + 2. Same average, **2 bits**, and same perplexity, **4**.',
              'Sur les mêmes mots, A paie 1 + 3 bits et B paie 2 + 2. Même moyenne, **2 bits**, et même perplexité, **4**.',
            ),
          },
          {
            say: t(
              'Look at the price alone: eight costs A 3 bits and B only 2. B gives it **twice the chance**. Publish both results.',
              'Regarde le prix seul : eight coûte 3 bits à A et 2 à B, qui lui donne **deux fois plus de chances**. Publie les deux résultats.',
            ),
          },
        ],
      },
    ],
    explore: [3, 2, 1],
    hint: t(
      'Make prices rare. Predict which model the average will prefer, then check which one is better on prices.',
      'Rends les prix rares. Prédis quel modèle la moyenne va préférer, puis regarde lequel est meilleur sur les prix.',
    ),
    buttons: [
      {
        label: t('Prices: 1 target in 10', 'Prix : 1 cible sur 10'),
        on: () => rare.target === 1,
        run() {
          const on = rare.target === 0
          kit.goto(3, 2)
          rare.to(on ? 1 : 0)
          kit.say(
            on
              ? t(
                  'The average of A falls to 1.2 bits and B stays at 2. The average now prefers A, which still pays 3 bits on every price, against 2 for B.',
                  'La moyenne de A tombe à 1,2 bit, celle de B reste à 2. La moyenne préfère maintenant A, qui paie toujours 3 bits sur chaque prix, contre 2 pour B.',
                )
              : t('Prices are 1 target in 2 again. Both averages are back to 2 bits.', 'Les prix redeviennent 1 cible sur 2. Les deux moyennes reviennent à 2 bits.'),
          )
        },
      },
      {
        label: t('Remove the mask from row 3', 'Retirer le masque de la ligne 3'),
        on: () => leak,
        run() {
          leak = !leak
          free = false
          kit.play(1, 3)
          uncover.to(leak ? 1 : 0)
          kit.say(
            leak
              ? t('Without its mask, row 3 reads the answer. When eight becomes nine, its guess changes too: the test finds the leak.', 'Sans masque, la ligne 3 lit la solution. Quand eight devient nine, sa réponse change aussi : le test trouve la fuite.')
              : t('The mask is back. Row 3 guesses six, whatever the ending says.', 'Le masque est remis. La ligne 3 répond six, quelle que soit la fin.'),
          )
        },
      },
      {
        label: t('Row 4 reads the guess six', 'La ligne 4 lit la réponse six'),
        on: () => free,
        run() {
          free = !free
          leak = false
          uncover.to(0)
          kit.play(1, 2)
          kit.say(
            free
              ? t('Without the true words, the rows run one after the other, and row 4 practises on a wrong price.', 'Sans les vrais mots, les lignes passent l’une après l’autre, et la ligne 4 s’exerce sur un prix faux.')
              : t('Every row reads the true words again, so all four run together.', 'Chaque ligne lit de nouveau les vrais mots : les quatre calculent ensemble.'),
          )
        },
      },
    ],
    reset() {
      leak = free = false
      uncover.set(0)
      rare.set(0)
    },
    update(k) {
      const swap = k(2, 0, 0, 0.13)
      first.move(-9 * swap, 0, 0).fade(1 - swap * 1.6)
      second.move(9 * (1 - swap), 0, 0).fade(swap * 1.6 - 0.6)

      // Step 1. Markers arrive, the copy slides, chances appear, then the model writes alone.
      const opened = k(0, 0, 0.16, 0.44)
      const closed = k(0, 0, 0.5, 0.8)
      const copied = k(0, 1, 0.08, 0.42)
      const slid = k(0, 1, 0.48, 0.72)
      const alone = k(0, 3, 0.03, 0.12)
      const picked = (j) => (k.since(0, 3) ? Math.max(1 - alone, k(0, 3, 0.16 + 0.2 * j, 0.21 + 0.2 * j)) : 1)
      const climb = (j) => k(0, 3, 0.22 + 0.2 * j, 0.34 + 0.2 * j)
      const rows = k(1, 0, 0, 0.1)
      // The mask test needs the true words. When row 4 reads the guess, beat 4 keeps the picture and points at the wrong price.
      const tested = k.since(1, 3) && !free
      const veil = free ? 0 : k(1, 3, 0.02, 0.14)
      const flip = free ? 0 : k.raw(1, 3, 0.18, 0.46)
      const swapped = flip > 0.5 ? 'nine' : 'eight'
      const turned = ease(flip)
      const swing = Math.PI * (turned < 0.5 ? -turned : 1 - turned)

      inputs.forEach((row, r) => {
        const down = r ? stagger(k(1, 0, 0.5, 0.86), r - 1, 3, 0.5) : 1
        row.forEach((item, j) => {
          const { x, y, z } = item.rest.position
          if (r) item.place(x, mix(rowY(0), y, down), mix(rowZ(0), z, down) + 0.6 * 4 * down * (1 - down)).fade(down > 0 ? 1 : 0)
          else if (!j) item.move(-2.2 * (1 - opened), 0, 0).fade(opened)
          else if (k.on(0, 3)) {
            // The chosen word leaves the lower row and lands in the next slot of the input.
            const u = climb(j - 1)
            if (u > 0) item.place(mix(inX(j - 1), x, u), mix(rowY(1), y, u), mix(rowZ(1), z, u) + 0.9 * 4 * u * (1 - u)).tone(c.value, 1 - k(0, 3, 0.36 + 0.2 * (j - 1), 0.42 + 0.2 * (j - 1)))
            else item.fade(1 - alone)
          }
          if (j === 3) item.write(swapped).turn(swing, 0, 0)
        })
      })
      three.fade(1 - copied * 4)
      lastIn.move(2.4 * (1 - closed), 0, 0).fade(closed * (1 - slid))
      copy.forEach((item, i) => {
        const u = stagger(copied, i, 5, 0.75)
        const fly = i ? stagger(k(1, 0, 0.1, 0.5), i - 1, 4, 0.6) : 0
        const x = mix(inX(i), inX(i - 1), slid)
        item
          .place(mix(x, targetX, fly), mix(mix(rowY(0), rowY(1), u), rowY(i - 1), fly), mix(mix(rowZ(0), rowZ(1), u), rowZ(i - 1), fly) + 0.7 * 4 * u * (1 - u) + 1.1 * 4 * fly * (1 - fly))
          .fade(u > 0 ? (i ? picked(i - 1) : 1 - slid) : 0)
          .tone(c.value, slid)
        if (i) item.fade(item.opacity * (1 - veil))
      })
      inputName.fade(k(0, 1, 0.66, 0.76) * (1 - rows))
      targetName.write(k.on(0, 3) && alone > 0.5 ? t('picked word', 'mot choisi') : targetName.initial).fade(k(0, 1, 0.66, 0.76) * (1 - rows))
      downs.forEach((down, j) => {
        const u = k(0, 1, 0.7 + 0.04 * j, 0.78 + 0.04 * j)
        down.draw(u).fade(u * (1 - k(0, 3, 0, 0.1)))
      })
      const half = k(0, 2, 0.16, 0.44)
      const eighth = k(0, 2, 0.5, 0.74)
      const quiet = k(0, 3, 0, 0.1) * (1 - k(0, 3, 0.84, 0.95))
      chances[0].fade(k(0, 2, 0.12, 0.2) * picked(1) * (1 - rows))
      chances[1].fade(k(0, 2, 0.46, 0.54) * picked(2) * (1 - rows))
      grid.fade(k(0, 2, 0.04, 0.12) * (1 - rows)).dim(0.6 * quiet)
      key.fade(k(0, 2, 0.04, 0.12) * (1 - rows)).dim(0.6 * quiet)
      for (let i = 0; i < 16; i++) {
        const lit = i < 8 ? clamp(half * 9 - i) : 0
        const lost = i ? clamp(eighth * 9 - (8 - i)) : 0
        grid.set(i, { color: c.value, amount: lit * (1 - 0.68 * lost), offset: [0, 0, i ? 0 : 0.28 * eighth] })
      }
      both.fade(k(0, 2, 0.72, 0.82) * (1 - rows)).dim(0.6 * quiet)

      // Step 2. Four rows, one cover per row, and the same calculation at the same time.
      numbers.forEach((label, r) => label.fade(r ? k(1, 0, 0.6 + 0.08 * r, 0.7 + 0.08 * r) : k(1, 0, 0.5, 0.6)))
      heads[0].fade(k(1, 0, 0.8, 0.9))
      covers.forEach((cover, r) => {
        const u = stagger(k(1, 1, 0.14, 0.66), r, 3, 0.4)
        const lifted = r === 2 ? uncover.value : 0
        cover
          .move(0, 1.5 * (1 - u) + 1.1 * lifted, 0.5 * (1 - u))
          .fade(Math.min(1, 2 * u) * (1 - 0.68 * veil) * (1 - lifted))
          .write(veil > 0.4 ? '' : cover.initial)
      })
      const asked = bump(k.raw(1, 1, 0.68, 1), 0.3)
      copy[3].glow(0.8 * asked)
      covers[2].glow(0.5 * asked)

      // With the true words, all rows run in the same window. Without them, each one waits for the previous guess.
      const from = (r) => (free ? 0.08 + 0.2 * r : 0.12)
      const long = free ? 0.12 : 0.28
      heads[1].fade(k(1, 2, 0.04, 0.12))
      const again = free ? 0 : k(1, 3, 0.5, 0.68)
      const compared = free ? 0 : k(1, 3, 0.68, 0.86)
      const right = [true, true, leak, true]
      guesses.forEach((guess, r) => {
        const run = k(1, 2, from(r), from(r) + long)
        const born = k(1, 2, from(r) + long - 0.02, from(r) + long + 0.05)
        const judged = free ? born : k(1, 2, 0.5, 0.58)
        runs[r].draw(tested ? again : run).fade((tested ? again : run) > 0 ? 1 : 0)
        if (r === 2) guess.write(leak ? (again > 0.9 ? 'nine' : 'eight') : 'six')
        guess
          .size(0.6 + 0.4 * born)
          .fade(born)
          .tone(right[r] ? c.compute : c.alert, judged)
          .glow(free ? 0 : 0.6 * bump(k.raw(1, 3, 0.62, 0.9), 0.3))
        const same = r < 3 && !(leak && r === 2)
        marks[r].write(right[r] ? '✓' : '✗', right[r] ? c.compute : c.alert).fade(judged * (1 - veil))
        tests[r]
          .write(same ? tests[r].initial : t('changed', 'changés'), same ? c.compute : r < 3 ? c.alert : c.text)
          .fade(stagger(compared, r, 4, 0.6))
      })
      heads[2].write(compared > 0 ? 'scores' : heads[2].initial, compared > 0 ? c.text : c.value).fade(k(1, 0, 0.4, 0.5) * (1 - veil) + compared)
      const told = k(1, 2, 0.62, 0.72)
      const given = free ? 0 : told * (1 - k(1, 3, 0, 0.1))
      truth.fade(given)
      inputs[3][3].tone(c.compute, given).glow(0.5 * given)
      if (free) {
        inputs[3][3].fade(k.since(1, 0) ? (k.since(1, 2) ? 1 - k(1, 2, 0, 0.06) : inputs[3][3].opacity) : 0)
        const u = k(1, 2, 0.6, 0.69)
        const wrong = bump(k.raw(1, 3, 0.1, 0.8), 0.3)
        courier
          .glow(0.9 * wrong)
          .place(mix(guessX, inX(3), u), mix(rowY(2), rowY(3), u) + 0.2 * wrong, mix(rowZ(2), rowZ(3), u) + 0.8 * 4 * u * (1 - u) + 0.3 * wrong)
          .fade(u > 0 ? 1 : 0)
      } else courier.fade(0)

      // Step 3. The lost half falls and becomes a cube. Then costs add up and are shared.
      const race = k(3, 0, 0, 0.1)
      const ready = k(3, 1, 0.08, 0.18)
      const versus = k.since(3, 1)
      const seen = [k(2, 0, 0.02, 0.12), k(2, 0, 0.02, 0.12), k(2, 2, 0, 0.1), k(2, 3, 0, 0.1)]
      const landing = (j) => k(2, 2, 0.12 + 0.17 * j, 0.26 + 0.17 * j)
      const dropped = [
        k.raw(2, 0, 0.42, 0.82),
        3 * k.raw(2, 1, 0.12, 0.84),
        [0, 1, 2, 3].reduce((sum, j) => sum + k.raw(2, 2, 0.24 + 0.17 * j, 0.34 + 0.17 * j), 0),
        0,
      ]
      const final = [1, 3, 2, 2]
      const share = mix(0.5, 0.1, rare.value)
      stations.forEach((s, i) => {
        const shown = versus ? ready : seen[i] * (1 - race)
        const cuts = versus ? final[i] : dropped[i]
        const price = i % 2 === 1
        s.plinth
          .write(versus ? (rare.target ? (price ? '1 × eight' : '9 × costs') : price ? 'eight' : 'costs') : s.plinth.initial)
          .fade(shown)
        s.slot.fade(shown)
        s.bar.fade(shown)
        cut(s, cuts, !versus && i < 2)
        let count = 0
        s.cubes.forEach((cube, j) => {
          const { x, y } = cube.rest.position
          if (versus) {
            const order = [0, 1, 4, 5][i] + j
            const u = j < final[i] ? stagger(k(3, 1, 0.18, 0.6), order, 7, 0.7) : 0
            cube.place(x, y + 1.4 * (1 - u), 0).fade(u > 0 ? Math.min(1, 2 * u) : 0)
            count = final[i]
          } else if (i < 2) {
            const u = clamp((cuts - j - 0.55) / 0.45)
            cube.size(mix(0.3, 1, ease(u))).fade(u > 0 ? shown : 0)
            if (u > 0.5) count++
          } else {
            // These cubes come from the towers on their left.
            const source = i === 2 ? (j ? [SX[1], cubeY(j - 1)] : [SX[0], cubeY(0)]) : [SX[2], cubeY(2 + j)]
            const u = i === 2 ? landing(j) : j < 2 ? k(2, 3, 0.12 + 0.14 * j, 0.28 + 0.14 * j) : 0
            const arc = 4 * u * (1 - u)
            cube.place(mix(source[0], x, u), mix(source[1], y, u) + 0.5 * arc, 1.3 * arc).fade(u > 0 ? 1 - race : 0)
            if (u > 0.95) count++
          }
        })
        const level = settled(cuts)
        const summed = i === 2 && !versus && cuts > 3.9
        s.chance.write(summed ? '1/2 × 1/8\n= 1/16' : !level && i < 2 ? t('1 = certain', '1 = certain') : FRACTIONS[level]).fade(shown)
        s.cost
          .write(summed ? '1 + 3 = ' + bits(4) : i === 3 && !versus && count === 2 ? '4 / 2 = ' + bits(2) : bits(count))
          .place(s.x, 0.5 + 0.94 * count + 0.06, 0)
          .fade(versus ? (i ? k(3, 1, 0.4 + 0.05 * i, 0.5 + 0.05 * i) : 0) : shown)
      })
      aside.fade(k(3, 1, 0.4, 0.5))
      // Two bits are two doublings: one choice, then two, then four.
      if (!versus) {
        const one = k(2, 3, 0.46, 0.6)
        const two = k(2, 3, 0.64, 0.78)
        const last = stations[3]
        for (let i = 0; i < 16; i++) {
          const part = Math.floor(i / 4)
          last.bar.set(i, { offset: [mix(0.1 * one * (part < 2 ? -1 : 1), 0.17 * (part - 1.5), two), 0, 0] })
        }
        const choices = two > 0.5 ? 4 : one > 0.5 ? 2 : 1
        last.chance.write(choices === 4 ? t('perplexity\n2² = 4', 'perplexité\n2² = 4') : String(choices)).fade(k(2, 3, 0.4, 0.5) * (1 - race))
      }

      // Step 4. Same budget, then the same two words for both models.
      const leave = k(3, 1, 0, 0.12)
      lanes.fade(k(3, 0, 0.04, 0.14) * (1 - leave))
      const spend = k.raw(3, 0, 0.18, 0.82) * 8
      budget.forEach((cells, m) => {
        for (let i = 0; i < 8; i++) cells.set(i, { color: c.compute, amount: clamp((spend - i) * 2) })
        pages[m].forEach((sheet, i) => {
          const u = ease((spend - (m ? 2 * i + 1.5 : i + 0.5)) / 0.5)
          sheet.lift(1.1 * (1 - u)).fade(u)
        })
        const done = pages[m].filter((_, i) => spend >= (m ? 2 * i + 2 : i + 1)).length
        const used = Math.floor(spend + 0.5)
        const s = (count) => (kit.en ? count !== 1 : count > 1) ? 's' : ''
        readings[m].write(t(`${used} unit`, `${used} calcul`) + s(used) + `, ${done} page` + s(done)).fade(k(3, 0, 0.14, 0.24))
      })
      const mean = k(3, 1, 0.62, 0.74)
      const worth = [(1 - share) * 1 + share * 3, 2]
      slabs.forEach((slab, m) => {
        const name = t('Model ', 'Modèle ') + 'AB'[m]
        const [a, b] = m ? [2, 2] : [1, 3]
        const sum = rare.target ? `(9 × ${a} + 1 × ${b}) / 10` : `(${a} + ${b}) / 2`
        const value = rare.target && !m ? 1.2 : 2
        const perplexity = value === 2 ? '2² = 4' : '≈ ' + n(2 ** value, 1)
        slab
          .write(mean > 0.5 ? `${name}\n${sum} = ${bits(value)}\n${t('perplexity', 'perplexité')} ${perplexity}` : name)
          .fade(ready)
        levels[m].place(SX[2 * m] + 1.8, 0.5 + 0.94 * worth[m], 0.56).fade(mean)
        levelNames[m].place(SX[2 * m] + 1.8, (m ? 0.44 : 0.62) + 0.94 * worth[m], 0.56).fade(mean)
      })
      const look = k(3, 2, 0.06, 0.24)
      const price = [stations[1], stations[3]].map((s) => [s.plinth, s.slot, s.bar, s.cubes, s.chance, s.cost])
      kit.focus(0.6 * look - 0.25 * k(3, 2, 0.85, 1), ground, slabs, price)
      const beat = bump(k.raw(3, 2, 0.24, 0.62), 0.25)
      stations[1].cubes[2].glow(0.9 * beat).lift(0.3 * beat)
      stations[3].bar.glow(bump(k.raw(3, 2, 0.5, 0.95), 0.25))
    },
  }
}

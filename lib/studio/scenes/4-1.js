// From token to contextual vector: "bank" starts at [3, 4], reads the clue "check", leaves at [2, 6].
export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, stagger, bump } = kit
  const pct = (v) => n(v * 100, 0) + t('%', ' %')
  // French decimals use a comma, so the whole equation changes separator when one appears.
  const pairs = (...rows) => {
    const texts = rows.map((row) => row.map((value) => n(value, 1)))
    const separator = texts.flat().some((text) => text.includes(',')) ? ' ; ' : ', '
    return texts.map((row) => `[${row.join(separator)}]`)
  }
  const bank = t('bank', 'banque')
  const clues = [t('check', 'chèque'), t('seeds', 'graines'), '…']
  // The learner changes the clue, removes it, or halves the starting row.
  let clue = 0
  const correction = [kit.smooth(-1), kit.smooth(2)]
  const scale = kit.smooth(1)

  const panel = kit.wall({ w: 13.8, h: 7.6, at: [0.2, -0.3] })
  const light = '#d8e8f0'
  const word = (x, y, text, color = c.base, w = 1.6) =>
    kit.block({ at: [x, y, 0.25], size: [w, 0.6, 0.5], face: 'front', text, textSize: 0.38, color })

  // Two sentences share one column for the same word: clues sit before it in one, after it in the other.
  const sentences = [
    { y: 0.7, first: 0, words: t(['a', 'check', 'at', 'the', bank], ['un', 'chèque', 'à', 'la', bank]) },
    { y: -2.85, first: 3, words: t(['a', bank, 'of', 'rare', 'seeds'], ['une', bank, 'de', 'graines']) },
  ]
  const spots = sentences.flatMap(({ y, first, words }, line) =>
    words.map((text, i) => ({ text, line, x: 0.2 + (first + i - t(3.5, 3)) * t(1.6, 1.8), y })),
  )
  const tiles = spots.map(({ text, x, y }) => word(x, y, text, text === bank ? light : c.base, t(1.46, 1.62)))
  const find = (line, text) => spots.findIndex((s) => s.line === line && s.text === text)
  const bankA = find(0, bank)
  const bankB = find(1, bank)
  const checkA = find(0, clues[0])
  const seedsB = find(1, clues[1])

  // A number is a stack of bricks. One brick is worth 1 everywhere in the scene.
  const U = 0.34
  const brick = { size: [0.5, U - 0.04, 0.42], gap: 0.04, color: c.value, plane: 'wall' }
  const stack = (x, foot) => kit.cells({ at: [x, foot + 3 * U, 0.3], cols: 2, rows: 6, ...brick })
  const fill = (cells, values, move) => {
    for (let col = 0; col < 2; col++)
      for (let i = 0; i < 6; i++) {
        const part = clamp(values[col] - i)
        cells.set(cells.index(col, 5 - i), { scale: part > 0.02 ? 1 : 0, stretch: part, ...move?.(col, i) })
      }
  }
  // The English “a” appears twice, so it has the same row twice.
  const rowOf = [[2, 1], [1, 3], [2, 2], [1, 1], [3, 4], t([2, 1], [2, 3]), [3, 4], [4, 1], [3, 2], [2, 4]]
  const plain = spots.map((_, i) => i).filter((i) => spots[i].text !== bank)
  const others = kit.cells({ at: [0, 0, 0.3], cols: 8, rows: plain.length, ...brick })
  const startA = stack(spots[bankA].x, 1.02)
  const startB = stack(spots[bankB].x, -2.53)
  const ids = [bankA, bankB].map((i) => kit.token({ at: [spots[i].x, spots[i].y + 0.4, 0.5], anchor: 'bottom', text: '17', size: 'l' }))

  // The learned table, with three of its rows.
  const table = kit.group({ at: [-4.15, -1.95, 0] })
  const shelves = [
    ['16', '1    5'],
    ['17', '3    4'],
    ['18', '6    2'],
  ].map(([id, row], i) => {
    const line = kit.group({ parent: table, at: [0, 0.78 - i * 0.78, 0.2] })
    kit.block({ parent: line, at: [-1.25, 0, 0], size: [0.95, 0.66, 0.4], face: 'front', text: id, textSize: 0.4 })
    kit.block({ parent: line, at: [0.55, 0, 0], size: [2.5, 0.66, 0.4], face: 'front', text: row, textSize: 0.4, color: c.weight })
    return line
  })
  const tableName = kit.label({ at: [-4.15, -0.68, 0.3], anchor: 'bottom', text: t('learned table', 'table apprise'), color: c.weight })

  // A clue only travels towards a later word.
  const arc = (from, to) =>
    kit.path([[from[0], from[1], 0.55], [(from[0] + to[0]) / 2, Math.max(from[1], to[1]) + 0.45, 0.8], [to[0], to[1], 0.55]], {
      color: c.value,
      width: 0.045,
      arrow: true,
      smooth: true,
    })
  const back = arc([spots[checkA].x, 2.25], [spots[bankA].x - 0.1, 2.6])
  const meet = arc([spots[bankB].x, -1.02], [spots[seedsB].x, -1.02])
  const carried = kit.token({ at: [0, 0, 1.2], text: clues[0] })
  const right = spots[seedsB].x + 0.72
  const left = spots[bankB].x + 0.78
  const shutter = kit.block({
    at: [(left + right) / 2, -1.72, 0.66],
    size: [right - left, 1.5, 0.14],
    color: c.alert,
    face: 'front',
    text: t('not read yet', 'pas encore lu'),
    textSize: 0.42,
  })
  const nets = kit.cells({ at: [0, 0, 0.3], cols: spots.length, rows: 1, size: [1.5, 0.14, 0.95], gap: 0.1, color: c.weight, plane: 'wall' })
  const linkName = kit.label({ at: [5.35, 2.75, 0.5], text: t('attention\nbetween words', 'attention\nentre les mots'), color: c.value })
  const netName = kit.label({ at: [5.35, 1.05, 0.5], text: t('same network\nfor each word', 'même réseau\npour chaque mot'), color: c.weight })

  // Inside one layer. The row goes straight on at the top, a copy goes down through the calculation.
  const [x0, x1, foot, low] = [-5.2, 1.3, 0.42, -1.95]
  const middle = (x0 + x1) / 2
  const rail = kit.block({ at: [middle, foot - 0.12, 0.25], size: [x1 - x0 - 1.7, 0.14, 0.5], color: c.metal })
  const railName = kit.label({ at: [middle, foot - 0.26, 0.5], anchor: 'top', text: t('direct path', 'chemin direct'), style: 'plain' })
  const leaving = word(x1, 0.1, bank, light)
  const direct = stack(x0, foot)
  const branch = stack(x0, foot)
  const out = stack(x1, foot)
  const norm = kit.block({ at: [x0, low, 0.35], size: [1.7, 0.9, 0.7], face: 'front', text: '÷ 3,536', textSize: 0.38, color: c.compute })
  const formula = kit.label({ at: [x0, low - 0.6, 0.6], anchor: 'top', size: 's', text: '√((3² + 4²) ÷ 2)\n= 3,536' })
  const small = kit.label({ at: [-3.1, low + 0.42, 0.6], anchor: 'bottom', size: 's', text: '0,849   1,131', color: c.value })
  const attention = kit.block({ at: [-0.95, low, 0.35], size: [2.2, 0.9, 0.7], face: 'front', text: 'attention', textSize: 0.4, color: c.weight })
  const source = word(-0.95, -3.35, clues[0])
  // Bricks above the line are added, dark bricks below it are taken away.
  const line = kit.block({ at: [x1, low, 0.2], size: [1.5, 0.05, 0.5], color: c.metal })
  const added = kit.cells({ at: [x1, low, 0.3], cols: 2, rows: 6, ...brick })
  const rising = kit.cells({ at: [x1, low, 0.7], cols: 2, rows: 6, ...brick })
  const addedName = kit.label({ at: [x1, low - 0.48, 0.6], anchor: 'top', text: '−1   +2', color: c.value })
  const plus = kit.label({ at: [x1, -0.68, 0.6], text: '+', size: 'l', color: c.compute })
  const wire = (points) => kit.path(points, { color: c.muted, width: 0.035, arrow: true })
  const wires = [
    wire([[x0, -0.24, 0.3], [x0, low + 0.62, 0.3]]),
    wire([[x0 + 0.92, low, 0.3], [-3.85, low, 0.3]]),
    wire([[-2.45, low, 0.3], [-2.2, low, 0.3]]),
    wire([[0.2, low, 0.3], [0.5, low, 0.3]]),
    wire([[-0.95, -3.0, 0.3], [-0.95, low - 0.6, 0.3]]),
  ]
  const equation = kit.label({ at: [middle - 0.1, 3.42, 0.5], size: 16.5, text: '[3, 4] + [−1, 2] = [2, 6]' })
  const heights = [x0, x0, x1, x1].map((x, i) =>
    kit.label({ at: [x + ((i % 2) - 0.5) * 0.54, 2.5, 0.5], anchor: 'bottom', style: 'plain', size: 'l', text: '6' }),
  )

  // The last row scores the next word. Each entry of the vocabulary owns a learned vector.
  const next = [
    [t('and', 'et'), [1, 1]],
    [t('counter', 'postale'), [0, 2]],
    [t('greenhouse', 'botanique'), [2.5, 0]],
  ]
  // The bed of a bar is 100% wide, and the number stands after it.
  const full = 1.5
  const [vx, nameX, bedX] = [4.75, 3.6, 5.4]
  const vy = [1.75, 0.75, -0.25]
  const names = next.map(([text], i) => word(nameX, vy[i], text, c.base, 1.95))
  const beds = vy.map((y) => kit.block({ at: [bedX, y, 0.05], size: [full, 0.6, 0.1], color: c.deep }))
  const votes = vy.map((y) => kit.block({ at: [bedX, y, 0.25], size: [0.5, full, 0.3], turn: [0, 0, -Math.PI / 2], color: c.compute }))
  const voteOf = vy.map((y) => kit.label({ at: [bedX + full / 2 + 0.08, y, 0.3], anchor: 'left', style: 'plain', text: t('62%', '62 %') }))
  const listName = kit.label({ at: [vx, 2.25, 0.4], anchor: 'bottom', text: t('next word?', 'mot suivant ?') })
  const fan = vy.map((y) => kit.path([[x1 + 0.62, 1.1, 0.4], [2.52, y, 0.4]], { color: c.value, width: 0.035, arrow: true }))
  const goesOn = kit.block({ at: [vx, -2.35, 0.3], size: [4, 0.95, 0.6], face: 'front', text: bank + ' …', textSize: 0.44 })
  const goesOnName = kit.label({ at: [vx, -1.78, 0.6], anchor: 'bottom', size: 's', text: t('the text goes on', 'le texte continue') })
  const drawn = kit.token({ at: [vx, 0, 1], text: next[1][0] })

  const opening = { on: [tiles, table, tableName, ids], yaw: -9, pitch: 7, pad: 0.05 }
  const lanes = { on: [panel, linkName, netName], yaw: -9, pitch: 7, pad: 0.02 }
  const layer = { on: [[-6.1, -3.75, 0, 2.2, 3, 0.6], norm, leaving, formula, addedName, equation], yaw: -9, pitch: 7, pad: 0.03 }
  const scores = { on: [leaving, names, beds, voteOf, listName, [0.5, -0.9, 0, 2, 3, 0.5]], yaw: 6, pitch: 6, pad: 0.07 }
  const all = { on: [panel, norm, leaving, formula, voteOf], yaw: 6, pitch: 6, pad: 0.02 }

  return {
    steps: [
      {
        title: t('Same word, same numbers', 'Même mot, mêmes nombres'),
        beats: [
          {
            shot: opening,
            say: t(
              'Two sentences share the word **bank**. The model replaces it with a number, here **17**.',
              'Deux phrases partagent le mot **banque**. Le modèle le remplace par un numéro, ici **17**.',
            ),
          },
          {
            say: t(
              'Number 17 points to row 17 of a learned table. That row is called an **embedding**.',
              'Le numéro 17 désigne la ligne 17 d’une table apprise. Cette ligne s’appelle un **embedding**.',
            ),
          },
          {
            shot: lanes,
            say: t(
              'Each “bank” gets a copy of that row: **3 and 4**. So far, nothing separates the two meanings.',
              'Chaque « banque » reçoit une copie de cette ligne : **3 et 4**. Pour l’instant, rien ne distingue les deux sens.',
            ),
          },
          {
            say: t(
              'Every other word gets its own row too. The text has become an **array of numbers**.',
              'Les autres mots reçoivent aussi leur ligne. Le texte est devenu un **tableau de nombres**.',
            ),
          },
        ],
      },
      {
        title: t('Clues come from earlier words', 'Les indices viennent des mots d’avant'),
        beats: [
          {
            shot: lanes,
            say: t(
              '**Attention** brings a word clues from the words already read. Here “check” reaches “bank”.',
              'L’**attention** apporte à un mot des indices venus des mots déjà lus. Ici, « chèque » atteint « banque ».',
            ),
          },
          {
            say: t(
              'In the second sentence, “seeds” comes after “bank”. At that position, the model **cannot see it**.',
              'Dans la seconde phrase, « graines » vient après « banque ». À cette position, le modèle **ne le voit pas**.',
            ),
          },
          {
            say: t(
              'The two words meet at the position of **“seeds”**, because it can look back.',
              'Les deux mots se rencontrent à la position de **« graines »**, car elle peut regarder en arrière.',
            ),
          },
          {
            say: t(
              'Then a **small network** processes each row on its own. Its weights are the same everywhere.',
              'Puis un **petit réseau** traite chaque ligne séparément. Ses poids sont les mêmes partout.',
            ),
          },
        ],
      },
      {
        title: t('Correct without erasing', 'Corriger sans effacer'),
        beats: [
          {
            shot: layer,
            say: t(
              'Zoom in on “bank”. A copy of its row enters the layer, and **RMSNorm** divides it by its typical size, 3.536.',
              'Zoom sur « banque ». Une copie de sa ligne entre dans la couche. **RMSNorm** la divise par sa taille typique, 3,536.',
            ),
          },
          {
            say: t(
              'Attention reads this small copy and the clue “check”. It returns a **correction**: −1 and +2.',
              'L’attention lit cette petite copie et l’indice « chèque ». Elle renvoie une **correction** : −1 et +2.',
            ),
          },
          {
            say: t(
              'Meanwhile, the original row takes the **direct path**. It arrives unchanged, still 3 and 4.',
              'Pendant ce temps, la ligne d’origine prend le **chemin direct**. Elle arrive intacte : toujours 3 et 4.',
            ),
          },
          {
            say: t(
              'The correction is added to it: 3 − 1 = 2 and 4 + 2 = 6. **Bank** now carries its context.',
              'On lui ajoute la correction : 3 − 1 = 2 et 4 + 2 = 6. Le mot **banque** porte maintenant son contexte.',
            ),
          },
        ],
      },
      {
        title: t('From the row to the next word', 'De la ligne au mot suivant'),
        beats: [
          {
            shot: scores,
            say: t(
              'After the last layer, the row of the last word gives each possible word a score, its **logit**. Here are three.',
              'Après la dernière couche, la ligne du dernier mot donne un score à chaque mot possible, son **logit**. En voici trois.',
            ),
          },
          {
            say: t(
              '**Softmax** turns the scores into probabilities, shares of 100%. The word “counter” gets **62%**.',
              '**Softmax** transforme les scores en probabilités, des parts de 100 %. Le mot « postale » reçoit **62 %**.',
            ),
          },
          {
            shot: all,
            say: t(
              'The software draws a word according to these probabilities, then **adds it to the text**.',
              'Le logiciel tire un mot au sort selon ces probabilités, puis **l’ajoute au texte**.',
            ),
          },
        ],
      },
    ],
    explore: [3, 2, 1],
    hint: t(
      'Put “seeds” before “bank” instead of “check”, and predict which next word will lead. Then halve the starting row: will attention notice?',
      'Mets « graines » avant « banque » à la place de « chèque » et prédis le mot qui mènera. Divise ensuite le départ par 2 : l’attention le verra-t-elle ?',
    ),
    buttons: [
      ...[
        [
          [-1, 2],
          t('Clue: check', 'Indice : chèque'),
          t('Correction −1 and +2. The row ends at [2, 6] and “counter” leads with 62%.', 'Correction −1 et +2. La ligne finit à [2, 6] et « postale » mène avec 62 %.'),
        ],
        [
          [2, -1],
          t('Clue: seeds', 'Indice : graines'),
          t('Suppose “seeds” came before “bank”. The same [3, 4] becomes [5, 3], and “greenhouse” leads with 65%.', 'Supposons « graines » placé avant « banque ». Le même [3, 4] devient [5, 3] et « botanique » mène avec 65 %.'),
        ],
        [
          [0, 0],
          t('No clue', 'Aucun indice'),
          t('Zero correction. The row goes through unchanged, and the model hesitates: 38% against 33%.', 'Correction nulle. La ligne passe telle quelle et le modèle hésite : 38 % contre 33 %.'),
        ],
      ].map(([target, label, message], i) => ({
        label,
        on: () => clue === i,
        run() {
          kit.goto(3, 2)
          clue = i
          scale.to(1)
          correction.forEach((spring, j) => spring.to(target[j]))
          kit.say(message)
        },
      })),
      {
        label: t('Halve the starting row', 'Diviser le départ par 2'),
        on: () => scale.target === 0.5,
        run() {
          kit.goto(3, 2)
          scale.to(scale.target === 1 ? 0.5 : 1)
          kit.say(
            scale.target === 1
              ? t('The row starts at [3, 4] again. After normalization, attention sees the same numbers.', 'La ligne repart de [3, 4]. Après normalisation, l’attention voit les mêmes nombres.')
              : t('[1.5, 2] divided by 1.768 still gives 0.849 and 1.131. Attention sees no difference.', '[1,5 ; 2] divisé par 1,768 donne encore 0,849 et 1,131. L’attention ne voit aucune différence.'),
          )
        },
      },
    ],
    reset() {
      clue = 0
      correction[0].set(-1)
      correction[1].set(2)
      scale.set(1)
    },
    update(k) {
      // The learner's settings act on the last picture only, so the lesson always matches its captions.
      const free = k(3, 2, 0.9, 1)
      const start = mix(1, scale.value, free)
      const chosen = free > 0.5 ? clue : 0
      const x = [3 * start, 4 * start]
      const rms = Math.hypot(...x) / Math.SQRT2
      const d = correction.map((spring, i) => mix([-1, 2][i], spring.value, free))
      const y = x.map((v, i) => v + d[i])

      // Step 1. The lanes leave when the lesson enters the layer, except the word itself.
      const inside = k(2, 0, 0, 0.16)
      const lane = 1 - inside
      const tag = k(0, 0, 0.3, 0.45)
      const pulled = k(0, 1, 0.42, 0.66)
      tiles.forEach((tile, i) => tile.fade(i === bankA ? 1 : lane))
      ;[bankA, bankB].forEach((i, j) => {
        const look = k(0, 1, 0.13 + j * 0.1, 0.36 + j * 0.1)
        tiles[i].glow(0.5 * bump(k.raw(0, 0), 0.2))
        ids[j]
          .place(mix(spots[i].x, -5.4, look), mix(spots[i].y + 0.4, -2.2, look), 0.5 + 5 * look * (1 - look))
          .fade(tag * (1 - k(0, 1, 0.34 + j * 0.1, 0.39 + j * 0.1)))
      })
      table.fade(lane)
      tableName.fade(lane)
      shelves[1].move(0, 0, 0.45 * pulled * (1 - k(1, 0, 0, 0.12)))
      if (k.on(0, 1)) kit.focus(0.6 * pulled, panel, shelves[1], tableName, ids, tiles[bankA], tiles[bankB])

      // Bricks leave the drawer one by one and pile up on both words.
      const pour = k.raw(0, 2, 0.12, 0.8)
      ;[bankA, bankB].forEach((spot, j) => {
        fill(j ? startB : startA, [3, 4], (col, i) => {
          const u = stagger(pour, i + col * 3, 7, 0.55)
          const from = [-2.1 - spots[spot].x - (col - 0.5) * 0.54, -1.95 - spots[spot].y - 0.32 - (i + 0.5) * U]
          return {
            scale: i < 3 + col && u > 0.001 ? mix(0.5, 1, u) : 0,
            offset: [from[0] * (1 - u), from[1] * (1 - u) + 3 * u * (1 - u), 2.4 * u * (1 - u) + 0.5 * (1 - u)],
          }
        })
      })
      startB.fade(lane)
      const rows = k(0, 3, 0.12, 0.8)
      plain.forEach((spot, r) => {
        const grown = stagger(rows, r, plain.length, 0.6)
        for (let i = 0; i < 8; i++) {
          const col = i % 2
          const level = Math.floor(i / 2)
          const cell = others.index(i, r)
          const part = clamp(grown * rowOf[spot][col] - level)
          others.set(cell, {
            scale: part > 0.02 ? 1 : 0,
            stretch: part,
            offset: [
              spots[spot].x + (col - 0.5) * 0.54 - others.homes[cell].x,
              spots[spot].y + 0.32 + (level + 0.5) * U - others.homes[cell].y,
              0,
            ],
          })
        }
      })
      others.fade(lane)

      // Step 2. A clue travels to a later word, never to an earlier one.
      const reach = k(1, 0, 0.25, 0.75)
      const turned = k(1, 2, 0.2, 0.7)
      // The links step aside while the plates move, then come back: the last picture shows both operations.
      const leave = (1 - k(1, 3, 0, 0.1) * (1 - k(1, 3, 0.86, 0.95))) * lane
      back.draw(reach).fade(k(1, 0, 0.2, 0.25) * leave)
      meet.draw(turned).fade(k(1, 2, 0.15, 0.2) * leave)
      carried.fade(0)
      if (k.on(1, 0)) carried.write(clues[0]).place(back.at(reach)).fade(k(1, 0, 0.18, 0.24) * (1 - k(1, 0, 0.76, 0.84)))
      if (k.on(1, 2)) carried.write(bank).place(meet.at(turned)).fade(k(1, 2, 0.14, 0.2) * (1 - k(1, 2, 0.71, 0.79)))
      tiles[bankA].tone(c.compute, k(1, 0, 0.72, 0.82) * lane)
      tiles[seedsB].tone(c.compute, k(1, 2, 0.68, 0.78))
      const shut = k(1, 1, 0.2, 0.55) * (1 - k(1, 2, 0, 0.14))
      shutter.move(3.2 * (1 - shut)).fade(k(1, 1, 0.15, 0.3) * shut)
      if (k.step === 1) {
        const quiet = k(1, 0, 0, 0.14)
        table.dim(0.85 * quiet)
        tableName.dim(0.85 * quiet)
        const half = tiles.filter((_, i) => spots[i].line === (k.beat ? 1 : 0))
        if (k.beat === 0) kit.focus(0.7 * quiet, panel, half, startA, back, carried, linkName)
        if (k.beat === 1 || k.beat === 2) kit.focus(0.7, panel, half, startB, shutter, meet, carried, linkName)
        if (k.beat === 1) tiles.forEach((tile, i) => spots[i].line === 1 && spots[i].x > left && tile.dim(0.6 * shut))
      }
      // One plate per word, all alike, each passing over its own bricks only.
      const scan = 1 - Math.abs(1 - 2 * k(1, 3, 0.2, 0.85))
      spots.forEach((spot, i) => nets.set(i, { offset: [spot.x - nets.homes[i].x, spot.y + 0.4 + 1.65 * scan, 0] }))
      nets.fade(k(1, 3, 0.1, 0.18) * lane)
      linkName.fade(k(1, 0, 0.78, 0.88) * lane)
      netName.fade(k(1, 3, 0.1, 0.2) * lane)

      // Step 3. The word moves to the entrance of the layer. A copy of its row enters the branch.
      const setting = k(2, 0, 0.12, 0.28)
      ;[rail, railName, leaving, norm, attention, source].forEach((item) => item.fade(setting))
      const from = spots[bankA]
      const hop = 0.25 + 6 * inside * (1 - inside)
      tiles[bankA].place(mix(from.x, x0, inside), mix(from.y, 0.1, inside), hop)
      if (k.step >= 2) {
        fill(startA, x)
        startA.place(mix(from.x, x0, inside), mix(from.y + 0.32, foot, inside) + 3 * U, hop + 0.05)
      }
      const down = k(2, 0, 0.3, 0.52)
      const across = k(2, 0, 0.64, 0.84)
      const shrink = k(2, 0, 0.38, 0.54)
      fill(branch, x.map((v) => mix(v, v / rms, shrink)))
      branch.place(mix(x0, -3.1, across), mix(foot, low - 0.17, down) + 3 * U, 0.3).fade(k(2, 0, 0.28, 0.32))
      norm.write(`÷ ${n(rms, 3)}`).glow(bump(k.raw(2, 0, 0.4, 0.75), 0.3))
      formula.write(`√((${n(x[0], 1)}² + ${n(x[1], 1)}²) ÷ 2)\n= ${n(rms, 3)}`).fade(k(2, 0, 0.42, 0.55))
      small.write(`${n(x[0] / rms, 3)}   ${n(x[1] / rms, 3)}`).fade(k(2, 0, 0.8, 0.9))

      const asked = k(2, 1, 0.12, 0.35)
      const answered = k(2, 1, 0.5, 0.78)
      attention.glow(bump(k.raw(2, 1, 0.3, 0.7), 0.3))
      source.write(clues[chosen]).glow(bump(k.raw(2, 1, 0.08, 0.5), 0.3))
      if (chosen === 2) source.dim(0.6)
      const drawing = [k(2, 0, 0.26, 0.4), k(2, 0, 0.58, 0.68), asked, k(2, 1, 0.42, 0.52), asked]
      wires.forEach((path, i) => path.draw(drawing[i]).fade(k.since(2) ? 1 : 0))
      const sign = (cells, dx, lift) => {
        for (let col = 0; col < 2; col++)
          for (let i = 0; i < 3; i++) {
            const above = clamp(d[col] - i)
            const below = clamp(-d[col] - i)
            const dy = lift(col)
            cells.set(cells.index(col, 2 - i), { scale: above > 0.02 ? 1 : 0, stretch: above, offset: [dx, dy, 0] })
            cells.set(cells.index(col, 3 + i), {
              scale: below > 0.02 ? 1 : 0,
              stretch: below,
              offset: [dx, dy + (1 - below) * (U - 0.04), 0],
              color: c.deep,
              amount: 0.6,
            })
          }
      }
      sign(added, mix(-2.2, 0, answered), () => 0)
      added.fade(k(2, 1, 0.5, 0.56))
      line.fade(k(2, 1, 0.4, 0.5))
      const signed = (v) => (v > 0.04 ? '+' : '') + n(v, 1)
      addedName.write(`${signed(d[0])}   ${signed(d[1])}`).fade(k(2, 1, 0.76, 0.86))

      // The untouched row slides along the rail, then receives the correction brick by brick.
      const slide = k(2, 2, 0.18, 0.75)
      fill(direct, x)
      direct.place(mix(x0, x1, slide), foot + 3 * U, 0.32).fade(slide > 0 && slide < 1 ? 1 : 0)
      rail.glow(0.6 * bump(k.raw(2, 2), 0.2))
      const climb = k(2, 3, 0.15, 0.5)
      const landed = k(2, 3, 0.48, 0.6)
      const now = x.map((v, i) => v + d[i] * landed)
      fill(out, now)
      out.fade(slide >= 1 ? 1 : 0)
      sign(rising, 0, (col) => (foot + x[col] * U - low) * climb)
      rising.fade(k(2, 3, 0.1, 0.15) * (1 - landed))
      plus.fade(k(2, 3, 0.02, 0.12))
      heights.forEach((label, i) => {
        const col = i % 2
        const first = i < 2
        const text = n(first || landed < 0.5 ? x[col] : y[col], 1)
        // Two numbers side by side lean away from each other, a long one more.
        const aside = (col ? 1 : -1) * (0.1 + 0.08 * (text.length - 1))
        if (k.step < 2) {
          const spot = spots[first ? bankA : bankB]
          label
            .write(text)
            .place(spot.x + (col - 0.5) * 0.54 + aside, spot.y + 0.36 + x[col] * U, 0.5)
            .fade(k(0, 2, 0.8, 0.9) * (1 - k(1, 0, 0, 0.12)))
          return
        }
        label
          .write(text, first || landed < 0.5 ? c.text : c.value)
          .place((first ? x0 : x1) + (col - 0.5) * 0.54 + aside, foot + Math.max(0, first ? x[col] : now[col]) * U + 0.04, 0.5)
          .fade(first ? k(2, 0, 0.16, 0.28) : k(2, 2, 0.74, 0.82) * (1 - k(2, 3, 0.2, 0.28) * (1 - k(2, 3, 0.6, 0.68))))
      })
      const [before, change, after] = pairs(x, d, y)
      equation.write([`${before} + ${change} = `, [after, c.value]]).fade(k(2, 3, 0.62, 0.75))

      // Step 4. Score = final row, normalized, against the learned vector of each word.
      const size = Math.hypot(...y) / Math.SQRT2 || 1
      const logits = next.map(([, w]) => (y[0] * w[0] + y[1] * w[1]) / size)
      const exps = logits.map(Math.exp)
      const total = exps.reduce((a, b) => a + b, 0)
      const shares = exps.map((v) => v / total)
      const best = shares.indexOf(Math.max(...shares))
      const listed = k(3, 0, 0.05, 0.2)
      const seen = 1 - k(3, 0, 0, 0.12) * (1 - k(3, 2, 0, 0.15))
      for (const item of [rail, railName, norm, formula, small, attention, source, line, added, addedName, plus, branch, ...wires]) item.fade(item.opacity * seen)
      const soft = k(3, 1, 0.2, 0.6)
      listName.fade(listed)
      const draw = k.raw(3, 2, 0.12, 0.48)
      const lit = draw < 1 ? Math.floor(draw * 7.99) % 3 : best
      votes.forEach((vote, i) => {
        const grown = k(3, 0, 0.35 + i * 0.12, 0.55 + i * 0.12)
        beds[i].fade(listed)
        names[i].fade(listed)
        fan[i].draw(k(3, 0, 0.2 + i * 0.12, 0.4 + i * 0.12)).fade(k.since(3) ? 1 : 0)
        vote.stretch(grown * mix(logits[i] / 3.6, shares[i], soft)).fade(grown > 0.01 ? 1 : 0)
        voteOf[i].write(soft < 0.5 ? n(logits[i], 1) : pct(shares[i])).fade(k(3, 0, 0.5 + i * 0.12, 0.6 + i * 0.12))
        if (k.on(3, 2) && draw > 0 && i === lit) names[i].tone(c.value, 1).glow(0.3)
      })
      const drop = k(3, 2, 0.56, 0.82)
      goesOn
        .write(drop >= 1 ? [[`${bank} `, c.text], [next[best][0], c.value]] : `${bank} …`)
        .fade(k(3, 2, 0.02, 0.14))
        .glow(0.4 * bump(k.raw(3, 2, 0.8, 1), 0.3))
      goesOnName.fade(k(3, 2, 0.02, 0.14))
      drawn
        .write(next[best][0])
        .place(mix(nameX, vx + 0.7, drop), mix(vy[best], -2.35, drop), 1)
        .fade(drop > 0 && drop < 1 ? 1 : 0)
    },
  }
}

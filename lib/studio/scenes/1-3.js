// A score is a count of points. [2, 1] × [3, 1] = 7 cubes. A second row of weights turns one score into a matrix.
// The last message, [1, 2], reverses the ranking: 5 against 9.
export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, stagger, bump } = kit
  const PAPER = '#c3d3dd'

  // Each line of a message ends with a word we count: 0 is "stuck", 1 is "urgent".
  const clue = [t('stuck', 'bloqué'), t('urgent', 'urgent')]
  const lines = [
    [[t('I’m', 'compte'), 0], [t('still', 'toujours'), 0], [t('it’s', 'c’est'), 1]],
    [[t('it’s', 'c’est'), 1], [t('I’m', 'compte'), 0], [t('so', 'très'), 1]],
  ]
  const totals = lines.map((message) => [0, 1].map((i) => message.filter(([, word]) => word === i).length))
  // The learner can bring back the first message, or change what "urgent" is worth for the second desk.
  const choice = kit.smooth(1)
  const urgent = kit.smooth(4)

  const X = [-1.76, -0.34]
  const ROW = [0, -2.3]
  const zero = 1.95
  const p = 0.46
  const deck = (r) => ROW[r] - 0.52

  const wall = kit.wall({ w: 14.2, h: 7.7, at: [0.53, 0] })
  // Without WebGL, faces are painted from far to near by their middle. Wide backgrounds need a margin to stay behind.
  const behind = kit.flat ? 1 : 0

  // Two messages take turns in the same place.
  const HOME = [-4.42, 2.05]
  const wordAt = (row) => [0.86, 0.76 - row * 0.76]
  const tickets = lines.map((message) => {
    const group = kit.group({ at: [...HOME, 0] })
    kit.block({ parent: group, at: [0, 0, 0.2 - 0.4 * behind], size: [3.6, 2.5, 0.3], color: PAPER, radius: 0.2 })
    kit.block({ parent: group, at: [-1.25, -1.2, 0.2], size: [0.32, 0.32, 0.28], turn: [0, 0, Math.PI / 4], color: PAPER })
    const words = message.map(([plain, word], row) => {
      const [x, y] = wordAt(row)
      kit.block({ parent: group, at: [-x, y, 0.303], size: [1.62, 0.6, 0.1], color: PAPER, face: 'front', text: plain, textSize: 0.36, shadow: false })
      return kit.block({ parent: group, at: [x, y, 0.303], size: [1.62, 0.6, 0.1], color: PAPER, face: 'front', text: clue[word], textSize: 0.36, shadow: false })
    })
    return { group, words }
  })
  // Copies of the counted words, on their way to the counters.
  const copies = lines.map((message) =>
    message.map(([, word], row) => {
      const [x, y] = wordAt(row)
      return kit.block({ at: [HOME[0] + x, HOME[1] + y, 0.6], size: [1.1, 0.5, 0.2], color: c.value, face: 'front', text: clue[word], textSize: 0.32 })
    }),
  )

  const headers = X.map((x, i) => kit.block({ at: [x, 2.98, 0.2], size: [1.28, 0.54, 0.3], color: c.base, face: 'front', text: clue[i], textSize: 0.38 }))
  const counts = X.map((x) => kit.block({ at: [x, 2.0, 0.25], size: [0.98, 0.98, 0.5], color: c.base, face: 'front', text: '0', textSize: 0.6 }))
  const names = [t('Repair', 'Dépannage'), t('Priority', 'Priorité')].map((text, r) =>
    kit.block({ at: [HOME[0], ROW[r], 0.2], size: [2.7, 0.8, 0.4], color: c.base, face: 'front', text, textSize: 0.42 }),
  )
  const weights = ROW.map((y) =>
    X.map((x, i) => kit.block({ at: [x, y, 0.25], size: [0.98, 0.98, 0.5], color: c.weight, face: 'front', text: String(y ? [1, 4][i] : [3, 1][i]), textSize: 0.6 })),
  )
  // Square brackets, as on paper: around the counts, then around the rows of weights.
  const bracket = (top, bottom) =>
    [-2.47, 0.37].map((x, side) => {
      const turn = side ? -0.1 : 0.1
      const part = (y, w, h) => kit.block({ at: [x + (w > 0.1 ? turn : 0), y, 0.25], size: [w, h, 0.1], color: c.metal, shadow: false })
      return { bar: part((top + bottom) / 2, 0.07, top - bottom), top: part(top, 0.27, 0.07), foot: part(bottom, 0.27, 0.07), height: top - bottom }
    })
  const vector = bracket(2.62, 1.38)
  const matrix = bracket(0.62, ROW[1] - 0.62)

  // Points are cubes. They leave the weights, line up as products, then join into one bar.
  const shelves = ROW.map((_, r) => kit.block({ at: [zero + 1.98, deck(r) - 0.04, 0.35], size: [6.84, 0.08, 0.7], color: c.metal, shadow: false }))
  const marks = ROW.map((_, r) => kit.block({ at: [zero - 0.02, deck(r) + 0.26, 0.2], size: [0.05, 0.52, 0.1], color: c.metal, shadow: false }))
  const cubes = ROW.map(() => kit.cells({ at: [0, 0, 0], cols: 16, rows: 1, size: [0.42, 0.42, 0.42], gap: 0, radius: 0.05, color: c.value }))
  const sums = ROW.map((_, r) =>
    kit.label({ at: [zero - 0.05, deck(r) - 0.34, 0.6], anchor: 'left', size: 'l', style: 'plain', text: r ? '1 × 1 + 2 × 4 = 9' : '2 × 3 + 1 × 1 = 7' }),
  )
  const scores = ROW.map((_, r) =>
    kit.block({ at: [zero + p * (r ? 9 : 7) + 0.85, deck(r) + 0.45, 0.4], size: [0.9, 0.9, 0.45], color: c.compute, face: 'front', text: r ? '9' : '7', textSize: 0.62 }),
  )
  const products = ROW.map((_, r) => [0, 1].map((i) => kit.label({ at: [zero + i, deck(r) + 0.7, 0.6], style: 'plain', color: c.value, size: 'l', text: '6' })))
  // The unit is an object: one cube next to what it is worth.
  const unit = kit.block({ at: [zero + 0.21, 1.95, 0.35], size: [0.42, 0.42, 0.42], color: c.value, radius: 0.05, shadow: false })
  const legend = kit.label({ at: [zero + 0.52, 1.95, 0.4], anchor: 'left', style: 'plain', color: c.value, text: '= 1 point' })
  const falling = [0, 1].map((i) => kit.token({ at: [X[i], 2, 1], text: '2', size: 'l' }))
  const listName = kit.label({ at: [(X[0] + X[1]) / 2, 1.24, 0.5], anchor: 'top', text: t('vector', 'vecteur') })

  const read = { on: [tickets[0].group, headers, counts, vector.map((b) => b.top), listName], yaw: -9, pitch: 6, pad: 0.05 }
  const rule = { on: [tickets[0].group, headers, counts, names[0], weights[0], vector.map((b) => b.top)], yaw: -8, pitch: 6, pad: 0.05 }
  const sum = { on: [headers, counts, weights[0], matrix.map((b) => b.top), sums[0], scores[0], unit, legend], yaw: -4, pitch: 6, pad: 0.04 }
  const all = { on: [tickets[0].group, headers, names, weights, shelves, sums, scores], yaw: -5, pitch: 5, pad: 0.02 }

  const calc = (m, w) => m[0] * w[0] + m[1] * w[1]
  const worth = () => [
    [3, 1],
    [1, urgent.target],
  ]
  const tell = (lead) => {
    const m = totals[choice.target]
    const [a, b] = worth().map((w) => calc(m, w))
    const lead2 = a === b ? t('It is a tie.', 'Égalité.') : a > b ? t('Repair wins.', 'Le dépannage l’emporte.') : t('Priority wins.', 'La priorité l’emporte.')
    kit.say(`${lead} ${t('Repair', 'Dépannage')} ${n(a)}, ${t('priority', 'priorité')} ${n(b)}. ${lead2}`)
  }

  return {
    steps: [
      {
        title: t('Count two words', 'Compter deux mots'),
        beats: [
          {
            shot: read,
            say: t(
              'A customer writes in. To sort the request, watch for two words: **stuck** and **urgent**.',
              'Un client écrit. Pour trier sa demande, on surveille deux mots : **bloqué** et **urgent**.',
            ),
          },
          {
            say: t(
              '“Stuck” appears **2** times and “urgent” **1** time. All the other words are ignored.',
              'Le mot « bloqué » apparaît **2** fois et « urgent » **1** fois. Tous les autres mots sont ignorés.',
            ),
          },
          {
            say: t(
              'This ordered list is a **vector**. The first place always counts “stuck”, the second always counts “urgent”.',
              'Cette liste ordonnée est un **vecteur**. La première place compte toujours « bloqué », la seconde « urgent ».',
            ),
          },
        ],
      },
      {
        title: t('Multiply, then add', 'Multiplier, puis additionner'),
        beats: [
          {
            shot: rule,
            say: t(
              'For the **repair** desk, “stuck” earns 3 points and “urgent” earns 1. These numbers are the **weights**.',
              'Pour le service **dépannage**, « bloqué » rapporte 3 points et « urgent » 1 point. Ces nombres sont les **poids**.',
            ),
          },
          {
            shot: sum,
            say: t(
              'Multiply down each column. One cube is one point: 2 × 3 gives **6 cubes** and 1 × 1 gives **1**.',
              'On multiplie dans chaque colonne. Un cube vaut un point : 2 × 3 donne **6 cubes**, 1 × 1 en donne **1**.',
            ),
          },
          {
            say: t(
              'Add all the points: 6 + 1 = **7**. This is a **dot product**. Two lists become a single number.',
              'On additionne tous les points : 6 + 1 = **7**. C’est un **produit scalaire** : deux listes donnent un seul nombre.',
            ),
          },
        ],
      },
      {
        title: t('One row of weights per score', 'Une ligne de poids par score'),
        beats: [
          {
            shot: all,
            say: t(
              'The **priority** desk has its own weights, 1 and 4. The two rows form a table called a **matrix**.',
              'Le service **priorité** a ses propres poids, 1 et 4. Les deux lignes forment un tableau appelé **matrice**.',
            ),
          },
          {
            say: t(
              'The same message goes through the second row: 2 × 1 + 1 × 4 = **6**. Repair wins, 7 to 6.',
              'Le même message passe dans la seconde ligne : 2 × 1 + 1 × 4 = **6**. Le dépannage l’emporte, 7 contre 6.',
            ),
          },
          {
            say: t(
              'Another message arrives. The counts change, the weights stay: they are the **parameters** of the model.',
              'Un autre message arrive. Les compteurs changent, les poids restent : ce sont les **paramètres** du modèle.',
            ),
          },
          {
            say: t(
              '“Urgent” now appears 2 times, at 4 points each. **Priority** takes the lead, **9** to **5**.',
              'Le mot « urgent » apparaît maintenant 2 fois et rapporte 4 points à chaque fois. La **priorité** passe devant, **9** contre **5**.',
            ),
          },
        ],
      },
    ],
    explore: [2, 3, 1],
    hint: t(
      'Give “urgent” a negative weight and predict the priority score. Then find the message that brings it to exactly 0.',
      'Donne un poids négatif à « urgent » et prédis le score de la priorité. Trouve ensuite le message qui l’amène à 0.',
    ),
    buttons: [
      ...[0, 1].map((which) => ({
        label: `Message [${totals[which].join(', ')}]`,
        on: () => choice.target === which,
        run() {
          kit.goto(2, 3)
          choice.to(which)
          tell(which ? t('“Urgent” appears twice.', '« urgent » apparaît deux fois.') : t('“Stuck” appears twice.', '« bloqué » apparaît deux fois.'))
        },
      })),
      ...[0, -2].map((value) => ({
        label: t('Priority: “urgent” weighs ', 'Priorité : « urgent » pèse ') + n(value),
        on: () => urgent.target === value,
        run() {
          kit.goto(2, 3)
          urgent.to(urgent.target === value ? 4 : value)
          tell(
            urgent.target === 0
              ? t('A weight of 0 ignores the word.', 'Un poids de 0 ignore le mot.')
              : urgent.target < 0
                ? t('Each “urgent” now removes 2 points.', 'Chaque « urgent » retire maintenant 2 points.')
                : t('“Urgent” weighs 4 again.', '« urgent » pèse de nouveau 4.'),
          )
        },
      })),
    ],
    reset() {
      choice.set(1)
      urgent.set(4)
    },
    update(k) {
      const v = Math.round(urgent.value)
      const W = [
        [3, 1],
        [1, v],
      ]
      // Which message is being read. The swap happens early in the third beat of step 3.
      const swap = k(2, 2, 0.02, 0.34) * choice.value
      const which = k.since(2, 2) && swap > 0.5 ? 1 : 0
      wall.move(0, 0, -1.6 * behind)
      const m = totals[which]

      // The message on paper, with its counted words highlighted.
      // During the close-up on the calculation, the message leaves the edge of the picture.
      const away = k(1, 1, 0, 0.1) * (1 - k(2, 0, 0, 0.12))
      tickets[0].group.move(0, 3 * swap, 0).fade((1 - 1.25 * swap) * (1 - away))
      const enter = k(2, 2, 0.16, 0.42) * choice.value
      tickets[1].group.move(0, -1.4 * (1 - enter), 1.6 * (1 - enter)).fade(1.6 * enter - 0.6)
      const marked = [k(0, 0, 0.25, 0.9), k(2, 2, 0.4, 0.52)]
      tickets.forEach(({ words }, i) => words.forEach((word, row) => {
        const lit = stagger(marked[i], row, 3, 0.2)
        word.tone(c.value, lit).move(0, 0, 0.12 * lit)
      }))

      // Each highlighted word sends a copy to its counter.
      const landed = [0, 0]
      copies.forEach((row, i) => row.forEach((copy, j) => {
        const active = i ? k.on(2, 2) : k.on(0, 1)
        const from = i ? 0.5 + j * 0.12 : 0.14 + j * 0.22
        const go = i ? k(2, 2, from, from + 0.16) : k(0, 1, from, from + 0.2)
        const word = lines[i][j][1]
        const [x0, y0] = [HOME[0] + wordAt(j)[0], HOME[1] + wordAt(j)[1]]
        copy.place(mix(x0, X[word], go), mix(y0, 2.0, go), 0.62 + 2.6 * go * (1 - go)).fade(active && go > 0 ? Math.min(1, (1 - go) * 8) : 0)
        if (i === which && (go > 0.9 || (i ? k.since(2, 3) : k.since(0, 2)))) landed[word]++
        if (active) headers[word].glow(Math.max(headers[word].light, bump(clamp(go), 0.3)))
      }))
      counts.forEach((block, i) => block.write(String(landed[i])).tone(c.value, landed[i] ? 1 - (which ? 0 : clamp(2 * swap)) : 0))

      // Step 1, last beat: brackets close on the list, and each place shows its meaning.
      const close = k(0, 2, 0.1, 0.32)
      vector.forEach(({ bar, top, foot }, side) => {
        for (const part of [bar, top, foot]) part.fade(close).move((side ? 1 : -1) * 0.5 * (1 - close))
      })
      listName.fade(k(0, 2, 0.2, 0.35) * (1 - k(1, 0, 0, 0.1)))
      if (k.on(0, 2))
        [0, 1].forEach((i) => {
          const look = bump(k.raw(0, 2, 0.4 + i * 0.27, 0.67 + i * 0.27), 0.25)
          headers[i].glow(look).lift(0.1 * look).tone(c.value, look)
          counts[i].glow(0.8 * look).move(0, 0, 0.35 * look)
        })

      // Weights slide in from the front, one row per desk.
      const rows = [k(1, 0, 0.12, 0.3), k(2, 0, 0.12, 0.3)]
      const press = [
        [k(1, 0, 0.32, 0.52), k(1, 0, 0.6, 0.8)],
        [k(2, 0, 0.28, 0.44), k(2, 0, 0.44, 0.6)],
      ]
      ROW.forEach((_, r) => {
        names[r].fade(rows[r] * (r ? 1 : 1 - away)).move(-0.8 * (1 - rows[r]))
        weights[r].forEach((block, i) => block.fade(press[r][i] * 1.5).move(0, 0, 1.4 * (1 - press[r][i])).write(n(W[r][i])))
      })
      const frame = k(2, 0, 0.62, 0.86)
      matrix.forEach(({ bar, top, foot, height }) => {
        const long = mix(1.24 / height, 1, frame)
        const seen = k(1, 0, 0.8, 0.95)
        bar.stretch(long).lift(height * (1 - long)).fade(seen)
        top.fade(seen)
        foot.lift(height * (1 - long)).fade(seen)
      })
      if (k.on(2, 0)) weights.flat().forEach((block) => block.glow(0.7 * bump(k.raw(2, 0, 0.6, 1), 0.25)))
      if (k.on(2, 2)) weights.flat().forEach((block) => block.glow(0.7 * bump(k.raw(2, 2, 0.02, 0.98), 0.15)))

      // A count falls onto a weight, and the weight releases that many times its points.
      const drops = [
        [k(1, 1, 0.12, 0.26), k(1, 1, 0.56, 0.68)],
        [k(2, 1, 0.08, 0.2), k(2, 1, 0.38, 0.5)],
        // The second message falls through both rows at once.
        [k(2, 3, 0.04, 0.2) * which, k(2, 3, 0.34, 0.5) * which],
      ]
      const busy = k.on(1, 1) ? 0 : k.on(2, 1) ? 1 : k.on(2, 3) ? 2 : -1
      falling.forEach((token, i) => {
        const go = busy < 0 ? 0 : drops[busy][i]
        token.write(`${m[i]} ×`).place(X[i], mix(2, ROW[busy > 0 ? 1 : 0], go), 1).fade(Math.min(1, go * 8, (1 - go) * 10))
        if (busy === 0 || busy === 1)
          weights[busy][i].glow(bump(k.raw(busy + 1, 1, busy ? 0.16 + i * 0.3 : 0.22 + i * 0.44, busy ? 0.4 + i * 0.3 : 0.54 + i * 0.34), 0.3))
        if (busy === 2) weights.forEach((row) => row[i].glow(bump(k.raw(2, 3, 0.1 + i * 0.3, 0.4 + i * 0.3), 0.3)))
      })
      const born = which
        ? ROW.map(() => [k(2, 3, 0.14, 0.36), k(2, 3, 0.44, 0.74)])
        : [
            [k(1, 1, 0.26, 0.54), k(1, 1, 0.68, 0.8)],
            [k(2, 1, 0.2, 0.36), k(2, 1, 0.5, 0.7)],
          ]
      const present = which ? clamp(2 * choice.value - 1) : 1 - clamp(2 * swap)

      // The desk with the highest score takes the message.
      const judged = which ? k(2, 3, 0.78, 0.9) : k(2, 1, 0.74, 0.86)
      const compared = judged * present
      const finals = W.map((w) => calc(m, w))
      const beaten = judged > 0.5 && finals[0] !== finals[1] ? (finals[0] > finals[1] ? 1 : 0) : -1

      const result = [0, 0]
      ROW.forEach((_, r) => {
        const w = W[r]
        // The very first products stay stacked for one beat. After that, cubes go straight to the bar.
        const join = r || which ? 1 : k(1, 2, 0.14, 0.7)
        const total = m[0] * Math.abs(w[0]) + m[1] * Math.abs(w[1])
        const plus = m.reduce((sum, count, i) => sum + Math.max(count * w[i], 0), 0)
        let index = 0
        let gained = 0
        let width = 0
        for (let i = 0; i < 16; i++) cubes[r].set(i, { scale: 0 })
        m.forEach((count, i) => {
          const tall = Math.abs(w[i])
          const loss = w[i] < 0
          const first = index
          let settled = 0
          const gap = i && !loss ? 0.1 : 0
          for (let j = 0; j < count; j++)
            for (let h = 0; h < tall; h++) {
              const out = stagger(born[r][i], j * tall + h, count * tall, 0.55)
              const slide = join < 1 ? stagger(join, total - 1 - index, total, 0.7) : 1
              settled += slide / (count * tall)
              // Products: one column per word found, as tall as its weight.
              const stack = [zero + ((i ? m[0] + 0.6 : 0) + j + 0.5) * p, deck(r) + (h + 0.5) * p]
              // Sum: gains to the right of zero. Losses cancel gains from the end, then cross zero.
              const place = loss ? plus - 1 - (j * tall + h) : index
              const x = zero + (place + 0.5) * p + gap
              const hop = join < 1 && index ? 2 * slide * (1 - slide) : 0
              const at = [
                mix(X[i], mix(stack[0], x, slide), out),
                mix(ROW[r], mix(stack[1], deck(r) + 0.5 * p, slide), out) + hop,
                (loss && place >= 0 ? 0.62 : 0.4) + 2.4 * out * (1 - out),
              ]
              const rest = cubes[r].home(index)
              cubes[r].set(index, {
                offset: [at[0] - rest.x, at[1] - rest.y, at[2] - rest.z],
                scale: Math.min(1, out * 4) * present * (loss && place >= 0 ? 0.8 : 1),
                color: loss ? c.alert : c.value,
              })
              const landed = join < 1 || (!r && !which) ? slide * (join > 0 ? 1 : 0) : out
              if (landed > 0.85) gained += Math.sign(w[i])
              if (!loss) width += p * landed
              index++
            }
          // Each product keeps its own number above its cubes.
          const middle = [zero + ((i ? m[0] + 0.6 : 0) + count / 2) * p, deck(r) + tall * p + 0.3]
          // A loss is named above the cubes that crossed zero, or higher up when they only cancel gains.
          const crossed = index - first - plus
          const final = !loss
            ? [zero + (first + index) * 0.5 * p + gap, deck(r) + p + 0.28]
            : crossed > 1
              ? [zero - (crossed / 2) * p, deck(r) + p + 0.28]
              : [zero + (plus - (index - first) / 2) * p, deck(r) + p + 0.92]
          products[r][i]
            .write(n(count * w[i]), loss ? c.alert : c.value)
            .place(mix(middle[0], final[0], settled), mix(middle[1], final[1], settled) + 2 * settled * (1 - settled), 0.6)
            .fade(tall ? clamp(born[r][i] * 5 - 4) * present : 0)
        })
        // The calculation is written while it happens, and stays.
        const factor = (value) => [value < 0 ? `(${n(value)})` : n(value), c.weight]
        const text = [[String(m[0]), c.value], ' × ', factor(w[0])]
        if (born[r][1] > 0) text.push(' + ', [String(m[1]), c.value], ' × ', factor(w[1]))
        const complete = r || which ? born[r][1] > 0.95 : join > 0.95
        if (complete) text.push(' = ', [n(calc(m, w)), beaten === r ? c.metal : c.compute])
        sums[r].write(text).fade(clamp(born[r][0] * 5) * present)
        result[r] = gained
        scores[r]
          .place(zero + (join < 1 ? total * p + 0.1 : width) + 0.85, deck(r) + 0.45, 0.4)
          .write(n(gained))
          .fade((gained ? clamp((r || which ? born[r][0] - 0.4 : join) * 8) : r || which ? clamp(born[r][1] * 8) : 0) * present)
        shelves[r].fade(r ? k(2, 0, 0.12, 0.3) : k(1, 1, 0, 0.12))
        marks[r].fade(r ? k(2, 0, 0.12, 0.3) : k(1, 1, 0, 0.12))
      })
      for (const item of [unit, legend]) item.fade(k(1, 1, 0.14, 0.24))

      if (compared > 0 && result[0] !== result[1]) {
        const win = result[0] > result[1] ? 0 : 1
        names[win].tone(c.compute, compared).glow(0.5 * compared)
        scores[1 - win].tone(c.metal, judged)
      }
      if (k.on(2, 0)) kit.focus(0.55 * k(2, 0, 0.05, 0.2), wall, weights, matrix.map(Object.values).flat().filter((part) => part.object), names[1], shelves[1], marks[1])
    },
  }
}

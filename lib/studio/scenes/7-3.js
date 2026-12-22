// Speculative decoding. A draft fills in the blanks, so one pass of the large model answers every question.
export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, stagger, bump } = kit
  // Four places side by side: the questions, the draws, the two GPU groups, the count.
  const D2 = 16
  const D3 = 32
  const E = -10
  const words = [t('the', 'le'), t('cat', 'chat'), t('sleeps', 'dort')]
  const replies = [t('the', 'le'), t('cat', 'chat'), t('plays', 'joue'), t('well', 'bien')]

  // The learner chooses how often a proposal passes, and the length of the draft.
  const accept = kit.smooth(0.8)
  const longer = kit.smooth(0)

  // ==== 1. Questions on the left, the large model in the middle, its answers on the right.
  const R = [2.35, 1.35, 0.35, -0.65]
  const cx = (i) => -4.55 + i * 1.35
  const LINE = -2.55
  const OUT = 3.4
  const tile = (text, color, at = [0, 0, 0.3]) => kit.block({ at, size: [1.25, 0.76, 0.4], color, face: 'front', text, textSize: 0.42 })
  const wall1 = kit.wall({ w: 12.6, h: 7.9, at: [-0.9, 0] })
  const big = kit.block({ at: [1.3, 0.85, 0.45], size: [1.5, 4.1, 0.9], color: c.weight, radius: 0.12 })
  const bigLabel = kit.label({ at: [1.3, 3.05, 0.6], anchor: 'bottom', color: c.weight, text: t('Large model', 'Grand modèle') })
  const dots = R.map((y) => kit.block({ at: [-5.6, y, 0.2], size: [0.62, 0.76, 0.2], color: c.deep, face: 'front', text: '…', textSize: 0.42 }))
  const slots = R.map((y, r) => kit.block({ at: [cx(r), y, 0.2], size: [1.25, 0.76, 0.2], color: c.deep, face: 'front', text: '?', textSize: 0.46 }))
  const wires = R.map((y, r) => kit.path([[cx(r) + 0.7, y, 0.3], [0.5, y, 0.3]], { color: c.muted, width: 0.045, arrow: true }))
  // Alone: the word just found goes back into the next question.
  const alone = [
    { row: 1, i: 0, from: [OUT, R[0]] },
    { row: 2, i: 0, from: [cx(0), R[1]] },
    { row: 2, i: 1, from: [OUT, R[1]] },
  ].map((o) => ({ ...o, block: tile(replies[o.i], c.value) }))
  // With a draft: the questions are copied from the line below.
  const small = kit.block({ at: [-5.05, LINE, 0.35], size: [1.7, 0.95, 0.7], color: c.weight, radius: 0.1 })
  const smallLabel = kit.label({ at: [-5.05, LINE + 0.6, 0.6], anchor: 'bottom', color: c.weight, text: t('Small model', 'Petit modèle') })
  const written = kit.label({ at: [-5.05, LINE, 0.6], color: c.value, text: t('Answer', 'Réponse') })
  const draft = words.map((text) => tile(text, c.metal))
  const copies = [1, 2, 3].flatMap((row) => words.slice(0, row).map((text, i) => ({ row, i, block: tile(text, c.metal) })))
  const answers = replies.map((text) => tile(text, c.value))
  const passes = kit.label({ at: [1.3, -1.35, 0.6], anchor: 'top', color: c.weight, text: t('3 passes', '3 passages') })
  const thrown = kit.label({ at: [OUT, R[3] - 0.5, 0.6], anchor: 'top', color: c.alert, text: t('thrown away', 'jeté') })
  const kept = kit.label({ at: [2.45, LINE, 0.6], text: t('3 tokens, 1 pass', '3 tokens, 1 passage') })

  // ==== 2. Ten draws, stacked by word.
  const U = 0.62
  const BASE = -1.9
  const COL = [-3.5, 0, 3.5].map((x) => D2 + x)
  const names = [t('sleeps', 'dort'), t('plays', 'joue'), t('eats', 'mange')]
  const Q = [6, 3, 1]
  const P = [3, 5, 2]
  const wall2 = kit.wall({ w: 13.4, h: 7.9, at: [D2, 0] })
  const ground = kit.block({ at: [D2, BASE - 0.08, 0.45], size: [10.6, 0.14, 0.9], color: c.metal, radius: 0.03 })
  const level = (col, l) => [COL[col], BASE + (l + 0.5) * U, 0.45]
  // The order in which the draft draws its words.
  const order = [0, 1, 0, 0, 2, 1, 0, 1, 0, 0]
  const seen = [0, 0, 0]
  const draws = order.map((col) => ({ col, l: seen[col]++, block: kit.block({ at: [0, 0, 0], size: [1.7, 0.54, 0.7], color: c.metal }) }))
  const refill = [[1, 3], [1, 4], [2, 1]]
  const under = names.map((text, i) => kit.label({ at: [COL[i], BASE - 0.25, 0.9], anchor: 'top', size: 'l', style: 'plain', text }))
  const qs = Q.map((q, i) =>
    kit.label({ at: [COL[i], BASE - 1.15, 0.9], anchor: 'top', style: 'plain', color: c.metal, text: t(`draft ${n(q / 10)}`, `brouillon ${n(q / 10)}`) }),
  )
  const marks = P.map((p, i) => kit.block({ at: [COL[i], BASE + p * U, 0.45], size: [2.3, 0.1, 1.1], color: c.weight, radius: 0.03 }))
  const ps = [
    kit.label({ at: [COL[0] - 1.25, BASE + 3 * U, 0.6], anchor: 'right', color: c.weight, text: n(0.3) }),
    kit.label({ at: [COL[1], BASE + 5 * U + 0.2, 0.6], anchor: 'bottom', color: c.weight, text: t('large model 0.5', 'grand modèle 0,5') }),
    kit.label({ at: [COL[2], BASE + 2 * U + 0.2, 0.6], anchor: 'bottom', color: c.weight, text: n(0.2) }),
  ]
  const rule = kit.label({ at: [D2 - 2.2, 2.75, 0.6], text: t('0.3 ÷ 0.6 = 0.5: accepted 1 time in 2', '0,3 ÷ 0,6 = 0,5 : accepté 1 fois sur 2') })
  const exact = kit.label({ at: [D2, 2.75, 0.6], size: 'l', color: c.compute, text: t('3, 5 and 2: as the large model', '3, 5 et 2 : comme le grand modèle') })

  // ==== 3. One group of GPUs, then two.
  const wall3 = kit.wall({ w: 13.4, h: 7.4, at: [D3, 0] })
  const chips = [0, 1, 2, 3].map((i) =>
    kit.block({ at: [D3 + (i % 2 ? 0.65 : -0.65), i < 2 ? 0.65 : -0.65, 0.5], size: [1.28, 1.28, 0.6], color: c.compute, face: 'front', text: 'GPU', textSize: 0.38 }),
  )
  const boards = [-0.65, 0.65].map((x) => kit.block({ at: [D3 + x, 0, 0.1], size: [1.34, 2.7, 0.2], color: c.deep }))
  const entry = kit.cells({ at: [D3, 0, 0.45], cols: 14, rows: 1, size: [0.24, 0.9, 0.3], gap: 0.06, color: c.memory })
  const entryLabel = kit.label({ at: [D3 - 4.1, 0.75, 0.6], anchor: 'bottom', color: c.memory, text: t('long input', 'longue entrée') })
  const exit = kit.path([[D3 + 1.2, 0, 0.35], [D3 + 6, 0, 0.35]], { color: c.muted, width: 0.04, arrow: true, beads: 6 })
  const exitLabel = kit.label({ at: [D3 + 3.9, 0.75, 0.6], anchor: 'bottom', color: c.alert, text: t('answers stopped', 'réponses à l’arrêt') })
  const together = kit.label({ at: [D3, 1.65, 0.6], anchor: 'bottom', color: c.compute, text: t('one group for everything', 'un seul groupe pour tout') })
  const halves = [t('Prefill', 'Prefill'), t('Decoding', 'Décodage')].map((text, i) =>
    kit.label({ at: [D3 + (i ? 2.15 : -2.15), 1.65, 0.6], anchor: 'bottom', color: c.compute, text }),
  )
  const link = kit.path([[D3 - 1.5, 0, 0.44], [D3 + 1.5, 0, 0.44]], { color: c.memory, width: 0.05 })
  const cache = kit.block({ at: [D3, 0, 0.7], size: [1.25, 0.8, 0.5], color: c.memory, face: 'front', text: t('2 GB', '2 Go'), textSize: 0.42 })
  const cacheLabel = kit.label({ at: [D3, 0.6, 0.7], anchor: 'bottom', size: 's', color: c.memory, text: t('KV cache', 'cache KV') })
  const trip = kit.label({ at: [D3, -1.75, 0.6], anchor: 'top', size: 'l', color: c.memory, text: t('2 GB ÷ 40 GB/s = 50 ms at least', '2 Go ÷ 40 Go/s = 50 ms au moins') })

  // ==== 4. The count. One token is as wide as the 10 ms it costs to the large model alone.
  const X = (ms) => D3 - 4.5 + ms * 0.265
  const wall4 = kit.wall({ w: 11.6, h: 7.4, at: [D3, E] })
  // A block one unit wide. span() stretches it between two instants.
  const bar = (y, h, color) => kit.block({ at: [D3, E + y, 0.3], size: [1, h, 0.5], color, radius: 0.03 })
  const span = (item, from, to, visible = 1) => {
    const width = Math.max(X(to) - X(from) - 0.05, 0.001)
    item.object.scale.x = width
    item.object.position.x = X(from) + 0.025 + width / 2
    return item.fade(width > 0.01 ? visible : 0)
  }
  const five = [0, 1, 2, 3, 4]
  const gains = five.map(() => bar(1.5, 0.9, c.value))
  // The plate hides inside the bar and only its number shows, so the number is never stretched.
  const gainLabels = five.map(() => kit.block({ at: [D3, E + 1.5, 0.528], size: [1, 0.7, 0.04], color: c.value, face: 'front', text: n(0.8), textSize: 0.42, radius: 0.005, shadow: false }))
  const why = [t('large model\nalways', 'grand modèle\ntoujours'), t('1st kept\n80%', '1er gardé\n80 %'), t('both kept\n80% × 80%', 'les 2 gardés\n80 % × 80 %')].map((text) =>
    kit.label({ at: [D3, E + 0.8, 0.6], anchor: 'top', style: 'plain', text }),
  )
  const sum = kit.label({ at: [X(12.2), E + 2.85, 0.6], size: 'l', color: c.value, text: t('1 + 0.8 + 0.64 = 2.44 tokens per round', '1 + 0,8 + 0,64 = 2,44 tokens par tour') })
  const solo = five.map(() => bar(-0.35, 0.6, c.weight))
  const soloLabel = kit.label({ at: [X(0), E + 0.42, 0.6], anchor: 'left', text: '' })
  const quick = [0, 1, 2, 3].map(() => bar(-2.05, 0.6, c.metal))
  const check = bar(-2.05, 0.6, c.weight)
  const roundLabel = kit.label({ at: [X(0), E - 1.28, 0.6], anchor: 'left', text: '' })
  // Carries the time of the large model alone down to the second bar.
  const guide = kit.block({ at: [X(24.4), E - 1.35, 0.3], size: [0.04, 2.1, 0.06], color: c.text, shadow: false })
  const verdict = kit.label({ at: [X(13) + 0.2, E - 2.05, 0.6], anchor: 'left', size: 'l', color: c.compute, text: t('1.9× faster', '1,9 × plus vite') })

  const questions = { on: [[-5.95, -3, 0, 4.1, 2.8, 0.9], bigLabel, kept], yaw: -8, pitch: 7 }
  const chart = { on: [ground, under, qs, rule, marks, ps], yaw: 7, pitch: 7 }
  const groups = { on: [[D3 - 5.6, -2, 0, D3 + 5.6, 2, 0.8], together, trip, entryLabel, exitLabel], yaw: -9, pitch: 9 }
  const average = { on: [[X(0), E + 0.3, 0, X(24.4), E + 2, 0.6], sum, why], yaw: 5, pitch: 6 }
  const count = { on: [[X(0), E - 2.4, 0, X(33.6), E + 2, 0.6], sum], yaw: 5, pitch: 6 }

  const run = () => {
    const a = accept.target
    const p = longer.target ? 4 : 2
    const tokens = Array.from({ length: p + 1 }, (_, i) => a ** i).reduce((x, y) => x + y, 0)
    return { tokens, before: tokens * 10, after: p * 1.5 + 10 }
  }
  const tell = () => {
    const { tokens, before, after } = run()
    const numbers = t(
      `${n(tokens)} tokens per round. Alone: ${n(before, 1)} ms. With the draft: ${n(after, 1)} ms. `,
      `${n(tokens)} tokens par tour. Seul : ${n(before, 1)} ms. Avec le brouillon : ${n(after, 1)} ms. `,
    )
    kit.say(
      numbers +
        (before > after
          ? t('The draft pays off.', 'Le brouillon est rentable.')
          : t('Too many proposals are rejected: the draft wastes time.', 'Trop de propositions sont rejetées : le brouillon fait perdre du temps.')),
    )
  }

  return {
    steps: [
      {
        title: t('One pass for several questions', 'Un passage pour plusieurs questions'),
        beats: [
          {
            shot: questions,
            say: t(
              'Alone, the large model finds one token per pass. Each question waits for the previous answer: **3 passes** for 3 tokens.',
              'Seul, le grand modèle trouve un token par passage. Chaque question attend la réponse d’avant : **3 passages** pour 3 tokens.',
            ),
          },
          {
            say: t(
              'A small model, much faster, writes a **draft**: the, cat, sleeps. Nothing is certain yet.',
              'Un petit modèle, bien plus rapide, écrit un **brouillon** : le, chat, dort. Rien n’est encore sûr.',
            ),
          },
          {
            say: t(
              'With this draft, every question already exists. The large model answers them all in **one pass**.',
              'Avec ce brouillon, toutes les questions existent déjà. Le grand modèle y répond en **un seul passage**.',
            ),
          },
          {
            say: t(
              'It confirms “the” and “cat” but prefers “plays”. These 3 tokens stay. The answer that relied on “sleeps” is **thrown away**.',
              'Il confirme « le » et « chat », mais préfère « joue ». Ces 3 tokens restent. La réponse fondée sur « dort » est **jetée**.',
            ),
          },
        ],
      },
      {
        title: t('Keep the right probabilities', 'Garder les bonnes probabilités'),
        beats: [
          {
            shot: chart,
            say: t(
              'Often, tokens are drawn at random. In 10 draws, the draft says “sleeps” 6 times on average, “plays” 3 times, “eats” once.',
              'Souvent, on tire les tokens au hasard. Sur 10 tirages, le brouillon dit en moyenne 6 fois « dort », 3 fois « joue », 1 fois « mange ».',
            ),
          },
          {
            say: t(
              'The large model wants 3, 5 and 2. The draft says “sleeps” twice too often, so it is accepted **half the time**.',
              'Le grand modèle veut 3, 5 et 2. Le brouillon dit « dort » deux fois trop souvent : on l’accepte **une fois sur deux**.',
            ),
          },
          {
            say: t(
              'The 3 rejected draws go where tokens are missing: 2 to “plays”, 1 to “eats”. The result matches the **large model**.',
              'Les 3 tirages rejetés vont là où il en manque : 2 pour « joue », 1 pour « mange ». On retrouve le **grand modèle**.',
            ),
          },
        ],
      },
      {
        title: t('Two delays, two remedies', 'Deux retards, deux remèdes'),
        beats: [
          {
            shot: groups,
            say: t(
              'A long input arrives and keeps every GPU busy. Meanwhile, the answers in progress **stop**.',
              'Une longue entrée arrive et occupe tous les GPU. Pendant ce temps, les réponses en cours **s’arrêtent**.',
            ),
          },
          {
            say: t(
              '**Disaggregation** splits the GPUs into two groups. The answers continue, but 2 GB of KV cache must travel: 50 ms at least.',
              'La **désagrégation** sépare les GPU en deux groupes. Les réponses continuent, mais 2 Go de cache KV voyagent : au moins 50 ms.',
            ),
          },
          {
            shot: average,
            say: t(
              'Speculation improves the pace. With 2 proposals, each accepted 80% of the time, a round writes **2.44 tokens** on average.',
              'La spéculation accélère la cadence. Avec 2 propositions acceptées à 80 %, un tour écrit **2,44 tokens** en moyenne.',
            ),
          },
          {
            shot: count,
            say: t(
              'Alone, they take 24.4 ms. With the draft, 2 × 1.5 ms to propose and 10 ms to check: **13 ms**.',
              'Seul, le grand modèle y met 24,4 ms. Avec le brouillon, 2 × 1,5 ms pour proposer et 10 ms pour vérifier : **13 ms**.',
            ),
          },
        ],
      },
    ],
    explore: [2, 3, 1],
    hint: t(
      'Lower the acceptance to 20% and predict which of the two times is shorter. Then try a longer draft.',
      'Baisse l’acceptation à 20 % et prédis lequel des deux temps est le plus court. Essaie ensuite un brouillon plus long.',
    ),
    buttons: [
      ...[0.8, 0.5, 0.2].map((value) => ({
        label: t(`${value * 100}% accepted`, `${value * 100} % acceptés`),
        on: () => accept.target === value,
        run() {
          kit.goto(2, 3)
          accept.to(value)
          tell()
        },
      })),
      {
        label: t('Draft of 4 tokens', 'Brouillon de 4 tokens'),
        on: () => longer.target === 1,
        run() {
          kit.goto(2, 3)
          longer.to(longer.target ? 0 : 1)
          tell()
        },
      },
    ],
    reset() {
      accept.set(0.8)
      longer.set(0)
    },
    update(k) {
      // ==== 1. Alone: three passes, one after the other.
      const start = [0.1, 0.38, 0.66]
      const pass = (i, from, to) => k(0, 0, start[i] + from, start[i] + to)
      const clear = k(0, 1, 0, 0.14)
      const second = k.since(0, 2)
      const spread = k(0, 2, 0.04, 0.42)
      const ask = k(0, 2, 0.44, 0.56)
      const reply = k(0, 2, 0.62, 0.78)
      const land = [0, 1, 2].map((i) => k(0, 3, 0.08 + 0.2 * i, 0.26 + 0.2 * i))
      const waste = k(0, 3, 0.62, 0.78)
      R.forEach((y, r) => {
        const asked = r === 0 ? 1 : second ? stagger(spread, r - 1, 3) : r < 3 ? pass(r - 1, 0.17, 0.25) * (1 - clear) : 0
        dots[r].fade(asked)
        slots[r].fade(asked)
        wires[r]
          .draw(second ? ask : r < 3 ? pass(r, 0, 0.06) : 0)
          .fade(second ? 1 : 1 - clear)
          .tone(c.alert, r === 3 ? waste : 0)
        // Answers come out of the model, then drop onto the line of the draft.
        const u = second ? reply : r < 3 ? pass(r, 0.09, 0.16) : 0
        const v = r < 3 ? land[r] : 0
        answers[r]
          .place(mix(mix(1.3, OUT, u), cx(r + 1), v), mix(y, LINE, v), 0.3 + 0.12 * v + 1.3 * Math.sin(Math.PI * v))
          .fade(clamp(u * 5 - 1) * (second ? 1 : 1 - clear))
          .tone(c.alert, r === 3 ? waste : 0)
      })
      alone.forEach(({ row, i, from, block }) => {
        const u = pass(row - 1, 0.17, 0.27)
        block.place(mix(from[0], cx(i), u), mix(from[1], R[row], u), 0.3 + 1.2 * Math.sin(Math.PI * u)).fade(clamp(u * 8) * (1 - clear))
      })
      const works = [0, 1, 2].reduce((v, i) => v + bump(k.raw(0, 0, start[i] + 0.03, start[i] + 0.15), 0.3), 0) + (second ? bump(k.raw(0, 2, 0.5, 0.76), 0.3) : 0)
      big.glow(works * (k.on(0, 0) || k.on(0, 2) ? 1 : 0))
      const done = second ? 1 : 1 + (pass(1, 0.09, 0.12) > 0.5) + (pass(2, 0.09, 0.12) > 0.5)
      passes
        .write(t(`${done} ${done > 1 ? 'passes' : 'pass'}`, `${done} passage${done > 1 ? 's' : ''}`))
        .fade(second ? k(0, 2, 0.7, 0.8) : pass(0, 0.09, 0.14) * (1 - clear))

      // The draft.
      const enter = k(0, 1, 0.1, 0.26)
      const leave = k(0, 3, 0.02, 0.12)
      small.move(-1.5 * (1 - enter), 0, 0).fade(enter * (1 - leave)).glow(k.on(0, 1) ? bump(k.raw(0, 1, 0.28, 0.85), 0.15) : 0)
      smallLabel.fade(enter * (1 - leave))
      written.fade(k(0, 3, 0.14, 0.26))
      draft.forEach((block, i) => {
        const u = k(0, 1, 0.3 + 0.17 * i, 0.46 + 0.17 * i)
        const wrong = i === 2 ? land[2] : 0
        block
          .place(mix(-5.05, cx(i + 1), u), LINE - 0.95 * wrong, 0.3)
          .fade(clamp(u * 5 - 1) * (1 - (i === 2 ? k(0, 3, 0.66, 0.8) : land[i] > 0.98 ? 1 : 0)))
          .tone(c.alert, i === 2 ? k(0, 3, 0.44, 0.54) : 0)
      })
      copies.forEach(({ row, i, block }) => {
        const u = stagger(spread, row - 1, 3)
        block
          .place(mix(cx(i + 1), cx(i), u), mix(LINE, R[row], u), 0.3 + 0.9 * Math.sin(Math.PI * u))
          .fade(clamp(u * 6))
          .tone(c.alert, row === 3 && i === 2 ? waste : 0)
      })
      thrown.fade(k(0, 3, 0.7, 0.8))
      kept.fade(k(0, 3, 0.76, 0.86))
      const gone = 0.55 * waste
      ;[dots[3], slots[3], answers[3], wires[3], copies.filter((o) => o.row === 3).map((o) => o.block)].flat().forEach((item) => item.dim(gone))

      // ==== 2. The draws fall, half of the first pile is refused, the refused ones fill the gaps.
      const fall = k.raw(1, 0, 0.06, 0.86)
      const refuse = k(1, 1, 0.5, 0.72)
      draws.forEach(({ col, l, block }, i) => {
        const u = kit.ease(clamp(fall * 10 * 0.8 - i * 0.75))
        const [x, y, z] = level(col, l)
        const extra = col === 0 && l > 2
        const move = extra ? stagger(k(1, 2, 0.12, 0.72), l - 3, 3, 0.4) : 0
        const to = extra ? level(...refill[l - 3]) : [x, y, z]
        block
          .place(mix(x, to[0], move), mix(mix(3.4, y, u), to[1], move) + 0.5 * Math.sin(Math.PI * move), z + 1.1 * Math.sin(Math.PI * move))
          .fade(clamp(u * 6))
          .tone(extra && move < 0.5 ? c.alert : c.value, extra ? (move < 0.5 ? refuse * (1 - 2 * move) : 2 * move - 1) : refuse)
      })
      marks.forEach((mark, i) => {
        const u = stagger(k(1, 1, 0.08, 0.4), i, 3)
        mark.move(0, 0, 1.2 * (1 - u)).fade(u)
        ps[i].fade(clamp(u * 3 - 2))
      })
      // Once the draws have moved, the shares of the draft no longer describe the piles.
      qs.forEach((label) => label.fade(1 - 0.7 * k(1, 2, 0.1, 0.4)))
      rule.fade(k(1, 1, 0.72, 0.84) * (1 - k(1, 2, 0, 0.1)))
      exact.fade(k(1, 2, 0.76, 0.88))

      // ==== 3. A long input stops the answers, until the GPUs are split.
      const split = k(2, 1, 0.08, 0.34)
      const side = [-1.5 * split, 1.5 * split]
      chips.forEach((chip, i) => chip.move(side[i % 2], 0, 0))
      boards.forEach((board, i) => board.move(side[i], 0, 0))
      const slide = 0.42 * k(2, 0, 0.12, 0.4) + 0.24 * k.raw(2, 0, 0.4, 1) + 0.34 * k(2, 1, 0.34, 0.6)
      for (let i = 0; i < 14; i++) {
        // The input enters the GPUs from the left and is consumed there.
        const x = -6.4 - (13 - i) * 0.3 + slide * 10.4
        const door = -1.3 + side[0]
        entry.set(i, { offset: [x - (i - 6.5) * 0.3, 0, 0], scale: clamp((door + 0.25 - x) * 4) * clamp((x + 6.6) * 4) })
      }
      const present = k(2, 0, 0.1, 0.2) * (1 - k(2, 1, 0.34, 0.44))
      entryLabel.fade(present)
      // The answers advance, stop while the input is read, then resume.
      exit.flow(0.9 * k.raw(2, 0, 0, 0.36) + 1.5 * k.raw(2, 1, 0.24, 1), 1)
      const stopped = k(2, 0, 0.38, 0.48) * (1 - k(2, 1, 0.2, 0.3))
      exit.tone(c.alert, stopped)
      if (stopped < 0.5) exitLabel.write(t('answers', 'réponses'), c.value)
      exitLabel.move(0.75 * (1 - stopped), 0, 0)
      together.fade(1 - k(2, 1, 0.04, 0.14))
      halves.forEach((label) => label.fade(k(2, 1, 0.3, 0.4)))
      link.fade(k(2, 1, 0.34, 0.44))
      const travel = k(2, 1, 0.56, 0.84)
      cache.place(D3 + mix(-2.15, 0.86, travel), 0, mix(0.2, 0.7, clamp(travel * 3))).fade(k(2, 1, 0.5, 0.56))
      cacheLabel.fade(k(2, 1, 0.5, 0.58))
      trip.fade(k(2, 1, 0.6, 0.72))

      // ==== 4. Tokens per round, then the time they cost.
      // The settings act on the last picture only: the beat before it explains the 80% case.
      const later = k.since(2, 3)
      const a = later ? accept.value : 0.8
      const more = later ? longer.value : 0
      const odds = five.map((i) => a ** i * (i > 2 ? more : 1))
      const from = odds.map((_, i) => odds.slice(0, i).reduce((x, y) => x + y, 0) * 10)
      const tokens = odds.reduce((x, y) => x + y, 0)
      const time = k(2, 3, 0.1, 0.48)
      odds.forEach((p, i) => {
        const u = i > 2 ? 1 : k(2, 2, 0.14 + 0.2 * i, 0.32 + 0.2 * i)
        span(gains[i], from[i], from[i] + p * 10 * u, u > 0.01 ? 1 : 0)
        const middle = (X(from[i]) + X(from[i] + p * 10)) / 2
        gainLabels[i]
          .write(n(p))
          .place(middle, E + 1.5, 0.528)
          .fade(clamp((u - 0.8) * 5) * clamp((p - 0.39) * 60))
        if (i < 3) why[i].place(middle, E + 0.8, 0.6).fade(clamp((u - 0.8) * 5) * (1 - k(2, 3, 0, 0.08)))
        const v = clamp(time * tokens - from[i] / 10, 0, p)
        span(solo[i], from[i], from[i] + v * 10, v > 0.01 ? 1 : 0)
      })
      const terms = more > 0.5 ? `1 + ${n(a)} + … + ${n(a ** 4)}` : `1 + ${n(a)} + ${n(a * a)}`
      sum.write(t(`${terms} = ${n(tokens)} tokens per round`, `${terms} = ${n(tokens)} tokens par tour`)).place(Math.max(X(tokens * 5), X(12.2)), E + 2.85, 0.6).fade(k(2, 2, 0.74, 0.86))
      const drafts = 2 + 2 * more
      const after = drafts * 1.5 + 10
      const elapsed = k(2, 3, 0.52, 0.8) * after
      quick.forEach((block, i) => {
        const wide = i > 1 ? more : 1
        const begin = Math.min(i, 2) * 1.5 + Math.max(i - 2, 0) * 1.5 * more
        const end = Math.min(begin + 1.5 * wide, elapsed)
        span(block, begin, Math.max(end, begin), end > begin + 0.05 ? 1 : 0)
      })
      span(check, drafts * 1.5, Math.max(elapsed, drafts * 1.5), elapsed > drafts * 1.5 + 0.05 ? 1 : 0)
      soloLabel
        .write(t(`Alone: ${n(tokens)} × 10 ms = ${n(tokens * 10, 1)} ms`, `Seul : ${n(tokens)} × 10 ms = ${n(tokens * 10, 1)} ms`))
        .fade(later ? k(2, 3, 0.08, 0.18) : 0)
      roundLabel
        .write(t(`With the draft: ${more > 0.5 ? 4 : 2} × 1.5 ms + 10 ms = ${n(after, 1)} ms`, `Avec le brouillon : ${more > 0.5 ? 4 : 2} × 1,5 ms + 10 ms = ${n(after, 1)} ms`))
        .fade(later ? k(2, 3, 0.48, 0.58) : 0)
      const ratio = (tokens * 10) / after
      guide.place(X(tokens * 10), E - 1.35, 0.3).fade(0.7 * k(2, 3, 0.44, 0.54))
      verdict
        .write(
          ratio > 1 ? t(`${n(ratio, 1)}× faster`, `${n(ratio, 1)} × plus vite`) : t('slower than alone', 'plus lent que seul'),
          ratio > 1 ? c.compute : c.alert,
        )
        // Between the bar and the line when there is room, after both otherwise.
        .place(mix(X(Math.max(tokens * 10, after)), X(after), clamp((tokens * 10 - after - 8.5) / 2)) + 0.2, E - 2.05, 0.6)
        .fade(k(2, 3, 0.82, 0.92))
    },
  }
}

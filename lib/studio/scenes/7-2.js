// The KV cache as a shelf of 36 places. A long plank fits nowhere, but its pieces of four fit in any hole.
export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, stagger, bump } = kit
  const P = 0.58
  const BAY = 2.6
  const ROW = [1.55, 0, -1.55]
  // Blocks are numbered from 1 to 9, like a phone keypad.
  const bay = (b) => [((b - 1) % 3) * BAY - BAY, ROW[Math.floor((b - 1) / 3)]]
  const cell = (b, j, z = 0.5) => [bay(b)[0] + (j - 1.5) * P, bay(b)[1], z]
  const TOP = 3.1
  const A = c.value
  const B = c.memory
  const HOLES = [2, 7, 9]
  const tableA = [7, 2, 9]
  const others = [1, 2, 3, 4, 5, 6, 7, 8, 9]

  // The learner chooses how many tokens A and B have in common, and whether A has left.
  const common = [8, 4, 0].map((v) => kit.smooth(v === 8 ? 1 : 0))
  const gone = kit.smooth(0)
  const shared = () => [8, 4, 0][common.findIndex((s) => s.target === 1)]
  // Which physical blocks B receives. Two blocks are free, plus those A gives back.
  const plan = (same, left) => {
    const reuse = [7, 2].slice(0, same / 4)
    const free = [1, 3, ...(left ? [7, 2, 9].filter((b) => !reuse.includes(b)) : [])]
    const need = 4 - reuse.length
    return { reuse: reuse.length, table: free.length >= need ? [...reuse, ...free.slice(0, need)] : null }
  }

  // ---- The shelf.
  const wall = kit.wall({ w: 14.6, h: 8.6, at: [0, 0.35] })
  const back = kit.block({ at: [0, 0, 0.05], size: [8.1, 4.75, 0.1], color: c.deep })
  const planks = [...ROW.map((y) => y - 0.58), 2.3].map((y, i) =>
    kit.block({ at: [0, y, 0.45], size: [8.1, i < 3 ? 0.4 : 0.16, 0.9], color: c.base, radius: 0.04 }),
  )
  const sides = [-4.1, 4.1].map((x) => kit.block({ at: [x, 0.05, 0.45], size: [0.16, 4.66, 0.9], color: c.base, radius: 0.04 }))
  const places = kit.cells({ at: [0, 0, 0.13], cols: 36, rows: 1, size: [0.46, 0.66, 0.06], gap: 0, color: '#2c4a63', shadow: false })
  const memory = kit.label({ at: [0, 2.5, 0.9], anchor: 'bottom', color: c.memory, text: t('KV cache: 36 slots', 'Cache KV : 36 places') })
  const dividers = [0, 1, 2].flatMap((row) =>
    [-0.5, 0.5].map((x) => kit.block({ at: [x * BAY, ROW[row], 0.45], size: [0.1, 0.76, 0.84], color: c.metal, radius: 0.02 })),
  )
  const plates = others.map((b) =>
    kit.block({ at: [bay(b)[0], bay(b)[1] - 0.58, 0.94], size: [0.62, 0.42, 0.1], color: c.text, face: 'front', text: String(b), textSize: 0.36, radius: 0.03 }),
  )
  const chip = (name, color, dx) =>
    others.map((b) =>
      kit.block({ at: [bay(b)[0] + dx, bay(b)[1] - 0.58, 0.94], size: [0.42, 0.42, 0.1], color, face: 'front', text: name, textSize: 0.34, radius: 0.03 }),
    )
  const chipA = chip('A', A, 0.6)
  const chipB = chip('B', B, 1.05)
  // Tokens of other conversations: plain gray books.
  const books = others.map((b) => kit.cells({ at: [bay(b)[0], bay(b)[1], 0.5], cols: 4, rows: 1, size: [0.5, 0.72, 0.6], gap: P - 0.5, color: '#5d7c92' }))

  // ---- Tokens of A and B, numbered in reading order.
  const token = (color) => (_, i) =>
    kit.block({ at: [0, TOP, 0.5], size: [0.52, 0.74, 0.62], color, face: 'front', text: String(i + 1), textSize: 0.36, radius: 0.05 })
  const as = Array.from({ length: 11 }, token(A))
  const bs = Array.from({ length: 14 }, token(B))

  // ---- One table per sequence: which tokens, in which block.
  // The block number stays on the side of the shelf.
  const table = (x, color, name, spans) => {
    const side = x < 0 ? 1 : -1
    const title = kit.label({ at: [x, 2.15, 0.4], anchor: 'bottom', color, text: name })
    const block = t('block', 'bloc')
    const head = kit.label({ at: [x, 1.4, 0.3], anchor: 'bottom', style: 'plain', size: 's', color: c.text, text: side > 0 ? `tokens → ${block}` : `${block} ← tokens` })
    const rows = spans.map((text, i) => [
      kit.block({ at: [x - 0.42 * side, 1 - i * 0.74, 0.2], size: [1.2, 0.64, 0.4], color: c.deep, face: 'front', text, textSize: 0.41 }),
      kit.block({ at: [x + 0.62 * side, 1 - i * 0.74, 0.24], size: [0.78, 0.64, 0.48], color, face: 'front', text: '', textSize: 0.46 }),
    ])
    return { title, head, rows, all: [title, head, rows] }
  }
  const TA = table(-5.75, A, t('Table of A', 'Table de A'), ['1-4', '5-8', '9-11'])
  const TB = table(5.75, B, t('Table of B', 'Table de B'), ['1-4', '5-8', '9-12', '13-14'])
  // An arrow goes from a line of the table to the number of the block.
  const wire = (points, color) => kit.path(points, { color, width: 0.06, arrow: true, smooth: true })
  const goA = [
    wire([[-4.7, 1, 0.5], [-4, 0.2, 1.3], [-3.9, -1.5, 1.4], [-2.98, -2.13, 1.05]], A),
    wire([[-4.7, 0.26, 0.5], [-3.4, 0.05, 1.4], [-1.4, 0.3, 1.5], [-0.38, 0.97, 1.05]], A),
  ]
  const goB = [
    wire([[4.7, 1, 0.5], [4.35, -1.2, 1.3], [2.6, -2.75, 1.4], [0, -2.95, 1.4], [-1.5, -2.42, 1.05]], B),
    wire([[4.7, 0.26, 0.5], [3.4, 0.05, 1.4], [2.3, 0.35, 1.5], [1.36, 0.97, 1.05]], B),
  ]

  // ---- Remarks.
  const lost = kit.label({ at: [1.16, ROW[0] - 0.58, 0.95], color: c.alert, text: t('8 slots wasted', '8 places perdues') })
  const freeCount = kit.label({ at: [0, -2.6, 0.9], anchor: 'top', text: t('12 slots free, in 3 holes', '12 places libres, en 3 trous') })
  const wants = kit.label({ at: [0, TOP + 0.55, 0.8], anchor: 'bottom', color: A, text: t('8 slots side by side', '8 places côte à côte') })
  const nine = kit.label({ at: [4.1, -2.85, 0.9], to: [BAY + 1.5 * P, ROW[2] - 0.2, 0.92], color: c.alert, text: t('3 empty', '3 vides') })
  const open = [1, 3].map((b) => kit.label({ at: [...bay(b), 0.6], color: c.compute, text: t('free', 'libre') }))
  const nameB = kit.label({ at: [0, TOP + 0.55, 0.8], anchor: 'bottom', color: B, text: t('B: 14 tokens, 4 blocks', 'B : 14 tokens, 4 blocs') })
  const total = kit.label({ at: [0, 3.75, 0.9], size: 'l', text: t('3 + 4 − 2 shared = 5 blocks', '3 + 4 − 2 partagés = 5 blocs') })

  const strip = [-2.6, TOP - 0.4, 0.2, 2.6, TOP + 0.4, 0.8]
  const close = { on: [back, sides, memory, freeCount], yaw: -10, pitch: 9 }
  const shelf = { on: [back, sides, strip, wants, freeCount], yaw: -10, pitch: 9 }
  const withA = { on: [back, sides, strip, TA.all], yaw: -8, pitch: 9 }
  const reading = { on: [back, sides, TA.all, nine], yaw: -8, pitch: 9 }
  const both = { on: [back, sides, strip, TA.all, TB.all, nameB, total, [-4, -3.1, 0.5, 4, -2.4, 0.9]], yaw: 0, pitch: 8, pad: 0.03 }

  return {
    steps: [
      {
        title: t('Two ways to waste memory', 'Deux façons de perdre de la place'),
        beats: [
          {
            shot: close,
            say: t(
              'The **KV cache** takes one slot per token. The server cannot know the length, so it reserves 12. The answer stops at 4.',
              'Le **cache KV** prend une place par token. Sans connaître la longueur, le serveur en réserve 12. La réponse s’arrête à 4.',
            ),
          },
          {
            say: t(
              'Suppose we reserve just what is needed. The memory fills up, then three answers end and leave **three holes**.',
              'Supposons qu’on réserve juste ce qu’il faut. La mémoire se remplit, puis trois réponses finissent : **trois trous** restent.',
            ),
          },
          {
            shot: shelf,
            say: t(
              'A new request needs 8 slots in a row. It fits nowhere, though 12 are free. This is **external fragmentation**.',
              'Une requête veut 8 places d’affilée. Elle n’entre nulle part, malgré 12 places libres : **fragmentation externe**.',
            ),
          },
        ],
      },
      {
        title: t('Cut into blocks, keep a table', 'Couper en blocs, tenir une table'),
        beats: [
          {
            shot: withA,
            say: t(
              '**PagedAttention** cuts the memory into numbered blocks of 4 slots, and cuts request A the same way.',
              '**PagedAttention** coupe la mémoire en blocs numérotés de 4 places, et coupe la requête A de la même façon.',
            ),
          },
          {
            say: t(
              'Tokens 1 to 4 go into block 7, tokens 5 to 8 into block 2. The **table** of A records it: [7, 2].',
              'Les tokens 1 à 4 vont dans le bloc 7, les tokens 5 à 8 dans le bloc 2. La **table** de A le note : [7, 2].',
            ),
          },
          {
            shot: reading,
            say: t(
              'To read the text in order, attention follows the table: block 7 first, then block 2.',
              'Pour relire le texte dans l’ordre, l’attention suit la table : le bloc 7 d’abord, puis le bloc 2.',
            ),
          },
          {
            say: t(
              'Token 9 opens a third block, number 9. Three slots stay empty in it: this is **internal fragmentation**.',
              'Le token 9 ouvre un troisième bloc, le numéro 9. Trois places y restent vides : c’est la **fragmentation interne**.',
            ),
          },
        ],
      },
      {
        title: t('Share the same beginning', 'Partager le même début'),
        beats: [
          {
            shot: both,
            say: t(
              'A grows to 11 tokens. B arrives with 14, so it needs **4 blocks**. Only two have just been freed: 1 and 3.',
              'A atteint 11 tokens. B arrive avec 14 tokens, donc **4 blocs**. Deux seulement viennent de se libérer : 1 et 3.',
            ),
          },
          {
            say: t(
              'The first 8 tokens of B are those of A. What follows never changes them, so B **reuses** blocks 7 and 2.',
              'Les 8 premiers tokens de B sont ceux de A. La suite ne les modifie jamais : B **réutilise** les blocs 7 et 2.',
            ),
          },
          {
            say: t(
              'Only its last 6 tokens need new blocks, 1 and 3. **Five blocks** hold what would have taken 7.',
              'Seuls ses 6 derniers tokens demandent des blocs neufs, 1 et 3. **Cinq blocs** suffisent au lieu de 7.',
            ),
          },
        ],
      },
    ],
    explore: [2, 2, 1],
    hint: t(
      'Shorten the common beginning and predict whether B still fits. Then let A leave: which blocks become free?',
      'Raccourcis le début commun et prédis si B entre encore. Fais ensuite partir A : quels blocs se libèrent ?',
    ),
    buttons: [
      ...[
        [
          8,
          t('Blocks 7 and 2 serve both. A and B need 3 + 4 − 2 = 5 blocks, exactly what is available.', 'Les blocs 7 et 2 servent aux deux. Il faut 3 + 4 − 2 = 5 blocs, juste ce qui est disponible.'),
        ],
        [
          4,
          t('Only block 7 is shared. 3 + 4 − 1 = 6 blocks are needed and 5 are available. B waits.', 'Seul le bloc 7 est partagé. Il faut 3 + 4 − 1 = 6 blocs et 5 sont disponibles. B attend.'),
        ],
        [
          0,
          t('A different first token changes everything after it. Nothing is shared: 7 blocks for 5 available. B waits.', 'Un premier token différent change toute la suite. Rien n’est partagé : 7 blocs pour 5 disponibles. B attend.'),
        ],
      ].map(([value, message]) => ({
        label: t(value ? `${value} tokens in common` : 'No token in common', value ? `${value} tokens communs` : 'Aucun token commun'),
        on: () => shared() === value,
        run() {
          kit.goto(2, 2)
          common.forEach((s, i) => s.to([8, 4, 0][i] === value ? 1 : 0))
          gone.to(0)
          kit.say(message)
        },
      })),
      {
        label: t('A ends', 'A se termine'),
        on: () => gone.target === 1,
        run() {
          kit.goto(2, 2)
          gone.to(gone.target ? 0 : 1)
          const reuse = shared() / 4
          kit.say(
            !gone.target
              ? t('A is back with its 11 tokens.', 'A est de retour avec ses 11 tokens.')
              : reuse === 2
                ? t('Only block 9 becomes free. Blocks 7 and 2 stay, because B still reads them.', 'Seul le bloc 9 se libère. Les blocs 7 et 2 restent, car B les lit encore.')
                : t('A gives its blocks back. B can finally enter the memory.', 'A rend ses blocs. B peut enfin entrer en mémoire.'),
          )
        },
      },
    ],
    reset() {
      common.forEach((s, i) => s.set(i ? 0 : 1))
      gone.set(0)
    },
    update(k) {
      // The settings only act once the sharing has been explained.
      const live = k.since(2, 2)
      const left = live ? gone.value : 0
      const weights = common.map((s) => (live ? s.value : 0))
      if (!live) weights[0] = 1
      const sum = weights.reduce((a, b) => a + b, 0) || 1
      const cases = [8, 4, 0].flatMap((same, i) =>
        [0, 1].map((g) => ({ ...plan(same, g), same, g, w: (weights[i] / sum) * (g ? left : 1 - left) })),
      )
      const current = live ? cases.find((o) => o.same === shared() && o.g === gone.target) : cases[0]

      // Memory is one long row of places. The cut into blocks opens a gap every four places.
      const cut = k(1, 0, 0.15, 0.5)
      const shift = (b) => -(BAY - 4 * P) * (((b - 1) % 3) - 1) * (1 - cut)

      // ---- Step 1. A reservation, then holes, then a plank that is too long.
      const reserve = k(0, 0, 0.18, 0.45)
      const release = k(0, 1, 0, 0.1)
      const fill = k(0, 1, 0.06, 0.42)
      const leave = k(0, 1, 0.55, 0.85)
      const settle = k(2, 0, 0.12, 0.32)
      for (let i = 0; i < 36; i++) {
        const row = Math.floor(i / 12)
        const b = Math.floor(i / 4) + 1
        const [x, y] = cell(b, i % 4)
        const booked = row === 0 ? 0.55 * stagger(reserve, i, 12, 0.7) * (1 - release) : 0
        const unused = row === 0 && i > 3 ? stagger(k(0, 0, 0.72, 0.86), i - 4, 8, 0.6) : 0
        const red = unused > 0.5 ? (2 * unused - 1) * (1 - release) : 0
        // Lost places at the end of a block: 3 after token 9, then 1 for A and 2 for B.
        const j = i % 4
        const inner = b === 9 ? (j === 0 ? 0 : j === 3 ? 1 : 1 - settle) * k(1, 3, 0.55, 0.7) * (1 - left) : 0
        const tail = cases.reduce((v, o) => v + (o.table?.[3] === b && j > 1 ? o.w : 0), 0) * k(2, 2, 0.6, 0.75)
        places.set(i, { offset: [x + shift(b) - places.homes[i].x, y, 0], ...(Math.max(red, inner, tail) > 0 ? { color: c.alert, amount: 0.85 * Math.max(red, inner, tail) } : { color: c.memory, amount: booked * (1 - clamp(2 * unused)) }) })
      }
      lost.fade(k(0, 0, 0.84, 0.94) * (1 - release))
      memory.fade(1 - k(0, 1, 0.9, 1))
      books.forEach((book, i) => {
        const b = i + 1
        const first = b === 1
        const out = HOLES.includes(b) ? stagger(leave, HOLES.indexOf(b), 3) : b === 1 || b === 3 ? stagger(settle, b === 3 ? 1 : 0, 2) : 0
        for (let j = 0; j < 4; j++) {
          const seen = first ? stagger(k(0, 0, 0.42, 0.7), j, 4) : stagger(fill, (b - 2) * 4 + j, 32, 0.8)
          book.set(j, { offset: [0, 0.35 * (1 - seen), 1.6 * (1 - seen)], scale: clamp(seen * 6), color: A, amount: first ? 1 - release : 0 })
        }
        book.move(shift(b), 0.5 * out, 1.4 * out).fade(1 - out)
      })
      freeCount.fade(k(0, 1, 0.86, 0.96) * (1 - k(1, 0, 0, 0.1)))

      // The plank of 8 visits the three holes. Its red half has no room.
      const come = k(0, 2, 0.04, 0.14)
      const visits = [k(0, 2, 0.2, 0.3), k(0, 2, 0.4, 0.5), k(0, 2, 0.6, 0.7), k(0, 2, 0.84, 0.94)]
      const stops = [[0, TOP, 0.5], [2 * P, ROW[0] + 0.12, 1.4], [-2 * P, ROW[2] + 0.12, 1.4], [2 * P, ROW[2] + 0.12, 1.4], [0, TOP, 0.5]]
      const plank = visits.reduce((at, v, i) => at.map((p, d) => mix(p, stops[i + 1][d], v)), stops[0])
      const blocked = [
        [visits[0] * (1 - visits[1]), 1],
        [visits[1] * (1 - visits[2]), 1],
        [visits[2] * (1 - visits[3]), 0],
      ]
      wants.fade(come * (1 - k(1, 0, 0, 0.12)))

      // ---- Step 2. Blocks of four, then the table.
      dividers.forEach((d, i) => {
        const down = stagger(cut, i, 6, 0.6)
        d.move(0, 0.9 * (1 - down), 1.2 * (1 - down)).fade(down)
      })
      plates.forEach((plate, i) => plate.fade(stagger(k(1, 0, 0.45, 0.8), i, 9, 0.6)))
      const apart = k(1, 0, 0.62, 0.85)
      const drop = [k(1, 1, 0.12, 0.38), k(1, 1, 0.5, 0.76)]
      const read = [bump(k.raw(1, 2, 0.12, 0.52), 0.2), bump(k.raw(1, 2, 0.52, 0.95), 0.2)]
      const arrive = (i) => (i === 8 ? k(1, 3, 0.15, 0.5) : k(2, 0, i === 9 ? 0.08 : 0.16, i === 9 ? 0.28 : 0.36))
      // A block that B still reads stays when A leaves, and changes owner.
      const kept = [0, 1, 2].map((g) => cases.reduce((v, o) => v + (g < o.reuse ? o.w : 0), 0))
      as.forEach((block, i) => {
        const g = Math.floor(i / 4)
        const [x, y, z] = cell(tableA[g], i % 4)
        const u = g < 2 ? drop[g] : arrive(i)
        const from = g < 2 ? [plank[0] + (i - 3.5) * P + (g ? 0.35 : -0.35) * apart, plank[1], plank[2]] : [0, TOP, 0.5]
        const hop = 1.3 * Math.sin(Math.PI * u)
        const out = left * (1 - (g < 2 ? kept[g] / Math.max(left + (1 - left) * 1, 1) : 0))
        const flash = g < 2 ? read[g] : 0
        block
          .place(mix(from[0], x, u), mix(from[1], y, u) + 0.8 * out, mix(from[2], z, u) + hop + 0.35 * flash + 1.2 * out)
          .fade((g < 2 ? come : clamp(u * 6)) * (1 - out))
          .glow(0.6 * flash)
        const bad = blocked.reduce((v, [amount, half]) => v + (half === g ? amount : 0), 0)
        if (bad > 0) block.tone(c.alert, bad)
        else if (g < 2) block.tone(B, left * kept[g])
      })
      const tableOn = k(1, 0, 0.8, 0.95)
      const rowsA = [drop[0], drop[1], k(1, 3, 0.5, 0.6)]
      TA.title.fade(tableOn * (1 - 0.75 * left))
      TA.head.fade(tableOn * (1 - 0.75 * left))
      TA.rows.forEach(([span, id], i) => {
        const done = clamp((rowsA[i] - 0.9) * 10)
        span.write(i === 2 ? (k.since(2, 0) && settle > 0.5 ? '9-11' : '9') : span.initial).fade(tableOn * (i < 2 ? 1 : done) * (1 - left))
        id.write(String(tableA[i])).fade(done * (1 - left)).glow(i < 2 ? 0.7 * read[i] : 0)
      })
      goA.forEach((path, i) => path.draw(k(1, 2, i ? 0.52 : 0.12, i ? 0.7 : 0.3)).fade(k.on(1, 2) ? 1 - k(1, 2, 0.94, 1) : 0))
      chipA.forEach((block, i) => {
        const g = tableA.indexOf(i + 1)
        block.fade(g < 0 ? 0 : clamp((rowsA[g] - 0.9) * 10) * (1 - left))
      })
      nine.fade(k(1, 3, 0.7, 0.82) * (1 - k(2, 0, 0, 0.1)))

      // ---- Step 3. B arrives, reuses two blocks and fills two others.
      const slide = k(2, 0, 0.36, 0.6)
      open.forEach((label, i) => label.fade(k(2, 0, 0.68, 0.8) * (1 - k(2, 2, i ? 0.32 : 0.1, i ? 0.4 : 0.18))))
      const merge = [k(2, 1, 0.32, 0.58), k(2, 1, 0.54, 0.8)]
      const own = [k(2, 2, 0.12, 0.4), k(2, 2, 0.34, 0.62)]
      const same = bump(k.raw(2, 1, 0.05, 0.4), 0.3)
      bs.forEach((block, i) => {
        const g = Math.floor(i / 4)
        const wait = [(i - 6.5) * P, TOP, 0.5]
        let [x, y, z, hidden] = [0, 0, 0, 0]
        for (const o of cases) {
          const at = o.table ? cell(o.table[g], i % 4) : wait
          x += o.w * at[0]
          y += o.w * at[1]
          z += o.w * at[2]
          hidden += o.table && g < o.reuse ? o.w : 0
        }
        const u = g < 2 ? merge[g] : own[g - 2]
        block
          .place(mix(wait[0], x, u) + 9 * (1 - slide), mix(wait[1], y, u), mix(wait[2], z, u) + 1.4 * Math.sin(Math.PI * u) + (hidden > 0.5 ? 0.2 : 0))
          .fade(clamp(slide * 4) * (1 - hidden * clamp((u - 0.8) * 5)))
          .glow(i < 8 ? 0.6 * same : 0)
          .tone(A, k(2, 1, 0.02, 0.18) * cases.reduce((v, o) => v + (i < o.same ? o.w : 0), 0))
        if (i < 8) as[i].glow(Math.max(as[i].light, 0.6 * same))
      })
      nameB.fade(slide * (1 - k(2, 1, 0.6, 0.75) * cases.reduce((v, o) => v + (o.table ? o.w : 0), 0)))
      // B writes the number first, then the arrow finds the block.
      const rowsB = [k(2, 1, 0.2, 0.3), k(2, 1, 0.42, 0.52), own[0], own[1]]
      const tableB = k(2, 0, 0.62, 0.78)
      TB.title.fade(tableB)
      TB.head.fade(tableB)
      TB.rows.forEach(([span, id], i) => {
        const done = clamp((rowsB[i] - 0.9) * 10)
        span.fade(tableB)
        id.write(current.table ? String(current.table[i]) : '?')
          .tone(c.alert, current.table ? 0 : 1)
          .fade(done)
      })
      goB.forEach((path, i) => path.draw(k(2, 1, i ? 0.52 : 0.3, i ? 0.74 : 0.52)).fade(k.on(2, 1) ? 1 : k.on(2, 2) ? 1 - k(2, 2, 0, 0.1) : 0))
      chipB.forEach((block, i) => {
        const g = current.table ? current.table.indexOf(i + 1) : -1
        const alone = chipA[i].opacity < 0.5
        block.fade(g < 0 ? 0 : clamp((rowsB[g] - 0.9) * 10)).move(alone ? -0.45 : 0, 0, 0)
      })
      const need = (current.g ? 0 : 3) + 4 - (current.g ? 0 : current.reuse)
      const part = current.reuse && !current.g ? ` − ${current.reuse} ${t('shared', current.reuse > 1 ? 'partagés' : 'partagé')}` : ''
      total
        .write(
          current.g
            ? t(`${need} blocks for B, 5 available`, `${need} blocs pour B, 5 disponibles`)
            : `3 + 4${part} = ${need} ${t('blocks', 'blocs')}${need > 5 ? t(', 5 available', ', 5 disponibles') : ''}`,
          need > 5 ? c.alert : c.text,
        )
        .place(0, mix(3.75, -3, cases.reduce((v, o) => v + (o.table ? 0 : o.w), 0)), 0.9)
        .fade(k(2, 2, 0.68, 0.8))

      // ---- What to look at.
      if (k.on(1, 2)) kit.focus(0.55 * bump(k.raw(1, 2), 0.1), wall, back, planks, sides, places, as, TA.rows, goA, plates[6], plates[1], chipA)
      if (k.on(1, 3)) kit.focus(0.5 * bump(k.raw(1, 3), 0.12), wall, back, planks, sides, places, as[8], TA.rows[2], nine, plates[8], chipA[8])
      if (k.on(2, 1)) kit.focus(0.5 * bump(k.raw(2, 1), 0.12), wall, back, planks, sides, places, as.slice(0, 8), bs.slice(0, 8), TB.rows, goB, plates[6], plates[1], chipA, chipB)
    },
  }
}

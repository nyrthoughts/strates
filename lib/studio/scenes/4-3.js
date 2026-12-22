// Count operations in a layer. One tile is worth 32 FLOP everywhere, so an area is a cost:
// weights draw a rectangle (one row per token), pairs of tokens draw a triangle.
export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, ease, stagger, bump } = kit
  // The narrow space of French thousands vanishes in small bold text.
  const [W, D, LEFT, BACK] = [0.2, 0.3, -6.6, -3]
  const PAIRS = 2.7
  const tokens = kit.smooth(20)
  const zoom = kit.smooth(1)
  const future = kit.smooth(0)

  kit.floor({ w: 16, d: 10.6, at: [-0.6, 0.1] })
  const sheet = kit.group({ at: [0, 0, BACK] })
  const tile = { size: [W - 0.03, 0.1, D - 0.03], gap: 0.03 }

  // The weights. At rest they fill the final rectangle, 40 tiles by 20 rows.
  const weights = kit.cells({ parent: sheet, at: [-2.6, 0.06, 10 * D], cols: 40, rows: 20, ...tile, color: c.weight })
  const pale = '#f1eaff'

  // Step 1. Three matrices of 8 rows and 16 columns, seen as they multiply a row of numbers.
  const big = 1.35
  const places = [[-2.6, -3.35], [-2.6, 3.4], [3, 2.1]]
  const [ZU, ZL, ZM] = [-1.43, 1.15, 0]
  const colX = (m, col) => places[m][0] + (col - 7.5) * W * big
  const rowZ = (m, row) => places[m][1] + (row - 3.5) * D * big
  const UNIT = 0.3
  const bars = (cols, color) => kit.cells({ at: [0, 0.6, 0], cols, rows: 1, size: [0.2, 1.2, 0.2], gap: 0.05, color })
  const stand = (cells, i, value, x, z, base = 0, extra = {}) => {
    const tall = Math.abs(value) * UNIT
    const home = cells.homes[i]
    cells.set(i, {
      scale: tall > 0.004 ? 1 : 0,
      stretch: tall / 1.2,
      offset: [x - home.x, base - (value < 0 && base > 0 ? tall : 0), z - home.z],
      ...extra,
    })
  }
  const input = [2, 1, 3, 1.5, 0.8, 2.4, 1.2, 1.8]
  const content = [1.2, 2.6, 0.8, 1.6, 2, 1, 2.8, 1.4, 0.6, 1.8, 2.4, 2, 1, 1.6, 2.2, 1.2]
  const control = [1, -3, 1.6, -2.5, 2, -3.5, 1.4, -2.8, 2.2, 0.6, 1.8, -4, -3, 1.2, -2.4, 1.5]
  const silu = (x) => x / (1 + Math.exp(-x))
  const result = [1.4, 2.2, 0.9, 1.7, 2.6, 1.1, 2, 0.7]
  const [OPEN, SHUT] = [4, 11]
  const source = bars(8, c.value)
  const copies = bars(16, c.value)
  const upper = bars(16, c.value)
  const lower = bars(16, c.compute)
  const output = bars(8, c.value)
  const rail = kit.block({ at: [-2.6, 0, ZL], size: [4.5, 0.05, 0.28], color: c.metal })

  const words = t(
    'The black cat sleeps on the big rug at home and dreams that it hunts a mouse in the garden',
    'Le chat noir dort sur le grand tapis du salon et rêve qu’ il chasse une souris dans le jardin',
  ).split(' ')
  const cat = t(2, 1)
  const guest = kit.label({ at: [-7, 0.1, 1.9], anchor: 'top', text: `${words[cat]}\n${t('8 numbers', '8 nombres')}` })
  const upperName = kit.label({ at: [-0.25, 0.3, ZU], anchor: 'left', text: t('content', 'contenu'), color: c.value })
  const lowerName = kit.label({ at: [-0.25, 0.3, ZL], anchor: 'left', text: t('control', 'contrôle'), color: c.compute })
  const tag = (anchor) => kit.label({ at: [0, 0, 0], anchor, style: 'plain', text: '2' })
  const upperTags = [tag('bottom'), tag('bottom')]
  // The negative number is written under its bar, which hangs below the rail.
  const lowerTags = [tag('bottom'), tag('top')]
  const opened = kit.label({ at: [colX(0, OPEN), 1.2, ZM], anchor: 'bottom', text: `2 × ${n(1.76)} = ${n(3.52)}` })
  const closed = kit.label({ at: [colX(0, SHUT), 0.1, ZM + 0.35], anchor: 'top', text: `2 × ${n(-0.07)} = ${n(-0.14)}` })
  const sizes = places.map(([x, z]) => kit.label({ at: [x, 0.2, z], text: '8 × 16 = 128' }))
  const swiglu = kit.label({ at: [3.1, 0.3, -2.1], text: t('3 × 8 × 16 = 384 weights', '3 × 8 × 16 = 384 poids'), color: c.weight })

  // Steps 2 and 3. Tokens stand between the rectangle and the triangle.
  const row = (i) => (i + 0.5) * D
  const tiles = words.map((text, i) =>
    kit.block({ parent: sheet, at: [2.05, 0.07, row(i)], size: [1.06, 0.14, D - 0.03], radius: 0.04, text, textSize: 0.2 }),
  )
  const letters = ['Q', 'K', 'V', 'O'].map((text, i) =>
    kit.label({ at: [LEFT + (28 + 8 * (i % 2)) * W, 0.2, BACK + (4 + 8 * (i >> 1)) * D], size: 'l', style: 'plain', text }),
  )
  const once = kit.label({ at: [-2.6, 0.1, 2.15], anchor: 'top', text: t('1 weight\n1 multiply + 1 add = 2 FLOP', '1 poids\n1 multiplication + 1 addition = 2 FLOP'), color: c.compute, to: [-2.7, 0.12, 1.65] })
  const unit = kit.label({ at: [-2.6, 0.1, -1.7], text: t('1 tile = 16 weights = 32 FLOP', '1 case = 16 poids = 32 FLOP'), to: [-2.5, 0.12, -2.75] })
  const work = kit.label({ at: [-2.6, 0.1, BACK - 0.2], anchor: 'bottom', text: t('10 × 1,280 = 12,800 FLOP', '10 × 1 280 = 12 800 FLOP'), color: c.weight })

  const pairs = kit.cells({ parent: sheet, at: [0, 0.06, 0], cols: 210, rows: 1, ...tile, color: c.value })
  const pairOf = Array.from({ length: 20 }, (_, i) => Array.from({ length: i + 1 }, (_, j) => [i, j])).flat()
  const counts = Array.from({ length: 10 }, (_, i) =>
    kit.label({ parent: sheet, at: [PAIRS + (i + 1) * W + 0.04, 0.1, row(i)], anchor: 'left', size: 's', style: 'plain', text: String(i + 1) }),
  )
  const pairWork = kit.label({ at: [PAIRS + 1.1, 0.1, BACK - 0.2], anchor: 'bottom', text: t('1 + 2 + … + 10 = 55 pairs', '1 + 2 + … + 10 = 55 couples'), color: c.value })
  const [PI, PJ] = [6, 3]
  const pairCost = kit.label({
    at: [PAIRS + 2.1, 0.1, BACK + row(2)],
    text: t('compare: 16\nmix: 16\n1 pair = 32 FLOP', 'comparer : 16\nmélanger : 16\n1 couple = 32 FLOP'),
    to: [PAIRS + (PJ + 0.5) * W, 0.62, BACK + row(PI)],
  })
  const parts = [
    [4, 7.2, '55'],
    [5, 14.7, '100'],
    [14, 17.2, '55'],
  ].map(([col, line, text]) => kit.label({ at: [PAIRS + (col - 0.7) * W, 0.2, BACK + line * D], text }))
  const ratios = [
    kit.token({ at: [-2.6, 0.2, 0], size: 'xl', text: '×2', color: c.weight }),
    kit.token({ at: [PAIRS + 3.1, 0.2, -1.9], size: 'xl', text: `×${n(3.8)}` }),
  ]
  const length = kit.label({ at: [2.05, 0.1, 3.15], anchor: 'top', text: '20 tokens' })

  // Long texts. Past 20 tokens a row becomes one bar of the same area.
  const strip = (rows, span, first, x, color) =>
    kit.cells({ parent: sheet, at: [x + span / 2, 0.06, (first + rows / 2) * D], turn: [0, 0, -Math.PI / 2], cols: 1, rows, size: [0.1, span, D], gap: 0, radius: 0, shadow: false, color })
  const moreWeights = strip(60, 40 * W, 20, LEFT, c.weight)
  const moreTiles = strip(60, 1.06, 20, 1.52, c.base)
  const morePairs = strip(60, 80 * W, 20, PAIRS, c.value)
  const wasted = strip(80, 80 * W, 0, PAIRS, c.alert)

  const gate = { on: [[-7.2, 0, -5, 5.9, 0.9, 5], guest, swiglu], yaw: 0, pitch: 50, pad: 0.02 }
  const first = { on: [[-5.4, 0, -5.05, -0.2, 1.1, -1.25], upperName], yaw: 0, pitch: 52, pad: 0.03 }
  const middle = { on: [[-5.4, 0, -1.9, -0.2, 1.2, 3.3], upperName, lowerName], yaw: 0, pitch: 50, pad: 0.03 }
  const slab = { on: [[-6.7, 0, -3.2, 2.7, 0.4, 1.9], work, once], yaw: 0, pitch: 60, pad: 0.03 }
  const lines = { on: [[-6.7, 0, -3.2, 2.7, 0.4, 0.1], work], yaw: 0, pitch: 60, pad: 0.03 }
  const near = { on: [[1.45, 0, -3.1, 5.1, 0.3, 0.1], pairWork, pairCost, counts], yaw: -4, pitch: 55, pad: 0.03 }
  const wide = { on: [[-6.7, 0, -4.3, 6.8, 0.2, 3.1], work, length], yaw: 0, pitch: 60, pad: 0.03 }

  return {
    steps: [
      {
        title: t('A gate controls what passes', 'Une porte règle ce qui passe'),
        beats: [
          {
            shot: gate,
            say: t(
              'After attention, each token goes alone through a small network. Its 8 numbers enter **two matrices**.',
              'Après l’attention, chaque token passe seul dans un petit réseau. Ses 8 nombres entrent dans **deux matrices**.',
            ),
          },
          {
            shot: first,
            say: t(
              'The first matrix turns them into 16 numbers. This is the **content**.',
              'La première matrice les transforme en 16 nombres. C’est le **contenu**.',
            ),
          },
          {
            shot: middle,
            say: t(
              'The second one gives 16 **control** numbers. The SiLU function crushes the negative ones: −4 becomes −0.07.',
              'La seconde donne 16 nombres de **contrôle**. La fonction SiLU écrase les négatifs : −4 devient −0,07.',
            ),
          },
          {
            say: t(
              'The two rows multiply column by column. A control close to zero **closes the gate**.',
              'Les deux rangées se multiplient colonne par colonne. Un contrôle presque nul **ferme la porte**.',
            ),
          },
          {
            shot: gate,
            say: t(
              'A third matrix brings the result back to 8 numbers. This network, **SwiGLU**, holds 384 weights.',
              'Une troisième matrice ramène le résultat à 8 nombres. Ce réseau, **SwiGLU**, compte 384 poids.',
            ),
          },
        ],
      },
      {
        title: t('Every token uses every weight', 'Chaque token utilise tous les poids'),
        beats: [
          {
            shot: slab,
            say: t(
              'Attention has its own matrices: Q, K, V and O. In total, this layer holds **640 weights**.',
              'L’attention a aussi ses matrices : Q, K, V et O. En tout, cette couche compte **640 poids**.',
            ),
          },
          {
            say: t(
              'For one token, each weight does one multiplication, then one addition: **2 FLOP**, two operations.',
              'Pour un token, chaque poids fait une multiplication, puis une addition : **2 FLOP**, deux opérations.',
            ),
          },
          {
            say: t(
              'To draw this cost, a column of 16 weights becomes one tile worth 32 FLOP. One token fills **40 tiles**.',
              'Pour dessiner ce coût, une colonne de 16 poids devient une case de 32 FLOP. Un token remplit **40 cases**.',
            ),
          },
          {
            shot: lines,
            say: t(
              'Ten tokens go through the same weights. That makes ten identical rows: **12,800 FLOP**.',
              'Dix tokens passent par les mêmes poids. Cela fait dix rangées identiques : **12 800 FLOP**.',
            ),
          },
        ],
      },
      {
        title: t('Pairs form a triangle', 'Les couples forment un triangle'),
        beats: [
          {
            shot: near,
            say: t(
              'In attention, each token is compared with itself and the ones before: **1 pair, then 2, then 3**.',
              'Dans l’attention, chaque token se compare à lui-même et à ceux d’avant : **1 couple, puis 2, puis 3**.',
            ),
          },
          {
            say: t(
              'A pair costs 16 FLOP to compare Q and K, and 16 to mix V. That is **one tile** again.',
              'Un couple coûte 16 FLOP pour comparer Q et K, et 16 pour mélanger V. C’est encore **une case**.',
            ),
          },
          {
            shot: wide,
            say: t(
              'Ten more tokens add ten rows to the matrices. Their cost **doubles**: 25,600 FLOP.',
              'Dix tokens de plus ajoutent dix rangées aux matrices. Leur coût **double** : 25 600 FLOP.',
            ),
          },
          {
            say: t(
              'But each new token also looks at the ten old ones. From 55 to 210 pairs, the triangle becomes **3.8 times** as large.',
              'Mais chaque nouveau token regarde aussi les dix anciens. De 55 à 210 couples, le triangle devient **3,8 fois** plus grand.',
            ),
          },
        ],
      },
    ],
    explore: [2, 3, 1],
    hint: t(
      'Go to 80 tokens. Predict first which shape will cover the larger area.',
      'Passe à 80 tokens. Prédis d’abord quelle forme couvrira la plus grande surface.',
    ),
    buttons: [
      ...[
        [10, 1, t('The rectangle has 400 tiles and the triangle 55. The matrices do most of the work.', 'Le rectangle a 400 cases et le triangle 55. Les matrices font l’essentiel du travail.')],
        [20, 1, t('Twice as many tokens. The rectangle doubles, the triangle becomes 3.8 times as large.', 'Deux fois plus de tokens. Le rectangle double, le triangle devient 3,8 fois plus grand.')],
        [80, 0.25, t('From 10 to 80 tokens, the rectangle becomes 8 times as large and the triangle 59 times. The triangle now costs more.', 'De 10 à 80 tokens, le rectangle devient 8 fois plus grand et le triangle 59 fois. Le triangle coûte maintenant le plus cher.')],
      ].map(([count, scale, message]) => ({
        label: `${count} tokens`,
        on: () => tokens.target === count,
        run() {
          kit.goto(2, 3)
          tokens.to(count)
          zoom.to(scale)
          future.to(0)
          kit.say(message)
        },
      })),
      {
        label: t('Also compute future pairs', 'Calculer aussi le futur'),
        on: () => future.target === 1,
        run() {
          kit.goto(2, 3)
          future.to(future.target ? 0 : 1)
          const T = tokens.target
          kit.say(
            future.target
              ? t(
                  `The red pairs are forbidden, so their work is wasted: ${n(T * T * 32)} FLOP instead of ${n(T * (T + 1) * 16)}, almost double.`,
                  `Les couples rouges sont interdits, leur calcul est perdu : ${n(T * T * 32)} FLOP au lieu de ${n(T * (T + 1) * 16)}, presque le double.`,
                )
              : t('The software skips the forbidden pairs. Only the triangle is left.', 'Le logiciel saute les couples interdits. Il ne reste que le triangle.'),
          )
        },
      },
    ],
    reset() {
      tokens.set(20)
      zoom.set(1)
      future.set(0)
    },
    update(k) {
      // The learner's settings act on the last picture only. The lesson itself always reads 10, then 20 tokens.
      const free = k(2, 3, 0.9, 1)
      const T = mix(20, tokens.value, free)
      const scale = mix(1, zoom.value, free)
      const extra = future.value * free
      const far = (1 - scale) / 0.75
      const swell = 1 + (0.03 / (W - 0.03)) * far
      sheet.size(scale).place(mix(0, -1.5, far), 0, BACK)

      // ---- Step 1: one row of numbers goes through the gate.
      const leave = 1 - k(1, 0, 0, 0.12)
      const send = k(0, 0, 0.3, 0.75)
      const useA = k(0, 1, 0.15, 0.7)
      const useB = k(0, 2, 0.12, 0.42)
      const squash = k(0, 2, 0.55, 0.8)
      const meet = k(0, 3, 0.2, 0.5)
      const times = k(0, 3, 0.45, 0.62)
      const shift = k(0, 4, 0.1, 0.35)
      const useC = k(0, 4, 0.32, 0.65)
      input.forEach((value, i) => {
        const home = 0.1 + (i - 3.5) * D * big
        stand(source, i, value, -6.9, home)
        for (const m of [0, 1]) stand(copies, i + 8 * m, value, mix(-6.9, -5.1, send), mix(home, rowZ(m, i), send))
      })
      source.fade(leave)
      copies.fade(leave * k(0, 0, 0.26, 0.32))
      const lift = 1.24 * k(0, 2, 0.05, 0.15) * (1 - k(0, 2, 0.76, 0.92))
      const closing = k(0, 3, 0.55, 0.62)
      for (let i = 0; i < 16; i++) {
        const gain = mix(control[i], silu(control[i]), squash)
        const first = content[i] * stagger(useA, i, 16, 0.75)
        const second = gain * stagger(useB, i, 16, 0.75)
        const product = content[i] * silu(control[i])
        const x = colX(0, i) + 5.6 * shift
        stand(upper, i, mix(first, product, times), x, mix(ZU, ZM, meet), 0, times > 0.5 && product < 0 ? { color: c.deep, amount: 0.6 } : {})
        // A squashed number goes dark: this gate is closed.
        stand(lower, i, second, x, mix(ZL, ZM + 0.24, meet), lift, control[i] < 0 ? { color: c.deep, amount: 0.6 * squash } : {})
      }
      upper.fade(leave)
      lower.fade(leave * (1 - closing))
      rail.place(-2.6, Math.max(lift, 0.03), ZL).fade(k(0, 2, 0.03, 0.1) * (1 - k(0, 3, 0.1, 0.2)))
      result.forEach((value, i) => stand(output, i, value * stagger(useC, i, 8, 0.6), 5.55, rowZ(2, i)))
      output.fade(leave)
      guest.fade(leave)
      upperName.fade(k(0, 1, 0.5, 0.65) * (1 - k(0, 3, 0.4, 0.5)))
      lowerName.fade(k(0, 2, 0.15, 0.3) * (1 - k(0, 3, 0.4, 0.5)))
      ;[OPEN, SHUT].forEach((col, j) => {
        const gain = mix(control[col], silu(control[col]), squash)
        const gone = 1 - k(0, 3, 0.3, 0.42)
        upperTags[j].write(n(content[col])).place(colX(0, col), content[col] * UNIT + 0.05, ZU).fade(k(0, 1, 0.65, 0.78) * gone)
        lowerTags[j]
          .write(n(gain, squash > 0 && squash < 1 ? 1 : 2), squash >= 1 ? c.compute : c.text)
          .place(colX(0, col), lift + gain * UNIT + (j ? -0.06 : 0.05), ZL + (j ? 0.15 : 0))
          .fade(k(0, 2, 0.38, 0.48) * gone)
      })
      const told = k(0, 3, 0.64, 0.76) * (1 - k(0, 4, 0, 0.1))
      opened.fade(told)
      closed.fade(told)
      sizes.forEach((label, m) => label.fade(k(0, 4, 0.6 + m * 0.05, 0.7 + m * 0.05) * leave))
      swiglu.fade(k(0, 4, 0.76, 0.88) * leave)

      // ---- Step 2: the weights pack into a slab, then each column becomes one tile.
      const gather = k(1, 2, 0.15, 0.7)
      const wave = k.raw(1, 1, 0.15, 0.8)
      const sweep = [useA, useB, useC]
      const recap = 1 - k(0, 4, 0.6, 0.7)
      const quiet = [k(0, 2, 0, 0.1) * recap, Math.max(k(0, 1, 0, 0.1) - k(0, 2, 0, 0.1), k(0, 3, 0, 0.1) * recap), 1 - shift]
      const shown = (i) => {
        if (i === 0) return 1
        if (i < 10) return stagger(k(1, 3, 0.12, 0.8), i - 1, 9, 0.6)
        return stagger(k(2, 2, 0.2, 0.75), i - 10, 10, 0.6) * clamp(T - i)
      }
      for (let r = 0; r < 20; r++) {
        const here = shown(r)
        for (let col = 0; col < 40; col++) {
          // A column of 16 weights closes into one tile, starting next to the token.
          const shrink = stagger(gather, 39 - col, 40, 0.75)
          // Later rows leave from the last row already there.
          const slide = -(r > 9 && k.step > 1 ? r - 9 : r) * D * shrink * (1 - here)
          const i = weights.index(col, r)
          const state = { offset: [0, 0, slide], scale: r > 0 && shrink > 0.98 && here < 0.002 ? 0 : 1 }
          if (r > 15 && here < 0.002) state.scale = 0
          else if (r < 16 && col < 24) {
            const m = Math.floor(col / 8)
            const line = 7 - (col % 8)
            const pack = k(1, 0, 0.06 + m * 0.03, 0.46 + m * 0.03)
            if (pack < 1) {
              // The whole matrix makes a quarter turn on its way to the slab.
              const p = weights.homes[i]
              const u = (r - 7.5) * mix(W * big, D, pack)
              const v = (line - 3.5) * mix(D * big, W, pack)
              const [cos, sin] = [Math.cos((pack * Math.PI) / 2), Math.sin((pack * Math.PI) / 2)]
              state.offset = [
                mix(places[m][0], LEFT + (8 * m + 4) * W, pack) + u * cos - v * sin + 2.6 - p.x,
                0.02 + (2.4 + 1.6 * m) * pack * (1 - pack),
                mix(places[m][1], BACK + 8 * D, pack) + u * sin + v * cos - p.z,
              ]
              state.scale = mix(big, 1, pack)
            }
            // A light runs over the matrix while it multiplies.
            const lit = k.step === 0 ? clamp(1 - Math.abs(sweep[m] * 23 - 3.5 - r) / 2.5) : 0
            if (lit > 0) Object.assign(state, { color: pale, amount: lit * 0.8 })
            else if (k.step === 0) Object.assign(state, { color: c.deep, amount: 0.6 * quiet[m] })
          } else if (r < 16) {
            const q = (r > 7 ? 2 : 0) + (col > 31 ? 1 : 0)
            const land = k(1, 0, 0.46 + q * 0.05, 0.64 + q * 0.05)
            if (land < 1) {
              state.offset = [0, 2.2 * (1 - land), 0]
              state.scale = clamp(land * 5)
            }
          }
          if (k.on(1, 1)) {
            const lit = clamp(1 - Math.abs(wave * 46 - 3 - (39 - col)) / 3)
            if (lit > 0) Object.assign(state, { color: pale, amount: lit * 0.85 })
          }
          if (r > 9 && k.since(2, 2)) Object.assign(state, { color: pale, amount: 0.38 })
          state.scale *= swell
          weights.set(i, state)
        }
      }
      letters.forEach((letter, q) => letter.fade(k(1, 0, 0.58 + q * 0.06, 0.66 + q * 0.06) * (1 - k(1, 1, 0.02, 0.12))))
      once.fade(k(1, 1, 0.2, 0.32) * (1 - k(1, 2, 0, 0.1)))
      unit.fade(k(1, 2, 0.58, 0.7) * (1 - k(1, 3, 0, 0.1)))
      const read = clamp((wave * 46 - 3) / 40)
      const filled = Array.from({ length: 10 }, (_, i) => shown(i) > 0.6).filter(Boolean).length
      const wideShot = k(2, 2, 0, 0.12)
      const count = Math.round(mix(10, T, k(2, 2, 0.24, 0.78)))
      if (k.step < 2) {
        if (k.on(1, 0)) work.write(t('384 + 256 = 640 weights', '384 + 256 = 640 poids'))
        else if (k.on(1, 1)) work.write(`${Math.round(read * 40) * 16} × 2 = ${n(Math.round(read * 40) * 32)} FLOP`)
        else if (k.on(1, 2) && gather > 0.99) work.write(`40 × 32 = ${n(1280)} FLOP`)
        else if (k.on(1, 2)) work.write(`640 × 2 = ${n(1280)} FLOP`)
        else work.write(`${filled} × ${n(1280)} = ${n(filled * 1280)} FLOP`)
      } else {
        const total = count * 1280
        work.write(`matrices\n${n(12800)}${total > 12800 ? ` → ${n(total)}` : ''} FLOP`)
      }
      work.place(mix(-2.6, -3.4, far), 0.1, BACK - 0.2).fade(k(1, 0, 0.8, 0.9))

      // ---- Tokens.
      const asking = k.raw(2, 0, 0.12, 0.85) * 10
      tiles.forEach((block, i) => {
        block.fade(i === 0 ? k(1, 1, 0.02, 0.12) : clamp(shown(i) * 3))
        if (k.on(1, 1) || k.on(1, 2)) block.tone(c.value, i ? 0 : 1)
        if (k.on(2, 0) && asking > 0 && asking < 10 && i <= asking) block.tone(c.value, i === Math.floor(asking) ? 1 : 0.4)
        if (k.on(2, 1) && (i === PI || i === PJ)) block.tone(c.value, bump(k.raw(2, 1, 0.1, 0.7), 0.15))
        // Seen from far away the words cannot be read, so they step back.
        block.dim(0.5 * wideShot)
      })
      length.write(`${count} tokens`)
      length.place(mix(2.05, -0.99, far), 0.1, BACK + mix(10, T, k(2, 2, 0.24, 0.78)) * D * scale + 0.14)
      length.fade(wideShot)

      // ---- Step 3: pairs. A row has one tile per token already read.
      const lifted = bump(k.raw(2, 1, 0.12, 0.62), 0.25)
      const square = k(2, 3, 0.12, 0.42)
      const corner = k(2, 3, 0.48, 0.72)
      let landed = 0
      pairOf.forEach(([i, j], index) => {
        const grown = i < 10 ? clamp((asking - i) * (i + 1.5) - j) : (j < 10 ? stagger(square, i - 10, 10, 0.6) : stagger(corner, i - 10, 10, 0.6)) * clamp(T - i)
        const s = k.step > 2 || k.since(2, 1) ? (i < 10 ? 1 : grown) : grown
        if (s > 0.6) landed++
        const state = {
          scale: s > 0.01 ? s : 0,
          offset: [PAIRS + (j + 0.5) * W - pairs.homes[index].x, 0.5 * (1 - ease(s)), row(i)],
        }
        if (k.on(2, 1)) {
          if (i === PI && j === PJ) {
            state.offset[1] += 0.45 * lifted
            state.scale = 1 + 0.5 * lifted
          } else Object.assign(state, { color: c.deep, amount: 0.55 * lifted })
        }
        if (i > 9 && j < 10) Object.assign(state, { color: '#fff1dc', amount: 0.55 })
        state.scale *= swell
        pairs.set(index, state)
      })
      pairs.fade(k.since(2) ? 1 : 0)
      counts.forEach((label, i) => label.fade((k.since(2, 1) ? 1 : clamp((asking - i - 0.8) * 5)) * (1 - k(2, 2, 0, 0.08))))
      pairCost.fade(k(2, 1, 0.25, 0.36) * (1 - k(2, 1, 0.62, 0.7)))
      const useful = (T * (T + 1)) / 2
      const all = mix(useful, T * T, extra)
      const wasting = extra > 0.5
      if (k.on(2, 0)) pairWork.fade(k(2, 0, 0.84, 0.92))
      else if (k.on(2, 1) && k.k < 0.66) pairWork.fade(1)
      else if (k.on(2, 1)) pairWork.write(`55 × 32 = ${n(1760)} FLOP`)
      else if (k.step === 2) {
        // Ten tokens are the reference. With the future pairs, the useful triangle becomes the reference.
        const [from, to] = [wasting ? useful : 55, free > 0 ? all : landed].map(Math.round)
        const change = (scale) => n(from * scale) + (to > from ? ` → ${n(to * scale)}` : '')
        pairWork.write(`${t('pairs: ', 'couples : ')}${change(1)}\n${change(32)} FLOP`, wasting ? c.alert : c.value)
      } else pairWork.fade(0)
      pairWork.place(mix(mix(PAIRS + 1.1, PAIRS + 2, wideShot), 2.7, far), 0.1, BACK - 0.2)

      const twenty = 1 - clamp(Math.abs(T - 20) / 3)
      parts.forEach((label, i) => label.fade([k(2, 3, 0, 0.12), k(2, 3, 0.4, 0.5), k(2, 3, 0.7, 0.78)][i] * twenty))
      const more = clamp((T - 10) / 2)
      ratios[0]
        .write(`×${n(Math.round(T) / 10, 0)}`)
        .place(mix(-2.6, -2.15, far), 0.2, mix(0, -0.2, far))
        .fade(k(2, 2, 0.8, 0.9) * more)
      ratios[1]
        .write(`×${n(wasting ? all / useful : all / 55, all / 55 < 10 || wasting ? 1 : 0)}`, wasting ? '#ffd3d8' : c.value)
        .place(mix(PAIRS + 3.1, 2.3, far), 0.2, -1.9)
        .fade(k(2, 3, 0.8, 0.9) * Math.max(more, extra))

      // ---- Beyond 20 tokens, and the pairs a mask forbids.
      for (let r = 0; r < 60; r++) {
        const on = clamp(T - 20 - r)
        const seen = on > 0.01 ? 1 : 0
        moreWeights.set(r, { scale: seen, stretch: on })
        moreTiles.set(r, { scale: seen, stretch: on })
        morePairs.set(r, { scale: seen, stretch: (on * (21 + r)) / 80 })
      }
      const long = T > 20.01 ? 1 : 0
      for (const item of [moreWeights, moreTiles, morePairs]) item.fade(long)
      for (let r = 0; r < 80; r++) {
        const span = Math.max(0, T - r - 1) * extra
        wasted.set(r, { scale: span > 0.01 && r < T ? 1 : 0, stretch: span / 80, offset: [0, (r + 1) * W, 0] })
      }
      wasted.fade(extra > 0.01 ? 1 : 0)
    },
  }
}

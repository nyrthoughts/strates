// Multiply two matrices: rows of X meet columns of W. The flat drawing then folds into a box whose volume is the work.
export default function scene(kit) {
  const { t, n, colors: c, mix, stagger, bump, clamp } = kit

  // What the learner can change. The page stores these nine numbers: X, W, then the cell of Y under study.
  const start = { X: [2, 1, 0, 3], W: [3, 1, 2, -1], out: 0 }
  let X = [...start.X]
  let W = [...start.W]
  let out = start.out
  let changed = null
  const row = kit.smooth(0)
  const col = kit.smooth(0)
  const flash = kit.smooth(0)
  const extra = kit.smooth(0)
  const many = kit.smooth(16)

  const paren = (v) => (v < 0 ? `(${n(v)})` : n(v))
  const pair = (i) => {
    const r = 2 * Math.floor(i / 2)
    const q = i % 2
    return [
      [X[r], W[q]],
      [X[r + 1], W[q + 2]],
    ]
  }
  const product = ([x, w]) => x * w
  const result = (i) => pair(i).reduce((sum, p) => sum + product(p), 0)
  const spell = ([x, w]) => `${n(x)} × ${paren(w)}`
  // The same product in the little room of a cube. Each number keeps the sign it has in its table.
  const short = ([x, w]) => `${n(x)}×${n(w)}`
  const formula = (i) => `${pair(i).map(spell).join(' + ')} = ${n(result(i))}`

  // ---- The flat drawing: W above Y, X to its left, so a row and a column cross in the cell they produce -------
  const step = 1.1
  const near = 0.7
  const far = near + step
  const hinge = -0.4
  const wx = (q) => near + q * step
  const wy = (i) => far - i * step
  const rowY = (r) => hinge - near - r * step
  const panel = kit.wall({ w: 11, h: 6.9, at: [-1.75, -0.12] })
  const rig = kit.group({})
  const fold = kit.group({ parent: rig, at: [0, hinge, 0] })
  const side = kit.group({ parent: fold })
  const cell = (parent, at, color, pick) =>
    kit.block({ parent, at, size: [0.96, 0.96, 0.36], face: 'front', color, text: '', textSize: 0.56, pick })
  const xs = [0, 1, 2, 3].map((i) =>
    cell(side, [-(near + (1 - (i % 2)) * step), -(near + Math.floor(i / 2) * step), 0.3], c.value, 'x' + i),
  )
  const ws = [0, 1, 2, 3].map((i) => cell(rig, [wx(i % 2), wy(Math.floor(i / 2)), 0.3], c.weight, 'w' + i))
  const ys = [0, 1, 2, 3].map((i) => cell(fold, [wx(i % 2), -(near + Math.floor(i / 2) * step), 0.3], c.compute, 'y' + i))

  // Two short messages. The words that count are chips the learner can count too.
  const wordX = (i) => -5.74 + i * 1.18
  const chips = [
    [t('Urgent', 'Urgent'), t('quick', 'vite'), t('May 3', '3 mai')],
    [t('May 4', '4 mai'), t('May 6', '6 mai'), t('May 9', '9 mai')],
  ].map((words, r) =>
    words.map((text, i) =>
      kit.block({ at: [wordX(i), rowY(r), 0.38], size: [1.08, 0.62, 0.2], face: 'front', text, textSize: 0.3 }),
    ),
  )
  const cards = [0, 1].map((r) => kit.block({ at: [-4.72, rowY(r), 0.2], size: [4.24, 0.92, 0.2], face: 'front', color: c.deep, text: '', textSize: 0.32 }))
  const letters = ['A', 'B'].map((text, r) =>
    kit.label({ at: [-6.52, rowY(r), 0.4], text, style: 'plain', size: 'l' }),
  )
  const messages = kit.label({ at: [-5.1, -3, 0.3], text: 'messages', style: 'plain', size: 's', color: c.muted })
  // Two headings per table, each aligned on its own side, so that they never touch on a small screen.
  const heading = (x, y, i, text) =>
    kit.label({ at: [x + (i ? -0.4 : 0.4), y, 0.3], text, style: 'plain', size: 's', color: c.muted, anchor: i ? 'left' : 'right' })
  const features = [t('urgent', 'urgent'), 'dates']
  const xHeads = features.map((text, i) => heading(-(near + (1 - i) * step), -3, i, text))
  const wSides = features.map((text, i) =>
    kit.label({ at: [2.42, wy(i), 0.3], text, style: 'plain', size: 's', color: c.muted, anchor: 'left' }),
  )
  const wHeads = [t('priority', 'priorité'), t('other', 'autre')].map((text, i) => heading(wx(i), 2.66, i, text))
  const ySides = ['A', 'B'].map((text, r) =>
    kit.label({ at: [2.42, rowY(r), 0.3], text, style: 'plain', color: c.muted, anchor: 'left' }),
  )
  const names = {
    X: kit.label({ at: [-2.95, -3, 0.3], text: 'X', color: c.value, anchor: 'right' }),
    W: kit.label({ at: [2.85, 2.66, 0.3], text: 'W', color: c.weight, anchor: 'left' }),
    Y: kit.label({ at: [near + step / 2, -3, 0.3], text: 'Y', color: c.compute }),
  }

  // A bar of light under the row, another under the column. They cross behind the cell being computed.
  const left = -6.95
  const reach = 9.4
  const across = kit.block({ at: [left + reach / 2, rowY(0), 0.06], size: [1.14, reach, 0.1], turn: [0, 0, -Math.PI / 2], color: c.value, shadow: false })
  const ceiling = 2.42
  const drop = 5.3
  const down = kit.block({ at: [wx(0), ceiling - drop / 2, 0.07], size: [1.14, drop, 0.1], turn: [0, 0, Math.PI], color: c.weight, shadow: false })

  // The calculation, on two lines at the height of the two rows of W.
  const SLOT = { x: -5.75, w: -4.05, p: -2.3 }
  const slot = (x, i, color) =>
    kit.block({ at: [x, wy(i), 0.45], size: [0.86, 0.86, 0.3], face: 'front', color, text: '', textSize: 0.5 })
  const lines = [0, 1].map((i) => ({
    x: slot(SLOT.x, i, c.value),
    w: slot(SLOT.w, i, c.weight),
    p: slot(SLOT.p, i, c.compute),
    times: kit.label({ at: [(SLOT.x + SLOT.w) / 2, wy(i), 0.5], text: '×', style: 'plain', size: 'l' }),
    equals: kit.label({ at: [(SLOT.w + SLOT.p) / 2, wy(i), 0.5], text: '=', style: 'plain', size: 'l' }),
  }))
  const sumAt = [SLOT.p, -0.2, 0.6]
  const sum = kit.label({ at: sumAt, text: '6 + 2 = 8', color: c.compute })
  const carried = kit.token({ at: sumAt, text: '8', size: 'l', color: c.compute })
  const counted = kit.token({ at: [-5, rowY(0), 1], text: '2', size: 'l' })
  // A third row of W, only for the experiment that breaks the product.
  const third = [4, 2].map((value, q) =>
    kit.block({ at: [wx(q), -0.2, 0.34], size: [0.96, 0.5, 0.36], face: 'front', color: c.alert, text: n(value), textSize: 0.36 }),
  )
  const orphan = kit.label({ at: [-3.2, -0.2, 0.6], text: t('no value for 4', 'aucune valeur pour 4'), color: c.alert })

  // ---- The same drawing, folded into a box ------------------------------------------------------------------
  const ground = kit.floor({ w: 12.5, d: 5, y: -0.6, at: [3.6, 1.4] })
  const cubes = [0, 1].flatMap((m) =>
    [0, 1].flatMap((q) =>
      [0, 1].map((i) => ({
        m,
        q,
        i,
        block: kit.block({
          parent: rig,
          at: [wx(q), wy(i) - 0.02, near + m * step + 0.02],
          size: [0.47, 0.47, 0.47],
          face: 'front',
          color: c.compute,
          text: '2×3',
          textSize: 0.2,
        }),
      })),
    ),
  )
  const edge = (points) => kit.path(points, { color: c.value, width: 0.03 })
  const edges = {
    K: [edge([[-0.35, 0.22, 2.55], [-0.35, 2.3, 2.55]]), edge([[2.5, 0.22, 0.3], [2.5, 2.3, 0.3]])],
    N: [edge([[0.22, -0.3, 2.6], [2.28, -0.3, 2.6]])],
    M: [edge([[2.5, -0.3, 0.3], [2.5, -0.3, 2.4]])],
  }
  const big = (at, text, anchor) => kit.label({ at, text, anchor, color: c.value })
  const sizes = {
    K: [big([-0.45, 1.25, 2.55], 'K = 2', 'right'), big([2.62, 1.4, 0.3], 'K = 2', 'left')],
    N: [big([1.05, -0.62, 2.6], 'N = 2 scores', 'top')],
    M: [big([2.62, -0.35, 1.4], 'M = 2 messages', 'left')],
  }
  const shapes = [
    kit.label({ at: [-0.45, 2.5, 1.4], text: 'X : M × K', color: c.value, anchor: 'bottom' }),
    kit.label({ at: [1.5, 2.5, 0.3], text: 'W : K × N', color: c.weight, anchor: 'bottom' }),
  ]
  const floorShape = kit.label({ at: [1.05, -1.18, 2.6], text: 'Y : M × N', color: c.compute, anchor: 'top' })
  const small = kit.label({
    at: [1.05, -1.18, 2.6],
    text: t('4 cells × 2 FMA × 2 = 16 FLOP', '4 cases × 2 FMA × 2 = 16 FLOP'),
    color: c.compute,
    anchor: 'top',
  })

  // ---- A real layer at scale: one little cube stands for 16 × 16 × 16 FMA --------------------------------------
  const unit = 0.25
  const [cols, rows] = [32, 16]
  const slab = kit.cells({
    at: [(cols * unit) / 2, (rows * unit) / 2 - 0.45, 0.4],
    cols,
    rows,
    layers: 2,
    size: [0.215, 0.215, 0.215],
    gap: 0.035,
    plane: 'wall',
    color: c.compute,
  })
  const base = -0.45
  const width = kit.label({ at: [4, base - 0.1, 0.6], text: 'N = 256', color: c.value, anchor: 'top' })
  const height = kit.label({ at: [-0.12, base + 2, 0.4], text: 'K = 128', color: c.value, anchor: 'right' })
  const depth = kit.label({ at: [8.12, base + 0.25, 0.4], text: 'M = 16', color: c.value, anchor: 'left' })
  const bill = kit.label({
    at: [4, base + 4.25, 0.4],
    text: '16 × 256 = 4 096 cases\n4 096 × 128 FMA × 2 = 1 048 576 FLOP',
    color: c.compute,
    anchor: 'bottom',
  })
  const fourfold = kit.label({
    at: [4, base + 3, 0.6],
    text: [t('K and N doubled: ', 'K et N doublés : '), [t('work × 4', 'travail × 4'), c.value]],
  })
  const legend = kit.label({
    at: [4, base - 1.05, 0.6],
    text: t('1 cube = 16 × 16 × 16 FMA', '1 cube = 16 × 16 × 16 FMA'),
    style: 'plain',
    size: 's',
    color: c.muted,
    anchor: 'top',
  })

  const inputs = { on: [cards, letters, xs, xHeads, names.X, messages], yaw: -8, pitch: 7 }
  const board = { on: [cards, letters, xs, ws, ys, wHeads, wSides, xHeads, Object.values(names)], yaw: -7, pitch: 6, pad: 0.04 }
  const box = { on: [[-0.6, -0.5, 0, 2.5, 2.5, 2.6], sizes.K, sizes.N, sizes.M, shapes, floorShape, small], yaw: 30, pitch: 29, pad: 0.03 }
  const layer = { on: [[-0.55, base - 0.72, 0.4, 4.55, base + 3.02, 0.6]], yaw: 38, pitch: 20, pad: 0.03 }
  const wide = { on: [slab, width, height, depth, bill, fourfold, legend], yaw: 27, pitch: 14, pad: 0.04 }

  // A caption that follows the learner's numbers.
  const live = (text, shot) => ({
    shot,
    get say() {
      return text()
    },
  })
  const isDefault = (r) => X[2 * r] === start.X[2 * r] && X[2 * r + 1] === start.X[2 * r + 1]
  const list = (a, b) => `[${n(a)}, ${n(b)}]`
  const content = (r) => {
    const [urgent, dates] = [X[2 * r], X[2 * r + 1]]
    if (urgent < 0 || dates < 0) return 'message'
    return t(`${n(urgent)} urgent, ${n(dates)} date${dates === 1 ? '' : 's'}`, `${n(urgent)} urgent${urgent > 1 ? 's' : ''}, ${n(dates)} date${dates > 1 ? 's' : ''}`)
  }

  function study(i, cells) {
    out = i
    changed = cells
    row.to(Math.floor(i / 2))
    col.to(i % 2)
    extra.to(0)
    many.set(16)
    kit.goto(1, 4)
    flash.set(1)
    flash.to(0)
  }
  const name = (i) => t(`Row ${i < 2 ? 'A' : 'B'}, column ${i % 2 ? 'other' : 'priority'}: `, `Ligne ${i < 2 ? 'A' : 'B'}, colonne ${i % 2 ? 'autre' : 'priorité'} : `)

  return {
    steps: [
      {
        title: t('One row describes one input', 'Une ligne décrit une entrée'),
        beats: [
          live(
            () =>
              isDefault(0)
                ? t(
                    'Message A holds 2 urgent words and 1 date. In the table, it becomes the row **[2, 1]**.',
                    'Le message A contient 2 mots urgents et 1 date. Dans le tableau, il devient la ligne **[2, 1]**.',
                  )
                : t(
                    `Two numbers describe message A. In the table, it is the row **${list(X[0], X[1])}**.`,
                    `Deux nombres décrivent le message A. Dans le tableau, c’est la ligne **${list(X[0], X[1])}**.`,
                  ),
            inputs,
          ),
          live(() =>
            isDefault(1)
              ? t(
                  'Message B has no urgent word and 3 dates: **[0, 3]**. This rectangular table X is a **matrix**.',
                  'Le message B n’a aucun mot urgent et 3 dates : **[0, 3]**. Ce tableau rectangulaire X est une **matrice**.',
                )
              : t(
                  `Message B is the second row, **${list(X[2], X[3])}**. This rectangular table X is a **matrix**.`,
                  `Le message B est la deuxième ligne, **${list(X[2], X[3])}**. Ce tableau rectangulaire X est une **matrice**.`,
                ),
          ),
          live(
            () =>
              t(
                `The layer has its own table: the **weights** W. Read it by columns. ${list(W[0], W[2])} gives a priority score.`,
                `La couche a son propre tableau : les **poids** W. Lis-le par colonnes. ${list(W[0], W[2])} donne un score de priorité.`,
              ),
            board,
          ),
          live(() =>
            t(
              `The second column, ${list(W[1], W[3])}, gives another score. It compares urgent words with dates.`,
              `La deuxième colonne, ${list(W[1], W[3])}, donne un autre score. Il oppose les mots urgents aux dates.`,
            ),
          ),
        ],
      },
      {
        title: t('A row meets a column', 'Une ligne rencontre une colonne'),
        beats: [
          live(() => {
            const [a, b] = pair(0).map((p) => `**${spell(p)} = ${n(product(p))}**`)
            return t(
              `Take row A and the priority column. Multiply first by first, then second by second: ${a} and ${b}.`,
              `Prends la ligne A et la colonne priorité. Multiplie les nombres de même rang : ${a} et ${b}.`,
            )
          }, board),
          live(() => {
            const [a, b] = pair(0).map(product)
            return t(
              `Add them: ${n(a)} + ${paren(b)} = **${n(result(0))}**. This **dot product** goes where the row and the column cross.`,
              `Additionne : ${n(a)} + ${paren(b)} = **${n(result(0))}**. Ce **produit scalaire** va là où la ligne et la colonne se croisent.`,
            )
          }),
          live(() =>
            t(
              `Keep row A and change columns. ${pair(1).map(spell).join(' + ')} = **${n(result(1))}**.`,
              `Garde la ligne A et change de colonne. ${pair(1).map(spell).join(' + ')} = **${n(result(1))}**.`,
            ),
          ),
          live(() =>
            t(
              `Row B meets the same two columns. It gives **${n(result(2))}** and **${n(result(3))}**. The table Y = X × W is complete.`,
              `La ligne B rencontre les deux mêmes colonnes. Elle donne **${n(result(2))}** et **${n(result(3))}**. Le tableau Y = X × W est complet.`,
            ),
          ),
          live(() =>
            t(
              'Each cell needs only its row and its column. Four circuits can compute all four **at the same time**.',
              'Chaque case n’utilise que sa ligne et sa colonne. Quatre circuits peuvent les calculer **en même temps**.',
            ),
          ),
        ],
      },
      {
        title: t('The work is a volume', 'Le travail est un volume'),
        beats: [
          {
            shot: box,
            say: t(
              'Fold the drawing into a box. X and W become two walls of the same height **K**. The floor Y measures **M × N**.',
              'Plie le dessin en boîte. X et W deviennent deux murs de même hauteur **K**. Le sol Y mesure **M × N**.',
            ),
          },
          {
            say: t(
              'Above each cell of Y, stack K cubes. One cube multiplies, then adds. This **FMA** counts as 2 FLOP.',
              'Sur chaque case de Y, empile K cubes. Un cube multiplie, puis additionne. Cette **FMA** compte pour 2 FLOP.',
            ),
          },
          live(
            () =>
              t(
                `A larger layer: ${n(many.target)} rows, K = 128, 256 scores per row. Its box holds **${n(2 * many.target * 256 * 128)} FLOP**.`,
                `Une couche plus grande : ${n(many.target)} lignes, K = 128, 256 scores par ligne. Sa boîte contient **${n(2 * many.target * 256 * 128)} FLOP**.`,
              ),
            layer,
          ),
          {
            shot: wide,
            say: t(
              'Double K and N. The box becomes twice as tall and twice as wide. The work is multiplied by **4**.',
              'Double K et N. La boîte devient deux fois plus haute et deux fois plus large. Le travail est multiplié par **4**.',
            ),
          },
        ],
      },
    ],
    explore: [1, 4, 1],
    hint: t(
      'Click a number of X or W to change it, or a cell of Y to see its calculation. First predict which results will change.',
      'Clique sur un nombre de X ou de W pour le changer, ou sur une case de Y pour voir son calcul. Prédis d’abord quels résultats vont changer.',
    ),
    buttons: [
      {
        label: t('Message A: 4 urgent words', 'Message A : 4 mots urgents'),
        on: () => X[0] === 4,
        run() {
          X[0] = X[0] === 4 ? 2 : 4
          study(0, [0, 1])
          kit.say(
            t(
              `Only row A of Y changes: ${n(result(0))} and ${n(result(1))}. Row B does not use this number.`,
              `Seule la ligne A de Y change : ${n(result(0))} et ${n(result(1))}. La ligne B n’utilise pas ce nombre.`,
            ),
          )
        },
      },
      {
        label: t('Priority ignores urgency', 'Priorité : ignorer l’urgence'),
        on: () => W[0] === 0,
        run() {
          W[0] = W[0] === 0 ? 3 : 0
          study(0, [0, 2])
          kit.say(
            t(
              `The first weight becomes ${n(W[0])}. Only the priority column of Y uses it: ${n(result(0))} and ${n(result(2))}.`,
              `Le premier poids devient ${n(W[0])}. Seule la colonne priorité de Y l’utilise : ${n(result(0))} et ${n(result(2))}.`,
            ),
          )
        },
      },
      {
        label: t('Add a row to W', 'Ajouter une ligne à W'),
        on: () => extra.target === 1,
        run() {
          const add = extra.target === 0
          study(out, null)
          extra.to(add ? 1 : 0)
          kit.say(
            add
              ? t(
                  'W now has 3 rows, but a row of X only has 2 values. The 4 has no partner, so X × W does not exist.',
                  'W a maintenant 3 lignes, mais une ligne de X n’a que 2 valeurs. Le 4 n’a pas de partenaire : X × W n’existe pas.',
                )
              : t(
                  'W has 2 rows again, as many as the values in a row of X. The product exists.',
                  'W a de nouveau 2 lignes, autant que de valeurs dans une ligne de X. Le produit existe.',
                ),
          )
        },
      },
      {
        label: t('Double M only', 'Doubler seulement M'),
        on: () => many.target === 32,
        run() {
          const next = many.target === 32 ? 16 : 32
          extra.to(0)
          kit.goto(2, 2)
          many.to(next)
          kit.say(
            t(
              `${next} rows: the box is ${next === 32 ? 'twice as deep and the work doubles' : 'back to its first depth'}. The weights stay the same: 128 × 256.`,
              `${next} lignes : la boîte ${next === 32 ? 'est deux fois plus profonde et le travail double' : 'retrouve sa première profondeur'}. Les poids restent les mêmes : 128 × 256.`,
            ),
          )
        },
      },
    ],
    pick(key) {
      const i = Number(key[1])
      const r = Math.floor(i / 2)
      const selected = [Math.floor(out / 2), out % 2]
      if (key[0] === 'x') {
        X[i] = X[i] >= 4 ? 0 : X[i] + 1
        study(2 * r + selected[1], [2 * r, 2 * r + 1])
      } else if (key[0] === 'w') {
        W[i] = W[i] >= 4 ? -3 : W[i] + 1
        study(2 * selected[0] + (i % 2), [i % 2, 2 + (i % 2)])
      } else study(i, null)
      kit.say(name(out) + formula(out) + '.')
    },
    edit(values) {
      if (values?.length !== 9 || !values.every(Number.isFinite)) return
      const before = [0, 1, 2, 3].map(result)
      X = values.slice(0, 4)
      W = values.slice(4, 8)
      const moved = [0, 1, 2, 3].filter((i) => result(i) !== before[i])
      study(clamp(Math.round(values[8]), 0, 3), moved.length ? moved : null)
      kit.say(name(out) + formula(out) + '.')
    },
    report: () => ({ sample: [...X, ...W, out] }),
    reset() {
      X = [...start.X]
      W = [...start.W]
      out = start.out
      changed = null
      row.set(0)
      col.set(0)
      flash.set(0)
      extra.set(0)
      many.set(16)
    },
    update(k) {
      const flat = 1 - k(2, 0, 0, 0.14)
      const free = k(1, 4, 0.72, 0.86)
      const wrong = extra.value

      // Step 1. The words that count become numbers in a row of X.
      const count = [
        [k(0, 0, 0.26, 0.44), k(0, 0, 0.64, 0.82)],
        [k(0, 1, 0.22, 0.4), k(0, 1, 0.62, 0.8)],
      ]
      counted.fade(0)
      ;[0, 1].forEach((r) => {
        const kinds = r ? [[], [0, 1, 2]] : [[0, 1], [2]]
        const light = r ? [k(0, 1, 0.08, 0.16), k(0, 1, 0.48, 0.58)] : [k(0, 0, 0.12, 0.22), k(0, 0, 0.5, 0.6)]
        kinds.forEach((members, f) => {
          const known = isDefault(r) ? 1 : 0
          for (const i of members) chips[r][i].tone(c.value, light[f] * 0.95 * known).glow(0.5 * known * bump(k.raw(0, r, f ? 0.48 : 0.1, f ? 0.9 : 0.5), 0.25))
          const u = count[r][f]
          if (k.on(0, r) && u > 0 && u < 1) {
            const from = members.length ? wordX(members.reduce((s, i) => s + i, 0) / members.length) : -4.4
            const goal = -(near + (1 - f) * step)
            counted
              .place(mix(from, goal, u), rowY(r) + 1.6 * u * (1 - u), 1)
              .write(n(X[2 * r + f]))
              .fade(Math.min(1, u * 8, (1 - u) * 8))
          }
          xs[2 * r + f].write(u > 0.96 ? n(X[2 * r + f]) : '').tone(c.base, 1 - k.raw(0, r, f ? 0.79 : r ? 0.37 : 0.41, f ? 0.84 : r ? 0.42 : 0.46))
        })
      })
      // Once counted, the words step back: only X keeps the color of the numbers.
      const rest = k(0, 2, 0, 0.12)
      chips.forEach((words, r) =>
        words.forEach((chip) => {
          chip.fade(isDefault(r) ? flat : 0)
          if (rest > 0) chip.tone(c.value, 0.95 * (1 - rest))
        }),
      )
      cards.forEach((card, r) => card.write(isDefault(r) ? '' : content(r)).fade(flat))
      ;[letters, ySides].flat().forEach((label) => label.fade(flat))
      ;[messages, xHeads, names.X].flat().forEach((label) => label.fade(flat))

      // W arrives one column at a time, because it is read by columns.
      const columns = [k(0, 2, 0.2, 0.5), k(0, 3, 0.12, 0.42)]
      ws.forEach((block, i) => {
        const u = stagger(columns[i % 2], Math.floor(i / 2) ? 0 : 1, 2)
        block.write(n(W[i])).move(0, 1.6 * (1 - u), 0.5 * (1 - u)).fade(u * 3)
      })
      wHeads.forEach((label, q) => label.fade(k(0, q ? 3 : 2, 0.4, 0.55) * flat))
      wSides.forEach((label, i) => label.place(mix(wx(0) + 0.66, 2.42, k(0, 3, 0, 0.16)), wy(i), 0.3).fade(k(0, 2, 0.5, 0.65) * flat))
      names.W.place(mix(wx(0) + 0.66, 2.85, k(0, 3, 0, 0.16)), 2.66, 0.3).fade(k(0, 2, 0.12, 0.24) * flat)
      names.Y.fade(k(1, 0, 0, 0.12) * flat)
      ySides.forEach((label) => label.fade(k(1, 0, 0, 0.12) * flat))

      // Step 2. Which cell is being computed, and how far its calculation has gone.
      const go = (b, a, z) => k(1, b, a, z)
      const jobs = [
        { cell: 0, x: go(0, 0.12, 0.38), w: go(0, 0.42, 0.64), p: [go(0, 0.7, 0.76), go(0, 0.82, 0.88)], s: go(1, 0.12, 0.3), y: go(1, 0.46, 0.7) },
        { cell: 1, x: 1, w: go(2, 0.18, 0.4), p: [go(2, 0.46, 0.5), go(2, 0.53, 0.57)], s: go(2, 0.6, 0.66), y: go(2, 0.7, 0.86) },
        { cell: 2, x: go(3, 0.08, 0.2), w: go(3, 0.2, 0.3), p: [go(3, 0.32, 0.34), go(3, 0.35, 0.37)], s: go(3, 0.38, 0.41), y: go(3, 0.42, 0.5) },
        { cell: 3, x: 1, w: go(3, 0.6, 0.7), p: [go(3, 0.72, 0.74), go(3, 0.75, 0.77)], s: go(3, 0.78, 0.81), y: go(3, 0.82, 0.92) },
        { cell: out, x: free, w: free, p: [free, free], s: free, y: 1, still: true },
      ]
      // [step 2 beat, moment, job]: the old operands leave before the new ones arrive.
      const turns = [[2, 0.1, 1], [3, 0.06, 2], [3, 0.58, 3], [4, 0.1, 4]]
      let job = jobs[0]
      let leave = 0
      let keepRow = false
      for (const [b, at, next] of turns) {
        const gone = k(1, b, at - 0.06, at)
        if (k.raw(1, b, 0, at) >= 1) job = jobs[next]
        else if (gone > 0) {
          leave = gone
          keepRow = jobs[next].x === 1
        }
      }
      const math = flat * k(1, 0, 0, 0.02) * (1 - leave)
      const terms = pair(job.cell)
      const r = Math.floor(job.cell / 2)
      const q = job.cell % 2
      lines.forEach((line, i) => {
        const [x, w] = terms[i]
        const xk = job.still ? 1 : job.x
        const wk = job.still ? 1 : job.w
        const arc = (u) => 1.2 * u * (1 - u)
        const xAlpha = flat * k(1, 0, 0, 0.02) * (keepRow ? 1 : 1 - leave)
        line.x
          .write(n(x))
          .place(mix(-(near + (1 - i) * step), SLOT.x, xk), mix(rowY(r), wy(i), xk), 0.45 + arc(xk))
          .fade(xAlpha * (job.still ? free : Math.min(1, xk * 12)))
        line.w
          .write(n(w))
          .place(mix(wx(q), SLOT.w, wk), wy(i), 0.45 + arc(wk))
          .fade(math * (job.still ? free : Math.min(1, wk * 12)))
        line.times.fade(math * clamp(job.w * 6 - 5))
        line.p.write(n(x * w)).fade(math * job.p[i]).size(0.6 + 0.4 * job.p[i])
        line.equals.fade(math * job.p[i])
      })
      const total = result(job.cell)
      const [a, b] = terms.map(product)
      sum.write(`${n(a)} + ${paren(b)} = ${n(total)}`).fade(math * job.s * (1 - wrong))
      const fly = job.y
      carried
        .write(n(total))
        .place(mix(sumAt[0] + 1.4, wx(q), clamp(fly * 1.7)), mix(sumAt[1], rowY(r), clamp(fly * 2.2 - 1.2)), 0.9)
        .fade(job.still ? 0 : math * Math.min(1, fly * 10, (1 - fly) * 10))

      // The results. In the last beat, the four cells start again together.
      const again = k(1, 4, 0.12, 0.2) * (1 - k(1, 4, 0.56, 0.64))
      ys.forEach((block, i) => {
        const landed = jobs[i].y > 0.94 ? 1 : 0
        const [first, second] = pair(i)
        block
          .write(
            again > 0.5
              ? `${short(first)}\n+${short(second)}`
              : wrong > 0.5
                ? '?'
                : landed
                  ? n(result(i))
                  : '',
          )
          .tone(wrong > 0.02 ? c.alert : c.base, wrong > 0.02 ? wrong : Math.max(1 - k.raw(1, [1, 2, 3, 3][i], [0.68, 0.84, 0.49, 0.9][i], [0.74, 0.9, 0.53, 0.95][i]), 0.75 * again))
          .fade(k(1, 0, 0, 0.12))
        if (k.on(1, 4)) block.move(0, 0, 0.12 * bump(k.raw(1, 4, 0.1, 0.7), 0.2))
        if (changed && k.on(1, 4)) block.dim(changed.includes(i) ? 0 : 0.5 * free)
        block.glow(Math.max(job.still && i === out ? 0.35 * free : 0, changed?.includes(i) ? flash.value : 0))
      })

      // The two bars of light.
      const seen = k.on(1, 3) ? mix(0, 1, k(1, 3, 0, 0.08)) : k.step === 1 && k.beat === 4 ? mix(1, row.value, free) : k.step === 0 ? k(0, 1, 0, 0.12) : k.step === 1 ? 0 : row.value
      const spot =
        k.step === 0
          ? k(0, 3, 0, 0.12)
          : k.on(1, 2)
            ? k(1, 2, 0.02, 0.14)
            : k.on(1, 3)
              ? 1 - k(1, 3, 0, 0.08) + k(1, 3, 0.5, 0.58)
              : k.on(1, 4)
                ? mix(1, col.value, free)
                : k.step === 1
                  ? 0
                  : col.value
      const pause = 1 - bump(k.raw(1, 4, 0.02, 0.84), 0.12)
      const rowEnd = k.step === 0 ? -0.1 : mix(-0.1, wx(spot) + 0.58, k(1, 0, 0.02, 0.12))
      across
        .place(left + reach / 2, rowY(seen), 0.06)
        .stretch((rowEnd - left) / reach)
        .fade(k.step === 0 ? k(0, 0, 0.02, 0.1) * (1 - k(0, 2, 0, 0.1)) : k(1, 0, 0.02, 0.1) * flat * pause)
        .dim(0.35)
      const colEnd = k.step === 0 ? 0.1 : mix(0.1, rowY(seen) - 0.58, k(1, 0, 0.4, 0.5))
      down
        .place(wx(spot), ceiling - drop / 2, 0.07)
        .stretch((ceiling - colEnd) / drop)
        .fade(k.step === 0 ? k(0, 2, 0.5, 0.62) : flat * pause * (k.on(1, 0) ? k(1, 0, 0.38, 0.46) : 1))
        .dim(0.35)
      third.forEach((block) => block.fade(wrong * flat).move(0, 0, 0.6 * (1 - wrong)))
      orphan.fade(wrong * flat)

      // Step 3. Y folds down into a floor, X stands up as a wall.
      const lay = k(2, 0, 0.16, 0.4)
      const rise = k(2, 0, 0.38, 0.62)
      panel.fade(1 - k(2, 0, 0.04, 0.2))
      ground.fade(k(2, 0, 0.1, 0.3))
      fold.move(0, 0.05 * lay, 0).turn((-Math.PI / 2) * lay, 0, 0)
      side.move(-0.5 * rise, 0, 0.35 * rise).turn(0, (Math.PI / 2) * rise, 0)
      // The digits of X turn with the wall, so they stay upright.
      xs.forEach((block) => block.turn(0, 0, (Math.PI / 2) * rise))
      const measured = k(2, 0, 0.64, 0.78)
      const small3 = 1 - k(2, 2, 0, 0.12)
      Object.values(edges).flat().forEach((path) => path.draw(measured).fade(measured * small3))
      Object.values(sizes).flat().forEach((label) => label.fade(measured * small3))
      shapes.forEach((label) => label.fade(k(2, 0, 0.74, 0.88) * small3))
      floorShape.fade(k(2, 0, 0.74, 0.88) * (1 - k(2, 1, 0.6, 0.7)))
      const stack = k(2, 1, 0.12, 0.66)
      ;[...xs, ...ws].forEach((block) => block.dim(0.62 * k(2, 1, 0.08, 0.3)))
      cubes.forEach(({ m, q: across2, i, block }) => {
        const u = stagger(stack, 2 * (2 * m + across2) + (1 - i), 8, 0.55)
        const [x, w] = [X[2 * m + i], W[2 * i + across2]]
        block.write(short([x, w])).move(0, 2.2 * (1 - u), 0).fade(u * 5)
      })
      small.fade(k(2, 1, 0.7, 0.82) * small3)

      // The box shrinks to its real size next to a layer, then the layer grows.
      const shrink = k(2, 2, 0.04, 0.3)
      if (k.step === 2 && k.beat >= 2) rig.size(mix(1, 1 / 32, shrink)).move(0, base * shrink, 0.3 * shrink).fade(1 - k(2, 2, 0.26, 0.34))
      const grown = k(2, 2, 0.24, 0.62)
      const twice = k(2, 3, 0.16, 0.66)
      const layers = many.value / 16
      slab.fade(grown > 0 ? 1 : 0)
      if (grown > 0)
        for (let i = 0; i < slab.count; i++) {
          const x = i % cols
          const y = rows - 1 - (Math.floor(i / cols) % rows)
          const z = Math.floor(i / (cols * rows))
          const first = x < 16 && y < 8
          const u = first
            ? stagger(grown, x + y, 23, 0.8)
            : twice > 0
              ? stagger(twice, Math.max(x - 15, 2 * (y - 7), 0), 17, 0.8)
              : 0
          slab.set(i, {
            scale: u * (z ? clamp(layers - 1) : 1),
            offset: [0, 0, z ? -2 * unit : 0],
            color: first && !z ? c.compute : c.value,
          })
        }
      const shownM = Math.round(many.value)
      const told = k(2, 2, 0.6, 0.72)
      const w2 = mix(1, 2, twice)
      const top = base + 2 * w2
      // The sizes and the total change together, halfway through the growth.
      const [N, K, ink] = twice > 0.5 ? [512, 256, c.value] : [256, 128, c.text]
      const area = shownM * N
      width.write(`N = ${N}`, ink).place(2 * w2, base - 0.1, 0.6).fade(told)
      height.write(`K = ${K}`, ink).place(-0.12, base + w2, 0.4).fade(told)
      depth.write(`M = ${shownM}`, shownM > 24 ? c.value : c.text).place(4 * w2 + 0.12, base + 0.25, 0.4).fade(told)
      bill
        .write(
          `${n(shownM)} × ${N} = ${n(area)} ${t('cells', 'cases')}\n${n(area)} × ${K} FMA × 2 = ${n(2 * area * K)} FLOP`,
          twice > 0.5 || shownM > 24 ? c.value : c.compute,
        )
        .place(2 * w2, top + 0.25, 0.4)
        .fade(k(2, 2, 0.66, 0.8))
      // The same line of text announces the effect of M in the experiment, then the effect of K and N.
      const deeper = clamp(layers - 1) * told * (1 - k(2, 3, 0, 0.14))
      fourfold
        .write(deeper > 0 ? [t('M doubled: ', 'M doublé : '), [t('work × 2', 'travail × 2'), c.value]] : fourfold.initial)
        .place(2 * w2, base + 1.5 * w2, 0.6)
        .fade(deeper > 0 ? deeper : k(2, 3, 0.66, 0.8))
      legend.place(2 * w2, base - mix(0.62, 1.05, twice), 0.6).fade(told)
    },
  }
}

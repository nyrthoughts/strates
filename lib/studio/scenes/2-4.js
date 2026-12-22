// Tiling: a small desk next to the circuits, a distant store, and one little cube for every value that makes the trip.
export default function scene(kit) {
  const { t, n, colors: c, mix, stagger, bump, clamp } = kit

  // The learner chooses the side of the tile, or the width of the output.
  let side = 8
  const reads = kit.smooth(256)
  const wide = kit.smooth(129)

  const ground = kit.floor({ w: 12.4, d: 7.8, y: -0.16, at: [0, 0.3] })

  // ---- Two places with the same arrangement: X on the left, W at the back, Y in the corner ------------------------
  const p = 0.56
  const g = 0.15
  const FAR = -2.35
  const NEAR = 3.45
  const trip = NEAR - FAR
  const deskZ = 0.55
  const alongX = (i) => -(g + (3.5 - i) * p)
  const cross = (i) => g + (i + 0.5) * p
  const plate = (x, text) => ({
    base: kit.block({ at: [x - 0.56, -0.08, deskZ - 0.56], size: [4.1, 0.16, 4.1], color: c.deep }),
    label: kit.label({ at: [x - 0.56, 0.05, deskZ - 3.4], text, color: c.memory, anchor: 'bottom' }),
  })
  const store = plate(FAR, t('distant memory', 'mémoire éloignée'))
  const desk = plate(NEAR, t('next to the circuits', 'près du calcul'))
  const size = [0.48, 0.2, 0.48]
  const gap = p - 0.48
  const strips = (x, color, cols, rows, at, layers = 1) =>
    kit.cells({ at: [x + at[0], 0.12, deskZ + at[1]], cols, rows, layers, size, gap, color })
  const xAt = [alongX(1.5), cross(0.5)]
  const wAt = [cross(0.5), alongX(1.5)]
  // The store keeps its values. A read sends a copy. Its two upper layers appear when K grows.
  const farX = strips(FAR, c.value, 4, 2, xAt, 3)
  const farW = strips(FAR, c.weight, 2, 4, wAt, 3)
  const nearX = strips(NEAR, c.value, 4, 2, xAt)
  const nearW = strips(NEAR, c.weight, 2, 4, wAt)
  const names = [
    kit.label({ at: [FAR + alongX(-0.7), 0.3, deskZ + cross(0.2)], text: 'X', color: c.value, anchor: 'right' }),
    kit.label({ at: [FAR - 0.02, 0.3, deskZ + alongX(0.9)], text: 'W', color: c.weight, anchor: 'right' }),
    kit.label({ at: [NEAR + cross(1.75), 0.3, deskZ + cross(0.5)], text: 'Y', color: c.compute, anchor: 'left' }),
  ]
  // Y: four flat places, and four sums that rise as they fill.
  const spot = (x, i) => [x + cross(i % 2), 0, deskZ + cross(Math.floor(i / 2))]
  const pads = [FAR, NEAR].map((x) =>
    kit.cells({ at: [x + cross(0.5), 0.03, deskZ + cross(0.5)], cols: 2, rows: 2, size: [0.5, 0.06, 0.5], gap: p - 0.5, color: c.base }),
  )
  const tall = 0.7
  const sums = [0, 1, 2, 3].map((i) =>
    kit.block({ at: [spot(NEAR, i)[0], 0.06 + tall / 2, spot(NEAR, i)[2]], size: [0.46, tall, 0.46], color: c.compute, text: '', textSize: 0.3 }),
  )

  // One cube per value read. The total follows the last cube.
  const unit = 0.172
  const start = -4.9
  const rowZ = (r) => 2.45 + 0.84 * r
  const tally = [0, 1].map((r) =>
    kit.cells({ at: [start + 16 * unit, 0.02, rowZ(r)], cols: 32, rows: 1, size: [0.135, 0.3, 0.42], gap: unit - 0.135, color: r ? c.compute : c.alert }),
  )
  const count = (value, r) =>
    r ? t(`${value} reads, shared`, `${value} lectures avec partage`) : t(`${value} reads, no sharing`, `${value} lectures sans partage`)
  const totals = [32, 16].map((value, r) =>
    kit.label({ at: [start + 32 * unit + 0.12, 0.1, rowZ(r)], text: count(value, r), color: r ? c.compute : c.alert, anchor: 'left' }),
  )

  // Step 2: the frame of the tile and its four threads.
  const [cx, cz] = [NEAR + cross(0.5), deskZ + cross(0.5)]
  const frame = kit.group({ at: [cx, 0.1, cz] })
  const half = p + 0.07
  for (const s of [-1, 1]) {
    kit.block({ parent: frame, at: [0, 0, s * half], size: [2 * half + 0.08, 0.2, 0.08], color: c.compute })
    kit.block({ parent: frame, at: [s * half, 0, 0], size: [0.08, 0.2, 2 * half + 0.08], color: c.compute })
  }
  const threads = [0, 1, 2, 3].map((i) => {
    const pawn = kit.group({ at: [cx + (i - 1.5) * 0.44, -0.16, cz + 1.3] })
    kit.block({ parent: pawn, at: [0, 0.17, 0], size: [0.28, 0.34, 0.28], round: true, color: c.compute })
    kit.ball({ parent: pawn, at: [0, 0.46, 0], r: 0.15, color: c.compute })
    return pawn
  })
  const crew = kit.label({ at: [cx - 1.05, 0.1, cz + 1.3], text: t('4 threads', '4 threads'), anchor: 'right', color: c.compute })
  const slices = kit.label({ at: [FAR - 1.35, 0.05, deskZ + 1.68], text: t('K = 12: 3 slices', 'K = 12 : 3 tranches'), anchor: 'top' })

  // ---- Step 3: a 128-column output cut into tiles of 64 × 64. One thin strip per column ------------------------------
  const thin = 0.036
  const tile = 64 * thin
  const seam = 0.2
  const tileX = (i) => (i - 1) * (tile + seam)
  const tileZ = (r) => -0.05 + (r - 0.5) * (tile + seam)
  const trays = [0, 1, 2].flatMap((i) =>
    [0, 1].map((r) => ({ i, r, block: kit.block({ at: [tileX(i), 0.02, tileZ(r)], size: [tile + 0.13, 0.1, tile + 0.13], color: c.metal }) })),
  )
  const sheet = kit.cells({
    at: [0, 0.17, -0.05],
    cols: 192,
    rows: 2,
    size: [thin + 0.004, 0.18, tile],
    gap: -0.004,
    radius: 0.0001,
    color: c.compute,
  })
  const over = [0, 1, 2].map((i) =>
    kit.label({ at: [tileX(i), 0.3, tileZ(0) - tile / 2 - 0.18], text: t('64 columns', '64 colonnes'), anchor: 'bottom' }),
  )
  const beside = [0, 1].map((r) =>
    kit.label({ at: [tileX(0) - tile / 2 + 0.14, 0.3, tileZ(r)], text: t('64 rows', '64 lignes'), anchor: 'left' }),
  )
  const width = kit.label({ at: [0, 0.1, tileZ(1) + tile / 2 + 0.34], text: t('128 columns: 4 full tiles', '128 colonnes : 4 tuiles pleines'), anchor: 'top', size: 'l' })

  // ---- The balance: 8 × 8 cells with K = 16, then one dot per value read ---------------------------------------------
  const s = 0.176
  const [hx, hz] = [-1.95, 0.55]
  const mini = (cols, rows, x, z, color) =>
    kit.cells({ at: [hx + x, 0.09, hz + z], cols, rows, size: [0.145, 0.16, 0.145], gap: s - 0.145, color, radius: 0.02 })
  const bigX = mini(16, 8, -(0.1 + 8 * s), 0.1 + 4 * s, c.value)
  const bigW = mini(8, 16, 0.1 + 4 * s, -(0.1 + 8 * s), c.weight)
  const bigY = mini(8, 8, 0.1 + 4 * s, 0.1 + 4 * s, c.compute)
  const bigNames = [
    kit.label({ at: [hx - 0.1 - 9 * s, 0.2, hz - 0.02], text: t('X: 8 rows of 16', 'X : 8 lignes de 16'), color: c.value, anchor: 'bottom' }),
    kit.label({ at: [hx - 0.05, 0.2, hz - 0.1 - 13 * s], text: t('W: 8 columns\nof 16', 'W : 8 colonnes\nde 16'), color: c.weight, anchor: 'right' }),
  ]
  const kept = kit.label({ at: [hx - 0.7, 0.1, hz + 0.25 + 8 * s], text: t('kept nearby: 256 values', 'à garder tout près : 256 valeurs'), anchor: 'top' })
  const dot = 0.066
  const carpets = [-1.42, 1.42].map((z, r) =>
    kit.cells({ at: [2.85, 0.05, z], cols: 64, rows: 32, size: [0.05, 0.06, 0.05], gap: dot - 0.05, radius: 0.01, color: r ? c.compute : c.alert, shadow: false }),
  )
  const carpetNames = [
    kit.label({ at: [2.85, 0.1, -1.42 - 16 * dot - 0.12], text: t('cell by cell: 2,048 reads', 'case par case : 2 048 lectures'), color: c.alert, anchor: 'bottom' }),
    kit.label({ at: [2.85, 0.1, 1.42 - 16 * dot - 0.1], text: t('64 tiles × 32 = 2,048 reads', '64 tuiles × 32 = 2 048 lectures'), color: c.compute, anchor: 'bottom' }),
  ]
  const eight = kit.token({ at: [3.6, 0.4, 1.42], text: t('8 times fewer', '8 fois moins'), size: 'l', color: c.compute })

  const both = { on: [store.base, desk.base, store.label, desk.label, tally, totals, names], yaw: -5, pitch: 52, pad: 0.03 }
  const work = { on: [store.base, desk.base, store.label, desk.label, names, crew, slices, threads], yaw: 8, pitch: 46, pad: 0.03 }
  const cut = { on: [trays.map((x) => x.block), over, beside, width], yaw: -6, pitch: 55 }
  const balance = { on: [bigX, bigW, bigY, bigNames, kept, carpets, carpetNames], yaw: 0, pitch: 60, pad: 0.03 }

  const full = () => wide.target > 128 + 32
  const need = (v) => 2 * v * 16

  return {
    steps: [
      {
        title: t('Share a small rectangle', 'Partager un petit rectangle'),
        beats: [
          {
            shot: both,
            say: t(
              'To compute one cell of Y, bring one row of X and one column of W closer: 4 + 4 = **8 values** to read.',
              'Pour calculer une case de Y, rapproche une ligne de X et une colonne de W : 4 + 4 = **8 valeurs** à lire.',
            ),
          },
          {
            say: t(
              'If every cell reloads its own data, the four cells read 4 × 8 = **32 values**. Each row and each column travels twice.',
              'Si chaque case recharge ses données, les quatre cases lisent 4 × 8 = **32 valeurs**. Chaque ligne et chaque colonne voyage deux fois.',
            ),
          },
          {
            say: t(
              'Keep two rows and two columns nearby instead. Every value now serves two cells: **16 reads** are enough.',
              'Garde plutôt deux lignes et deux colonnes à portée de main. Chaque valeur sert à deux cases : **16 lectures** suffisent.',
            ),
          },
        ],
      },
      {
        title: t('Keep the sums near the circuits', 'Garder les sommes près des circuits'),
        beats: [
          {
            shot: work,
            say: t(
              'These four cells form a **tile**. A block of threads fills it together and shares a small, fast memory.',
              'Ces quatre cases forment une **tuile**. Un bloc de threads la remplit et partage une petite mémoire rapide.',
            ),
          },
          {
            say: t(
              'Now K = 12. Whole rows no longer fit here, so the block brings them in **slices** of 4 values.',
              'Maintenant, K = 12. Les lignes entières ne tiennent plus ici. Le bloc les apporte par **tranches** de 4 valeurs.',
            ),
          },
          {
            say: t(
              'Each slice adds its share to the four sums, then leaves its place to the next one. These are **partial sums**.',
              'Chaque tranche ajoute sa part aux quatre sommes, puis laisse sa place à la suivante. Ce sont des **sommes partielles**.',
            ),
          },
          {
            say: t(
              'All of K has been covered. The four results leave for distant memory, with **one write per cell**.',
              'K est entièrement parcouru. Les quatre résultats partent vers la mémoire éloignée : **une écriture par case**.',
            ),
          },
        ],
      },
      {
        title: t('One column too many', 'Une colonne de trop'),
        beats: [
          {
            shot: cut,
            say: t(
              'Here a tile always covers 64 × 64 cells. An output of 128 rows and 128 columns fills exactly **4 tiles**.',
              'Ici, une tuile couvre toujours 64 × 64 cases. Une sortie de 128 lignes et 128 colonnes remplit exactement **4 tuiles**.',
            ),
          },
          {
            get say() {
              return full()
                ? t(
                    'With 192 columns, the output fills its **6 tiles** exactly. No place is wasted.',
                    'Avec 192 colonnes, la sortie remplit exactement ses **6 tuiles**. Aucune place n’est perdue.',
                  )
                : t(
                    'Add a single column: 129. It takes **6 tiles**. In the last two, 63 columns out of 64 are useless.',
                    'Ajoute une seule colonne : 129. Il faut **6 tuiles**. Dans les deux dernières, 63 colonnes sur 64 ne servent à rien.',
                  )
            },
          },
          {
            shot: balance,
            say: t(
              'Count the reads for 8 × 8 cells and K = 16. Cell by cell: 2,048. With a single tile: **256**, eight times fewer.',
              'Compte les lectures pour 8 × 8 cases et K = 16. Case par case : 2 048. Avec une seule tuile : **256**, huit fois moins.',
            ),
          },
        ],
      },
    ],
    explore: [2, 2, 1],
    hint: t(
      'Shrink the tile to 4 × 4, then to a single cell. Predict the number of reads, and the room to reserve near the circuits.',
      'Réduis la tuile à 4 × 4, puis à une seule case. Prédis le nombre de lectures, et la place à réserver près du calcul.',
    ),
    buttons: [
      ...[
        [8, t('8 × 8 tile', 'Tuile de 8 × 8')],
        [4, t('4 × 4 tile', 'Tuile de 4 × 4')],
        [1, t('Single-cell tile', 'Tuile d’une case')],
      ].map(([value, label]) => ({
        label,
        on: () => side === value,
        run() {
          side = value
          const tiles = (8 / value) ** 2
          kit.goto(2, 2)
          reads.to(tiles * need(value))
          kit.say(
            value === 8
              ? t(
                  'One tile reads each value once: 256 reads. It must keep all 256 values nearby.',
                  'Une seule tuile lit chaque valeur une fois : 256 lectures. Elle doit garder les 256 valeurs tout près.',
                )
              : value === 1
                ? t(
                    `64 tiles × 32 values = ${n(2048)} reads. Nothing is shared, so the total is the same as cell by cell.`,
                    `64 tuiles × 32 valeurs = ${n(2048)} lectures. Rien n’est partagé : le total est le même que case par case.`,
                  )
                : t(
                  `${tiles} tiles × ${need(value)} values = ${n(tiles * need(value))} reads. Each tile keeps only ${need(value)} values nearby.`,
                  `${tiles} tuiles × ${need(value)} valeurs = ${n(tiles * need(value))} lectures. Chaque tuile ne garde que ${need(value)} valeurs tout près.`,
                ),
          )
        },
      })),
      {
        label: t('Output of 192 columns', 'Sortie de 192 colonnes'),
        on: () => full(),
        run() {
          const next = full() ? 129 : 192
          kit.goto(2, 1)
          wide.to(next)
          kit.say(
            next === 192
              ? t(
                  '63 more columns, and still 6 tiles. They fill the places that 129 columns left empty.',
                  '63 colonnes de plus, et toujours 6 tuiles. Elles occupent les places que 129 colonnes laissaient vides.',
                )
              : t(
                  'Back to 129 columns: 6 tiles, and the last two are almost empty.',
                  'Retour à 129 colonnes : 6 tuiles, et les deux dernières sont presque vides.',
                ),
          )
        },
      },
    ],
    reset() {
      side = 8
      reads.set(256)
      wide.set(129)
    },
    update(k) {
      const stage = 1 - k(2, 0, 0, 0.12)
      const second = k(1, 0, 0, 0.14)
      const first = stage * (1 - second)

      // ---- Trips from the store to the desk. Each one lists its rows, its columns and the cells it can fill.
      const trips = [
        { at: [0, 0], fly: [0.12, 0.38], col: [0.42, 0.66], done: [0.74, 0.86], rows: [0], cols: [0], cells: [0] },
        { at: [0, 1], out: [0.03, 0.09], fly: [0.09, 0.26], done: [0.27, 0.31], rows: [0], cols: [1], cells: [1] },
        { at: [0, 1], out: [0.33, 0.38], fly: [0.38, 0.55], done: [0.56, 0.6], rows: [1], cols: [0], cells: [2] },
        { at: [0, 1], out: [0.62, 0.67], fly: [0.67, 0.84], done: [0.85, 0.89], rows: [1], cols: [1], cells: [3] },
        { at: [0, 2], out: [0.02, 0.12], fly: [0.14, 0.36], col: [0.36, 0.58], done: [0.66, 0.82], rows: [0, 1], cols: [0, 1], cells: [0, 1, 2, 3] },
        { at: [1, 1], out: [0.02, 0.14], fly: [0.6, 0.86], rows: [0, 1], cols: [0, 1], layer: 2 },
        { at: [1, 2], out: [0.3, 0.36], fly: [0.36, 0.5], rows: [0, 1], cols: [0, 1], layer: 1 },
        { at: [1, 2], out: [0.64, 0.7], fly: [0.7, 0.82], rows: [0, 1], cols: [0, 1], layer: 0 },
        { at: [1, 3], out: [0.02, 0.14], fly: [1, 1.01], rows: [], cols: [] },
      ]
      const span = ({ at }, [a, b]) => k(at[0], at[1], a, b)
      let now = trips[0]
      let leave = 0
      for (const next of trips.slice(1)) {
        const gone = span(next, next.out)
        if (gone >= 1) {
          now = next
          leave = 0
        } else if (gone > 0) leave = gone
      }
      const flown = span(now, now.fly)
      const flownCol = now.col ? span(now, now.col) : flown
      const carry = (cells, i, member, u) => {
        const seen = member && u > 0 && stage > 0
        cells.set(i, {
          offset: [-trip * (1 - u), 1.2 * u * (1 - u) + 0.42 * (1 - u) * (now.layer ?? 0) * 0.5, 0],
          scale: seen ? Math.min(1, u * 14) * (1 - 0.95 * leave) : 0,
          color: c.alert,
          amount: k.step === 0 ? leave : 0,
        })
      }
      for (let i = 0; i < 8; i++) {
        carry(nearX, i, now.rows.includes(Math.floor(i / 4)), flown)
        carry(nearW, i, now.cols.includes(i % 2), flownCol)
      }
      nearX.fade(stage)
      nearW.fade(stage)

      // The store. Two more layers land when K grows to 12, then each slice in turn lights up as it is copied.
      const pile = [0, k(1, 1, 0.14, 0.32), k(1, 1, 0.28, 0.46)]
      for (const [cells, axis] of [[farX, 'x'], [farW, 'w']])
        for (let i = 0; i < cells.count; i++) {
          const layer = Math.floor(i / 8)
          const j = i % 8
          const u = layer ? pile[layer] : 1
          const copying =
            k.step === 0 && layer === 0 && (axis === 'x' ? now.rows.includes(Math.floor(j / 4)) : now.cols.includes(j % 2))
              ? bump(axis === 'x' ? flown : flownCol, 0.4)
              : 0
          const used = k.step === 1 && k.beat >= 2 ? [k(1, 2, 0.7, 0.8), k(1, 2, 0.36, 0.46), k(1, 1, 0.6, 0.7)][layer] : k.step === 1 && layer === 2 ? k(1, 1, 0.6, 0.7) : 0
          cells.set(i, { offset: [0, 1.4 * (1 - u) + 0.12 * copying, 0], scale: u > 0 ? Math.min(1, u * 5) : 0, color: c.base, amount: 0.86 * used })
        }
      farX.fade(stage)
      farW.fade(stage)
      ;[store.base, desk.base, store.label, ...names].forEach((item) => item.fade(stage))
      desk.label.write(k(1, 0, 0.4, 0.5) > 0.5 ? t('shared memory', 'mémoire partagée') : desk.label.initial).fade(stage)
      pads.forEach((pad) => pad.fade(stage))

      // The four sums.
      const filled = [0, 1, 2, 3].map((i) => {
        const solo = trips.slice(0, 4).find((x) => x.cells.includes(i))
        const again = 1 - k(0, 2, 0.02, 0.12)
        return k.step === 0 ? Math.max(span(solo, solo.done) * again, span(trips[4], trips[4].done)) : 0
      })
      const clear = 1 - k(1, 1, 0.02, 0.14)
      const parts = [k(1, 2, 0.1, 0.26), k(1, 2, 0.52, 0.62), k(1, 2, 0.83, 0.92)]
      const total = parts[0] + parts[1] + parts[2]
      const home = k(1, 3, 0.18, 0.66)
      sums.forEach((block, i) => {
        const low = 0.3
        const level = k.step === 0 ? low * filled[i] : k.since(1, 2) ? total / 3 : low * clear
        const u = stagger(home, i, 4, 0.7)
        block
          .stretch(Math.max(level, 0.02))
          .fade(level > 0.01 ? stage : 0)
          .move(-trip * u, 1.1 * 4 * u * (1 - u), 0)
          .write(k.since(1, 2) && total > 0.3 ? `${Math.max(1, Math.floor(total + 0.02))}/3` : '')
          .glow(k.on(1, 2) ? 0.6 * Math.max(...[[0.08, 0.3], [0.5, 0.66], [0.8, 0.96]].map(([a, b]) => bump(k.raw(1, 2, a, b), 0.3))) : 0)
      })

      // The counters: a cube lands each time a value does.
      const landed = [
        k(0, 0, 0.32, 0.4) * 4 + k(0, 0, 0.6, 0.68) * 4 + [1, 2, 3].reduce((sum, i) => sum + 8 * span(trips[i], [trips[i].fly[1] - 0.05, trips[i].fly[1] + 0.02]), 0),
        8 * k(0, 2, 0.3, 0.38) + 8 * k(0, 2, 0.52, 0.6),
      ]
      tally.forEach((cells, r) => {
        for (let i = 0; i < 32; i++) {
          const u = clamp(landed[r] - i)
          cells.set(i, { scale: u, offset: [0, 0.5 * (1 - u), 0] })
        }
        cells.fade(first)
        const shown = Math.round(landed[r])
        totals[r]
          .write(count(shown, r))
          .move((landed[r] - 32) * unit)
          .fade(first * clamp(landed[r]))
      })

      // Step 2: the tile and its threads.
      frame.fade(stage * k(1, 0, 0.12, 0.3)).move(0, 0.8 * (1 - k(1, 0, 0.12, 0.4)), 0)
      const working = k.on(1, 2) ? Math.max(...[[0.08, 0.3], [0.5, 0.66], [0.8, 0.96]].map(([a, b]) => bump(k.raw(1, 2, a, b), 0.3))) : 0
      threads.forEach((thread, i) => {
        const u = stagger(k(1, 0, 0.42, 0.82), i, 4)
        thread.move(0, 1.2 * (1 - u) + 0.16 * working * Math.abs(Math.sin(k.raw(1, 2) * 45 + i * 0.8)), 0).fade(u * 3 * stage * (1 - k(1, 3, 0.7, 0.85)))
      })
      crew.fade(stage * k(1, 0, 0.8, 0.9) * (1 - k(1, 3, 0.7, 0.85)))
      slices.fade(stage * k(1, 1, 0.44, 0.56))

      // ---- Step 3: trays, columns, and the third band.
      const table = k(2, 0, 0.08, 0.18) * (1 - k(2, 2, 0, 0.1))
      const open = k(2, 0, 0.3, 0.6)
      const extra = k(2, 1, 0.12, 0.34)
      const late = k(2, 1, 0.38, 0.62)
      const empty = k(2, 1, 0.62, 0.76)
      const shownWide = wide.value
      trays.forEach(({ i, r, block }) => {
        const u = i < 2 ? stagger(k(2, 0, 0.14, 0.56), i + 2 * r, 4, 0.7) : late
        block
          .move(i < 2 ? 0 : 0.7 * (1 - u), 0, i < 2 ? 3 * (1 - u) : 0)
          .tone(c.alert, i < 2 ? 0 : 0.85 * empty * clamp((192 - shownWide) / 30))
          .fade(table * u * (i < 2 ? 4 : 1.2))
      })
      sheet.fade(table)
      if (table > 0)
        for (let j = 0; j < sheet.count; j++) {
          const column = j % 192
          const r = Math.floor(j / 192)
          const band = Math.floor(column / 64)
          const useful = column < Math.round(shownWide)
          const added = column >= 128
          const x = (band - 1) * seam * open + (band === 2 ? 0 : 0.0001)
          sheet.set(j, {
            offset: [x, (added && column === 128 ? 1.6 * (1 - extra) : 0) + 0.25 * (1 - open), (r ? 0.5 : -0.5) * seam * open],
            scale: added ? (column === 128 ? extra : useful ? empty : 0) : 1,
            stretch: column === 128 ? mix(2.6, 1, clamp((shownWide - 129) / 20)) : 1,
            color: c.value,
            amount: added ? 1 - clamp((shownWide - 180) / 12) : 0,
          })
        }
      const extraColumns = Math.round(shownWide) - 128
      over.forEach((label, i) =>
        label
          .write(i < 2 || extraColumns === 64 ? label.initial : t(`${extraColumns} of 64 used`, `${extraColumns} utile${extraColumns > 1 ? 's' : ''} sur 64`), i < 2 || extraColumns === 64 ? c.text : c.alert)
          .fade(table * (i < 2 ? k(2, 0, 0.6, 0.72) : k(2, 1, 0.7, 0.82))),
      )
      const grew = k(2, 1, 0.3, 0.34) > 0.5
      const six = k(2, 1, 0.66, 0.7) > 0.5
      const columns = 128 + (grew ? extraColumns : 0)
      width
        .write(
          columns === 128
            ? t('128 columns: 4 full tiles', '128 colonnes : 4 tuiles pleines')
            : t(`${columns} columns`, `${columns} colonnes`) + (six ? t(': 6 tiles', ' : 6 tuiles') + (columns === 192 ? t(', all full', ' pleines') : '') : ''),
        )
        .move(mix(tileX(0) / 2, 0, late))
        .fade(table * k(2, 0, 0.68, 0.8))
      beside.forEach((label) => label.fade(table * k(2, 0, 0.6, 0.72)))

      // ---- The balance.
      const scale = k(2, 2, 0.04, 0.16)
      const shareIt = k(2, 2, 0.5, 0.58)
      const v = shareIt > 0.5 ? side : 1
      ;[bigX, bigW, bigY].forEach((cells) => cells.fade(scale))
      if (scale > 0) {
        for (let i = 0; i < 128; i++) {
          bigX.set(i, { color: c.deep, amount: Math.floor(i / 16) < v ? 0 : 0.72 })
          bigW.set(i, { color: c.deep, amount: i % 8 < v ? 0 : 0.72 })
        }
        for (let i = 0; i < 64; i++) {
          const [x, z] = [i % 8, Math.floor(i / 8)]
          const active = x < v && z < v
          bigY.set(i, {
            color: active ? c.compute : c.deep,
            amount: active ? 1 : (Math.floor(x / v) + Math.floor(z / v)) % 2 ? 0.55 : 0.75,
            offset: [0, active ? 0.08 : 0, 0],
          })
        }
      }
      bigNames.forEach((label) => label.fade(scale))
      kept
        .write(t(`kept nearby: ${need(v)} values`, `à garder tout près : ${need(v)} valeurs`))
        .fade(k(2, 2, 0.14, 0.22))
      const poured = [2048 * k(2, 2, 0.18, 0.44), reads.value * k(2, 2, 0.58, 0.74)]
      carpets.forEach((cells, r) => {
        cells.fade(poured[r] > 0 ? scale : 0)
        if (poured[r] > 0)
          for (let i = 0; i < 2048; i++) {
            const order = (i % 64) * 32 + Math.floor(i / 64)
            cells.set(i, { scale: order < poured[r] ? 1 : 0 })
          }
      })
      const tiles = (8 / side) ** 2
      carpetNames[0].fade(k(2, 2, 0.16, 0.24))
      carpetNames[1]
        .write(
          t(
            `${tiles} ${tiles > 1 ? 'tiles' : 'tile'} × ${need(side)} = ${n(tiles * need(side))} reads`,
            `${tiles} ${tiles > 1 ? 'tuiles' : 'tuile'} × ${need(side)} = ${n(tiles * need(side))} lectures`,
          ),
        )
        .fade(k(2, 2, 0.56, 0.64))
      eight.write(side === 1 ? t('no saving', 'aucun gain') : t(`${side} times fewer`, `${side} fois moins`)).fade(side === 1 ? 0 : k(2, 2, 0.78, 0.88))
      ground.fade(1)
    },
  }
}

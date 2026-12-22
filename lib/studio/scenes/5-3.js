// Memory of one training step: 2 + 2 + 4 + 8 = 16 bytes per weight, stacked under the 80 GB limit of one GPU.
export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, ease, stagger, bump } = kit
  const go = (v) => n(v, 0) + t(' GB', ' Go')
  const G = -4.4 // ground
  const GB = 0.04 // height of 1 GB in the columns
  // The learner can keep more or fewer activations, drop the precise copy, or share the states between two GPUs.
  const kept = kit.smooth(10)
  const copy = kit.smooth(1)
  const gpus = kit.smooth(1)

  // ---- The history of one weight: six gradients, their moving average, the average of their squares.
  const history = kit.group()
  const g = [4, -2, 5, -1, 4, -3]
  const m = [2]
  const v = [12]
  g.forEach((x, i) => {
    m.push(0.9 * m[i] + 0.1 * x)
    v.push(0.999 * v[i] + 0.001 * x * x)
  })
  const zero = 3.95
  const low = 1.15
  const BX = g.map((_, i) => -7.5 + i * 0.88)
  const from = -8.2
  const to = -2.65
  const reach = BX.map((x) => (x - from) / (to - from))
  const paper = kit.wall({ parent: history, w: 9, h: 5.7, at: [-4.2, 3.25], z: -0.35 })
  const rule = (y) => kit.path([[from, y, 0], [to, y, 0]], { parent: history, color: c.muted, width: 0.018 })
  const rules = [rule(zero), rule(low)]
  // A negative bar hangs from the zero line, so it is built upside down.
  const bars = g.map((x, i) =>
    kit.block({
      parent: history,
      at: [BX[i], zero + x * 0.1, 0],
      size: [0.56, Math.abs(x) * 0.2, 0.4],
      color: c.value,
      turn: [0, 0, x < 0 ? Math.PI : 0],
    }),
  )
  const barText = g.map((x, i) =>
    kit.label({ parent: history, at: [BX[i], zero + x * 0.2 + (x < 0 ? -0.05 : 0.05), 0.2], anchor: x < 0 ? 'top' : 'bottom', style: 'plain', size: 's', color: c.value, text: n(x) }),
  )
  const squares = g.map((x, i) =>
    kit.block({ parent: history, at: [BX[i], low + x * x * 0.025, 0], size: [0.56, x * x * 0.05, 0.4], color: c.value }),
  )
  const squareText = g.map((x, i) =>
    kit.label({ parent: history, at: [BX[i], low - 0.06, 0.2], anchor: 'top', style: 'plain', size: 's', color: c.value, text: n(x * x) }),
  )
  const names = [
    [5.72, t('gradient at each step', 'gradient à chaque pas')],
    [2.66, t('squared gradient', 'gradient au carré')],
  ].map(([y, text]) => kit.label({ parent: history, at: [-8.4, y, 0], anchor: 'left', style: 'plain', size: 's', color: c.muted, text }))
  const trail = (list, y, k) =>
    kit.path([[from, y + list[0] * k, 0.42], ...BX.map((x, i) => [x, y + list[i + 1] * k, 0.42]), [to, y + list[6] * k, 0.42]], {
      parent: history,
      color: c.memory,
      width: 0.05,
      smooth: true,
      segments: 140,
    })
  const trails = [trail(m, zero, 0.2), trail(v, low, 0.05)]
  const heads = [0, 1].map(() => kit.ball({ parent: history, r: 0.13, color: c.memory }))
  const stores = [
    [zero + 0.3, t('average', 'moyenne')],
    [low + 0.62, t('average\nof squares', 'moyenne\ndes carrés')],
  ].map(([y, text]) => ({
    text,
    box: kit.block({ parent: history, at: [-1.2, y, 0], size: [2.3, 1.4, 0.5], color: c.memory, face: 'front', text: text + '\n0', textSize: 0.33 }),
  }))
  const pieces = [m[6], v[6]].map((x, i) => kit.token({ parent: history, at: [0, 0, 0.9], text: (i ? '√' : '') + n(x, i ? 0 : 2) }))
  const formula = kit.label({
    parent: history,
    at: [-4.15, 3.05, 0.4],
    size: 'l',
    text: [`${n(m[6], 2)} ÷ √12 = `, [n(m[6] / Math.sqrt(v[6]), 2), c.value]],
  })
  const rate = kit.label({ parent: history, at: [-4.75, 2.3, 0.4], style: 'plain', size: 's', color: c.muted, text: t('then × learning rate', 'puis × taux d’apprentissage') })
  const recipe = (i) => [`${n(0.9, 1)} × ${n(m[i])} + ${n(0.1, 1)} × ${g[i] < 0 ? `(${n(g[i])})` : n(g[i])} = `, [n(m[i + 1]), c.memory]]
  const rule90 = kit.label({ parent: history, at: [-4.35, 2.3, 0.3], size: 'l', text: recipe(5) })
  const target = kit.block({ parent: history, at: [-7.35, 3.05, 0], size: [2, 1.2, 0.5], color: c.weight, face: 'front', text: t('weight', 'poids'), textSize: 0.4 })
  const push = kit.path([[-5.45, 3.05, 0.1], [-6.28, 3.05, 0.1]], { parent: history, color: c.value, width: 0.05, arrow: true })

  // ---- The shelf: one cube is one byte of memory for one weight.
  const kinds = [
    { name: t('Weight', 'Poids'), bytes: 2, color: c.weight },
    { name: t('Gradient', 'Gradient'), bytes: 2, color: c.value },
    { name: t('Precise copy', 'Copie précise'), bytes: 4, color: c.weight },
    { name: t('Average', 'Moyenne'), bytes: 4, color: c.memory },
    { name: t('Average of squares', 'Moyenne des carrés'), bytes: 4, color: c.memory },
  ]
  const bytes = kinds.flatMap((kind, row) => Array.from({ length: kind.bytes }, (_, col) => ({ row, col, color: kind.color })))
  const shelf = kit.group()
  const Y = kinds.map((_, i) => G + 4.2 - i * 0.92)
  const back = kit.wall({ parent: shelf, w: 8, h: 4.9, at: [-5.85, G + 2.35], z: -0.4 })
  const planks = Y.map((y) => kit.block({ parent: shelf, at: [-5.85, y - 0.38, 0], size: [7.9, 0.08, 0.8], color: c.base }))
  const titles = kinds.map((kind, i) =>
    kit.block({ parent: shelf, at: [-8.2, Y[i], 0.05], size: [2.95, 0.64, 0.4], color: c.deep, face: 'front', text: kind.name, textSize: 0.3 }),
  )
  const cubes = kit.cells({ parent: shelf, at: [-5.05, Y[2], 0.05], cols: 4, rows: 5, size: [0.62, 0.62, 0.62], gap: 0.14, plane: 'wall', radius: 0.07 })
  const spot = ({ row, col }) => [-5.05 + (col - 1.5) * 0.76, Y[row], 0.05]
  // First the format of each row, then its number of bytes: the terms of the sum.
  const formats = kinds.map((kind, i) =>
    kit.label({ parent: shelf, at: [-3.4, Y[i], 0.3], anchor: 'left', style: 'plain', text: kind.bytes === 2 ? 'BF16' : 'FP32' }),
  )
  const counts = kinds.slice(0, 3).map((kind, i) => kit.label({ parent: shelf, at: [-3.05, Y[i], 0.3], anchor: 'left', style: 'plain', size: 'l', text: n(kind.bytes) }))
  // The two averages count together, as in the sum 2 + 2 + 4 + 8.
  const both = [
    kit.path([[-3.52, Y[3] + 0.3, 0.3], [-3.36, Y[3] + 0.3, 0.3], [-3.36, Y[4] - 0.3, 0.3], [-3.52, Y[4] - 0.3, 0.3]], { parent: shelf, color: c.memory, width: 0.025 }),
    kit.label({ parent: shelf, at: [-3.05, (Y[3] + Y[4]) / 2, 0.3], anchor: 'left', style: 'plain', size: 'l', text: '8' }),
  ]
  const legend = kit.label({ parent: shelf, at: [-9.75, G + 5.1, -0.3], anchor: 'left', style: 'plain', size: 's', color: c.muted, text: t('1 cube = 1 byte', '1 cube = 1 octet') })
  const rounding = [
    kit.label({ parent: shelf, at: [-5.05, Y[0], 0.3], anchor: 'left', size: 's', text: [t('BF16: 1 + 0.001 → ', 'BF16 : 1 + 0,001 → '), ['1', c.alert]] }),
    kit.label({ parent: shelf, at: [-4.2, Y[3], 0.3], to: [-4.2, Y[2] - 0.2, 0.4], size: 's', text: [t('1 + 0.001 → ', '1 + 0,001 → '), [n(1.001, 3), c.compute]] }),
  ]

  // ---- One weight, then 4 billion, then 7 billion: the same 16 slabs, stretched by the number of weights.
  // One byte of the single weight and 4 GB of the 4 billion have the same height, so each slab slides across.
  const X = [-0.75, 2.4, 7.35]
  const unit = kit.cells({ at: [X[0], G + 1.28, 0], cols: 1, rows: 16, size: [0.62, 0.146, 0.62], gap: 0.014, plane: 'wall', radius: 0.03 })
  const foot = (x, text, w) => kit.block({ at: [x, G - 0.5, 0.65], size: [w, 0.94, 1.5], color: c.base, face: 'front', text, textSize: 0.38 })
  const feet = [
    foot(X[0], t('1 weight', '1 poids'), 1.6),
    foot(X[1], t('4 billion\nweights', '4 milliards\nde poids'), 2.4),
    foot(X[2], t('7 billion\nweights', '7 milliards\nde poids'), 2.4),
  ]
  const unitLabel = kit.label({ at: [X[0], G + 2.68, 0], anchor: 'bottom', text: t('2 + 2 + 4 + 8\n= 16 bytes', '2 + 2 + 4 + 8\n= 16 octets') })
  const column = (x, rows) => kit.cells({ at: [x, G + 2, 0], cols: 1, rows, size: [1.7, 0.2, 1.1], gap: 0.02, plane: 'wall', radius: 0.03 })
  const states = [column(X[1], 16), column(X[2], 16)]
  const layers = column(X[1], 12)
  // Rank in which activations are dropped. The five that stay are spread over the depth of the model.
  const rank = [0, 7, 8, 1, 9, 5, 2, 10, 6, 3, 11, 4]
  // The model itself, one plate per layer. Each layer leaves 2 GB of activations on its way.
  const MX = 7.1
  const plates = kit.cells({ at: [MX, G + 0.8, 0], cols: 12, rows: 1, size: [0.14, 1.6, 0.9], gap: 0.11, plane: 'wall', color: c.weight, radius: 0.03 })
  // An amber cap marks a layer whose activations are still in memory.
  const caps = kit.cells({ at: [MX, G + 1.68, 0], cols: 12, rows: 1, size: [0.14, 0.14, 0.9], gap: 0.11, plane: 'wall', color: c.value, radius: 0.03 })
  const plateX = (i) => MX + (i - 5.5) * 0.25
  const plateFoot = foot(MX, t('layers of\nthe model', 'couches\ndu modèle'), 2.4)
  const passes = [t('forward →', 'avant →'), t('← backward', '← arrière')]
  const passLabel = kit.label({ at: [MX + 0.25, G + 2.2, 0.3], anchor: 'bottom', style: 'plain', text: passes[1] })
  const runner = kit.ball({ at: [MX, G + 1.95, 0], r: 0.12, color: c.value })
  // On the way back, the missing layers between two kept ones are computed again together.
  const missing = [[10], [7, 8], [4, 5], [1, 2]]
  const gate = kit.group()
  kit.block({ parent: gate, at: [5, G - 0.06, 0], size: [7.8, 0.12, 2.4], color: c.deep })
  kit.wall({ parent: gate, w: 7.8, h: 4.9, at: [5, G + 2.4], z: -1 })
  for (const x of [1.2, 8.8])
    kit.block({ parent: gate, at: [x, G + 40 * GB, 0.8], size: [0.13, 80 * GB, 0.13], color: c.metal, metal: 0.6 })
  const beam = kit.block({ parent: gate, at: [5, G + 80 * GB, 0.8], size: [7.73, 0.09, 0.13], color: c.text })
  const limit = kit.label({ parent: gate, at: [4.95, G + 80 * GB + 0.1, 0.8], anchor: 'bottom', size: 's', text: go(80) })
  const owner = kit.label({ at: [5, G + 80 * GB + 0.12, 0.8], anchor: 'bottom', text: t('GPU memory: 80 GB', 'mémoire du GPU : 80 Go') })
  const gap = kit.path([[5, G + 16 * GB, 0.3], [5, G + 76 * GB, 0.3]], { color: c.compute, width: 0.05, arrow: true })
  const room = kit.label({ at: [5.25, G + 46 * GB, 0.4], anchor: 'left', text: [[go(66), c.compute], t(' free', ' libres')] })
  const totals = [1, 2].map((i) => kit.label({ at: [X[i], G + 4.6, 0.6], anchor: 'bottom', text: t('64 + 10 = 74 GB', '64 + 10 = 74 Go') }))
  const side = X[1] + 0.97
  const tags = [
    kit.label({ at: [side, G + 1.12, 0.5], anchor: 'left', size: 's', text: t('16 × 4\n= 64 GB', '16 × 4\n= 64 Go') }),
    kit.label({ at: [side, G + 65 * GB, 0.5], anchor: 'left', size: 's', color: c.value, text: t('activations\n24 GB', 'activations\n24 Go') }),
    kit.label({ at: [X[2], G + 3.85, 0.62], size: 's', color: c.alert, text: t('32 GB\ntoo much', '32 Go\nde trop') }),
  ]
  // A dropped piece, computed again in the free room above the activations.
  const redo = kit.block({ at: [X[1], G + 77 * GB, 0], size: [1.7, 6 * GB, 1.1], color: c.compute, radius: 0.03 })
  const redoTag = kit.label({ at: [side, G + 65 * GB, 0.5], anchor: 'left', size: 's', color: c.compute, text: t('recomputed', 'recalcul') })
  // Operations for one token: forward 2N, backward 4N, and 2N more when the forward pass is done again.
  const work = kit.cells({ at: [10.3, G + 1.2, 0], cols: 1, rows: 8, size: [0.62, 0.26, 0.62], gap: 0.04, plane: 'wall', color: c.compute })
  const workFoot = foot(10.3, t('operations\nper token', 'opérations\npar token'), 2.5)
  const workLabel = kit.label({ at: [10.3, G + 2.5, 0], anchor: 'bottom', text: '6N + 2N\n= 8N' })

  const hook = { on: [[1, G - 0.95, 0, 8.9, G + 3.4, 1.4], owner], yaw: -12, pitch: 7 }
  const top = { on: [[-8.7, 1.8, -0.3, 0.1, 6.1, 0.3], rule90], yaw: -7, pitch: 5 }
  const chart = { on: [paper], yaw: -7, pitch: 5 }
  const shelves = { on: [back, planks, legend], yaw: -8, pitch: 6 }
  const ledger = { on: [back, planks, unit, unitLabel, feet[0], legend], yaw: -10, pitch: 7 }
  const compare = { on: [unit, unitLabel, feet, gate, limit], yaw: -12, pitch: 6 }
  const column4 = { on: [gate, feet.slice(1), totals], yaw: -12, pitch: 6 }
  const trade = { on: [gate, feet.slice(1), totals, work, workFoot, workLabel], yaw: -12, pitch: 6 }

  // Stack layers on the ground of a column. Each layer has a height in GB and may still be travelling.
  const pile = (cells, x, bottom, list) => {
    let level = bottom
    list.forEach((layer, i) => {
      const tall = Math.max(layer.gb, 0) * GB
      const home = cells.home(i)
      const size = layer.scale ?? 1
      const h = Math.max(tall - 0.014, 0.001)
      const [dx, dy, dz] = layer.away ?? [0, 0, 0]
      cells.set(i, {
        scale: tall > 0.002 ? size : 0,
        stretch: h / 0.2 / size,
        offset: [dx, G + level * GB + 0.1 * size - home.y + dy, dz],
        color: layer.color,
      })
      // The part above the limit turns red.
      const over = clamp((level + layer.gb - 80) / Math.max(layer.gb, 0.01))
      if (over > 0.02 && !layer.away) cells.set(i, { color: c.alert })
      level += Math.max(layer.gb, 0)
    })
    return level
  }

  // The messages follow every setting, so that two changes in a row still give the right numbers.
  const each = () => (copy.target ? 16 : 12) / gpus.target
  const verdict = (gb) => (gb > 80 ? t(`${gb - 80} GB too much`, `${gb - 80} Go de trop`) : t('it fits', 'ça tient'))
  const tell = {
    all: () =>
      t(
        `Nothing to recompute, so 6N operations. With 4 billion weights: ${each() * 4} + 24 = ${each() * 4 + 24} GB, ${verdict(each() * 4 + 24)}.`,
        `Rien à recalculer, donc 6N opérations. Avec 4 milliards de poids : ${each() * 4} + 24 = ${each() * 4 + 24} Go, ${verdict(each() * 4 + 24)}.`,
      ),
    none: () =>
      t(
        `Even in this ideal case, the 7 billion weights stay at ${each() * 7} GB. Recomputation only reduces activations.`,
        `Même dans ce cas idéal, les 7 milliards de poids restent à ${each() * 7} Go. Le recalcul ne réduit que les activations.`,
      ),
    some: () => t('Back to 10 GB of activations. The others are recomputed: 8N operations.', 'Retour à 10 Go d’activations. Les autres sont recalculées : 8N opérations.'),
    bytes: () =>
      (gpus.target === 2
        ? t(`Each GPU holds ${each()} bytes per weight. Here is one of the two: `, `Chaque GPU porte ${each()} octets par poids. Voici l’un des deux : `)
        : t(`${each()} bytes per weight on a single GPU: `, `${each()} octets par poids sur un seul GPU : `)) +
      t(`${each() * 7} GB for 7 billion weights, ${verdict(each() * 7)}.`, `${each() * 7} Go pour 7 milliards de poids, ${verdict(each() * 7)}.`) +
      (copy.target ? '' : t(' But small corrections can get lost.', ' Mais de petites corrections peuvent se perdre.')),
  }

  return {
    steps: [
      {
        title: t('Two averages per weight', 'Deux moyennes par poids'),
        beats: [
          {
            shot: hook,
            say: t(
              'The 7 billion weights of this model take 14 GB. This GPU has 80 GB, which leaves **66 GB** free.',
              'Les 7 milliards de poids de ce modèle occupent 14 Go. Ce GPU en offre 80 : il reste **66 Go** libres.',
            ),
          },
          {
            shot: top,
            say: t(
              'At each step the gradient of a weight jumps around. AdamW keeps its **moving average**: 90% old, 10% new.',
              'À chaque pas, le gradient d’un poids varie. AdamW garde sa **moyenne mobile** : 90 % d’ancien, 10 % de nouveau.',
            ),
          },
          {
            shot: chart,
            say: t(
              'A second average follows the **squares**, always positive. It moves very slowly and measures the usual size of the gradients.',
              'Une seconde moyenne suit les **carrés**, toujours positifs. Très lente, elle mesure la taille habituelle des gradients.',
            ),
          },
          {
            say: t(
              'The correction needs both averages. The old gradients can go, but the **two averages stay in memory**.',
              'La correction utilise les deux moyennes. Les anciens gradients s’effacent, mais elles **restent en mémoire**.',
            ),
          },
        ],
      },
      {
        title: t('16 bytes for a single weight', '16 octets pour un seul poids'),
        beats: [
          {
            shot: shelves,
            say: t(
              'Here is the memory used to correct one weight. The weight and its gradient, in **BF16**, take 2 bytes each.',
              'Voici la mémoire utilisée pour corriger un poids. Le poids et son gradient, en **BF16**, prennent 2 octets chacun.',
            ),
          },
          {
            say: t(
              'In BF16, 1 + 0.001 gives 1: the small correction is lost. A **precise copy** in FP32 keeps it, for 4 bytes.',
              'En BF16, 1 + 0,001 donne 1 : la petite correction se perd. Une **copie précise** en FP32 la garde, pour 4 octets.',
            ),
          },
          {
            say: t(
              'The two averages of AdamW are in FP32 as well. They add **8 bytes**.',
              'Les deux moyennes d’AdamW sont aussi en FP32. Elles ajoutent **8 octets**.',
            ),
          },
          {
            shot: ledger,
            say: t(
              'All of this exists at the same time: 2 + 2 + 4 + 8 = **16 bytes per weight**, eight times the weight alone.',
              'Tout cela existe en même temps : 2 + 2 + 4 + 8 = **16 octets par poids**, huit fois le poids seul.',
            ),
          },
        ],
      },
      {
        title: t('Fit under 80 GB', 'Tenir sous 80 Go'),
        beats: [
          {
            shot: compare,
            say: t(
              'With 4 billion weights, each byte becomes 4 GB. The 16 bytes fill **64 GB** of the 80.',
              'Avec 4 milliards de poids, chaque octet devient 4 Go. Les 16 octets remplissent **64 Go** sur 80.',
            ),
          },
          {
            shot: column4,
            say: t(
              'The forward pass stores its results, the **activations**, for the backward pass. With 24 GB more, 88 GB is too much.',
              'La passe avant garde ses résultats, les **activations**, pour la passe arrière. Elles ajoutent 24 Go : 88 Go, c’est trop.',
            ),
          },
          {
            say: t(
              '**Checkpointing** keeps 10 GB of activations and drops the others. The total falls to **74 GB**, 6 GB under the limit.',
              'Le **checkpointing** garde 10 Go d’activations et jette les autres. Le total tombe à **74 Go**, 6 Go sous la limite.',
            ),
          },
          {
            shot: trade,
            say: t(
              'The backward pass recomputes the missing ones piece by piece. For N weights: **8N** operations per token, up from 6N.',
              'La passe arrière recalcule les absentes, morceau par morceau. Pour N poids : **8N** opérations par token au lieu de 6N.',
            ),
          },
          {
            say: t(
              'With 7 billion weights, the 16 bytes fill **112 GB**. Even without activations, that is 32 GB too much.',
              'Avec 7 milliards de poids, les 16 octets font **112 Go**. Même sans activations, il y a 32 Go de trop.',
            ),
          },
        ],
      },
    ],
    explore: [2, 4, 1],
    hint: t(
      'Look for the change that brings the 7 billion weights under 80 GB. Predict each total before you click.',
      'Cherche le changement qui fait passer les 7 milliards de poids sous 80 Go. Prédis chaque total avant de cliquer.',
    ),
    buttons: [
      {
        label: t('Keep all activations', 'Garder toutes les activations'),
        on: () => kept.target === 24,
        run() {
          kept.to(kept.target === 24 ? 10 : 24)
          kit.say(kept.target === 24 ? tell.all() : tell.some())
        },
      },
      {
        label: t('Keep no activation', 'Ne garder aucune activation'),
        on: () => kept.target === 0,
        run() {
          kept.to(kept.target === 0 ? 10 : 0)
          kit.say(kept.target === 0 ? tell.none() : tell.some())
        },
      },
      {
        label: t('Remove the precise copy', 'Retirer la copie précise'),
        on: () => copy.target === 0,
        run() {
          copy.to(copy.target ? 0 : 1)
          kit.say(tell.bytes())
        },
      },
      {
        label: t('Split the bytes over 2 GPUs', 'Répartir les octets sur 2 GPU'),
        on: () => gpus.target === 2,
        run() {
          gpus.to(gpus.target === 2 ? 1 : 2)
          kit.say(tell.bytes())
        },
      },
    ],
    reset() {
      kept.set(10)
      copy.set(1)
      gpus.set(1)
    },
    update(k) {
      // Only the station in use is on stage.
      const opening = 1 - k(0, 1, 0, 0.12)
      history.fade(k(0, 1, 0, 0.12) * (1 - k(1, 0, 0, 0.12)))
      shelf.fade(k(1, 0, 0, 0.12) * (1 - k(2, 0, 0, 0.12)))
      gate.fade(Math.max(opening, k(2, 0, 0, 0.12)))
      feet[0].fade(k(1, 3, 0, 0.1) * (1 - k(2, 1, 0, 0.12)))
      feet[1].fade(k(2, 0, 0, 0.12))

      // Step 1. Weights alone leave a lot of room.
      gap.draw(k(0, 0, 0.3, 0.7)).fade(k(0, 0, 0.28, 0.32) * opening)
      room.fade(k(0, 0, 0.66, 0.78) * opening)
      owner.fade(opening)
      limit.write(gpus.target === 2 ? t('1 GPU\n80 GB', '1 GPU\n80 Go') : go(80)).fade(k(2, 0, 0, 0.12))
      beam.glow(0.8 * bump(k.raw(0, 0, 0.3, 0.9), 0.3))

      // Six gradients arrive. The averages follow them and update their store.
      const follow = [k.raw(0, 1, 0.16, 0.86), k.raw(0, 2, 0.12, 0.82)]
      const erase = k(0, 3, 0.08, 0.3)
      const seen = (u, i) => ease((u - reach[i] + 0.12) / 0.1)
      bars.forEach((bar, i) => {
        const up = seen(follow[0], i)
        bar.stretch(up).fade(up ? 1 - erase : 0).glow(0.8 * bump(follow[1] ? clamp((follow[1] - reach[i] + 0.16) / 0.2) : 0, 0.3))
        barText[i].fade(up * (1 - erase))
        const copied = seen(follow[1], i)
        squares[i].stretch(copied).fade(copied ? 1 - erase : 0)
        squareText[i].fade(copied * (1 - erase))
      })
      const latest = Math.max(0, reach.filter((x) => follow[0] >= x - 0.02).length - 1)
      rule90.write(recipe(latest)).fade(k(0, 1, 0.2, 0.28) * (1 - k(0, 2, 0, 0.08)))
      names[0].fade(k(0, 1, 0.06, 0.16) * (1 - erase))
      names[1].fade(k(0, 2, 0.02, 0.12) * (1 - erase))
      rules[0].fade(1 - erase)
      rules[1].fade(k(0, 2, 0.02, 0.12) * (1 - erase))
      ;[m, v].forEach((list, j) => {
        const u = follow[j]
        trails[j].draw(u).fade(u > 0 ? 1 - erase : 0)
        heads[j].place(trails[j].at(u)).fade(u > 0 ? 1 - erase : 0)
        const passed = reach.filter((x) => u >= x).length
        stores[j].box
          .write(`${stores[j].text}\n${n(list[passed], j ? 1 : 2)}`)
          .fade(j ? k(0, 2, 0.02, 0.12) : k(0, 1, 0.06, 0.16))
          .glow(0.7 * bump(k.raw(0, 3, 0.1, 1), 0.2))
      })
      const meet = k(0, 3, 0.34, 0.58)
      const joined = k(0, 3, 0.58, 0.68)
      pieces.forEach((token, j) =>
        token
          .place(mix(-1.2, j ? -3.75 : -4.75, meet), mix(j ? low + 0.4 : zero + 0.1, 3.05, meet), 0.9)
          .fade(k(0, 3, 0.3, 0.34) * (1 - joined)),
      )
      formula.fade(joined)
      rate.fade(k(0, 3, 0.7, 0.86))
      target.fade(k(0, 3, 0.2, 0.34)).glow(bump(k.raw(0, 3, 0.8, 1), 0.3))
      push.draw(k(0, 3, 0.7, 0.86)).fade(k(0, 3, 0.69, 0.71))

      // Step 2. Bytes slide onto the shelf, then a copy of each one joins the pile.
      const slide = [k(1, 0, 0.18, 0.5), k(1, 0, 0.48, 0.8), k(1, 1, 0.42, 0.72), k(1, 2, 0.14, 0.48), k(1, 2, 0.44, 0.8)]
      for (let i = 0; i < 20; i++) cubes.set(i, { scale: 0 })
      bytes.forEach(({ row, col, color }) => {
        const u = stagger(slide[row], col, kinds[row].bytes, 0.6)
        const i = cubes.index(col, row)
        cubes.set(i, { scale: u, color, offset: [0, Y[row] - cubes.home(i).y + 0.2 * (1 - u), 2.4 * (1 - u)] })
      })
      const bare = k(1, 1, 0.06, 0.12) * (1 - k(1, 2, 0.08, 0.16))
      titles.forEach((title, i) => {
        title.tone(kinds[i].color, 0.55 * k(1, i < 2 ? 0 : i === 2 ? 1 : 2, i % 2 ? 0.1 : 0.02, 0.2))
        formats[i].fade(slide[i] * (i ? 1 : 1 - bare) * (1 - k(1, 3, 0, 0.06)))
      })
      counts.forEach((label) => label.fade(k(1, 3, 0.06, 0.14)))
      both[0].draw(k(1, 3, 0.06, 0.16)).fade(k(1, 3, 0.05, 0.08))
      both[1].fade(k(1, 3, 0.08, 0.16))
      const lost = k(1, 1, 0.12, 0.24) * (1 - k(1, 2, 0, 0.1))
      const saved = k(1, 1, 0.72, 0.8) * (1 - k(1, 2, 0, 0.1))
      rounding[0].fade(lost)
      rounding[1].fade(saved)

      const gather = k(1, 3, 0.1, 0.86)
      const leave = k(2, 1, 0, 0.12)
      bytes.forEach((byte, i) => {
        const u = stagger(gather, i, 16, 0.75)
        const home = unit.home(15 - i)
        const [x, y, z] = spot(byte)
        unit.set(15 - i, {
          color: byte.color,
          scale: u > 0 ? 1 : 0,
          offset: [mix(x - home.x, 0, u), mix(y - home.y, 0, u), mix(z + 0.5, 0, u) + 0.8 * u * (1 - u)],
        })
      })
      unit.fade(1 - leave)
      unitLabel.fade(k(1, 3, 0.84, 0.95) * (1 - leave))

      // Step 3. The same 16 layers, once per billion weights.
      const share = copy.value
      const size = (i, billions) => (bytes[i].row === 2 ? share : 1) * (billions / gpus.value)
      const grow = k(2, 0, 0.16, 0.8)
      const base4 = pile(
        states[0],
        X[1],
        0,
        bytes.map((byte, i) => {
          const u = stagger(grow, i, 16, 0.75)
          const far = 1 - u
          return {
            gb: u > 0 ? size(i, 4) : 0,
            color: byte.color,
            scale: mix(0.36, 1, u),
            away: u < 1 ? [(X[0] - X[1]) * far, 0, 0.9 * far] : null,
          }
        }),
      )
      states[0].fade(k(2, 0, 0.12, 0.16))
      // The forward pass crosses the layers. Each one sends its activations to the pile.
      const ahead = k.raw(2, 1, 0.14, 0.78)
      const sent = rank.map((_, i) => stagger(ahead, i, 12, 0.7))
      const keep = mix(24, kept.value, k(2, 2, 0.2, 0.66))
      const top4 = pile(
        layers,
        X[1],
        base4,
        rank.map((r, i) => {
          const u = sent[i]
          const far = 1 - u
          const level = (base4 + 2 * i + 1) * GB
          return {
            gb: u > 0 ? 2 * clamp(keep / 2 - r) : 0,
            color: c.value,
            scale: mix(0.2, 1, u),
            away: u < 1 ? [(plateX(i) - X[1]) * far, (1.68 - level) * far + 1.6 * u * far, 0.8 * far] : null,
          }
        }),
      )
      layers.fade(k(2, 1, 0.12, 0.14))

      // The way back runs from the last layer to the first. It waits while missing layers are computed again.
      const model = k(2, 1, 0, 0.1) * (1 - k(2, 4, 0, 0.08))
      const wait = missing.map((_, i) => k.raw(2, 3, 0.14 + 0.18 * i, 0.27 + 0.18 * i))
      const stops = [11.5, 9, 6, 3, 0]
      const back4 = missing.reduce((at, _, i) => mix(at, stops[i + 1], k(2, 3, 0.24 + 0.18 * i, 0.32 + 0.18 * i)), stops[0])
      plates.fade(model)
      caps.fade(model)
      plateFoot.fade(model)
      for (let i = 0; i < 12; i++) {
        const again = missing.findIndex((list) => list.includes(i))
        const redone = again < 0 ? 0 : bump(wait[again], 0.25)
        plates.set(i, { color: c.compute, amount: redone })
        caps.set(i, { scale: clamp(clamp(ahead * 12 - i) * clamp(keep / 2 - rank[i]) + redone), color: c.compute, amount: redone > 0 ? 1 : 0 })
      }
      const onward = k.on(2, 1) ? ahead : 0
      runner
        .place(k.on(2, 3) ? plateX(back4) : mix(plateX(-0.8), plateX(11.8), onward), G + 1.95, 0)
        .fade(k.on(2, 1) ? k(2, 1, 0.08, 0.14) * (1 - k(2, 1, 0.78, 0.84)) : k.on(2, 3) ? k(2, 3, 0.06, 0.12) * (1 - k(2, 3, 0.88, 0.94)) : 0)
      const homeward = k.since(2, 3)
      passLabel
        .write(passes[homeward ? 1 : 0])
        .fade((homeward ? k(2, 3, 0.04, 0.12) : k(2, 1, 0.04, 0.12) * (1 - k(2, 2, 0, 0.12))) * model)

      const states4 = 64 * (0.75 + 0.25 * share) / gpus.value
      const states7 = 112 * (0.75 + 0.25 * share) / gpus.value
      tags[0]
        .write(`${n(states4 / 4)} × 4\n= ${go(states4)}`)
        .place(side, G + (states4 / 2 - 4) * GB, 0.5)
        .fade(k(2, 0, 0.8, 0.9))
      // The missing 14 GB come back in four pieces. Each one fits in the 6 GB left, then makes room for the next.
      // One label leaves before the other arrives: they share the same place.
      const busy = k(2, 3, 0.12, 0.17) * (1 - k(2, 3, 0.8, 0.84))
      const away = k(2, 3, 0.06, 0.11) * (1 - k(2, 3, 0.85, 0.9))
      const piece = missing.map((list, i) => (list.length / 3) * bump(k.raw(2, 3, 0.14 + 0.18 * i, 0.32 + 0.18 * i), 0.3))
      const live = Math.max(...piece)
      redo.stretch(live).fade(live > 0 ? 1 : 0).glow(0.5)
      redoTag.fade(busy)
      tags[1]
        .write(t('activations\n', 'activations\n') + go(keep))
        .place(side, G + Math.max(Math.min(states4 + keep / 2, 65), states4 / 2 + 30) * GB, 0.5)
        .fade(k(2, 1, 0.66, 0.76) * (1 - away) * clamp(keep / 2))
      totals[0]
        .write([`${n(states4, 0)} + ${n(keep, 0)} = `, [go(states4 + keep), states4 + keep > 80 ? c.alert : c.compute]])
        .place(X[1], G + Math.max(top4, 88) * GB + 0.1, 0.5)
        .fade(k(2, 1, 0.76, 0.86))

      // 7 billion weights: first the weights alone, then every state.
      const rise = k(2, 4, 0.18, 0.72)
      const show = Math.max(opening, k(2, 4, 0.08, 0.16))
      // The opening shows this column alone, in the middle.
      const shift = opening > 0 ? 5 - X[2] : 0
      states[1].move(shift, 0, 0).fade(show)
      feet[2].move(shift, 0, 0).fade(show)
      pile(
        states[1],
        X[2],
        0,
        bytes.map((byte, i) => {
          const u = i < 2 ? 1 : stagger(rise, i - 2, 14, 0.75)
          return { gb: u > 0 ? size(i, 7) : 0, color: byte.color, away: u < 1 ? [0, 1.2 * (1 - u), 0] : null }
        }),
      )
      const full = k(2, 4, 0.72, 0.84)
      totals[1]
        .write(k.step === 0 ? go(14) : [`${n(states7 / 7)} × 7 = `, [go(states7), states7 > 80 ? c.alert : c.compute]])
        .place(...(k.step === 0 ? [6.6, G + 0.1, 0.5] : [X[2], G + Math.max(states7, 88) * GB + 0.1, 0.5]))
        .fade(k.step === 0 ? opening : full)
      const excess = Math.max(states7 - 80, 0)
      tags[2]
        .write(go(excess) + t('\ntoo much', '\nde trop'), c.alert)
        // A thin excess leaves no room for its label, which then hangs under the limit.
        .place(X[2], G + (excess > 20 ? 80 + excess / 2 : 69) * GB, 0.62)
        .fade(full * clamp(states7 - 80))

      const counting = k(2, 3, 0, 0.14)
      const extra = k.raw(2, 3, 0.2, 0.86) * clamp((24 - kept.value) / 6)
      const landed = [0, 1].map((i) => stagger(extra, i, 2, 0.1))
      for (let i = 0; i < 8; i++) work.set(7 - i, { scale: i < 6 ? 1 : landed[i - 6] })
      work.fade(counting)
      workFoot.fade(counting)
      const redone = landed.filter((u) => u > 0.9).length
      workLabel
        .write(kept.target === 0 ? t('8N\nor more', '8N\nou plus') : ['6N', '7N', '6N + 2N\n= 8N'][redone])
        .place(10.3, G + 1.9 + 0.3 * (landed[0] + landed[1]), 0)
        .fade(counting)
    },
  }
}

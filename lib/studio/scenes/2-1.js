// Assemble a GPU, then look inside it: independent tasks, threads, and 32 numbers doubled on 1 or 8 lanes.
import { BoxGeometry, Mesh, MeshStandardMaterial } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export default function scene(kit) {
  const { t, colors: c, mix, stagger, bump } = kit
  // The learner installs the parts in order, and chooses how many lanes work.
  const seats = [0, 1, 2].map(() => kit.smooth(0))
  let lanes = 8
  const installed = () => seats.filter((seat) => seat.target === 1).length

  // Fine relief drawn in one call. The 2D fallback would show it as one large box, so it goes without.
  const relief = (parent, color, list, metal = 0.5) => {
    if (kit.flat) return kit.group({ parent })
    const mesh = new Mesh(
      mergeGeometries(list.map(([x, y, z, w, h, d]) => new BoxGeometry(w, h, d).translate(x, y, z))),
      new MeshStandardMaterial({ color, metalness: metal, roughness: 0.38, envMapIntensity: 0.7 }),
    )
    mesh.castShadow = false
    mesh.receiveShadow = true
    return kit.custom(mesh, { parent })
  }
  const range = (n) => Array.from({ length: n }, (_, i) => i)
  const grid = (cols, rows) => range(cols * rows).map((i) => [(i % cols) - (cols - 1) / 2, Math.floor(i / cols) - (rows - 1) / 2])

  // ---- The board, empty at first ----
  const board = kit.block({ at: [0, -0.15, 0], size: [10.6, 0.3, 6.8], color: '#14485a', radius: 0.1, rough: 0.6 })
  const fittings = kit.group()
  relief(fittings, c.copper, [
    // Contacts that the package will touch.
    ...grid(27, 19).map(([x, z]) => [x * 0.23, 0.02, z * 0.23, 0.11, 0.04, 0.11]),
    // Tracks towards the edges.
    ...range(18).map((i) => [(i - 8.5) * 0.3, 0.005, 2.86, 0.045, 0.012, 0.7]),
    ...range(14).flatMap((i) => [-1, 1].map((s) => [s * 3.62, 0.005, (i - 6.5) * 0.3, 0.6, 0.012, 0.045])),
  ])
  relief(fittings, '#e3b565', range(34).map((i) => [(i - 16.5) * 0.25, 0.012, 3.24, 0.16, 0.03, 0.24]), 0.8)
  relief(fittings, '#7e97a6', range(6).flatMap((i) => [-1, 1].map((s) => [s * 4.32, 0.17, (i - 2.5) * 0.82, 0.56, 0.34, 0.56])), 0.2)
  // Printed outline of the package, and small parts along the back edge.
  relief(fittings, '#a9cbd6', [[0, 0.004, -2.46, 6.74, 0.01, 0.035], [0, 0.004, 2.46, 6.74, 0.01, 0.035], [-3.37, 0.004, 0, 0.035, 0.01, 4.95], [3.37, 0.004, 0, 0.035, 0.01, 4.95]], 0)
  relief(fittings, '#1b2c38', range(7).map((i) => [(i - 3) * 1.12, 0.07, -2.98, 0.66, 0.14, 0.4]), 0.2)
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    kit.block({ parent: fittings, at: [x * 4.92, 0.01, z * 3.02], size: [0.42, 0.04, 0.42], round: true, color: '#e3b565', metal: 0.8, rough: 0.3 })
    kit.block({ parent: fittings, at: [x * 4.92, 0.02, z * 3.02], size: [0.24, 0.05, 0.24], round: true, color: '#0b1b29' })
  }
  relief(fittings, '#c9d6dd', range(12).flatMap((i) => [-1, 1].map((s) => [s * 4.92, 0.07, (i - 5.5) * 0.41, 0.2, 0.14, 0.12])), 0.4)

  // ---- The three parts ----
  const interposer = kit.group()
  const slab = kit.block({ parent: interposer, at: [0, 0.13, 0], size: [6.5, 0.18, 4.7], color: '#6f93a8', metal: 0.45, rough: 0.46, radius: 0.05 })
  const wires = relief(
    interposer,
    '#ffd08a',
    [-1, 0, 1].flatMap((j) => range(15).flatMap((i) => [-1, 1].map((s) => [s * 1.72, 0.228, j * 1.5 + (i - 7) * 0.075, 1.3, 0.014, 0.028]))),
    0.6,
  )
  const memory = kit.group()
  const HBM = [-1, 1].flatMap((s) => [-1, 0, 1].map((j) => [s * 2.52, j * 1.5]))
  const stacks = HBM.map(([x, z]) =>
    kit.cells({ parent: memory, at: [x, 0.33, z], cols: 1, rows: 1, layers: 8, size: [1.18, 0.075, 1.32], gap: 0.028, color: c.memory, radius: 0.02 }),
  )
  const caps = HBM.map(([x, z]) => kit.block({ parent: memory, at: [x, 1.16, z], size: [1.18, 0.09, 1.32], color: c.memory, text: 'HBM', textSize: 0.52, radius: 0.03 }))
  const die = kit.group()
  kit.block({ parent: die, at: [0, 0.31, 0], size: [3.16, 0.18, 4.5], color: '#c4ccd1', metal: 0.7, rough: 0.3, radius: 0.04 })
  const body = kit.block({ parent: die, at: [0, 0.41, 0], size: [3.02, 0.08, 4.36], color: c.deep, radius: 0.03 })
  // 132 cells, one per SM of an H100.
  const sms = kit.cells({ parent: die, at: [0, 0.5, 0], cols: 12, rows: 11, size: [0.19, 0.13, 0.33], gap: 0.05, color: '#1d5f62', radius: 0.03 })
  const parts = [interposer, memory, die]
  const names = [
    kit.label({ at: [-1.6, 0.25, 3.1], to: [-1.6, 0.2, 2.3], text: t('Interposer', 'Interposeur'), color: '#d6e6ef' }),
    kit.label({ at: [-2.9, 1.6, -2.75], to: [-2.6, 1.2, -1.8], text: t('HBM memory', 'Mémoire HBM'), color: c.memory }),
    kit.label({ at: [0.5, 1.6, -2.75], to: [0.5, 0.55, -1.9], text: t('Compute die: 132 SMs', 'Puce de calcul : 132 SM'), color: c.compute }),
  ]
  const boardName = kit.label({ at: [0, 0.35, 0], size: 'l', text: t('Board', 'Support'), color: '#d6e6ef' })

  // ---- Step 1: a sheet of paper, three numbers, two rules ----
  const sheet = kit.group({ at: [0, 0.62, 0] })
  // No shadow: the page would darken the board in one frame, before the page itself is visible.
  const page = kit.block({ parent: sheet, size: [11, 0.14, 6.9], color: c.plate, radius: 0.06, rough: 0.8, shadow: false })
  // The first rule sits in the middle of the page. It moves back for the second rule, then left for the machines.
  const rules = kit.group({ parent: sheet })
  const X = [-4.4, -2.1, 0.2]
  const card = (x, z, color, text, textSize) => kit.block({ parent: rules, at: [x, 0.25, z], size: [1.9, 0.36, 1.4], color, text, textSize })
  const inputs = [3, 8, 5].map((v, i) => card(X[i], 0, c.value, String(v), 0.8))
  const doubled = [3, 8, 5].map((v, i) => card(X[i], -2.3, c.base, `2 × ${v}\n= ${2 * v}`, 0.48))
  const chained = ['3', '2 × 3 + 8\n= 14', '2 × 14 + 5\n= 33'].map((text, i) => card(X[i], 2.3, c.base, text, i ? 0.42 : 0.7))
  const link = (points, color) => kit.path(points, { parent: rules, color, width: 0.04, arrow: true })
  const toDouble = X.map((x) => link([[x, 0.25, -0.72], [x, 0.25, -1.5]], c.value))
  const toChain = X.map((x) => link([[x, 0.25, 0.72], [x, 0.25, 1.5]], c.value))
  const passOn = [0, 1].map((i) => link([[X[i] + 0.97, 0.25, 2.3], [X[i + 1] - 1.09, 0.25, 2.3]], c.alert))
  const oneRound = kit.label({ parent: rules, at: [1.3, 0.4, -2.3], anchor: 'left', text: t('1 round', '1 tour'), color: c.compute })
  const threeRounds = kit.label({ parent: rules, at: [1.3, 0.4, 2.3], anchor: 'left', text: t('3 rounds', '3 tours'), color: c.alert })
  // The GPU faces the independent tasks, the CPU faces the chain. One row of the CPU is one chain of steps.
  const M = 4.22
  const gpuPlate = kit.block({ parent: sheet, at: [M, 0.12, -1.8], size: [2.3, 0.12, 2.5], color: c.deep })
  const many = kit.cells({ parent: sheet, at: [M, 0.24, -1.8], cols: 11, rows: 12, size: [0.15, 0.14, 0.15], gap: 0.042, color: c.base })
  const cpuPlate = kit.block({ parent: sheet, at: [M, 0.12, 2.05], size: [2.3, 0.12, 2.5], color: c.deep })
  const few = range(4).map((i) =>
    kit.cells({ parent: sheet, at: [M, 0.28, 2.05 + (i - 1.5) * 0.58], cols: 5, rows: 1, size: [0.37, 0.22, 0.4], gap: 0.05, color: c.base }),
  )
  const gpuName = kit.label({ parent: sheet, at: [M, 0.3, -3.2], anchor: 'bottom', text: 'GPU', color: c.compute })
  const cpuName = kit.label({ parent: sheet, at: [M, 0.3, 0.68], anchor: 'bottom', text: 'CPU' })

  // ---- Step 2: a program arrives, thread 42 does its work ----
  // The CPU is another chip, off this board. Its orders come in through the gold contacts.
  const cpu = kit.block({ at: [-3.3, -0.1, 4.55], size: [2.2, 0.36, 1.2], color: c.metal, text: 'CPU', textSize: 0.56, metal: 0.3 })
  const order = kit.path([[-2.15, 0, 4.55], [0, 0, 4.55], [0, 0.25, 3.1], [0, 1.1, 2.1], [0, 0.85, 0.7]], { color: c.compute, width: 0.035, arrow: true })
  const kernel = kit.token({ at: [-2.15, 0.3, 4.55], text: t('kernel: x → 2 × x', 'kernel : x → 2 × x'), color: c.compute })
  const million = kit.label({ at: [0, 1.6, -2.75], text: t('1,000,000 runs for 132 SMs', '1 000 000 exécutions pour 132 SM'), color: c.compute })
  const SM = sms.index(9, 5)
  const smAt = sms.home(SM)
  const trip = kit.path([[2.52, 1.5, 0], [2.05, 1.75, 0], [smAt.x, 1.6, 0], [smAt.x, 0.95, 0]], { color: c.value, width: 0.03, arrow: true })
  const number = kit.token({ at: [2.52, 1.5, 0], text: t('no. 42: 14', 'n° 42 : 14'), size: 'l' })
  const work = kit.label({ at: [0.1, 1.6, -2.75], to: [smAt.x, 0.6, 0], text: [t('thread 42: ', 'thread 42 : '), ['2 × 7 = 14', c.compute]], size: 'l' })

  // ---- Step 3: one SM, enlarged ----
  const sm = kit.group({ at: [0, 2.6, 0.2] })
  const W = (i) => (i - 3.5) * 1.02
  const R = (r) => -0.95 + r * 0.86
  const tray = kit.block({ parent: sm, at: [0, 0, 0.3], size: [8.7, 0.2, 6.7], color: c.plate, rough: 0.7 })
  const calculators = range(8).map((i) =>
    kit.block({ parent: sm, at: [W(i), 0.36, -2.2], size: [0.9, 0.52, 0.95], color: c.compute, text: '× 2', textSize: 0.42 }),
  )
  const threads = range(32).map((i) =>
    kit.block({ parent: sm, at: [W(i % 8), 0.24, R(Math.floor(i / 8))], size: [0.9, 0.28, 0.74], color: c.value, text: String(i + 1), textSize: 0.5 }),
  )
  // One tick is one round, at the same scale in both bars.
  const TICK = 0.16
  const LEFT = -2.75
  const bar = (count, z) =>
    kit.cells({ parent: sm, at: [LEFT + (count * TICK) / 2, 0.18, z], cols: count, rows: 1, size: [0.125, 0.16, 0.38], gap: TICK - 0.125, color: c.base, radius: 0.02 })
  const Z = [2.38, 3.12]
  const fast = bar(4, Z[0])
  const slow = bar(32, Z[1])
  const rowNames = [t('8 lanes', '8 voies'), t('1 lane', '1 voie')].map((text, i) =>
    kit.label({ parent: sm, at: [LEFT - 0.12, 0.3, Z[i]], anchor: 'right', style: 'plain', size: 's', text, color: i ? c.alert : c.compute }),
  )
  const laneName = kit.label({ parent: sm, at: [0, 0.5, -2.95], anchor: 'bottom', text: t('8 lanes calculate side by side', '8 voies calculent côte à côte'), color: c.compute })
  const warpName = kit.label({ parent: sm, at: [0, 0.3, 2.62], text: t('1 warp = 32 threads', '1 warp = 32 threads'), color: c.value })
  const split = kit.label({ parent: sm, at: [0, 0.3, 2.62], text: [[t('16 calculate', '16 calculent'), c.value], ', ', [t('16 wait', '16 attendent'), c.alert]] })
  const fastSum = kit.label({ parent: sm, at: [LEFT + 4 * TICK + 0.1, 0.3, Z[0]], anchor: 'left', text: t('32 ÷ 8 = 4 rounds', '32 ÷ 8 = 4 tours'), color: c.compute })
  const slowSum = kit.label({ parent: sm, at: [LEFT + 32 * TICK + 0.1, 0.3, Z[1]], anchor: 'left', text: t('32 rounds', '32 tours'), color: c.alert })

  const empty = { on: [board, page, gpuName], yaw: -9, pitch: 50, pad: 0.03 }
  const chip = { on: [slab, caps, names], yaw: -14, pitch: 42, pad: 0.03 }
  const launch = { on: [board, cpu, million], yaw: -8, pitch: 46, pad: 0.03 }
  const thread = { on: [slab, caps, work], yaw: 9, pitch: 46, pad: 0.02 }
  const inside = { on: [tray, laneName], yaw: -3, pitch: 57, pad: 0.025 }

  // Rounds done so far when 32 tasks run on the chosen number of lanes.
  const progress = (k) => (lanes === 8 ? k.raw(2, 2, 0.09, 0.69) * 4 : k.raw(2, 2, 0.06, 0.9) * 32)
  const roundsDone = (k) => Math.floor(progress(k) + 1e-6)

  const orderText = [
    t('Install the interposer first. It carries the connections of every other part.', 'Installe d’abord l’interposeur. Il porte les connexions de toutes les autres pièces.'),
    t('Install the HBM memory first. The die needs numbers to work on.', 'Installe d’abord la mémoire HBM. La puce a besoin de nombres à calculer.'),
    t('Now install the compute die.', 'Installe maintenant la puce de calcul.'),
    t('The GPU is complete. Compare 1 lane with 8 lanes.', 'Le GPU est complet. Compare 1 voie et 8 voies.'),
  ]
  const effect = [
    t('The interposer is in place. Its fine wires will link memory and compute. Next: the HBM stacks.', 'L’interposeur est en place. Ses fils très fins relieront mémoire et calcul. À suivre : la mémoire HBM.'),
    t('The HBM stacks are in place. They hold the numbers, close to the circuits. Next: the compute die.', 'Les piles HBM sont en place. Elles gardent les nombres tout près des circuits. À suivre : la puce de calcul.'),
    t('The die is in place. Its circuits calculate in parallel. Compare 1 lane with 8 lanes.', 'La puce est en place. Ses circuits calculent en parallèle. Compare 1 voie et 8 voies.'),
  ]
  const install = (i) => ({
    label: [t('Install the interposer', 'Poser l’interposeur'), t('Install the HBM stacks', 'Poser la mémoire HBM'), t('Install the compute die', 'Poser la puce de calcul')][i],
    on: () => seats[i].target === 1,
    run() {
      const next = installed()
      if (i > next) return kit.say(orderText[next])
      if (i < next) return kit.say(t('This part is already in place. ', 'Cette pièce est déjà en place. ') + orderText[next])
      kit.goto(0, 0, 0)
      seats[i].to(1)
      kit.say(effect[i])
    },
  })
  const choose = (value) => ({
    label: value === 1 ? t('1 lane', '1 voie') : t('8 lanes', '8 voies'),
    on: () => lanes === value,
    ready: () => installed() === 3,
    run() {
      lanes = value
      kit.play(2, 2)
      kit.say(
        value === 1
          ? t('One lane finishes one task per round: 32 ÷ 1 = 32 rounds.', 'Une voie finit une tâche par tour : 32 ÷ 1 = 32 tours.')
          : t('Eight lanes finish eight tasks per round: 32 ÷ 8 = 4 rounds.', 'Huit voies finissent huit tâches par tour : 32 ÷ 8 = 4 tours.'),
      )
    },
  })

  return {
    steps: [
      {
        title: t('Find dependencies', 'Cherche les dépendances'),
        beats: [
          {
            shot: empty,
            say: t(
              'Double 3, 8 and 5. No result needs another one, so three people finish together, in **one round**.',
              'Double 3, 8 et 5. Aucun résultat n’a besoin d’un autre : trois personnes finissent ensemble, en **un tour**.',
            ),
          },
          {
            say: t(
              'New rule: double the previous result, then add your number. Each person waits for the one before: a **dependency**.',
              'Autre règle : double le résultat précédent, puis ajoute ton nombre. Chacun attend le précédent : c’est une **dépendance**.',
            ),
          },
          {
            say: t(
              'A **CPU** moves fast through a few chains of steps. A **GPU** runs many independent calculations at once.',
              'Un **CPU** avance vite sur quelques suites d’étapes. Un **GPU** mène beaucoup de calculs indépendants à la fois.',
            ),
          },
        ],
      },
      {
        title: t('From program to silicon', 'Du programme au silicium'),
        beats: [
          {
            shot: chip,
            say: t(
              'Let’s build a GPU. The **interposer** comes first: its fine wires will link memory and compute.',
              'Montons un GPU. L’**interposeur** vient d’abord : ses fils très fins relieront la mémoire et le calcul.',
            ),
          },
          {
            say: t(
              'Then come the stacks of **HBM** memory. They hold the numbers to process, right next to the circuits.',
              'Viennent ensuite les piles de mémoire **HBM**. Elles gardent les nombres à traiter, tout près des circuits.',
            ),
          },
          {
            say: t(
              'Last, the **compute die**. Each cell is an **SM**, a group of circuits that calculate. An H100 has 132.',
              'Enfin, la **puce de calcul**. Chaque case est un **SM**, un groupe de circuits qui calculent. Un H100 en a 132.',
            ),
          },
          {
            shot: launch,
            say: t(
              'The CPU launches a **kernel**, a small function: double one number. The SMs share a million runs of it.',
              'Le CPU lance un **kernel**, une petite fonction : doubler un nombre. Les SM s’en partagent un million d’exécutions.',
            ),
          },
          {
            shot: thread,
            say: t(
              'Each run is a numbered **thread**. Number 42 reads its value, 7, doubles it and stores **14** in memory.',
              'Chaque exécution est un **thread** numéroté. Le 42 lit sa valeur, 7, la double et range **14** en mémoire.',
            ),
          },
        ],
      },
      {
        title: t('Groups of 32', 'Des groupes de 32'),
        beats: [
          {
            shot: inside,
            say: t(
              'Inside one SM, **lanes** calculate side by side. They receive a **warp**: 32 threads that follow the same instruction.',
              'Dans un SM, des **voies** calculent côte à côte. Elles reçoivent un **warp** : 32 threads qui suivent la même instruction.',
            ),
          },
          {
            say: t(
              'When even and odd numbers need different instructions, each half waits for the other. This is **divergence**.',
              'Si les nombres pairs et impairs suivent des instructions différentes, une moitié attend l’autre : c’est la **divergence**.',
            ),
          },
          {
            seconds: 12,
            say: t(
              'With 8 lanes, doubling 32 numbers takes 32 ÷ 8 = **4 rounds**. With a single lane, it takes 32.',
              'Avec 8 voies, doubler 32 nombres prend 32 ÷ 8 = **4 tours**. Avec une seule voie, il en faut 32.',
            ),
          },
        ],
      },
    ],
    explore: [0, 0, 0],
    hint: t(
      'Install the three parts in order. Then predict: how many rounds does 1 lane need for 32 tasks, and 8 lanes?',
      'Pose les trois pièces dans l’ordre. Prédis ensuite : combien de tours pour 32 tâches avec 1 voie, puis avec 8 ?',
    ),
    buttons: [install(0), install(1), install(2), choose(1), choose(8)],
    reset() {
      seats.forEach((seat) => seat.set(0))
      lanes = 8
    },
    report: (k) => ({ assembled: installed(), lanes, finished: roundsDone(k) * lanes, rounds: roundsDone(k) }),
    update(k) {
      // Parts glide down onto the board: the learner's own ones before the lesson starts, the lesson's ones in step 2.
      const mine = k.seconds === 0 ? 1 : 1 - k(0, 0, 0, 0.08)
      const seated = parts.map((_, i) => Math.max(seats[i].value * mine, k(1, i, 0.1, 0.52)))
      const named = 1 - k(1, 3, 0, 0.1)
      // The board leaves under the page or the enlarged SM. It comes back once the page has gone.
      const board1 = (1 - k(0, 0, 0.1, 0.2) * (1 - k(1, 0, 0.05, 0.11))) * (1 - k(2, 0, 0.2, 0.34))
      board.fade(board1)
      fittings.fade(board1)
      parts.forEach((part, i) => {
        part.move(0, 7 * (1 - seated[i])).fade(seated[i] * 12 * board1)
        names[i].fade(k(1, i, 0.5, 0.68) * named + (k.step === 0 ? (seated[i] - 0.7) * 4 : 0))
      })
      boardName.fade((1 - seated[0] * 4) * mine)
      rules.move(1.45 * (1 - k(0, 2, 0, 0.2)), 0, 1.15 * (1 - k(0, 1, 0, 0.13)))
      wires.glow(bump(k.raw(1, 0, 0.5, 1), 0.3))
      stacks.forEach((stack) => {
        for (let layer = 0; layer < 8; layer++) stack.set(layer, { color: c.deep, amount: layer % 2 ? 0.35 : 0 })
      })

      // Step 1. The same three numbers, first with independent tasks, then with a chain.
      const cover = k(0, 0, 0, 0.12) * (1 - k(1, 0, 0, 0.07))
      sheet.move(0, 2.2 * (1 - cover)).fade(cover)
      const land = (block, done, waiting = 0) => {
        block.tone(done > 0.02 ? c.compute : c.alert, Math.max(done, waiting)).glow(0)
        if (done < 0.02) block.write(waiting > 0.4 ? t('waits', 'attend') : '')
      }
      inputs.forEach((block, i) => block.lift(0.8 * (1 - k(0, 0, 0.08, 0.2))).fade(k(0, 0, 0.08, 0.16)))
      const together = k(0, 0, 0.5, 0.72)
      toDouble.forEach((path) => path.draw(k(0, 0, 0.28, 0.5)))
      doubled.forEach((block) => {
        block.fade(k(0, 0, 0.16, 0.26)).lift(0.25 * bump(k.raw(0, 0, 0.45, 0.8), 0.4))
        land(block, together)
      })
      oneRound.fade(k(0, 0, 0.74, 0.86))
      const turns = [k(0, 1, 0.26, 0.36), k(0, 1, 0.46, 0.58), k(0, 1, 0.7, 0.82)]
      toChain.forEach((path) => path.draw(k(0, 1, 0.13, 0.23)))
      passOn.forEach((path, i) => path.draw(k(0, 1, 0.36 + 0.24 * i, 0.46 + 0.24 * i)))
      chained.forEach((block, i) => {
        block.fade(k(0, 1, 0.1, 0.19)).lift(0.25 * bump(k.raw(0, 1, 0.22 + 0.22 * i, 0.46 + 0.22 * i), 0.4))
        land(block, turns[i], i ? k(0, 1, 0.2, 0.28) * (1 - turns[i]) : 0)
      })
      threeRounds.fade(k(0, 1, 0.84, 0.93))
      const machines = k(0, 2, 0.14, 0.28)
      ;[gpuPlate, many, gpuName].forEach((item) => item.fade(machines))
      ;[cpuPlate, ...few, cpuName].forEach((item) => item.fade(machines))
      // Every cell of the GPU works at once. Each row of the CPU takes its steps one after the other.
      const flash = k(0, 2, 0.4, 0.52)
      for (let i = 0; i < many.count; i++) many.set(i, { color: c.compute, amount: flash, stretch: 0.6 + 0.9 * flash })
      for (const row of few)
        for (let i = 0; i < row.count; i++) {
          const busy = k(0, 2, 0.4 + 0.09 * i, 0.48 + 0.09 * i)
          row.set(i, { color: c.compute, amount: busy, stretch: 0.6 + 0.9 * busy })
        }

      // Step 2. SMs wake up when the kernel reaches them, then one thread fetches its value.
      const awake = k(1, 3, 0.5, 0.88)
      for (let i = 0; i < 132; i++) {
        const [col, row] = [i % 12, Math.floor(i / 12)]
        const near = stagger(awake, Math.hypot(col - 5.5, (row - 5) * 1.3), 9, 0.6)
        const chosen = i === SM ? bump(k.raw(1, 4, 0.36, 1), 0.12) : 0
        sms.set(i, {
          color: c.compute,
          amount: Math.max(0.25 * seated[2], near * (1 - 0.65 * k(1, 4, 0, 0.15)), chosen),
          offset: [col < 6 ? -0.035 : 0.035, 0.45 * chosen, 0],
        })
      }
      cpu.fade(k(1, 3, 0, 0.1) * (1 - k(1, 4, 0, 0.1)))
      const sent = k(1, 3, 0.2, 0.5)
      order.draw(k(1, 3, 0.1, 0.2)).fade(k.on(1, 3) ? 1 - k(1, 3, 0.55, 0.65) : 0)
      kernel.place(order.at(sent)).lift(0.3).fade(k(1, 3, 0.1, 0.18) * (1 - k(1, 3, 0.52, 0.6)))
      million.fade(k(1, 3, 0.62, 0.76) * (1 - k(1, 4, 0, 0.1)))
      const reading = k(1, 4, 0.16, 0.4)
      const storing = k(1, 4, 0.62, 0.84)
      const at42 = (value) => t('no. 42: ', 'n° 42 : ') + value
      number
        .write(at42(k(1, 4, 0.5, 0.54) > 0.5 ? 14 : 7))
        .place(trip.at(reading * (1 - storing)))
        .lift(0.15)
        .fade(k(1, 4, 0.1, 0.16) * (1 - k(1, 4, 0.82, 0.87)))
      trip.draw(k(1, 4, 0.06, 0.16)).fade(k.on(1, 4) ? 0.8 : 0)
      work.fade(k(1, 4, 0.5, 0.6) * (1 - k(2, 0, 0, 0.08)))
      // The stack shows the value it holds, then the result once it has landed.
      const shown = k(1, 4, 0.03, 0.08) * (1 - k(2, 0, 0, 0.08))
      if (shown > 0.5) caps[4].write(at42(storing > 0.99 ? 14 : 7).replace(/\s?: /, '\n= '))
      caps[4].tone(c.value, shown).glow(k.on(1, 4) ? Math.max(bump(k.raw(1, 4, 0.04, 0.3), 0.3), 0.6 * k(1, 4, 0.8, 0.88)) : 0)

      // Step 3. One SM grows out of the die. Its lanes take the threads row by row.
      const open = k(2, 0, 0.04, 0.3)
      sm.place(mix(smAt.x, 0, open), mix(0.5, 2.6, open), mix(smAt.z, 0.2, open)).size(mix(0.03, 1, open)).fade(open * 5)
      if (k.step === 2) kit.focus(0.95 * open, sm)
      const racing = k(2, 2, 0, 0.1)
      laneName.write(lanes === 1 && racing > 0.5 ? t('1 lane calculates, 7 are off', '1 voie calcule, 7 sont éteintes') : laneName.initial).fade(k(2, 0, 0.26, 0.36))
      warpName.fade(k(2, 0, 0.78, 0.88) * (1 - k(2, 1, 0.04, 0.14)))
      ;[fast, slow, ...rowNames].forEach((item) => item.fade(racing))
      const rounds = progress(k)
      const done = roundsDone(k)
      const split1 = k(2, 1, 0.16, 0.28) * (1 - k(2, 1, 0.52, 0.6))
      const split2 = k(2, 1, 0.52, 0.6) * (1 - racing)
      split.fade(k(2, 1, 0.16, 0.28) * (1 - racing))
      // How much a column calculates or waits during the divergence.
      const active = (col) => (col % 2 ? split1 : split2)
      const idle = (col) => (col % 2 ? split2 : split1)
      calculators.forEach((block, i) => {
        const off = lanes === 1 && i > 0 ? racing : 0
        const hit = i < lanes && rounds < 32 / lanes ? bump(rounds % 1, 0.4) * Math.sign(rounds) : 0
        block.tone(idle(i) ? c.alert : c.base, Math.max(idle(i), off)).glow(Math.max(hit, 0.5 * active(i)))
        if (idle(i) > 0.5) block.write(t('waits', 'attend'))
        else if (off > 0.5) block.write('')
        else if (i % 2 === 0 && split2 > 0.5) block.write('+ 1')
      })
      threads.forEach((block, i) => {
        const [col, row] = [i % 8, Math.floor(i / 8)]
        const fall = stagger(k.raw(2, 0, 0.36, 0.78), i, 32, 0.8)
        const turn = Math.floor(i / lanes)
        const u = Math.min(1, Math.max(0, rounds - turn))
        // The number stops in front of its lane, so that « × 2 » stays readable above it.
        const over = kit.ease(u / 0.38) * (1 - kit.ease((u - 0.62) / 0.38))
        const lane = i % lanes
        block
          .move((W(lane) - W(col)) * over, 0.36 * over + 0.12 * active(col), (-1.48 - R(row)) * over)
          // They grow in place. A thread that falls from above would cross the row behind it.
          .size(mix(0.3, 1, fall))
          .fade(fall * 8)
          .write(String((i + 1) * (u > 0.5 ? 2 : 1)))
          .tone(u > 0.5 ? c.compute : c.alert, u > 0.5 ? kit.ease((u - 0.5) * 5) : idle(col) * 0.85)
      })
      // The bar of the chosen setting fills round by round. The other one follows, to compare.
      const wide = lanes === 8
      const other = wide ? k(2, 2, 0.73, 0.9) : k(2, 2, 0.91, 0.96)
      const fill = (cells, color, i, amount) => cells.set(i, { color, amount: amount * 0.95, stretch: 0.5 + 0.8 * amount })
      for (let i = 0; i < 4; i++) fill(fast, c.compute, i, wide ? +(i < done) : stagger(other, i, 4, 0.6))
      for (let i = 0; i < 32; i++) fill(slow, c.alert, i, wide ? stagger(other, i, 32, 0.6) : +(i < done))
      fastSum.fade(wide ? k(2, 2, 0.68, 0.74) : k(2, 2, 0.94, 0.98))
      slowSum.fade(wide ? k(2, 2, 0.88, 0.94) : k(2, 2, 0.9, 0.94))
    },
  }
}

// A claw machine learns "pick the blue cube". Blue was always on the left: 95% on the usual test, 50% on a balanced one.
export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, ease, stagger, bump } = kit
  const pct = (v) => n(v, 0) + t('%', ' %')
  // The learner picks a policy: its success when the target is on the left, then on the right.
  // They can also swap the cubes, or ask for the red one.
  const policies = { left: [1, 0], reads: [1, 0.8] }
  let policy = 'left'
  let asked = 'blue'
  const onLeft = kit.smooth(1)
  const onRight = kit.smooth(0)
  const swap = kit.smooth(1)
  const aim = kit.smooth(-1)
  const again = kit.smooth(0) // Lifts the claw, so that every choice replays the gesture.

  const wall = kit.wall({ w: 15.4, h: 7.9, at: [0.05, 0.3] })

  // ---- The claw machine. One cell of its ruler is 4 cm wide. ----
  const MID = -4.6
  const Z = 1
  const station = kit.group({})
  const wish = t(['“pick the blue cube”', '“pick the red cube”'], ['« prends le cube bleu »', '« prends le cube rouge »'])
  const order = kit.block({ parent: station, at: [MID, 3.05, 0.3], size: [5.4, 0.84, 0.5], color: c.base, face: 'front', text: wish[0], textSize: 0.42 })
  const table = kit.block({ parent: station, at: [MID, -2.4, 1], size: [5.7, 1, 2.4], color: c.base })
  const posts = [-1, 1].map((side) => kit.block({ parent: station, at: [MID + side * 2.7, 0.05, Z], size: [0.16, 3.9, 0.16], color: c.base }))
  const rail = kit.block({ parent: station, at: [MID, 2, Z], size: [5.6, 0.18, 0.3], color: c.base })
  const ruler = [-8, -4, 0, 4, 8].map((cm, i) =>
    kit.block({ at: [MID + i - 2, -2.42, 2.24], size: [0.95, 0.6, 0.12], color: c.deep, face: 'front', text: (cm > 0 ? '+' : '') + n(cm), textSize: 0.36 }),
  )
  const unit = kit.label({ at: [MID + 2.95, -2.42, 2.3], anchor: 'left', style: 'plain', size: 's', color: c.muted, text: 'cm' })
  const cube = (color) => kit.block({ parent: station, at: [MID, -1.5, Z], size: [0.8, 0.8, 0.8], color, radius: 0.08 })
  const blue = cube(c.memory)
  const red = cube(c.alert)
  const carriage = kit.block({ parent: station, at: [MID, 2, Z], size: [0.7, 0.42, 0.5], color: c.metal })
  const pole = kit.block({ parent: station, at: [MID, 0, Z], size: [0.18, 3, 0.18], color: c.metal })
  const hand = kit.group({ parent: station })
  kit.block({ parent: hand, at: [0, -0.02, 0], size: [0.5, 0.36, 0.5], color: c.base })
  kit.block({ parent: hand, at: [0, -0.3, 0], size: [1.4, 0.2, 0.5], color: c.metal })
  const fingers = [-1, 1].map(() => kit.block({ parent: hand, size: [0.15, 0.78, 0.42], color: c.metal }))
  function claw(x, down, closed) {
    const y = mix(0.9, -0.68, down)
    hand.place(x, y, Z)
    pole.place(x, y + 1.5, Z).stretch((2 - y) / 3)
    carriage.place(x, 2, Z)
    fingers.forEach((finger, i) => finger.place((i ? 1 : -1) * mix(0.62, 0.48, closed), -0.74, 0))
    return y
  }
  const stick = kit.group({ at: [MID + 2.35, -1.86, 1.75] })
  kit.block({ parent: stick, at: [0, 0.06, 0], size: [0.62, 0.14, 0.62], color: c.deep })
  const lever = kit.group({ parent: stick, at: [0, 0.12, 0] })
  kit.block({ parent: lever, at: [0, 0.32, 0], size: [0.1, 0.64, 0.1], color: c.metal })
  kit.ball({ parent: lever, at: [0, 0.7, 0], r: 0.18, color: c.value })
  const verdict = kit.label({ at: [MID - 1, -2.3, 2.3], text: t('blue: success', 'bleu : réussi'), color: c.compute })
  const travel = kit.path([[MID, -1.82, 2.05], [MID - 1, -1.82, 2.05]], { color: c.value, width: 0.05, arrow: true })

  // ---- Step 1. The photo and the words become one row of vectors ----
  const picture = kit.group({ at: [0.75, 2.3, 0.1] })
  const paper = kit.block({ parent: picture, size: [3.6, 2.36, 0.1], color: '#dbe7ee' })
  const pixels = kit.cells({ parent: picture, at: [0, 0, 0.14], cols: 6, rows: 4, size: [0.47, 0.47, 0.16], gap: 0.03, color: c.deep, plane: 'wall' })
  const hues = ['#1d3c54', c.metal, '#1d3c54', c.memory, c.base, c.alert]
  const region = (i) => Math.floor((i % 6) / 2) + 3 * Math.floor(Math.floor(i / 6) / 2)
  const shade = (i) => 0.25 + 0.75 * Math.abs(Math.sin(i * 12.9 + 3))
  const words = t(['pick', 'the', 'blue', 'cube'], ['prends', 'le', 'cube', 'bleu']).map((text, i) =>
    kit.block({ at: [3.4 + 1.14 * i, 2.3, 0.25], size: [1.08, 0.7, 0.4], color: text === 'blue' || text === 'bleu' ? c.memory : c.base, face: 'front', text, textSize: 0.32 }),
  )
  const slotOf = (j) => (j - 2.5) * 0.6
  const column = (options) => kit.cells({ gap: 0.05, color: c.deep, plane: 'wall', ...options })
  const raw = column({ at: [0.75, 0.5, 0.2], cols: 6, rows: 6, size: [0.36, 0.1, 0.24] })
  const seen = column({ at: [0.75, -1.05, 0.2], cols: 6, rows: 4, size: [0.36, 0.17, 0.24] })
  const said = words.map((_, i) => column({ at: [3.4 + 1.14 * i, -1.05, 0.2], cols: 1, rows: 4, size: [0.36, 0.17, 0.24] }))
  const projection = kit.block({ at: [0.75, -0.27, 0.35], size: [3.6, 0.46, 0.6], color: c.weight, face: 'front', text: 'projection', textSize: 0.34 })
  const model = kit.block({ at: [3.15, -2.3, 0.35], size: [8.4, 0.9, 0.6], color: c.weight, face: 'front', text: t('VLA: vision, language, action', 'VLA : vision, langage, action'), textSize: 0.46 })
  const single = kit.label({ at: [2.85, 0.5, 0.4], anchor: 'left', size: 's', color: c.value, text: t('1 region = 1 vector', '1 région = 1 vecteur') })
  const action = kit.token({ at: [0, 0, 0], text: t('bin −4 cm', 'case −4 cm') })

  const pincer = (options) => {
    const grip = kit.group(options)
    kit.block({ parent: grip, at: [0, 0.03, 0], size: [0.62, 0.09, 0.1], color: c.metal })
    const jaws = [-1, 1].map(() => kit.block({ parent: grip, size: [0.08, 0.32, 0.1], color: c.metal }))
    return { grip, close: (k) => jaws.forEach((jaw, j) => jaw.place((j ? 1 : -1) * mix(0.29, 0.23, k), -0.17, 0)) }
  }

  // ---- Step 2. Two ways to draw the same gesture ----
  const grid = { left: 1.05, right: 5.3, y: 0.05, pitch: 0.54 }
  const spot = (cx, [gx, gy], z = 0.42) => [cx + (gx - 3) * grid.pitch, grid.y + (3 - gy) * grid.pitch, z]
  const gesture = Array.from({ length: 8 }, (_, i) => [6 * (1 - i / 7) ** 1.2, 6 * (i / 7) ** 1.7])
  const snapped = gesture.map((p) => p.map(Math.round))
  const noise = [[1.2, 4.9], [5.4, 3.3], [0.4, 1.1], [4.3, 5.6], [2.6, 0.3], [5.7, 5.1], [3.3, 3.2], [1.9, 2.2]]
  const squares = kit.cells({ at: [grid.left, grid.y, 0.12], cols: 7, rows: 7, size: [0.49, 0.49, 0.2], gap: 0.05, color: c.deep, plane: 'wall' })
  const sheet = kit.block({ at: [grid.right, grid.y, 0.08], size: [3.78, 3.78, 0.14], color: c.deep })
  const goals = [grid.left, grid.right].map((cx) => kit.block({ at: spot(cx, [0, 6], 0.3), size: [0.46, 0.46, 0.3], color: c.memory }))
  const jumps = snapped.map(() => kit.ball({ r: 0.13 }))
  const dots = noise.map(() => kit.ball({ r: 0.13 }))
  const stairs = kit.path(snapped.map((p) => spot(grid.left, p, 0.34)), { color: c.value, width: 0.045 })
  const reach = snapped.map((p, i) => (i ? Math.hypot(p[0] - snapped[i - 1][0], p[1] - snapped[i - 1][1]) : 0)).map((_, i, all) => all.slice(0, i + 1).reduce((a, b) => a + b, 0))
  const curve = kit.path(gesture.map((p) => spot(grid.right, p, 0.34)), { color: c.value, width: 0.045, smooth: true })
  const runners = [0, 1].map(() => pincer({}))
  const methods = [
    kit.label({ at: [grid.left, 2.55, 0.3], text: t('OpenVLA: bins', 'OpenVLA : des cases') }),
    kit.label({ at: [grid.right, 2.55, 0.3], text: t('π₀: flow matching', 'π₀ : flow matching') }),
  ]
  const passes = [0, 1, 2, 3].map((i) =>
    kit.block({ at: [grid.right + (i - 1.5) * 0.95, -2.45, 0.3], size: [0.84, 0.6, 0.4], color: c.weight, face: 'front', text: String(i + 1), textSize: 0.38 }),
  )
  const cost = kit.label({ at: [grid.right, -3.1, 0.4], text: t('4 steps, 4 computations', '4 étapes, 4 calculs'), color: c.weight, size: 's' })
  const same = kit.label({ at: [grid.left, -2.45, 0.4], text: t('same start,\nsame cube', 'même départ,\nmême cube'), color: c.compute })

  // ---- Step 3. An episode: each photo with the command of the same instant ----
  const W = 1.95
  const slot = (i) => 0.02 + 2.09 * i
  const frames = [0, 1, 2, 3].map((i) => {
    const group = kit.group({ at: [slot(i), 1.35, 0.15] })
    const border = kit.block({ parent: group, size: [W, 1.5, 0.12], color: '#dbe7ee' })
    kit.block({ parent: group, at: [0, 0, 0.04], size: [W * 0.91, 1.32, 0.1], color: c.deep })
    kit.block({ parent: group, at: [0, -0.55, 0.09], size: [W * 0.84, 0.1, 0.06], color: c.base })
    const mini = (color) => kit.block({ parent: group, size: [0.38, 0.38, 0.12], color, radius: 0.03 })
    return { group, border, blue: mini(c.memory), red: mini(c.alert), ...pincer({ parent: group }) }
  })
  // Where the blue and red cubes stand in each demonstration, then where they stand once the demonstrations vary.
  const demos = [[-0.46, 0.46], [-0.56, 0.12], [-0.28, 0.56], [-0.5, 0.26]]
  const mixed = [[-0.46, 0.46], [0.52, -0.3], [-0.28, 0.56], [0.36, -0.5]]
  const stand = (i) => [0.4 + 2.52 * (i % 2), 1.2 - 2.02 * Math.floor(i / 2), 0.15]
  const shown = kit.label({ at: [1.66, 2.62, 0.3], text: t('its 4 demonstrations', 'ses 4 démonstrations') })
  const heights = [0.5, 0.24, -0.04, -0.04]
  const verbs = t(['lower', 'lower', 'close', 'lift'], ['baisser', 'baisser', 'fermer', 'lever'])
  const commands = verbs.map((text, i) => kit.block({ at: [slot(i), -0.6, 0.25], size: [1.88, 0.74, 0.36], color: c.value, face: 'front', text, textSize: 0.38 }))
  const stamps = [0, 1, 2, 3].map((s, i) => kit.label({ at: [slot(i), 0.28, 0.4], style: 'plain', size: 's', text: `${s} s` }))
  const sides = [0, 1, 2, 3].map((i) => kit.label({ at: [slot(i), 0.12, 0.4], text: t('left', 'gauche') }))
  const episode = kit.label({ at: [3.15, 2.6, 0.3], text: t('one episode', 'un épisode') })
  const shifted = kit.label({ at: [3.15, -1.55, 0.4], text: t('commands one photo early', 'commandes en avance d’une photo'), color: c.alert })

  // ---- Step 4. Whole episodes for the test, then 100 trials twice ----
  const film = (size, color, z) => kit.cells({ at: [3.15, 1.1, z], cols: 8, rows: 5, size, gap: 0.1, color, plane: 'wall' })
  const stills = film([0.8, 0.5, 0.1], '#dbe7ee', 0.12)
  const inner = film([0.7, 0.4, 0.1], c.deep, 0.15)
  const blues = film([0.17, 0.17, 0.1], c.memory, 0.19)
  const reds = film([0.17, 0.17, 0.1], c.alert, 0.19)
  const claws = film([0.26, 0.05, 0.1], c.metal, 0.19)
  const layouts = [...demos, [-0.38, 0.4]]
  const training = kit.label({ at: [-0.75, 3, 0.3], anchor: 'left', size: 's', text: t('training: 4 episodes', 'entraînement : 4 épisodes') })
  const alike = kit.label({ at: [5.12, 3, 0.6], size: 's', color: c.value, text: t('almost identical', 'presque pareilles') })
  const testing = kit.label({ at: [-0.75, -0.95, 0.3], anchor: 'left', size: 's', color: c.compute, text: t('test: 1 whole episode', 'test : 1 épisode entier') })

  // Trials with the target on the left fill the left columns, the others fill the right ones.
  const exams = [95, 50].map((count, b) => {
    const y = b ? -1.45 : 2.15
    const right = -0.85 + 0.24 + (b ? 16 : 19.5) * 0.3
    return {
      count,
      cells: kit.cells({ at: [2.27, y, 0.2], cols: 20, rows: 5, size: [0.25, 0.25, 0.24], gap: 0.05, color: c.base, plane: 'wall' }),
      board: kit.block({ at: [6.55, y, 0.25], size: [1.9, 1.45, 0.3], color: c.deep, face: 'front', text: pct(count), textSize: 0.72, textColor: c.value }),
      name: kit.label({ at: [-0.85, y + 1.3, 0.4], anchor: 'left', size: 's', text: b ? t('balanced test', 'test équilibré') : t('first test', 'premier test') }),
      unit: kit.label({ at: [6.2, y + 1.3, 0.4], style: 'plain', size: 's', text: t('success', 'réussite') }),
      sides: [
        kit.label({ at: [-0.97, y - 1.2, 0.4], anchor: 'left', size: 's', text: t(`${count} left`, `${count} à gauche`) }),
        kit.label({ at: [right, y - 1.2, 0.4], size: 's', text: t(`${100 - count} right`, `${100 - count} à droite`) }),
      ],
    }
  })

  const RIGHT = [-0.95, -2.1, 0, 7.2, 3.3, 0.6]
  const close = { on: [order, table, rail, shown, [-0.85, -1.8, 0, 4.1, 2.2, 0.4]], yaw: -8, pitch: 8, pad: 0.04 }
  const reading = { on: [picture, words, model], yaw: 6, pitch: 6 }
  const all = { on: [wall], yaw: -5, pitch: 6, pad: 0.02 }
  const drawing = { on: [squares, sheet, methods, passes, cost], yaw: 7, pitch: 6 }
  const strip = { on: [frames.map((f) => f.group), commands, episode, shifted], yaw: 5, pitch: 6 }
  const pairs = { on: [frames.map((f) => f.group), sides, episode], yaw: 5, pitch: 6 }
  const hold = { on: [RIGHT, training, testing], yaw: 5, pitch: 6 }

  // Where the requested cube stands, and where the claw goes.
  const wanted = () => ((asked === 'blue') === (swap.target === 1) ? 1 : -1)
  const replay = (change, message) => () => {
    change()
    kit.goto(3, 3)
    onLeft.to(policies[policy][0])
    onRight.to(policies[policy][1])
    aim.to(policy === 'reads' ? wanted() : -1)
    again.set(1)
    again.to(0)
    kit.say(message())
  }

  return {
    steps: [
      {
        title: t('From a sentence to a movement', 'De la consigne au mouvement'),
        beats: [
          {
            shot: close,
            say: t(
              'In every demonstration, the blue cube sits on the left. Told to pick the blue cube, the robot succeeds.',
              'Dans toutes les démonstrations, le cube bleu est à gauche. On demande le cube bleu, et le robot réussit.',
            ),
          },
          {
            shot: reading,
            say: t(
              'A **VLA** model reads an image and an instruction. Each region of the image becomes a **vector**, a list of numbers.',
              'Un modèle **VLA** lit une image et une consigne. Chaque région de l’image devient un **vecteur**, une liste de nombres.',
            ),
          },
          {
            say: t(
              'Words become vectors too. A **projection** gives the image vectors the same format, so the model reads a single row.',
              'Les mots deviennent aussi des vecteurs. Une **projection** met ceux de l’image au même format : le modèle lit une seule suite.',
            ),
          },
          {
            shot: all,
            say: t(
              'The model outputs an action **token**, here the bin −4 cm. The bin turns back into a command: 4 cm to the left.',
              'Le modèle produit un **token** d’action, ici la case −4 cm. La case redevient une commande : 4 cm vers la gauche.',
            ),
          },
        ],
      },
      {
        title: t('Two ways to produce the gesture', 'Deux façons de produire le geste'),
        beats: [
          {
            shot: drawing,
            say: t(
              'OpenVLA can only output **bins**. The gesture jumps from one fixed value to the next.',
              'OpenVLA ne peut produire que des **cases**. Le geste saute d’une valeur fixe à la suivante.',
            ),
          },
          {
            say: t(
              'π₀ starts from **noise**: eight positions drawn at random. They do not form any gesture yet.',
              'π₀ part du **bruit** : huit positions tirées au hasard. Elles ne forment encore aucun geste.',
            ),
          },
          {
            say: t(
              'The network moves them step by step toward a smooth gesture. This is **flow matching**. Four steps cost four computations.',
              'Le réseau les déplace peu à peu vers un geste continu. C’est le **flow matching**. Quatre étapes coûtent quatre calculs.',
            ),
          },
          {
            say: t(
              'To compare two policies, keep the same start and the same goal. The **LeRobot** library helps record and test them.',
              'Pour comparer deux politiques, garde le même départ et le même but. La bibliothèque **LeRobot** aide à les enregistrer et à les tester.',
            ),
          },
        ],
      },
      {
        title: t('A useful demonstration', 'Une démonstration exploitable'),
        beats: [
          {
            shot: all,
            say: t(
              'In **teleoperation**, a person guides the claw. Each photo is stored with its command. The whole trial is an **episode**.',
              'En **téléopération**, une personne guide la pince. Chaque photo est rangée avec sa commande. L’essai entier forme un **épisode**.',
            ),
          },
          {
            shot: strip,
            say: t(
              'Here the commands slip by one photo. “Close” lands on a claw still in the air: the model learns the **wrong gesture**.',
              'Ici, les commandes glissent d’une photo. « Fermer » tombe sur une pince encore en l’air : le modèle apprend un **mauvais geste**.',
            ),
          },
          {
            shot: pairs,
            say: t(
              'If blue is always on the left, the model can ignore the words. Show **several layouts** for the same instruction.',
              'Si le bleu est toujours à gauche, le modèle peut ignorer les mots. Montre **plusieurs dispositions** pour la même consigne.',
            ),
          },
        ],
      },
      {
        title: t('A test that exposes the shortcut', 'Un test qui démasque le raccourci'),
        beats: [
          {
            shot: hold,
            say: t(
              'Two neighboring photos look almost the same. Keep **whole episodes** for the test, never seen in training.',
              'Deux photos voisines se ressemblent presque trait pour trait. Garde des **épisodes entiers** pour le test, jamais vus à l’entraînement.',
            ),
          },
          {
            shot: close,
            say: t(
              'This robot only ever saw blue on the left. Swap the cubes: it still goes **left** and takes the red one. It had learned the place.',
              'Ce robot n’a vu le bleu qu’à gauche. On échange les cubes : il va encore **à gauche** et prend le rouge. Il avait appris la place.',
            ),
          },
          {
            shot: all,
            say: t(
              'In 100 trials with 95 targets on the left, “always left” scores **95%**. The score hides the shortcut.',
              'Sur 100 essais dont 95 cibles à gauche, « toujours à gauche » obtient **95 %**. Le score cache le raccourci.',
            ),
          },
          {
            say: t(
              'With 50 targets on each side, the same policy falls to **50%**. The balanced test exposes it.',
              'Avec 50 cibles de chaque côté, la même politique tombe à **50 %**. Le test équilibré la démasque.',
            ),
          },
        ],
      },
    ],
    explore: [3, 3, 1],
    hint: t(
      'Pick a policy, then ask for the red cube without moving anything. Does the claw change cubes? Predict, then try.',
      'Choisis une politique, puis demande le cube rouge sans rien déplacer. La pince change-t-elle de cube ? Prédis, puis essaie.',
    ),
    buttons: [
      {
        label: t('Policy: always left', 'Politique : toujours à gauche'),
        on: () => policy === 'left',
        run: replay(
          () => (policy = 'left'),
          () => t('95% on the first test, 50% on the balanced one. It never needs the instruction.', '95 % au premier test, 50 % au test équilibré. Elle n’a jamais besoin de la consigne.'),
        ),
      },
      {
        label: t('Policy: follows the color', 'Politique : suit la couleur'),
        on: () => policy === 'reads',
        run: replay(
          () => (policy = 'reads'),
          () =>
            t(
              'It succeeds on every left target and on 80% of the right ones: 99%, then 90% on the balanced test.',
              'Elle réussit toutes les cibles à gauche et 80 % de celles à droite : 99 %, puis 90 % au test équilibré.',
            ),
        ),
      },
      {
        label: t('Ask for the red cube', 'Demander le cube rouge'),
        on: () => asked === 'red',
        run: replay(
          () => (asked = asked === 'red' ? 'blue' : 'red'),
          () =>
            policy === 'reads'
              ? t('Only the words changed, and the claw changes cubes. This policy uses the instruction.', 'Seuls les mots ont changé, et la pince change de cube. Cette politique utilise la consigne.')
              : t('Only the words changed, and the claw repeats the same gesture. This policy ignores the instruction.', 'Seuls les mots ont changé, et la pince refait le même geste. Cette politique ignore la consigne.'),
        ),
      },
      {
        label: t('Swap the two cubes', 'Échanger les deux cubes'),
        on: () => swap.target === 0,
        run: replay(
          () => swap.to(1 - swap.target),
          () => {
            const color = asked === 'blue' ? t('blue', 'bleu') : t('red', 'rouge')
            const Color = color[0].toUpperCase() + color.slice(1)
            return wanted() > 0
              ? t(
                  `${Color} is now on the right. “${Color}” and “left” point to different cubes, so this trial tells them apart.`,
                  `Le ${color} passe à droite. « ${Color} » et « à gauche » désignent des cubes différents : cet essai les distingue.`,
                )
              : t(
                  `${Color} is now on the left. “${Color}” and “left” point to the same cube, so this trial cannot tell them apart.`,
                  `Le ${color} passe à gauche. « ${Color} » et « à gauche » désignent le même cube : cet essai ne les distingue pas.`,
                )
          },
        ),
      },
    ],
    reset() {
      policy = 'left'
      asked = 'blue'
      onLeft.set(1)
      onRight.set(0)
      swap.set(1)
      aim.set(-1)
      again.set(0)
    },
    update(k) {
      // ---- The claw machine ----
      // The learner's choices belong to the last picture. The lesson itself always tells the same story.
      const free = k.on(3, 3)
      const swapped = k(3, 1, 0.12, 0.34) * (free ? swap.value : 1)
      const arc = Math.sin(Math.PI * clamp(swapped))
      const moving = free ? clamp(Math.max(Math.abs(aim.value - aim.target) * 1.5, Math.abs(swap.value - swap.target) * 3, again.value * 1.4)) : 0
      const go = [k(0, 0, 0.36, 0.47), k(0, 1, 0.12, 0.18), k(0, 3, 0.7, 0.88), k(2, 2, 0.24, 0.34), k(3, 1, 0.42, 0.56)]
      const x = MID + mix(-go[0] + go[1] - go[2] + go[3], free ? aim.value : -1, go[4])
      const down = k(0, 0, 0.47, 0.58) - 0.75 * k(0, 0, 0.66, 0.8) + 0.75 * k(0, 1, 0, 0.06) - k(0, 1, 0.08, 0.13) + k(2, 0, 0.2, 0.45) - 0.75 * k(2, 0, 0.66, 0.82) + 0.75 * k(2, 2, 0, 0.1) - k(2, 2, 0.14, 0.24) + k(3, 1, 0.56, 0.7) * (1 - moving)
      const closed = k(0, 0, 0.58, 0.64) - k(0, 1, 0.06, 0.08) + k(2, 0, 0.5, 0.58) - k(2, 2, 0.1, 0.14) + k(3, 1, 0.7, 0.78) * (1 - moving)
      const y = claw(x, down, closed)
      const holds = (k(0, 0, 0.58, 0.64) === 1 && k(0, 1, 0, 0.06) < 1) || (k(2, 0, 0.5, 0.58) === 1 && k(2, 2, 0, 0.1) < 1)
      station.fade(1 - k(0, 1, 0.24, 0.36) + k(0, 3, 0, 0.12) - k(1, 0, 0, 0.1) + k(2, 0, 0, 0.12) - k(2, 1, 0, 0.12) + k(3, 1, 0, 0.12))
      blue.place(MID + mix(-1, 1, swapped), holds ? y - 0.82 : -1.5, Z + 0.95 * arc)
      red.place(MID + mix(1, -1, swapped), -1.5, Z - 0.7 * arc)
      const request = free ? asked : 'blue'
      order.write(wish[request === 'red' ? 1 : 0])
      const judged = k(3, 1, 0.8, 0.88)
      const taken = judged > 0 && Math.sign(free ? aim.target : -1) !== (!free || swap.target ? 1 : -1) ? 'red' : 'blue'
      const right = taken === request
      verdict
        .write(taken === 'red' ? (right ? t('red: success', 'rouge : réussi') : t('red: failure', 'rouge : raté')) : right ? t('blue: success', 'bleu : réussi') : t('blue: failure', 'bleu : raté'), right ? c.compute : c.alert)
        .place(judged > 0 ? x : MID - 1, -2.3, 2.3)
        .fade(Math.max(k(0, 0, 0.82, 0.9) * (1 - k(0, 1, 0, 0.06)), judged * (1 - moving)))
      travel.draw(k(0, 3, 0.7, 0.88)).fade(k(0, 3, 0.7, 0.72) * (1 - k(1, 0, 0, 0.08)))
      const guided = k(2, 0, 0.02, 0.12) * (1 - k(2, 1, 0, 0.12))
      stick.fade(guided)
      lever.turn(0, 0, 0.45 * (bump(k.raw(2, 0, 0.16, 0.48), 0.3) - bump(k.raw(2, 0, 0.62, 0.86), 0.3)))

      // ---- Step 1 ----
      const first = k.step === 0 ? 1 : 1 - k(1, 0, 0, 0.08)
      const fly = k(0, 1, 0.17, 0.38)
      picture.place(mix(MID, 0.75, fly), mix(-0.4, 2.3, fly), mix(2, 0.1, fly ** 4)).size(mix(0.5, 1, k(0, 1, 0.26, 0.4))).fade(k(0, 1, 0.13, 0.2) * first)
      const cut = k(0, 1, 0.42, 0.5)
      for (let i = 0; i < 24; i++) {
        const r = region(i)
        pixels.set(i, { color: hues[r], offset: [0.1 * cut * ((r % 3) - 1), 0.1 * cut * (r < 3 ? 0.5 : -0.5), 0] })
      }
      paper.tone(c.deep, 0.3 * cut)
      const lined = k(0, 2, 0.4, 0.62)
      const swallowed = k(0, 3, 0.1, 0.26)
      for (let i = 0; i < 36; i++) {
        const j = i % 6
        const u = stagger(k(0, 1, 0.48, 0.82), j, 6, 0.55)
        const from = [((j % 3) - 1) * 1.1, j < 3 ? 2.35 : 1.25]
        raw.set(i, {
          color: u < 1 ? hues[j] : c.value,
          amount: u < 1 ? 1 : shade(i),
          offset: [mix(from[0], slotOf(j), u) - raw.homes[i].x, (from[1] - 0.5) * (1 - u) - 0.75 * lined, 0.3 * Math.sin(Math.PI * u)],
          scale: clamp(u * 8) * (1 - lined),
        })
      }
      raw.fade(k.step === 0 && k.since(0, 1) ? 1 - lined : 0)
      single.fade(k(0, 1, 0.8, 0.88) * (1 - k(0, 2, 0, 0.1)))
      projection.fade(k(0, 2, 0.08, 0.2) * first).glow(bump(k.raw(0, 2, 0.38, 0.66), 0.3))
      const enter = (cells, u, index, height) => {
        for (let i = 0; i < cells.count; i++)
          cells.set(i, { color: c.value, amount: shade(i * 3 + index * 7), offset: [index ? 0 : slotOf(i % 6) - cells.homes[i].x, height * (1 - u) - 1.2 * swallowed, 0], scale: clamp(u * 6) * (1 - swallowed) })
        cells.fade(u * (1 - swallowed) * first)
      }
      enter(seen, k(0, 2, 0.5, 0.72), 0, 0.75)
      said.forEach((cells, i) => enter(cells, stagger(k(0, 2, 0.1, 0.42), i, 4, 0.6), i + 1, 3))
      words.forEach((word, i) => word.fade(stagger(k(0, 1, 0.16, 0.4), i, 4) * first))
      model.fade(k(0, 1, 0.2, 0.36) * first).glow(bump(k.raw(0, 3, 0.2, 0.46), 0.3))
      const out = k(0, 3, 0.44, 0.64)
      action.place(mix(-0.4, MID - 1, out), mix(-2.3, -1.95, out) + 2.6 * out * (1 - out), 2.5).fade(k(0, 3, 0.4, 0.46) * (1 - k(0, 3, 0.66, 0.72)))
      const measured = k(0, 3, 0.02, 0.12) * first
      ruler.forEach((cell, i) => cell.fade(measured).tone(c.value, i === 1 ? k(0, 3, 0.64, 0.7) : 0))
      unit.fade(measured * (1 - bump(k.raw(0, 3, 0.4, 0.74), 0.2)))

      // ---- Step 2 ----
      const second = k(1, 0, 0.02, 0.12) * (1 - k(2, 0, 0, 0.08))
      squares.fade(second)
      const asleep = 0.75 * (1 - k(1, 1, 0.02, 0.14))
      sheet.fade(second).dim(asleep)
      goals.forEach((goal, i) => goal.fade(second).dim(i ? asleep : 0))
      methods.forEach((method, i) => method.fade(second).dim(i ? asleep : 0))
      const race = k(1, 3, 0.2, 0.7)
      const hop = 7 * k.raw(1, 0, 0.16, 0.86)
      snapped.forEach(([gx, gy], i) => {
        const land = ease(clamp((hop - i + 1) / 0.6))
        const before = spot(grid.left, snapped[Math.max(0, i - 1)])
        const here = spot(grid.left, [gx, gy])
        jumps[i].place(mix(before[0], here[0], land), mix(before[1], here[1], land), here[2] + 0.2 * Math.sin(Math.PI * land)).fade(land > 0 ? second : 0)
        squares.set(gy * 7 + gx, { color: c.value, amount: 0.45 * land })
      })
      const last = Math.min(7, Math.max(0, Math.floor(hop)))
      stairs.draw(mix(reach[last], reach[Math.min(7, last + 1)], ease(clamp((hop - last) / 0.6))) / reach[7]).fade(hop > 0 ? second : 0)
      const phase = 4 * k.raw(1, 2, 0.1, 0.8)
      const step = Math.min(3, Math.floor(phase))
      const flowed = (step + ease(clamp((phase - step) / 0.65))) / 4
      dots.forEach((dot, i) => {
        const a = spot(grid.right, noise[i])
        const b = spot(grid.right, gesture[i])
        const born = stagger(k(1, 1, 0.18, 0.7), i, 8, 0.5)
        dot.place(mix(a[0], b[0], flowed), mix(a[1], b[1], flowed), a[2]).size(born).fade(born * second)
      })
      curve.draw(k(1, 2, 0.8, 0.93)).fade(k(1, 2, 0.8, 0.82) * second)
      passes.forEach((pass, i) => pass.fade(clamp((phase - i) * 5) * second).glow(k.on(1, 2) ? bump(clamp((phase - i) / 0.9), 0.3) : 0))
      cost.fade(k(1, 2, 0.84, 0.94) * second)
      runners.forEach((ball, i) => {
        const u = race * 7
        const at = Math.min(6, Math.floor(u))
        const points = i ? gesture : snapped
        const part = i ? u - at : ease(clamp((u - at) / 0.6))
        const [a, b] = [spot(i ? grid.right : grid.left, points[at], 0.62), spot(i ? grid.right : grid.left, points[at + 1], 0.62)]
        ball.grip.place(mix(a[0], b[0], part), mix(a[1], b[1], part) + 0.16, 0.62).fade(second).dim(i ? asleep : 0)
        ball.close(k(1, 3, 0.7, 0.76))
        goals[i].glow(bump(k.raw(1, 3, 0.68, 0.96), 0.3))
      })
      same.fade(k(1, 3, 0.74, 0.84) * second)

      // ---- Step 3 ----
      const third = 1 - k(3, 0, 0, 0.08)
      const moments = [0.12, 0.32, 0.5, 0.6]
      const slip = k(2, 1, 0.2, 0.45) * (1 - k(2, 2, 0, 0.12))
      const varied = k(2, 2, 0.1, 0.22)
      // Step 1 and the swap show the four demonstrations. In between, the same photos tell one episode.
      const recalled = k.step === 0 ? 1 - k(0, 1, 0, 0.1) : k(3, 1, 0.02, 0.14) * (1 - k(3, 2, 0, 0.08))
      const demo = k.step === 0 || k.since(3, 1)
      shown.fade(demo ? recalled : 0)
      frames.forEach((frame, i) => {
        const u = k(2, 0, moments[i], moments[i] + 0.13)
        const cross = i % 2 && !demo ? k(2, 2, 0.46, 0.74) : 0
        const bend = Math.sin(Math.PI * cross)
        if (demo) frame.group.place(...stand(i)).size(1.2).fade(recalled)
        else frame.group.place(mix(MID - 1, slot(i), u), mix(0, 1.35, u), mix(2, 0.15, u)).size(mix(0.45, 1, u)).fade(clamp(u * 6) * third)
        const [from, to] = [0, 1].map((j) => mix(mix(demos[0][j], demos[i][j], demo ? 1 : varied), mixed[i][j], cross))
        frame.blue.place(from, -0.31, 0.16 + 0.12 * bend)
        frame.red.place(to, -0.31, 0.16)
        frame.grip.place(from, (demo ? heights[2] : mix(heights[i], heights[2], varied)) + 0.3 * bend, 0.2)
        frame.close(i === 3 || demo ? 1 : varied)
        frame.border.glow(k.step === 0 ? bump(k.raw(0, 0, 0.04 + 0.07 * i, 0.18 + 0.07 * i), 0.3) : 0)
        const wrong = i === 1 ? k(2, 1, 0.5, 0.6) * (1 - k(2, 2, 0, 0.12)) : 0
        frame.border.tone(c.alert, wrong)
        stamps[i].fade(u * (1 - varied) * third)
        commands[i].move(-2.09 * slip, 0, 0).tone(c.alert, i === 2 ? wrong || k(2, 1, 0.5, 0.6) * (1 - k(2, 2, 0, 0.12)) : 0)
        commands[i].fade(k(2, 0, moments[i] + 0.08, moments[i] + 0.16) * (1 - varied) * third * (i === 0 ? 1 - slip : 1))
        sides[i].write(cross > 0.5 ? t('right', 'droite') : t('left', 'gauche'), i % 2 && cross > 0.5 ? c.compute : c.text).fade(k(2, 2, 0.2, 0.32) * third)
      })
      episode.write(varied > 0.5 ? t('“pick the blue cube”, 4 episodes', '« prends le cube bleu », 4 épisodes') : t('one episode', 'un épisode')).fade(k(2, 0, 0.8, 0.9) * third)
      shifted.fade(k(2, 1, 0.42, 0.55) * (1 - k(2, 2, 0, 0.1)))

      // ---- Step 4 ----
      const reel = k(3, 0, 0.04, 0.16) * (1 - k(3, 1, 0, 0.12))
      const twin = bump(k.raw(3, 0, 0.16, 0.48), 0.2)
      const apart = k(3, 0, 0.5, 0.76)
      alike.fade(twin * reel)
      for (let i = 0; i < 40; i++) {
        const col = i % 8
        const row = Math.floor(i / 8)
        const place = [(col - 3.5) * 0.98, (2 - row) * 0.62 - (row === 4 ? 1.55 * apart : 0)]
        const put = (cells, dx, dy) => {
          const h = cells.homes[i]
          cells.set(i, { offset: [place[0] + dx - h.x, place[1] + dy - h.y, pair ? 0.35 * twin : 0] })
        }
        const pair = row === 0 && (col === 5 || col === 6)
        const [here, there] = layouts[row].map((v) => 0.42 * v)
        put(stills, 0, 0)
        put(inner, 0, 0)
        put(blues, here, -0.09)
        put(reds, there, -0.09)
        put(claws, here, 0.14 - 0.018 * col)
        if (row === 4) stills.set(i, { color: c.compute, amount: 0.8 * apart })
        if (pair) stills.set(i, { color: c.value, amount: twin })
      }
      ;[stills, inner, blues, reds, claws].forEach((cells) => cells.fade(reel))
      training.fade(reel)
      testing.fade(reel * k(3, 0, 0.7, 0.8))

      const rates = free ? [onLeft.value, onRight.value] : policies.left
      exams.forEach(({ count, cells, board, name, unit: word, sides: ends }, b) => {
        const beat = 2 + b
        const visible = b ? k(3, 3, 0.02, 0.12) : k(3, 2, 0.08, 0.17)
        const wave = k.raw(3, beat, 0.16, 0.8) * 104
        let wins = 0
        for (let i = 0; i < 100; i++) {
          const left = i < count
          const done = clamp((wave - i) / 4)
          const win = left ? clamp(count * rates[0] - i) : clamp((100 - count) * rates[1] - (i - count))
          wins += win * done
          // One column holds five trials, so the wave crosses the grid from left to right.
          cells.set((i % 5) * 20 + Math.floor(i / 5), { color: win > 0.5 ? c.compute : c.alert, amount: done, offset: [left ? -0.12 : 0.12, 0, 0.12 * bump(clamp((wave - i) / 10), 0.4)] })
        }
        ;[cells, board, name, word, ...ends].forEach((item) => item.fade(visible))
        board.write(wave >= 104 ? pct(count * rates[0] + (100 - count) * rates[1]) : wave > 0 ? n(Math.round(wins)) : '')
      })

      // Light what the sentence talks about.
      if (k.on(0, 3)) kit.focus(0.72 * k(0, 3, 0, 0.12), wall, station, ruler, unit, travel, model, action, seen, said)
      if (k.on(2, 0)) kit.focus(0.5 * bump(k.raw(2, 0), 0.1), wall, table, posts, rail, carriage, pole, hand, blue, stick, frames.map((f) => f.group), commands, stamps, episode)
      if (k.on(2, 1)) kit.focus(0.6 * bump(k.raw(2, 1, 0.45, 1), 0.12), wall, frames[1].group, commands[2], stamps[1], shifted)
      if (k.step === 3 && k.beat > 1) kit.focus(0.45 * k(3, 2, 0, 0.1), wall, exams.map((e) => [e.cells, e.board, e.name, e.unit, e.sides]), verdict, order, red, blue, hand)
    },
  }
}

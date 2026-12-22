// Sim-to-real: one robot in two worlds. The cube slips on the real table only, so the simulated friction must vary.
import { Color, ConeGeometry, Mesh, MeshStandardMaterial } from 'three'

// The arm, in the plane of the picture.
const ARM = 1.75
const SHOULDER = [-1.75, 1.2]
const HOME = [-0.35, 2.55]
const CUBE = 0.45
const GRASP = 1
const RISE = 1.44
// The force arrows, without and with their heads.
const FORCE = 1.1
const HEAD = 0.18
const WOOD = '#6e5341'

const ink = new Color()
const blend = (from, to, k) => '#' + ink.set(from).lerp(new Color(to), k).getHexString()

export default function scene(kit) {
  const { t, colors: c, mix, clamp, stagger, bump } = kit
  // What the learner can change: the real cube, the real camera, the cube described in the simulator.
  let real = 'plastic'
  let twin = 'wood'
  const CUBES = { wood: t('wooden cube', 'cube en bois'), plastic: t('plastic cube', 'cube en plastique') }

  // ---- Two copies of the same workcell ----------------------------------------------------------------------
  function world(x, title, simulated) {
    const g = kit.group({ at: [x, 0, 0] })
    const part = (options) => kit.block({ parent: g, ...options })
    const table = part({ at: [0, -0.23, 0], size: [4.7, 0.46, 2.2], color: simulated ? c.base : WOOD, rough: 0.8, face: 'front', text: CUBES[simulated ? 'wood' : 'plastic'], textSize: 0.3 })
    const back = simulated
      ? kit.cells({ parent: g, at: [0, 1.6, -1.05], cols: 10, rows: 7, plane: 'wall', size: [0.43, 0.43, 0.06], gap: 0.035, color: c.plate, shadow: false })
      : part({ at: [0, 1.6, -1.05], size: [4.62, 3.2, 0.06], color: c.deep, shadow: false })
    const name = kit.label({ parent: g, at: [0, 3.4, 0], anchor: 'bottom', text: title, color: simulated ? c.memory : c.text })
    part({ at: [SHOULDER[0], 0.12, 0], size: [1, 0.24, 1], round: true, color: c.base })
    part({ at: [SHOULDER[0], 0.66, 0], size: [0.56, 0.9, 0.56], color: c.base })
    const limb = (depth) => {
      const joint = kit.group({ parent: g })
      kit.block({ parent: joint, at: [ARM / 2, 0, 0], size: [ARM, 0.3, depth], color: c.text, radius: 0.12 })
      kit.block({ parent: joint, size: [0.52, depth + 0.14, 0.52], round: true, turn: [Math.PI / 2, 0, 0], color: c.base })
      return joint
    }
    const upper = limb(0.42)
    const fore = limb(0.32)
    const hand = kit.group({ parent: g, at: [CUBE, GRASP + RISE, 0] })
    kit.block({ parent: hand, size: [0.44, 0.5, 0.44], round: true, turn: [Math.PI / 2, 0, 0], color: c.base })
    kit.block({ parent: hand, at: [0, -0.16, 0], size: [1.42, 0.2, 0.46], color: c.base })
    const fingers = [-1, 1].map((side) => kit.block({ parent: hand, at: [side * 0.6, -0.56, 0], size: [0.16, 0.76, 0.42], color: c.metal }))
    const cube = part({ at: [CUBE, 0.36, 0], size: [0.72, 0.72, 0.72], color: simulated ? c.copper : c.text, rough: simulated ? 0.8 : 0.16 })

    // A camera on a post, and the cone of what it looks at.
    const post = part({ at: [2.05, 1.4, -0.7], size: [0.12, 2.8, 0.12], color: c.base })
    const eye = kit.group({ parent: g, at: [1.85, 2.75, -0.35] })
    kit.block({ parent: eye, size: [0.42, 0.62, 0.42], color: c.base })
    kit.block({ parent: eye, at: [0, -0.36, 0], size: [0.3, 0.16, 0.3], round: true, color: c.memory })
    const cone = new Mesh(new ConeGeometry(0.62, 2.35, 40, 1, true), new MeshStandardMaterial({ color: c.memory }))
    cone.position.y = -1.6
    const beam = kit.custom(cone, { parent: eye })
    // Where the model believes the cube is.
    // It stands in front of the cube, so the angle of the shot shifts it: it is centred on what the learner sees.
    const mark = kit.group({ parent: g, at: [CUBE - (simulated ? 0 : 0.1), 0.54, 0.42] })
    ;[-1, 1].forEach((s) => {
      kit.block({ parent: mark, at: [s * 0.49, 0, 0], size: [0.07, 1.05, 0.07], color: c.value, shadow: false })
      kit.block({ parent: mark, at: [0, s * 0.49, 0], size: [1.05, 0.07, 0.07], color: c.value, shadow: false })
    })

    // Two arrows between the same two heights: equal lengths mean that friction carries the whole weight.
    const arrow = (at, from, to, color) => kit.path([[CUBE + at, from, 0.55], [CUBE + at, to, 0.55]], { parent: g, color, width: 0.05, arrow: true })
    const push = arrow(1.02, 1.15, 1.15 + FORCE, c.compute)
    const pull = arrow(1.42, 1.15 + FORCE + HEAD, 1.15 + HEAD, c.text)
    const names = [
      kit.label({ parent: g, at: [CUBE + 1.02, 2.56, 0.55], anchor: 'bottom', size: 's', text: t('friction', 'frottement'), color: c.compute }),
      kit.label({ parent: g, at: [CUBE + 1.42, 1.04, 0.55], anchor: 'top', size: 's', text: t('weight', 'poids') }),
    ]
    return { g, table, back, name, upper, fore, hand, fingers, cube, post, eye, beam, mark, push, pull, names }
  }
  const sim = world(-2.55, t('Simulator', 'Simulateur'), true)
  const table = world(2.55, t('Real table', 'Vraie table'), false)

  // Two joints reach any point of the plane.
  function pose(w, x, y) {
    const dx = x - SHOULDER[0]
    const dy = y - SHOULDER[1]
    const far = Math.min(Math.hypot(dx, dy), ARM * 1.999)
    const a = Math.atan2(dy, dx) + Math.acos(far / (2 * ARM))
    const elbow = [SHOULDER[0] + ARM * Math.cos(a), SHOULDER[1] + ARM * Math.sin(a)]
    w.upper.place(...SHOULDER, 0).turn(0, 0, a)
    w.fore.place(...elbow, 0).turn(0, 0, Math.atan2(y - elbow[1], x - elbow[0]))
    w.hand.place(x, y, 0)
  }
  // reach, close and lift go from 0 to 1. aim is the error on the position of the cube.
  // stay imposes the height of a cube that slides between the fingers.
  function act(w, { reach, close, lift, aim = 0, hold = true, stay = 0 }) {
    const x = CUBE + aim
    const over = clamp(reach * 2)
    const down = clamp(reach * 2 - 1)
    const top = GRASP + RISE
    pose(w, mix(HOME[0], x, over), mix(mix(HOME[1], top, over), GRASP, down) + RISE * lift)
    w.fingers.forEach((finger, i) => finger.move((i ? -1 : 1) * (aim ? 0.5 : 0.17) * close))
    const fall = clamp((lift - 0.3) / 0.38)
    w.cube.move(0, RISE * (aim ? 0 : hold ? lift : stay || Math.min(lift, 0.3) * (1 - fall * fall)), 0)
  }

  // ---- Step 1: the numbers behind the picture -----------------------------------------------------------------
  const state = kit.label({ at: [2.55, 3.4, 0], anchor: 'bottom', text: t('State of the cube', 'État du cube'), color: c.memory })
  const FACT = [1.42, 3.68]
  const facts = [t('height\n0 cm', 'hauteur\n0 cm'), t('speed\n10 cm per step', 'vitesse\n10 cm par pas')].map((text, i) =>
    kit.block({ at: [FACT[i], 2.65, 0], size: [2.16, 1.2, 0.4], color: c.memory, face: 'front', text, textSize: 0.34 }),
  )
  const added = kit.token({ at: [FACT[1], 1.78, 0.4], text: '+10' })
  // Every step leaves its addition below, so the learner can follow 0, 10, 20, 30 on the final picture.
  const sums = [0, 1, 2].map((i) =>
    kit.block({ at: [1.06 + i * 1.49, -0.24, 0], size: [1.37, 0.98, 0.3], color: c.deep, face: 'front', text: `${i * 10} + 10\n= ${i * 10 + 10} cm`, textSize: 0.29 }),
  )
  const ticks = [0, 1, 2, 3].map((i) => kit.block({ at: [-0.95, (i * RISE) / 3, 0.5], size: [0.34, 0.05, 0.05], color: c.text, shadow: false }))
  const reading = kit.label({ at: [-0.7, 0, 0.5], anchor: 'left', size: 's', text: '30 cm', color: c.value })
  const pour = kit.path([[2.55, 2.0, 0.1], [2.55, 1.56, 0.1]], { color: c.compute, width: 0.05, arrow: true })
  const sensor = kit.label({ at: [2.8, 1.78, 0.1], anchor: 'left', size: 's', text: t('sensor model', 'modèle de capteur'), color: c.compute })
  const screen = kit.block({ at: [2.55, 0.42, -0.06], size: [4.3, 2.1, 0.12], color: c.deep })
  const COLS = 16
  const ROWS = 8
  const TABLETOP = blend(c.base, c.text, 0.28)
  const pixels = kit.cells({ at: [2.55, 0.42, 0.08], cols: COLS, rows: ROWS, plane: 'wall', size: [0.23, 0.21, 0.1], gap: 0.025, color: c.deep, radius: 0.02 })
  // The image drawn from a height of 30 cm, one row of pixels per 10 cm: a table, the cube, the gripper.
  const paint = (col, row) => {
    if (row > 5) return TABLETOP
    if ((row === 1 || row === 2) && (col === 8 || col === 9)) return c.copper
    if ((row === 0 && col > 6 && col < 11) || (row === 1 && (col === 7 || col === 10))) return c.metal
    return c.plate
  }

  // ---- Step 2: both trials, stage by stage ----------------------------------------------------------------------
  const PHASES = [t('1 See', '1 Voir'), t('2 Reach', '2 Atteindre'), t('3 Close', '3 Serrer'), t('4 Lift', '4 Lever')]
  const px = (i) => -1.72 + i * 1.86
  const phases = PHASES.map((text, i) => kit.block({ at: [px(i), -0.92, 1.1], size: [1.74, 0.5, 0.3], color: c.base, face: 'front', text, textSize: 0.31 }))
  const lamps = [0, 1].map((row) =>
    PHASES.map((_, i) => kit.block({ at: [px(i), -1.5 - row * 0.52, 1.1], size: [1.74, 0.44, 0.3], color: c.deep, face: 'front', text: '', textSize: 0.34 })),
  )
  const heads = [sim, table].map((w, row) =>
    kit.label({ at: [-2.75, -1.5 - row * 0.52, 1.1], anchor: 'right', style: 'plain', size: 's', text: w.name.initial, color: w.name.initialColor }),
  )
  const flag = kit.label({ at: [px(3), -2.36, 1.1], anchor: 'top', text: t('first mismatch', 'premier écart'), color: c.alert })

  // ---- Step 3: one simulated world becomes many ------------------------------------------------------------------
  const board = kit.wall({ w: 11.4, h: 6.5, z: -1.2, at: [0, 0.42] })
  // Columns go from no friction to strong friction. Rows go from bright to dark.
  const X = [-3.75, -1.25, 1.25, 3.75]
  const Y = [2.05, 0.35, -1.35]
  // The three looks first stand side by side, larger, before they become rows.
  const WIDE = 3.5
  const LARGE = 1.64
  // Backdrop, table, cube and gripper of each row. The middle row is the original.
  const LOOKS = [
    ['#6d92ad', c.text, '#e3a878', c.deep],
    ['#24455f', c.base, c.copper, c.text],
    ['#0b1a27', '#1d3346', '#6b4a30', '#50687a'],
  ]
  const lights = [t('bright light', 'lumière forte'), t('original', 'd’origine'), t('dim light', 'lumière faible')].map((text, i) =>
    kit.label({ at: [(i - 1) * WIDE, -1.1, -0.4], anchor: 'top', text }),
  )
  const band = kit.block({ at: [X[1], 0.62, -1.12], size: [2.36, 5.5, 0.12], color: c.text, shadow: false })
  const bandName = kit.label({ at: [X[1], 3.5, -1], anchor: 'bottom', text: t('the real table', 'la vraie table') })
  const axis = kit.path([[-4.95, -1.86, -0.9], [5.1, -1.86, -0.9]], { color: c.value, width: 0.04, arrow: true })
  const ends = [
    kit.label({ at: [-4.95, -2.02, -0.9], anchor: 'left', size: 's', text: t('no friction', 'frottement nul'), color: c.value }),
    kit.label({ at: [5.1, -2.02, -0.9], anchor: 'right', size: 's', text: t('strong', 'fort'), color: c.value }),
  ]
  // The grip is what the model learns. The range is what the person who trains it chooses.
  const grip = kit.label({ at: [(X[2] + X[3]) / 2, 3.5, -1], anchor: 'bottom', text: t('soft grip', 'prise douce') })
  const range = kit.block({ at: [(X[1] + X[3]) / 2, -1.86, -0.86], size: [X[3] - X[1] + 2.1, 0.13, 0.13], color: c.compute, shadow: false })
  const rangeName = kit.label({ at: [(X[1] + X[3]) / 2, -2.02, -0.8], size: 's', text: t('plausible range', 'plage plausible'), color: c.compute })
  const many = (...size) => kit.cells({ cols: 4, rows: 3, plane: 'wall', size, gap: 0.05 })
  const rooms = many(2.02, 1.5, 0.08)
  const tiles = many(2.02, 0.14, 0.7)
  const cubes = many(0.5, 0.5, 0.5)
  const palms = many(1.02, 0.14, 0.34)
  const jaws = [many(0.12, 0.5, 0.3), many(0.12, 0.5, 0.3)]
  const put = (cells, i, x, y, z, color, scale) => {
    const home = cells.homes[i]
    cells.set(i, { offset: [x - home.x, y - home.y, z - home.z], color, scale })
  }

  // ---- Step 4: one hundred trials per world ----------------------------------------------------------------------
  const COL = [-2.95, 0.3, 3.55]
  const ROW = [1.75, -1.25]
  const SCORES = [
    [98, 64],
    [90, 81],
    [50, 50],
  ]
  const titles = [t('A: one world', 'A : un monde'), t('B: variants', 'B : variantes'), 'C'].map((text, i) =>
    kit.block({ at: [COL[i] - 0.1, 3.3, -0.8], size: [2.3, 0.54, 0.4], color: c.weight, face: 'front', text, textSize: 0.34 }),
  )
  const trials = COL.map((x) =>
    ROW.map((y) => kit.cells({ at: [x - 0.1, y, -0.9], cols: 10, rows: 10, plane: 'wall', size: [0.19, 0.19, 0.16], gap: 0.032, color: c.deep, radius: 0.03 })),
  )
  const scores = COL.map((x, i) =>
    ROW.map((y, row) => kit.label({ at: [x + 1.08, y, -0.8], anchor: 'left', text: String(SCORES[i][row]), color: c.compute })),
  )
  const gaps = COL.map((x, i) => kit.label({ at: [x - 0.1, 0.25, -0.7], text: t('gap ', 'écart ') + (SCORES[i][0] - SCORES[i][1]) }))
  const sides = [sim, table].map((w, row) =>
    kit.label({ at: [-4.22, ROW[row], -0.8], anchor: 'right', style: 'plain', size: 's', text: w.name.initial.replace(' ', '\n'), color: w.name.initialColor }),
  )
  const gain = kit.token({ at: [COL[1] - 0.1, -2.62, -0.7], text: t('+17 real sorts', '+17 tris réels') })

  // Until C arrives, its column explains how to read a grid.
  const key = [
    [2.2, c.compute, 0.34, t('cube sorted', 'cube trié')],
    [1.3, c.alert, 0.22, t('failed trial', 'essai raté')],
  ].map(([y, color, size, text]) => [
    kit.block({ at: [2.75, y, -0.85], size: [size, size, 0.2], color, shadow: false }),
    kit.label({ at: [3.05, y, -0.8], anchor: 'left', style: 'plain', text }),
  ])

  const pair = { on: [sim.table, sim.back, sim.name, table.table, table.back, table.name], yaw: -6, pitch: 12, pad: 0.02 }
  const inside = { on: [sim.table, sim.back, sim.name, state, facts, screen], yaw: 5, pitch: 9, pad: 0.02 }
  const race = { on: [pair.on, phases, lamps, heads, flag], yaw: -4, pitch: 7, pad: 0.03 }
  const copies = { on: [[-5.3, -1.75, -1, 5.3, 1.85, -0.1]], yaw: 7, pitch: 7, pad: 0.05 }
  const space = { on: [board, bandName, grip, ends], yaw: 7, pitch: 7, pad: 0.03 }
  const verdict = { on: [board, sides, titles, gain, scores[2]], yaw: -5, pitch: 5, pad: 0.03 }

  return {
    steps: [
      {
        title: t('A world made of numbers', 'Un monde fait de nombres'),
        beats: [
          {
            shot: pair,
            say: t(
              'The same robot, twice. In the **simulator**, it lifts the cube on every try.',
              'Le même robot, deux fois. Dans le **simulateur**, il soulève le cube à chaque essai.',
            ),
          },
          {
            shot: inside,
            say: t(
              'The simulator reduces the cube to a few numbers, its **state**. Here, a height and a speed.',
              'Le simulateur réduit le cube à quelques nombres, son **état** : ici, une hauteur et une vitesse.',
            ),
          },
          {
            say: t(
              'At each small time step, the **physics engine** works out the next state: 0, 10, 20, then 30 cm.',
              'À chaque petit pas de temps, le **moteur physique** calcule l’état suivant : 0, 10, 20, puis 30 cm.',
            ),
          },
          {
            say: t(
              'A **sensor model** turns these numbers into an image. That image is all the simulated robot sees.',
              'Un **modèle de capteur** transforme ces nombres en image. Le robot simulé ne voit que cette image.',
            ),
          },
        ],
      },
      {
        title: t('Find the first mismatch', 'Trouver le premier écart'),
        beats: [
          {
            shot: race,
            say: t(
              'Same start, same instruction. Stage 1, **see**: compare where each camera sees the cube.',
              'Même départ, même consigne. Étape 1, **voir** : compare l’endroit où chaque caméra voit le cube.',
            ),
          },
          {
            say: t(
              'Stages 2 and 3: each gripper goes to the marked spot, then **closes**.',
              'Étapes 2 et 3 : chaque pince va vers l’endroit repéré, puis se **ferme**.',
            ),
          },
          {
            say: t(
              'Stage 4, lift. Look for the first column where the two worlds disagree: the **first mismatch**.',
              'Étape 4, lever. Cherche la première colonne où les deux mondes se contredisent : le **premier écart**.',
            ),
          },
          {
            say: t(
              '**Friction** from the fingers must carry the whole weight of the cube. If it is too weak, the cube slides.',
              'Le **frottement** des doigts doit porter tout le poids du cube. S’il est trop faible, le cube glisse.',
            ),
          },
        ],
      },
      {
        title: t('Vary the simulated world', 'Varier le monde simulé'),
        beats: [
          {
            shot: copies,
            say: t(
              'Copy the simulated world and change its colors and light. This is **domain randomization**.',
              'On copie le monde simulé en changeant ses couleurs et sa lumière. C’est la **randomisation de domaine**.',
            ),
          },
          {
            shot: space,
            seconds: 9,
            say: t(
              'Then change the **friction** from copy to copy. Some of them now behave like the real table.',
              'On change ensuite le **frottement** d’une copie à l’autre. Certaines se comportent enfin comme la vraie table.',
            ),
          },
          {
            seconds: 10,
            say: t(
              'A soft grip drops the slippery cubes. By training on them, the model learns to **squeeze harder**.',
              'Une prise douce lâche les cubes glissants. En s’entraînant sur eux, le modèle apprend à **serrer plus fort**.',
            ),
          },
          {
            say: t(
              'With no friction, no grip can work. Pick a **plausible range**, measured on real objects.',
              'Sans frottement, aucune prise ne tient. Choisis une **plage plausible**, mesurée sur de vrais objets.',
            ),
          },
        ],
      },
      {
        title: t('Judge on the real table', 'Juger sur la vraie table'),
        beats: [
          {
            shot: verdict,
            say: t(
              'One cell is one trial. Policy **A**, trained in one world, sorts 98 cubes in simulation and **64** in reality.',
              'Une case, un essai. La politique **A**, entraînée dans un seul monde, trie 98 cubes en simulation et **64** en réalité.',
            ),
          },
          {
            say: t(
              'Policy **B**, trained on many variants, sorts 90 cubes in simulation and **81** in reality.',
              'La politique **B**, entraînée sur des variantes, trie 90 cubes en simulation et **81** en réalité.',
            ),
          },
          {
            say: t(
              'The gap falls from 34 to 9 points. On the real table, B sorts **17 more cubes** out of 100.',
              'L’écart passe de 34 à 9 points. Sur la vraie table, B trie **17 cubes de plus** sur 100.',
            ),
          },
          {
            say: t(
              'Policy **C** sorts 50 cubes in both worlds. Its gap is 0, yet B does better. Check **the real score and the gap**.',
              'La politique **C** trie 50 cubes dans chaque monde. Son écart est nul, mais B fait mieux. Regarde **le score réel et l’écart**.',
            ),
          },
        ],
      },
    ],
    explore: [1, 2, 1],
    hint: t(
      'Change one cause. Before the replay, predict which column shows the first mismatch.',
      'Change une seule cause. Avant de revoir l’essai, prédis la colonne du premier écart.',
    ),
    buttons: [
      ...[
        [
          'plastic',
          t('Real cube: plastic', 'Vrai cube : plastique'),
          t(
            'The first mismatch is stage 4. Seeing, reaching and closing all matched, so test the contact.',
            'Premier écart à l’étape 4. Voir, atteindre et serrer concordaient : teste donc le contact.',
          ),
        ],
        [
          'wood',
          t('Real cube: wood', 'Vrai cube : bois'),
          t('No mismatch. The real friction now equals the simulated one.', 'Aucun écart. Le vrai frottement est maintenant celui du simulateur.'),
        ],
        [
          'camera',
          t('Shift the real camera', 'Décaler la vraie caméra'),
          t(
            'The first mismatch is stage 1. The camera saw the cube in the wrong place, so the later stages fail too.',
            'Premier écart à l’étape 1. La caméra a vu le cube au mauvais endroit, donc les étapes suivantes échouent aussi.',
          ),
        ],
      ].map(([key, label, message]) => ({
        label,
        on: () => real === key,
        run() {
          real = key
          twin = 'wood'
          kit.play(1, 0)
          kit.say(message)
        },
      })),
      {
        label: t('Simulate the plastic too', 'Simuler aussi le plastique'),
        on: () => twin === 'plastic',
        run() {
          twin = twin === 'plastic' ? 'wood' : 'plastic'
          real = 'plastic'
          kit.play(1, 0)
          kit.say(
            twin === 'plastic'
              ? t(
                  'Both cubes slip. The mismatch is gone, so the simulator can now teach a firmer grip.',
                  'Les deux cubes glissent. L’écart a disparu : le simulateur peut enfin enseigner une prise plus ferme.',
                )
              : t(
                  'The simulator uses the friction of wood again. It no longer predicts the slip.',
                  'Le simulateur reprend le frottement du bois. Il ne prévoit plus le glissement.',
                ),
          )
        },
      },
    ],
    reset() {
      real = 'plastic'
      twin = 'wood'
    },
    update(k) {
      const later = k(2, 0, 0, 0.22)
      const away = 1 - k(3, 0, 0, 0.2)

      // Step 1. The simulated lift, then the numbers it is made of.
      const again = k(1, 0, 0, 0.1)
      const aside = k(0, 1, 0, 0.25) * (1 - k(1, 0, 0, 0.12))
      const steps = [0, 1, 2].map((i) => k(0, 2, 0.28 + i * 0.24, 0.38 + i * 0.24))
      const climbed = steps.reduce((sum, v) => sum + v, 0)
      // The state stands in the middle, then moves up to make room for the image drawn from it.
      const low = -1 * (1 - k(0, 3, 0, 0.16))
      state.move(0, low, 0).fade(k(0, 1, 0.2, 0.35) * (1 - again))
      facts.forEach((block, i) => block.move(0, low, 0).fade(k(0, 1, 0.3 + i * 0.22, 0.45 + i * 0.22) * (1 - again)))
      // The speed is added to the height, then the cube moves to its new height.
      facts[0]
        .write(t('height\n', 'hauteur\n') + steps.filter((v) => v > 0).length * 10 + ' cm')
        .glow(steps.reduce((sum, v) => sum + 4 * v * (1 - v), 0))
      added.fade(0)
      steps.forEach((_, i) => {
        const u = k.raw(0, 2, 0.12 + i * 0.24, 0.28 + i * 0.24)
        if (u > 0 && u < 1) added.place(mix(FACT[1], FACT[0], kit.ease(u)), 1.72 + low, 0.4).fade(bump(u, 0.15))
      })
      // The addition appears when the token lands, and leaves when the image takes its place.
      sums.forEach((block, i) => block.fade(k(0, 2, 0.27 + i * 0.24, 0.33 + i * 0.24) * (1 - k(0, 3, 0, 0.12))))
      const measured = k(0, 1, 0.45, 0.6) * (1 - again)
      ticks.forEach((tick, i) => tick.fade(measured).tone(c.value, clamp(1 - Math.abs(climbed - i) * 2)))
      reading.move(0, (climbed * RISE) / 3, 0).write(Math.round(climbed) * 10 + ' cm').fade(measured)
      const image = k(0, 3, 0.14, 0.26) * (1 - again)
      pour.fade(image).draw(k(0, 3, 0.16, 0.32))
      for (const item of [sensor, screen, pixels]) item.fade(image)
      const drawn = k(0, 3, 0.32, 0.86)
      for (let i = 0; i < COLS * ROWS; i++) {
        const row = Math.floor(i / COLS)
        const lit = stagger(drawn, row, ROWS, 0.3)
        pixels.set(i, { color: paint(i % COLS, row), amount: lit, scale: 0.7 + 0.3 * lit })
      }

      // Step 2. Two trials with the same instruction, side by side.
      const running = k.since(1)
      const shift = real === 'camera' ? -1.17 : 0
      const slides = [twin === 'plastic', real === 'plastic']
      const look = k(1, 0, 0.3, 0.5)
      const reach = k(1, 1, 0.12, 0.5)
      const close = k(1, 1, 0.6, 0.75)
      const back = k(1, 3, 0.02, 0.24)
      const hang = k(1, 3, 0.3, 0.46)
      const lift = k(1, 2, 0.14, 0.66) * (1 - back) + 0.72 * hang
      const forces = k(1, 3, 0.48, 0.72) * (1 - later)
      ;[sim, table].forEach((w, i) => {
        const aim = i ? shift : 0
        const slips = slides[i] && !aim
        const trial = { reach: 0, close: 0, lift: 0 }
        if (running) Object.assign(trial, { reach, close, lift, aim, hold: !slips })
        else if (!i) {
          trial.reach = k(0, 0, 0.12, 0.5)
          trial.close = k(0, 0, 0.5, 0.58)
          trial.lift = k(0, 0, 0.6, 0.88) * (1 - k(0, 1, 0.1, 0.4)) + climbed / 3
        }
        // While the forces are on screen, the slipping cube lags behind the fingers instead of falling.
        if (slips && k.since(1, 3)) trial.stay = 0.5 * hang + 0.0001
        // Between the two steps the simulated arm puts the cube down and returns home.
        if (!i && k.on(1, 0) && again < 1) Object.assign(trial, { reach: 1 - again, close: 1 - again, lift: 0 })
        act(w, trial)
        const wooden = (i ? real : twin) === 'wood'
        w.table.write(CUBES[wooden ? 'wood' : 'plastic'])
        w.cube.tone(wooden ? c.copper : c.text)
        w.g.size(mix(1, 0.4, later)).fade((1 - k(2, 0, 0.06, 0.2)) * (i ? 1 - aside : 1))
        if (i) w.g.move(1.2 * aside, 0, 0)
        w.beam.fade(0.24 * look * (1 - k(1, 1, 0, 0.12)))
        w.eye.turn(0, 0, aim ? -0.82 : -0.53)
        w.mark.move(aim, 0, 0).fade(k(1, 0, 0.45, 0.6) * (1 - k(1, 1, 0.5, 0.6)))
        // The tip of the arrow, not its shaft, shows the share of the weight that friction can carry.
        const seen = aim ? 0 : forces
        const color = slips ? c.alert : c.compute
        w.push.draw(seen * (slips ? (0.45 * (FORCE + HEAD) - HEAD) / FORCE : 1)).fade(seen).tone(color)
        w.pull.draw(seen).fade(seen)
        // The camera has done its work: it makes room for the arrows.
        w.eye.fade(1 - seen)
        w.post.fade(1 - seen)
        w.names[0].write(w.names[0].initial, color).fade(seen)
        w.names[1].fade(seen)
        w.fingers.forEach((finger) => finger.tone(color, seen))
      })
      const ledger = k(1, 0, 0.04, 0.2) * (1 - later)
      const begun = [k(1, 0, 0.12, 0.2), k(1, 1, 0.02, 0.1), k(1, 1, 0.56, 0.62), k(1, 2, 0.02, 0.1)]
      const done = [k(1, 0, 0.66, 0.76), k(1, 1, 0.5, 0.58), k(1, 1, 0.78, 0.86), k(1, 2, 0.68, 0.78)]
      phases.forEach((block, i) => block.fade(ledger).tone(c.text, 0.55 * begun[i] * (1 - done[i])))
      heads.forEach((label) => label.fade(ledger))
      const passes = (row, i) => !(row && shift) && (i < 3 || !slides[row])
      lamps.forEach((line, row) =>
        line.forEach((lamp, i) => {
          const ok = passes(row, i)
          lamp.write(done[i] > 0.5 ? (ok ? '✓' : '✗') : '').tone(ok ? c.compute : c.alert, done[i]).fade(ledger)
        }),
      )
      const split = PHASES.findIndex((_, i) => passes(0, i) !== passes(1, i))
      flag.place(px(Math.max(split, 0)), -2.36, 1.1).fade(split < 0 ? 0 : Math.min(ledger, k(1, split ? 2 : 0, 0.8, 0.9)))

      // Step 3. Copies of the simulated world spread over the space of settings.
      const copied = k(2, 0, 0.32, 0.56)
      const looks = k(2, 0, 0.58, 0.84)
      const stacked = k(2, 1, 0.02, 0.22)
      const spread = k(2, 1, 0.36, 0.8)
      const tries = [k(2, 2, 0.06, 0.3), k(2, 2, 0.7, 0.88)]
      const release = k(2, 2, 0.51, 0.65)
      const firm = k(2, 2, 0.6, 0.7)
      const ranged = k(2, 1, 0.18, 0.3)
      board.fade(k(2, 0, 0.02, 0.26))
      lights.forEach((label) => label.fade(k(2, 0, 0.66, 0.8) * (1 - k(2, 1, 0, 0.06))))
      band.fade(0.42 * ranged * away)
      bandName.fade(ranged * away)
      axis.fade(ranged * away).draw(k(2, 1, 0.18, 0.36))
      ends.forEach((label) => label.fade(ranged * away))
      grip
        .write(firm > 0.5 ? t('firm grip', 'prise ferme') : grip.initial, firm > 0.5 ? c.value : c.text)
        .fade(k(2, 2, 0.02, 0.08) * Math.abs(2 * firm - 1) * away)
      const chosen = k(2, 3, 0.8, 0.9) * away
      range.fade(chosen)
      rangeName.fade(chosen)
      const here = k.step >= 2 ? away : 0
      for (const cells of [rooms, tiles, cubes, palms, ...jaws]) cells.fade(here)
      for (let i = 0; here > 0 && i < 12; i++) {
        const col = i % 4
        const row = Math.floor(i / 4)
        const x = col === 0 ? X[0] : mix(mix((row - 1) * WIDE * copied, X[2], stacked), X[col], spread)
        const y = mix(-0.76, Y[row], stacked)
        const size =
          col === 0
            ? k(2, 3, 0.08, 0.32)
            : col === 2
              ? k(2, 0, row === 1 ? 0.12 : 0.26, row === 1 ? 0.3 : 0.38) * mix(LARGE, 1, stacked)
              : k(2, 1, 0.33, 0.37)
        // Lift once with a soft grip, put the cube down, then lift again with a firm one.
        const up = col ? tries[0] * (1 - release) + tries[1] : k(2, 3, 0.45, 0.8)
        const slip = !col || (col === 1 && !tries[1])
        const fall = clamp((up - 0.3) / 0.4)
        // A cube that slipped stays on the table while the gripper comes back down.
        const raised = !slip ? up : col && release ? 0 : Math.min(up, 0.3) * (1 - fall * fall)
        const squeeze = col ? firm : k(2, 3, 0.34, 0.44)
        const verdictOn = clamp((up - 0.5) * 2)
        const [room, tile, cube, grip] = LOOKS[row].map((color, j) => blend(LOOKS[1][j], color, looks))
        const metal = blend(grip, c.value, squeeze)
        const climb = 0.3 * up
        put(rooms, i, x, y + 0.7 * size, -0.82, room, size)
        put(tiles, i, x, y, -0.4, blend(tile, slip ? c.alert : c.compute, verdictOn), size)
        put(cubes, i, x, y + (0.33 + 0.3 * raised) * size, -0.4, cube, size)
        put(palms, i, x, y + (0.86 + climb) * size, -0.4, metal, size)
        const open = mix(0.38, 0.31, Math.max(squeeze, clamp(up * 8)))
        jaws.forEach((jaw, side) => put(jaw, i, x + (side ? open : -open) * size, y + (0.54 + climb) * size, -0.4, metal, size))
      }

      // Step 4. One cell per trial, filled from the bottom like a level.
      const opened = [k(3, 0, 0.1, 0.22), k(3, 1, 0, 0.12), k(3, 3, 0, 0.1)]
      const fills = [
        [k(3, 0, 0.22, 0.5), k(3, 0, 0.55, 0.85)],
        [k(3, 1, 0.12, 0.42), k(3, 1, 0.48, 0.8)],
        [k(3, 3, 0.1, 0.36), k(3, 3, 0.36, 0.62)],
      ]
      const compared = [k(3, 2, 0.12, 0.26), k(3, 2, 0.34, 0.48), k(3, 3, 0.7, 0.8)]
      const extra = k(3, 2, 0.6, 0.82)
      sides.forEach((label) => label.fade(opened[0]))
      // B waits in the background with its name. C only exists in the last beat.
      const present = [opened[0], opened[0], opened[2]]
      titles.forEach((block, i) => block.fade(present[i]).dim(0.7 * (1 - opened[i])))
      key.flat().forEach((item) => item.fade(opened[0] * (1 - k(3, 3, 0, 0.06))))
      trials.forEach((worlds, i) =>
        worlds.forEach((cells, row) => {
          const fill = fills[i][row]
          // Grids that wait for their trials stay in the background.
          cells.fade(present[i]).dim(0.7 * (1 - opened[i]))
          for (let j = 0; j < 100; j++) {
            const order = (9 - Math.floor(j / 10)) * 10 + (j % 10)
            const shown = clamp(fill * 101 - order)
            const ok = order < SCORES[i][row]
            const bonus = i === 1 && row === 1 && ok && order >= SCORES[0][1] ? extra : 0
            cells.set(j, {
              color: ok ? blend(c.compute, c.value, bonus) : c.alert,
              amount: shown,
              scale: ok ? 1 : 1 - 0.35 * shown,
              offset: [0, 0, 0.14 * bonus],
            })
          }
          scores[i][row].write(String(Math.min(SCORES[i][row], Math.round(fill * 101)))).fade(clamp(fill * 8))
        }),
      )
      gaps.forEach((label, i) => label.fade(compared[i]))
      gain.fade(extra)
    },
  }
}

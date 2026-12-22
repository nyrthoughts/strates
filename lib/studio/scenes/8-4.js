// A conveyor belt used as a time axis: the part reaches the robot after 50 ms, so the work must fit in that length.
// Two reads of the weights fit, a third one does not. Once the module is hot, even two arrive too late.
import { Color, Mesh, MeshStandardMaterial } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

// Time runs from left to right, in milliseconds.
const START = -5.5
const MS = 0.2
const at = (ms) => START + ms * MS
const DEADLINE = 50
const IMAGE = 15
const SEND = 5
const COLD = 80
const HOT = 50
// The battery shares the same origin: one hour is two units long.
const hour = (h) => START + h * 2
const WH = 90
const LOADS = [20, 20, 5]
// Useful bandwidth measured once per minute while the module warms up, in GB/s.
const WARMUP = [80, 80, 78, 72, 64, 60, 57, 54, 52, 50, 50, 50]
const TILES = 10

const ink = new Color()
const blend = (from, to, k) => '#' + ink.set(from).lerp(new Color(to), k).getHexString()

export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, stagger, bump } = kit
  const RUST = '#5b2f3c'
  // What the learner can change.
  let choice = null
  const band = kit.smooth(COLD)
  const giga = kit.smooth(1)
  const third = kit.smooth(0)
  const boost = kit.smooth(0)
  function set(next) {
    choice = next
    const glide = (spring, value) => spring.to(value)
    glide(band, next === 'hot' || next === 'bits' ? HOT : COLD)
    glide(giga, next === 'bits' ? 0.5 : 1)
    glide(third, next === 'three' ? 1 : 0)
    glide(boost, next === 'gpu' ? 1 : 0)
  }

  // A bar anchored on its left side. span() gives it a start and an end.
  function bar({ parent, y, z = 0, h, d = 0.4, color }) {
    const mesh = new Mesh(new RoundedBoxGeometry(1, h, d, 2, 0.03).translate(0.5, 0, 0), new MeshStandardMaterial({ color, roughness: 0.46, metalness: 0.05, envMapIntensity: 0.5 }))
    mesh.castShadow = mesh.receiveShadow = true
    const item = kit.custom(mesh, { parent, at: [START, y, z] })
    item.span = (from, to, opacity = 1) => {
      mesh.scale.x = Math.max(to - from, 0.001)
      return item.place(from, y, z).fade(to - from > 0.01 ? opacity : 0)
    }
    return item
  }

  // ---- The belt, the part and the robot ---------------------------------------------------------------------------
  const line = kit.group()
  const on = (options) => kit.block({ parent: line, ...options })
  const belt = on({ at: [(at(0) + at(DEADLINE)) / 2 - 0.25, -0.12, 0], size: [10.5, 0.24, 1.5], color: c.base, rough: 0.8 })
  const beyond = on({ at: [at(DEADLINE) + 1.2, -0.12, 0], size: [2.4, 0.24, 1.5], color: RUST, rough: 0.8 })
  const cleats = kit.cells({ parent: line, at: [0.45, 0.012, 0], cols: 25, rows: 1, size: [0.06, 0.03, 1.36], gap: 0.44, color: c.deep, shadow: false })
  const part = on({ at: [START, 0.33, 0], size: [0.64, 0.64, 0.64], color: c.copper })
  const watch = kit.token({ parent: line, at: [START, 1.06, 0.3], text: '0 ms' })

  on({ at: [at(DEADLINE), 0.85, -1], size: [0.4, 1.9, 0.4], color: c.metal })
  on({ at: [at(DEADLINE), 1.75, -0.55], size: [0.4, 0.4, 1], color: c.metal })
  const robot = on({ at: [at(DEADLINE), 1.76, 0.1], size: [2.1, 0.66, 0.9], color: c.text, face: 'front', text: 'robot', textSize: 0.4 })
  const cup = kit.group({ parent: line, at: [at(DEADLINE), 1.3, 0] })
  kit.block({ parent: cup, at: [0, 0.2, 0], size: [0.16, 0.9, 0.16], round: true, color: c.metal })
  kit.block({ parent: cup, at: [0, -0.2, 0], size: [0.46, 0.12, 0.46], round: true, color: c.deep })

  // ---- The budget: one block per task, as long as its duration ------------------------------------------------------
  const ROW = -0.98
  const budget = kit.group({ parent: line })
  const slot = kit.block({ parent: budget, at: [(at(0) + at(DEADLINE)) / 2, ROW, 0.6], size: [10, 1.12, 0.2], color: c.deep, shadow: false })
  const excess = kit.block({ parent: budget, at: [at(DEADLINE) + 1.2, ROW, 0.6], size: [2.4, 1.12, 0.2], color: '#33202e', shadow: false })
  const limit = kit.block({ parent: budget, at: [at(DEADLINE), ROW - 0.05, 0.95], size: [0.09, 1.5, 0.5], color: c.alert, shadow: false })
  const room = kit.block({
    parent: budget,
    at: [(at(IMAGE) + at(DEADLINE - SEND)) / 2, ROW, 0.74],
    size: [(DEADLINE - SEND - IMAGE) * MS, 0.9, 0.1],
    color: '#3a3763',
    face: 'front',
    text: t('30 ms for the model', '30 ms pour le modèle'),
    textSize: 0.42,
    shadow: false,
  })
  const task = (color, width, text, size = 0.38) => {
    const body = bar({ parent: budget, y: ROW, z: 0.95, h: 0.9, d: 0.34, color })
    // The words sit on a block of the same color, in the middle of the bar.
    const words = kit.block({ parent: budget, at: [0, ROW, 0.955], size: [width, 0.86, 0.34], color, face: 'front', text, textSize: size, radius: 0.004, shadow: false })
    return {
      color,
      put(from, to, text, opacity = 1) {
        body.span(at(from), at(to), opacity)
        const fits = clamp(((to - from) * MS - width + 0.05) * 12)
        // A block that crosses the deadline keeps its words on the left of the red line.
        const end = from < DEADLINE - 9 ? Math.min(to, DEADLINE) : to
        words.place(at((from + end) / 2), ROW, 0.955).fade(opacity * fits).write(text)
        return this
      },
      tone(tint, k) {
        body.tone(tint, k)
        words.tone(tint, k)
      },
    }
  }
  const image = task(c.metal, 2.2, '')
  const reads = [0, 1, 2].map(() => task(c.weight, 1.94, ''))
  const send = task(c.value, 0.96, '', 0.33)
  // The read keeps its color and its full length past the deadline. A red strip marks the part that is late.
  const spill = bar({ parent: budget, y: ROW - 0.27, z: 0.96, h: 0.38, d: 0.4, color: c.alert })
  kit.label({ parent: budget, at: [at(0), ROW - 0.72, 0.7], anchor: 'top', style: 'plain', size: 's', text: '0' })
  const due = kit.label({ parent: budget, at: [at(DEADLINE), ROW - 0.88, 0.95], anchor: 'top', text: t('deadline: 50 ms', 'échéance : 50 ms'), color: c.alert })
  const rate = kit.label({ parent: budget, at: [at(DEADLINE / 2), ROW - 0.88, 0.7], anchor: 'top', text: t('1,000 ms ÷ 20 = 50 ms', '1 000 ms ÷ 20 = 50 ms') })

  // ---- The computer: one road between memory and everything else ------------------------------------------------------
  const ROAD = 3.2
  const board = kit.group({ parent: line })
  const chip = (options) => kit.block({ parent: board, face: 'front', ...options })
  const panel = kit.wall({ parent: board, w: 12.4, h: 3.3, z: -1.5, at: [0.7, 3.95], color: '#123a4b' })
  const memory = chip({ at: [-4.1, 3.7, -1.3], size: [2.4, 2.5, 0.4], color: '#24455f' })
  chip({ at: [-4.1, 5.1, -1.3], size: [2.4, 0.5, 0.5], color: c.memory, text: t('memory', 'mémoire'), textSize: 0.38 })
  const tiles = kit.cells({ parent: board, at: [-4.1, 3.7, -1.02], cols: 2, rows: 5, plane: 'wall', size: [0.94, 0.38, 0.16], gap: 0.07, color: c.weight })
  const copies = kit.cells({ parent: board, at: [0, 0, 0], cols: TILES, rows: 1, plane: 'wall', size: [0.42, 0.34, 0.16], gap: 0, color: c.weight })
  const roadMesh = new Mesh(new RoundedBoxGeometry(6.1, 1, 0.16, 2, 0.03), new MeshStandardMaterial({ color: '#416d88', roughness: 0.8, envMapIntensity: 0.5 }))
  const road = kit.custom(roadMesh, { parent: board, at: [0.15, ROAD, -1.4] })
  const gpu = chip({ at: [4.5, ROAD + 0.2, -1.3], size: [2.6, 1.6, 0.5], color: c.compute, text: 'GPU', textSize: 0.5 })
  const camera = chip({ at: [-1.2, 4.85, -1.3], size: [2.2, 0.72, 0.4], color: c.metal, text: t('camera', 'caméra'), textSize: 0.38 })
  const cpu = chip({ at: [1.6, 4.85, -1.3], size: [2.2, 0.72, 0.4], color: c.metal, text: 'CPU', textSize: 0.38 })
  const lanes = [-1.2, 1.6].map((x) => kit.block({ parent: board, at: [x, 4.05, -1.42], size: [0.5, 1.1, 0.1], color: '#416d88', shadow: false }))
  const flows = [
    kit.path([[-1.2, 4.5, -1.2], [-1.2, ROAD + 0.2, -1.2], [-2.9, ROAD + 0.2, -1.2]], { parent: board, color: c.deep, width: 0.02, beads: 4, beadColor: c.text }),
    kit.path([[1.6, 4.5, -1.2], [1.6, ROAD, -1.2], [-2.9, ROAD, -1.2]], { parent: board, color: c.deep, width: 0.02, beads: 6, beadColor: c.memory }),
    kit.path([[-2.9, ROAD - 0.2, -1.2], [3.2, ROAD - 0.2, -1.2]], { parent: board, color: c.deep, width: 0.02, beads: 7, beadColor: c.weight }),
  ]
  const speed = kit.label({ parent: board, at: [0.2, ROAD - 0.56, -1.1], anchor: 'top', text: t('80 GB/s', '80 Go/s'), color: c.memory })
  const load = kit.label({ parent: board, at: [-4.1, ROAD - 0.56, -0.9], anchor: 'top', text: t('1 GB', '1 Go'), color: c.weight })
  const sum = kit.label({ parent: board, at: [0.2, ROAD - 0.56, -1.1], anchor: 'top', text: t('1 GB ÷ 80 GB/s = 12.5 ms', '1 Go ÷ 80 Go/s = 12,5 ms') })
  const heatName = kit.label({ parent: board, at: [4.5, ROAD + 1.2, -1], anchor: 'bottom', text: t('hot', 'chaud'), color: c.alert })
  // The computer sits on the robot. The command goes down this bracket.
  kit.block({ parent: board, at: [4.5, 2.2, -0.75], size: [0.8, 0.5, 1.3], color: c.metal })
  const command = kit.ball({ parent: board, at: [4.5, ROAD - 0.5, -0.8], r: 0.17, color: c.value })
  // Closed, it is a metal case with a fan. It casts no shadow: a shadow keeps its full strength while its block
  // fades, so the parts behind would light up at once when the case is gone.
  const cover = kit.block({ parent: board, at: [0.7, 3.95, -0.6], size: [12.4, 3.3, 0.5], color: '#1c4f58', shadow: false })
  kit.block({ parent: cover, at: [-1.75, 0, 0.26], size: [7.6, 1.5, 0.08], color: c.metal, shadow: false, face: 'front', text: t('on-board computer', 'calculateur embarqué'), textSize: 0.66 })
  const flat = [Math.PI / 2, 0, 0]
  kit.block({ parent: cover, at: [4.25, 0, 0.26], size: [2.7, 0.08, 2.7], round: true, turn: flat, color: c.deep, shadow: false })
  const rotor = kit.group({ parent: cover, at: [4.25, 0, 0.36] })
  ;[0, 1, 2].forEach((i) => kit.block({ parent: rotor, turn: [0, 0, (i * Math.PI) / 3], size: [2.3, 0.42, 0.08], color: c.metal, shadow: false }))
  kit.block({ parent: rotor, at: [0, 0, 0.05], size: [0.8, 0.12, 0.8], round: true, turn: flat, color: c.base, shadow: false })

  // ---- The battery: one cell per watt-hour ------------------------------------------------------------------------
  const power = kit.group()
  const pow = (options) => kit.block({ parent: power, ...options })
  pow({ at: [-3.6, 3, -0.3], size: [4.1, 4.5, 0.3], color: c.base })
  const cap = pow({ at: [-3.6, 5.55, -0.25], size: [2.4, 0.6, 0.4], color: c.metal, face: 'front', text: '90 Wh', textSize: 0.42 })
  const cells = kit.cells({ parent: power, at: [-3.6, 3, 0], cols: 9, rows: 10, plane: 'wall', size: [0.37, 0.37, 0.26], gap: 0.055, color: c.value })
  const cable = kit.path([[-1.55, 3, 0], [2.9, 3, 0]], { parent: power, color: c.copper, width: 0.06, beads: 7 })
  const meter = kit.block({ parent: power, at: [0.65, 3, 0.1], size: [2.1, 0.5, 2.1], round: true, turn: [Math.PI / 2, 0, 0], color: c.text, text: '45 W', textSize: 0.6 })
  kit.label({ parent: power, at: [0.65, 1.78, 0.2], anchor: 'top', size: 's', text: t('power meter', 'wattmètre') })
  const NAMES = [t('motors 20 W', 'moteurs 20 W'), t('computer 20 W', 'calculateur 20 W'), t('sensors 5 W', 'capteurs 5 W')]
  const HIGH = 0.1
  const loads = LOADS.map((watts, i) => {
    const below = LOADS.slice(0, i).reduce((s, w) => s + w, 0)
    return pow({
      at: [4.5, 0.75 + (below + watts / 2) * HIGH, 0],
      size: [3.3, watts * HIGH - 0.06, 0.6],
      color: [c.metal, c.compute, c.copper][i],
      face: 'front',
      text: NAMES[i],
      textSize: 0.38,
    })
  })
  const RUNS = [-0.35, -1.4]
  const tracks = RUNS.map((y) => pow({ at: [hour(2.75), y, -0.1], size: [11, 0.86, 0.12], color: c.deep, shadow: false }))
  const runs = RUNS.map((y, i) => bar({ parent: power, y, z: 0.1, h: 0.72, color: i ? c.alert : c.compute }))
  const verdicts = [
    kit.label({ parent: power, at: [hour(2.1), RUNS[0], 0.3], anchor: 'left', text: [['90 Wh ÷ 45 W = ', null], ['2 h', c.compute]] }),
    kit.label({ parent: power, at: [hour(2.25), RUNS[1], 0.5], text: [['90 Wh ÷ 20 W = ', null], [t('4.5 h', '4,5 h'), c.alert]] }),
  ]
  const hours = [0, 1, 2, 3, 4, 5].map((h) =>
    kit.label({ parent: power, at: [hour(h), -1.95, 0], anchor: 'top', style: 'plain', size: 's', text: h ? h + ' h' : '0' }),
  )

  // ---- The log: one bar per minute, against the same deadline ---------------------------------------------------------
  const log = kit.group()
  const lineY = (i) => 5.2 - i * 0.4
  const LAST = WARMUP.length - 1
  const durations = WARMUP.map((d) => IMAGE + SEND + (2 * 1000) / d)
  const late = durations.filter((ms) => ms > DEADLINE).length
  const paper = kit.wall({ parent: log, w: 12.9, h: 5.1, z: -0.3, at: [0.75, 3.02] })
  const entries = durations.map((_, i) => ({
    ok: bar({ parent: log, y: lineY(i), h: 0.31, d: 0.3, color: c.compute }),
    over: bar({ parent: log, y: lineY(i), h: 0.31, d: 0.3, color: c.alert }),
  }))
  const border = kit.block({ parent: log, at: [at(DEADLINE), 3, 0.2], size: [0.07, 4.9, 0.12], color: c.alert, shadow: false })
  const borderName = kit.label({ parent: log, at: [at(DEADLINE), 6.15, 0.2], text: t('deadline: 50 ms', 'échéance : 50 ms'), color: c.alert })
  const minutes = [0, LAST].map((i) =>
    kit.label({ parent: log, at: [START + 0.12, lineY(i), 0.3], anchor: 'left', size: 's', text: t('minute ', 'minute ') + (i + 1) }),
  )
  const results = [0, LAST].map((i) =>
    kit.label({ parent: log, at: [at(durations[i]) - 0.1, lineY(i), 0.3], anchor: 'right', size: 's', text: n(durations[i]) + ' ms', color: i ? c.alert : c.compute }),
  )
  const tally = kit.label({
    parent: log,
    at: [START - 0.1, 6.15, 0.2],
    anchor: 'left',
    text: t(`${late} of ${WARMUP.length} cycles late`, `${late} cycles sur ${WARMUP.length} en retard`),
    color: c.alert,
  })
  const cards = [
    [t('cold, 80 GB/s\n20 + 2 × 12.5\n= 45 ms', 'à froid, 80 Go/s\n20 + 2 × 12,5\n= 45 ms'), c.compute],
    [t('hot, 50 GB/s\n20 + 2 × 20\n= 60 ms', 'à chaud, 50 Go/s\n20 + 2 × 20\n= 60 ms'), c.alert],
    [t('battery\n90 Wh ÷ 45 W\n= 2 h', 'batterie\n90 Wh ÷ 45 W\n= 2 h'), c.value],
  ].map(([text, color], i) => kit.block({ parent: log, at: [-3.55 + i * 4.3, -0.72, 0.1], size: [4.05, 1.9, 0.4], color, face: 'front', text, textSize: 0.44 }))

  const front = { on: [panel, belt, beyond], yaw: -5, pitch: 11, pad: 0.03 }
  const shop = { on: [panel, belt, beyond, slot, excess, due, rate], yaw: -5, pitch: 9, pad: 0.02 }
  const PLANT = [-5.7, 0.7, -0.5, 6.3, 5.85, 0.4]
  const machine = { on: [PLANT], yaw: 5, pitch: 6, pad: 0.05 }
  const plant = { on: [PLANT, tracks, hours], yaw: 5, pitch: 6, pad: 0.03 }
  const record = { on: [paper, borderName, tally], yaw: -4, pitch: 5, pad: 0.04 }
  const report = { on: [paper, borderName, tally, cards], yaw: -4, pitch: 5, pad: 0.03 }

  return {
    steps: [
      {
        title: t('A budget of 50 ms', 'Un budget de 50 ms'),
        beats: [
          {
            shot: front,
            say: t(
              'This robot sorts without a remote server. Its computer sits on board. This is **edge** computing.',
              'Ce robot trie sans serveur distant. Son calculateur est à bord : c’est du calcul **edge**.',
            ),
          },
          {
            say: t(
              'Inside, the camera, the CPU and the GPU share **a single road** to memory: 80 gigabytes per second.',
              'À l’intérieur, la caméra, le CPU et le GPU se partagent **une seule voie** vers la mémoire : 80 gigaoctets par seconde.',
            ),
          },
          {
            shot: shop,
            say: t(
              'At 20 Hz, a decision is due every **50 ms**. Here, that is the time a part takes to reach the robot.',
              'À 20 Hz, une décision est due toutes les **50 ms**. Ici, c’est le temps que met la pièce pour atteindre le robot.',
            ),
          },
          {
            say: t(
              'The image takes 15 ms and sending the command takes 5 ms. The model gets the remaining **30 ms**.',
              'L’image prend 15 ms et l’envoi de la commande 5 ms. Il reste **30 ms** pour le modèle.',
            ),
          },
        ],
      },
      {
        title: t('Count the reads', 'Compter les lectures'),
        beats: [
          {
            say: t(
              'The model has 1 billion weights. At 8 bits, or 1 byte each, that makes **1 GB**. Here, each token reads them all again.',
              'Le modèle a 1 milliard de poids. À 8 bits, soit 1 octet chacun, cela fait **1 Go**. Ici, chaque token les relit tous.',
            ),
          },
          {
            seconds: 9,
            say: t(
              'At 80 GB/s, reading 1 GB takes **12.5 ms**. The read uses up part of the budget.',
              'À 80 Go/s, lire 1 Go prend **12,5 ms**. La lecture occupe une partie du budget.',
            ),
          },
          {
            seconds: 9,
            say: t(
              'A second read still fits. The command arrives at **45 ms** and the robot picks up the part.',
              'Une deuxième lecture tient encore. La commande arrive à **45 ms** et le robot saisit la pièce.',
            ),
          },
          {
            seconds: 9,
            say: t(
              'Three reads take 37.5 ms instead of 30. The command arrives at 57.5 ms, **too late**.',
              'Trois lectures prennent 37,5 ms au lieu de 30. La commande arrive à 57,5 ms, **trop tard**.',
            ),
          },
        ],
      },
      {
        title: t('Separate power and energy', 'Séparer puissance et énergie'),
        beats: [
          {
            shot: machine,
            say: t(
              'One watt is one joule per second. At the battery, the power meter reads **45 W** for the whole machine.',
              'Un watt vaut un joule par seconde. À la sortie de la batterie, le wattmètre lit **45 W** pour toute la machine.',
            ),
          },
          {
            shot: plant,
            seconds: 9,
            say: t(
              'Each cell holds 1 watt-hour. At 45 W, one hour empties 45 of them. After **2 hours**, everything stops.',
              'Une case contient 1 wattheure. À 45 W, une heure en vide 45. Au bout de **2 heures**, tout s’arrête.',
            ),
          },
          {
            seconds: 9,
            say: t(
              'Count only the computer, at 20 W, and you would wrongly promise 4.5 hours. Count **everything that draws power**.',
              'Si tu ne comptes que le calculateur, à 20 W, tu promets 4,5 heures à tort. Compte **tout ce qui consomme**.',
            ),
          },
        ],
      },
      {
        title: t('Measure once it is hot', 'Mesurer après échauffement'),
        beats: [
          {
            shot: shop,
            say: t(
              'As it heats up, the module slows down. Here, the rate falls to 50 GB/s and each read takes **20 ms**.',
              'En chauffant, le module ralentit. Ici, le débit tombe à 50 Go/s et chaque lecture prend **20 ms**.',
            ),
          },
          {
            seconds: 9,
            say: t(
              'Same model, same two reads. The command now arrives at 60 ms, **10 ms too late**.',
              'Même modèle, mêmes deux lectures. La commande arrive maintenant à 60 ms, **10 ms trop tard**.',
            ),
          },
          {
            shot: record,
            seconds: 9,
            say: t(
              `Time one cycle per minute as it warms up. Here, the first ones fit, then the delay grows: **${late} out of ${WARMUP.length}** are late.`,
              `Chronomètre un cycle par minute pendant la chauffe. Ici, les premiers tiennent, puis le délai s’allonge : **${late} sur ${WARMUP.length}** sont en retard.`,
            ),
          },
          {
            shot: report,
            say: t(
              'The battery still promises 2 hours, but it says nothing about delays. **Measure both**, once hot.',
              'La batterie promet toujours 2 heures, mais ne dit rien des délais. **Mesure les deux**, à chaud.',
            ),
          },
        ],
      },
    ],
    explore: [1, 2, 0.97],
    hint: t(
      'Pick one change. First predict whether the command still arrives before 50 ms.',
      'Choisis un changement. Prédis d’abord si la commande arrive encore avant 50 ms.',
    ),
    buttons: [
      [
        'three',
        t('Read the weights three times', 'Lire les poids trois fois'),
        t(
          '20 + 3 × 12.5 = 57.5 ms. The command misses the deadline by 7.5 ms and the part has gone past.',
          '20 + 3 × 12,5 = 57,5 ms. La commande dépasse l’échéance de 7,5 ms et la pièce est déjà passée.',
        ),
      ],
      [
        'gpu',
        t('GPU twice as fast', 'GPU deux fois plus rapide'),
        t(
          'Still 45 ms. The GPU waits for the weights, and the road to memory has not changed.',
          'Toujours 45 ms. Le GPU attend les poids, et la voie vers la mémoire n’a pas changé.',
        ),
      ],
      [
        'hot',
        t('Heat the module', 'Chauffer le module'),
        t(
          'At 50 GB/s, 20 + 2 × 20 = 60 ms. The design that worked when cold now arrives 10 ms late.',
          'À 50 Go/s, 20 + 2 × 20 = 60 ms. Ce qui tenait à froid arrive maintenant 10 ms trop tard.',
        ),
      ],
      [
        'bits',
        t('Hot, with 4-bit weights', 'À chaud, poids à 4 bits'),
        t(
          'Half as many bytes: 20 + 2 × 10 = 40 ms, even when hot. Check that sorting is still accurate.',
          'Deux fois moins d’octets : 20 + 2 × 10 = 40 ms, même à chaud. Vérifie que le tri reste juste.',
        ),
      ],
    ].map(([key, label, message]) => ({
      label,
      on: () => choice === key,
      run() {
        const back = choice === key
        set(back ? null : key)
        kit.goto(1, 2, 0.97)
        kit.say(back ? t('Back to the cold module and two reads: 45 ms.', 'Retour au module froid et à deux lectures : 45 ms.') : message)
      },
    })),
    reset() {
      choice = null
      band.set(COLD)
      giga.set(1)
      third.set(0)
      boost.set(0)
    },
    update(k) {
      const hot = k.since(3)
      const heat = hot ? k(3, 0, 0.15, 0.6) : (COLD - band.value) / (COLD - HOT)
      const D = mix(COLD, HOT, heat)
      const G = hot ? 1 : giga.value
      const read = (1000 * G) / D
      // The written time follows the rounded numbers written beside it, so the division stays right during a glide.
      const shown = (100 * Math.round(G * 10)) / Math.round(D)

      // Three pictures share the stage: the workshop, the battery, the log.
      const battery = k(2, 0, 0.02, 0.2) * (1 - k(3, 0, 0, 0.12))
      const logged = k(3, 2, 0.02, 0.18)
      line.fade((k.since(3) ? k(3, 0, 0, 0.14) : 1 - k(2, 0, 0, 0.12)) * (1 - k(3, 2, 0, 0.12)))
      power.fade(battery)
      log.fade(logged)

      // The computer opens once, at the second beat.
      const open = k(0, 1, 0.08, 0.3)
      cover.fade(1 - open).move(0, 0.5 * open, 0)
      rotor.turn(0, 0, -k.seconds * 2.4)
      const busy = k(0, 1, 0.3, 0.4) * (1 - k(0, 2, 0, 0.12))
      flows.forEach((path, i) => path.fade(busy).flow(k.raw(0, 1) * [2.4, 1.6, 1.8][i], busy))

      // ---- The timeline ----
      const imaged = k.raw(0, 3, 0.12, 0.38)
      const sent = k.raw(0, 3, 0.45, 0.58)
      const done = hot ? [1, 1, 0] : [k.raw(1, 1, 0.24, 0.8), k.raw(1, 2, 0.08, 0.5), k.since(1, 3) ? k.raw(1, 3, 0.14, 0.52) : third.value]
      const model = IMAGE + read * (done[0] + done[1] + done[2])
      // The command leaves as soon as the last read ends.
      const early = hot ? 1 : k(1, 2, 0.5, 0.58)
      const leave = mix(DEADLINE - SEND, model, early)
      const total = leave + SEND
      const tooLate = total > DEADLINE + 0.01

      // The position of the part is the time. Each run starts with a new part.
      let now = 0
      let seen = 1
      let grabbed = 0
      let timed = 0
      let answered = 0
      if (!k.since(0, 1)) {
        now = mix(12, DEADLINE, k.raw(0, 0, 0.12, 0.62))
        grabbed = k(0, 0, 0.62, 0.86)
        answered = k(0, 0, 0.4, 0.45)
      } else if (!k.since(0, 2)) {
        now = DEADLINE
        grabbed = 1
        seen = 1 - k(0, 1, 0, 0.12)
      } else if (!k.since(0, 3)) {
        now = DEADLINE * k.raw(0, 2, 0.16, 0.8)
        seen = k(0, 2, 0, 0.1)
        timed = seen
      } else if (!k.since(1, 1)) {
        const again = k(0, 3, 0, 0.1)
        now = again < 0.5 ? DEADLINE : 0
        seen = Math.abs(2 * again - 1)
      } else if (!k.since(1, 2)) {
        now = IMAGE * k.raw(1, 1, 0.06, 0.22) + read * done[0]
        timed = k(1, 1, 0, 0.08)
      } else if (!k.since(1, 3)) {
        const arriving = k.raw(1, 2, 0.58, 0.72)
        const last = k.raw(1, 2, 0.72, 0.8)
        // Under the buttons, the part is either held by the robot or already past it.
        const missed = clamp((total - DEADLINE) / 1.5)
        // The clock follows the reads, not the send block, which is still sliding into place. Time never goes back.
        const running = model + SEND * arriving
        now = mix(running, Math.max(DEADLINE, total), last)
        grabbed = k(1, 2, 0.8, 0.94) * (1 - missed)
        timed = 1 - last
        answered = arriving >= 1 ? 1 : 0
      } else if (!hot) {
        const swap = k(1, 3, 0.02, 0.14)
        const before = swap < 0.5
        now = before ? DEADLINE : IMAGE + read * (2 + done[2]) + SEND * k.raw(1, 3, 0.54, 0.7)
        grabbed = before ? 1 : 0
        seen = Math.abs(2 * swap - 1)
        timed = before ? 0 : seen
        answered = k(1, 3, 0.7, 0.72)
      } else {
        now = total * k.raw(3, 1, 0.14, 0.72)
        timed = k(3, 1, 0.04, 0.12)
        answered = k(3, 1, 0.72, 0.74)
      }
      const x = at(now)
      const reach = bump(clamp(grabbed), 0.5)
      const plunge = tooLate && answered && (k.on(1, 3) || k.on(3, 1)) ? bump(k.raw(k.step, k.beat, 0.74, 0.94), 0.5) : 0
      const lifted = clamp(grabbed * 2 - 1)
      part.place(x, 0.33 + 0.42 * lifted, 0).fade(seen)
      cup.move(0, -0.42 * Math.max(clamp(reach * 1.02), plunge), 0)
      watch
        .place(x, 1.06, 0.3)
        .write(n(Math.round(now * 2) / 2, 1) + ' ms')
        // Under the robot, its own display takes over.
        .fade(timed * (1 - answered) * clamp((Math.abs(now - DEADLINE) - 5.5) / 1.5))
      cleats.move(((now * MS) % 0.5) - 0.25, 0, 0)

      // The command leaves the computer when the model is done. The robot reacts when it lands.
      const flight = k.on(1, 2) ? k.raw(1, 2, 0.58, 0.72) : k.on(1, 3) ? k.raw(1, 3, 0.54, 0.7) : k.on(3, 1) ? clamp((now - model) / SEND) : 0
      command.place(4.5, mix(ROAD - 0.5, 2.1, flight), mix(-0.8, 0.45, clamp(flight * 1.6))).fade(bump(flight, 0.12)).glow(0.6)
      // The robot shows when the command reaches it.
      const plain = k.on(0, 0)
      robot
        .write(answered && !plain ? n(total, 1) + ' ms ' + (tooLate ? '✗' : '✓') : t('robot', 'robot'))
        .tone(tooLate ? c.alert : c.compute, answered)

      const marked = k(0, 2, 0.04, 0.16)
      budget.fade(marked)
      due.fade(k(0, 2, 0.72, 0.84))
      rate.fade(k(0, 2, 0.72, 0.84) * (1 - k(0, 3, 0, 0.1)))
      image.put(0, IMAGE * imaged, t('image\n15 ms', 'image\n15 ms'))
      send.put(leave, leave + SEND * sent, t('send\n5 ms', 'envoi\n5 ms'))
      send.tone(c.alert, clamp((total - DEADLINE) / 2))
      room.fade(k(0, 3, 0.62, 0.78) * (1 - early)).write(k.since(1, 1) ? '' : t('30 ms for the model', '30 ms pour le modèle'))
      let from = IMAGE
      reads.forEach((item, i) => {
        const to = from + read * done[i]
        item.put(from, to, t(`read ${i + 1}\n`, `lecture ${i + 1}\n`) + n(shown, 1) + ' ms')
        from = to
      })
      // What the model still computes after the deadline is wasted.
      spill.span(at(DEADLINE), at(Math.max(DEADLINE, model)))
      limit.glow(tooLate ? 0.9 : 0.2)

      // ---- The computer ----
      const loaded = k(1, 0, 0.12, 0.6)
      for (let i = 0; i < TILES; i++) tiles.set(i, { scale: stagger(loaded, i, TILES, 0.3) * clamp(G * TILES - i) })
      load.fade(k(1, 0, 0.6, 0.75)).write(n(G, 1) + t(' GB', ' Go'))
      // Each read sends a copy of every tile along the road.
      const reading = done.findIndex((v) => v > 0 && v < 1)
      const progress = reading < 0 || k.on(1, 2) && k.k > 0.95 ? 0 : done[reading]
      copies.fade(progress > 0 ? 1 : 0)
      for (let i = 0; i < TILES; i++) {
        const u = clamp((progress * (TILES + 5) - i) / 5)
        const home = copies.homes[i]
        copies.set(i, { offset: [mix(-3.1, 3.5, u) - home.x, ROAD - home.y, -1.2 - home.z], scale: u > 0 && u < 1 && i < G * TILES ? 1 : 0 })
      }
      roadMesh.scale.y = (0.86 * D) / COLD
      const model1 = k(1, 0, 0, 0.12)
      for (const item of [camera, cpu, ...lanes]) item.dim(0.75 * model1)
      const warm = blend(c.compute, c.alert, 0.85)
      gpu
        .write(boost.value > 0.5 ? 'GPU × 2' : 'GPU')
        .tone(warm, heat)
        .glow(Math.max(progress > 0 ? 0.5 : 0, boost.value * 0.8))
      heatName.fade(clamp(heat * 2 - 1))
      panel.tone('#5a2c3a', heat * 0.7)
      const explained = k(1, 1, 0.78, 0.88)
      speed.fade(k(0, 1, 0.5, 0.62) * (1 - explained)).write(n(D, 0) + t(' GB/s', ' Go/s'))
      // In the last beat of step 2, the calculation of one read becomes the calculation of three.
      const swapped = hot ? 0 : k(1, 3, 0.7, 0.82)
      sum
        .write(
          swapped > 0.5
            ? [[`3 × ${n(read, 1)} = `, null], [`${n(3 * read, 1)} ms`, c.alert], [' > 30 ms', null]]
            : `${n(G, 1)} ${t('GB', 'Go')} ÷ ${n(D, 0)} ${t('GB/s', 'Go/s')} = ${n(shown, 1)} ms`,
        )
        .fade(explained * Math.abs(2 * swapped - 1))

      // ---- The battery ----
      // An empty battery stops the machine. It is charged again before the second count, and after it.
      const empty = k(2, 1, 0.8, 0.88) * (1 - k(2, 2, 0.12, 0.18))
      const alone = k(2, 2, 0.04, 0.12) * (1 - k(2, 2, 0.84, 0.9))
      const refilled = k(2, 2, 0.03, 0.14)
      const recharged = k(2, 2, 0.74, 0.86)
      const elapsed = [2 * k.raw(2, 1, 0.14, 0.8), 4.5 * k.raw(2, 2, 0.2, 0.64)]
      const used = k.since(2, 2) ? WH * (1 - refilled) + 20 * elapsed[1] * (1 - recharged) : 45 * elapsed[0]
      for (let i = 0; i < WH; i++) {
        const gone = clamp(used - i)
        cells.set(i, { color: c.deep, amount: gone, scale: 1 - 0.25 * gone })
      }
      cap.write(n(Math.round(WH - used), 0) + ' Wh')
      const plugged = k(2, 0, 0.2, 0.75)
      loads.forEach((block, i) => {
        block.fade(stagger(plugged, i, 3, 0.2))
        block.dim(Math.max(0.7 * empty, i === 1 ? 0 : 0.85 * alone))
      })
      const watts = k.since(2, 1) ? mix(45, 20, alone) * (1 - empty) : LOADS.reduce((s, w, i) => s + w * stagger(plugged, i, 3, 0.2), 0)
      meter.write(n(Math.round(watts), 0) + ' W')
      cable.flow(k.seconds * 0.35, k(2, 0, 0.2, 0.3) * (watts / 45))
      runs[0].span(START, hour(elapsed[0]))
      runs[1].span(START, hour(elapsed[1]))
      tracks.forEach((track) => track.fade(k(2, 1, 0, 0.1)))
      hours.forEach((label) => label.fade(k(2, 1, 0.02, 0.12)))
      verdicts[0].fade(k(2, 1, 0.82, 0.92))
      verdicts[1].fade(k(2, 2, 0.64, 0.72))

      // ---- The log ----
      const rows = k.raw(3, 2, 0.2, 0.84)
      durations.forEach((ms, i) => {
        const grown = ms * stagger(rows, i, durations.length, 0.2)
        const bad = ms > DEADLINE
        entries[i].ok.span(START, at(Math.min(grown, DEADLINE))).tone(c.metal, bad ? 0.85 : 0)
        entries[i].over.span(at(DEADLINE), at(Math.max(grown, DEADLINE)))
      })
      minutes.forEach((label, i) => label.fade(k(3, 2, i ? 0.8 : 0.24, i ? 0.88 : 0.3)))
      results.forEach((label, i) => label.fade(k(3, 2, i ? 0.84 : 0.3, i ? 0.92 : 0.36)))
      tally.fade(k(3, 2, 0.86, 0.94))
      cards.forEach((card, i) => card.fade(k(3, 3, 0.12 + i * 0.22, 0.28 + i * 0.22)).lift(-0.3 * (1 - k(3, 3, 0.12 + i * 0.22, 0.3 + i * 0.22))))
    },
  }
}

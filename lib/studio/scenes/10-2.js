// Why a hidden layer changes the answer. One neuron is a flat sheet: height = score. A flat sheet cannot put the
// corners 01 and 10 above the threshold and 00 and 11 below it. ReLU folds the sheets, and two folds make a valley.
import { BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, MeshStandardMaterial, Vector3 } from 'three'

export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, bump } = kit
  // The learner's settings: how much ReLU folds, and the weight a of h₂ in the output.
  const fold = kit.smooth(1)
  const gain = kit.smooth(1)
  const CUT = 0.5

  // ---- Three square boards seen from a corner. Corner xy: x goes right, y goes left, both go back. ----
  const R = 1.75
  const H = 1.15
  const GROUND = -1.35
  const BOARD = [-4.25, 0, 4.25]
  const SUM = 2
  const spot = (b, x, y) => [BOARD[b] + R * (x - y), R * (1 - x - y)]
  // Order used in the lesson: 00, 01, 10, 11. A disagreement must be checked.
  const cases = [
    [0, 0],
    [0, 1],
    [1, 0],
    [1, 1],
  ]
  const wanted = ([x, y]) => x !== y
  const hue = (corner) => (wanted(corner) ? c.value : c.memory)
  const whole = (v) => Math.round(v) || 0
  const soft = (color, k = 0.3) => '#' + new Color(color).lerp(new Color('#0b1b29'), k).getHexString()

  // Without WebGL, faces are sorted by their center: a large floor would cover the boards.
  if (!kit.flat) kit.floor({ w: 26, d: 15, y: GROUND, at: [0, 3] })

  // ---- A sheet: a fine grid whose diagonal follows the fold. Color shows the height. ----
  const GRID = 12
  const cells = Array.from({ length: (GRID + 1) ** 2 }, (_, i) => [(i % (GRID + 1)) / GRID, Math.floor(i / (GRID + 1)) / GRID])
  const triangles = []
  for (let j = 0; j < GRID; j++)
    for (let i = 0; i < GRID; i++) {
      const a = j * (GRID + 1) + i
      const d = a + GRID + 2
      triangles.push(a, a + 1, d, a, d, a + GRID + 1)
    }
  function makeSheet(b) {
    const geometry = new BufferGeometry()
    const points = new BufferAttribute(new Float32Array(cells.flatMap(([x, y]) => [R * (x - y), 0, R * (1 - x - y)])), 3)
    geometry.setAttribute('position', points)
    geometry.setAttribute('normal', new BufferAttribute(new Float32Array(cells.flatMap(() => [0, 1, 0])), 3))
    geometry.setAttribute('cell', new BufferAttribute(new Float32Array(cells.flat()), 2))
    geometry.setIndex(triangles)
    // hard = 0 shades by height, hard = 1 paints two flat colors on either side of the threshold.
    const uniforms = {
      hard: { value: 0 },
      low: { value: new Color(c.memory) },
      high: { value: new Color(c.value) },
      paper: { value: new Color('#a9bfcd') },
    }
    const material = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.75, side: DoubleSide, flatShading: true })
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms)
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 cell;\nvarying vec3 vSheet;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvSheet = vec3(cell, position.y / ${H.toFixed(3)});`)
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vSheet;\nuniform float hard;\nuniform vec3 low;\nuniform vec3 high;\nuniform vec3 paper;')
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float level = vSheet.z;
          float edge = fwidth(level) + 0.0001;
          vec3 heat = level > 0.0 ? mix(paper, high, min(level, 1.0)) : mix(paper, paper * 0.35, min(-level, 1.0));
          vec3 tone = mix(heat, mix(low, high, smoothstep(${CUT.toFixed(3)} - 0.002 - edge, ${CUT.toFixed(3)} - 0.002, level)), hard);
          vec2 square = abs(fract(vSheet.xy * 4.0 - 0.5) - 0.5) / (fwidth(vSheet.xy * 4.0) * 1.2 + 0.0001);
          tone *= 1.0 - 0.3 * (1.0 - min(min(square.x, square.y), 1.0));
          diffuseColor.rgb *= tone * 0.52;`,
        )
    }
    const mesh = new Mesh(geometry, material)
    mesh.castShadow = true
    mesh.frustumCulled = false
    const item = kit.custom(mesh, { at: [BOARD[b], 0.012, 0] })
    return {
      item,
      // Height of every point from a score function, then the coloring.
      shape(score, hard = 0) {
        cells.forEach(([x, y], i) => points.setY(i, H * score(x, y)))
        points.needsUpdate = true
        uniforms.hard.value = hard
        // Without WebGL the sheet is an outline with its fold: 00, 10, 11, 01, 00, then the diagonal to 11.
        if (kit.flat)
          mesh.userData.curve = [[0, 0], [1, 0], [1, 1], [0, 1], [0, 0], [1, 1]].map(([x, y]) => new Vector3(R * (x - y), H * score(x, y), R * (1 - x - y)))
        return this
      },
      fade(k) {
        item.fade(k)
        return this
      },
    }
  }
  const sheets = BOARD.map((_, b) => makeSheet(b))
  const copies = [0, 1].map((b) => makeSheet(b))

  // Flat pieces of a table: a colored chip, or a word written on the plate.
  const chip = (parent, x, y, w, h, color, text, textSize = 0.42) =>
    kit.block({ parent, at: [x, y, 0.08], size: [w, h, 0.12], color: soft(color, 0.2), face: 'front', text, textSize })
  const word = (parent, x, y, w, text, color = c.text, textSize = 0.36) =>
    kit.block({ parent, at: [x, y, -0.012], size: [w, 0.5, 0.02], color: c.deep, face: 'front', text, textSize, textColor: color, shadow: false, rough: 0.8 })

  const TALL = 3.2 * H - GROUND
  // A sign moves towards the camera so that the glass and the sheet never cut its digits.
  const NEAR = [0.45, 0.65]
  // Height and depth of the consoles, and of a point of their tilted face.
  const DESK = [-0.3, 4]
  const onDesk = (y, z = 0) => [DESK[0] + y * Math.cos(0.75) + z * Math.sin(0.75), DESK[1] - y * Math.sin(0.75) + z * Math.cos(0.75)]
  const boards = BOARD.map((cx, b) => {
    const frame = kit.group({ at: [cx, 0, 0], turn: [0, Math.PI / 4, 0] })
    const side = R * Math.SQRT2
    ;[
      [0, side / 2, side, 0.045],
      [0, -side / 2, side, 0.045],
      [side / 2, 0, 0.045, side],
      [-side / 2, 0, 0.045, side],
    ].forEach(([x, z, w, d]) => kit.block({ parent: frame, at: [x, 0, z], size: [w, 0.04, d], color: c.metal, shadow: false }))
    const corners = cases.map((corner) => {
      const [x, z] = spot(b, ...corner)
      const front = corner[0] + corner[1] === 0
      return {
        // Offsets of the sign and of the score from the corner of the sheet.
        drop: front ? -0.42 : 0.38,
        rise: front ? 0.16 : 0.68,
        pole: kit.block({ at: [x, GROUND + TALL / 2, z], size: [0.08, TALL, 0.08], round: true, color: c.metal }),
        ball: kit.ball({ at: [x, 0, z], r: 0.11, color: hue(corner) }),
        sign: kit.block({ at: [x, front ? -0.42 : 0.38, z], size: [0.7, 0.48, 0.12], turn: [-0.5, 0, 0], face: 'front', color: soft(hue(corner), 0.12), text: corner.join(''), textSize: 0.42, pick: corner.join('') }),
        score: kit.label({ at: [x, front ? 0.16 : 0.68, z], anchor: 'bottom', text: '0' }),
      }
    })
    const crease = kit.block({ at: [cx, 0.03, 0], size: [0.05, 0.03, 2 * R], color: c.text, shadow: false })
    // The console under the board: formula, the four cases, the four scores.
    const desk = kit.group({ at: [cx, ...DESK], turn: [-0.75, 0, 0] })
    const plate = kit.block({ parent: desk, at: [0, 0, -0.05], size: [3.62, 1.9, 0.1], color: c.deep, rough: 0.8 })
    const name = kit.block({ parent: desk, at: [0, 0.62, 0.06], size: [3.4, 0.5, 0.12], face: 'front', color: soft(c.weight, 0.2), text: '', textSize: 0.37 })
    const heads = cases.map((corner, i) => chip(desk, -1.275 + 0.85 * i, 0.08, 0.76, 0.4, hue(corner), corner.join(''), 0.35))
    const values = cases.map((_, i) => chip(desk, -1.275 + 0.85 * i, -0.52, 0.76, 0.58, c.base, '0', 0.46))
    return { frame, corners, crease, desk, plate, name, heads, values }
  })

  // The threshold: a sheet of glass at 0.5 on the output board.
  const glass = kit.group({ at: [BOARD[SUM], CUT * H, 0], turn: [0, Math.PI / 4, 0] })
  const S = R * Math.SQRT2 + 0.3
  const pane = kit.block({ parent: glass, size: [S, 0.02, S], color: c.weight, shadow: false })
  ;[
    [0, S / 2, S, 0.05],
    [0, -S / 2, S, 0.05],
    [S / 2, 0, 0.05, S],
    [-S / 2, 0, 0.05, S],
  ].forEach(([x, z, w, d]) => kit.block({ parent: glass, at: [x, 0, z], size: [w, 0.04, d], color: c.weight, shadow: false }))
  const plaque = kit.label({ at: [BOARD[SUM] + S / Math.SQRT2 + 0.32, CUT * H, 0], anchor: 'left', size: 's', color: c.weight, text: t('threshold 0.5', 'seuil 0,5') })

  // Strips under the consoles.
  const strip = (x, w, color, text, textColor) =>
    kit.block({ at: [x, ...onDesk(-1.25)], size: [w, 0.5, 0.1], turn: [-0.75, 0, 0], face: 'front', color, text, textColor, textSize: 0.37 })
  const hidden = strip((BOARD[0] + BOARD[1]) / 2, BOARD[1] - BOARD[0] + 3.62, '#2c2552', t('hidden layer', 'couche cachée'), c.text)
  const tally = strip(BOARD[SUM], 3.62, soft(c.compute, 0.2), '4 / 4')

  // ---- Step 1, on the left: a camera and a scale vote on four boxes. ----
  const LEFT = -0.75
  const PLATE = LEFT + 0.75
  const vignette = kit.group()
  const camera = kit.group({ parent: vignette, at: [LEFT - 1.95, GROUND + 1.95, -0.1], turn: [0, 0.95, 0] })
  camera.rest.scale.setScalar(1.45)
  kit.block({ parent: camera, size: [0.84, 0.54, 0.4], color: c.base })
  kit.block({ parent: camera, at: [0, 0, 0.26], size: [0.38, 0.16, 0.38], round: true, turn: [Math.PI / 2, 0, 0], color: c.deep })
  kit.ball({ parent: camera, at: [0, 0, 0.3], r: 0.13, color: '#86a9bd' })
  kit.block({ parent: vignette, at: [LEFT - 1.95, GROUND + 0.8, -0.1], size: [0.14, 1.6, 0.14], round: true, color: c.metal })
  const balance = kit.group({ parent: vignette, at: [PLATE, GROUND + 0.27, 0.3] })
  balance.rest.scale.setScalar(1.8)
  kit.block({ parent: balance, size: [0.92, 0.3, 0.62], color: c.base })
  const tray = kit.block({ parent: balance, at: [0, 0.27, 0], size: [0.86, 0.07, 0.86], round: true, color: c.metal, metal: 0.4 })
  // Is the box full? The camera says yes when it sees the contents, the scale when the tray sinks.
  const parcels = cases.map(([x]) => {
    const group = kit.group({ parent: vignette, at: [PLATE, GROUND + 1.25, 0.3] })
    kit.block({ parent: group, size: [1.15, 0.86, 0.85], color: c.copper, rough: 0.8 })
    kit.block({ parent: group, at: [0, 0.43, 0], size: [0.97, 0.02, 0.67], color: '#2a1a12' })
    if (x) [[-0.27, 0.06], [0.02, -0.08], [0.29, 0.07]].forEach(([dx, dz]) => kit.ball({ parent: group, at: [dx, 0.47, dz], r: 0.19, color: '#d7e4ea' }))
    return group
  })
  const card = (x, z) => kit.block({ parent: vignette, at: [x, GROUND + 0.3, z], size: [1.7, 0.72, 0.1], turn: [-0.6, 0, 0], face: 'front', color: '#9db1be', text: '', textSize: 0.5 })
  const cards = [card(LEFT - 1.95, 1.5), card(PLATE, 1.9)]
  const devices = [
    kit.label({ parent: vignette, at: [LEFT - 1.95, GROUND, 2.15], anchor: 'top', text: t('camera', 'caméra') }),
    kit.label({ parent: vignette, at: [PLATE, GROUND, 2.55], anchor: 'top', text: t('scale', 'balance') }),
  ]
  const digits = [0, 1].map(() => kit.token({ at: [0, 0, 0], size: 'l', color: '#c9d8e2', text: '0' }))
  const arrows = [
    kit.label({ at: [BOARD[SUM] + 0.45, GROUND + 0.05, 2.35], anchor: 'left', style: 'plain', size: 's', text: t('camera x →', 'caméra x →') }),
    kit.label({ at: [BOARD[SUM] - 0.35, GROUND + 0.05, 2.35], anchor: 'right', style: 'plain', size: 's', text: t('← scale y', '← balance y') }),
  ]

  // ---- The ledger keeps every attempt. It then shows what ReLU does to four scores. ----
  const ledger = kit.group({ at: [LEFT, 0.12, 0.5], turn: [-0.7, 0, 0] })
  const slate = kit.block({ parent: ledger, at: [0, 0, -0.05], size: [5.6, 3.7, 0.1], color: c.deep, rough: 0.8, radius: 0.08 })
  const COLS = [-0.86, -0.12, 0.62, 1.36]
  const LINES = [1.34, 0.68, -0.08, -0.74, -1.4]
  const top = cases.map((corner, i) => chip(ledger, COLS[i], LINES[0], 0.66, 0.46, c.base, corner.join(''), 0.37))
  const rows = [0, 1, 2, 3].map((r) => ({
    label: word(ledger, -2.0, LINES[r + 1], 1.5, ''),
    cells: cases.map((_, i) => chip(ledger, COLS[i], LINES[r + 1], 0.66, 0.52, c.base, '0', 0.42)),
    mark: chip(ledger, 2.23, LINES[r + 1], 0.9, 0.52, c.alert, '3 / 4', 0.35),
  }))
  const rule = kit.block({ parent: ledger, at: [0, 0.3, 0.01], size: [5.2, 0.03, 0.03], color: c.base, shadow: false })
  const note = kit.block({ parent: ledger, at: [0, -1.05, -0.012], size: [5.2, 1.1, 0.02], color: c.deep, face: 'front', text: t('ReLU keeps positive values\nand turns negative values into 0', 'La ReLU garde les positifs\net remplace les négatifs par 0'), textSize: 0.33, textColor: c.text, shadow: false, rough: 0.8 })

  // ---- The contradiction: two rods that should share one center. ----
  const [mid] = spot(SUM, 0.5, 0.5)
  const rods = [
    kit.block({ at: [mid, 0, 0], size: [0.1, 0.1, 2 * R], color: c.memory }),
    kit.block({ at: [mid, H, 0], size: [2 * R, 0.1, 0.1], color: c.value }),
  ]
  const hearts = [
    kit.ball({ at: [mid, 0, 0], r: 0.14, color: c.memory }),
    kit.ball({ at: [mid, H, 0], r: 0.14, color: c.value }),
  ]
  const gap = kit.block({ at: [mid, H / 2, 0], size: [0.1, H - 0.26, 0.1], color: c.alert, shadow: false })
  const clash = kit.label({ at: [mid + 0.18, H * 0.42, 0], anchor: 'left', size: 's', color: c.alert, text: t('one center,\ntwo heights', 'un seul centre,\ndeux hauteurs') })

  // ---- Signs of the equation h₁ + h₂ = s, between the rows of scores. ----
  const between = (b) => [(BOARD[b] + BOARD[b + 1]) / 2, ...onDesk(-0.46, 0.14)]
  const plus = kit.label({ at: between(0), size: 'xl', style: 'plain', text: '+' })
  const equals = kit.label({ at: between(1), size: 'xl', style: 'plain', text: '=' })

  // The consoles stand in front, so perspective makes them set the width of a row of boards.
  const row = (from, to, high, low = 4.35) => [BOARD[from] - 1.85, GROUND, low, BOARD[to] + 1.85, high, -R]
  const first = (high) => [BOARD[SUM] - R - 0.2, GROUND + 0.3, R, BOARD[SUM] + R + 0.4, high, -R]
  const start = { on: [first(1.1), [LEFT - 2.9, GROUND, 2, PLATE + 0.9, 1, -0.5], devices, arrows], yaw: -4, pitch: 32, pad: 0.03 }
  const attempts = { on: [first(1.5), slate, plaque], yaw: -4, pitch: 36, pad: 0.03 }
  // The false alarm in corner 11 stands at a height of 2.
  const climb = { on: [first(3.1), slate, plaque], yaw: -4, pitch: 36, pad: 0.03 }
  const cross = { on: [[BOARD[SUM] - R - 0.4, -0.8, R + 0.2, BOARD[SUM] + R + 0.4, 1.6, -R], plaque], yaw: -12, pitch: 41 }
  const one = { on: [[BOARD[0] - 1.75, 0, 3.6, BOARD[0] + 1.75, 1.8, -R], [BOARD[0] + 2.3, -1.3, 1.9, BOARD[0] + 7.9, 1.55, -0.6]], yaw: 3, pitch: 36, pad: 0.03 }
  const pair = { on: [row(0, 1, 1.6)], yaw: 0, pitch: 38, pad: 0.03 }
  const wide = { on: [row(0, 2, 1.7, 4.9), plaque], yaw: 0, pitch: 42, pad: 0.025 }
  // In this beat the sum climbs to 2.
  const tall = { on: [row(0, 2, 3.4, 4.9), plaque], yaw: 0, pitch: 42, pad: 0.025 }

  return {
    steps: [
      {
        title: t('One flat sheet is not enough', 'Une feuille plate ne suffit pas'),
        beats: [
          {
            shot: start,
            say: t(
              'Is the box full? A camera and a scale each vote: 1 for yes, 0 for no. The two votes, x then y, lead to one of four corners.',
              'La boîte est-elle pleine ? Une caméra et une balance votent : 1 pour oui, 0 pour non. Les votes x puis y mènent à l’un des quatre coins.',
            ),
          },
          {
            shot: attempts,
            say: t(
              'Same vote, 00 or 11: let the box through. Different votes, **01** or **10**: check it. This rule is called **XOR**.',
              'Votes identiques, 00 ou 11 : laisse passer la boîte. Votes différents, **01** ou **10** : contrôle-la. C’est la règle **XOR**.',
            ),
          },
          {
            shot: climb,
            say: t(
              'A neuron is a **flat sheet**: its height is the score s. With s = x + y and a threshold of 0.5, corner 11 is a false alarm.',
              'Un neurone est une **feuille plate** : sa hauteur donne le score s. Avec s = x + y et un seuil de 0,5, le coin 11 est une fausse alerte.',
            ),
          },
          {
            shot: attempts,
            say: t(
              'Tilt it to one side, then the other: it catches one disagreement and misses the other. A flat sheet never beats **3 out of 4**.',
              'Incline-la d’un côté, puis de l’autre : elle repère un désaccord et rate l’autre. Une feuille plate ne dépasse jamais **3 sur 4**.',
            ),
          },
          {
            shot: cross,
            say: t(
              'Both diagonals of a flat sheet meet at its center. Blue needs it below the threshold, orange above: **impossible**.',
              'Les deux diagonales d’une feuille plate se croisent au centre. Le bleu le veut sous le seuil, l’orange au-dessus : **impossible**.',
            ),
          },
        ],
      },
      {
        title: t('Fold, then add', 'Plier, puis additionner'),
        beats: [
          {
            shot: one,
            say: t(
              'A first neuron computes x − y. **ReLU** turns negative values into 0: it folds the sheet. Only 10 still stands out.',
              'Un premier neurone calcule x − y. La **ReLU** remplace les négatifs par 0 : elle plie la feuille. Seul 10 dépasse encore.',
            ),
          },
          {
            shot: pair,
            say: t(
              'A second neuron computes y − x, the opposite slope. Once folded, it responds only to **01**.',
              'Un deuxième neurone calcule y − x, la pente inverse. Une fois plié, il ne réagit qu’à **01**.',
            ),
          },
          {
            shot: wide,
            say: t(
              'These two neurons form the **hidden layer**. The output adds their scores, corner by corner: the sheet becomes a valley, |x − y|.',
              'Ces deux neurones forment la **couche cachée**. La sortie additionne leurs scores, coin par coin : la feuille devient une vallée, |x − y|.',
            ),
          },
          {
            say: t(
              'The threshold 0.5 now passes over both blue corners and under both orange ones: **4 out of 4**.',
              'Le seuil de 0,5 passe maintenant au-dessus des deux coins bleus et sous les deux orange : **4 sur 4**.',
            ),
          },
        ],
      },
      {
        title: t('Without ReLU, everything flattens', 'Sans ReLU, tout s’aplatit'),
        beats: [
          {
            shot: wide,
            say: t(
              'Remove both ReLUs. In 01 and in 10, −1 cancels 1. The score is **0 everywhere**, so no disagreement is caught.',
              'Retire les deux ReLU. En 01 comme en 10, −1 annule 1. Le score vaut **0 partout** : aucun désaccord n’est repéré.',
            ),
          },
          {
            shot: tall,
            say: t(
              'Try other weights: two flat sheets always add up to a **flat sheet**. A single neuron would do the same job.',
              'Essaie d’autres poids : deux feuilles plates donnent toujours une **feuille plate**. Un seul neurone ferait pareil.',
            ),
          },
          {
            shot: wide,
            say: t(
              'Put the ReLUs back. Weighted sums, folds, then a new sum: this network is a **multilayer perceptron**, or MLP.',
              'Remets les ReLU. Sommes pondérées, pliages, puis nouvelle somme : ce réseau est un **perceptron multicouche**, ou MLP.',
            ),
          },
          {
            say: t(
              'Disconnect h₂. For 00, 01, 10, 11, the outputs are 0, 0, 1, 0. Only **01** fails: 3 out of 4, or 75%.',
              'Coupe h₂. Pour 00, 01, 10, 11, les sorties valent 0, 0, 1, 0. Seul **01** échoue : 3 sur 4, soit 75 %.',
            ),
          },
        ],
      },
    ],
    explore: [1, 3, 1],
    hint: t(
      'How many corners stay right without the ReLUs? Predict, then test. Click a sign to read its calculation.',
      'Combien de coins restent justes sans les ReLU ? Fais ta prédiction, puis teste. Clique sur un panneau pour lire son calcul.',
    ),
    buttons: [
      {
        label: t('Remove the ReLUs', 'Retirer les ReLU'),
        on: () => fold.target === 0,
        run() {
          kit.goto(1, 3)
          fold.to(fold.target ? 0 : 1)
          kit.say(tell())
        },
      },
      ...[
        [0, t('Disconnect h₂', 'Couper h₂')],
        [2, t('Double h₂', 'Doubler h₂')],
      ].map(([value, label]) => ({
        label,
        on: () => gain.target === value,
        run() {
          kit.goto(1, 3)
          gain.to(gain.target === value ? 1 : value)
          kit.say(tell())
        },
      })),
    ],
    pick(key) {
      const [x, y] = [...key].map(Number)
      kit.goto(1, 3)
      const [h1, h2] = [x - y, y - x].map((v) => (fold.target ? Math.max(0, v) : v) || 0)
      const a = gain.target
      const s = h1 + a * h2 || 0
      const sum = `s = ${n(h1)} + ${a === 1 ? '' : n(a) + ' × '}${h2 < 0 ? `(${n(h2)})` : n(h2)} = ${n(s)}`
      const ok = s >= CUT === (x !== y)
      kit.say(
        t(
          `${key}: ${sum}, so ${s >= CUT ? 'check the box' : 'let it through'}. ${ok ? 'Correct.' : 'Wrong.'}`,
          `${key} : ${sum}, donc ${s >= CUT ? 'boîte à contrôler' : 'on laisse passer'}. ${ok ? 'Bonne réponse.' : 'Mauvaise réponse.'}`,
        ),
      )
    },
    reset() {
      fold.set(1)
      gain.set(1)
    },
    update(k) {
      // The learner's settings act on the last picture of step 2. The lesson plays with its own.
      const own = k(1, 3, 0, 0.1) * (1 - k(2, 0, 0, 0.1))
      const a = mix(1, gain.value, own) * (1 - k(2, 3, 0.25, 0.6))
      const ply = mix(1, fold.value, own) * (1 - k(2, 0, 0.2, 0.6)) + k(2, 2, 0.4, 0.75)
      const other = k(2, 1, 0.2, 0.55) - k(2, 2, 0.1, 0.35)

      // Scores before ReLU: x − y and y − x, or x and y in the flat experiment.
      const flat = [(x, y) => x - y * (1 - other), (x, y) => y - x * (1 - other)]
      const bent = [k(1, 0, 0.55, 0.8), k(1, 1, 0.5, 0.78)].map((p) => p * ply)
      const respond = flat.map((f, i) => (x, y) => {
        const v = f(x, y)
        return v < 0 ? v * (1 - bent[i]) : v
      })

      // ---- Step 1: one neuron on the output board, tilted three ways. ----
      const tilt = [k(0, 2, 0.2, 0.42), k(0, 3, 0.08, 0.28), k(0, 3, 0.54, 0.74)]
      const weights = [0, 1].map((i) => mix(mix(tilt[0], [-1, 1][i], tilt[1]), [1, -1][i], tilt[2]))
      const ideal = k(0, 4, 0.12, 0.4)
      const alone = (x, y) => mix(weights[0] * x + weights[1] * y, Math.abs(x - y), ideal)

      // ---- Step 2: copies of the two folded sheets travel to the output board and add up. ----
      const fly = [k(1, 2, 0.16, 0.42), k(1, 2, 0.5, 0.76)]
      const landed = [fly[0] > 0.999 ? 1 : 0, k(1, 2, 0.7, 0.78)]
      const together = (x, y) => respond[0](x, y) * landed[0] + a * respond[1](x, y) * landed[1]
      const clear = k(1, 0, 0, 0.1)
      const output = k.step === 0 ? alone : (x, y) => mix(alone(x, y), together(x, y), clear)

      const arrival = [k(1, 0, 0.02, 0.12), k(1, 1, 0.04, 0.16), 1 - k(1, 0, 0, 0.08) + k(1, 2, 0.02, 0.12)]
      const scores = [respond[0], respond[1], output]
      const cut = k.step === 0 ? k(0, 2, 0.5, 0.64) * (1 - k(1, 0, 0, 0.08)) : k(1, 3, 0.15, 0.4)
      sheets[0].shape(scores[0]).fade(k(1, 0, 0.1, 0.24))
      sheets[1].shape(scores[1]).fade(k(1, 1, 0.08, 0.22))
      sheets[2].shape(scores[2], cut).fade(k.step === 0 ? k(0, 2, 0.06, 0.18) * (1 - k(0, 4, 0.02, 0.14)) : landed[0])

      // The copy of h₂ comes back when the lesson disconnects it.
      const leave = k(2, 3, 0.2, 0.6)
      copies.forEach((copy, i) => {
        const back = i ? leave : 0
        const p = fly[i] * (1 - back)
        const moving = (p > 0 && p < 0.999) || (i === 1 && landed[1] < 1 && p > 0)
        copy.shape((x, y) => respond[i](x, y)).fade(moving ? clamp(p * 8) * (i ? 1 - k(1, 2, 0.74, 0.8) * (back ? 0 : 1) : 1) : 0)
        copy.item.place(mix(BOARD[i], BOARD[SUM], p), 0.02 + 3 * p * (1 - p), 0)
      })

      // ---- Step 1, first beat: each box collects two votes, and the votes name a corner. ----
      const from = (j) => 0.03 + 0.235 * j
      const voting = 1 - k(0, 1, 0, 0.09)
      vignette.fade(voting)
      const turn = clamp(Math.floor((k.k - 0.03) / 0.235), 0, 3)
      const live = k.on(0, 0) && k.k >= 0.03
      const spoke = [0.07, 0.1].map((d) => (k.since(0, 1) ? 1 : live ? k(0, 0, from(turn) + d, from(turn) + d + 0.02) : 0))
      const shown = k.since(0, 1) ? 3 : turn
      parcels.forEach((parcel, j) => {
        const come = k(0, 0, from(j), from(j) + 0.06)
        const go = j < 3 ? k(0, 0, from(j) + 0.205, from(j) + 0.235) : 0
        // A heavy box pushes the tray down by 0.15.
        const heavy = cases[j][1] * come
        parcel.place(PLATE, GROUND + 1.25 + 1.3 * (1 - come) - 0.15 * heavy, 0.3).fade(voting * clamp(come * 4) * (1 - go))
      })
      tray.place(0, 0.27 - (0.15 / 1.8) * cases[shown][1] * (live || k.since(0, 1) ? k(0, 0, from(shown), from(shown) + 0.06) : 0), 0)
      cards.forEach((block, i) => {
        block.write(`${i ? 'y' : 'x'} = ${spoke[i] > 0.5 ? cases[shown][i] : '?'}`).glow(live ? 0.35 * bump(k.raw(0, 0, from(turn) + 0.06, from(turn) + 0.16), 0.3) : 0)
      })
      digits.forEach((token, i) => {
        const [px, pz] = spot(SUM, ...cases[turn])
        const start = [i ? PLATE : LEFT - 1.95, GROUND + 0.5, i ? 2.1 : 1.7]
        const end = [px - 0.2 * (cases[turn][0] - cases[turn][1]) + (i ? 0.24 : -0.24), (turn ? 0.38 : -0.42) + NEAR[0], pz + NEAR[1]]
        const p = k(0, 0, from(turn) + 0.095 + 0.03 * i, from(turn) + 0.16 + 0.022 * i)
        const q = start.map((v, axis) => mix(v, end[axis], p))
        token
          .write(String(cases[turn][i]))
          .place(q[0], q[1] + 3 * p * (1 - p), q[2])
          .fade(live && p > 0 ? 1 - k(0, 0, from(turn) + 0.186, from(turn) + 0.2) : 0)
      })
      arrows.forEach((arrow) => arrow.fade(1 - k(0, 4, 0, 0.1)))

      // ---- Corners: pole, ball, sign, score. ----
      let right = 0
      const still = k.step === 0 ? 1 - bump(k.raw(0, 3, 0.04, 0.32), 0.12) - bump(k.raw(0, 3, 0.5, 0.78), 0.12) : 1
      const crowd = 1 - k(1, 2, 0, 0.1)
      const numbers = [k(1, 0, 0.28, 0.38) * crowd, k(1, 1, 0.24, 0.34) * crowd, k.step === 0 ? k(0, 2, 0.42, 0.5) * still * (1 - k(0, 4, 0, 0.1)) : 0]
      // Agreements take their color first, then disagreements.
      const known = cases.map((corner) => (wanted(corner) ? k(0, 1, 0.52, 0.64) : k(0, 1, 0.2, 0.32)))
      const tables = [k(1, 1, 0, 0.12), k(1, 1, 0.24, 0.36), k(1, 2, 0.08, 0.18)]
      boards.forEach(({ frame, corners, crease, plate, name, heads, values }, b) => {
        const here = arrival[b]
        frame.fade(here)
        crease.fade(b === SUM ? 0 : bent[b]).glow(b === SUM ? 0 : bump(k.raw(1, b, 0.45, 1), 0.25))
        plate.fade(tables[b])
        name.fade(b === SUM ? tables[b] : here)
        corners.forEach(({ pole, ball, sign, score, drop, rise }, i) => {
          const [x, y] = cases[i]
          const v = scores[b](x, y)
          const [px, pz] = spot(b, x, y)
          const colored = b === SUM ? known[i] : 1
          const named = b === SUM ? k(0, 0, from(i) + 0.18, from(i) + 0.2) : 1
          const hop = b === SUM ? 0.2 * bump(k.raw(0, 1, wanted(cases[i]) ? 0.5 : 0.18, wanted(cases[i]) ? 0.68 : 0.36), 0.4) : 0
          pole.stretch((H * v + hop - GROUND) / TALL).fade(here)
          ball.place(px, H * v + hop, pz).tone(c.metal, 1 - colored).fade(here)
          sign
            .place(px - 0.2 * (x - y), H * v + hop + drop + NEAR[0], pz + NEAR[1])
            .tone(c.base, 1 - colored)
            .fade(here * named)
          const value = whole(v)
          const checked = value >= CUT
          const good = checked === wanted(cases[i])
          if (b === SUM && good) right++
          const judged = b === SUM && cut > 0.6
          // Above its sign on the sides, above the ball at the front. On the output board, 00 and 11 have room
          // beside their sign. A long verdict grows towards the board, away from the ledger.
          const beside = b === SUM && x === y
          const away = x + y || beside ? NEAR : [0, 0]
          const long = judged && !good && !beside ? x - y : 0
          score.pivot.set(beside ? 0 : 0.5 + 0.5 * long, beside ? 0.5 : 0)
          score
            .write(
              judged && !good && k.step === 0 ? (checked ? t('false alarm: ', 'fausse alerte : ') : t('missed: ', 'raté : ')) + n(value) : n(value),
              judged ? (good ? c.compute : c.alert) : c.text,
            )
            .place(px - 0.2 * (x - y) + 0.35 * long + (beside ? 0.42 : 0), H * v + hop + (beside ? drop : rise) + away[0], pz + away[1])
            .fade(numbers[b] * here)

          // The same number, in the console of the board.
          heads[i].fade(tables[b])
          const seen = b === SUM ? k(1, 2, 0.42, 0.48) : b ? k(1, 1, 0.26, 0.38) : tables[0]
          values[i]
            .write(n(value))
            .tone(soft(good ? c.compute : c.alert, 0.2), judged ? 1 : 0)
            .fade(seen)
          if (b === SUM && wanted(cases[i])) values[i].glow(0.6 * bump(k.raw(1, 2, i === 2 ? 0.42 : 0.7, i === 2 ? 0.6 : 0.95), 0.3))
        })
      })

      // ---- The ledger: the rule, then one row per attempt. ----
      const trying = k.step === 0
      const desk = trying ? k(0, 1, 0.06, 0.18) * (1 - k(0, 4, 0, 0.1)) : k(1, 0, 0.1, 0.2) * (1 - k(1, 1, 0, 0.1))
      ledger.fade(desk)
      if (!trying) ledger.place(BOARD[0] + 5.1, 0.12, 0.7)
      if (kit.flat) slate.fade(0)
      top.forEach((block, i) => block.tone(soft(hue(cases[i]), 0.2), trying ? known[i] : 1).fade(desk))
      rule.fade(desk)
      const folded = k(1, 0, 0.72, 0.82)
      const formulas = [
        [(x, y) => x + y, 's = x + y', k(0, 2, 0.2, 0.3), k(0, 2, 0.42, 0.5), k(0, 2, 0.58, 0.68)],
        [(x, y) => y - x, 's = y − x', k(0, 3, 0.08, 0.16), k(0, 3, 0.28, 0.34), k(0, 3, 0.34, 0.42)],
        [(x, y) => x - y, 's = x − y', k(0, 3, 0.52, 0.6), k(0, 3, 0.74, 0.8), k(0, 3, 0.8, 0.88)],
      ]
      rows.forEach(({ label, cells: line, mark }, r) => {
        const attempt = formulas[r - 1]
        if (!trying) {
          // Two rows: before and after ReLU. The negative score is the one that changes.
          const when = r === 0 ? k(1, 0, 0.26, 0.36) : r === 1 ? folded : 0
          label.write(r ? 'h₁' : 'x − y', r ? c.weight : c.text).fade(desk * (r < 2 ? (r ? k(1, 0, 0.55, 0.65) : 1) : 0))
          line.forEach((block, i) => {
            const v = cases[i][0] - cases[i][1]
            block
              .write(n(r ? Math.max(0, v) : v))
              .tone(soft(c.alert, 0.2), r === 0 && v < 0 ? k(1, 0, 0.42, 0.52) : 0)
              .glow(r === 1 && v < 0 ? bump(k.raw(1, 0, 0.72, 1), 0.3) : 0)
              .fade(desk * when)
          })
          mark.fade(0)
          return
        }
        label.write(r ? attempt[1] : t('wanted', 'voulu'), r ? c.weight : c.text).fade(desk * (r ? attempt[2] : 1))
        line.forEach((block, i) => {
          const value = r ? attempt[0](...cases[i]) : Number(wanted(cases[i]))
          const good = value >= CUT === wanted(cases[i])
          block
            .write(n(value || 0))
            .tone(soft(r ? (good ? c.compute : c.alert) : hue(cases[i]), 0.2), r ? attempt[4] : 1)
            .fade(desk * (r ? attempt[3] : known[i]))
        })
        mark.fade(r ? desk * attempt[4] : 0)
      })
      note.fade(trying ? 0 : desk * k(1, 0, 0.4, 0.5))

      // ---- Names, threshold, result. ----
      const cutText = (body, i) => (bent[i] > 0.5 ? `ReLU(${body})` : body)
      const swapped = other > 0.5
      boards[0].name.write(`h₁ = ${cutText(swapped ? 'x' : 'x − y', 0)}`)
      boards[1].name.write(`h₂ = ${cutText(swapped ? 'y' : 'y − x', 1)}`)
      const share = own > 0.5 ? gain.target : whole(a)
      boards[SUM].name.write(share === 0 ? 's = h₁' : `s = h₁ + ${share === 1 ? '' : n(share) + ' '}h₂`)
      // The two folds, then the sum: the order of the calculation in a multilayer perceptron.
      boards.forEach(({ name }, b) => name.glow(0.6 * bump(k.raw(2, 2, b === SUM ? 0.74 : 0.42, b === SUM ? 1 : 0.76), 0.3)))
      glass.fade(cut)
      pane.fade(cut * 0.22)
      plaque.write(k.step === 0 ? t('threshold 0.5', 'seuil 0,5') : n(CUT)).fade(cut)
      tally
        .write(k(2, 3, 0.7, 0.8) > 0.5 ? t(`${right} / 4 = 75%`, `${right} / 4 = 75 %`) : t(`${right} out of 4`, `${right} sur 4`))
        .tone(soft(c.alert, 0.2), right === 4 ? 0 : 1)
        .fade(k.step === 0 ? 0 : k(1, 3, 0.5, 0.62))

      // ---- The contradiction. ----
      const drawn = [k(0, 4, 0.3, 0.45), k(0, 4, 0.42, 0.57)]
      const proof = 1 - k(1, 0, 0, 0.08)
      rods.forEach((rod, i) => {
        rod.fade(drawn[i] > 0 ? proof : 0)
        rod.object.scale[i ? 'x' : 'z'] = Math.max(drawn[i], 0.001)
      })
      hearts.forEach((heart) => heart.fade(k(0, 4, 0.56, 0.64) * proof))
      gap.fade(k(0, 4, 0.62, 0.72) * proof).glow(0.6)
      clash.fade(k(0, 4, 0.66, 0.76) * proof)

      // ---- The equation. ----
      plus.fade(k(1, 2, 0.08, 0.18) * (1 - k(2, 3, 0.15, 0.3)) * (1 - clamp(1 - gain.value) * own))
      equals.fade(k(1, 2, 0.08, 0.18))
      hidden.fade(k(1, 2, 0.1, 0.22))

      const off = Math.max(k(2, 3, 0.15, 0.35), clamp(1 - gain.value) * own)
      if (off > 0) {
        const { frame, corners, crease, desk: panel } = boards[1]
        ;[frame, crease, panel, sheets[1].item, ...corners.flatMap(({ pole, ball, sign }) => [pole, ball, sign])].forEach((item) => item.dim(0.75 * off))
      }
    },
  }

  // The effect of the current settings, in words.
  function tell() {
    const a = gain.target
    const score = ([x, y]) => {
      const [h1, h2] = [x - y, y - x].map((v) => (fold.target ? Math.max(0, v) : v))
      return h1 + a * h2
    }
    const right = cases.filter((corner) => score(corner) >= CUT === wanted(corner)).length
    const count = t(`${right} out of 4 correct.`, `${right} bonnes réponses sur 4.`)
    if (!fold.target)
      return a === 1
        ? t(`The two flat sheets cancel out: score 0 everywhere. ${count}`, `Les deux feuilles plates s’annulent : score 0 partout. ${count}`)
        : t(`Without ReLU the sum stays flat, whatever the weight of h₂. ${count}`, `Sans ReLU, la somme reste plate, quel que soit le poids de h₂. ${count}`)
    if (a === 0) return t(`Nothing responds to 01 any more: its score drops to 0. ${count}`, `Plus rien ne réagit à 01 : son score tombe à 0. ${count}`)
    if (a === 2) return t(`The score of 01 rises to 2, that of 10 stays at 1. Both pass 0.5. ${count}`, `Le score de 01 monte à 2, celui de 10 reste à 1. Les deux dépassent 0,5. ${count}`)
    return t(`Two folded sheets with the same weight: a symmetrical valley. ${count}`, `Deux feuilles pliées, de même poids : une vallée symétrique. ${count}`)
  }
}

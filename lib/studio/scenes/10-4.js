// Overfitting: the curve 2 + x + a(1 − x²) touches a wrong reading at a = 2. Training error 1.33 → 0, validation error 0 → 2.25.
import { CatmullRomCurve3, Mesh, MeshStandardMaterial, TubeGeometry, Vector3 } from 'three'

export default function scene(kit) {
  const { t, n, colors: c, mix, bump } = kit
  // The learner sets the bend of the curve, corrects the wrong reading, or opens the test box.
  const bend = kit.smooth(2)
  const noise = kit.smooth(2)
  const unsealed = kit.smooth(0)
  const truth = (x) => 2 + x
  // The two test balls sit at x = −0.25 and 0.75.
  const testError = (a) => ((a * (1 - 0.25 ** 2)) ** 2 + (a * (1 - 0.75 ** 2)) ** 2) / 2

  kit.wall({ w: 13, h: 7.6, at: [-0.85, 0.15] })

  // ---- The chart. One degree is one unit high, one volt is 3 units wide: two squares of side 1.5 fit side by side.
  const CX = -2.25
  const plot = kit.plot({
    at: [CX, 0.55, 0.1],
    w: 6.72,
    h: 4.6,
    x: [-1.12, 1.12],
    y: [0.2, 4.8],
    xTicks: [-1, 0, 1],
    yTicks: [1, 2, 3, 4],
  })
  const at = (x, y, z = 0) => {
    const [a, b] = plot.p(x, y)
    return [a + CX, b + 0.55, z + 0.1]
  }
  const volts = kit.label({ at: at(1.2, 0.3, 0.05), style: 'plain', size: 's', color: c.muted, text: t('voltage x (V)', 'tension x (V)') })
  volts.pivot.set(1, 0)
  const degrees = kit.label({ at: at(-1.12, 5.2, 0.05), style: 'plain', size: 's', color: c.muted, text: t('temperature (°C)', 'température (°C)') })
  degrees.pivot.set(0.2, 0)
  const rule = kit.path([at(-1.1, truth(-1.1), 0.02), at(1.1, truth(1.1), 0.02)], { color: c.compute, width: 0.035 })
  const ruleLabel = kit.label({ at: at(0.62, 1.95, 0.3), anchor: 'left', color: c.compute, text: '2 + x' })
  ruleLabel.pivot.set(0.5, 1)

  // The model is a bendable wire. Its height changes in proportion to a, so two tubes are enough to draw them all.
  const tube = (a) =>
    new TubeGeometry(
      new CatmullRomCurve3(
        Array.from({ length: 41 }, (_, i) => {
          const x = i / 20 - 1
          return new Vector3(...at(x, truth(x) + a * (1 - x * x), 0.12))
        }),
      ),
      96,
      0.065,
      12,
      false,
    )
  const straight = tube(0)
  const bent = tube(2)
  const wire = new Mesh(tube(0), new MeshStandardMaterial({ color: c.weight, roughness: 0.4, metalness: 0.05, envMapIntensity: 0.5 }))
  wire.castShadow = true
  wire.frustumCulled = false
  const model = kit.custom(wire)
  const shape = (a) => {
    for (const key of ['position', 'normal']) {
      const [from, to, now] = [straight, bent, wire.geometry].map((g) => g.attributes[key])
      for (let i = 0; i < now.array.length; i++) now.array[i] = from.array[i] + ((to.array[i] - from.array[i]) * a) / 2
      now.needsUpdate = true
    }
    wire.userData.curve = Array.from({ length: 25 }, (_, i) => {
      const x = i / 12 - 1
      return new Vector3(...at(x, truth(x) + a * (1 - x * x), 0.12))
    })
  }

  // The knob a, as a slider under the chart.
  const RAIL = -2.95
  const slideX = (a) => CX - 2 + 2 * a
  const rail = kit.block({ at: [CX, RAIL, 0.1], size: [4.9, 0.16, 0.2], color: c.base })
  const marks = [0, 1, 2].map((a) => kit.block({ at: [slideX(a), RAIL, 0.18], size: [0.08, 0.4, 0.1], color: c.muted }))
  const handle = kit.block({ at: [slideX(0), RAIL, 0.4], size: [1.35, 0.6, 0.4], color: c.weight, face: 'front', text: 'a = 0', textSize: 0.36 })

  // ---- Seven examples. The middle training one is wrong by 2.
  const examples = [
    [-1, 'train'],
    [0, 'train'],
    [1, 'train'],
    [-0.5, 'val'],
    [0.5, 'val'],
    [-0.25, 'test'],
    [0.75, 'test'],
  ]
  const balls = examples.map(([x]) => kit.ball({ at: at(x, truth(x) + (x === 0 ? 2 : 0), 0.3), r: 0.2, color: c.metal }))
  const [HX, HY] = [0.5, 2.5]
  const guides = [
    kit.path([at(HX, 0.2, 0.1), at(HX, HY, 0.1)], { color: c.value, width: 0.03 }),
    kit.path([at(HX, HY, 0.1), at(-1.12, HY, 0.1)], { color: c.value, width: 0.03, arrow: true }),
  ]
  const readings = [
    kit.label({ at: at(HX, 0.12, 0.2), anchor: 'top', size: 's', color: c.value, text: n(HX) }),
    kit.label({ at: at(-1.16, HY, 0.2), anchor: 'right', size: 's', color: c.value, text: n(HY) }),
  ]
  const wrong = kit.path([at(0, 2.05, 0.2), at(0, 3.75, 0.2)], { color: c.alert, width: 0.05, arrow: true })
  const wrongLabel = kit.label({ at: at(-0.06, 3.1, 0.3), anchor: 'right', color: c.alert, text: t('error of 2', 'erreur de 2') })

  // The gap between a ball and the curve is a line. Swept sideways, it becomes its square.
  // Each square opens on the side that the curve leaves free.
  const squareOf = () => kit.block({ at: at(0, 3), size: [1, 1, 0.05], color: c.alert, radius: 0.01, shadow: false })
  const squares = [squareOf(), squareOf(), squareOf()]
  const WAY = [-1, 1, -1]
  const testGaps = [squareOf(), squareOf()]
  const sides = [0, 1, 2].map(() => kit.label({ at: at(0, 3, 0.4), style: 'plain', text: '2² = 4' }))

  // ---- Three boxes keep the examples apart. Two of them then show an error.
  const BX = 3.4
  const BW = 3.6
  const BY = [2.25, 0.1, -2.05]
  const LEFT = BX - BW / 2 + 0.25
  const boxes = [
    [t('Training', 'Entraînement'), c.value],
    ['Validation', c.compute],
    ['Test', c.metal],
  ].map(([text, color], i) => {
    const group = kit.group({ at: [BX, BY[i], 0] })
    const back = kit.block({ parent: group, at: [0, -0.3, 0.06], size: [BW, 1.35, 0.12], color: c.deep })
    const head = kit.block({ parent: group, at: [0, 0.66, 0.3], size: [BW, 0.6, 0.6], color, face: 'front', text, textSize: 0.36 })
    const floor = kit.block({ parent: group, at: [0, -0.98, 0.3], size: [BW, 0.1, 0.6], color })
    return { group, back, head, floor }
  })
  // One unit of error is 1.3 long in the three boxes.
  const S = 1.3
  const bars = [0, 1, 2].map((i) => kit.block({ at: [LEFT, BY[i] + 0.02, 0.35], size: [1, 0.44, 0.44], color: c.alert }))
  const errors = [0, 1, 2].map((i) =>
    kit.label({ at: [LEFT - 0.05, BY[i] - 0.6, 0.6], anchor: 'left', text: t('error ', 'erreur ') + n(2.25) }),
  )
  const counts = [3, 2, 2].map((count, i) =>
    kit.label({ at: [i ? BX + BW / 2 - 0.12 : BX, BY[i] - 0.3, 0.7], anchor: i ? 'right' : 'center', size: 's', color: c.muted, text: `${count} ${t('examples', 'exemples')}` }),
  )
  // The balls stay close to the left side, so the count beside them hides none on a phone.
  const spot = (i, j) => [LEFT + 0.02 + j * 0.48, BY[i] - 0.3, 0.45]
  const lid = kit.group({ at: [BX, BY[2] - 0.3, 0.75] })
  const door = kit.block({ parent: lid, size: [BW, 1.3, 0.14], color: c.base })
  const lock = kit.block({ parent: lid, at: [0, -0.13, 0.16], size: [0.62, 0.5, 0.2], color: c.metal, metal: 0.4 })
  const shackle = kit.path([[-0.19, 0.08, 0.16], [-0.19, 0.3, 0.16], [0, 0.46, 0.16], [0.19, 0.3, 0.16], [0.19, 0.08, 0.16]], {
    parent: lid,
    color: c.metal,
    width: 0.05,
    smooth: true,
  })
  const sums = [0, 1].map(() => kit.token({ at: [0, 0, 1.2], text: '(0 + 4 + 0) ÷ 3', color: c.alert }))

  const chart = { on: [plot, volts, degrees, readings, balls, [-6, -2.2, 0, 1.5, 3.4, 0.3]], yaw: -7, pitch: 6, pad: 0.03 }
  const all = { on: [plot, volts, degrees, rail, handle, boxes.map((b) => b.group)], yaw: 3, pitch: 5, pad: 0.025 }

  return {
    steps: [
      {
        title: t('Split the examples first', 'Séparer d’abord les exemples'),
        beats: [
          {
            shot: chart,
            say: t(
              'Each ball is one **example**: a voltage read on the sensor, and the temperature measured at that moment.',
              'Chaque bille est un **exemple** : une tension lue sur le capteur, et la température mesurée à ce moment-là.',
            ),
          },
          {
            shot: all,
            say: t(
              'Split them before any fitting. The model adjusts its weights on the **training** balls only.',
              'On les sépare avant tout réglage. Le modèle n’ajuste ses poids que sur les billes d’**entraînement**.',
            ),
          },
          {
            say: t(
              'The **validation** balls leave the chart. They will help you choose between models.',
              'Les billes de **validation** quittent le graphique. Elles serviront à choisir entre plusieurs modèles.',
            ),
          },
          {
            say: t(
              'The **test** balls go under lock. You open this box once, when every choice is made.',
              'Les billes de **test** passent sous clé. Tu ouvriras cette boîte une seule fois, quand tous les choix seront faits.',
            ),
          },
        ],
      },
      {
        title: t('Follow a wrong reading', 'Suivre une mauvaise mesure'),
        beats: [
          {
            shot: all,
            say: t(
              'We made these examples with a known rule: 2 + x, where x is the voltage. In the middle, the reading says 4 instead of 2.',
              'On a fabriqué ces exemples avec une règle connue : 2 + x, où x est la tension. Au milieu, la mesure dit 4 au lieu de 2.',
            ),
          },
          {
            say: t(
              'The model is a flexible line with a single weight, the knob **a**. It bends the line and leaves both ends in place. At 0, the line is straight.',
              'Le modèle est une ligne souple avec un seul poids, le bouton **a**. Il plie la ligne sans bouger ses deux bouts. À 0, elle est droite.',
            ),
          },
          {
            say: t(
              'With a = 0, the line misses the middle ball by 2. Square it: 4. The mean over three balls is (0 + 4 + 0) ÷ 3 = **1.33**.',
              'Avec a = 0, la ligne rate la bille du milieu de 2. Au carré : 4. La moyenne sur trois billes vaut (0 + 4 + 0) ÷ 3 = **1,33**.',
            ),
          },
          {
            say: t(
              'Training looks for the smallest error. It pushes the knob to **a = 2**: the curve touches all three balls, error **0**.',
              'L’entraînement cherche la plus petite erreur. Il pousse le bouton à **a = 2** : la courbe touche les trois billes, erreur **0**.',
            ),
          },
        ],
      },
      {
        title: t('Check on new examples', 'Vérifier sur de nouveaux exemples'),
        beats: [
          {
            shot: all,
            say: t(
              'Bring out the **validation** balls, which the model has never seen. The curve passes 1.5 above each of them.',
              'On sort les billes de **validation**, que le modèle n’a jamais vues. La courbe passe 1,5 au-dessus de chacune.',
            ),
          },
          {
            say: t(
              'Each square is 1.5² = 2.25, so the mean is **2.25**. Perfect on known balls, the model is wrong on new ones.',
              'Chaque carré vaut 1,5² = 2,25, donc la moyenne vaut **2,25**. Parfait sur les billes connues, le modèle se trompe sur les nouvelles.',
            ),
          },
          {
            say: t(
              'Go back to a = 0, then push a up to 2. The training error falls to 0 while the validation error climbs to 2.25: this is **overfitting**.',
              'Reviens à a = 0, puis pousse a jusqu’à 2. L’erreur d’entraînement tombe à 0, celle de validation monte à 2,25 : c’est le **surapprentissage**.',
            ),
          },
        ],
      },
    ],
    explore: [2, 2, 1],
    hint: t(
      'Which a would you keep with the training error alone? And with the validation error? Open the test last.',
      'Quel a garderais-tu avec la seule erreur d’entraînement ? Et avec celle de validation ? Ouvre le test en dernier.',
    ),
    buttons: [
      ...[0, 2].map((value) => ({
        label: 'a = ' + value,
        on: () => bend.target === value,
        run() {
          bend.to(value)
          kit.goto(2, 2)
          if (unsealed.target) {
            kit.say(
              t(
                `Test error ${n(testError(value))}. But if you pick a by looking at this score, the test becomes a second validation set.`,
                `Erreur de test ${n(testError(value))}. Mais si tu choisis a en regardant ce score, le test devient une seconde validation.`,
              ),
            )
            return
          }
          const clean = noise.target === 0
          const errorsNow = t(
            `Training error ${n((value - noise.target) ** 2 / 3)}, validation error ${n((0.75 * value) ** 2)}. `,
            `Erreur d’entraînement ${n((value - noise.target) ** 2 / 3)}, erreur de validation ${n((0.75 * value) ** 2)}. `,
          )
          kit.say(
            errorsNow +
              (value
                ? clean
                  ? t('The curve misses the good reading too.', 'La courbe rate aussi la bonne mesure.')
                  : t('Training picks a = 2 and learns the wrong reading.', 'L’entraînement choisit a = 2 et apprend la mauvaise mesure.')
                : clean
                  ? t('Both agree on a = 0.', 'Les deux désignent a = 0.')
                  : t('Validation picks a = 0, the true rule.', 'La validation choisit a = 0, la vraie règle.')),
          )
        },
      })),
      {
        label: t('Correct the wrong reading', 'Corriger la mauvaise mesure'),
        on: () => noise.target === 0,
        run() {
          // Training follows the balls: it moves a to the value that fits them.
          noise.to(noise.target ? 0 : 2)
          bend.to(noise.target)
          kit.goto(2, 2)
          kit.say(
            noise.target
              ? t('The middle reading is wrong again. Training pushes a back to 2.', 'La mesure du milieu est de nouveau fausse. L’entraînement repousse a à 2.')
              : t(
                  'The middle ball drops to 2, its true value. Training and validation now both pick a = 0.',
                  'La bille du milieu descend à 2, sa vraie valeur. L’entraînement et la validation choisissent maintenant tous deux a = 0.',
                ),
          )
        },
      },
      {
        label: t('Open the test', 'Ouvrir le test'),
        on: () => unsealed.target === 1,
        run() {
          unsealed.to(unsealed.target ? 0 : 1)
          kit.goto(2, 2)
          kit.say(
            !unsealed.target
              ? t('The box is locked again. But you have already seen the score.', 'La boîte est de nouveau fermée. Mais tu as déjà vu le score.')
              : bend.target
                ? t(
                    'Test error 2.14: with a = 2, the model also misses these balls. Validation had warned you.',
                    'Erreur de test 2,14 : avec a = 2, le modèle rate aussi ces billes. La validation t’avait prévenu.',
                  )
                : t(
                    'Test error 0: with a = 0, the model is right on balls it has never seen. This score judges your choice.',
                    'Erreur de test 0 : avec a = 0, le modèle tombe juste sur des billes jamais vues. Ce score juge ton choix.',
                  ),
          )
        },
      },
    ],
    reset() {
      bend.set(2)
      noise.set(2)
      unsealed.set(0)
    },
    update(k) {
      // The learner's settings act on the last picture only, so the story stays true when it is replayed.
      const own = k(2, 2, 0.88, 0.92)
      const off = mix(2, noise.value, own)
      const opened = unsealed.value * own
      const story = k.step === 2 ? 2 * (1 - k(2, 2, 0.04, 0.2) + k(2, 2, 0.34, 0.86)) : k.on(1, 3) ? 2 * k(1, 3, 0.24, 0.72) : k.on(1, 1) ? 1.4 * bump(k.raw(1, 1, 0.34, 0.94), 0.4) : 0
      const a = mix(story, bend.value, own)
      const predict = (x) => truth(x) + a * (1 - x * x)
      const reading = (x) => truth(x) + (x === 0 ? off : 0)

      // ---- Step 1. One ball is read on the axes, then the balls go to their boxes.
      const read = k(0, 0, 0.16, 0.24) * (1 - k(0, 1, 0, 0.1))
      guides[0].draw(k(0, 0, 0.18, 0.42)).fade(read)
      guides[1].draw(k(0, 0, 0.52, 0.8)).fade(read * k(0, 0, 0.5, 0.52))
      readings[0].fade(k(0, 0, 0.12, 0.2) * read)
      readings[1].fade(k(0, 0, 0.78, 0.86) * read)
      if (k.on(0, 0)) balls[4].glow(0.9 * bump(k.raw(0, 0, 0.1, 1), 0.2))
      const named = [k(0, 1, 0.3, 0.6), k(0, 2, 0.1, 0.3), k(0, 3, 0.05, 0.2)]
      balls.forEach((ball, i) => {
        const [x, set] = examples[i]
        const home = at(x, reading(x), 0.3)
        if (set === 'train') {
          ball.place(home).tone(c.value, k(0, 1, 0.24 + 0.1 * i, 0.4 + 0.1 * i))
          return
        }
        const j = i % 2 ? 0 : 1
        const val = set === 'val'
        const slot = spot(val ? 1 : 2, j)
        const go = val ? k(0, 2, 0.26 + 0.18 * j, 0.6 + 0.18 * j) * (1 - k(2, 0, 0.12 + 0.12 * j, 0.42 + 0.12 * j)) : k(0, 3, 0.18 + 0.12 * j, 0.44 + 0.12 * j) * (1 - opened)
        ball
          .place(mix(home[0], slot[0], go), mix(home[1], slot[1], go), mix(home[2], slot[2], go) + 5 * go * (1 - go))
          .tone(c.compute, val ? named[1] : 0)
      })
      boxes.forEach((box) => box.group.fade(k(0, 1, 0.02, 0.18)).move(0.8 * (1 - k(0, 1, 0.02, 0.2)), 0, 0))
      boxes.forEach((box, i) => {
        box.head.tone(c.base, 0.8 * (1 - named[i])).glow(0.5 * bump(k.raw(0, i + 1, 0.05, 0.9), 0.3))
        box.floor.tone(c.base, 0.8 * (1 - named[i]))
      })
      counts[0].fade(k(0, 1, 0.6, 0.74) * (1 - k(1, 2, 0.02, 0.12)))
      counts[1].fade(k(0, 2, 0.8, 0.9) * (1 - k(2, 0, 0.02, 0.12)))
      counts[2].fade(k(0, 3, 0.52, 0.58) * (1 - k(0, 3, 0.6, 0.7)))
      const shut = k(0, 3, 0.62, 0.84) * (1 - opened)
      lid.move(0, 0, 0).fade(k(0, 3, 0.6, 0.64) * (1 - opened))
      lid.object.position.x = BX + 2.6 * (1 - shut)
      if (shut > 0) boxes[2].floor.tone(c.base, shut)
      const snap = k(0, 3, 0.86, 0.94)
      shackle.move(0, 0.16 * (1 - snap), 0)

      // ---- Step 2. The true rule, the wrong reading, then the model.
      rule.draw(k(1, 0, 0.1, 0.36)).fade(k(1, 0, 0.08, 0.1))
      // It steps aside while the mean crosses the chart.
      ruleLabel.fade(k(1, 0, 0.34, 0.44) * (1 - k(2, 1, 0.28, 0.33) * (1 - k(2, 1, 0.62, 0.7))))
      const point = k(1, 0, 0.52, 0.76)
      const leave = 1 - k(1, 1, 0, 0.12)
      wrong.draw(point).fade(k(1, 0, 0.5, 0.52) * leave)
      wrongLabel.fade(k(1, 0, 0.74, 0.84) * leave)
      if (k.on(1, 0)) balls[1].glow(bump(k.raw(1, 0, 0.45, 1), 0.2))
      const born = k(1, 1, 0.06, 0.24)
      shape(a)
      wire.geometry.setDrawRange(0, Math.ceil(96 * born) * 72)
      model.fade(born > 0 ? 1 : 0)
      rail.fade(born)
      marks.forEach((mark) => mark.fade(born))
      handle.place(slideX(a), RAIL, 0.4).write(`a = ${n(a, 1)}`).fade(born)
      handle.glow(k.on(1, 1) ? 0.6 * bump(k.raw(1, 1, 0.25, 1), 0.2) : 0)

      // First the gap, a line from the ball to the curve. Then its square.
      const reach = [k(1, 2, 0.06, 0.2), k(2, 0, 0.58, 0.74), k(2, 0, 0.58, 0.74)]
      // With a corrected reading the three squares would overlap: only the gaps stay.
      const swept = [k(1, 2, 0.24, 0.4), k(2, 1, 0.06, 0.24), k(2, 1, 0.06, 0.24)].map((u) => u * (off / 2))
      const stretch = (block, x, way, grown, wide) => {
        const gap = predict(x) - reading(x)
        const side = Math.abs(gap)
        const [px, py] = at(x, reading(x) + (gap * grown) / 2)
        const w = Math.max(0.08, side * wide)
        block.place(px + (way * w) / 2, py, 0.12).fade(side * grown > 0.02 ? mix(1, 0.5, wide) : 0)
        block.object.scale.set(w, Math.max(side * grown, 0.001), 1)
        return { side, px, py: at(x, reading(x) + gap / 2)[1] }
      }
      ;[0, -0.5, 0.5].forEach((x, i) => {
        const { side, px, py } = stretch(squares[i], x, WAY[i], reach[i], swept[i])
        const shown = i ? 1 - opened : 1 - opened * (1 - off / 2)
        if (i) squares[i].fade(side * reach[i] > 0.02 ? mix(1, 0.5, swept[i]) * shown : 0)
        sides[i]
          .place(px + WAY[i] * mix(0.46, side / 2, swept[i]), py, 0.5)
          .write(swept[i] < 0.95 ? n(side) : side > 1.3 ? `${n(side)}²\n= ${n(side * side)}` : `${n(side)}²`)
          .fade(k(...(i ? [2, 0, 0.7, 0.8] : [1, 2, 0.14, 0.22])) * Math.min(1, Math.max(0, (side - 0.55) * 6)) * shown)
      })
      ;[-0.25, 0.75].forEach((x, i) => {
        stretch(testGaps[i], x, 0, opened, 0)
        if (opened < 0.02) testGaps[i].fade(0)
      })

      // The mean of the squares becomes the length of a bar. All bars use the same scale.
      const mean = [(a - off) ** 2 / 3, (0.75 * a) ** 2, testError(a)]
      const grown = [k(1, 2, 0.74, 0.9), k(2, 1, 0.62, 0.84), opened]
      bars.forEach((bar, i) => {
        const long = Math.max(mean[i] * grown[i] * S, 0.001)
        bar.fade(grown[i] > 0 && mean[i] > 0.0005 ? 1 : 0)
        bar.object.scale.x = long
        bar.object.position.x = LEFT + long / 2
        errors[i]
          .write([t('error ', 'erreur '), [n(mean[i]), mean[i] < 0.005 ? c.compute : c.alert]])
          .fade([k(1, 2, 0.8, 0.9), k(2, 1, 0.68, 0.8), opened][i])
      })
      sums.forEach((token, i) => {
        const [step, beat, from, to] = i ? [2, 1, 0.34, 0.6] : [1, 2, 0.5, 0.72]
        const u = k(step, beat, from, to)
        const [px, py] = i ? at(0, 1) : at(-0.36, 4.3)
        token
          .write(i ? `(${n(2.25)} + ${n(2.25)}) ÷ 2` : '(0 + 4 + 0) ÷ 3')
          .place(mix(px, LEFT + 0.9, u * u), mix(py, BY[i], u ** 2), 1.2)
          .fade(k.on(step, beat) ? k(step, beat, from - 0.05, from) * (1 - k(step, beat, to, to + 0.04)) : 0)
      })

      // ---- Light on what matters now.
      const quiet = k(1, 0, 0, 0.12)
      if (k.step >= 1) {
        const closed = [boxes[2], { group: lid }]
        closed.forEach(({ group }) => group.dim(0.75 * quiet * (1 - opened)))
        boxes[1].group.dim(0.75 * quiet * (1 - k(2, 0, 0, 0.12)))
        ;[balls[3], balls[4]].forEach((ball) => ball.dim(0.75 * quiet * (1 - k(2, 0, 0, 0.12))))
        counts[1].dim(0.75 * quiet)
      }
    },
  }
}

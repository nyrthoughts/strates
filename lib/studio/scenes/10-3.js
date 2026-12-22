// A gradient through two weights: 2 × 1 × 2 = 4, target 6, loss 2. Slopes −2, −4, −8, then w = 1.4, v = 2.2, p = 6.16.
import { ExtrudeGeometry, Mesh, MeshStandardMaterial, Shape } from 'three'

export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, bump } = kit
  // The learner chooses the learning rate and the starting value of w.
  const rate = kit.smooth(0.05)
  const start = kit.smooth(1)
  const X = 2
  const V = 2
  const GOAL = 6
  // Size of the small push that reveals each slope.
  const PUSH = 0.1
  // Height of a number on the machine.
  const U = 0.45

  // The machine reads from left to right. Under each part, a plate keeps its number.
  const AT = { x: -5.2, w: -3.4, gate: -2.12, h: -1.22, v: 0.65, p: 2.52, L: 4.72 }
  const wall = kit.wall({ w: 12.7, h: 7.9, at: [0, 0.4] })
  const shelf = kit.block({ at: [0, -0.06, 0.45], size: [12.3, 0.12, 0.9], color: c.base })
  const plate = (key, w, color, text) =>
    kit.block({ at: [AT[key], -0.52, 0.4], size: [w, 0.72, 0.8], color, face: 'front', text, textSize: 0.42 })
  const plates = {
    x: plate('x', 1.4, c.memory, 'x = 2'),
    w: plate('w', 1.9, c.weight, 'w = 1'),
    h: plate('h', 1.4, c.memory, 'h = 2'),
    v: plate('v', 1.9, c.weight, 'v = 2'),
    p: plate('p', 1.4, c.memory, 'p = 4'),
    L: plate('L', 2.5, c.alert, 'L = 0,0128'),
  }
  const TALL = 9 * U
  const column = (key) => kit.block({ at: [AT[key], TALL / 2, 0.45], size: [0.86, TALL, 0.7], color: c.value })
  const columns = { x: column('x'), h: column('h'), p: column('p') }
  const name = (key, text, color = c.value) => kit.label({ at: [AT[key], 2 * U + 0.12, 0.8], anchor: 'bottom', size: 's', color, text })
  const names = { x: name('x', t('sensor', 'capteur')), h: name('h', t('hidden value', 'valeur cachée')), p: name('p', t('prediction', 'prédiction')) }

  // An amplifier: a box with a knob. 60° per unit, 0 points up.
  const amp = (key) => {
    const group = kit.group({ at: [AT[key], 0.95, 0.35] })
    const box = kit.block({ parent: group, size: [1.9, 1.88, 0.6], color: c.base })
    const facing = [Math.PI / 2, 0, 0]
    for (const v of [-2, -1, 0, 1, 2]) {
      const a = (v * Math.PI) / 3
      kit.block({ parent: group, at: [0.84 * Math.sin(a), 0.84 * Math.cos(a), 0.32], size: [0.08, 0.08, 0.04], color: c.muted })
    }
    const dial = kit.block({ parent: group, at: [0, 0, 0.44], size: [1.26, 0.28, 1.26], round: true, color: c.weight, turn: facing, text: '× 2', textSize: 0.4 })
    const needle = kit.group({ parent: group, at: [0, 0, 0.6] })
    kit.block({ parent: needle, at: [0, 0.6, 0], size: [0.12, 0.3, 0.1], color: c.text })
    return { group, box, needle, dial }
  }
  const amps = { w: amp('w'), v: amp('v') }
  // ReLU is a gate. It opens for a positive number and stays shut for a negative one.
  const gate = kit.block({ at: [AT.gate, 0.52, 0.45], size: [0.2, 0.98, 0.8], color: c.compute })
  const post = kit.block({ at: [AT.gate, 1.02, 0.08], size: [0.1, 2.04, 0.1], color: c.base })
  const gateLabel = kit.label({ at: [AT.gate, 2.12, 0.5], anchor: 'bottom', size: 's', color: c.compute, text: 'ReLU' })

  const token = kit.token({ at: [0, 0.6, 1.3], text: '2' })
  const goal = kit.path([[2, GOAL * U, 0.45], [5.95, GOAL * U, 0.45]], { color: c.compute, width: 0.045 })
  const goalLabel = kit.label({ at: [5.95, GOAL * U + 0.12, 0.5], anchor: 'bottom', color: c.compute, text: t('target 6', 'cible 6') })
  goalLabel.pivot.set(1, 0)

  // The loss is half a square whose side is the gap: a triangle between the prediction and the target.
  const EDGE = AT.p + 0.48
  const outline = new Shape()
  outline.moveTo(0, 0)
  outline.lineTo(1, 0)
  outline.lineTo(0, 1)
  outline.closePath()
  const prism = new ExtrudeGeometry(outline, { depth: 0.3, bevelEnabled: false })
  prism.translate(0, 0, -0.15)
  const paint = (color) => new MeshStandardMaterial({ color, roughness: 0.46, metalness: 0.05, envMapIntensity: 0.5 })
  const area = kit.custom(new Mesh(prism, paint(c.alert)), { at: [EDGE, 4 * U, 0.5] })
  const square = kit.block({ at: [EDGE + U, 5 * U, 0.2], size: [1, 1, 0.08], color: c.alert, radius: 0.01 })
  const gapLabel = kit.label({ at: [4.1, 5 * U + 0.21, 0.8], anchor: 'left', color: c.alert, text: t('gap −2', 'écart −2') })
  const areaLabel = kit.label({ at: [4.1, 5 * U - 0.21, 0.8], anchor: 'left', color: c.alert, text: '(−2)² = 4' })
  const strip = kit.block({ at: [EDGE + U, 4 * U, 0.75], size: [2 * U, PUSH * U, 0.3], color: c.value, radius: 0.005 })
  const stripLabel = kit.label({ at: [EDGE + 0.45, 2.75 * U, 0.8], anchor: 'left', color: c.value, text: `2 × ${n(PUSH)} = ${n(0.2)}` })

  // A push on one number, and how far the next ones move.
  const ORDER = ['w', 'h', 'v', 'p']
  const pushes = ORDER.map((key) => kit.label({ at: [AT[key], 2.02, 0.9], anchor: 'bottom', color: c.value, text: `+${n(0.2)}` }))

  // The way back: one slot per slope, under the number it belongs to.
  const LOW = -1.85
  const slot = (key, w, h) => kit.block({ at: [AT[key], LOW, 0.3], size: [w, h, 0.6], color: c.deep, face: 'front', text: '', textSize: h * 0.56 })
  const slots = { w: slot('w', 1.9, 0.86), h: slot('h', 1.2, 0.66), v: slot('v', 1.9, 0.86), p: slot('p', 1.2, 0.66) }
  const lane = kit.path([[AT.p, LOW, 0.05], [AT.w, LOW, 0.05]], { color: c.alert, width: 0.05 })
  const laneLabel = kit.label({ at: [4.72, LOW, 0.4], size: 's', color: c.alert, text: t('← slopes', '← pentes') })
  const carried = kit.token({ at: [0, LOW, 1.3], text: '−2', color: c.alert })
  const factor = kit.token({ at: [0, 0, 1.3], text: '× 2' })
  const pushed = ['w', 'v'].map((key) => kit.token({ at: [AT[key], -2.6, 1.4], text: '1,4', color: c.weight }))
  const rule = (key, dx) => kit.label({ at: [AT[key] + dx, -2.4, 0.6], anchor: 'top', text: `1 − ${n(0.05)} × (−8) = ${n(1.4)}` })
  const rules = { w: rule('w', -0.2), v: rule('v', 0.2) }
  const rateLabel = kit.label({ at: [4.72, -2.44, 0.6], anchor: 'top', size: 's', text: `${t('rate', 'taux')} ${n(0.05)}` })
  const recomputed = kit.label({ at: [AT.h, 2.8 * U + 0.14, 0.9], anchor: 'bottom', size: 's', color: c.memory, text: t('recomputed', 'recalculé') })

  const front = { on: [[-6, -0.9, 0, 6, 2.9, 0.8], goalLabel], yaw: -9, pitch: 9, pad: 0.035 }
  const left = { on: [[-6, -0.9, 0, -0.4, 2.2, 0.8], gateLabel], yaw: -7, pitch: 8 }
  const right = { on: [[-0.4, -0.9, 0, 6, 3, 0.8], goalLabel], yaw: 7, pitch: 7 }
  const cutting = { on: [[-2.3, -2.3, 0, 6, 3, 0.8], goalLabel], yaw: 5, pitch: 7, pad: 0.035 }
  const both = { on: [[-6, -2.3, 0, 6, 2.9, 0.8], goalLabel], yaw: -4, pitch: 6, pad: 0.03 }
  const all = { on: [[-6, -2.5, 0, 6, 4, 0.8], goalLabel, rules.w, rules.v, rateLabel], yaw: -4, pitch: 6, pad: 0.025 }

  return {
    steps: [
      {
        title: t('Keep every result', 'Garder chaque résultat'),
        beats: [
          {
            shot: front,
            say: t(
              'A sensor reads 2. Two knobs multiply it in turn: the weights **w** and **v**. The right answer, the **target**, is 6.',
              'Un capteur indique 2. Deux boutons le multiplient tour à tour : les poids **w** et **v**. La bonne réponse, la **cible**, vaut 6.',
            ),
          },
          {
            shot: left,
            say: t(
              'First knob: 2 × 1 = 2. The **ReLU** gate lets positive numbers through. The plate keeps **h = 2** for later.',
              'Premier bouton : 2 × 1 = 2. La porte **ReLU** laisse passer les nombres positifs. La plaque garde **h = 2** pour plus tard.',
            ),
          },
          {
            shot: right,
            say: t(
              'Second knob: 2 × 2 = 4. The network predicts **p = 4**. It is too low: the target is 6.',
              'Second bouton : 2 × 2 = 4. Le réseau prédit **p = 4**. C’est trop bas : la cible est 6.',
            ),
          },
          {
            say: t(
              'The gap is 4 − 6 = −2. Its square is 4. Keep half of it, the red triangle: this is the **loss**, L = 2.',
              'L’écart vaut 4 − 6 = −2. Son carré vaut 4. On en garde la moitié, le triangle rouge : c’est la **perte**, L = 2.',
            ),
          },
        ],
      },
      {
        title: t('Backpropagation: multiply the slopes', 'Rétropropagation : remonter les pentes'),
        beats: [
          {
            shot: cutting,
            say: t(
              'Raise p by 0.1: the triangle loses a strip of 2 × 0.1, about 0.2 of loss. The **slope** at p is −0.2 ÷ 0.1 = **−2**.',
              'Monte p de 0,1 : le triangle perd une bande de 2 × 0,1, environ 0,2 de perte. La **pente** en p vaut −0,2 ÷ 0,1 = **−2**.',
            ),
          },
          {
            shot: both,
            say: t(
              'Raise v by 0.1: p rises twice as much, because h = 2. Multiply by the h we kept: the slope of v is −2 × 2 = **−4**.',
              'Monte v de 0,1 : p monte deux fois plus, car h = 2. On multiplie par ce h gardé : la pente de v vaut −2 × 2 = **−4**.',
            ),
          },
          {
            say: t(
              'Raise h by 0.1: the second knob doubles the change, so p rises by 0.2. With v = 2, the slope at h is −2 × 2 = **−4**.',
              'Monte h de 0,1 : le second bouton double ce changement, p monte de 0,2. Avec v = 2, la pente en h vaut −2 × 2 = **−4**.',
            ),
          },
          {
            say: t(
              'Raise w by 0.1: h rises by 0.2, then p by 0.4. Each stage multiplies: the **chain rule**. The slope of w is −4 × 2 = **−8**.',
              'Monte w de 0,1 : h monte de 0,2, puis p de 0,4. Chaque étage multiplie : c’est la **règle de la chaîne**. La pente de w vaut −4 × 2 = **−8**.',
            ),
          },
        ],
      },
      {
        title: t('Turn both knobs together', 'Tourner les deux boutons ensemble'),
        beats: [
          {
            shot: all,
            say: t(
              'The slopes of w and v form the **gradient**. Subtract rate × slope from each weight. Both are negative, so w rises to **1.4** and v to **2.2**.',
              'Les pentes de w et v forment le **gradient**. On retire taux × pente à chaque poids. Elles sont négatives, donc w monte à **1,4** et v à **2,2**.',
            ),
          },
          {
            say: t(
              'Run the sensor value again: 2 × 1.4 = 2.8, then 2.8 × 2.2 = **6.16**. The loss falls from 2 to **0.0128**.',
              'On relance la mesure : 2 × 1,4 = 2,8, puis 2,8 × 2,2 = **6,16**. La perte tombe de 2 à **0,0128**.',
            ),
          },
          {
            say: t(
              'A large network can keep enough results to fill a GPU’s memory. **Checkpointing** erases some, like h, and recomputes them on the way back.',
              'Un grand réseau garde assez de résultats pour remplir la mémoire d’un GPU. Le **checkpointing** en efface, comme h, et les recalcule au retour.',
            ),
          },
        ],
      },
    ],
    explore: [2, 1, 1],
    hint: t(
      'Double the rate: does the prediction land closer to 6? Then start with w = −1 and watch the gate.',
      'Double le taux : la prédiction tombe-t-elle plus près de 6 ? Pars ensuite de w = −1 et observe la porte.',
    ),
    buttons: [
      ...[0.05, 0.1].map((value) => ({
        label: t('Rate ', 'Taux ') + n(value),
        on: () => rate.target === value,
        run() {
          rate.to(value)
          if (start.target > 1) start.to(1)
          kit.goto(2, 1)
          kit.say(
            start.target < 0
              ? t('Both slopes are 0. Whatever the rate, the weights stay where they are.', 'Les deux pentes valent 0. Quel que soit le taux, les poids ne bougent pas.')
              : value === 0.05
                ? t('Small step: w = 1.4 and v = 2.2. The prediction is 6.16, almost on target.', 'Petit pas : w = 1,4 et v = 2,2. La prédiction vaut 6,16, presque sur la cible.')
                : t('Too far: w = 1.8 and v = 2.4 give 8.64. The loss rises from 2 to 3.4848.', 'Trop loin : w = 1,8 et v = 2,4 donnent 8,64. La perte monte de 2 à 3,4848.'),
          )
        },
      })),
      {
        label: t('Start with w = −1', 'Partir de w = −1'),
        on: () => start.target < 0,
        run() {
          start.to(start.target < 0 ? 1 : -1)
          kit.goto(2, 1)
          kit.say(
            start.target < 0
              ? t(
                  'The product is −2, so the gate stays shut: h = 0. No slope reaches w or v. This example teaches them nothing.',
                  'Le produit vaut −2 : la porte reste fermée et h = 0. Aucune pente n’atteint w ni v. Cet exemple ne leur apprend rien.',
                )
              : t('Back to w = 1. The gate opens and the slopes return.', 'Retour à w = 1. La porte s’ouvre et les pentes reviennent.'),
          )
        },
      },
      {
        label: t('Check: w = 1.01', 'Vérifier : w = 1,01'),
        on: () => start.target > 1,
        run() {
          start.to(start.target > 1 ? 1 : 1.01)
          kit.goto(1, 3)
          kit.say(
            start.target > 1
              ? t(
                  'With w up by 0.01, the loss goes from 2 to 1.9208. Divide −0.0792 by 0.01: you get −7.92, close to the slope −8.',
                  'Avec 0,01 de plus sur w, la perte passe de 2 à 1,9208. Divise −0,0792 par 0,01 : tu obtiens −7,92, proche de la pente −8.',
                )
              : t('Back to w = 1. The loss is 2 again.', 'Retour à w = 1. La perte vaut de nouveau 2.'),
          )
        },
      },
    ],
    reset() {
      rate.set(0.05)
      start.set(1)
    },
    update(k) {
      const W = start.value
      const pass = (w) => Math.max(0, X * w)
      const old = { raw: X * W, h: pass(W) }
      old.p = old.h * V
      old.e = old.p - GOAL
      const open = W > 0 ? 1 : 0
      // The check nudges w a little: the slopes stay those of w = 1, to compare them with the change in loss.
      const base = pass(Math.min(W, 1))
      const gap = base * V - GOAL
      const slope = { p: gap, v: gap * base, h: gap * V, w: gap * V * open * X }
      const next = { w: W - rate.value * slope.w, v: V - rate.value * slope.v }
      next.h = pass(next.w)
      next.p = next.h * next.v

      // ---- The push of each beat of step 2: [when it starts, how far the number moves]. A later stage moves after an earlier one.
      const reach = pass(W + PUSH) - old.h
      const plan = [
        { p: [0.12, PUSH] },
        { v: [0.08, PUSH], p: [0.2, PUSH * old.h] },
        { h: [0.08, PUSH], p: [0.2, PUSH * V] },
        { w: [0.08, PUSH], h: [0.18, reach], p: [0.28, reach * V] },
      ][k.step === 1 ? k.beat : 0]
      const release = k.on(1, 0) ? 1 - k(1, 0, 0.72, 0.82) : k.step === 1 ? 1 - k(1, k.beat, 0.44, 0.5) : 0
      const push = (key) => (k.step === 1 && plan[key] ? plan[key][1] * k(1, k.beat, plan[key][0], plan[key][0] + 0.09) * release : 0)

      // ---- What each part holds at this instant.
      const set = { w: k(0, 0, 0.3, 0.55), v: k(0, 0, 0.45, 0.7) }
      const turned = k(2, 0, 0.68, 0.88)
      const w = mix(W * set.w, next.w, turned) + push('w')
      const v = mix(V * set.v, next.v, turned) + push('v')
      const got = { x: k(0, 0, 0.1, 0.28), h: k(0, 1, 0.68, 0.8), p: k(0, 2, 0.6, 0.76) }
      const again = { h: k(2, 1, 0.28, 0.38), p: k(2, 1, 0.56, 0.68) }
      const erase = k(2, 2, 0.16, 0.32) * (1 - k(2, 2, 0.72, 0.84))
      const h = got.h * mix(old.h, next.h, again.h) * (1 - erase) + push('h')
      const p = got.p * mix(old.p, next.p, again.p) + push('p')
      const e = p - GOAL
      const L = (e * e) / 2
      // Plates show the old number, then the new one: never the values in between.
      const pushedBy = (key) => (Math.abs(push(key)) > Math.abs(plan?.[key]?.[1] ?? 1) / 2 ? plan[key][1] : 0)
      const read = {
        h: (again.h > 0.5 ? next.h : old.h) + pushedBy('h'),
        p: (again.p > 0.5 ? next.p : old.p) + pushedBy('p'),
      }
      read.L = (read.p - GOAL) ** 2 / 2

      for (const [key, value] of [['x', X * got.x], ['h', h], ['p', p]]) {
        columns[key].stretch(Math.min(value / 9, 1)).fade(value > 0.004 ? 1 : 0)
        names[key].place(AT[key], value * U + 0.12, 0.8)
      }
      plates.x.write(got.x > 0.9 ? 'x = 2' : 'x').tone(c.base, 1 - got.x)
      const kept = got.h * (1 - erase)
      plates.h.write(kept > 0.9 ? `h = ${n(read.h)}` : 'h').tone(c.base, 1 - kept)
      plates.p.write(got.p > 0.9 ? `p = ${n(read.p)}` : 'p').tone(c.base, 1 - got.p)
      names.x.fade(got.x)
      names.h.fade(got.h * (1 - k(0, 2, 0.02, 0.12)))
      names.p.fade(got.p * (1 - k(1, 0, 0.02, 0.1)))
      for (const [key, value] of [['w', w], ['v', v]]) {
        // A knob has no value until it is set.
        const chosen = set[key] > 0
        plates[key].write(chosen ? `${key} = ${n(value)}` : key)
        amps[key].dial.write(chosen ? `× ${n(value)}` : '')
        amps[key].needle.turn(0, 0, (-value * Math.PI) / 3)
      }
      ORDER.forEach((key, i) => {
        const stage = k.step === 1 && k.beat > 0 && plan[key]
        const top = key === 'h' ? h * U + 0.12 : key === 'p' ? p * U + 0.12 : 2.02
        pushes[i]
          .write(`+${n(stage ? stage[1] : 0)}`)
          .place(AT[key], top, 0.9)
          .fade(stage ? k(1, k.beat, stage[0] + 0.03, stage[0] + 0.09) * release : 0)
      })
      // A knob lights up while it turns, and while a number goes through it.
      const light = (...spans) => Math.max(...spans.map(([s, b, from, to]) => bump(k.raw(s, b, from, to), 0.3)))
      amps.w.dial.glow(light([0, 0, 0.25, 0.6], [0, 1, 0.22, 0.38], [1, 3, 0.05, 0.3], [2, 0, 0.6, 1], [2, 1, 0.12, 0.22], [2, 2, 0.5, 0.64]))
      amps.v.dial.glow(light([0, 0, 0.4, 0.75], [0, 2, 0.28, 0.46], [1, 1, 0.05, 0.3], [1, 2, 0.14, 0.36], [2, 0, 0.6, 1], [2, 1, 0.41, 0.51]))

      const lifted = k(0, 1, 0.46, 0.58) * clamp(W * 4)
      gate.move(0, 0.98 * lifted, 0).tone(c.alert, k(0, 1, 0.46, 0.58) * (1 - clamp(W * 4)))

      // ---- The target, the gap and the loss.
      goal.draw(k(0, 0, 0.7, 0.88))
      goalLabel.fade(k(0, 0, 0.8, 0.92))
      const seen = k(0, 3, 0.1, 0.16)
      const side = Math.max(Math.abs(e) * U, 0.001)
      const full = bump(k.raw(0, 3, 0.1, 0.66), 0.2)
      const settled = k(0, 3, 0.42, 0.56)
      const halfway = (p + GOAL) * U * 0.5
      area.place(EDGE, p * U, 0.5).turn(e > 0 ? Math.PI : 0, 0, 0).size(side).fade(settled)
      square.place(EDGE + side / 2, halfway, 0.2).size(side * k(0, 3, 0.1, 0.3)).fade(Math.max(0.9 * full, 0.22 * settled) * seen)
      const leave = 1 - k(1, 0, 0.02, 0.1)
      gapLabel.place(EDGE + side + 0.18, halfway + 0.21, 0.8).write(`${t('gap', 'écart')} ${n(e)}`).fade(seen * leave)
      areaLabel
        .place(EDGE + side + 0.18, halfway - 0.21, 0.8)
        .write(settled < 0.5 ? `(${n(e)})² = ${n(e * e, 4)}` : `${n(e * e, 4)} ÷ 2 = ${n(L, 4)}`)
        .fade(k(0, 3, 0.26, 0.32) * leave)
      const known = k(0, 3, 0.82, 0.88)
      // The plate turns green once almost nothing is lost.
      plates.L.write(known > 0.5 ? `L = ${n(read.L, 4)}` : 'L').tone(known < 1 ? c.base : c.compute, known < 1 ? 1 - known : clamp(1 - 6 * read.L))

      // ---- Slope at p: a small rise cuts a strip of the triangle.
      const cut = k(1, 0, 0.14, 0.3)
      const away = k(1, 0, 0.3, 0.44)
      strip
        .place(EDGE + (Math.abs(old.e) * U) / 2 + 0.4 * away, (old.p + 0.05) * U - 0.28 * away, 0.78)
        .fade(k.on(1, 0) ? cut * (1 - k(1, 0, 0.7, 0.8)) : 0)
        .glow(0.6)
      stripLabel
        .write(`${n(Math.abs(old.e))} × ${n(PUSH)} = ${n(Math.abs(old.e) * PUSH)}`)
        .fade(k.on(1, 0) ? k(1, 0, 0.38, 0.46) * (1 - k(1, 0, 0.58, 0.62)) : 0)

      // ---- Numbers on the move.
      token.fade(0)
      carried.fade(0)
      factor.fade(0)
      const hop = (s, b, from, to, a, z, text, y = 0.5) => {
        if (!k.on(s, b)) return
        const u = k(s, b, from, to)
        const shown = k(s, b, from - 0.03, from) * (1 - k(s, b, to, to + 0.03))
        if (shown > 0) token.place(mix(a, z, u), y, 1.4).write(text).fade(shown)
      }
      // A number enters an amplifier on the left and comes out multiplied on the right.
      const into = (key) => AT[key] - 0.95
      const from = (key) => AT[key] + 1.05
      hop(0, 1, 0.12, 0.26, AT.x, into('w'), '2')
      hop(0, 1, 0.33, 0.45, from('w') - 0.15, from('w'), n(old.raw))
      if (open) hop(0, 1, 0.55, 0.7, from('w'), AT.h, n(old.h))
      hop(0, 2, 0.12, 0.32, AT.h, into('v'), n(old.h))
      hop(0, 2, 0.42, 0.62, from('v'), AT.p, n(old.p))
      hop(2, 1, 0.06, 0.14, AT.x, into('w'), '2')
      hop(2, 1, 0.18, 0.3, from('w'), AT.h, n(next.h))
      hop(2, 1, 0.36, 0.43, AT.h, into('v'), n(next.h))
      hop(2, 1, 0.47, 0.6, from('v'), AT.p, n(next.p))
      hop(2, 2, 0.42, 0.53, AT.x, into('w'), '2')
      hop(2, 2, 0.6, 0.76, from('w'), AT.h, n(next.h))
      recomputed.fade(k(2, 2, 0.8, 0.9))
      if (k.on(0, 3)) {
        // The area of the triangle lands on the plate of the loss.
        const u = k(0, 3, 0.66, 0.82)
        carried
          .place(mix(EDGE + 0.33 * side, AT.L, u), mix(p * U + 0.33 * side, -0.52, u), 1.4)
          .write(n(L, 4), c.alert)
          .fade(k(0, 3, 0.62, 0.66) * (1 - k(0, 3, 0.82, 0.86)))
      }

      // ---- The way back. A slope leaves its slot and meets the number kept on the way out.
      const back = k(1, 0, 0.06, 0.16)
      const landed = { p: k(1, 0, 0.84, 0.88), v: k(1, 1, 0.73, 0.77), h: k(1, 2, 0.73, 0.77), w: k(1, 3, 0.73, 0.77) }
      const product = { v: `${n(slope.p)} × ${n(base)}`, h: `${n(slope.p)} × ${n(V)}`, w: `${n(slope.h * open)} × 2` }
      for (const [i, key] of ['p', 'v', 'h', 'w'].entries()) {
        const solved = !i || k(1, i, 0.87, 0.89) > 0.5
        const between = key === 'p' || key === 'h'
        slots[key]
          .fade(back)
          .write(landed[key] > 0.5 ? (solved ? n(slope[key]) : product[key]) : '')
          .tone(Math.abs(slope[key]) < 0.005 ? c.base : c.alert, landed[key] * (between ? 0.62 : 1))
          .glow(0.8 * bump(k.raw(1, i, 0.74, 1), 0.3))
          // After the update, these slopes belong to the previous weights.
          .dim(between ? 0.5 * k(2, 1, 0, 0.12) : 0)
      }
      lane.draw(k(1, 1, 0.02, 0.14)).fade(k(1, 1, 0.02, 0.06) * 0.8)
      laneLabel.write(k.since(2, 1) ? t('old slopes', 'anciennes pentes') : t('← slopes', '← pentes')).fade(k(1, 1, 0.04, 0.14))
      const send = (beat, from, to, item, a, z, text, color) => {
        if (!k.on(1, beat)) return
        const u = k(1, beat, from, to)
        const shown = k(1, beat, from - 0.03, from) * (1 - k(1, beat, 0.73, 0.76))
        // The kept number stays high, then drops, so it never hides the slope.
        item.place(mix(a[0], z[0], u), mix(a[1], z[1], item === factor ? u ** 3 : u), 1.4).write(text, color).fade(shown)
      }
      if (k.on(1, 0)) {
        // Change in loss, divided by the push.
        const u = k(1, 0, 0.7, 0.84)
        carried
          .place(mix(EDGE + 1.15, AT.p, u), mix(2.75 * U, LOW, u), 1.4)
          .write(`${n(slope.p * PUSH)} ÷ ${n(PUSH)}`, c.alert)
          .fade(k(1, 0, 0.62, 0.66) * (1 - k(1, 0, 0.84, 0.87)))
      }
      const meet = (key) => [[AT[key] - 0.42, LOW], [AT[key] + 0.42, LOW]]
      send(1, 0.48, 0.59, carried, [AT.p, LOW], meet('v')[0], n(slope.p), c.alert)
      send(1, 0.6, 0.72, factor, [AT.h, -0.52], meet('v')[1], `× ${n(old.h)}`, c.memory)
      send(2, 0.48, 0.59, carried, [AT.p, LOW], meet('h')[0], n(slope.p), c.alert)
      send(2, 0.6, 0.72, factor, [AT.v, -0.52], meet('h')[1], `× ${n(V)}`, c.weight)
      send(3, 0.48, 0.59, carried, [AT.h, LOW], meet('w')[0], n(slope.h * open), c.alert)
      send(3, 0.6, 0.72, factor, [AT.x, -0.52], meet('w')[1], '× 2', c.memory)
      const giver = [null, plates.h, plates.v, plates.x][k.step === 1 ? k.beat : 0]
      giver?.glow(bump(k.raw(1, k.beat, 0.52, 0.8), 0.3))
      if (k.on(1, 3)) gate.glow(bump(k.raw(1, 3, 0.12, 0.62), 0.3))

      // ---- The update: old weight − rate × slope.
      const sign = (value) => (value < 0 ? `(${n(value)})` : n(value))
      for (const key of ['w', 'v']) {
        const before = key === 'w' ? W : V
        rules[key]
          .write([[n(before), c.weight], ` − ${n(rate.value)} × `, [sign(slope[key]), c.alert], ' = ', [n(next[key]), c.weight]])
          .fade(k(2, 0, 0.14, 0.28))
      }
      rateLabel.write(`${t('rate', 'taux')} ${n(rate.value)}`).fade(k(2, 0, 0.14, 0.28))
      pushed.forEach((tag, i) => {
        const key = i ? 'v' : 'w'
        const u = k(2, 0, 0.53, 0.68)
        tag.write(n(next[key])).place(AT[key] + 1.1 * (1 - u), mix(-2.62, 0.95, u), 1.4).fade(k(2, 0, 0.51, 0.53) * (1 - k(2, 0, 0.68, 0.71)))
      })

      // ---- Light on what matters now.
      if (k.on(0, 1)) kit.focus(0.55 * bump(k.raw(0, 1), 0.12), wall, shelf, plates.x, plates.w, plates.h, columns.x, columns.h, names.x, names.h, amps.w.group, gate, post, gateLabel, token)
      if (k.step === 1 && k.beat > 0) {
        const second = [plates.h, columns.h, plates.v, amps.v.group, plates.p, columns.p, slots.p]
        const first = [plates.x, columns.x, plates.w, amps.w.group, gate, post, gateLabel]
        const use = [[], [second, slots.v], [second, slots.h], [first, second, slots.h, slots.w]][k.beat]
        kit.focus(0.6 * bump(k.raw(1, k.beat), 0.12), wall, shelf, lane, laneLabel, carried, factor, pushes, use)
      }
      if (k.on(2, 0)) kit.focus(0.55 * bump(k.raw(2, 0), 0.12), wall, shelf, plates.w, plates.v, amps.w.group, amps.v.group, slots.w, slots.v, rules.w, rules.v, rateLabel, pushed)
      if (k.on(2, 2)) kit.focus(0.6 * k(2, 2, 0.02, 0.14) * (1 - k(2, 2, 0.88, 1)), wall, shelf, plates.x, columns.x, plates.w, amps.w.group, gate, gateLabel, plates.h, columns.h, recomputed, token)
    },
  }
}

// How a weight learns. Input 2, target 6, weight 1: loss 8, slope −8, rate 0.1, new weight 1.8, loss 2.88.
export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, stagger, bump } = kit
  // The learner chooses the learning rate and the starting weight.
  let rate = 0.1
  let start = 1
  const loss = (w) => (2 * w - 6) ** 2 / 2
  const slope = (w) => (2 * w - 6) * 2
  const step = (w) => w - rate * slope(w)
  const signed = (v) => (v < 0 ? `(${n(v)})` : n(v))

  const wall = kit.wall({ w: 13, h: 7.2, at: [0, 3.3] })
  const floor = kit.floor({ w: 13, d: 2.9, at: [0, 1.45] })

  // ---- Step 1. Words, their targets, and the loss of three guesses.
  const COL = [-4.95, -3.05, -1.15]
  const names = [t('the', 'le'), t('cat', 'chat'), t('sleeps', 'dort')]
  const words = names.map((text, i) =>
    kit.block({ at: [COL[i], 4.75, 0.25], size: [1.7, 0.95, 0.5], face: 'front', text, textSize: 0.46 }),
  )
  const targets = [1, 2].map((i) =>
    kit.block({ at: [COL[i - 1], 2.75, 0.25], size: [1.7, 0.95, 0.5], color: c.compute, face: 'front', text: names[i], textSize: 0.46 }),
  )
  // The places to fill. They are empty while the learner answers the opening question.
  const slots = [0, 1].map((i) =>
    kit.block({ at: [COL[i], 2.75, 0.1], size: [1.7, 0.95, 0.2], color: c.deep, face: 'front', text: '?', textSize: 0.5, textColor: c.muted }),
  )
  const down = [0, 1].map((i) => kit.path([[COL[i], 4.2, 0.3], [COL[i], 3.34, 0.3]], { color: c.compute, arrow: true, width: 0.045 }))
  const targetLabel = kit.label({ at: [-4, 2.1, 0.5], anchor: 'top', color: c.compute, text: t('target: the next word', 'cible : le mot suivant') })
  const masks = [1, 2].map((i) =>
    kit.block({ at: [COL[i], 4.75, 0.75], size: [1.78, 1.08, 0.18], color: c.alert, face: 'front', text: t('mask', 'masque'), textSize: 0.38 }),
  )

  const GROUND = 1.5
  const TALL = 3.5
  const guesses = [1, 0.1, 0.01].map((p, i) => {
    const x = 1.05 + i * 2.05
    const L = -Math.log(p)
    const at = (dx, h) => [x + dx, GROUND + h / 2, 0.3]
    return {
      p,
      L,
      x,
      frame: kit.block({ at: [x - 0.4, GROUND + TALL / 2, 0.12], size: [0.76, TALL, 0.2], color: c.deep }),
      fill: kit.block({ at: at(-0.4, TALL), size: [0.6, TALL, 0.5], color: c.compute }),
      bar: kit.block({ at: at(0.42, TALL), size: [0.6, TALL, 0.5], color: c.alert }),
      chance: kit.label({ at: [x - 0.4, GROUND - 0.08, 0.5], anchor: 'top', color: c.compute, text: n(p * 100) + t('%', ' %') }),
      value: kit.label({ at: [x + 0.42, GROUND + (L / 4.61) * TALL + 0.1, 0.5], anchor: 'bottom', color: c.alert, text: L ? L.toFixed(2).replace('.', t('.', ',')) : '0' }),
    }
  })
  const chanceTitle = kit.label({ at: [3.1, 0.55, 0.5], anchor: 'top', size: 's', color: c.compute, text: t('p: chance given to “cat”', 'p : chances données à « chat »') })
  const lossTitle = kit.label({ at: [3.1, 5.75, 0.5], anchor: 'bottom', size: 's', color: c.alert, text: t('loss = −ln(p)', 'perte = −ln(p)') })
  const lesson1 = [words, targets, slots, down, targetLabel, masks, guesses.map((g) => [g.frame, g.fill, g.bar, g.chance, g.value]), chanceTitle, lossTitle].flat(3)

  // ---- Steps 2 and 3. The calculation runs along the top. Below it, one bar per possible weight.
  const TOP = 5.55
  const X = [-5.12, -3.03, -1.01, 1.01, 3.03, 5.05]
  const chip = (i, color, text) => kit.block({ at: [X[i], TOP, 0.35], size: [1.64, 1.16, 0.6], color, face: 'front', text, textSize: 0.44 })
  const name = {
    input: t('input', 'entrée'),
    weight: t('weight', 'poids'),
    guess: t('guess', 'prédit'),
    target: t('target', 'cible'),
    gap: t('gap', 'écart'),
    loss: t('loss', 'perte'),
  }
  const input = chip(0, c.value, `${name.input}\n2`)
  const guess = chip(2, c.value, `${name.guess}\n2`)
  const target = chip(3, c.compute, `${name.target}\n6`)
  const gap = chip(4, c.alert, `${name.gap}\n−4`)
  const cost = chip(5, c.alert, `${name.loss}\n8`)

  // The weight is a knob: 0 on the left, 3 on top, 6 on the right. Its face stays upright, so it can be read.
  const knob = kit.group({ at: [X[1], TOP, 0.2] })
  const facing = [Math.PI / 2, 0, 0]
  const ring = kit.block({ parent: knob, at: [0, 0, 0.12], size: [1.74, 0.3, 1.74], round: true, color: c.base, turn: facing })
  const needle = kit.group({ parent: knob, at: [0, 0, 0.3] })
  const notch = kit.block({ parent: needle, at: [0, 0.77, 0], size: [0.14, 0.18, 0.12], color: c.text })
  const dial = kit.block({ parent: knob, at: [0, 0, 0.3], size: [1.36, 0.3, 1.36], round: true, color: c.weight, turn: facing, text: `${name.weight}\n1`, textSize: 0.42 })

  const sign = (i, text) => kit.label({ at: [(X[i] + X[i + 1]) / 2, TOP, 0.6], style: 'plain', size: 'l', text })
  const signs = [sign(0, '×'), sign(1, '→'), sign(2, '−'), sign(3, '→'), sign(4, '→')]
  const token = kit.token({ at: [0, TOP, 1.2], text: '2' })
  // How a loss is computed: written out in step 2, then split into two blocks in step 3.
  const costRule = kit.label({ at: [4.35, TOP + 0.16, 0.7], anchor: 'bottom', style: 'plain', size: 's', color: c.alert, text: t('loss = gap² ÷ 2', 'perte = écart² ÷ 2') })
  const costSum = kit.label({ at: [4.35, TOP + 0.12, 0.7], anchor: 'top', color: c.alert, text: '(2 − 6)² ÷ 2\n= 8' })
  const square = kit.label({ at: [(X[4] + X[5]) / 2, TOP + 0.66, 0.6], anchor: 'bottom', style: 'plain', size: 's', color: c.alert, text: t('gap² ÷ 2', 'écart² ÷ 2') })

  // Height of a bar = loss. 0.2 units per unit of loss, so 18 stands 3.6 high.
  const S = 0.2
  const UNIT = 1.55
  const at = (w) => (w - 3) * UNIT
  const MAX = 18
  const COUNT = 31
  const bars = kit.cells({ at: [0, (MAX * S) / 2, 1.15], cols: COUNT, rows: 1, size: [0.27, MAX * S, 1.5], gap: 0.04, color: c.base, pick: 'weight' })
  const crest = kit.path(
    Array.from({ length: 41 }, (_, i) => [at(i * 0.15), loss(i * 0.15) * S + 0.02, 1.94]),
    { color: c.text, width: 0.028, smooth: true, segments: 120 },
  )
  // Share of the curve already behind weight w, so the line always ends at the ball.
  const lengths = [0]
  for (let i = 1; i <= 120; i++) lengths.push(lengths[i - 1] + Math.hypot(UNIT / 20, (loss(i / 20) - loss((i - 1) / 20)) * S))
  const along = (w) => {
    const i = Math.min(119, Math.floor(w * 20))
    return mix(lengths[i], lengths[i + 1], w * 20 - i) / lengths[120]
  }
  const ticks = [0, 1, 2, 3, 4, 5, 6].map((w) =>
    kit.label({ at: [at(w), -0.02, 2.95], anchor: 'top', style: 'plain', size: 's', color: c.muted, text: String(w) }),
  )
  const axis = kit.label({ at: [t(5.86, 5.72), -0.02, 2.95], anchor: 'top', style: 'plain', size: 's', color: c.weight, text: t('weight', 'poids') })
  const R = 0.27
  const ghost = kit.ball({ at: [0, 0, 1.3], r: R, color: c.muted })
  const ball = kit.ball({ at: [0, 0, 1.3], r: R, color: c.weight })
  const ballLabel = kit.label({ at: [0, 1, 1.3], anchor: 'bottom', color: c.weight, text: `${name.weight} 1\n${name.loss} 8` })
  const ghostLabel = kit.label({ at: [0, 1, 1.3], anchor: 'bottom', color: c.muted, text: `${name.weight} 1\n${name.loss} 8` })
  const bottom = kit.label({ at: [0, 0.35, 2], anchor: 'bottom', color: c.compute, text: t('loss 0', 'perte 0') })

  // The slope at weight 1: move 1 to the right along the plank and the loss drops by 8.
  const plank = kit.group({ at: [0, 0, 2.1] })
  const board = kit.block({ parent: plank, at: [0.28, 0, 0], size: [4, 0.09, 0.14], color: c.value })
  const run = kit.path([[0, 0, 0], [UNIT - 0.12, 0, 0]], { color: c.text, width: 0.03, arrow: true })
  const fall = kit.path([[0, 0, 0], [0, 0.17 - 8 * S, 0]], { color: c.alert, width: 0.045, arrow: true })
  const runLabel = kit.label({ at: [0, 0, 2.2], anchor: 'bottom', text: t('weight +1', 'poids +1') })
  const fallLabel = kit.label({ at: [0, 0, 2.2], anchor: 'left', color: c.alert, text: t('loss −8', 'perte −8') })
  const plankLabel = kit.label({ at: [0, 0, 2.2], anchor: 'left', size: 'l', color: c.value, text: t('slope −8', 'pente −8') })

  // Way back: from the loss to the weight, under the calculation.
  const LOW = 4.26
  const back = kit.path([[X[5], TOP - 0.6, 0.5], [X[5], LOW, 0.5], [X[1], LOW, 0.5], [X[1], TOP - 0.92, 0.5]], { color: c.value, width: 0.045, arrow: true })
  const way = kit.label({ at: [2, LOW, 0.7], size: 's', text: t('forward pass →', 'passe avant →') })
  const minus4 = kit.token({ at: [X[4], TOP, 1.2], text: '−4' })
  const times2 = kit.token({ at: [X[0], TOP, 1.2], text: '× 2' })
  const slopeLabel = kit.label({ at: [X[1], LOW - 0.02, 0.8], color: c.value, text: t('slope −4 × 2 = −8', 'pente −4 × 2 = −8') })
  const rule = kit.label({ at: [2.3, 4.36, 0.6], anchor: 'bottom', style: 'plain', size: 's', text: t('weight − rate × slope', 'poids − taux × pente') })
  const formula = kit.label({ at: [2.3, 4.36, 0.6], anchor: 'top', size: 17.5, text: '1 − 0,1 × (−8) = 1,8' })
  const fresh = kit.token({ at: [2.3, 4, 1.2], color: c.weight, text: '1,8' })

  const chain = [input, ring, notch, dial, guess, target, signs]
  const reading = { on: [words, targets, targetLabel], yaw: -7, pitch: 6 }
  const judging = { on: [words, targets, targetLabel, guesses.map((g) => [g.frame, g.bar, g.chance, g.value]), chanceTitle, lossTitle], yaw: 5, pitch: 6, pad: 0.04 }
  const valley = { on: [bars, input, cost, square, ticks, axis], yaw: -7, pitch: 9, pad: 0.035 }
  const slopeShot = { on: [[-4.9, 0, 1.9, 0.6, 3.6, 1.9], ticks.slice(0, 4)], yaw: -5, pitch: 7 }

  return {
    steps: [
      {
        title: t('The next word is the answer', 'Le mot suivant sert de réponse'),
        beats: [
          {
            shot: reading,
            say: t(
              'The model learns to guess the next word. Under a word goes the right answer: its **target**.',
              'Le modèle apprend à deviner le mot suivant. Sous un mot, on place la bonne réponse : sa **cible**.',
            ),
          },
          {
            say: t(
              'A **mask** hides what follows. To guess “cat”, the model sees “the”. To guess “sleeps”, it sees “the cat”.',
              'Un **masque** cache la suite. Pour deviner « chat », le modèle voit « le ». Pour « dort », il voit « le chat ».',
            ),
          },
          {
            shot: judging,
            say: t(
              'The model gave “cat” only a 10% chance. The **loss** turns this mistake into a number: −ln(0.1) = 2.30.',
              'Le modèle n’a donné que 10 % de chances à « chat ». La **perte** chiffre cette erreur : −ln(0,1) = 2,30.',
            ),
          },
          {
            say: t(
              'At 1%, the loss climbs to 4.61. At 100%, it is 0. A **low loss** means the right word was expected.',
              'À 1 %, la perte grimpe à 4,61. À 100 %, elle vaut 0. Une **perte basse** signale que le bon mot était attendu.',
            ),
          },
        ],
      },
      {
        title: t('The loss draws a valley', 'La perte dessine une vallée'),
        beats: [
          {
            shot: valley,
            say: t(
              'Simpler: numbers instead of words. A **weight** of 1 multiplies the input 2. The guess is 2, not 6: the loss is 8.',
              'Plus simple : des nombres au lieu des mots. Un **poids** de 1 multiplie l’entrée 2. On prédit 2 au lieu de 6 : la perte vaut 8.',
            ),
          },
          {
            say: t(
              'Turn the weight like a knob, from 0 to 6. Each bar is the loss for one weight. They form a **valley**. Its bottom is at 3.',
              'Tourne le poids comme un bouton, de 0 à 6. Chaque barre est la perte pour un poids. Elles forment une **vallée**. Le fond est à 3.',
            ),
          },
          {
            shot: slopeShot,
            say: t(
              'Back at 1, lay a plank on the curve. Its **slope**: +1 of weight gives −8 of loss. So the weight must go up.',
              'De retour à 1, pose une planche sur la courbe. Sa **pente** : +1 de poids donne −8 de perte. Il faut donc augmenter le poids.',
            ),
          },
        ],
      },
      {
        title: t('Correct, then start again', 'Corriger, puis recommencer'),
        beats: [
          {
            shot: valley,
            say: t(
              '**Forward pass**: 1 × 2 = 2, then 2 − 6 = −4. The loss is (−4)² ÷ 2 = 8, the height of the ball.',
              '**Passe avant** : 1 × 2 = 2, puis 2 − 6 = −4. La perte vaut (−4)² ÷ 2 = 8, la hauteur de la bille.',
            ),
          },
          {
            say: t(
              '**Backward pass**: start from the loss. The gap −4 times the input 2 gives the slope, **−8**, without trying every weight.',
              '**Passe arrière** : on repart de la perte. L’écart −4 × l’entrée 2 donne la pente, **−8**, sans essayer tous les poids.',
            ),
          },
          {
            say: t(
              'The **optimizer** subtracts 0.1 × the slope from the weight. That 0.1 is the **learning rate**. The weight becomes 1.8.',
              'L’**optimiseur** retire au poids 0,1 × la pente. Ce 0,1 est le **taux d’apprentissage**. Le poids passe à 1,8.',
            ),
          },
          {
            say: t(
              'Try the new weight: 1.8 × 2 = 3.6, closer to 6. The loss falls from 8 to **2.88**. Then repeat.',
              'On essaie ce nouveau poids : 1,8 × 2 = 3,6, plus près de 6. La perte tombe de 8 à **2,88**. Puis on recommence.',
            ),
          },
        ],
      },
    ],
    explore: [2, 3, 1],
    hint: t(
      'Which rate lands exactly on 3? Which one goes past the bottom and climbs? You can also click a bar to choose the starting weight.',
      'Quel taux tombe pile sur 3 ? Lequel dépasse le fond et remonte ? Tu peux aussi cliquer sur une barre pour choisir le poids de départ.',
    ),
    buttons: [
      ...[0.1, 0.25, 0.55].map((value) => ({
        label: t('Rate ', 'Taux ') + n(value),
        on: () => rate === value,
        run() {
          rate = value
          start = 1
          kit.play(2, 2)
          kit.say(
            {
              0.1: t('A cautious step: 1 becomes 1.8. The loss falls from 8 to 2.88.', 'Un pas prudent : 1 devient 1,8. La perte tombe de 8 à 2,88.'),
              0.25: t('Exactly right here: 1 becomes 3. The loss falls from 8 to 0 in one step.', 'Juste ce qu’il faut ici : 1 devient 3. La perte passe de 8 à 0 en un pas.'),
              0.55: t('Too far: 1 becomes 5.4, on the other side. The loss rises from 8 to 11.52.', 'Trop loin : 1 devient 5,4, sur l’autre versant. La perte monte de 8 à 11,52.'),
            }[value],
          )
        },
      })),
      {
        label: t('One more step', 'Un pas de plus'),
        on: () => false,
        run() {
          const from = step(start)
          const to = step(from)
          if (Math.abs(to - 3) > 3.02) {
            start = 1
            kit.play(2, 2)
            kit.say(
              t(
                `The loss would climb again, to ${n(loss(to))}: training diverges. Back to weight 1.`,
                `La perte monterait encore, à ${n(loss(to))} : l’entraînement diverge. Retour au poids 1.`,
              ),
            )
            return
          }
          start = from
          kit.play(2, 2)
          kit.say(
            Math.abs(slope(from)) < 0.005
              ? t('At the bottom the slope is 0. The weight no longer moves.', 'Au fond, la pente vaut 0. Le poids ne bouge plus.')
              : t(
                  `From ${n(from)} the slope is ${n(slope(from))}. The weight becomes ${n(to)} and the loss goes from ${n(loss(from))} to ${n(loss(to))}.`,
                  `Depuis ${n(from)}, la pente vaut ${n(slope(from))}. Le poids devient ${n(to)} et la perte passe de ${n(loss(from))} à ${n(loss(to))}.`,
                ),
          )
        },
      },
    ],
    pick(key, cell) {
      start = clamp(Math.round(cell * 2) / 10, 0.6, 5.4)
      kit.play(2, 2)
      kit.say(
        t(
          `Start at ${n(start)}: the slope is ${n(slope(start))}, so the weight ${start === step(start) ? 'stays at' : 'moves to'} ${n(step(start))}.`,
          `Départ à ${n(start)} : la pente vaut ${n(slope(start))}, donc le poids ${start === step(start) ? 'reste à' : 'passe à'} ${n(step(start))}.`,
        ),
      )
    },
    reset() {
      rate = 0.1
      start = 1
    },
    update(k) {
      // ---- Step 1. The answers are the sentence itself, moved one place to the left.
      const gone = k(1, 0, 0, 0.1)
      targets.forEach((block, i) => {
        const fall = k(0, 0, 0.22 + i * 0.3, 0.44 + i * 0.3)
        const slide = k(0, 0, 0.34 + i * 0.3, 0.54 + i * 0.3)
        block.place(mix(COL[i + 1], COL[i], slide), mix(4.75, 2.75, fall), mix(0.1, 0.25, fall) + 0.5 * bump(fall, 0.3)).fade(fall > 0 ? 1 : 0)
        down[i].draw(k(0, 0, 0.52 + i * 0.3, 0.62 + i * 0.3)).fade(k(0, 0, 0.5 + i * 0.3, 0.52 + i * 0.3))
      })
      slots.forEach((slot, i) => slot.fade(1 - k(0, 0, 0.5 + i * 0.3, 0.54 + i * 0.3)))
      targetLabel.fade(k(0, 0, 0.84, 0.94))
      const shut = k(0, 1, 0.08, 0.22)
      const open = k(0, 1, 0.52, 0.66)
      const lift = k(0, 2, 0, 0.1)
      masks.forEach((mask, i) => mask.move(0, mix(1.3, 0, shut) + 1.3 * Math.max(i ? 0 : open, lift)).fade(shut * (1 - Math.max(i ? 0 : open, lift))))
      if (k.on(0, 1)) {
        const first = k(0, 1, 0.2, 0.3) * (1 - k(0, 1, 0.5, 0.56))
        const second = k(0, 1, 0.66, 0.74)
        targets[0].glow(first)
        targets[1].glow(second)
        words[0].glow(0.8 * Math.max(first, second))
        words[1].glow(0.8 * second)
        targets[0].dim(0.7 * second)
        targets[1].dim(0.7 * first)
      }
      guesses.forEach((g, i) => {
        const [beat, from] = [[3, 0.5], [2, 0.14], [3, 0.1]][i]
        const rise = k(0, beat, from + 0.06, from + 0.2)
        const grow = k(0, beat, from + 0.22, from + (i === 1 ? 0.6 : 0.4))
        g.frame.fade(k(0, beat, from, from + 0.06))
        g.fill.stretch(g.p * rise).fade(k(0, beat, from + 0.04, from + 0.07))
        g.chance.fade(rise)
        g.bar.stretch((g.L / 4.61) * grow).fade(g.L ? k(0, beat, from + 0.2, from + 0.23) : 0)
        g.value.place(g.x + 0.42, GROUND + (g.L / 4.61) * TALL * grow + 0.1, 0.5).fade(k(0, beat, from + (i === 1 ? 0.54 : 0.34), from + (i === 1 ? 0.62 : 0.42)))
      })
      chanceTitle.fade(k(0, 2, 0.1, 0.2))
      lossTitle.fade(k(0, 2, 0.34, 0.44))
      if (k.on(0, 2) || k.on(0, 3)) {
        const back = 0.6 * k(0, 2, 0.02, 0.14)
        ;[words[1], words[2], targets[1], down[1]].forEach((item) => item.dim(back))
      }
      if (gone > 0) lesson1.forEach((item) => item.fade(item.opacity * (1 - gone)))

      // ---- The weight at this instant drives the knob, the ball and the numbers.
      const next = step(start)
      const scan = k.raw(1, 1, 0.16, 0.74)
      const turning = k(2, 2, 0.5, 0.84)
      let w = start
      if (k.on(1, 1)) w = mix(mix(mix(start, 0, k(1, 1, 0.05, 0.14)), 6, scan), start, k(1, 1, 0.8, 0.95))
      w = mix(w, next, turning)
      const digits = k.on(1, 1) ? 1 : 2
      const shown = k(1, 0, 0.04, 0.14)
      const above = shown * (1 - k(1, 2, 0, 0.12) * (1 - k(2, 0, 0, 0.12)))
      needle.turn(0, 0, ((3 - w) * Math.PI) / 6)
      knob.fade(above)
      // While the knob turns, the display moves by steps of 0.1, so every number on screen agrees with the others.
      const read = k.on(1, 1) ? Math.round(w * 10) / 10 : w
      dial.write(`${name.weight}\n${n(read, digits)}`)
      const ran = [k(2, 3, 0.36, 0.38), k(2, 3, 0.56, 0.58), k(2, 3, 0.76, 0.78)]
      const before = k.on(1, 1) ? read : start
      const v = ran.map((done) => (done > 0.5 ? next : before))
      // A new weight makes the old results void. Each one waits for its new value.
      const fresher = k(2, 2, 0.5, 0.58)
      const waits = ran.map((done) => (done > 0.5 ? 0 : fresher))
      const result = (block, i, title, value, known, color) =>
        block
          .write(known > 0.5 ? `${title}\n${waits[i] > 0.5 ? '?' : n(value, digits)}` : title)
          .tone(...(known < 1 || waits[i] > 0 ? [c.base, Math.max(1 - known, waits[i])] : [color, 1]))
      const landed = k(1, 0, 0.44, 0.47)
      const verdict = (value) => (Math.abs(value) > 0.005 ? c.alert : c.compute)
      input.fade(above)
      result(guess, 0, name.guess, 2 * v[0], landed, c.value).fade(above)
      target.fade(above)
      const opened = k(2, 0, 0.02, 0.12)
      result(gap, 1, name.gap, 2 * v[1] - 6, k(2, 0, 0.46, 0.48), verdict(2 * v[1] - 6)).fade(opened)
      result(cost, 2, name.loss, loss(v[2]), k(2, 0, 0.76, 0.78), verdict(loss(v[2]))).fade(opened)
      square.fade(k(2, 0, 0.54, 0.62))
      const spelled = k(1, 0, 0.49, 0.58) * (k.step < 2 ? above : 0)
      costRule.fade(spelled)
      costSum.write(`(${n(2 * before, 1)} − 6)² ÷ 2\n= ${n(loss(before), 1)}`).fade(spelled)
      signs.forEach((s, i) => s.fade(i < 3 ? above : i === 3 ? Math.max(spelled, opened) : opened))

      // A number hops from one block to the next.
      token.fade(0)
      const hop = (s, b, from, to, a, z, text) => {
        const u = k(s, b, from, to)
        const seen = k(s, b, from - 0.02, from) * (1 - k(s, b, to, to + 0.03))
        if (seen > 0 && k.on(s, b)) token.place(mix(X[a], X[z], u), TOP + 0.85 * 4 * u * (1 - u), 1.2).write(text).fade(seen)
      }
      hop(1, 0, 0.18, 0.3, 0, 1, '2')
      hop(1, 0, 0.32, 0.45, 1, 2, n(2 * start))
      hop(2, 0, 0.1, 0.19, 0, 1, '2')
      hop(2, 0, 0.21, 0.3, 1, 2, n(2 * start))
      hop(2, 0, 0.34, 0.46, 2, 4, `${n(2 * start)} − 6`)
      hop(2, 0, 0.6, 0.76, 4, 5, `${signed(2 * start - 6)}² ÷ 2`)
      hop(2, 3, 0.1, 0.2, 0, 1, '2')
      hop(2, 3, 0.22, 0.36, 1, 2, n(2 * next))
      hop(2, 3, 0.42, 0.56, 2, 4, `${n(2 * next)} − 6`)
      hop(2, 3, 0.62, 0.76, 4, 5, `${signed(2 * next - 6)}² ÷ 2`)

      // ---- The valley. One bar first, then all of them while the knob turns.
      const own = Math.round(start * 5)
      const first = k(1, 0, 0.62, 0.86)
      bars.fade(shown)
      for (let i = 0; i < COUNT; i++) {
        const weight = i / 5
        const passed = clamp((scan * 6 - weight) / 0.12 + 1) * (scan > 0 ? 1 : 0)
        const grown = Math.max(i === own ? first : 0, passed)
        const height = loss(weight) / MAX
        bars.set(i, { stretch: height * grown, color: i === 15 ? c.compute : c.alert, amount: grown * (i === 15 ? 1 : 0.18 + 0.72 * Math.sqrt(height)) })
      }
      crest.draw(along(scan * 6)).fade(scan > 0 ? 1 : 0)
      // The best weight takes its color once the bars have reached it.
      const found = clamp((scan * 6 - 3) / 0.1 + 1) * (scan > 0 ? 1 : 0)
      ticks.forEach((label, i) => label.write(String(i), i === 3 && found > 0.5 ? c.compute : c.muted).fade(shown))
      axis.fade(shown)
      const height = loss(w) * S * first
      ball.place(at(w), height + R, 1.3).fade(shown).glow(0.35)
      const left = start <= next ? 1 : -1
      const push = Math.abs(next - start) < 0.005 ? 0 : Math.max(0, 2 - Math.abs(at(next) - at(start))) / 2
      const rolled = k(2, 2, 0.48, 0.53)
      const settled = ran[2] > 0.5
      // Labels stay inside the valley, and move apart when the two balls are close.
      const beside = (at) => {
        const right = clamp((at - 3.4) / 1.2)
        const left = clamp((0.95 - at) / 0.6)
        return { x: 1.6 * left - 1.6 * right, y: 2 * R + 0.12 - 0.75 * right - 0.7 * clamp((at - 4.6) / 0.8) - 1.3 * left }
      }
      const [here, there] = [beside(w), beside(start)]
      ballLabel
        .place(at(w) + here.x + left * push * rolled, height + here.y, 1.3)
        .write(`${name.weight} ${n(read, digits)}\n${name.loss} ${turning > 0.02 && !settled ? '?' : n(loss(read), digits)}`)
        .fade(k(1, 0, 0.8, 0.9))
      // At the bottom nothing moves, so there is no earlier position to show.
      const moved = Math.abs(next - start) > 0.005 ? 1 : 0
      ghost.place(at(start), loss(start) * S + R, 1.3).fade(0.55 * rolled * moved)
      ghostLabel
        .place(at(start) + there.x - left * push * rolled, loss(start) * S + there.y + 1.2 * push * rolled, 1.3)
        .write(`${name.weight} ${n(start)}\n${name.loss} ${n(loss(start))}`)
        .fade(k(2, 2, 0.6, 0.74) * moved)
      bottom.fade(k(1, 1, 0.52, 0.58) * (1 - k(1, 2, 0, 0.12)))

      // The plank touches the curve at the ball and gives the slope.
      const g = slope(start)
      const lay = k(1, 2, 0.24, 0.4)
      const leave = 1 - k(2, 0, 0, 0.1)
      const foot = [at(start), loss(start) * S]
      plank.place(foot[0], foot[1] + mix(1.2, 0, lay), 2.1).turn(0, 0, Math.atan((g * S) / UNIT)).fade(k(1, 2, 0.2, 0.28) * leave)
      const rise = foot[1] + 0.02
      run.place(foot[0], rise, 2.2).draw(k(1, 2, 0.44, 0.58)).fade(k(1, 2, 0.43, 0.46) * leave)
      runLabel.place(foot[0] + 0.95, rise + 0.14, 2.2).fade(k(1, 2, 0.5, 0.58) * leave)
      fall.place(foot[0] + UNIT, rise, 2.2).turn(0, 0, g > 0 ? Math.PI : 0).size(Math.abs(g) / 8).draw(k(1, 2, 0.62, 0.8)).fade(k(1, 2, 0.61, 0.64) * leave)
      fallLabel.place(foot[0] + UNIT + 0.22, rise + (g * S) / 2, 2.2).write(`${name.loss} ${n(g)}`).fade(k(1, 2, 0.74, 0.82) * leave)
      plankLabel.place(foot[0] - 0.55, rise + 1.3, 2.2).write(`${t('slope', 'pente')} ${n(g)}`).fade(k(1, 2, 0.84, 0.92) * leave)
      if (k.since(1, 2)) ballLabel.fade(1 - k(1, 2, 0.16, 0.26) * (1 - k(2, 0, 0.1, 0.2)))

      // ---- Way back, then the update.
      const reverse = k.on(2, 1)
      way.write(reverse ? t('← backward pass', '← passe arrière') : t('forward pass →', 'passe avant →')).place(2, reverse ? LOW - 1 : LOW, 0.7)
      way.fade(reverse ? k(2, 1, 0.1, 0.18) * (1 - k(2, 1, 0.92, 1)) : k.on(2, 0) ? k(2, 0, 0.06, 0.14) * (1 - k(2, 0, 0.92, 1)) : 0)
      back.draw(k(2, 1, 0.1, 0.7)).fade(k.on(2, 1) ? k(2, 1, 0.08, 0.1) : k.since(2, 2) ? 1 - k(2, 2, 0, 0.12) : 0)
      const u = k(2, 1, 0.3, 0.7)
      const dropped = k(2, 1, 0.22, 0.3)
      minus4.write(n(2 * start - 6)).place(mix(X[4], X[1] + 0.55, u), mix(TOP, LOW, dropped), 1).fade(reverse ? k(2, 1, 0.18, 0.22) * (1 - k(2, 1, 0.76, 0.8)) : 0)
      const come = k(2, 1, 0.54, 0.73)
      times2.place(mix(X[0], X[1] - 0.55, come), mix(TOP, LOW, come), 1).fade(reverse ? k(2, 1, 0.53, 0.56) * (1 - k(2, 1, 0.76, 0.8)) : 0)
      slopeLabel.write(`${t('slope', 'pente')} ${n(2 * start - 6)} × 2 = ${n(g)}`).lift(0.2 * k(2, 2, 0, 0.12)).fade(k(2, 1, 0.78, 0.84))
      if (reverse) {
        gap.glow(bump(k.raw(2, 1, 0.12, 0.5), 0.3))
        input.glow(bump(k.raw(2, 1, 0.42, 0.8), 0.3))
        dial.glow(bump(k.raw(2, 1, 0.74, 1), 0.3))
      }
      const write = k(2, 2, 0.08, 0.2)
      rule.write([[t('weight', 'poids'), c.weight], t(' − rate × ', ' − taux × '), [t('slope', 'pente'), c.value]]).fade(write)
      formula.write([[n(start), c.weight], ` − ${n(rate)} × `, [signed(g), c.value], ' = ', [n(next), c.weight]]).fade(write)
      const fly = k(2, 2, 0.3, 0.46)
      fresh.write(n(next)).place(mix(3.4, X[1], fly), mix(4, TOP, fly), 1.2).fade(k(2, 2, 0.26, 0.3) * (1 - k(2, 2, 0.46, 0.49)))
      dial.glow(Math.max(dial.light, bump(k.raw(2, 2, 0.45, 0.95), 0.25)))
      if (k.on(2, 0) || reverse) kit.focus(0.55 * (reverse ? 1 : k(2, 0, 0.02, 0.14)), wall, floor, chain, gap, cost, token, square, back, way, minus4, times2, slopeLabel, ball, ballLabel)
      if (k.on(2, 2)) kit.focus(0.55 * (1 - k(2, 2, 0, 0.12)), wall, floor, chain, gap, cost, square, back, slopeLabel, ball, ballLabel)
      if (k.on(2, 3)) cost.glow(bump(k.raw(2, 3, 0.74, 1), 0.3))
    },
  }
}

// Learning from its own answers: four attempts are graded, compared with their mean, then used for training.
import { ConeGeometry, Mesh, MeshStandardMaterial } from 'three'

export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, stagger, bump } = kit
  const signed = (v) => (v > 0.005 ? '+' : '') + n(Math.abs(v) < 0.005 ? 0 : v)
  // The learner can change the four rewards, or add a second training GPU.
  const sets = [
    [1, 0, 1, 0],
    [1, 0, 0, 0],
    [1, 1, 1, 1],
  ]
  let chosen = 0
  const rewards = sets[0].map((v) => kit.smooth(v))
  const boost = kit.smooth(0)
  const choose = (i) => {
    chosen = i
    rewards.forEach((r, j) => r.to(sets[i][j]))
  }
  const guess = (j, right) => (right ? 3 : [2, 2, 5, 4][j])

  const floor = kit.floor({ w: 17, d: 6.2, at: [0, 0.5] })
  const S = [-3.15, -1.05, 1.05, 3.15]
  const LOW = 0.5 // Center of a card whose reward is 0.
  const H = 2.4 // Height of one point of reward.
  const NEUTRAL = 1.7 // Center of a card that waits for its reward.

  // Two machines hold the same model: one writes attempts, the other learns from them.
  const machine = (x, name) => {
    const all = kit.group({ at: [x, 0, 0] })
    kit.block({ parent: all, at: [0, 1.5, 0], size: [2, 3, 1.1], color: c.deep })
    kit.block({ parent: all, at: [0, 2.18, 0.56], size: [1.3, 0.1, 1.3], round: true, color: c.base, turn: [Math.PI / 2, 0, 0] })
    const fan = kit.group({ parent: all, at: [0, 2.18, 0.64] })
    const blades = [0, 1, 2].map((i) =>
      kit.block({ parent: fan, size: [1.06, 0.16, 0.05], color: c.compute, turn: [0, 0, (i * Math.PI) / 3] }),
    )
    const weights = kit.block({ parent: all, at: [0, 0.76, 0.66], size: [t(2.2, 1.8), 1.26, 0.36], color: c.weight, face: 'front', text: t('weights\nv1', 'poids\nv1'), textSize: 0.5 })
    const label = kit.label({ parent: all, at: [0, 3.15, 0], anchor: 'bottom', text: name })
    return { x, all, fan, blades, weights, label }
  }
  const maker = machine(-6.8, t('model', 'modèle'))
  const trainer = machine(6.8, t('train', 'entraîner'))
  // A second, narrower training GPU, for the last button.
  const twin = kit.group({ at: [5.13, 0, 0] })
  kit.block({ parent: twin, at: [0, 1.15, 0], size: [1.2, 2.3, 1.1], color: c.deep })
  const twinFan = kit.group({ parent: twin, at: [0, 1.66, 0.6] })
  ;[0, 1, 2].forEach((i) => kit.block({ parent: twinFan, size: [0.86, 0.14, 0.05], color: c.compute, turn: [0, 0, (i * Math.PI) / 3] }))
  kit.block({ parent: twin, at: [0, 0.62, 0.66], size: [1.06, 0.8, 0.36], color: c.weight, face: 'front', text: 'v3', textSize: 0.46 })

  // Four attempts at the same equation. Each card slides on a rail: its height is its reward.
  const rails = S.map((x) => kit.block({ at: [x, 1.7, -0.2], size: [0.12, 3.4, 0.1], color: c.base, radius: 0.02 }))
  const board = kit.block({ at: [0, 4.3, 0], size: [8.4, 0.92, 0.3], color: c.base, face: 'front', text: '3 × x + 1 = 10', textSize: 0.54 })
  const grader = kit.label({ at: [0, 4.85, 0], anchor: 'bottom', text: t('grading program', 'programme qui note') })
  const cards = S.map((x) => kit.block({ at: [x - 0.27, LOW, 0.1], size: [1.4, 0.76, 0.24], color: c.metal, face: 'front', text: 'x = 3', textSize: 0.5 }))
  const grades = S.map((x) => kit.block({ at: [x + 0.72, LOW, 0.1], size: [0.5, 0.76, 0.3], color: c.compute, face: 'front', text: '1', textSize: 0.5 }))
  const solution = [0, 1].map(() => kit.block({ at: [0, 2.1, 0.6], size: [1.5, 0.8, 0.24], color: c.value, face: 'front', text: 'x = 3', textSize: 0.46 }))
  const given = kit.label({ at: [0, 2.75, 0.6], anchor: 'bottom', color: c.value, text: t('solution to copy', 'solution à copier') })
  const head = kit.block({ at: [S[0], 3.68, 0.2], size: [1.8, 0.26, 0.6], color: c.compute })
  const ray = kit.block({ at: [0, 2.86, 0.1], size: [1.5, 1.4, 0.05], color: c.compute, shadow: false })

  // The mean is a level. An arrow goes from this level to each card.
  const level = kit.block({ at: [0, LOW + H / 2, 0], size: [8.6, 0.09, 0.3], color: c.value })
  const mean = kit.label({ at: [-4.4, LOW + H / 2, 0.2], anchor: 'right', color: c.value, text: t('mean\n0.5', 'moyenne\n0,5') })
  const stems = S.map((x) => kit.block({ at: [x, LOW + H, 0.2], size: [0.14, H, 0.14], color: c.compute, radius: 0.02 }))
  const tip = () => new Mesh(new ConeGeometry(0.2, 0.3, 24), new MeshStandardMaterial({ color: c.compute, roughness: 0.46, metalness: 0.05, envMapIntensity: 0.5 }))
  const tips = S.map((x) => kit.custom(tip(), { at: [x, LOW + H / 2, 0.2] }))
  const number = (x, z) => kit.block({ at: [x, LOW + H / 2, z], size: [1.08, 0.56, 0.12], color: c.deep, face: 'front', text: '+1', textSize: 0.5 })
  const gaps = S.map((x) => number(x + 0.74, 0.25))
  const divider = kit.token({ at: [S[0], 2.2, 0.9], size: 'l', text: '÷ 0,5' })
  const signals = S.map((x) => number(x, 1))

  // Step 3. Weights go back in front, graded groups wait above the training GPU.
  const back = kit.path([[6.8, 0.16, 0.9], [6.8, 0.16, 3.1], [-6.8, 0.16, 3.1], [-6.8, 0.16, 0.9]], { color: c.weight, width: 0.06, arrow: true })
  const parcel = kit.block({ at: [0, 0.5, 3.1], size: [t(2.7, 2.1), 0.66, 0.5], color: c.weight, face: 'front', text: t('weights v2', 'poids v2'), textSize: 0.46 })
  const lane = kit.path([[-6.8, 4.3, 0.3], [-5.2, 5.35, 0.3], [5, 5.35, 0.3], [6.8, 6.45, 0.3]], { color: c.muted, width: 0.02 })
  const REST = 4.88
  const queue = [0, 1, 2].map((i) =>
    kit.block({ at: [6.8, REST + i * 0.62, 0.3], size: [2.3, 0.56, 0.8], color: c.alert, face: 'front', text: t('v2 group', 'groupe v2'), textSize: 0.46 }),
  )
  const lid = kit.block({ at: [6.8, REST + 2 * 0.62, 0.3], size: [2.5, 0.5, 0.9], color: c.text, face: 'front', text: 'max 2', textSize: 0.43 })

  // Time of each stage, drawn to scale: 0.8 unit per second.
  const SEC = 0.8
  const T0 = -4.9
  const rows = [7.55, 6.92, 6.29]
  const stages = [
    { name: t('generate', 'générer'), time: 4, start: 0 },
    { name: t('grade', 'noter'), time: 2, start: 4 },
    { name: t('train', 'entraîner'), time: 8, start: 6 },
  ].map(({ name, time, start }, i) => ({
    time,
    start,
    label: kit.block({ at: [T0 - 1.3, rows[i], 0], size: [2.4, 0.56, 0.2], color: c.deep, face: 'front', text: name, textSize: 0.48 }),
    bar: kit.block({ at: [T0 + (time * SEC) / 2, rows[i], 0], size: [time * SEC, 0.56, 0.3], color: c.compute, face: 'front', text: time + ' s', textSize: 0.5 }),
  }))
  const tags = [3, 2, 1].map((g, i) =>
    kit.block({ at: [0, rows[i], 0], size: [1.8, 0.5, 0.2], color: c.base, face: 'front', text: t('group ', 'groupe ') + g, textSize: 0.42, shadow: false }),
  )
  const half = kit.block({ at: [T0 + 2 * SEC, rows[2], 0], size: [4 * SEC, 0.56, 0.3], color: c.compute, face: 'front', text: '4 s', textSize: 0.5 })
  const finish = kit.block({ at: [T0 + 14 * SEC, rows[1], 0.1], size: [0.09, 2.1, 0.4], color: c.value, radius: 0.02 })
  const pace = kit.label({ at: [3.5, 7.2, 0.3], size: 'l', text: t('14 s per group', '14 s par groupe') })

  const lesson = { on: [maker.all, rails, board, cards, [-4, 0, 0, 4.2, 0.2, 1.6]], yaw: -7, pitch: 9 }
  const compare = { on: [rails, board, cards, mean], yaw: 5, pitch: 7 }
  const learn = { on: [rails, board, cards, mean, trainer.all], yaw: 8, pitch: 9 }
  const loop = { on: [maker.all, trainer.all, rails, board, back], yaw: -4, pitch: 14, pad: 0.03 }
  const whole = { on: [maker.all, trainer.all, rails, board, back, stages.map((s) => [s.label, s.bar]), [-7.4, 0, 0, 7.8, 7.9, 0]], yaw: -4, pitch: 11, pad: 0.03 }

  return {
    steps: [
      {
        title: t('The model writes, a program grades', 'Le modèle écrit, un programme note'),
        beats: [
          {
            shot: lesson,
            say: t(
              'Here is an equation to teach. First way: show the model a solution, and it learns to **copy** it.',
              'Voici une équation à enseigner. Première façon : montrer au modèle une solution, qu’il apprend à **copier**.',
            ),
          },
          {
            say: t(
              'Second way, **reinforcement learning**: the model writes its own attempts. Each attempt is a **rollout**.',
              'Seconde façon, l’**apprentissage par renforcement** : le modèle écrit ses propres essais. Chaque essai est un **rollout**.',
            ),
          },
          {
            say: t(
              'A program replaces x in the equation. With 3 it finds 10: reward **1**. With 2 it finds 7: reward **0**.',
              'Un programme remplace x dans l’équation. Avec 3, il trouve 10 : récompense **1**. Avec 2, il trouve 7 : récompense **0**.',
            ),
          },
          {
            say: t(
              'The last two attempts get 1 and 0. The program checks the **result**, never the reasoning.',
              'Les deux derniers essais reçoivent 1 et 0. Le programme contrôle le **résultat**, jamais le raisonnement.',
            ),
          },
        ],
      },
      {
        title: t('Better or worse than the group', 'Mieux ou moins bien que le groupe'),
        beats: [
          {
            shot: compare,
            say: t(
              'Move each attempt to the height of its reward. The **mean** of the group is 0.5.',
              'On place chaque essai à la hauteur de sa récompense. La **moyenne** du groupe vaut 0,5.',
            ),
          },
          {
            say: t(
              'Subtract the mean. Right answers are **0.5 above** the line, wrong answers 0.5 below.',
              'On soustrait la moyenne. Les bonnes réponses sont **0,5 au-dessus** de la ligne, les autres 0,5 en dessous.',
            ),
          },
          {
            say: t(
              'Divide by the typical gap, the **standard deviation**, 0.5 here. The advantages are **+1** and **−1**.',
              'On divise par l’écart habituel, l’**écart-type**, ici 0,5. Les avantages valent **+1** et **−1**.',
            ),
          },
          {
            shot: learn,
            say: t(
              'Training adjusts the weights. The choices behind a +1 become **more likely**, those behind a −1 less likely.',
              'L’entraînement ajuste les poids. Les choix des essais à +1 deviennent **plus probables**, ceux à −1 moins probables.',
            ),
          },
        ],
      },
      {
        title: t('A loop as fast as its slowest stage', 'Une boucle au rythme de la plus lente'),
        beats: [
          {
            shot: loop,
            say: t(
              'The new weights, **version 2**, return to the first machine. The next attempts will come from them.',
              'Les nouveaux poids, la **version 2**, retournent à la première machine. Les prochains essais viendront d’eux.',
            ),
          },
          {
            shot: whole,
            say: t(
              'A group takes 4 s to generate, 2 s to grade and 8 s to train on. One after the other: **14 s**.',
              'Un groupe demande 4 s pour générer, 2 s pour noter et 8 s pour entraîner. L’un après l’autre : **14 s**.',
            ),
          },
          {
            say: t(
              'Run the three stages at once, each on a different group. A group now ends every **8 s**, like the slowest stage.',
              'On lance les trois étapes ensemble, chacune sur un groupe différent. Un groupe finit toutes les **8 s**, comme l’étape la plus lente.',
            ),
          },
          {
            say: t(
              'Groups pile up before training. Version 2 wrote them, but the model is already at **version 3**. So the queue stops at 2 groups.',
              'Des groupes s’empilent avant l’entraînement. La version 2 les a écrits, mais le modèle est déjà en **version 3**. On limite la file à 2 groupes.',
            ),
          },
        ],
      },
    ],
    explore: [2, 3, 1],
    hint: t(
      'Change the four rewards and predict the arrows. What happens if every attempt is right? Then speed up the slowest stage.',
      'Change les quatre récompenses et prédis les flèches. Que se passe-t-il si tout est juste ? Accélère ensuite l’étape la plus lente.',
    ),
    buttons: [
      ...[
        [t('Two right out of four', 'Deux bonnes sur quatre'), t('Mean 0.5. The right answers get +1, the wrong ones −1.', 'Moyenne 0,5. Les bonnes réponses reçoivent +1, les autres −1.')],
        [t('One right out of four', 'Une bonne sur quatre'), t('The mean falls to 0.25. The only right answer stands out: +1.73. The others get −0.58.', 'La moyenne tombe à 0,25. La seule bonne réponse se détache : +1,73. Les autres reçoivent −0,58.')],
        [t('Four right out of four', 'Quatre bonnes sur quatre'), t('All equal to the mean. No arrow, so nothing to learn from this group.', 'Toutes égales à la moyenne. Aucune flèche : ce groupe n’apprend rien au modèle.')],
      ].map(([label, message], i) => ({
        label,
        on: () => chosen === i,
        run() {
          choose(i)
          kit.goto(1, 2)
          kit.say(message)
        },
      })),
      {
        label: t('Add a training GPU', 'Ajouter un GPU d’entraînement'),
        on: () => boost.target === 1,
        run() {
          kit.goto(2, 3)
          boost.to(boost.target ? 0 : 1)
          kit.say(
            boost.target
              ? t('If the work splits perfectly, training drops from 8 s to 4 s. A group ends every 4 s and the queue disappears.', 'Si le travail se partage parfaitement, l’entraînement passe de 8 s à 4 s. Un groupe finit toutes les 4 s et la file disparaît.')
              : t('Back to one training GPU: a group every 8 s, and attempts wait.', 'Retour à un seul GPU d’entraînement : un groupe toutes les 8 s, et des essais attendent.'),
          )
        },
      },
    ],
    reset() {
      chosen = 0
      rewards.forEach((r, j) => r.set(sets[0][j]))
      boost.set(0)
    },
    update(k) {
      const r = rewards.map((v) => v.value)
      const avg = r.reduce((sum, v) => sum + v, 0) / 4
      const spread = Math.sqrt(r.reduce((sum, v) => sum + (v - avg) ** 2, 0) / 4)

      // Step 1. A given solution, then four attempts written by the model and graded one by one.
      const copy = k(0, 0, 0.36, 0.76)
      const taught = k(0, 0, 0.14, 0.24) * (1 - k(0, 1, 0, 0.1))
      solution[0].fade(taught)
      solution[1]
        .place(mix(0, maker.x, copy), mix(2.1, 0.8, copy) + 1.6 * copy * (1 - copy), mix(0.6, 1.1, copy))
        .size(mix(1, 0.5, copy))
        .fade(k(0, 0, 0.34, 0.37) * (1 - k(0, 0, 0.74, 0.82)))
      given.fade(taught)
      const write = k.raw(0, 1, 0.15, 0.85)
      const rise = k.raw(1, 0, 0.12, 0.55)
      const checks = [k.raw(0, 2, 0.12, 0.5), k.raw(0, 2, 0.52, 0.9), k.raw(0, 3, 0.1, 0.45), k.raw(0, 3, 0.47, 0.82)]
      const value = r.map((v, j) => guess(j, v > 0.5))
      const heights = r.map((v, j) => mix(NEUTRAL, LOW + H * v, stagger(rise, j, 4, 0.7)))
      const graded = checks.map((v) => kit.ease((v - 0.62) / 0.2))
      cards.forEach((card, j) => {
        const u = stagger(write, j, 4, 0.35)
        card
          .write(`x = ${value[j]}`)
          .place(mix(maker.x + 0.4, S[j] - 0.27, u), mix(1.6, heights[j], u) + 1.2 * u * (1 - u), 0.1 * u)
          .size(mix(0.4, 1, u))
          .fade(Math.min(1, u * 6))
          .tone(r[j] > 0.5 ? c.compute : c.alert, 0.55 * graded[j])
        grades[j]
          .write(r[j] > 0.5 ? '1' : '0')
          .tone(c.alert, r[j] > 0.5 ? 0 : 1)
          .place(S[j] + 0.72, heights[j], 0.1)
          .size(mix(0.3, 1, graded[j]))
          .fade(graded[j])
      })
      // The verifier stops above each card and shows its calculation on the board.
      const slide = [k(0, 2, 0.5, 0.6), k(0, 3, 0, 0.1), k(0, 3, 0.45, 0.54)].reduce((x, u, i) => mix(x, S[i + 1], u), S[0])
      const active = checks.filter((v) => v > 0).length - 1
      const testing = active < 0 ? 0 : bump(checks[active], 0.18)
      head.place(slide, 3.68, 0.2).fade(k(0, 2, 0.02, 0.12) * (1 - k(1, 0, 0, 0.1)))
      ray.place(slide, 2.86, 0.1).fade(0.3 * testing)
      rails.forEach((rail) => rail.fade(0.35 + 0.65 * k(1, 0, 0.02, 0.15)))

      // Step 2. Mean, distance to the mean, then distance measured in standard deviations.
      const line = LOW + H * avg
      const drawn = k(1, 0, 0.6, 0.78)
      const arrows = k.raw(1, 1, 0.15, 0.75)
      const divide = k.raw(1, 2, 0.15, 0.8)
      level.place(0, line, 0).fade(drawn)
      mean.write((k.step === 2 ? '' : t('mean\n', 'moyenne\n')) + n(avg)).place(-4.4, line, 0.2).fade(drawn)
      const sweep = mix(S[0] - 1, S[3] + 1, divide)
      divider.write('÷ ' + n(spread)).place(sweep, Math.min(line + 0.55, 3.2), 0.9).fade(k(1, 2, 0.08, 0.15) * (1 - k(1, 2, 0.8, 0.88)))
      const advantage = r.map((v) => (spread < 0.02 ? 0 : (v - avg) / spread))
      // Numbers sit beside the arrow, halfway between the mean and the card.
      const beside = (j) => {
        const gap = (r[j] - avg) * H
        if (Math.abs(gap) < 0.02) return line - 0.8
        // A short arrow leaves no room between the line and the card: the number goes on the other side.
        if (gap < 0 && gap > -0.9) return line + 0.42
        return line + (gap > 0 ? Math.max(0.36, gap / 2 - 0.17) : gap / 2 + 0.17)
      }
      const tint = (v) => (Math.abs(v) < 0.005 ? c.text : v > 0 ? c.compute : c.alert)
      S.forEach((x, j) => {
        const gap = (r[j] - avg) * H
        const up = gap > 0
        const reach = Math.max(0, Math.abs(gap) - 0.4) * stagger(arrows, j, 4, 0.4)
        const visible = reach > 0.03 ? 1 : 0
        const shaft = Math.max(0.02, reach - 0.26)
        stems[j].place(x, (up ? line : line - shaft) + H / 2, 0.2).stretch(shaft / H).tone(tint(gap)).fade(visible)
        tips[j].place(x, line + (up ? 1 : -1) * Math.max(0.02, reach - 0.15), 0.2).turn(up ? 0 : Math.PI, 0, 0).tone(tint(gap)).fade(visible)
        const passed = sweep > x + 0.1 && divide > 0
        gaps[j]
          .write(passed ? signed(advantage[j]) : signed(r[j] - avg), tint(gap))
          .place(x + 0.74, beside(j), 0.25)
          .fade(stagger(arrows, j, 4, 0.4))
      })
      // The board follows the calculation in progress.
      const top = Math.max(...r)
      let text = '3 × x + 1 = 10'
      if ((k.step === 0 && active >= 0) || k.on(2, 1) || k.on(2, 2)) {
        const found = 3 * value[active] + 1
        const role = k.step === 2 ? t('grade: ', 'noter : ') : ''
        text = checks[active] < 0.4 ? `3 × ${value[active]} + 1 = …` : [[role, c.value], `3 × ${value[active]} + 1 = `, [String(found), found === 10 ? c.compute : c.alert]]
      } else if (k.step > 0) {
        if (k.on(1, 0)) text = k(1, 0, 0.5, 0.6) > 0.5 ? [`(${r.map((v) => n(v, 0)).join(' + ')}) ÷ 4 = `, [n(avg), c.value]] : text
        else if (k.on(1, 1) || (k.on(1, 2) && divide < 0.3)) text = [`${n(top, 0)} − `, [n(avg), c.value], ` = ${signed(top - avg)}`]
        else if (spread < 0.02) text = [t('all at the mean: ', 'toutes à la moyenne : '), [t('no signal', 'aucun signal'), c.alert]]
        else text = [`(${n(top, 0)} − `, [n(avg), c.value], `) ÷ ${n(spread)} = `, [signed(advantage[r.indexOf(top)]), c.compute]]
      }
      board.write(text).glow(0.5 * bump(k.raw(2, 1, 0.32, 0.5), 0.3))
      grader.fade(k(0, 2, 0.02, 0.12) * (1 - k(1, 0, 0, 0.1)))

      // The advantages reach the training GPU, whose weights become version 2.
      trainer.all.fade(k(1, 3, 0, 0.12))
      maker.all.fade(Math.max(1 - k(1, 0, 0, 0.1), k(2, 0, 0, 0.12)))
      const send = k.raw(1, 3, 0.16, 0.66)
      signals.forEach((token, j) => {
        const u = stagger(send, j, 4, 0.55)
        token
          .write(signed(advantage[j]), tint(advantage[j]))
          .place(mix(S[j] + 0.74, trainer.x, u), mix(beside(j), 0.9, u) + 2.4 * u * (1 - u), mix(0.3, 1.1, u))
          .fade(Math.min(1, u * 8) * (1 - kit.ease((u - 0.86) / 0.14)))
      })
      const tuned = k(1, 3, 0.68, 0.8)
      const word = t('weights\nv', 'poids\nv')

      // Step 3. Weights travel back, then the clock of the three stages.
      const carry = k(2, 0, 0.18, 0.78)
      const newer = k(2, 3, 0.62, 0.72)
      back.draw(k(2, 0, 0.06, 0.3)).fade(k(2, 0, 0.04, 0.12))
      parcel
        .place(back.at(carry))
        .lift(0.4)
        .fade(k(2, 0, 0.12, 0.18) * (1 - k(2, 0, 0.8, 0.9)))
      maker.label.write(k.step === 2 ? t('generate', 'générer') : t('model', 'modèle'))
      trainer.weights.write(word + (newer > 0.5 ? 3 : tuned > 0.5 ? 2 : 1)).glow(Math.max(bump(k.raw(1, 3, 0.55, 1), 0.3), bump(k.raw(2, 3, 0.5, 0.9), 0.3)))
      maker.weights.write(word + (k(2, 0, 0.76, 0.82) > 0.5 ? 2 : 1)).glow(Math.max(bump(k.raw(0, 0, 0.7, 1), 0.3), bump(k.raw(2, 0, 0.7, 1), 0.3)))

      // Serial: the stages follow one another. Overlapped: they start together.
      const grow = [k(2, 1, 0.14, 0.32), k(2, 1, 0.34, 0.46), k(2, 1, 0.48, 0.8)]
      const merge = k(2, 2, 0.15, 0.6)
      const faster = boost.value
      stages.forEach(({ time, start, label, bar }, i) => {
        const x = T0 + (mix(start, 0, merge) + time / 2) * SEC
        label.fade(grow[i])
        bar.place(x, rows[i], 0).fade(grow[i] * (i === 2 ? 1 - faster : 1))
      })
      half.fade(faster * merge)
      tags.forEach((tag, i) => tag.place(T0 + (i === 2 ? mix(8, 4, faster) : stages[i].time) * SEC + 1.1, rows[i], 0.35).fade(k(2, 2, 0.58 + i * 0.05, 0.7 + i * 0.05)))
      finish.place(T0 + mix(14, mix(8, 4, faster), merge) * SEC, rows[1], 0.1).fade(k(2, 1, 0.76, 0.84))
      const group = merge > 0.5 ? (faster > 0.5 ? 4 : 8) : 14
      pace
        .write([[group + ' s', c.value], t(' per group', ' par groupe')])
        .place(mix(3.4, 4.7, merge), mix(7.7, 7.55, merge), 0.3)
        .fade(k(2, 1, 0.8, 0.9) * (k.on(2, 2) ? Math.abs(1 - 2 * k(2, 2, 0.4, 0.8)) : 1))

      // A fan turns while its machine works.
      const busy = (working, m) => {
        m.fan.turn(0, 0, working ? -k.seconds * 3 : 0)
        m.blades.forEach((blade) => blade.tone(c.muted, working ? 0 : 0.8).glow(working ? 0.4 : 0))
      }
      busy(k.on(0, 1) || (k.on(2, 1) && grow[0] < 1 && grow[0] > 0) || k.since(2, 2), maker)
      busy(k.on(1, 3) || (k.on(2, 1) && grow[2] > 0) || k.since(2, 2), trainer)
      twin.fade(faster)
      twinFan.turn(0, 0, -k.seconds * 3)

      // Finished groups arrive faster than the training GPU reads them.
      const wait = 1 - faster
      const enter = k(2, 3, 0.52, 0.66)
      lane.fade(k(2, 3, 0.04, 0.1) * (1 - k(2, 3, 0.55, 0.65)) * 0.6)
      queue.forEach((pack, i) => {
        const go = k(2, 3, 0.06 + i * 0.13, 0.24 + i * 0.13)
        const p = lane.at(go)
        const inside = i === 0 ? enter : 0
        const rest = REST + i * 0.62 - (i ? 0.62 * enter : 0)
        pack
          .place(p.x, mix(mix(p.y, rest, kit.ease((go - 0.8) / 0.2)), 2.2, inside), mix(0.3, 0.7, inside))
          .size(mix(1, 0.7, inside))
          .fade(clamp(go * 8) * (i === 0 ? 1 - kit.ease((enter - 0.5) / 0.5) : wait))
      })
      lid.lift(0.8 * (1 - k(2, 3, 0.7, 0.82))).fade(k(2, 3, 0.7, 0.76) * wait)

      if (k.step === 0) kit.focus(0.6, floor, maker.all, rails, board, grader, cards, grades, solution, given, head, ray)
      // The clock stands out, then the queue. The last picture is fully lit again.
      if (k.since(2, 1)) kit.focus(0.45 * k(2, 1, 0, 0.1) * (1 - k(2, 3, 0.84, 0.96)), floor, maker.all, trainer.all, twin, stages.map((s) => [s.label, s.bar]), tags, pace, finish, half, queue, lid, lane)
    },
  }
}

// Lost time: 8 ms of compute and 6 ms of transfer on one time axis, then the budget of those 10 ms as 100 cells.
export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, stagger, bump } = kit
  // The learner can move the transfer, or add recomputation that brings no useful work.
  const start = kit.smooth(4)
  const redo = kit.smooth(0)

  // One millisecond is U wide everywhere, in the timelines and in the grid below them.
  const U = 0.64
  const X0 = -4
  const x = (ms) => X0 + ms * U
  const top = 3.3
  const low = 1.45
  const tall = 1.55
  const mid = 2.35
  const ms = (v) => n(v, 1) + ' ms'

  const panel = kit.wall({ w: 13.2, h: 9.5, at: [-0.1, 0.52] })
  // Bars. Those that change length carry no text, because their text would be squeezed.
  const bar = (from, to, y, color, text) =>
    kit.block({ at: [x((from + to) / 2), y, 0.35], size: [(to - from) * U - 0.04, tall, 0.7], color, face: 'front', text, textSize: 0.5 })
  const span = (item, from, to, y) => {
    item.place(x((from + to) / 2), y, 0.35)
    item.object.scale.x = Math.max(0.001, (to - from) * U - 0.04)
    return item.show(to - from > 0.03)
  }
  const elastic = (color) => kit.block({ at: [x(8), top, 0.35], size: [1, tall, 0.7], color, radius: 0.05 })

  const whole = bar(0, 8, top, c.compute, '8 ms')
  const first = bar(0, 4, top, c.compute, '4 ms')
  const second = bar(4, 8, top, c.compute, '4 ms')
  const early = elastic(c.compute)
  const faster = elastic(c.compute)
  const ghost = kit.block({ at: [x(6), top, 0.04], size: [4 * U, tall, 0.08], color: c.base })
  const transfer = bar(4, 10, low, c.value, '6 ms')
  const wait = elastic(c.alert)
  const extra = elastic(c.alert)
  const rowNames = [
    [top, c.compute, t('Compute', 'Calcul')],
    [low, c.value, t('Transfer', 'Transfert')],
  ].map(([y, color, text]) => kit.label({ at: [X0 - 0.22, y, 0.4], anchor: 'right', color, text }))
  // Text for the elastic bars: only the print of a thin plate, laid on the bar.
  const note = (color, text, w = 1.2) => {
    const plate = kit.block({ at: [x(9), top, 0.7], size: [w, 0.8, 0.01], color, face: 'front', text, textSize: 0.46 })
    plate.mesh.visible = false
    return plate
  }
  const earlyNote = note(c.compute, '2 ms')
  const fasterNote = note(c.compute, '2 ms')
  const waitNote = note(c.alert, '2 ms')
  const extraNote = note(c.alert, t('redone', 'refait'), 1.8)

  const axis = kit.path([[X0, 0.42, 0.1], [x(14.6), 0.42, 0.1]], { color: c.muted, width: 0.025, arrow: true })
  const ticks = [0, 2, 4, 6, 8, 10, 12, 14].map((v) =>
    kit.label({ at: [x(v), 0.3, 0.1], anchor: 'top', style: 'plain', size: 's', color: c.muted, text: String(v) }),
  )
  ticks.push(kit.label({ at: [x(14.8), 0.42, 0.1], anchor: 'left', style: 'plain', size: 's', color: c.muted, text: 'ms' }))
  const head = kit.block({ at: [X0, mid, 0.85], size: [0.06, 3.9, 0.06], color: c.text, shadow: false })
  const post = kit.block({ at: [x(10), mid, 0.35], size: [0.09, 3.9, 0.8], color: c.text })
  const endLabel = kit.label({ at: [x(13.2), 4.42, 0.4], anchor: 'bottom', size: 'l', text: t('end: 14 ms', 'fin : 14 ms') })

  // Step 1: a finished piece of the result, the shared time and the critical path.
  const piece = kit.token({ at: [x(3.4), top, 1], text: t('piece ready', 'morceau prêt') })
  const frame = [x(4) - 0.06, low - tall / 2 - 0.08, x(8) + 0.06, top + tall / 2 + 0.08]
  const shared = kit.path(
    [[frame[0], frame[3], 0.8], [frame[0], frame[1], 0.8], [frame[2], frame[1], 0.8], [frame[2], frame[3], 0.8], [frame[0], frame[3], 0.8]],
    { color: c.text, width: 0.05, segments: 140 },
  )
  const sharedNote = kit.label({ at: [x(6), (top + low) / 2, 0.95], text: t('4 ms shared', '4 ms en commun') })
  const formula = kit.label({ at: [x(12.35), mid, 0.4], text: '8 + 6 − 4\n= 10 ms' })
  const critical = kit.path([[x(0.15), top - 0.52, 0.95], [x(3.8), top - 0.52, 0.95], [x(4.2), low + 0.52, 0.95], [x(9.6), low + 0.52, 0.95]], {
    color: c.text,
    width: 0.075,
    arrow: true,
  })

  // Step 2: four layers and their gradients. Startup lasts 2/3 ms, so one send and four sends stay on the axis.
  const S = 2 / 3
  const part = 4 / 3
  const layers = [4, 3, 2, 1].map((name, i) => bar(2 * i, 2 * i + 2, top, c.compute, String(name)))
  const sends = [4, 3, 2, 1].map((name, i) => bar(2 * i + 2 + S, 2 * i + 4, low, c.value, String(name)))
  const starts = [0, 1, 2, 3].map((i) => bar(2 * i + 2, 2 * i + 2 + S, low, c.alert))
  const drops = [0, 1, 2, 3].map((i) => kit.ball({ at: [x(2 * i + 1), top, 0.9], r: 0.17 }))
  const legend = kit.label({ at: [x(7), -0.8, 0.1], anchor: 'top', style: 'plain', size: 'm', text: [['■ ', c.alert], t('startup of a send', 'démarrage d’un envoi')] })
  // Four small programs, launched one by one or all at once.
  const launches = [1, 2, 3, 4].map((name, i) => bar(2 * i, 2 * i + 2, top, c.metal, String(name)))
  const graphed = kit.block({ at: [x(1), top, 0.37], size: [2 * U - 0.04, tall, 0.74], color: c.metal, face: 'front', text: '1 2\n3 4', textSize: 0.46 })
  const recorded = kit.label({ at: [x(1), 4.3, 0.4], anchor: 'bottom', color: c.metal, text: 'CUDA Graph' })
  const kernels = [1, 2, 3, 4].map((name, i) => bar(2 * i + 2, 2 * i + 3, low, c.compute, String(name)))
  const idleNote = note(c.alert, t('waits', 'attend'))
  const holes = [0, 1, 2, 3].map(() => elastic(c.alert))

  // Step 3: one column per millisecond, ten rows for the full speed of both GPUs.
  const GY = -1.85
  const grid = kit.cells({ at: [x(7), GY, 0.2], cols: 14, rows: 10, plane: 'wall', size: [U - 0.06, 0.22, 0.36], gap: 0.06, color: c.base })
  const speed = kit.label({ at: [X0 - 0.22, GY, 0.4], anchor: 'right', color: c.compute, text: t('2 GPUs\n200 TFLOP/s', '2 GPU\n200 TFLOP/s') })
  const result = kit.label({ at: [x(7), -3.42, 0.4], anchor: 'top', size: 'l', color: c.compute, text: 'MFU : 800 / 2\u202f000 = 28,6\u00a0%' })
  const counter = kit.label({ at: [X0 - 0.22, GY - 0.85, 0.4], anchor: 'right', text: t('GPU busy\n100%', 'GPU occupé\n100\u00a0%') })
  const scale = kit.label({ at: [x(12.6), GY + 0.7, 0.4], style: 'plain', size: 's', text: t('1 cell =\n20 billion', '1 case =\n20 milliards') })
  const useful = kit.label({ at: [x(4), GY - 0.7, 0.6], style: 'plain', text: t('800 billion', '800 milliards') })
  const slow = kit.label({ at: [x(4), GY + 0.7, 0.6], style: 'plain', size: 's', text: t('waiting for memory', 'attente mémoire') })
  const stalled = kit.label({ at: [x(9), GY, 0.6], style: 'plain', size: 's', text: t('copy', 'copie') })

  const upper = [X0, 0.2, 0, x(14.4), 4.3, 0.7]
  const timelines = { on: [upper, rowNames, endLabel, ticks], yaw: -10, pitch: 8 }
  const sending = { on: [upper, rowNames, endLabel, ticks, legend], yaw: -10, pitch: 8 }
  const straight = { on: [upper, rowNames, endLabel, ticks], yaw: 6, pitch: 7 }
  const all = { on: [upper, rowNames, endLabel, grid, speed, counter, result], yaw: -8, pitch: 6, pad: 0.03 }

  return {
    steps: [
      {
        title: t('Two timelines', 'Deux lignes de temps'),
        beats: [
          {
            shot: timelines,
            say: t(
              'One after the other, 8 ms of compute and 6 ms of transfer take **14 ms**. The transfer waits for compute to end.',
              'L’un après l’autre, 8 ms de calcul puis 6 ms de transfert durent **14 ms**. Le transfert attend la fin du calcul.',
            ),
          },
          {
            say: t(
              'At 4 ms, a first piece of the result is ready. The transfer leaves at once and ends at **10 ms**.',
              'Dès 4 ms, un premier morceau du résultat est prêt. Le transfert part aussitôt et finit à **10 ms**.',
            ),
          },
          {
            shot: straight,
            say: t(
              'From 4 to 8 ms, both advance together. This **overlap** of 4 ms counts only once: 8 + 6 − 4 = 10.',
              'De 4 à 8 ms, les deux avancent ensemble. Ce **recouvrement** de 4 ms ne compte qu’une fois : 8 + 6 − 4 = 10.',
            ),
          },
          {
            say: t(
              'The **critical path** sets the end: 4 ms of compute, then 6 ms of transfer. Speeding up the rest changes nothing.',
              'Le **chemin critique** fixe la fin : 4 ms de calcul, puis 6 ms de transfert. Accélérer le reste n’y change rien.',
            ),
          },
        ],
      },
      {
        title: t('Target the right delay', 'Agir sur la bonne attente'),
        beats: [
          {
            shot: sending,
            say: t(
              'Gradients arrive from layer 4 down to layer 1. One big send waits for all of them and ends at **14 ms**.',
              'Les gradients arrivent de la couche 4 à la couche 1. Un seul gros envoi les attend tous et finit à **14 ms**.',
            ),
          },
          {
            say: t(
              'Each layer sends its gradient as soon as it is ready. That costs four startups, yet it all ends at **10 ms**.',
              'Chaque couche envoie son gradient dès qu’il est prêt. Cela coûte quatre démarrages, mais tout finit à **10 ms**.',
            ),
          },
          {
            shot: straight,
            say: t(
              'Another gap: the CPU launches small GPU programs, called **kernels**, one at a time. The GPU waits in between.',
              'Autre vide : le CPU lance un par un de petits programmes GPU, les **noyaux**. Entre deux, le GPU attend.',
            ),
          },
          {
            say: t(
              'A **CUDA Graph** records the series. The CPU replays it with a single launch: the gaps between kernels disappear.',
              'Un **CUDA Graph** enregistre la série. Le CPU la rejoue en un seul lancement : les vides entre noyaux disparaissent.',
            ),
          },
        ],
      },
      {
        title: t('The share of useful compute', 'La part de calcul utile'),
        beats: [
          {
            shot: all,
            say: t(
              'Two GPUs offer 200 TFLOP/s, or 200,000 billion operations per second. In 10 ms, their budget is **2,000 billion**.',
              'Deux GPU offrent 200 TFLOP/s, soit 200\u202f000 milliards d’opérations par seconde. En 10 ms, leur budget est de **2\u202f000 milliards**.',
            ),
          },
          {
            say: t(
              'The model needed 800 billion operations: 40 cells out of 100. **MFU**, the useful share, is 800 / 2,000 = **40%**.',
              'Le modèle avait besoin de 800 milliards d’opérations : 40 cases sur 100. La **MFU**, la part utile, vaut 800 / 2\u202f000 = **40\u00a0%**.',
            ),
          },
          {
            say: t(
              'A counter may still read “GPU busy: 100%”. It also counts, in red, the wait for memory and the copy between GPUs.',
              'Un compteur peut pourtant afficher « GPU occupé : 100\u00a0% ». Il compte aussi, en rouge, l’attente mémoire et la copie entre GPU.',
            ),
          },
        ],
      },
    ],
    explore: [2, 2, 1],
    hint: t(
      'Make the transfer leave earlier and predict the MFU. Then add recomputation: it takes time but no cell turns green.',
      'Fais partir le transfert plus tôt et prédis la MFU. Ajoute ensuite un recalcul : il prend du temps, mais aucune case ne devient verte.',
    ),
    buttons: [
      ...[
        [8, t('No overlap: the step takes 14 ms. The same 800 billion are only 28.6% of a larger budget.', 'Aucun recouvrement : l’étape dure 14 ms. Les mêmes 800 milliards ne font plus que 28,6\u00a0% d’un budget plus grand.')],
        [4, t('4 ms overlap. The step takes 10 ms and MFU is 40%.', '4 ms se recouvrent. L’étape dure 10 ms et la MFU vaut 40\u00a0%.')],
        [2, t('The transfer is fully hidden. The step takes 8 ms, MFU is 50%. Leaving even earlier gains nothing: compute sets the end.', 'Le transfert est entièrement masqué. L’étape dure 8 ms, la MFU vaut 50\u00a0%. Partir encore plus tôt ne sert à rien : le calcul fixe la fin.')],
      ].map(([value, message]) => ({
        label: t(`Transfer from ${value} ms`, `Transfert dès ${value} ms`),
        on: () => start.target === value,
        run() {
          kit.goto(2, 2)
          redo.set(0)
          start.to(value)
          kit.say(message)
        },
      })),
      {
        label: t('Recompute for 4 ms', 'Recalculer pendant 4 ms'),
        on: () => redo.target === 4,
        run() {
          kit.goto(2, 2)
          redo.to(redo.target ? 0 : 4)
          const end = Math.max(8 + redo.target, start.target + 6)
          const mfu = n(400 / end, 1) + t('%', ' %')
          kit.say(
            redo.target
              ? start.target === 8
                ? t(`Here, recomputing fits inside the wait for the transfer. The step still takes ${end} ms and MFU stays at ${mfu}.`, `Ici, le recalcul tient dans l’attente du transfert. L’étape dure toujours ${end} ms et la MFU reste à ${mfu}.`)
                : t(`Recomputing saves memory but adds no useful work. The step takes ${end} ms and MFU falls to ${mfu}.`, `Recalculer économise de la mémoire sans ajouter de travail utile. L’étape dure ${end} ms et la MFU tombe à ${mfu}.`)
              : t(`Without recomputation, the step takes ${end} ms and MFU is ${mfu}.`, `Sans recalcul, l’étape dure ${end} ms et la MFU vaut ${mfu}.`),
          )
        },
      },
    ],
    reset() {
      start.set(4)
      redo.set(0)
    },
    update(k) {
      const last = k.step === 2
      const graph = k.on(1) && k.beat > 1
      const layered = k.on(1) && !graph
      const plain = !graph && !layered

      // Where every bar stands.
      const moved = k(0, 1, 0.42, 0.75)
      const from = last ? start.value : mix(8, 4, moved)
      const quick = k.on(0, 3) ? k(0, 3, 0.55, 0.8) : 0
      const compute = 8 + (last ? redo.value : 0) - 2 * quick
      let end = Math.max(compute, from + 6)

      // Step 1. The same 8 + 6 ms, first in a row, then overlapping.
      const sweep = k.raw(0, 0, 0.15, 0.8) * 14
      const again = k.raw(0, 2, 0.12, 0.6) * 10
      const split = k.since(0, 1)
      const lit = (a, b) => (k.on(0, 0) ? clamp((sweep - a) / (b - a)) : 1)
      // The learner's transfer leaves when a piece is ready, so compute is cut at that instant.
      const chosen = last && Math.abs(from - 4) > 0.01
      const ready = Math.min(from, 8)
      whole.show(plain && !split).tone(c.base, 0.62 * (1 - lit(0, 1.5))).glow(k.on(0, 0) && sweep > 0 && sweep < 8 ? 0.5 : 0)
      first.show(plain && split && !chosen)
      second.show(plain && split && !chosen && quick === 0)
      span(early, 0, ready, top).show(chosen)
      earlyNote.write(ms(Math.round(ready * 10) / 10)).place(x(ready / 2), top, 0.7).show(chosen)
      if (chosen) span(faster, ready, 8, top)
      else span(faster, 4, 8 - 2 * quick, top).show(quick > 0)
      const later = chosen ? 8 - ready : 4 - 2 * quick
      fasterNote
        .write(ms(Math.round(later * 10) / 10))
        .place(x(chosen ? (ready + 8) / 2 : 6 - quick), top, 0.7)
        .show(chosen ? later > 1.6 : quick > 0)
      ghost.show(quick > 0)
      transfer.place(x(from + 3), low, 0.35).show(plain).tone(c.base, 0.62 * (1 - lit(8, 9.5))).glow(k.on(0, 0) && sweep > 8 && sweep < 14 ? 0.5 : 0)
      const idle = end - compute
      const red = last ? 1 : k(0, 2, 0.62, 0.72)
      span(wait, compute, end, top)
      if (!plain || red < 0.01 || idle < 0.05) wait.show(false)
      else wait.fade(red)
      waitNote.write(ms(idle)).place(x((compute + end) / 2), top, 0.7).fade(plain && idle > 1.95 ? red : 0)
      const more = last ? redo.value : 0
      span(extra, 8, 8 + more, top)
      extraNote.place(x(8 + more / 2), top, 0.7).show(more > 3)

      const travel = k(0, 1, 0.14, 0.4)
      first.glow(bump(k.raw(0, 1, 0, 0.4), 0.3) * 0.8)
      piece.place(x(mix(2.3, 4.6, travel)), mix(top, low, travel), 1).fade(k(0, 1, 0.08, 0.14) * (1 - k(0, 1, 0.42, 0.5)))
      const together = k(0, 2, 0.24, 0.5) * (1 - k(0, 3, 0, 0.1)) * (k.on(0) ? 1 : 0)
      shared.draw(together).show(together > 0.01)
      sharedNote.fade(k(0, 2, 0.48, 0.56) * (1 - k(0, 3, 0, 0.1)) * (k.on(0) ? 1 : 0))
      if (k.on(0, 2)) {
        const both = again > 4 && again < 8 ? 0.7 : 0
        first.glow(again > 0 && again < 4 ? 0.5 : 0)
        second.glow(both)
        transfer.glow(both || (again > 8 && again < 10 ? 0.5 : 0))
      }
      formula.fade(k.on(0) ? k(0, 2, 0.7, 0.8) * (1 - k(0, 3, 0, 0.1)) : 0)
      const path = k(0, 3, 0.1, 0.48)
      critical.draw(path).fade(k.on(0, 3) ? k(0, 3, 0.06, 0.1) : 0)
      if (k.on(0, 3)) kit.focus(0.55 * k(0, 3, 0.05, 0.2), panel, first, transfer, critical, post, endLabel, rowNames, ticks, axis, quick > 0 ? [faster, fasterNote] : [])

      // Step 2. Layers finish one after the other; their gradients leave together, or in groups.
      const finish = k.raw(1, 0, 0.1, 0.5) * 8
      const send = k.raw(1, 0, 0.56, 0.84) * 6
      const cut = k(1, 1, 0.15, 0.7)
      layers.forEach((layer, i) => {
        const done = k.on(1, 0) ? clamp(finish / 2 - i) : 1
        layer.show(layered).tone(c.base, 0.7 * (1 - done)).glow(k.on(1, 0) ? 0.6 * bump(done, 0.3) : 0)
        const fall = k.on(1, 0) ? clamp((finish - 2 * i - 2) / 1.4 + (finish >= 8 ? k.raw(1, 0, 0.5, 0.56) * 2 : 0)) : 1
        drops[i]
          .place(x(mix(2 * i + 1.7, 7.7, fall)), mix(top, low + 0.42 - 0.28 * i, fall * fall), 0.9)
          .show(k.on(1, 0) && done >= 1 && send < 0.1)
      })
      sends.forEach((item, i) => {
        const slide = stagger(cut, i, 4, 0.6)
        item.place(x(mix(8 + S + (i + 0.5) * part, 2 * i + 2 + S + part / 2, slide)), low, 0.35)
        item.fade(!layered ? 0 : k.on(1, 0) ? clamp((send - S - i * part) * 2) : 1).glow(k.on(1, 0) && send > S + i * part && send < S + (i + 1) * part ? 0.6 : 0)
        starts[i].place(x(i ? 2 * i + 2 + S / 2 : mix(8, 2, slide) + S / 2), low, 0.35)
        starts[i].fade(!layered ? 0 : i === 0 ? (k.on(1, 0) ? clamp(send * 3) : 1) : k(1, 1, 0.5 + 0.08 * i, 0.6 + 0.08 * i))
      })
      if (layered) end = mix(14, 10, stagger(cut, 3, 4, 0.6))
      legend.fade(layered ? k(1, 0, 0.56, 0.64) : 0)

      // The CPU launches each kernel, then a recorded graph.
      const clock = k.raw(1, 2, 0.12, 0.82) * 9
      const merge = k(1, 3, 0.12, 0.42)
      const close = k(1, 3, 0.45, 0.8)
      launches.forEach((item, i) => {
        const done = k.on(1, 2) ? clamp(clock / 2 - i) : 1
        item.fade(graph && merge < 0.98 ? clamp(done * 5) : 0).glow(k.on(1, 2) ? 0.5 * bump(done, 0.3) : 0)
        item.place(x(mix(2 * i + 1, 1, merge)), top, 0.35 - 0.02 * i)
      })
      recorded.fade(graph ? k(1, 3, 0.4, 0.5) : 0)
      graphed.fade(graph ? k(1, 3, 0.36, 0.44) : 0).glow(bump(k.raw(1, 3, 0.36, 0.8), 0.25) * 0.6)
      kernels.forEach((item, i) => {
        const at = mix(2 * i + 2, i + 2, close)
        const running = k.on(1, 2) && clock > 2 * i + 2 && clock < 2 * i + 3
        item.place(x(at + 0.5), low, 0.35).fade(!graph ? 0 : k.on(1, 2) ? clamp((clock - 2 * i - 2) * 4) : 1).glow(running ? 0.7 : 0)
        const from = i ? 2 * i + 1 : 0
        const shut = i ? 1 - stagger(close, i - 1, 3, 0.8) : 1
        const until = k.on(1, 2) ? clamp(clock, from, 2 * i + 2) : 2 * i + 2
        span(holes[i], from, from + (until - from) * shut, low)
        if (!graph) holes[i].show(false)
        else if (i && k.beat > 2) holes[i].fade(1 - k(1, 3, 0.4, 0.46))
      })
      idleNote.place(x(1), low, 0.7).fade(!graph ? 0 : k.on(1, 2) ? clamp((clock - 2) * 2) : 1)
      if (graph) {
        end = mix(9, 6, close)
        rowNames[0].write('CPU', c.metal)
        rowNames[1].write('GPU', c.compute)
      } else if (layered) rowNames[0].write(t('Layers', 'Couches'))
      ticks.forEach((label) => label.fade(graph ? 0 : 1))

      // The end of the step, and the hand that sweeps the axis.
      const arrive = k.on(0, 0) ? k(0, 0, 0.78, 0.86) : k.on(1, 0) ? k(1, 0, 0.82, 0.88) : k.on(1, 2) ? k(1, 2, 0.8, 0.86) : 1
      const caption = quick > 0.5 ? t('end: still 10 ms', 'fin : toujours 10 ms') : graph ? t('end', 'fin') : t('end: ', 'fin : ') + ms(Math.round(end * 10) / 10)
      post.place(x(end) + 0.04, mid, 0.35).fade(arrive)
      endLabel.write(caption).place(x(Math.min(end, 13.2)), 4.42, 0.4).fade(arrive)
      const hand = k.on(0, 0) ? sweep : k.on(0, 2) ? again : k.on(1, 0) ? (finish < 8 ? finish : 8 + send) : k.on(1, 2) ? clock : last && k.beat === 0 ? k.raw(2, 0, 0.18, 0.7) * end : 0
      head.place(x(hand), mid, 0.85).show(hand > 0.02 && hand < end - 0.02)

      // Step 3. The budget fills while time passes, then the useful part turns green.
      const pour = k.raw(2, 0, 0.18, 0.7) * end
      const green = k(2, 1, 0.12, 0.6)
      const blush = k(2, 2, 0.15, 0.6)
      grid.show(last)
      for (let row = 0; row < 10; row++)
        for (let col = 0; col < 14; col++) {
          const up = 9 - row
          const seen = clamp(Math.min(pour, end) - col)
          const good = up < 5 && col < 8
          const lost = mix(1, 0.62, clamp(compute - col))
          grid.set(grid.index(col, row), {
            scale: seen > 0.02 ? 0.4 + 0.6 * seen : 0,
            color: good ? c.compute : c.alert,
            amount: good ? stagger(green, col * 5 + up, 40, 0.9) : blush * lost,
          })
        }
      const spent = 200 * end
      const billion = (v) => n(Math.round(v), 0) + t(' billion', ' milliards')
      const told = k(2, 2, 0.05, 0.2)
      speed.place(X0 - 0.22, GY + 0.75 * told, 0.4).fade(k(2, 0, 0.05, 0.15))
      scale.fade(k(2, 0, 0.7, 0.8) * clamp((10.6 - end) * 2))
      const known = k(2, 1, 0.68, 0.7) > 0.5
      const settled = known ? k(2, 1, 0.7, 0.8) : k(2, 0, 0.7, 0.8) * (1 - k(2, 1, 0.6, 0.68))
      result
        .write(
          known ? `MFU${t(':', ' :')} 800 / ${n(Math.round(spent), 0)} = ${n(80000 / spent, 1)}${t('%', ' %')}` : `budget${t(':', ' :')} ${billion(spent)}`,
          known ? c.compute : c.text,
        )
        .fade(settled)
      useful.fade(k(2, 1, 0.5, 0.6))
      counter.fade(k(2, 2, 0.6, 0.7))
      const marks = k(2, 2, 0.55, 0.65)
      slow.fade(marks)
      stalled
        .write(more > 2 ? t('redone', 'refait') : t('copy', 'copie'))
        .place(x(more > 2 ? 8 + more / 2 : (8 + end) / 2), GY - 0.6, 0.6)
        .fade(end - 8 > 1.9 ? marks : 0)
      if (last) kit.focus(0.35 * k(2, 0, 0.72, 0.9) * (1 - k(2, 2, 0, 0.15)), panel, grid, speed, scale, result, useful, ticks, axis, post, endLabel)
    },
  }
}

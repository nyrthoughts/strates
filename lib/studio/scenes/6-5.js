// Failures at scale: one card becomes 10,000 tiles, then a race to a synchronization line, then a board of 600 minutes.
import { BoxGeometry, Color, InstancedMesh, Matrix4, MeshStandardMaterial } from 'three'

// The field has one real tile per GPU. Its tiles never move alone, so the matrices are written once.
const COLS = 125
const ROWS = 80
const PITCH = 0.1

function field() {
  const mesh = new InstancedMesh(
    new BoxGeometry(0.076, 0.022, 0.076),
    new MeshStandardMaterial({ color: '#46e0be', roughness: 0.55 }),
    COLS * ROWS,
  )
  const matrix = new Matrix4()
  const shade = new Color()
  for (let i = 0; i < COLS * ROWS; i++) {
    const col = i % COLS
    const row = Math.floor(i / COLS)
    mesh.setMatrixAt(i, matrix.makeTranslation((col - 62) * PITCH, 0, (row - 40) * PITCH))
    // A small fixed variation of brightness keeps the tiles distinct from far away.
    mesh.setColorAt(i, shade.setScalar(0.62 + 0.38 * (((col * 7 + row * 13) % 10) / 10)))
  }
  mesh.frustumCulled = false
  return mesh
}

export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, stagger, bump, ease } = kit

  // The learner compares four ways to save. Each choice has a weight, so the board blends between them.
  const M = 600
  const choices = [
    { every: 15, pause: 2 },
    { every: 60, pause: 2 },
    { every: 120, pause: 2 },
    { every: 60, pause: 1 },
  ].map((choice, i) => ({
    ...choice,
    weight: kit.smooth(i === 1 ? 1 : 0),
    saves: (M / choice.every) * choice.pause,
    redo: choice.every / 2,
    from: Math.floor(300 / choice.every) * choice.every,
  }))
  const choose = (index) => choices.forEach((choice, i) => choice.weight.to(i === index ? 1 : 0))

  // Step 1. One card, its years, then the whole group and its hours.
  const ground = kit.floor({ w: 14.4, d: 11, at: [0, 0.7] })
  const card = kit.group({ at: [0, 0.1, -0.6] })
  const board = kit.block({ parent: card, at: [0, 0.18, 0], size: [5, 0.36, 3], color: c.base })
  const chip = kit.block({ parent: card, at: [0, 0.5, 0], size: [2.5, 0.3, 1.9], color: c.compute, text: 'GPU', textSize: 0.8 })
  const years = kit.cells({ at: [0, 0.2, 2.2], cols: 12, rows: 1, size: [0.72, 0.3, 0.72], gap: 0.1, color: c.base })
  const age = kit.label({ at: [0, 0.2, 3], anchor: 'top', size: 'l', color: c.value, text: t('100,000 h ≈ 11 years', '100\u202f000 h ≈ 11 ans') })

  const tiles = kit.custom(field(), { at: [0, 0.08, -0.6] })
  const crowd = kit.label({ at: [0, 0.5, -4.7], anchor: 'bottom', size: 'l', color: c.compute, text: t('10,000 GPUs', '10\u202f000 GPU') })
  const spots = [[-2.4, 0.9], [3.7, -2.6], [-4.6, -1.8], [1.1, 1.6], [4.9, 1.1]]
  const pins = spots.map(([x, z]) => kit.block({ at: [x, 0.65, z], size: [0.26, 1.1, 0.26], color: c.alert }))
  const halt = kit.label({ at: [spots[0][0], 1.35, spots[0][1]], anchor: 'bottom', color: c.alert, text: t('1 failure: all stop', '1 panne : tout s’arrête') })

  const span = 40
  const fails = [3, 17, 19, 36]
  const hours = kit.cells({ at: [0, 0.2, 4.4], cols: span, rows: 1, size: [0.26, 0.3, 0.6], gap: 0.05, color: c.base })
  const ends = [0, span].map((h) =>
    kit.label({ at: [(h / span - 0.5) * 12.4 + (h ? 0.15 : -0.15), 0.2, 4.4], anchor: h ? 'left' : 'right', style: 'plain', size: 's', text: `${h} h` }),
  )
  const tally = kit.label({ at: [0, 0.1, 5], anchor: 'top', size: 'l', color: c.value, text: t('10 h × 10,000 GPUs = 100,000 h', '10 h × 10\u202f000 GPU = 100\u202f000 h') })

  // Step 2. Four cards run to the synchronization line. A red bar grows while a card waits there.
  const laneZ = [-2.75, -0.8, 1.15, 3.1]
  const lanes = laneZ.map((z) => kit.block({ at: [0, 0.03, z], size: [12.6, 0.06, 1.7], color: c.deep, shadow: false }))
  const startX = -5.1
  const stopX = 1
  const gateX = 2.25
  const runners = laneZ.map((z, i) =>
    kit.block({ at: [startX, 0.31, z], size: [2.3, 0.5, 1.3], color: c.compute, text: `GPU ${i + 1}`, textSize: 0.7 }),
  )
  const gate = kit.block({ at: [gateX, 0.14, 0.18], size: [0.12, 0.2, 7.9], color: c.text, shadow: false })
  const gateLabel = kit.label({ at: [gateX, 0.95, -3.9], anchor: 'bottom', text: t('synchronization', 'synchronisation') })
  const unit = 0.45
  const waits = laneZ.map((z) => kit.block({ at: [gateX + 0.25, 0.3, z], size: [1, 0.44, 0.7], color: c.alert }))
  const delays = [6, 5, 0, 4]
  const waitLabels = laneZ.map((z, i) =>
    kit.label({ at: [gateX + 0.4 + delays[i] * unit, 0.3, z], anchor: 'left', size: 'l', color: delays[i] ? c.alert : c.text, text: `${delays[i]} s` }),
  )
  const dead = kit.label({ at: [-1, 0.4, laneZ[1]], anchor: 'left', color: c.alert, text: t('stopped', 'en panne') })
  const verdicts = [t('first', 'le premier'), 'straggler'].map((text, i) =>
    kit.label({ at: [stopX - 1.3, 0.4, laneZ[i * 2]], anchor: 'right', color: i ? c.value : c.text, text }),
  )
  const sums = ['2 + 2 = 4', '1 + 6 = 7', '5 + 5 = 10', '3 + 5 = 9'].map((text, i) =>
    kit.token({ at: [gateX + 0.4, 0.6, laneZ[i]], anchor: 'left', size: 'l', text }),
  )
  const errand = kit.token({ at: [gateX + 1.4, 0.6, laneZ[3]], size: 'l', text: '3 + 5' })
  const proof = kit.label({ at: [gateX + 0.4, 0.6, laneZ[0]], anchor: 'left', size: 'l', color: c.compute, text: '3 + 5 = 8' })

  // Step 3. A checkpoint: five pieces leave the training and reach durable storage.
  const wall = kit.wall({ w: 17, h: 10.5, z: -0.5, at: [0, 3] })
  const rowY = [5.3, 4.3, 3.3, 2.3, 1.3]
  const trainer = kit.block({ at: [-4.8, 3.3, 0.1], size: [3.2, 2.2, 0.7], color: c.compute, face: 'front', text: t('step\n1,200', 'pas\n1\u202f200'), textSize: 0.7 })
  const paused = kit.label({ at: [-4.8, 4.6, 0.1], anchor: 'bottom', size: 'l', color: c.alert, text: 'pause' })
  const shelf = kit.block({ at: [4.6, 3.3, -0.25], size: [3.7, 5.4, 0.3], color: c.memory })
  const slots = rowY.map((y) => kit.block({ at: [4.6, y, -0.08], size: [3.2, 0.86, 0.12], color: c.deep, shadow: false }))
  const shelfLabel = kit.label({ at: [4.6, 6.15, -0.1], anchor: 'bottom', color: c.memory, text: t('durable storage', 'stockage durable') })
  const names = [t('weights', 'poids'), t('optimizer', 'optimiseur'), `${t('step', 'pas')} ${n(1200, 0)}`, 'position', t('random', 'aléatoire')]
  const pieces = names.map((text, i) =>
    kit.block({ at: [-0.6, rowY[i], 0.1], size: [3, 0.74, 0.4], color: i ? c.value : c.weight, face: 'front', text, textSize: 0.46 }),
  )
  const status = kit.label({ at: [4.6, 0.45, 0], anchor: 'top', size: 'l', color: c.compute, text: t('5 / 5: usable', '5 / 5 : utilisable') })

  // The board: 10 rows of 60 cells, one cell per minute between two failures.
  const minutes = kit.cells({ at: [0, 4.3, 0], cols: 60, rows: 10, size: [0.17, 0.3, 0.14], gap: 0.03, plane: 'wall', color: c.base })
  const title = kit.label({ at: [0, 6.1, 0], anchor: 'bottom', text: t('600 minutes: 10 rows of 60', '600 minutes : 10 lignes de 60') })
  const crash = kit.block({ at: [0, 4.3, 0.2], size: [0.1, 0.62, 0.3], color: c.text })
  const crashLabel = kit.label({ at: [0, 4.75, 0.3], anchor: 'bottom', size: 's', color: c.alert, text: t('failure', 'panne') })
  const lost = kit.cells({ at: [0, 1.85, 0], cols: 60, rows: 2, size: [0.17, 0.3, 0.14], gap: 0.03, plane: 'wall', color: c.base })
  const sum = kit.label({ at: [0, 1.4, 0], anchor: 'top', text: t('pauses 20 + redo 30 = 50 min out of 600', 'pauses 20 + à refaire 30 = 50 min sur 600') })
  const share = kit.label({ at: [0, 0.45, 0], anchor: 'top', size: 'l', text: `${n(3.33, 2)} % + ${n(5, 2)} % = ${n(8.33, 2)} %` })

  const alone = { on: [card, years, age], yaw: -10, pitch: 42 }
  const group = { on: [[-6.3, 0, -4.7, 6.3, 0.5, 4.8], crowd, ends, tally], yaw: -6, pitch: 46, pad: 0.03 }
  const track = { on: [lanes, gateLabel], yaw: -5, pitch: 50, pad: 0.03 }
  const save = { on: [trainer, shelf, shelfLabel, status, pieces], yaw: -7, pitch: 6, pad: 0.03 }
  const calendar = { on: [minutes, title, sum, share], yaw: 5, pitch: 5, pad: 0.03 }

  const percent = (value) => `${n(value, value % 1 ? 2 : 0)}${t('%', ' %')}`

  return {
    steps: [
      {
        title: t('Add failure rates', 'Additionner les fréquences de panne'),
        beats: [
          {
            shot: alone,
            say: t(
              'Take a card that runs **100,000 hours** on average between two failures, about 11 years. This is its **MTBF**.',
              'Prends une carte qui tourne **100\u202f000 heures** en moyenne entre deux pannes, soit 11 ans. C’est son **MTBF**.',
            ),
          },
          {
            shot: group,
            say: t(
              'A large training run uses **10,000** of them. They advance together: if a single one fails, the whole group stops.',
              'Un grand entraînement en réunit **10\u202f000**. Elles avancent ensemble : si une seule casse, tout le groupe s’arrête.',
            ),
          },
          {
            say: t(
              'In 10 hours, the 10,000 cards add up 100,000 hours of work. The group fails once every **10 hours** on average.',
              'En 10 heures, les 10\u202f000 cartes cumulent 100\u202f000 heures de travail. Le groupe a une panne toutes les **10 heures** en moyenne.',
            ),
          },
          {
            say: t(
              'Here, 4 failures in 40 hours make **0.1 per hour**. It is an average: two failures can come close together.',
              'Ici, 4 pannes en 40 heures font **0,1 par heure**. C’est une moyenne : deux pannes peuvent se suivre de près.',
            ),
          },
        ],
      },
      {
        title: t('Recognize three symptoms', 'Repérer trois symptômes'),
        beats: [
          {
            shot: track,
            say: t(
              '**Hard failure**: GPU 2 stops. The others finish their part, then stay blocked at the synchronization line.',
              '**Arrêt franc** : le GPU 2 s’éteint. Les autres finissent leur part, puis restent bloqués à la synchronisation.',
            ),
          },
          {
            say: t(
              'A **straggler** finishes later than its neighbors. At every synchronization the whole group waits, in red.',
              'Un **straggler**, un retardataire, finit après ses voisins. À chaque synchronisation, tout le groupe l’attend, en rouge.',
            ),
          },
          {
            say: t(
              'GPU 1 waits longest, **6 seconds**, because it finished first. The straggler is GPU 3, which waits 0 seconds.',
              'Le GPU 1 attend le plus, **6 secondes**, car il a fini le premier. Le straggler est le GPU 3, qui attend 0 seconde.',
            ),
          },
          {
            say: t(
              '**Silent corruption**: everyone arrives on time and no alarm rings, yet GPU 4 answers 3 + 5 = **9**.',
              '**Corruption silencieuse** : tous arrivent à l’heure, aucune alarme ne sonne, mais le GPU 4 répond 3 + 5 = **9**.',
            ),
          },
          {
            say: t(
              'To find it, run the same calculation with the same data on another card. GPU 1 finds **8**, so GPU 4 is suspect.',
              'Pour la trouver, on refait le même calcul sur une autre carte. Le GPU 1 trouve **8** : le GPU 4 devient suspect.',
            ),
          },
        ],
      },
      {
        title: t('Save a usable state', 'Sauvegarder un état réutilisable'),
        beats: [
          {
            shot: save,
            say: t(
              'A short pause freezes a **checkpoint**: weights, optimizer, step, position in the data and random states.',
              'Une courte pause fige un **point de reprise** : poids, optimiseur, pas, position dans les données, états aléatoires.',
            ),
          },
          {
            say: t(
              'Training resumes while the copy is written. The checkpoint becomes usable once all **5 pieces** have arrived.',
              'Le calcul repart pendant l’écriture. Le point de reprise devient utilisable quand les **5 fragments** sont arrivés.',
            ),
          },
          {
            shot: calendar,
            say: t(
              'The group runs 10 hours, or 600 minutes, between failures. One save an hour blocks it 10 × 2 = **20 minutes**, or 3.33%.',
              'Entre deux pannes, le groupe a 10 heures, soit 600 minutes. Une sauvegarde par heure le bloque 10 × 2 = **20 minutes**, soit 3,33\u00a0%.',
            ),
          },
          {
            say: t(
              'A failure erases the work done since the last save: from 0 to 60 minutes, so **30 on average**, or 5%.',
              'La panne efface le travail fait depuis la dernière sauvegarde : de 0 à 60 minutes, donc **30 en moyenne**, soit 5\u00a0%.',
            ),
          },
          {
            say: t(
              'Pauses and lost work add up to **50 minutes** out of 600, or 8.33%. That is nearly one row out of ten.',
              'Les pauses et le travail à refaire font **50 minutes** sur 600, soit 8,33\u00a0%. C’est presque une ligne sur dix.',
            ),
          },
        ],
      },
    ],
    explore: [2, 4, 1],
    hint: t(
      'Change the time between saves. Predict which color grows, blue for the pauses or red for the work to redo.',
      'Change le temps entre deux sauvegardes. Prédis quelle couleur grandit : le bleu des pauses ou le rouge du travail à refaire.',
    ),
    buttons: [
      {
        label: t('Save every 15 min', 'Sauvegarde toutes les 15 min'),
        on: () => choices[0].weight.target === 1,
        run() {
          kit.goto(2, 4)
          choose(0)
          kit.say(t('40 pauses of 2 minutes cost 80 minutes. A failure costs only 7.5. Saving too often loses 14.58%.', '40 pauses de 2 minutes coûtent 80 minutes. Une panne n’en coûte que 7,5. Sauvegarder trop souvent fait perdre 14,58\u00a0%.'))
        },
      },
      {
        label: t('Save every 60 min', 'Sauvegarde toutes les 60 min'),
        on: () => choices[1].weight.target === 1,
        run() {
          kit.goto(2, 4)
          choose(1)
          kit.say(t('10 pauses cost 20 minutes and a failure costs 30 on average. The total is 8.33%, the lowest of the three intervals.', '10 pauses coûtent 20 minutes et une panne en coûte 30 en moyenne. Le total vaut 8,33\u00a0%, le plus bas des trois intervalles.'))
        },
      },
      {
        label: t('Save every 120 min', 'Sauvegarde toutes les 120 min'),
        on: () => choices[2].weight.target === 1,
        run() {
          kit.goto(2, 4)
          choose(2)
          kit.say(t('5 pauses cost only 10 minutes, but a failure erases 60 on average. The total is 11.67%.', '5 pauses ne coûtent que 10 minutes, mais une panne en efface 60 en moyenne. Le total vaut 11,67\u00a0%.'))
        },
      },
      {
        label: t('60 min, with a 1 min pause', '60 min, avec une pause de 1 min'),
        on: () => choices[3].weight.target === 1,
        run() {
          kit.goto(2, 4)
          choose(3)
          kit.say(t('Each pause lasts 1 minute instead of 2. The blue part halves and the total is 6.67%.', 'Chaque pause dure 1 minute au lieu de 2. La part bleue est divisée par deux et le total vaut 6,67\u00a0%.'))
        },
      },
    ],
    reset() {
      choices.forEach((choice, i) => choice.weight.set(i === 1 ? 1 : 0))
    },
    update(k) {
      const first = k.step === 0
      const second = k.step === 1
      const third = k.step === 2
      const leave1 = first ? 1 : 1 - k(1, 0, 0, 0.08)
      const enter2 = second ? k(1, 0, 0.02, 0.12) : 0
      const leave2 = k.step < 2 ? 1 : 1 - k(2, 0, 0, 0.08)

      ground.fade(leave2)
      wall.fade(k(2, 0, 0.02, 0.1))

      // Step 1. One tile seen from very close is the card. Stepping back reveals the 9,999 others.
      const lived = k(0, 0, 0.12, 0.78)
      const broken = k(0, 0, 0.8, 0.88) * (1 - k(0, 1, 0, 0.08))
      const swap = k(0, 1, 0.08, 0.16)
      card.fade(first ? 1 - swap : 0)
      chip.tone(c.alert, broken)
      board.tone(c.alert, 0.35 * broken)
      years.fade(first ? 1 - k(0, 1, 0, 0.08) : 0)
      for (let i = 0; i < 12; i++) years.set(i, { color: c.value, amount: clamp(11.42 * lived - i) })
      age
        .write(lived < 0.005 ? '0 h' : `${n(Math.round(100 * lived) * 1000, 0)} h ≈ ${Math.round(11.42 * lived)} ${t('years', 'ans')}`)
        .fade(first ? 1 - k(0, 1, 0, 0.08) : 0)

      const back = k(0, 1, 0.1, 0.6)
      const stop = k.on(0, 1) ? k(0, 1, 0.74, 0.84) : 0
      tiles.size(Math.pow(34, 1 - back)).fade((first ? swap : 0) + (first ? 0 : leave1))
      tiles.tone(c.base, 0.85 * stop)
      crowd.fade((k.since(0, 1) ? k(0, 1, 0.56, 0.64) : 0) * leave1)
      halt.fade(k.on(0, 1) ? k(0, 1, 0.74, 0.82) : 0)

      // Hours. Beat 3 adds up card-hours; beat 4 shows a possible story over 40 hours.
      const strip = (k.since(0, 2) ? k(0, 2, 0.04, 0.12) : 0) * leave1
      const ten = k.raw(0, 2, 0.16, 0.72) * 10
      const later = k.since(0, 3)
      const clock = k.raw(0, 3, 0.14, 0.76) * span
      hours.fade(strip)
      ends.forEach((label) => label.fade(strip))
      for (let h = 0; h < span; h++) {
        const past = later ? clamp(clock - h) : clamp(ten - h)
        const failed = later ? (fails.includes(h) ? past : 0) : h === 9 ? k(0, 2, 0.74, 0.8) : 0
        hours.set(h, {
          color: failed ? c.alert : c.value,
          amount: failed ? 1 : later ? 0.45 * past : past,
          stretch: 1 + 2.4 * failed,
        })
      }
      const counted = fails.filter((h) => clock > h + 0.5).length
      if (later) {
        const word = counted > 1 ? t('failures', 'pannes') : t('failure', 'panne')
        tally.write(
          clock >= span ? t(`4 failures / 40 h = ${n(0.1, 1)} per hour`, `4 pannes / 40 h = ${n(0.1, 1)} par heure`) : `${counted} ${word} / ${Math.floor(clock)} h`,
        )
      } else {
        const h = Math.floor(ten + 0.001)
        tally.write(t(`${h} h × 10,000 GPUs = ${n(h * 10000, 0)} h`, `${h} h × 10\u202f000 GPU = ${n(h * 10000, 0)} h`))
      }
      tally.fade(strip)
      pins.forEach((pin, i) => {
        let up = 0
        if (i === 0) up = k.on(0, 1) ? k(0, 1, 0.67, 0.74) : k.on(0, 2) ? 1 - k(0, 2, 0, 0.08) : 0
        if (i === 1) up = k.on(0, 2) ? k(0, 2, 0.74, 0.82) : later && first ? 1 - k(0, 3, 0, 0.08) : 0
        if (later && first) {
          const order = [2, 3, 0, 4].indexOf(i)
          if (order >= 0) up = Math.max(up, bump(clamp((clock - fails[order]) / 5), 0.25))
        }
        pin.stretch(Math.max(0.01, up)).fade(up > 0.01 ? 1 : 0).glow(0.5 * up)
      })

      // Step 2. Arrival times in seconds; the group leaves the line only when the last card is there.
      const rewind = k.beat === 1 ? k(1, 1, 0, 0.18) : k(1, 3, 0, 0.18)
      const rewindLast = k(1, 3, 0, 0.18)
      const crashT = k.raw(1, 0, 0.16, 0.92) * 13
      const slowT = k.raw(1, 1, 0.2, 0.82) * 12
      const calmT = k.raw(1, 3, 0.2, 0.54) * 7
      const crashEnds = [6, 99, 7, 8]
      const slowEnds = [6, 7, 12, 8]
      const visible = enter2 * leave2 + (third ? leave2 : 0)
      const halted = 3.4
      const place = (i) => {
        const reached = i === 1 ? Math.min(crashT, halted) / 7.4 : Math.min(1, crashT / crashEnds[i])
        if (k.beat === 0) return reached
        if (k.beat === 1) return rewind < 1 ? reached * (1 - rewind) : Math.min(1, slowT / slowEnds[i])
        if (k.beat === 2) return 1
        return rewind < 1 && k.beat === 3 ? 1 - rewind : Math.min(1, calmT / 7)
      }
      const waited = (i) => {
        const stuck = i === 1 ? 0 : Math.max(0, crashT - crashEnds[i])
        if (k.beat === 0) return stuck
        if (k.beat === 1) return rewind < 1 ? stuck * (1 - rewind) : Math.max(0, slowT - slowEnds[i])
        if (k.beat === 2) return 12 - slowEnds[i]
        return k.beat === 3 ? (12 - slowEnds[i]) * (1 - rewind) : 0
      }
      const down = second ? (k.beat === 0 ? clamp((crashT - halted) * 3) : k.beat === 1 ? 1 - rewind : 0) : 0
      const spot = k(1, 2, 0.12, 0.3) * (k.on(1, 2) ? 1 : 0)
      const asking = k.on(1, 4)
      lanes.forEach((lane) => lane.fade(visible))
      gate.fade(visible)
      gateLabel.fade(visible)
      runners.forEach((runner, i) => {
        const at = second ? place(i) : 1
        runner.place(mix(startX, stopX, at), 0.31, laneZ[i]).fade(visible)
        if (i === 1) runner.tone(c.alert, 0.9 * down)
        if (spot && i % 2) runner.dim(0.6 * spot)
        if (i === 2 && second) runner.tone(c.value, k(1, 1, 0.3, 0.45) * (1 - rewindLast))
        if (asking && i === 0) runner.glow(0.8 * bump(k.raw(1, 4, 0.34, 0.7), 0.3))
        if (asking && (i === 1 || i === 2)) runner.dim(0.6 * k(1, 4, 0, 0.12))
        if (asking && i === 3) runner.tone(c.alert, 0.9 * k(1, 4, 0.74, 0.84))
      })
      waits.forEach((bar, i) => {
        const length = second ? waited(i) * unit : 0
        bar.place(gateX + 0.25 + length / 2, 0.3, laneZ[i]).fade(length > 0.02 ? 1 : 0)
        bar.object.scale.x = Math.max(0.01, length)
        if (spot) bar.glow(i === 0 ? 0.7 * bump(k.raw(1, 2, 0.15, 0.7), 0.3) : 0).dim(i ? 0.5 * spot : 0)
      })
      waitLabels.forEach((label, i) => label.fade(k.on(1, 2) ? k(1, 2, 0.12 + 0.06 * i, 0.24 + 0.06 * i) * (i % 2 ? 0.55 : 1) : 0))
      verdicts.forEach((label, i) => label.fade(k.on(1, 2) ? k(1, 2, i ? 0.62 : 0.4, i ? 0.72 : 0.5) : 0))
      dead.fade(k.on(1, 0) ? down : 0)
      const told = k.on(1, 3) || asking
      sums.forEach((token, i) => {
        const shown = told ? k(1, 3, 0.52 + 0.05 * i, 0.6 + 0.05 * i) : 0
        const quiet = asking ? k(1, 4, 0, 0.12) : 0
        token.fade(shown * (i === 0 ? 1 - quiet : i < 3 ? 1 - 0.7 * quiet : 1))
        if (i === 3 && asking) token.write('3 + 5 = 9', c.alert)
      })
      const carry = k(1, 4, 0.12, 0.36)
      errand
        .place(mix(gateX + 1.4, stopX, carry), 0.6 + 1.1 * bump(carry, 0.5), mix(laneZ[3], laneZ[0], carry))
        .fade(asking ? k(1, 4, 0.1, 0.14) * (1 - k(1, 4, 0.36, 0.42)) : 0)
      proof.fade(asking ? k(1, 4, 0.6, 0.68) : 0)

      // Step 3. The pause freezes five pieces, then they are written while training goes on.
      const saving = third && k.beat < 2
      const gone = k(2, 2, 0, 0.08)
      const desk = third ? k(2, 0, 0.04, 0.12) * (1 - gone) : 0
      const still = k(2, 0, 0.2, 0.26) * (1 - k(2, 1, 0.06, 0.12))
      const stepNow = 1196 + Math.floor(4 * k.raw(2, 0, 0, 0.2)) + Math.floor(12 * k.raw(2, 1, 0.12, 0.95))
      trainer.write(`${t('step', 'pas')}\n${n(stepNow, 0)}`).fade(desk).dim(0.5 * still).glow(saving && !still ? 0.15 : 0)
      paused.fade(desk * still)
      shelf.fade(desk).dim(0.35)
      slots.forEach((slot) => slot.fade(desk))
      shelfLabel.fade(desk)
      let landed = 0
      pieces.forEach((piece, i) => {
        const out = k(2, 0, 0.28 + 0.1 * i, 0.42 + 0.1 * i)
        const go = k(2, 1, 0.14 + 0.13 * i, 0.3 + 0.13 * i)
        if (go > 0.98) landed++
        piece
          .place(mix(mix(-4.8, -0.6, out), 4.6, go), mix(3.3, rowY[i], out), mix(0.1, 0.02, go) + 0.5 * bump(go, 0.4))
          .size(mix(0.85, 1, out))
          .fade(out > 0.01 ? desk : 0)
          .tone(c.memory, 0.85 * go)
      })
      const full = landed === 5
      status
        .write(full ? t('5 / 5: usable', '5 / 5 : utilisable') : t(`${landed} / 5: not usable`, `${landed} / 5 : inutilisable`), full ? c.compute : c.alert)
        .fade(k.since(2, 1) ? k(2, 1, 0.1, 0.16) * desk : 0)

      // The board of 600 minutes. Blue: pauses to save. Red: work erased by the failure.
      const shown = third ? k(2, 2, 0.06, 0.14) : 0
      const passed = k.raw(2, 2, 0.16, 0.76) * M
      const roam = k.on(2, 3) ? k.raw(2, 3, 0.12, 0.74) : 1
      const since = !k.since(2, 3) ? 0 : roam < 0.65 ? 60 * ease(roam / 0.65) : 60 - 30 * ease((roam - 0.65) / 0.35)
      const hit = k.since(2, 3) ? k(2, 3, 0.06, 0.12) : 0
      minutes.fade(shown)
      title.fade(shown)
      for (let m = 0; m < M; m++) {
        let blue = 0
        let red = 0
        for (const choice of choices) {
          const w = choice.weight.value
          if (w < 0.002) continue
          if (m % choice.every >= choice.every - choice.pause) blue += w
          const length = choice.redo === 30 ? since : choice.redo
          red += w * hit * clamp(choice.from + length - m) * (m >= choice.from ? 1 : 0)
        }
        const done = clamp(passed - m)
        const lit = Math.max(blue, red)
        minutes.set(m, {
          color: red > blue ? c.alert : blue > 0.02 ? c.memory : c.compute,
          amount: done * (lit > 0.02 ? Math.max(lit, 0.4) : 0.4),
          offset: [0, 0, 0.12 * lit * done],
        })
      }

      const S = choices.reduce((total, o) => total + o.weight.value * o.saves, 0)
      const R = choices.reduce((total, o) => total + o.weight.value * o.redo, 0)
      const paid = k.on(2, 2) ? Math.floor(passed / 60 + 1e-6) * 2 : S
      const erased = k.on(2, 3) ? Math.round(since) : R
      const total = k.on(2, 4) ? k(2, 4, 0.62, 0.72) : 0
      const minute = (value) => n(value, Math.abs(value - Math.round(value)) > 0.05 ? 1 : 0)
      const of = (value) => percent(Math.round((10000 * value) / M) / 100)

      const x60 = (m) => ((m % 60) - 29.5) * 0.2
      crash.place(x60(300 + since - 0.5), 4.3 - 0.165, 0.25).fade(k.on(2, 3) ? hit : 0)
      crashLabel.place(clamp(x60(300 + since - 0.5), -4.8, 4.8), 4.55, 0.4).fade(k.on(2, 3) ? hit : 0)

      // Copies of the lost minutes line up below, at the scale of the board.
      const gather = k.on(2, 4) ? k(2, 4, 0.12, 0.62) : 0
      lost.show(gather > 0)
      for (let q = 0; q < 120; q++) {
        const isSave = q < Math.round(S)
        const fill = clamp(S + R - q)
        const g = stagger(gather, Math.min(q, 50), 51, 0.85)
        const source = isSave ? (Math.floor(q / 2) + 1) * 60 - 2 + (q % 2) : 300 + q - Math.round(S)
        const home = [((q % 60) - 29.5) * 0.2, 1.85 + (0.5 - Math.floor(q / 60)) * 0.33]
        const from = [x60(source), 4.3 + (4.5 - Math.floor(source / 60)) * 0.33]
        lost.set(q, {
          color: isSave ? c.memory : c.alert,
          amount: 1,
          scale: fill > 0.02 && g > 0.001 ? Math.max(0.3, fill) : 0,
          offset: g < 1 ? [(from[0] - home[0]) * (1 - g), (from[1] - home[1]) * (1 - g), 0.5 * bump(g, 0.5) + 0.14 * (1 - g)] : [0, 0, 0],
        })
      }

      const terms = [[`pauses ${minute(paid)}`, c.memory]]
      const parts = [[of(paid), c.memory]]
      if (k.since(2, 3)) {
        terms.push(' + ', [`${t('redo', 'à refaire')} ${minute(erased)}`, c.alert])
        parts.push(' + ', [of(erased), c.alert])
      }
      terms.push(total > 0.5 ? ` = ${minute(S + R)} min ${t('out of', 'sur')} 600` : ' min')
      if (total > 0.5) parts.push(` = ${of(S + R)}`)
      sum.write(terms).fade(third ? k(2, 2, 0.2, 0.26) : 0)
      share.write(parts).fade(third ? k(2, 2, 0.76, 0.84) : 0)
    },
  }
}

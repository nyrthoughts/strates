// Roofline. A belt delivers 12 GB in 6 ms to a chip that needs 2 ms of work, then the same limit becomes a roof.
import { BoxGeometry, Color, Mesh, MeshStandardMaterial } from 'three'

export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, stagger, bump } = kit
  // The learner changes the program (work per byte), the peak of the chip or its memory bandwidth.
  const program = kit.smooth(400)
  const peakGain = kit.smooth(1)
  const bandGain = kit.smooth(1)
  const PEAK = 990
  const SHEET = 1979
  const BAND = 3.35
  // A setting counts as reached once the difference is too small to read.
  const reached = (s) => (Math.abs(s.value - s.target) < 0.004 * s.target ? s.target : s.value)
  const perByte = t('FLOP/B', 'FLOP/o')
  const ours = t('program', 'programme')

  const wall = kit.wall({ w: 13.6, h: 7.8, at: [0, 0.1] })

  // ---- Step 1. A belt between the memory and the chip, and the record of both durations below it. ----
  const plant = kit.group()
  const rackX = -5.2
  kit.block({ parent: plant, at: [rackX, 1.95, 0.2], size: [2.1, 2.75, 0.4], color: c.memory })
  kit.block({ parent: plant, at: [rackX, 1.95, 0.42], size: [1.86, 2.5, 0.08], color: c.deep })
  const crates = kit.cells({ parent: plant, at: [rackX, 1.95, 0.72], cols: 3, rows: 4, plane: 'wall', size: [0.5, 0.5, 0.5], gap: 0.1, color: c.value })
  // Reading makes a copy: the originals stay in the memory, hidden inside the boxes until these leave.
  const stored = kit.cells({ parent: plant, at: [rackX, 1.95, 0.7], cols: 3, rows: 4, plane: 'wall', size: [0.44, 0.44, 0.44], gap: 0.16, color: c.memory })
  const rackLabel = kit.label({ parent: plant, at: [-6.3, 3.62, 0.4], anchor: 'left', color: c.memory, text: t('memory: 12 GB', 'mémoire : 12 Go') })
  const beltY = 1.02
  const belt = kit.block({ parent: plant, at: [-0.05, beltY - 0.1, 0.95], size: [7.9, 0.2, 0.9], color: c.base })
  Array.from({ length: 7 }, (_, i) =>
    kit.block({ parent: plant, at: [-3.65 + i * 1.2, beltY - 0.37, 0.95], size: [0.34, 0.8, 0.34], round: true, color: c.metal, turn: [Math.PI / 2, 0, 0], shadow: false }),
  )
  const slats = kit.cells({ parent: plant, at: [-0.05, beltY + 0.012, 0.95], cols: 13, rows: 1, size: [0.05, 0.03, 0.86], gap: 0.55, color: c.deep })
  const chipX = 5.2
  const chip = kit.block({ parent: plant, at: [chipX, 1.95, 0.4], size: [2.1, 2.75, 0.8], color: c.deep })
  const lanes = kit.cells({ parent: plant, at: [chipX, 1.95, 0.86], cols: 6, rows: 8, plane: 'wall', size: [0.24, 0.24, 0.14], gap: 0.07, color: c.base })
  const chipLabel = kit.label({ parent: plant, at: [6.3, 3.62, 0.4], anchor: 'right', color: c.compute, text: t('GPU: 600 billion operations', 'GPU : 600 milliards d’opérations') })
  const beltRate = kit.label({ parent: plant, at: [-1.6, 2.12, 0.95], anchor: 'bottom', text: t('2,000 GB/s', '2 000 Go/s') })
  const chipRate = kit.label({ parent: plant, at: [3.95, 2.35, 0.95], anchor: 'right', text: '300 TFLOP/s' })

  // Time runs from left to right, 1.25 units per millisecond.
  const ms = (v) => -4.6 + v * 1.25
  const rowY = [-1.05, -1.95]
  const record = kit.group()
  const rails = rowY.map((y) => kit.block({ parent: record, at: [ms(4), y, 0.04], size: [10, 0.72, 0.08], color: c.deep }))
  const rowLabels = [t('Transfer', 'Transfert'), t('Compute', 'Calcul')].map((text, i) =>
    kit.label({ parent: record, at: [ms(0) - 0.15, rowY[i], 0.2], anchor: 'right', style: 'plain', color: i ? c.compute : c.memory, text }),
  )
  const asked = rowY.map((y) => kit.label({ parent: record, at: [ms(0) + 0.12, y, 0.3], anchor: 'left', text: '? ms' }))
  const slot = 0.5 * 1.25
  const arrivals = kit.cells({ parent: record, at: [ms(3), rowY[0], 0.24], cols: 12, rows: 1, plane: 'wall', size: [slot - 0.06, 0.56, 0.32], gap: 0.06, color: c.memory })
  const work = slot / 3
  const slices = kit.cells({ parent: record, at: [ms(7), rowY[1], 0.24], cols: 12, rows: 1, plane: 'wall', size: [work - 0.03, 0.56, 0.32], gap: 0.03, color: c.compute })
  const idle = kit.cells({ parent: record, at: [ms(3) - work / 2, rowY[1], 0.16], cols: 12, rows: 1, plane: 'wall', size: [slot - work - 0.05, 0.56, 0.16], gap: work + 0.05, color: c.alert })
  const took = kit.label({ parent: record, at: [ms(6) + 0.12, rowY[0], 0.4], anchor: 'left', text: '6 ms' })
  const worked = kit.label({ parent: record, at: [ms(7), rowY[1] - 0.45, 0.3], anchor: 'top', text: '2 ms' })
  const waited = kit.label({ parent: record, at: [ms(3), rowY[1] - 0.45, 0.3], anchor: 'top', color: c.alert, text: t('the chip waits 4 ms', 'la puce attend 4 ms') })
  const finish = kit.block({ parent: record, at: [ms(8), -1.5, 0.3], size: [0.07, 1.9, 0.5], color: c.text })
  const total = kit.label({ parent: record, at: [ms(8), -0.5, 0.4], anchor: 'bottom', style: 'solid', size: 'l', text: '6 + 2 = 8 ms' })

  // ---- Step 2. 600 operations shared between 12 bytes, then the speed they allow. ----
  const share = kit.group()
  const X = (i) => -3.55 + i * 0.8
  const bytes = kit.cells({ parent: share, at: [X(5.5), 2.95, 0.4], cols: 12, rows: 1, plane: 'wall', size: [0.6, 0.6, 0.6], gap: 0.2, color: c.value })
  const pitch = 0.142
  const ops = kit.cells({ parent: share, at: [X(5.5), -0.75, 0.25], cols: 30, rows: 20, plane: 'wall', size: [0.112, 0.112, 0.2], gap: 0.03, radius: 0.02, color: c.compute })
  const bytesLabel = kit.label({ parent: share, at: [-4.15, 2.95, 0.4], anchor: 'right', style: 'plain', color: c.value, text: t('12 billion\nbytes', '12 milliards\nd’octets') })
  const opsLabel = kit.label({ parent: share, at: [-4.15, 1.5, 0.4], anchor: 'right', style: 'plain', color: c.compute, text: t('600 billion\noperations', '600 milliards\nd’opérations') })
  const ratio = kit.label({ parent: share, at: [X(5.5), 0.45, 0.4], anchor: 'top', size: 'l', text: [`600 ÷ 12 = `, [`50 ${perByte}`, c.compute]] })
  const each = kit.label({ parent: share, at: [X(0) - 0.45, 0.45, 0.6], anchor: 'top', color: c.compute, text: t('50 per byte', '50 par octet') })
  const barX = -4.1
  const third = 3.3
  const barY = -1.85
  const speedLabel = kit.label({ parent: share, at: [-4.25, barY, 0.4], anchor: 'right', style: 'plain', text: t('Speed', 'Vitesse') })
  const barRail = kit.block({ parent: share, at: [barX + third * 1.5, barY, 0.04], size: [third * 3 + 0.12, 1.02, 0.08], color: c.deep })
  const used = kit.group({ parent: share, at: [barX, barY, 0.3] })
  const usedBar = kit.block({ parent: used, at: [third / 2, 0, 0], size: [third - 0.04, 0.86, 0.5], color: c.compute, face: 'front', text: '100 TFLOP/s', textSize: 0.38 })
  const lost = kit.group({ parent: share, at: [barX + third, barY, 0.2] })
  const lostBar = kit.block({ parent: lost, at: [third, 0, 0], size: [third * 2 - 0.04, 0.86, 0.3], color: c.alert, face: 'front', text: t('waiting for data', 'en attente de données'), textSize: 0.38 })
  const product = kit.label({ parent: share, at: [barX + third / 2, barY - 0.62, 0.5], anchor: 'top', size: 's', text: `2 000 × 50` })
  const top300 = kit.label({ parent: share, at: [barX + third * 3, barY - 0.85, 0.5], anchor: 'right', text: t('peak: 300 TFLOP/s', 'pic : 300 TFLOP/s') })
  const flow = kit.token({ parent: share, at: [X(1.5), 2.2, 0.9], text: t('2,000 GB/s', '2 000 Go/s') })

  // ---- Step 3. The two limits drawn as a roof. A program is a column that grows until it touches it. ----
  const house = kit.group({ at: [-4.7, -2.75, 0] })
  const xs = 10.4 / 700
  const ys = 5.4 / 2000
  kit.block({ parent: house, at: [5.3, -0.07, 0.6], size: [10.9, 0.14, 1.2], color: c.base, rough: 0.95 })
  kit.path([[0, 0, 0.1], [0, 5.75, 0.1]], { parent: house, color: c.muted, width: 0.03, arrow: true })
  const xName = kit.label({ parent: house, at: [10.1, -0.24, 1.2], anchor: 'top', style: 'plain', size: 's', color: c.muted, text: t('work per byte →', 'travail par octet →') })
  const yName = kit.label({ parent: house, at: [0.18, 5.7, 0.1], anchor: 'left', style: 'plain', size: 's', color: c.muted, text: t('speed (TFLOP/s)', 'vitesse (TFLOP/s)') })
  // A box that update() stretches to the length it needs.
  const bar = (color, size, z) =>
    kit.custom(
      new Mesh(new BoxGeometry(...size), new MeshStandardMaterial({ color, roughness: 0.46, metalness: 0.05, envMapIntensity: 0.5 })),
      { parent: house, at: [0, 0, z] },
    )
  const beam = (color, deep = 0.84) => bar(color, [1, 0.2, deep], deep / 2)
  // The ground takes the color of the limit above it: blue under the memory, green under the chip.
  const zones = [c.memory, c.compute].map((color) => bar(color, [1, 0.03, 1.14], 0.6))
  const lay = (item, x0, x1) => {
    item.place(((x0 + x1) / 2) * xs, 0.012, 0.6).tone(c.base, 0.45)
    item.object.scale.x = Math.max((x1 - x0) * xs, 0.001)
    return item
  }
  const slope = beam(c.memory)
  const plateau = beam(c.compute)
  const ghostSlope = beam(c.memory, 0.5)
  const ghostPlateau = beam(c.compute, 0.5)
  // Stretch a beam between two points, above the line that joins them.
  const span = (item, [x0, y0], [x1, y1]) => {
    const length = Math.hypot(x1 - x0, y1 - y0)
    const angle = Math.atan2(y1 - y0, x1 - x0)
    item.place((x0 + x1) / 2 - 0.1 * Math.sin(angle), (y0 + y1) / 2 + 0.1 * Math.cos(angle), item.rest.position.z).turn(0, 0, angle)
    item.object.scale.x = Math.max(length, 0.001)
    return item
  }
  // What the brochure promises above the real roof.
  const promised = bar(c.alert, [0.54, 1, 0.7], 0.55)
  const promise = kit.label({ parent: house, at: [400 * xs, 1340 * ys + 0.14, 0.8], anchor: 'bottom', color: c.alert, text: t('1,340 promised', '1 340 promis') })
  const plumb = bar(c.text, [0.035, 1, 0.035], 0.62)
  const tall = 5.4
  const column = kit.block({ parent: house, at: [400 * xs, tall / 2, 0.55], size: [0.54, tall, 0.7], color: c.value })
  const reach = kit.token({ parent: house, at: [400 * xs, 1.3, 1], anchor: 'left', size: 'l', text: '990 TFLOP/s' })
  const foot = kit.label({ parent: house, at: [400 * xs, -0.2, 1.2], anchor: 'top', color: c.value, text: `${ours}\n400 ${perByte}` })
  const slopeLabel = kit.label({ parent: house, at: [130 * xs, 1.75, 0.5], anchor: 'right', color: c.memory, text: t('memory\n3.35 TB/s', 'mémoire\n3,35 To/s') })
  const peakLabel = kit.label({ parent: house, at: [655 * xs, 990 * ys + 0.28, 0.5], anchor: 'bottom', color: c.compute, text: t('peak: 990', 'calcul : 990') })
  const ridge = kit.ball({ parent: house, at: [295.5 * xs, 990 * ys + 0.1, 0.6], r: 0.15, color: c.text, shadow: false })
  const ridgeLabel = kit.label({ parent: house, at: [295.5 * xs - 0.5, 990 * ys + 0.12, 0.6], anchor: 'right', text: t('ridge: 295.5\n= 990 ÷ 3.35', 'coude : 295,5\n= 990 ÷ 3,35') })
  const ghostLabel = kit.label({ parent: house, at: [655 * xs, SHEET * ys + 0.28, 0.5], anchor: 'bottom', color: c.compute, text: t('brochure: 1,979', 'fiche : 1 979') })
  const ghostRidge = kit.label({ parent: house, at: [590.7 * xs - 0.5, SHEET * ys + 0.12, 0.6], anchor: 'right', text: t('ridge: 590.7', 'coude : 590,7') })
  const weights = kit.cells({ parent: house, at: [1.8, 4.75, 0.25], cols: 8, rows: 2, plane: 'wall', size: [0.3, 0.3, 0.3], gap: 0.07, color: c.weight })
  const weightsLabel = kit.label({ parent: house, at: [1.8, 4.27, 0.3], anchor: 'top', size: 's', color: c.weight, text: t('2 weights out of 4 are zero', '2 poids sur 4 sont nuls') })

  const factory = { on: [plant, record], yaw: -9, pitch: 9, pad: 0.03 }
  const sharing = { on: [share], yaw: 6, pitch: 7, pad: 0.03 }
  const corner = { on: [[-4.95, -3.5, 0, -1.35, -0.9, 1.2]], yaw: -14, pitch: 9 }
  // The box keeps room for the name of the program when it stands on the left, where the ground is closer.
  const roof = { on: [house, [-4.4, -3.72, 1.2, -3, -3.4, 1.2]], yaw: -14, pitch: 9, pad: 0.03 }

  return {
    steps: [
      {
        title: t('Two timers', 'Deux chronomètres'),
        beats: [
          {
            shot: factory,
            say: t(
              'The program makes two demands: read **12 GB** from memory, then do **600 billion operations** with them.',
              'Le programme demande deux choses : lire **12 Go** dans la mémoire, puis en tirer **600 milliards d’opérations**.',
            ),
          },
          {
            say: t(
              'The memory delivers 2,000 GB per second. Copying the 12 GB to the chip takes **6 ms**.',
              `La mémoire livre ${n(2000)} Go par seconde. Copier les 12 Go vers la puce prend **6 ms**.`,
            ),
          },
          {
            say: t(
              'The chip does 300 trillion operations per second, 300 TFLOP/s. Its work takes **2 ms**. In all, 6 + 2 = 8 ms.',
              `La puce fait ${n(300000)} milliards d’opérations par seconde, 300 TFLOP/s. Ses calculs prennent **2 ms**. En tout, 6 + 2 = 8 ms.`,
            ),
          },
          {
            say: t(
              'Now it computes each box as it arrives. The total falls to **6 ms**, the longer of the two times, and the chip often waits.',
              'Elle calcule maintenant chaque boîte dès son arrivée. Le total tombe à **6 ms**, le plus long des deux temps, et la puce attend souvent.',
            ),
          },
        ],
      },
      {
        title: t('Work per byte', 'Le travail par octet'),
        beats: [
          {
            shot: sharing,
            say: t(
              'Share the operations between the bytes: 50 for each byte, or 50 FLOP/B. This ratio is the **arithmetic intensity**.',
              'Partage les opérations entre les octets : 50 par octet, ou 50 FLOP/o. Ce rapport est l’**intensité arithmétique**.',
            ),
          },
          {
            say: t(
              '2,000 GB arrive every second. With 50 operations per byte, they allow **100 TFLOP/s**.',
              `Chaque seconde, ${n(2000)} Go arrivent. Avec 50 opérations par octet, ils permettent **100 TFLOP/s**.`,
            ),
          },
          {
            say: t(
              'The chip could do 300. Two thirds of its power waits for data: the program is **memory-bound**, limited by memory.',
              'La puce pourrait en faire 300. Les deux tiers de sa puissance attendent : le programme est **memory-bound**, limité par la mémoire.',
            ),
          },
        ],
      },
      {
        title: t('The roof over every program', 'Le toit de tous les programmes'),
        beats: [
          {
            shot: corner,
            say: t(
              'On a real H100, memory delivers 3.35 TB/s. At 50 FLOP/B, our program can reach 50 × 3.35 = **167.5 TFLOP/s**.',
              'Sur un vrai H100, la mémoire livre 3,35 To/s. À 50 FLOP/o, notre programme peut atteindre 50 × 3,35 = **167,5 TFLOP/s**.',
            ),
          },
          {
            shot: roof,
            say: t(
              'Give each byte more work and the limit rises in proportion. This slope belongs to the **memory**.',
              'Donne plus de travail à chaque octet : la limite monte d’autant. Cette pente vient de la **mémoire**.',
            ),
          },
          {
            say: t(
              'At 295.5 FLOP/B the chip reaches its peak, 990 TFLOP/s. Past this **ridge point**, a program is **compute-bound**, limited by compute.',
              'À 295,5 FLOP/o, la puce atteint son pic, 990 TFLOP/s. Après ce **coude**, un programme est **compute-bound**, limité par le calcul.',
            ),
          },
          {
            say: t(
              'The brochure says **1,979**, on one condition: 2 weights out of 4 must be zero. The ridge then moves to 590.7.',
              `La fiche annonce **${n(1979)}**, à une condition : 2 poids sur 4 doivent être nuls. Le coude passe alors à 590,7.`,
            ),
          },
          {
            say: t(
              'Ordinary weights bring the roof back to 990. The brochure promised 1,340 and blamed memory: **compute** is the limit.',
              `Avec des poids ordinaires, le toit retombe à 990. La fiche promettait ${n(1340)} et accusait la mémoire : c’est le **calcul** qui limite.`,
            ),
          },
        ],
      },
    ],
    explore: [2, 2, 1],
    hint: t(
      'Choose a program, then double the peak or the memory speed. Which upgrade helps which program?',
      'Choisis un programme, puis double le pic ou le débit de la mémoire. Quel achat aide quel programme ?',
    ),
    buttons: [
      ...[100, 400].map((value) => ({
        label: t('Program: ', 'Programme : ') + `${value} ${perByte}`,
        on: () => program.target === value,
        run() {
          kit.goto(2, 2)
          program.to(value)
          kit.say(explain())
        },
      })),
      {
        label: t('Double peak compute', 'Doubler le pic de calcul'),
        on: () => peakGain.target === 2,
        run() {
          kit.goto(2, 2)
          peakGain.to(3 - peakGain.target)
          kit.say(explain())
        },
      },
      {
        label: t('Double memory bandwidth', 'Doubler le débit mémoire'),
        on: () => bandGain.target === 2,
        run() {
          kit.goto(2, 2)
          bandGain.to(3 - bandGain.target)
          kit.say(explain())
        },
      },
    ],
    reset() {
      program.set(400)
      peakGain.set(1)
      bandGain.set(1)
    },
    update(k) {
      factoryAt(k)
      sharingAt(k)
      roofAt(k)
    },
  }

  function explain() {
    const i = program.target
    const peak = PEAK * peakGain.target
    const fed = i * BAND * bandGain.target
    const memory = `${i} × ${n(BAND * bandGain.target)} = ${n(fed)}`
    return fed < peak
      ? t(
          `Memory allows ${memory} TFLOP/s, less than the peak of ${n(peak)}. Memory sets the speed.`,
          `La mémoire permet ${memory} TFLOP/s, moins que le pic de ${n(peak)}. La mémoire fixe la vitesse.`,
        )
      : t(
          `Memory allows ${memory} TFLOP/s, more than the peak. The chip stops at ${n(peak)}: compute sets the speed.`,
          `La mémoire permet ${memory} TFLOP/s, plus que le pic. La puce s’arrête à ${n(peak)} : le calcul fixe la vitesse.`,
        )
  }

  function factoryAt(k) {
    const shown = 1 - k(1, 0, 0, 0.07)
    plant.fade(shown)
    record.fade(shown)
    if (!shown) return
    // Copies leave the rack, ride the belt and enter the chip. One lands every half millisecond.
    // They ride once alone, then a second time while the chip computes.
    const again = k.since(0, 3)
    const time = again ? mix(-3, 12.6, k.raw(0, 3, 0.1, 0.76)) : mix(-3, 12.6, k.raw(0, 1, 0.12, 0.88))
    const ready = again ? mix(0.84, 1, k(0, 3, 0, 0.08)) : 1
    const landed = (i) => kit.ease((time - i - 0.75) / 0.25)
    for (let i = 0; i < 12; i++) {
      const home = crates.home(i)
      const ride = clamp((time - (i - 3)) / 4)
      const out = clamp(ride / 0.3)
      const along = clamp((ride - 0.3) / 0.7)
      const goal = [mix(-3.7, 4.2, along), beltY + 0.27, 0.95]
      const e = kit.ease(out)
      // The answer to the first beat: count the twelve boxes.
      const seen = bump(clamp((k.raw(0, 0, 0.12, 0.42) * 14 - i) / 2.4), 0.4)
      crates.set(i, {
        offset: goal.map((v, axis) => (v - home.getComponent(axis)) * e + (axis === 2 ? 0.7 * bump(out, 0.5) : 0)),
        scale: ready * (1 - clamp((along - 0.93) / 0.07)),
        color: '#ffffff',
        amount: 0.55 * seen,
      })
      stored.set(i, { color: c.deep, amount: 0.45 })
      // The first ride draws the row. The second one lights it again, box by box.
      arrivals.set(i, again ? { color: c.deep, amount: 0.7 * k(0, 3, 0, 0.1) * (1 - landed(i)) } : { scale: landed(i) })
    }
    const riding = k.on(0, 1) || k.on(0, 3) ? time : -3
    for (let i = 0; i < 13; i++) slats.set(i, { offset: [(((riding + 3) * 2.8) % 1) * 0.6 - 0.3, 0, 0] })

    // Two demands, two timers that nobody has started yet.
    rackLabel.fade(k(0, 0, 0.08, 0.2))
    chipLabel.fade(k(0, 0, 0.48, 0.6))
    beltRate.fade(k(0, 1, 0.02, 0.12))
    chipRate.fade(k(0, 2, 0.02, 0.12))
    rowLabels[0].fade(k(0, 0, 0.34, 0.46))
    rowLabels[1].fade(k(0, 0, 0.74, 0.86))
    asked[0].fade(k(0, 0, 0.34, 0.46) * (1 - k(0, 1, 0.12, 0.22)))
    asked[1].fade(k(0, 0, 0.74, 0.86) * (1 - k(0, 2, 0.04, 0.14)))
    took.fade(k(0, 1, 0.84, 0.92) * (1 - k(0, 3, 0.66, 0.72)))

    // The work alone: twelve slices of a sixth of a millisecond, first after the transfer, then inside it.
    const made = k.raw(0, 2, 0.2, 0.7) * 12
    let crunch = 0
    for (let i = 0; i < 12; i++) {
      const go = again ? kit.ease((time - (i - 0.7)) / 1.6) : 0
      const from = slices.homes[i].x + ms(7)
      const to = ms(0.5 * (i + 1)) - work / 2
      slices.set(i, { scale: kit.ease(made - i), offset: [(to - from) * go, 0.5 * bump(go, 0.5), 0.25 * bump(go, 0.5)] })
      if (again) crunch = Math.max(crunch, bump(clamp((time - i - 0.55) / 0.65), 0.45))
      idle.set(i, { scale: again ? kit.ease((time - i) / 0.65) : 0 })
    }
    // On the chip, amber numbers have arrived and green ones are being used. Four lanes hold one box.
    const ask = k.raw(0, 0, 0.5, 0.9)
    const waiting = again ? k(0, 3, 0.14, 0.24) * (1 - k(0, 3, 0.74, 0.82)) : 0
    for (let i = 0; i < 48; i++) {
      const col = i % 6
      const box = Math.floor((col * 8 + 7 - Math.floor(i / 6)) / 4)
      if (again) lanes.set(i, { color: blend(c.alert, c.compute, crunch), amount: waiting * mix(0.3, 1, crunch) })
      else if (k.beat < 1 && k.step === 0) lanes.set(i, { color: c.compute, amount: bump(clamp(ask * 1.6 - col * 0.1), 0.4) })
      else {
        const used = clamp(made - box)
        lanes.set(i, { color: blend(c.value, c.compute, clamp(used * 3)), amount: landed(box) * (1 - 0.85 * kit.ease((made - box - 1.2) / 1.5)) })
      }
    }
    lanes.glow(0.6 * crunch * waiting)
    worked.fade(k(0, 2, 0.66, 0.76) * (1 - k(0, 3, 0.02, 0.1)))
    waited.fade(k(0, 3, 0.82, 0.9))
    const end = mix(8, 6, k(0, 3, 0.74, 0.84))
    const flag = k(0, 2, 0.72, 0.84)
    const settled = k(0, 3, 0.8, 0.86)
    finish.place(ms(end), -1.5, 0.3).tone(c.compute, settled).fade(flag)
    total
      .place(ms(end), -0.5, 0.4)
      .write(end === 8 ? '6 + 2 = 8 ms' : `${n(end, 1)} ms`, settled > 0.5 ? c.compute : c.value)
      .fade(flag)
    // While the chip works alone, the belt steps back.
    if (k.step === 0) kit.focus(0.55 * k(0, 2, 0, 0.12) * (1 - k(0, 3, 0, 0.08)), wall, record, chip, lanes, chipLabel, chipRate)
  }

  function blend(from, to, u) {
    return new Color(from).lerp(new Color(to), clamp(u))
  }

  function sharingAt(k) {
    const shown = k(1, 0, 0.06, 0.15) * (1 - k(2, 0, 0, 0.07))
    share.fade(shown)
    if (!shown) return
    // Twelve groups of fifty leave the pile, one under each byte.
    const deal = k.raw(1, 0, 0.18, 0.62)
    // One byte and its fifty operations stand out before the sum.
    const alone = k(1, 0, 0.62, 0.7) * (1 - k(1, 1, 0, 0.1))
    const pulse = k.raw(1, 1, 0.1, 0.4)
    for (let g = 0; g < 12; g++) {
      const go = stagger(deal, g, 12, 0.72)
      const tile = [g % 6, Math.floor(g / 6)]
      for (let j = 0; j < 50; j++) {
        const col = j % 5
        const row = Math.floor(j / 5)
        const i = ops.index(tile[0] * 5 + col, tile[1] * 10 + row)
        const home = ops.homes[i]
        const goal = [X(g) + (col - 2) * pitch - X(5.5), 1.5 + 0.75 + (4.5 - row) * pitch]
        ops.set(i, {
          offset: [(goal[0] - home.x) * go, (goal[1] - home.y) * go, 0.9 * bump(go, 0.5) + (g ? 0 : 0.35 * alone)],
          color: c.deep,
          amount: g ? 0.62 * alone : 0,
        })
      }
      bytes.set(g, {
        offset: [0, 0, g ? 0 : 0.35 * alone],
        color: alone && g ? c.deep : '#ffffff',
        amount: alone ? (g ? 0.62 * alone : 0) : 0.5 * bump(clamp(pulse * 3 - g / 6), 0.4),
      })
    }
    each.fade(alone)
    ratio.fade(k(1, 0, 0.76, 0.86))
    const bar = k(1, 1, 0, 0.12)
    speedLabel.fade(bar)
    barRail.fade(bar)
    // One second of deliveries falls through the operations it feeds, and becomes a speed.
    const fall = k(1, 1, 0.2, 0.5)
    flow
      .place(mix(X(1.5), barX + third * 0.8, fall), mix(2.25, barY, fall), 0.9)
      .write(t('2,000 GB/s', '2 000 Go/s') + (fall > 0.3 ? ' × 50' : ''))
      .fade(k(1, 1, 0.12, 0.2) * (1 - k(1, 1, 0.52, 0.58)))
    const fill = k(1, 1, 0.5, 0.8)
    used.object.scale.x = Math.max(fill, 0.001)
    usedBar.fade(k(1, 1, 0.48, 0.52)).glow(bump(k.raw(1, 1, 0.5, 1), 0.3))
    product.write(t('2,000 GB/s × 50', '2 000 Go/s × 50')).fade(k(1, 1, 0.78, 0.88))
    const gap = k(1, 2, 0.18, 0.6)
    lost.object.scale.x = Math.max(gap, 0.001)
    lostBar.fade(k(1, 2, 0.16, 0.2))
    top300.fade(k(1, 2, 0.58, 0.7))
  }

  function roofAt(k) {
    const shown = k(2, 0, 0.06, 0.15)
    house.fade(shown)
    if (!shown) return
    // The brochure's peak lifts the roof while half of the weights are zeros, then ordinary weights lower it.
    const open = k(2, 3, 0.36, 0.8)
    const real = k(2, 4, 0.34, 0.68)
    const lifted = open * (1 - real)
    const peak = mix(PEAK * reached(peakGain), SHEET, lifted)
    const band = BAND * reached(bandGain)
    const corner = peak / band
    const wanted = reached(program)
    const calm = (...settings) => settings.every((s) => reached(s) === s.target)

    // The program walks to the right, and the roof appears above it.
    const walk = k(2, 1, 0.15, 0.85)
    const cross = k(2, 2, 0.3, 0.75)
    const i = mix(mix(50, corner, walk), wanted, cross)
    const grow = k(2, 0, 0.35, 0.75)
    const height = Math.min(peak, i * band) * grow
    // One decimal at rest, none while a number runs.
    const still = (...ks) => (calm(peakGain, bandGain) && ks.every((v) => v === 0 || v === 1) ? 1 : 0)
    column.place(i * xs, tall / 2, 0.55).stretch((height * ys) / tall)
    reach.place(i * xs + 0.42, Math.max(0.32, height * ys * 0.5), 1).write(`${n(height, calm(program) ? still(grow, walk, cross, lifted) : 0)} TFLOP/s`).fade(k(2, 0, 0.32, 0.38))
    foot.place(i * xs, -0.2, 1.2)

    foot.write(`${ours}\n${n(i, calm(program) ? still(walk, cross) : 0)} ${perByte}`)
    // The names of the axes stay in the picture when the camera steps back.
    const back = k(2, 1, 0, 0.12)
    xName.place(mix(2.75, 10.1, back), -0.24, 1.2)
    yName.place(0.18, mix(1.75, 5.7, back), 0.1)

    const slopeEnd = k.since(2, 1) ? Math.min(corner, mix(150, corner, k(2, 1, 0.12, 0.75))) : 150 * k(2, 0, 0.12, 0.3)
    span(slope, [0, 0], [slopeEnd * xs, slopeEnd * band * ys])
    lay(zones[0], 0, slopeEnd).fade(k(2, 0, 0.12, 0.2))
    const tag = 0.36 * mix(250, corner, k(2, 1, 0.12, 0.75))
    // On a steep slope the ridge label needs that corner, so this one moves to the foot of the line.
    const steep = clamp((230 - corner) / 60) * back
    slopeLabel.place(tag * xs + 1.3 * steep, tag * band * ys + mix(0.42, 0.72, back) - 1.35 * steep, 0.5).write(t('memory\n', 'mémoire\n') + n(band) + t(' TB/s', ' To/s')).fade(k(2, 0, 0.12, 0.24))
    const flat = k(2, 2, 0.12, 0.5)
    span(plateau, [corner * xs, peak * ys], [mix(corner + 1, 700, flat) * xs, peak * ys]).fade(k(2, 2, 0.1, 0.14))
    lay(zones[1], corner, mix(corner + 1, 700, flat)).fade(k(2, 2, 0.1, 0.14))
    // The two labels name a roof at rest. They wait while it moves.
    const steady = 1 - Math.min(1, 8 * Math.min(lifted, 1 - lifted))
    peakLabel
      .place(655 * xs, peak * ys + 0.28, 0.5)
      .write((lifted > 0.5 ? t('brochure: ', 'fiche : ') : t('peak: ', 'calcul : ')) + n(peak, 0))
      .fade(k(2, 2, 0.4, 0.5) * steady * (real > 0 && real < 1 && lifted > 0.5 ? 0 : 1))
    const top = k(2, 1, 0.8, 0.9)
    ridge.place(corner * xs, peak * ys + 0.12, 0.62).fade(top).glow(bump(k.raw(2, 2, 0, 0.4), 0.3))
    plumb.place(corner * xs, (peak * ys) / 2, 0.62).fade(0.7 * top * k(2, 2, 0.02, 0.12))
    plumb.object.scale.y = Math.max(peak * ys, 0.001)
    ridgeLabel.place(corner * xs - 0.5, peak * ys + 0.12, 0.6).write(`${t('ridge: ', 'coude : ')}${n(corner, still(lifted))}\n= ${n(peak, 0)} ÷ ${n(band)}`).fade(k(2, 2, 0.02, 0.12) * steady)

    // The promised roof stays behind as a ghost, with the speed it promised.
    const ghost = k(2, 4, 0.34, 0.4)
    const far = SHEET / band
    span(ghostSlope, [corner * xs, peak * ys], [Math.max(corner + 0.1, far) * xs, SHEET * ys]).fade(ghost * 0.3)
    span(ghostPlateau, [far * xs, SHEET * ys], [700 * xs, SHEET * ys]).fade(ghost * 0.3)
    ghostLabel.fade(ghost)
    ghostRidge.fade(k(2, 4, 0.56, 0.66)).dim(0.4)
    const lie = Math.max(0, Math.min(SHEET, i * band) - height)
    promised.place(i * xs, (height + lie / 2) * ys, 0.55).fade(lie > 1 ? 0.55 * ghost : 0)
    promised.object.scale.y = Math.max(lie * ys, 0.001)
    promise.place(i * xs, (height + lie) * ys + 0.14, 0.8).fade(lie > 1 ? k(2, 4, 0.66, 0.76) : 0)

    const zeros = k(2, 3, 0.12, 0.34) * (1 - k(2, 4, 0.12, 0.34))
    weights.fade(k(2, 3, 0, 0.1))
    // Four groups of four: each group loses two weights.
    for (let j = 0; j < 16; j++) {
      const zero = [1, 2, 4, 7, 8, 11, 13, 14].includes(j) ? zeros : 0
      weights.set(j, { offset: [j % 8 < 4 ? -0.11 : 0.11, j < 8 ? 0.05 : -0.05, 0], scale: 1 - 0.6 * zero, color: c.deep, amount: zero })
    }
    weightsLabel
      .write(k.since(2, 4) && zeros < 0.5 ? t('ordinary weights', 'poids ordinaires') : t('2 weights out of 4 are zero', '2 poids sur 4 sont nuls'))
      .fade(k(2, 3, 0.06, 0.16))
  }
}

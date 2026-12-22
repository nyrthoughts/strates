// A CMOS inverter where height is voltage everywhere: 0.90 V - 0.14 V = 0.76 V is still a 1, so the output is 0 V.
export default function scene(kit) {
  const { t, n, colors: c, clamp, ease, mix, bump } = kit
  // The learner can change the noise, or the bit that the previous gate sends.
  const drive = kit.smooth(0.9)
  const noise = kit.smooth(0.14)
  const answer = kit.smooth(0)

  // Ground is the floor, 1 V is the bottom of the supply beam, and every level in between has its own height.
  const H = 4.8
  const Y = (v) => (v - 0.5) * H
  const volts = (v) =>
    (Math.abs(v - Math.round(v)) < 0.005
      ? n(Math.round(v))
      : v.toLocaleString(kit.en ? 'en-US' : 'fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })) + ' V'
  const bare = (v) => volts(v).replace(' V', '')
  const read = (v) => (v >= 0.7 - 1e-6 ? 0 : v <= 0.3 + 1e-6 ? 2 : 1)
  const symbols = ['1', '?', '0']
  // How strongly each zone lights up. It fades across a limit instead of flashing.
  const lights = (v) => [clamp((v - 0.67) / 0.03), clamp((0.67 - v) / 0.03) * clamp((v - 0.33) / 0.03), clamp((0.33 - v) / 0.03)]

  const floor = kit.floor({ w: 12.5, d: 2.4, y: Y(0), at: [-0.5, 0] })
  const ground = kit.block({ at: [0, Y(0) - 0.3, 1.2], size: [3.4, 0.6, 0.14], color: c.base, face: 'front', text: t('ground 0 V', 'masse 0 V'), textSize: 0.44 })

  const wirePlate = kit.block({ at: [-4.25, Y(0) - 0.3, 1.2], size: [1.7, 0.6, 0.14], color: c.base, face: 'front', text: t('wire', 'piste'), textSize: 0.44 })

  // A wire is a tank: the charge it holds sets its level.
  const tank = (x, w) => {
    const group = kit.group({ at: [x, 0, 0] })
    kit.block({ parent: group, at: [0, 0, -0.3], size: [w - 0.1, H, 0.08], color: c.deep, radius: 0.02 })
    for (const side of [-1, 1])
      kit.block({ parent: group, at: [side * (w / 2 - 0.04), 0.06, 0], size: [0.08, H + 0.12, 0.68], color: c.metal, radius: 0.02 })
    const fill = kit.block({ parent: group, size: [w - 0.2, H, 0.5], color: c.value, radius: 0.03 })
    return { group, fill }
  }
  const zones = (x, w) =>
    [
      [0.7, 1],
      [0.3, 0.7],
      [0, 0.3],
    ].map(([a, b], i) =>
      kit.block({ at: [x, Y((a + b) / 2), 0], size: [w, (b - a) * H - 0.07, 0.5], color: c.base, face: 'front', text: symbols[i], textSize: 0.8 }),
    )

  // Input side: the wire that arrives, and the rule used to read it.
  const input = tank(-4.25, 1.2)
  const rule = zones(-5.65, 1.3)
  const limits = [0.7, 0.3].map((v) =>
    kit.label({ at: [-6.4, Y(v), 0.2], anchor: 'right', style: 'plain', size: 's', text: volts(v) }),
  )
  const level = kit.label({ at: [-3.5, Y(1), 0.4], anchor: 'left', color: c.value, text: volts(0.86) })
  const feed = kit.path([[-7.2, 2.72, 0], [-4.75, 2.72, 0]], { color: c.metal, width: 0.06 })
  const charges = Array.from({ length: 5 }, () => kit.ball({ at: [-5, 3, 0], r: 0.21, color: c.value }))
  const chargeLabel = kit.label({ at: [-6, 3.3, 0], anchor: 'bottom', color: c.value, text: t('charge', 'charge') })
  const wires = [
    [[-3.62, 0, 0], [-1.9, 0, 0]],
    [[-1.9, 0, 0], [-1.9, 1.25, 0], [-1.05, 1.25, 0]],
    [[-1.9, 0, 0], [-1.9, -1.25, 0], [-1.05, -1.25, 0]],
  ].map((points) => kit.path(points, { color: c.base, width: 0.075 }))

  // The receiver: a closed box at first, then the two transistors it contains.
  const cover = kit.group({ at: [0.1, 0.15, 0] })
  const box = kit.block({ parent: cover, size: [3.7, 5.1, 1.7], color: c.base })
  kit.block({ parent: cover, at: [0, 1.72, 0.9], size: [3.2, 0.8, 0.1], color: c.deep, face: 'front', text: t('receiver', 'récepteur'), textSize: 0.5 })
  const display = kit.block({ parent: cover, at: [0, -0.45, 0.9], size: [2.5, 2.7, 0.16], color: c.deep, face: 'front', text: '', textSize: 1.9 })

  const supply = kit.block({ at: [0, Y(1) + 0.3, 0], size: [3.9, 0.6, 0.8], color: c.copper, face: 'front', text: t('supply 1 V', 'alimentation 1 V'), textSize: 0.44 })
  const links = [
    [2.23, 0.36],
    [0, 0.9],
    [-2.23, 0.36],
  ].map(([y, h]) => kit.block({ at: [0, y, 0], size: [0.32, h, 0.32], color: c.metal, radius: 0.02 }))
  const transistor = (y, name) => {
    const group = kit.group({ at: [0, y, 0] })
    for (const side of [-1, 1])
      kit.block({ parent: group, at: [0, side * 0.66, 0], size: [1.25, 0.3, 0.64], color: c.metal, metal: 0.3 })
    const channel = kit.cells({ parent: group, cols: 4, rows: 3, plane: 'wall', size: [0.26, 0.28, 0.44], gap: 0.05, color: c.deep })
    kit.block({ parent: group, at: [-0.75, 0, 0], size: [0.1, 1.06, 0.64], color: c.text, radius: 0.02 })
    const gate = kit.block({ parent: group, at: [-0.96, 0, 0], size: [0.26, 1.06, 0.64], color: c.base })
    const state = kit.label({ at: [0.74, y, 0.3], anchor: 'left', size: 's', text: name + t(' conducts', ' conduit') })
    return { group, channel, gate, state, name }
  }
  const p = transistor(1.25, 'p')
  const q = transistor(-1.25, 'n')
  const gateLabel = kit.label({ at: [-2.35, -2.05, 0.5], to: [-1, -1.7, 0.3], color: c.value, text: t('gate: ', 'grille : ') + volts(1) })
  const field = [0.32, 0, -0.32].map((dy) =>
    kit.path([[-0.82, dy - 1.25, 0.34], [0.52, dy - 1.25, 0.34]], { color: c.value, width: 0.022, arrow: true }),
  )
  const channelLabel = kit.label({ at: [1.75, -0.35, 0.5], to: [0.35, -1.1, 0.3], color: c.compute, text: t('channel', 'canal') })

  // In the close-up, charge runs through the open channel down to ground.
  const through = kit.path([[-0.1, 0.3, 0.5], [-0.1, Y(0) + 0.2, 0.5]], { color: c.value, width: 0.03, beads: 5, beadColor: '#fff6e0', arrow: true })

  // Output side: one next gate, then three. Each one adds a compartment to fill.
  const outX = [4.25, 3.45, 2.65]
  const outWire = kit.path([[0, 0, 0], [3.9, 0, 0]], { color: c.base, width: 0.075 })
  const outputs = outX.map((x) => tank(x, 0.8))
  const outRule = zones(5.14, 0.74)
  const load = kit.label({ at: [4.25, Y(1) + 0.25, 0.3], anchor: 'bottom', text: t('3 gates', '3 grilles') })
  const route = (points, color) => kit.path(points, { color, width: 0.085, beads: 7, beadColor: '#fff6e0', arrow: true })
  const rising = route([[0, Y(1), 0.5], [0, 0, 0.5], [3.8, 0, 0.5]], c.value)
  const falling = route([[3.8, 0, 0.5], [0, 0, 0.5], [0, Y(0) + 0.2, 0.5]], c.value)
  const short = route([[0, Y(1), 0.5], [0, Y(0) + 0.2, 0.5]], c.alert)
  const names = [
    [-4.9, t('input', 'entrée')],
    [4.7, t('output 0.86 V', 'sortie 0,86 V')],
  ].map(([x, text]) => kit.label({ at: [x, Y(1) + 0.25, 0.2], anchor: 'bottom', style: 'plain', text }))
  const table = [
    [0, t('input 0 → output 1', 'entrée 0 → sortie 1')],
    [0.95, t('input 1 → output 0', 'entrée 1 → sortie 0')],
  ].map(([down, text]) => kit.label({ at: [0, Y(0) - 0.78 - down, 1.2], anchor: 'top', color: c.compute, text }))

  // The chart continues the output tank: same height, one more axis for time.
  const span = 5
  const tick = 2.4
  const slow = 3
  const rise = (time, rc) => 1 - Math.exp(-time / rc)
  const chart = kit.plot({ at: [7.63, 0, 0], w: 3.6, h: H, x: [0, span], y: [0, 1], xLabel: t('time', 'temps') })
  const guides = [0.7, 0.3].map((v) => kit.path([chart.p(0, v), chart.p(span, v)], { parent: chart, color: c.muted, width: 0.012 }))
  const curves = [1, slow].map((rc) => {
    const path = chart.curve((x) => rise(x, rc), { color: c.value, width: 0.05 })
    // Paths are drawn by length. This finds the length reached at a given time.
    const points = Array.from({ length: 201 }, (_, i) => chart.p((i / 200) * span, rise((i / 200) * span, rc)))
    const lengths = [0]
    for (let i = 1; i < points.length; i++)
      lengths.push(lengths[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]))
    const reach = (time) => {
      const u = clamp(time / span) * 200
      const i = Math.min(199, Math.floor(u))
      return mix(lengths[i], lengths[i + 1], u - i) / lengths[200]
    }
    return { path, reach }
  })
  const late = -Math.log(0.3)
  const waits = [1, slow].map((rc) => kit.path([chart.p(0, 0.7, 0.08), chart.p(late * rc, 0.7, 0.08)], { parent: chart, color: c.alert, width: 0.05 }))
  const waitLabels = [1, slow].map((rc) => {
    const [x, y] = chart.p(late * rc, 0.7)
    return kit.label({ parent: chart, at: [x + 0.12, y - (rc === 1 ? 0.12 : 0.34), 0.2], anchor: 'left', color: c.alert, text: rc === 1 ? t('delay', 'délai') : t('delay × 3', 'délai × 3') })
  })
  const pen = kit.ball({ parent: chart, at: chart.p(0, 0), r: 0.13, color: c.value })
  const clockLine = kit.path([[...chart.p(tick, 1).slice(0, 2), 0.1], [...chart.p(tick, 0).slice(0, 2), 0.1]], { parent: chart, color: c.text, width: 0.03 })
  const clockLabel = kit.label({ parent: chart, at: [chart.p(tick, 0)[0], -H / 2 - 0.14, 0.1], anchor: 'top', text: t('clock', 'horloge') })
  const reads = [
    [1, c.compute, 'bottom', 0, 0.42, t('1 gate: ', '1 grille : ') + volts(rise(tick, 1))],
    [slow, c.alert, 'left', 0.3, -0.45, t('3 gates: ', '3 grilles : ') + volts(rise(tick, slow))],
  ].map(([rc, color, anchor, dx, dy, text]) => {
    const [x, y] = chart.p(tick, rise(tick, rc))
    return {
      rc,
      dot: kit.ball({ parent: chart, at: [x, y, 0.12], r: 0.17, color }),
      label: kit.label({ parent: chart, at: [x + dx, y + dy, 0.3], anchor, color, text }),
    }
  })

  // The noise margin of the example, measured inside the input tank: a green reserve that the noise eats from the top.
  const spare = kit.block({ at: [-4.25, Y(0.8), 0.02], size: [1, 0.2 * H, 0.54], color: c.compute, radius: 0.03 })
  const spareLabel = kit.label({ at: [-4.25, Y(0.8), 0.4], size: 's', style: 'plain', text: volts(0.2).replace(' V', '') })
  const lost = kit.block({ at: [-4.25, Y(0.9) - (0.4 * H) / 2, 0.02], size: [1, 0.4 * H, 0.54], color: c.alert, radius: 0.03 })
  const lostLabel = kit.label({ at: [-4.25, Y(0.83), 0.4], size: 's', style: 'plain', text: '−0,14' })
  const reserve = t('margin: 0.90 − 0.70 = 0.20 V', 'marge : 0,90 − 0,70 = 0,20 V')
  const sum = kit.label({
    at: [-5, Y(1) + 0.7, 0.3],
    anchor: 'bottom',
    text: reserve + t('\n0.90 − noise 0.14 = 0.76 V\n0.76 > 0.70: read 1', '\n0,90 − bruit 0,14 = 0,76 V\n0,76 > 0,70 : lu 1'),
  })

  const outside = { on: [rule, limits, input.group, box, charges, chargeLabel, ground, wirePlate], yaw: -11, pitch: 7, pad: 0.04 }
  const reading = { on: [rule, limits, input.group, box, ground, wirePlate], yaw: -11, pitch: 7, pad: 0.04 }
  // The box leaves room for the longer name of the transistor in the close-up.
  const near = { on: [q.group, gateLabel, channelLabel, [-2.4, -2.2, 0, 3.6, -0.4, 0.4]], yaw: -12, pitch: 8 }
  const whole = { on: [rule, limits, input.group, supply, ground, outputs[0].group, outRule, names, table, wirePlate], yaw: -6, pitch: 6, pad: 0.03 }
  const timing = { on: [p.gate, supply, ground, outRule, chart, clockLabel, load, reads[0].label], yaw: 5, pitch: 6, pad: 0.03 }
  const margin = { on: [rule, limits, input.group, supply, ground, outputs[0].group, outRule, names[1], sum, wirePlate], yaw: -6, pitch: 6, pad: 0.03 }

  return {
    steps: [
      {
        title: t('A range of voltages, one bit', 'Une plage de tensions, un seul bit'),
        beats: [
          {
            shot: outside,
            say: t(
              'This **wire** is etched into a chip. Add electric charge and its **voltage** rises, like the water level in a tank.',
              'Cette **piste** est un fil gravé dans la puce. On y ajoute de la charge : sa **tension** monte, comme un niveau d’eau.',
            ),
          },
          {
            shot: reading,
            say: t(
              'Voltage is measured from **ground**, our 0 V. It can take any value on the way, such as 0.55 V.',
              'La tension se mesure depuis la **masse**, notre 0 V. Elle peut prendre toutes les valeurs, par exemple 0,55 V.',
            ),
          },
          {
            say: t(
              'The receiver follows a rule. Up to 0.30 V it reads **0**. From 0.70 V it reads **1**. In between, nothing is guaranteed.',
              'Le récepteur suit une règle. Jusqu’à 0,30 V, il lit **0**. Dès 0,70 V, il lit **1**. Entre les deux, rien n’est garanti.',
            ),
          },
          {
            say: t(
              'The voltage drops from 1 to 0.86 V. It stays in the top zone, so the receiver **still reads 1**.',
              'La tension tombe de 1 à 0,86 V. Elle reste dans la zone du haut : le récepteur lit **toujours 1**.',
            ),
          },
        ],
      },
      {
        title: t('Two opposite transistors', 'Deux transistors opposés'),
        beats: [
          {
            shot: near,
            say: t(
              'The receiver contains **transistors**. 1 V on the **gate** creates an electric field that opens the channel: current flows.',
              'Le récepteur contient des **transistors**. 1 V sur la **grille** crée un champ électrique qui ouvre le canal : le courant passe.',
            ),
          },
          {
            shot: whole,
            say: t(
              'An **inverter** stacks two opposite transistors. Input 0: p conducts, charge comes from the supply, the output rises to **1**.',
              'Un **inverseur** empile deux transistors opposés. Entrée 0 : p conduit, la charge vient de l’alimentation, la sortie monte à **1**.',
            ),
          },
          {
            say: t(
              'Input 1: p blocks and n conducts. The charge drains to ground and the output falls to **0**.',
              'Entrée 1 : p se bloque et n conduit. La charge s’écoule vers la masse et la sortie tombe à **0**.',
            ),
          },
        ],
      },
      {
        title: t('A delay, then a clean signal', 'Un délai, puis un signal propre'),
        beats: [
          {
            shot: timing,
            say: t(
              'The output cannot jump. A limited current has to fill the next gate and its wire. This takes time: the **delay**.',
              'La sortie ne saute pas d’un coup. Un courant limité doit remplir la grille suivante et sa piste. C’est le **délai**.',
            ),
          },
          {
            say: t(
              'Connect three gates, each with its wire. The same transistor has three times the charge to move: the delay **triples**.',
              'Branche trois grilles, chacune avec sa piste. Le même transistor a trois fois plus de charge à déplacer : le délai **triple**.',
            ),
          },
          {
            say: t(
              'The **clock** sets the moment to read. With one gate, the output is ready. With three, it has only reached 0.55 V: **no guarantee**.',
              'L’**horloge** fixe l’instant de lecture. Avec une grille, la sortie est prête. Avec trois, elle n’atteint que 0,55 V : **aucune garantie**.',
            ),
          },
          {
            shot: margin,
            say: t(
              'The previous gate guarantees at least 0.90 V for a 1. The receiver needs 0.70 V. The gap is the **margin**: 0.20 V.',
              'La porte précédente garantit au moins 0,90 V pour un 1. Le récepteur exige 0,70 V. L’écart est la **marge** : 0,20 V.',
            ),
          },
          {
            say: t(
              'An electrical disturbance, or **noise**, removes 0.14 V. That leaves 0.76 V, still a 1. The output stays at a clean 0 V.',
              'Une perturbation électrique, le **bruit**, retire 0,14 V. Il reste 0,76 V, encore un 1. La sortie reste à 0 V, sans trace du bruit.',
            ),
          },
        ],
      },
    ],
    explore: [2, 4, 1],
    hint: t(
      'Raise the noise. How much can be lost before the 1 is no longer guaranteed? Predict it, then try.',
      'Augmente le bruit. Quelle perte peut-on subir avant que le 1 ne soit plus garanti ? Prédis-la, puis essaie.',
    ),
    buttons: [
      ...[
        [0.14, 0, t('0.76 V arrives, 0.06 V above the limit. The output stays at 0 V.', '0,76 V arrive, 0,06 V au-dessus de la limite. La sortie reste à 0 V.')],
        [0.2, 0, t('0.70 V arrives: exactly the limit. The margin is used up.', '0,70 V arrive : exactement la limite. Toute la marge est consommée.')],
        [
          0.4,
          0.5,
          t(
            '0.50 V guarantees nothing. Both transistors half conduct and current runs straight from the supply to ground.',
            '0,50 V ne garantit rien. Les deux transistors conduisent à moitié et du courant file de l’alimentation à la masse.',
          ),
        ],
      ].map(([value, out, message]) => ({
        label: t('Noise: ', 'Bruit : ') + volts(value),
        on: () => drive.target > 0.5 && noise.target === value,
        run() {
          kit.goto(2, 4)
          drive.to(0.9)
          noise.to(value)
          answer.to(out)
          kit.say(message)
        },
      })),
      {
        label: t('Send a 0', 'Envoyer un 0'),
        on: () => drive.target < 0.5,
        run() {
          kit.goto(2, 4)
          drive.to(0)
          noise.to(0)
          answer.to(1)
          kit.say(
            t(
              'At 0 V, p conducts and n blocks. The output fills up to 1 V: the inverter answers the opposite bit.',
              'À 0 V, p conduit et n se bloque. La sortie se remplit jusqu’à 1 V : l’inverseur répond le bit contraire.',
            ),
          )
        },
      },
    ],
    reset() {
      drive.set(0.9)
      noise.set(0.14)
      answer.set(0)
    },
    update(k) {
      const last = k.on(2, 4)
      const opened = k(1, 0, 0.02, 0.2)

      // Input voltage, as one chain of moves.
      const landed = charges.map((_, i) => k(0, 0, 0.27 + i * 0.12, 0.32 + i * 0.12))
      let vin = landed.reduce((sum, v) => sum + v * 0.2, 0)
      const go = (target, step, beat, from, to) => (vin = mix(vin, target, k(step, beat, from, to)))
      go(0.55, 0, 1, 0.3, 0.7)
      go(0.2, 0, 2, 0.32, 0.45)
      go(1, 0, 2, 0.62, 0.85)
      go(0.86, 0, 3, 0.25, 0.6)
      go(0, 1, 0, 0.18, 0.32)
      go(1, 1, 0, 0.42, 0.56)
      go(0, 1, 1, 0.1, 0.25)
      go(1, 1, 2, 0.1, 0.25)
      go(0, 2, 0, 0.1, 0.22)
      go(1, 2, 1, 0, 0.08)
      go(0, 2, 1, 0.26, 0.32)
      go(1, 2, 2, 0, 0.08)
      go(0, 2, 2, 0.22, 0.28)
      go(drive.value, 2, 3, 0.04, 0.3)
      const disturb = k(2, 4, 0.18, 0.5)
      const taken = noise.value * disturb
      vin = clamp(vin - taken)

      // Output voltage: a tank fills fast at first, then slower as it gets close to the target.
      const settleTo = (u) => (1 - Math.exp(-4.5 * u)) / (1 - Math.exp(-4.5))
      const up = settleTo(k.raw(1, 1, 0.32, 0.85))
      const down = settleTo(k.raw(1, 2, 0.32, 0.85))
      const times = [span * k.raw(2, 0, 0.24, 0.85), span * k.raw(2, 1, 0.34, 0.87), tick * k.raw(2, 2, 0.3, 0.66)]
      let out = up * (1 - down)
      out = k.since(2, 0) ? rise(times[0], 1) : out
      out = k.since(2, 1) ? rise(times[0], 1) * (1 - k(2, 1, 0.06, 0.22)) + rise(times[1], slow) : out
      // The clock beat plays the same rise again and stops at the moment of reading.
      out = k.since(2, 2) ? rise(times[1], slow) * (1 - k(2, 2, 0.04, 0.2)) + rise(times[2], slow) : out
      if (k.since(2, 3)) out = mix(out, answer.value, k(2, 3, 0.16, 0.44))

      // Step 1. Charge falls into the wire, then the receiver applies its rule.
      input.fill.stretch(vin).fade(vin > 0.004 ? 1 : 0)
      charges.forEach((ball, i) => {
        const roll = k(0, 0, 0.12 + i * 0.12, 0.23 + i * 0.12)
        const drop = k.raw(0, 0, 0.22 + i * 0.12, 0.3 + i * 0.12)
        const queue = -4.95 - i * 0.5 + 0.5 * charges.reduce((sum, _, j) => sum + (j < i ? k(0, 0, 0.12 + j * 0.12, 0.23 + j * 0.12) : 0), 0)
        ball.place(mix(queue, -4.25, roll), mix(3, Y(i * 0.2) + 0.1, drop * drop), 0).fade(1 - landed[i])
      })
      feed.fade(1 - k(0, 1, 0, 0.2))
      const close = k(1, 0, 0.18, 0.28) * (1 - k(1, 1, 0, 0.1))
      ground.tone(c.text, 0.75 * bump(k.raw(0, 1, 0, 0.5), 0.25)).fade(1 - close)
      chargeLabel.fade(1 - k(0, 0, 0.55, 0.65))
      const ruled = k(0, 2, 0.08, 0.24)
      const zone = read(vin)
      const lit = [c.compute, c.alert, c.compute]
      const seen = lights(vin)
      rule.forEach((block, i) => block.move(-0.5 * (1 - ruled), 0, 0).fade(ruled).tone(lit[i], 0.95 * seen[i]).glow(0.3 * seen[i]))
      limits.forEach((label) => label.fade(ruled))
      // The label follows the level, but stays above the wire that leaves the tank and above the floor.
      const beside = Math.max(Y(vin) + Math.max(0, 0.46 - Math.abs(Y(vin))), Y(0) + 0.3)
      level.place(-3.5, beside, 0.4).write(volts(vin)).fade(k(0, 0, 0.27, 0.34) * (1 - bump(k.raw(1, 0), 0.08)))
      display.write(ruled > 0.6 ? symbols[zone] : '').tone(lit[seen.indexOf(Math.max(...seen))], 0.9 * Math.max(...seen) * k(0, 2, 0.2, 0.3)).glow(0.25 * Math.max(...seen) * k(0, 2, 0.2, 0.3))
      cover.move(0, 3.6 * opened, 1.5 * opened).fade(1 - opened)

      const more = k(2, 1, 0.04, 0.22) * (1 - k(2, 3, 0, 0.12))

      // Step 2. The input drives both gates, and the two channels do the opposite.
      // In the close-up, the field appears before the channel reacts.
      const conduct = k.on(1, 0) ? ease((vin - 0.3) / 0.4) * (k.k < 0.36 ? 1 : k(1, 0, 0.62, 0.8)) : ease((vin - 0.3) / 0.4)
      wires.forEach((path) => path.tone(c.value, vin))
      const inside = opened
      const stuck = last ? 4 * conduct * (1 - conduct) * disturb : 0
      ;[
        [p, 1 - conduct],
        [q, conduct],
      ].forEach(([device, g]) => {
        device.group.fade(inside)
        device.gate.tone(c.value, vin)
        for (let i = 0; i < 12; i++) device.channel.set(i, { color: stuck > 0.5 ? c.alert : c.compute, amount: g, scale: mix(0.32, 1, g) })
        device.channel.glow(g * 0.6)
        const word = g > 0.7 ? t(' conducts', ' conduit') : g < 0.3 ? t(' blocked', ' bloqué') : t(' half on', ' à moitié')
        const name = close > 0.5 ? t(`${device.name} transistor:`, `transistor ${device.name} :`) : device.name
        device.state.write(name + word, g > 0.7 ? c.compute : g < 0.3 ? c.muted : c.alert).fade(inside * (1 - more) * (device === p ? 1 - close : 1))
      })
      supply.fade(inside)
      links.forEach((link) => link.fade(inside))
      gateLabel.write(t('gate: ', 'grille : ') + volts(vin)).fade(close)
      field.forEach((path) => path.draw(k(1, 0, 0.5, 0.66)).fade(close * k(1, 0, 0.48, 0.52) * (1 - k(1, 0, 0.88, 0.97))))
      channelLabel.fade(k(1, 0, 0.76, 0.86) * (1 - k(1, 1, 0, 0.1)))
      const running = k(1, 0, 0.74, 0.8) * (1 - k(1, 1, 0, 0.06))
      through.fade(running).flow(1.5 * k.raw(1, 0, 0.74, 1), running)

      // The output appears with the inverter. More gates add compartments.
      const shown = k(1, 1, 0.02, 0.16)
      outputs.forEach(({ group, fill }, i) => {
        group.fade(i ? more : shown)
        fill.stretch(out).fade(out > 0.004 ? 1 : 0)
      })
      outWire.tone(c.value, out).fade(shown)
      const answered = lights(out)
      outRule.forEach((block, i) => block.fade(shown).tone(lit[i], 0.95 * answered[i]).glow(0.3 * answered[i]))
      const timed = k(2, 0, 0, 0.12) * (1 - k(2, 3, 0, 0.1))
      const vague = stuck > 0.5
      names[0].fade(shown * (1 - k(2, 3, 0.42, 0.5)))
      names[1].write([t('output ', 'sortie '), [vague ? '? V' : volts(out), vague ? c.alert : c.value]]).fade(shown * (1 - timed))
      load.write(more > 0.5 ? t('3 gates', '3 grilles') : t('1 gate', '1 grille')).fade(timed)
      const pulse = (path, moved, trips, visible) => path.fade(visible).flow(moved * trips, visible)
      pulse(rising, up, 2.2, k(1, 1, 0.25, 0.32) * (1 - k(1, 1, 0.86, 0.95)))
      if (k.on(2, 0)) pulse(rising, rise(times[0], 1), 2.2, k(2, 0, 0.18, 0.24) * (1 - k(2, 0, 0.86, 0.95)))
      if (k.on(2, 1)) pulse(rising, rise(times[1], slow), 2.2, k(2, 1, 0.3, 0.34) * (1 - k(2, 1, 0.9, 0.98)))
      if (k.on(2, 2)) pulse(rising, rise(times[2], slow), 2.2, k(2, 2, 0.26, 0.31) * (1 - k(2, 2, 0.66, 0.7)))
      pulse(falling, down, 2.2, k(1, 2, 0.25, 0.32) * (1 - k(1, 2, 0.86, 0.95)))
      if (k.on(2, 3)) pulse(falling, k(2, 3, 0.16, 0.44), 1.6, bump(k.raw(2, 3, 0.14, 0.5), 0.25))
      short.fade(stuck).flow(0.4, stuck)
      const kept = 1 - k(2, 0, 0, 0.1)
      table[0].fade(k(1, 1, 0.8, 0.9) * kept)
      table[1].fade(k(1, 2, 0.8, 0.9) * kept)

      // Step 3. The level becomes a curve. The clock reads it at one instant.
      chart.fade(timed)
      const second = k.since(2, 1)
      curves[0].path.draw(curves[0].reach(times[0])).tone(c.muted, 0.55 * k(2, 1, 0.05, 0.2))
      curves[1].path.draw(curves[1].reach(times[1])).fade(times[1] > 0 ? 1 : 0).tone(c.muted, 0.55 * k(2, 2, 0.05, 0.2))
      const reached = (i) => clamp(times[i] / (late * (i ? slow : 1)))
      const cleared = 1 - k(2, 2, 0.02, 0.12)
      waits[0].draw(reached(0)).fade((1 - k(2, 1, 0.05, 0.2)) * cleared)
      waits[1].draw(reached(1)).fade((times[1] > 0 ? 1 : 0) * cleared)
      waitLabels[0].fade(k(2, 0, 0.42, 0.5) * (1 - k(2, 1, 0.05, 0.2)))
      waitLabels[1].fade(k(2, 1, 0.74, 0.82) * cleared)
      const now = second ? times[1] : times[0]
      pen.place(...chart.p(now, rise(now, second ? slow : 1), 0.08)).fade(k(2, 0, 0.18, 0.24) * (1 - k(2, 2, 0.05, 0.15)) * (second ? 1 - bump(k.raw(2, 1, 0, 0.32), 0.2) : 1))
      clockLine.draw(k(2, 2, 0.08, 0.24)).fade(k(2, 2, 0.06, 0.1))
      clockLabel.fade(k(2, 2, 0.08, 0.18))
      // Both outputs leave together. The clock stops them, and each one shows how far it got.
      const stopped = k(2, 2, 0.66, 0.72)
      reads.forEach(({ rc, dot, label }, i) => {
        dot
          .place(...chart.p(times[2], rise(times[2], rc), 0.12))
          .fade(k(2, 2, 0.24, 0.3))
          .tone(c.value, 1 - stopped)
          .glow(0.4)
        label.fade(k(2, 2, i ? 0.76 : 0.68, i ? 0.86 : 0.78))
      })
      if (k.since(2, 2))
        kit.focus(0.55 * k(2, 2, 0.05, 0.2) * (1 - k(2, 3, 0, 0.14)), chart, outRule, load, rising, outputs.map(({ group }) => group))

      // Last two beats. The margin is what the level has above the limit. The noise eats it from the top.
      const sliced = last ? taken : 0
      const reserved = k(2, 3, 0.5, 0.72)
      const remains = (clamp(vin, 0.7, 0.9) - 0.7) / 0.2
      spare.stretch(remains * reserved).fade(remains * reserved > 0.01 ? 1 : 0)
      spareLabel.fade(k(2, 3, 0.68, 0.78) * (1 - k(2, 4, 0.08, 0.16)))
      lost
        .place(-4.25, Y(vin) + (0.4 * H) / 2, 0.02)
        .stretch(sliced / 0.4)
        .fade(sliced > 0.004 ? 1 : 0)
      lostLabel
        .write('−' + bare(noise.value))
        .place(-4.25, Y(vin + sliced / 2), 0.4)
        .fade(k(2, 4, 0.42, 0.5) * clamp((noise.value - 0.05) / 0.08))
      const arrives = drive.value - noise.value
      const verdict = [
        [t('read 1', 'lu 1'), c.compute, Math.abs(arrives - 0.7) < 0.005 ? '=' : '>', 0.7],
        [t('not guaranteed', 'non garanti'), c.alert, '<', 0.7],
        [t('read 0', 'lu 0'), c.compute, '<', 0.3],
      ][read(arrives)]
      const [word, tone, sign, limit] = verdict
      const taking = drive.target > 0.5 ? `${reserve}\n${bare(drive.value)} − ${t('noise', 'bruit')} ${bare(noise.value)} = ${volts(arrives)}\n` : ''
      if (k(2, 4, 0.5, 0.52) < 0.5) sum.write(reserve, c.compute)
      else sum.write(`${taking}${bare(arrives)} ${sign} ${bare(limit)}${t(': ', ' : ')}${word}`, tone)
      sum.fade(k(2, 3, 0.52, 0.64))
    },
  }
}

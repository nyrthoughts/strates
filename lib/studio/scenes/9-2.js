// The price of a flip: C x V2 joules per round trip, then 0.5 x 80 x 0.90^2 x 2 = 64.8 W, plus 9 W of leakage.
export default function scene(kit) {
  const { t, n, colors: c, clamp, ease, mix, stagger, bump } = kit
  const C = 80
  const LEAK = 10
  const volts = (v) => v.toLocaleString(kit.en ? 'en-US' : 'fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const pct = (v) => n(v * 100, 0) + t('%', ' %')
  // The learner changes one setting of the block at a time. Each change also runs a few more cycles.
  const voltage = kit.smooth(0.9)
  const clock = kit.smooth(2)
  const share = kit.smooth(0.5)
  const extraCycles = kit.smooth(0)
  const switching = (v, f, a) => a * C * v * v * f

  // ---- First stage: one wire. Height is voltage, and one volt is four units tall. ----
  const V1 = 4
  const COUNT = 8
  const wireStage = kit.group()
  const a = (options) => ({ parent: wireStage, ...options })
  kit.floor(a({ w: 11.4, d: 2.4, at: [-4.6, 0] }))
  const plate = (x, w, text) => kit.block(a({ at: [x, -0.32, 1.2], size: [w, 0.6, 0.14], color: c.base, face: 'front', text, textSize: 0.42 }))
  const supplyPlate = plate(-8.55, 2.9, t('supply', 'alimentation'))
  const wirePlate = plate(-5.98, 2.1, t('wire 2 fF', 'fil 2 fF'))
  const energyPlate = plate(-1.7, 4.4, t('energy supplied', 'énergie fournie'))
  const shelfTop = V1 - 0.24
  const shelf = kit.block(a({ at: [-8.35, shelfTop / 2, 0], size: [2.3, shelfTop, 1.3], color: c.copper }))
  const height = kit.label(a({ at: [-9.7, V1, 0.3], anchor: 'right', text: '1 V' }))
  const tubeX = -6.1
  const tube = [
    [-0.33, 3.66],
    [0.33, 4.5],
  ].map(([dx, h]) => kit.block(a({ at: [tubeX + dx, h / 2, 0], size: [0.07, h, 0.66], color: c.metal, radius: 0.02 })))
  kit.block(a({ at: [tubeX, 2.2, -0.32], size: [0.62, 4.4, 0.06], color: c.deep, radius: 0.02 }))
  const seat = (i) => (i + 0.5) * (V1 / COUNT)
  const balls = Array.from({ length: COUNT }, () => kit.ball(a({ at: [-7.5, V1, 0], r: 0.235, color: c.value })))
  const level = kit.label(a({ at: [tubeX + 0.42, V1, 0.3], anchor: 'left', color: c.value, text: '0,88 V' }))
  const amount = kit.label(a({ at: [tubeX, 4.75, 0.3], anchor: 'bottom', color: c.value, text: 'charge 2 fC' }))

  // One column of energy per unit of charge: what it keeps below, what it loses above.
  const colX = (i) => -3.9 + i * 0.63
  const column = (i, low, high, color) => kit.block(a({ at: [colX(i), (low + high) / 2, 0], size: [0.55, high - low, 0.6], color, radius: 0.015 }))
  const whole = balls.map((_, i) => column(i, 0, V1, c.value))
  const kept = balls.map((_, i) => column(i, 0, seat(i), c.memory))
  const lost = balls.map((_, i) => column(i, seat(i), V1, c.alert))
  const middle = (colX(0) + colX(COUNT - 1)) / 2
  const ghost = kit.block(a({ at: [middle, V1 / 2, -0.45], size: [5.1, V1, 0.08], color: c.base, radius: 0.02 }))
  const ghostLabel = kit.label(a({ at: [colX(5.6), 3.1, 0.1], style: 'plain', color: c.muted, text: t('at 1 V: 2 fJ', 'à 1 V : 2 fJ') }))
  const energy = kit.label(a({ at: [middle, V1 + 0.3, 0.3], anchor: 'bottom', size: 'l', color: c.value, text: '2 fC × 1 V = 2 fJ' }))
  const heatLabel = kit.label(a({ at: [colX(2), V1 + 0.3, 0.3], anchor: 'bottom', color: c.alert, text: t('heat 1 fJ', 'chaleur 1 fJ') }))
  const keptLabel = kit.label(a({ at: [colX(5), 1.1, 0.5], color: c.memory, text: t('stored 1 fJ', 'stockée 1 fJ') }))

  // ---- Second stage: a block of the chip as a board of 100 tiles, then its power and its energy. ----
  const chipStage = kit.group()
  const b = (options) => ({ parent: chipStage, ...options })
  kit.floor(b({ w: 16.4, d: 2.4, at: [9.1, 0] }))
  const boardX = 6
  const board = kit.block(b({ at: [boardX, 2.25, -0.3], size: [4.7, 4.5, 0.3], color: c.deep }))
  const tiles = kit.cells(b({ at: [boardX, 2.25, 0], cols: 10, rows: 10, plane: 'wall', size: [0.35, 0.35, 0.2], gap: 0.06, color: c.base }))
  const boardLabel = kit.label(b({ at: [boardX, 4.65, 0], anchor: 'bottom', text: t('40 million × 2 fF = 80 nF', '40 millions × 2 fF = 80 nF') }))
  const sample = kit.group(b({ at: [2, 0, 0] }))
  for (const side of [-1, 1]) kit.block({ parent: sample, at: [side * 0.33, 2.1, 0], size: [0.07, 4.2, 0.66], color: c.metal, radius: 0.02 })
  kit.block({ parent: sample, at: [0, 2.05, -0.32], size: [0.62, 4.1, 0.06], color: c.deep, radius: 0.02 })
  kit.block({ parent: sample, at: [0, -0.32, 1.2], size: [2.2, 0.6, 0.14], color: c.base, face: 'front', text: t('1 wire: 2 fF', '1 fil : 2 fF'), textSize: 0.42 })
  const sampleBalls = Array.from({ length: COUNT }, (_, i) => kit.ball({ parent: sample, at: [0, seat(i), 0], r: 0.235, color: c.value }))
  // The wire copies the tile that the label points to, so a lit tile is a wire that has just filled.
  const TWIN = 29
  const twin = tiles.home(TWIN)
  const tileLabel = kit.label(b({ at: [8.75, 3.9, 0.4], to: [twin.x + 0.1, twin.y, 0.15], anchor: 'left', text: t('1 tile:\n400,000 wires', '1 carreau :\n400 000 fils') }))
  const settings = kit.label(b({ at: [boardX, -0.3, 1.1], anchor: 'top', text: t('activity 50%   0.90 V   2 GHz', 'activité 50 %   0,90 V   2 GHz') }))
  // Power is a height, time is a length, so energy is an area.
  const W = 0.03
  const S = 0.13
  const X0 = 9.3
  const REF = switching(0.9, 2, 0.5)
  const half = 25 * S
  const slab = (w, h, color) => kit.block(b({ at: [X0 + w / 2, h / 2, 0], size: [w, h, 0.6], color, radius: 0.015 }))
  const first = slab(half, REF * W, c.value)
  const second = slab(half, REF * W, c.value)
  const extra = slab(half, 0.912, c.alert)
  const leaking = slab(1.3, 0.27, c.alert)
  // Place a slab by its left edge, its bottom, its width and its height.
  const lay = (item, x, y, w, h) => {
    const [w0, h0] = item.dimensions
    const visible = w > 0.01 && h > 0.005
    item.place(x + w / 2, y + h0 / 2, 0).stretch(h / h0).fade(visible ? 1 : 0)
    item.object.scale.x = Math.max(w, 0.01) / w0
  }
  const axes = [
    [[X0 - 0.06, 0, 0.35], [X0 - 0.06, 5.1, 0.35]],
    [[X0 - 0.06, 0.03, 0.35], [X0 + 50 * S + 0.4, 0.03, 0.35]],
  ].map((points) => kit.path(points, { parent: chipStage, color: c.muted, width: 0.022, arrow: true }))
  const axisLabels = [
    kit.label(b({ at: [X0 + 0.15, 5.1, 0.35], anchor: 'left', style: 'plain', size: 's', color: c.muted, text: t('power (W)', 'puissance (W)') })),
    kit.label(b({ at: [X0 + 50 * S + 0.4, -0.3, 1.1], anchor: 'top', style: 'plain', size: 's', color: c.muted, text: t('time (s)', 'temps (s)') })),
  ]
  const job = kit.label(b({ at: [X0 + 25 * S, 0.97, 0.6], size: 'l', color: c.value, text: '129,6 W × 25 s\n= 3 240 J' }))
  const seconds = kit.label(b({ at: [X0 + 25 * S, -0.3, 1.1], anchor: 'top', text: t('50 s at 2 GHz', '50 s à 2 GHz') }))
  const dearer = kit.label(b({ at: [X0 + half + 0.2, 4.3, 0.5], anchor: 'left', color: c.alert, text: t('at 1 V: +760 J', 'à 1 V : +760 J') }))
  // An outline with square corners: one straight line per side.
  const outline = (points, color) => points.slice(1).map((to, i) => kit.path([points[i], to], { parent: chipStage, color, width: 0.018 }))
  const slower = outline([[X0 + half + 0.06, REF * W, 0.3], [X0 + 50 * S, REF * W, 0.3], [X0 + 50 * S, 0.02, 0.3]], c.muted)
  const slowerLabel = kit.label(b({ at: [X0 + half * 1.5, (REF * W) / 2, 0.4], style: 'plain', color: c.muted, text: t('at 2 GHz: 50 s', 'à 2 GHz : 50 s') }))
  const calcs = [
    [0.97, c.value, '0,5 × 80 × 0,90² × 2\n= 64,8 W'],
    [2.08, c.alert, t('leak 0.90 V × 10 A = 9 W', 'fuite 0,90 V × 10 A = 9 W')],
  ].map(([y, color, text]) => kit.label(b({ at: [X0 + 1.5, y, 0.4], anchor: 'left', color, text })))
  const total = kit.label(b({ at: [X0, 4.86, 0.4], anchor: 'left', size: 'l', text: '73,8 W × 10 s = 738 J' }))
  const frame = (w, watts) => outline([[X0, 0.02, 0.36], [X0, watts * W, 0.36], [X0 + w, watts * W, 0.36], [X0 + w, 0.02, 0.36]], c.text)
  const before = frame(10 * S, 73.8)
  // The first program leaves its outline while the second one runs.
  const BAR = 0.9
  const rival = frame(BAR, REF)
  const rivalLabel = kit.label(b({ at: [X0 + BAR + 0.2, REF * W - 0.12, 0.4], anchor: 'left', style: 'plain', text: t('first program: 64.8 W', '1er programme : 64,8 W') }))

  const wire = { on: [shelf, tube, supplyPlate, wirePlate, energyPlate, height, amount, energy], yaw: -8, pitch: 8, pad: 0.03 }
  const pour = { on: [shelf, tube, supplyPlate, wirePlate, height, amount], yaw: -10, pitch: 8 }
  const chip = { on: [sample, board, boardLabel, tileLabel, settings], yaw: -6, pitch: 7, pad: 0.03 }
  const power = { on: [board, boardLabel, settings, calcs, total], yaw: 5, pitch: 7, pad: 0.03 }
  const area = { on: [axes, axisLabels, seconds], yaw: 6, pitch: 7 }

  // Tiles follow a repeating pattern, so the number of rises per cycle is exact.
  let pattern = 0.5
  const tileState = (i, cycle, rate) => {
    const col = i % 10
    const row = Math.floor(i / 10)
    if (rate === 0.5) return (col + row + cycle) % 2
    if (rate === 0.25) return (((col + 2 * row + cycle) % 4) + 4) % 4 < 2 ? 1 : 0
    return (col + row) % 2
  }
  // The lesson runs two programs, then holds every tile still, then runs the first program again.
  const CALM = 10
  const STILL = 16
  const AGAIN = 19
  const isOn = (i, cycle, rate) => {
    if (cycle <= CALM) return tileState(i, cycle, 0.5)
    if (cycle <= AGAIN) return tileState(i, Math.min(cycle, STILL), 0.25)
    return tileState(i, cycle, rate)
  }

  const bill = (reason) => {
    const p = switching(voltage.target, clock.target, share.target)
    const leak = LEAK * voltage.target
    return `${reason} ${t('Total:', 'Total :')} ${n(p, 1)} + ${n(leak, 1)} = ${n(p + leak, 1)} W.`
  }
  const toggle = (label, spring, value, rest, on, off) => ({
    label,
    on: () => spring.target === value,
    run() {
      kit.goto(3, 3)
      const active = spring.target === value
      spring.to(active ? rest : value)
      if (spring === share) pattern = share.target
      extraCycles.to(extraCycles.target + clock.target / 2)
      kit.say(bill(active ? off : on))
    },
  })

  return {
    steps: [
      {
        title: t('Charge a wire', 'Charger un fil'),
        beats: [
          {
            shot: pour,
            say: t(
              'To write a 1, the supply pushes charge into the wire. Its **capacitance** sets the amount: 2 femtocoulombs (fC) for 1 V.',
              'Pour écrire un 1, l’alimentation pousse de la charge dans le fil. Sa **capacité** fixe la quantité : 2 femtocoulombs (fC) pour 1 V.',
            ),
          },
          {
            shot: wire,
            say: t(
              'Each charge leaves from a height of 1 V. The energy supplied is the area of the columns: **2 femtojoules (fJ)**.',
              'Chaque charge part d’une hauteur de 1 V. L’énergie fournie est la surface des colonnes : **2 femtojoules (fJ)**.',
            ),
          },
          {
            say: t(
              'At 0.5 V, half the charge is enough, and each unit costs half as much. The energy falls to a **quarter**: 0.5 fJ.',
              'À 0,5 V, il faut deux fois moins de charge, et chacune coûte deux fois moins. L’énergie tombe au **quart** : 0,5 fJ.',
            ),
          },
        ],
      },
      {
        title: t('Where the energy goes', 'Où part l’énergie'),
        beats: [
          {
            say: t(
              'Back to 1 V. The first charge falls into an empty wire. Almost all of its energy turns into **heat**.',
              'Retour à 1 V. La première charge tombe dans un fil vide. Presque toute son énergie devient de la **chaleur**.',
            ),
          },
          {
            say: t(
              'The level rises, so each new charge falls less. In the end **half** the energy is stored and half has heated the circuit.',
              'Le niveau monte, donc chaque charge tombe de moins haut. À la fin, **la moitié** est stockée, l’autre a chauffé le circuit.',
            ),
          },
          {
            say: t(
              'To write a 0, the wire empties. The stored half becomes heat too. One round trip costs **C × V² = 2 fJ**.',
              'Pour écrire un 0, le fil se vide. La moitié stockée chauffe à son tour. L’aller-retour coûte **C × V² = 2 fJ**.',
            ),
          },
        ],
      },
      {
        title: t('Billions of flips per second', 'Des milliards de bascules par seconde'),
        beats: [
          {
            shot: chip,
            say: t(
              'One block of the chip holds the equivalent of 40 million of these wires: **80 nF**. Each tile stands for 400,000 of them.',
              'Un bloc de la puce réunit l’équivalent de 40 millions de ces fils : **80 nF**. Un carreau en représente 400 000.',
            ),
          },
          {
            say: t(
              'At each clock cycle, some tiles fill up: they go from 0 to 1 and light up. Their share is the **activity**, here 50%.',
              'À chaque cycle d’horloge, des carreaux se chargent : ils passent de 0 à 1 et s’allument. Leur part est l’**activité**, ici 50 %.',
            ),
          },
          {
            shot: power,
            say: t(
              'At 0.90 V and 2 billion cycles per second, these flips draw 0.5 × 80 × 0.90² × 2 = **64.8 W**: the dynamic power.',
              'À 0,90 V et 2 milliards de cycles par seconde, ces bascules consomment 0,5 × 80 × 0,90² × 2 = **64,8 W** : la puissance dynamique.',
            ),
          },
          {
            say: t(
              'Another program, same chip, same clock. Only 25% of the tiles charge at each cycle: dynamic power falls to **32.4 W**.',
              'Autre programme, même puce, même fréquence. Seuls 25 % des carreaux se chargent à chaque cycle : la puissance dynamique tombe à **32,4 W**.',
            ),
          },
          {
            say: t(
              'Even when nothing flips, a **leakage** current remains: 0.90 V × 10 A = 9 W. With the first program, the total is **73.8 W**.',
              'Même quand rien ne bascule, un courant de **fuite** subsiste : 0,90 V × 10 A = 9 W. Avec le premier programme, le total fait **73,8 W**.',
            ),
          },
        ],
      },
      {
        title: t('Time and energy', 'Temps et énergie'),
        beats: [
          {
            shot: area,
            say: t(
              'Energy is an area: power × time. Leakage aside, 100 billion cycles at 2 GHz take 50 s and cost **3,240 J**.',
              'L’énergie est une surface : puissance × temps. Sans la fuite, 100 milliards de cycles à 2 GHz durent 50 s et coûtent **3 240 J**.',
            ),
          },
          {
            say: t(
              'At 4 GHz the same work takes half the time at twice the power. The area has not changed: **3,240 J**.',
              'À 4 GHz, le même travail dure deux fois moins, à puissance double. La surface n’a pas changé : **3 240 J**.',
            ),
          },
          {
            say: t(
              'But a faster clock often needs a higher voltage. At 1 V, the same work costs **4,000 J**.',
              'Mais une horloge plus rapide exige souvent plus de tension. À 1 V, le même travail coûte **4 000 J**.',
            ),
          },
          {
            shot: power,
            say: t(
              'The full bill at 0.90 V and 2 GHz: 64.8 W for the flips plus 9 W of leakage. In ten seconds, **738 J**.',
              'L’addition complète à 0,90 V et 2 GHz : 64,8 W pour les bascules et 9 W de fuite. En dix secondes, **738 J**.',
            ),
          },
        ],
      },
    ],
    explore: [3, 3, 1],
    hint: t(
      'Change one setting at a time. Before each try, predict what moves: the flips, the leakage, or both?',
      'Change un réglage à la fois. Avant chaque essai, prédis ce qui bouge : les bascules, la fuite, ou les deux ?',
    ),
    buttons: [
      toggle(
        t('Voltage 0.80 V', 'Tension 0,80 V'),
        voltage,
        0.8,
        0.9,
        t('Flips and leakage both fall. The cost of a flip follows V², so it drops faster.', 'Bascules et fuite baissent. Le prix d’une bascule suit V² : il chute donc plus vite.'),
        t('Back to 0.90 V.', 'Retour à 0,90 V.'),
      ),
      toggle(
        t('Clock 4 GHz', 'Fréquence 4 GHz'),
        clock,
        4,
        2,
        t('Twice as many flips per second, so twice the work in 10 s. Their power doubles, leakage does not move.', 'Deux fois plus de bascules par seconde, donc deux fois plus de travail en 10 s. Leur puissance double, la fuite ne bouge pas.'),
        t('Back to 2 GHz.', 'Retour à 2 GHz.'),
      ),
      toggle(
        t('Calmer program: 25%', 'Programme plus calme : 25 %'),
        share,
        0.25,
        0.5,
        t('Same chip, same clock, but half as many tiles light up. The pale ones stay at 1.', 'Même puce, même fréquence, mais deux fois moins de carreaux s’allument. Les pâles restent à 1.'),
        t('Back to 50% activity.', 'Retour à 50 % d’activité.'),
      ),
      toggle(
        t('Nothing flips: 0%', 'Rien ne bascule : 0 %'),
        share,
        0,
        0.5,
        t('Every tile keeps its value, the pale ones at 1. Yet the leakage remains.', 'Chaque carreau garde sa valeur, les pâles restent à 1. Pourtant la fuite continue.'),
        t('Back to 50% activity.', 'Retour à 50 % d’activité.'),
      ),
    ],
    reset() {
      voltage.set(0.9)
      clock.set(2)
      share.set(0.5)
      extraCycles.set(0)
      pattern = 0.5
    },
    update(k) {
      // ---- Steps 1 and 2: charge moves, and its height is its energy. ----
      wireStage.fade(1 - k(2, 0, 0.02, 0.22))
      energyPlate.fade(k(0, 1, 0, 0.15))
      const lowered = k(0, 2, 0.14, 0.55) * (1 - k(1, 0, 0.02, 0.2))
      const vA = 1 - 0.5 * lowered
      const top = vA * V1
      shelf.stretch((top - 0.24) / shelfTop)
      height.place(-9.7, top, 0.3).write(n(vA, 1) + ' V')
      const drain = k(1, 2, 0.16, 0.7)
      const back = k(1, 0, 0.02, 0.2)
      let landed = 0
      const trips = balls.map((ball, i) => {
        const filled = k.raw(0, 0, 0.16 + i * 0.08, 0.28 + i * 0.08)
        const removed = i < COUNT / 2 ? 0 : k(0, 2, 0.2 + (7 - i) * 0.07, 0.44 + (7 - i) * 0.07)
        const again = i ? k.raw(1, 1, 0.1 + (i - 1) * 0.095, 0.24 + (i - 1) * 0.095) : k.raw(1, 0, 0.3, 0.74)
        const u = filled * (1 - removed) * (1 - back) + again
        const roll = ease(u / 0.4)
        const drop = clamp((u - 0.4) / 0.6) ** 2
        const y = mix(top, seat(i), drop) - V1 * drain
        ball.place(mix(-7.5 - Math.floor(i / 2) * 0.52, tubeX, roll), y, mix(i % 2 ? -0.34 : 0.34, 0, roll)).fade(clamp((y + 0.1) / 0.25))
        // A charge counts once it has landed, and until it has left the tube.
        landed += removed > 0 ? clamp((u - 0.4) / 0.1) : clamp((u - 0.94) / 0.06)
        return { drop, again }
      })
      const reached = (landed / COUNT) * (1 - drain)
      level
        .place(tubeX + 0.42, Math.max(reached * V1, 0.28), 0.3)
        .write(n(reached, 2) + ' V')
        .fade(k(0, 0, 0.26, 0.32) * (1 - bump(k.raw(1, 0, 0, 0.3), 0.25)))
      amount.write(`charge ${n(2 * reached, 2)} fC`).fade(k(0, 0, 0.84, 0.94) * (1 - k(1, 0, 0, 0.1)))

      // Step 1: plain columns, as tall as the voltage of the supply.
      const leaving = 1 - k(1, 0, 0, 0.12)
      whole.forEach((item, i) => {
        const tall = stagger(k(0, 1, 0.2, 0.82), i, COUNT, 0.4) * vA
        const spare = i < COUNT / 2 ? 0 : k(0, 2, 0.2 + (7 - i) * 0.07, 0.38 + (7 - i) * 0.07)
        item.stretch(tall).fade(tall > 0.005 ? leaving * (1 - spare) : 0)
      })
      ghost.fade(0.75 * k(0, 2, 0.02, 0.12) * leaving)
      ghostLabel.fade(k(0, 2, 0.6, 0.72) * leaving)
      energy
        .write(lowered > 0.5 ? `1 fC × ${n(0.5)} V = ${n(0.5)} fJ` : '2 fC × 1 V = 2 fJ')
        .fade(k(0, 1, 0.76, 0.88) * leaving * (1 - bump(k.raw(0, 2, 0.12, 0.8), 0.15)))

      // Step 2: the fall leaves a red trace, and the height that remains is stored.
      balls.forEach((_, i) => {
        const { drop, again } = trips[i]
        const fall = again > 0 ? drop : 0
        const tall = V1 - seat(i)
        lost[i].place(colX(i), (V1 + seat(i)) / 2 + tall * (1 - fall), 0).stretch(fall).fade(fall > 0.01 ? 1 : 0)
        const settled = clamp((again - 0.85) / 0.15)
        const burnt = stagger(drain, COUNT - 1 - i, COUNT, 0.4)
        kept[i].stretch(settled).fade(settled > 0.01 ? 1 : 0).tone(c.alert, burnt).glow(0.35 * bump(burnt, 0.3))
      })
      const allHeat = k(1, 2, 0.6, 0.76) > 0.5
      heatLabel
        .write(allHeat ? t('C × V² = 2 fJ of heat', 'C × V² = 2 fJ de chaleur') : k.on(1, 0) ? t('heat', 'chaleur') : t('heat 1 fJ', 'chaleur 1 fJ'))
        .place(allHeat ? middle : k.on(1, 0) ? colX(0) : colX(2), V1 + 0.3, 0.3)
        .fade(k(1, 0, 0.62, 0.74) * (1 - bump(k.raw(1, 1, 0, 0.92), 0.08)) * (1 - bump(k.raw(1, 2, 0.6, 0.76), 0.45)))
      keptLabel.fade(k(1, 1, 0.84, 0.94) * (1 - k(1, 2, 0.1, 0.2)))

      // ---- Step 3: tiles flip at every cycle and draw power. ----
      chipStage.fade(k(2, 0, 0, 0.18))
      // Time counts clock cycles: 4, then 5, then 6 with the calmer program, then 6 more with a pause in the middle.
      const live = k.on(3, 3)
      const time =
        k.raw(2, 1, 0.16, 0.92) * 4 + k.raw(2, 2, 0.05, 0.95) * 5 + k.raw(2, 3, 0.06, 0.95) * 6 + k.raw(2, 4, 0.06, 0.96) * 6 + k.raw(3, 3, 0.04, 0.94) * 4 + extraCycles.value
      const cycle = Math.floor(time)
      const falling = ease((time - cycle) / 0.25)
      const rising = ease((time - cycle - 0.18) / 0.3)
      const wake = k(2, 0, 0.2, 0.85)
      const flipping = k(2, 1, 0.08, 0.16)
      const rate = live ? pattern : 0.5
      const away = k(3, 0, 0, 0.14) * (1 - k(3, 3, 0, 0.16))
      for (let i = 0; i < 100; i++) {
        const was = isOn(i, cycle, rate)
        const will = isOn(i, cycle + 1, rate)
        // Tiles that have just risen are amber. Tiles that stay at 1 are pale.
        const pale = was && (isOn(i, cycle - 1, rate) || (will && falling > 0.5))
        const on = was && will ? 1 : was ? 1 - falling : will ? rising : 0
        const lit = on * flipping
        if (i === TWIN) {
          const full = mix(1, on, flipping) * COUNT
          sampleBalls.forEach((ball, j) => ball.size(clamp(full - j)).fade(clamp((full - j) * 4)))
        }
        tiles.set(i, {
          color: pale ? c.metal : c.value,
          amount: lit * (pale ? 0.6 : 1),
          offset: [0, 0, 0.14 * lit],
          scale: stagger(wake, (i % 10) + Math.floor(i / 10), 19, 0.7),
        })
      }
      board.fade(1 - away)
      tiles.fade(1 - away)
      boardLabel.fade(k(2, 0, 0.6, 0.75) * (1 - away))
      const beside3 = 1 - k(2, 2, 0, 0.12)
      sample.fade(beside3)
      tileLabel.fade(k(2, 0, 0.72, 0.84) * beside3)
      const [v, f, s] = live ? [voltage.value, clock.value, share.value] : [0.9, 2, time < CALM ? 0.5 : time < STILL ? 0.25 : time < AGAIN ? 0 : 0.5]
      const changed = (value, rest) => (Math.abs(value - rest) > 0.004 ? c.value : c.text)
      settings
        .write(
          k.since(2, 2)
            ? [[t('activity ', 'activité ') + pct(s), c.value], [`   ${volts(v)} V`, changed(v, 0.9)], [`   ${n(f, 1)} GHz`, changed(f, 2)]]
            : [[t('activity ', 'activité ') + pct(s), c.value]],
        )
        .fade(k(2, 1, 0.3, 0.42) * (1 - away))

      // Power: a bar in step 3, then the left edge of an area in step 4.
      const watts = switching(v, f, s)
      const at2 = REF * W
      const final = k(3, 3, 0.05, 0.4)
      const program = mix((1 - 0.5 * k(2, 3, 0.22, 0.48)) * (1 - k(2, 4, 0.2, 0.34)), 1, k(2, 4, 0.66, 0.8))
      const bar = k(2, 2, 0.3, 0.8) * program * mix(at2, switching(voltage.value, clock.value, share.value) * W, final)
      const spread = k(3, 0, 0.2, 0.8)
      const fast = k.since(3, 1)
      const width = mix(BAR, 50 * S, spread)
      const firstWidth = mix(Math.min(width, half), 10 * S, final)
      lay(first, X0, 0, firstWidth, bar)
      const up = k(3, 1, 0.16, 0.46)
      const left = k(3, 1, 0.42, 0.78)
      const folded = 1 - k(3, 3, 0, 0.18)
      lay(second, mix(X0 + half, X0, left), up * at2, fast ? firstWidth + (half - firstWidth) * folded : Math.max(0, width - half), at2 * folded)
      const surcharge = switching(1, 4, 0.5) * W - 2 * at2
      const raised = k(3, 2, 0.24, 0.74)
      lay(extra, X0, at2 * (1 + folded), firstWidth, surcharge * raised * folded)
      const leak = LEAK * v
      const leakOn = k(2, 4, 0.32, 0.46) * (1 - k(3, 0, 0, 0.14)) + k(3, 3, 0.4, 0.6)
      lay(leaking, X0, bar, firstWidth, leak * W * leakOn)

      // Labels keep a minimum distance, so a very low bar stays readable.
      const beside = X0 + firstWidth + 0.2
      const tops = bar + leak * W
      const yFlips = Math.max(bar / 2, 0.5)
      const yLeak = Math.min(3.56, Math.max(bar + (leak * W) / 2 - 0.05, k.since(3) ? yFlips + 1.28 : mix(0.3, yFlips + 1.28, k(2, 4, 0.66, 0.8))))
      const yTotal = Math.max(tops + 0.7, final * 73.8 * W + 0.7, yLeak + 1.3)
      const leaving3 = 1 - k(3, 0, 0, 0.1)
      calcs[0]
        .write(`${n(s)} × ${C} × ${volts(v)}² × ${n(f, 1)}\n= ${n(watts, 1)} W`)
        .place(beside, yFlips, 0.4)
        .fade(k(2, 2, 0.6, 0.75) * (1 - bump(k.raw(2, 3, 0.1, 0.62), 0.2)) * (1 - k(2, 4, 0.12, 0.2) + k(2, 4, 0.78, 0.86)) * leaving3 + k(3, 3, 0.4, 0.5))
      calcs[1]
        .write(`${t('leak', 'fuite')} ${volts(v)} V × ${LEAK} A = ${n(leak, 1)} W`)
        .place(beside, yLeak, 0.4)
        .fade(k(2, 4, 0.42, 0.52) * leaving3 + k(3, 3, 0.56, 0.66))
      total
        .write(k.since(3) ? `${n(watts + leak, 1)} W × 10 s = ${n((watts + leak) * 10, 0)} J` : `${n(watts + leak, 1)} W`)
        .place(X0, yTotal, 0.4)
        .fade(k(2, 4, 0.84, 0.93) * leaving3 + k(3, 3, 0.72, 0.84))
      before.forEach((side) => side.fade(live ? 0.7 * clamp((Math.abs(watts + leak - 73.8) - 0.2) / 3) : 0))
      const first1 = k(2, 3, 0.12, 0.22) * (1 - k(2, 4, 0.02, 0.12))
      rival.forEach((side) => side.fade(0.8 * first1))
      rivalLabel.fade(k(2, 3, 0.4, 0.5) * first1)

      // Step 4: the same area in two shapes.
      const drawn = k(3, 0, 0.05, 0.25) * (1 - k(3, 3, 0, 0.12))
      axes.forEach((path) => path.fade(drawn))
      axisLabels.forEach((label) => label.fade(drawn))
      const stacked = left > 0.9
      const shownWatts = stacked ? 2 * REF + (surcharge / W) * raised : REF
      const shownTime = stacked ? 25 : 50
      job
        .write(`${n(shownWatts, 1)} W × ${n(shownTime, 0)} s\n= ${n(shownWatts * shownTime, 0)} J`)
        .place(X0 + mix(25 * S, half / 2, left), mix(at2 / 2, at2, left), 0.6)
        .fade(k(3, 0, 0.72, 0.84) * (1 - bump(k.raw(3, 1, 0.08, 0.96), 0.12)) * (1 - k(3, 3, 0, 0.1)))
      seconds
        .write(stacked ? t('25 s at 4 GHz', '25 s à 4 GHz') : t('50 s at 2 GHz', '50 s à 2 GHz'))
        .place(X0 + mix(25 * S, half / 2, left), -0.3, 1.1)
        .fade(k(3, 0, 0.72, 0.84) * (1 - bump(k.raw(3, 1, 0.08, 0.96), 0.12)) * (1 - k(3, 3, 0, 0.1)))
      const memory = k(3, 1, 0.5, 0.7) * (1 - k(3, 3, 0, 0.1))
      slower.forEach((side) => side.fade(memory))
      slowerLabel.fade(memory)
      dearer.fade(k(3, 2, 0.66, 0.78) * (1 - k(3, 3, 0, 0.1)))
    },
  }
}

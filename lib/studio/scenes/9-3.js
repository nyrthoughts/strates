// From bytes to heat: every cube is 20 joules. Cubes leave the card, fall into the water and pile up.
// The width of a pile is what shares the heat (water, then tokens), its height is the result (degrees, then joules per token).
export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, ease, stagger, bump } = kit
  // The narrow space of French thousands disappears at this size, so use a full one.
  const P = 0.36
  const CUBES = 40
  const FLOOR = -3
  const METER = 1.02
  const DECK = 2.02
  const DEGREE = (P * CUBES) / 10 / (800 / (4180 * 0.04)) // height of one degree, so that the pile and the thermometer agree
  const GLASS = 4.75
  const ICE = '#8fdcf2'

  // The learner can change the memory traffic (GB/s) and the water flow (0: 0.02, 1: 0.04, 2: 0.08 kg/s).
  const traffic = kit.smooth(1000)
  const flow = kit.smooth(1)
  const kilos = (g) => 0.02 * 2 ** g
  const power = (gb) => 760 + gb * 0.04
  const rise = (gb, g) => power(gb) / (4180 * kilos(g))
  const celsius = (v) => n(v) + t('°C', ' °C')
  const rate = (gb) => n(gb, 0) + t(' GB/s', ' Go/s')
  const watt = (v) => n(Math.round(v), 0) + ' W'

  // Top: the card, with its memory stack on the left and its chip on the right.
  const CACHE = 0.6
  const REGISTER = 2.2
  const mid = DECK + 1.1
  const board = kit.block({ at: [0, DECK - 0.1, -0.1], size: [10.9, 0.2, 1.9], color: c.base })
  const stack = [0, 1, 2, 3, 4].map((i) =>
    kit.block({ at: [-4.35, DECK + 0.21 + i * 0.43, 0], size: [1.8, 0.38, 1.5], color: c.memory }),
  )
  const memoryLabel = kit.label({ at: [-4.35, DECK + 2.25, 0], text: t('memory', 'mémoire'), color: c.memory, anchor: 'bottom' })
  const chip = kit.block({ at: [2.55, DECK + 1.13, -0.5], size: [5.6, 2.26, 0.4], color: c.deep })
  const chipLabel = kit.label({ at: [2.55, DECK + 2.35, 0], text: t('chip', 'puce'), color: c.compute, anchor: 'bottom' })
  const cache = kit.block({ at: [CACHE, mid, 0], size: [1.4, 1.7, 0.6], color: c.memory, face: 'front', text: 'cache', textSize: 0.42 })
  const register = kit.block({ at: [REGISTER, mid, 0], size: [1.5, 1.1, 0.5], color: c.memory, face: 'front', text: t('register', 'registre'), textSize: 0.34 })
  const units = [0, 1, 2, 3].map((i) =>
    kit.block({ at: [3.63 + 1.12 * (i % 2), mid + (i < 2 ? 0.46 : -0.46), 0], size: [1.04, 0.82, 0.18], color: c.compute, face: 'front', text: '×', textSize: 0.37 }),
  )
  const lanes = [0.6, 0, -0.6].map((dy) =>
    kit.path([[-3.45, mid + dy, 0], [0, mid + dy, 0]], { color: c.copper, width: 0.05, beads: 8 }),
  )
  const gate = kit.block({ at: [-3.1, mid, 0], size: [0.1, 2.1, 1.3], color: c.text })
  const counter = kit.block({ at: [-1.75, DECK + 2.62, 0.1], size: [2.8, 0.66, 0.4], color: c.deep, face: 'front', text: '0', textColor: c.value, textSize: 0.42 })
  const weight = [0, 1, 2, 3].map(() => kit.token({ at: [0, 0, 0], text: n(0.7), size: 'm' }))
  const local = [0, 1, 2, 3].map(() => kit.token({ at: [0, 0, 0], text: n(0.7), size: 'm' }))
  const long = kit.path([[-4.35, mid, 0.9], [CACHE, mid, 0.9]], { width: 0.01 })
  const inside = kit.path([[CACHE, mid, 0.9], [REGISTER, mid, 0.9]], { width: 0.01 })
  // Both sit on the front edge of the card, where they hide neither a wire nor a cube.
  const spared = kit.label({ at: [-1.75, DECK - 0.08, 0.95], text: t('3 trips saved', '3 trajets évités'), color: c.compute })
  const price = `${rate(1000)} × 40 pJ ${t('per byte', 'par octet')}`
  const cost = kit.label({ at: [-1.75, DECK - 0.08, 0.95], text: [price + ' = ', ['40 W', c.value]] })

  // Middle: the electricity meter. 40 slots of 20 W.
  const tray = kit.block({ at: [0, METER, -0.05], size: [P * 20 + 0.2, P * 2 + 0.16, 0.3], color: c.deep })
  const readout = kit.block({ at: [GLASS, METER, 0.1], size: [1.9, 0.88, 0.5], color: c.deep, face: 'front', text: '', textColor: c.value, textSize: 0.46 })
  const trayName = kit.label({ at: [0.2, METER, 0.3], style: 'plain', color: c.muted, text: t('electricity meter', 'compteur électrique') })
  const linkWatts = kit.label({ at: [-3.75, METER, 0.4], text: '40 W', color: c.value, anchor: 'right' })
  const restWatts = kit.label({ at: [1.9, DECK - 0.08, 0.95], text: t('other circuits: 760 W', 'autres circuits : 760 W'), color: c.compute })
  const energy = kit.cells({ at: [0, 0, 0.5], cols: CUBES, rows: 1, size: [0.3, 0.3, 0.3], gap: 0.06, color: c.compute })
  const refill = kit.cells({ at: [0, 0, 0.5], cols: CUBES, rows: 1, size: [0.3, 0.3, 0.3], gap: 0.06, color: c.compute })
  const second = kit.cells({ at: [0, 0, 0.5], cols: 36, rows: 1, size: [0.3, 0.3, 0.3], gap: 0.06, color: c.alert })
  // The same two parts, once the card has left the picture.
  const linkNow = kit.label({ at: [-2.3, METER + 0.52, 0.4], anchor: 'bottom', text: [rate(1000) + t(': ', ' : '), ['40 W', c.value]] })
  const restNow = kit.label({ at: [2, METER + 0.52, 0.4], anchor: 'bottom', text: '+ 760 W', color: c.compute })

  // Bottom: the cold plate and its water. The water volume is as wide as one second of flow is heavy.
  const plate = kit.block({ at: [0, 0.28, 0], size: [8, 0.5, 1.5], color: c.metal, metal: 0.6, rough: 0.35, face: 'front', text: t('cold plate', 'plaque froide'), textSize: 0.36 })
  const channel = kit.block({ at: [0, FLOOR + 1.52, -0.65], size: [7.7, 3.1, 0.3], color: c.deep })
  const water = kit.block({ at: [0, FLOOR + 1.5, 0.1], size: [P * 10 + 0.1, 3, 1], color: ICE, rough: 0.1, radius: 0.03, shadow: false })
  const streams = [0.55, 1.45, 2.35].map((y) =>
    kit.path([[-3.8, FLOOR + y, -0.44], [3.8, FLOOR + y, -0.44]], { color: ICE, width: 0.02, arrow: true, beads: 7, beadColor: ICE }),
  )
  const waterLabel = kit.label({ at: [-2.95, FLOOR + 2.35, 0.7], text: t('0.04 kg of water\nper second', '0,04 kg d’eau\npar seconde'), color: ICE })
  const cubeLabel = kit.label({ at: [3, FLOOR + 2.4, 0.7], size: 's', color: c.muted, text: '1 cube\n= 20 J' })
  const glass = kit.block({ at: [GLASS, FLOOR + 1.55, 0.3], size: [0.46, 3.2, 0.4], color: c.metal, radius: 0.18, shadow: false })
  const mercury = kit.block({ at: [GLASS, FLOOR + 1.5, 0.4], size: [0.22, 3, 0.36], color: c.alert, shadow: false })
  const bulb = kit.ball({ at: [GLASS, FLOOR - 0.22, 0.3], r: 0.36, color: ICE })
  const ticks = [0, 2, 4, 6, 8, 10].map((v) =>
    kit.block({ at: [GLASS - 0.23, FLOOR + v * DEGREE, 0.52], size: [0.2, 0.035, 0.05], color: c.text, shadow: false }),
  )
  const scale = [
    kit.label({ at: [GLASS - 0.36, FLOOR, 0.5], anchor: 'right', style: 'plain', size: 's', color: c.muted, text: '0' }),
    kit.label({ at: [GLASS, FLOOR + 3.12, 0.5], anchor: 'bottom', style: 'plain', size: 's', color: c.muted, text: '+' + celsius(10) }),
  ]
  const reading = kit.label({ at: [GLASS + 0.38, FLOOR, 0.4], anchor: 'left', size: 'l', color: c.alert, text: '+' + celsius(4.784) })
  const level = kit.block({ at: [0, FLOOR, 0.68], size: [1, 0.035, 0.03], color: c.alert, shadow: false })
  const formula = kit.label({ at: [0, FLOOR - 0.14, 0.7], anchor: 'top', text: `800 ÷ (${n(4180)} × ${n(0.04)}) = ${celsius(4.784)}` })

  // The same joules, shared between tokens. One column of cubes stands on 40 tokens.
  const PILES = [-2.5, 1.75]
  const bases = [
    kit.block({ at: [PILES[0], FLOOR - 0.26, 0.2], size: [P * 10, 0.52, 0.9], color: c.compute, face: 'front', text: '400 tokens', textSize: 0.34 }),
    kit.block({ at: [PILES[1], FLOOR - 0.26, 0.2], size: [P * 6, 0.52, 0.9], color: c.compute, face: 'front', text: '240 tokens', textSize: 0.34 }),
  ]
  const shares = [
    kit.label({ at: [PILES[0], FLOOR + 4 * P + 0.14, 0.5], anchor: 'bottom', text: ['800 J ÷ 400 = ', [t('2 J per token', '2 J par token'), c.compute]] }),
    kit.label({ at: [PILES[1], FLOOR + 6 * P + 0.14, 0.5], anchor: 'bottom', text: ['720 J ÷ 240 = ', [t('3 J per token', '3 J par token'), c.alert]] }),
  ]
  const legend = kit.label({ at: [-0.05, FLOOR + 0.5, 0.5], style: 'plain', size: 's', color: c.muted, text: '1 cube\n= 20 J' })
  // The height of the first pile, carried over to the second one.
  const reach = [PILES[0] + 5 * P, PILES[1] + 3 * P + 0.3]
  const same = kit.block({ at: [(reach[0] + reach[1]) / 2, FLOOR + 4 * P - 0.01, 0.7], size: [reach[1] - reach[0], 0.03, 0.03], color: c.text, shadow: false })
  const extra = kit.label({ at: [PILES[1] + 3 * P + 0.2, FLOOR + 5 * P, 0.5], anchor: 'left', size: 'l', color: c.alert, text: t('+50%', '+50 %') })

  const deck = [board, stack, memoryLabel, chip, chipLabel, cache, register, units, lanes, gate, counter].flat()
  const basin = [channel, water, streams, waterLabel, glass, bulb, ticks, scale].flat()
  const whole = { on: [stack, memoryLabel, chip, chipLabel, board, plate, readout, channel, bulb, glass], yaw: -10, pitch: 11, pad: 0.03 }
  const card = { on: [stack, memoryLabel, chip, chipLabel, board, counter, tray, readout, plate, linkWatts], yaw: -8, pitch: 11, pad: 0.03 }
  const cooling = { on: [tray, readout, plate, channel, bulb, glass, reading, formula, waterLabel, linkNow, restNow], yaw: -6, pitch: 8, pad: 0.03 }
  const piles = { on: [bases, shares, extra, [PILES[0] - 5 * P, FLOOR, 0.4, PILES[1] + 3 * P, FLOOR + 6 * P, 0.6]], yaw: -4, pitch: 8, pad: 0.05 }

  // Where a cube sits in the meter, in the water, and on the tokens.
  const slot = (i) => [(Math.floor(i / 2) - 9.5) * P, METER + (0.5 - (i % 2)) * P]
  const pile = (j, cols, x0 = 0) => [x0 + ((j % cols) - (cols - 1) / 2) * P, FLOOR + P / 2 + Math.floor(j / cols) * P]
  // Three widths of water: 5, 10 and 20 columns. From one to the next, half of the pile slides over the other half.
  const inWater = (i, g) => {
    const col = (CUBES - 1 - i) % 10
    const row = Math.floor((CUBES - 1 - i) / 10)
    const spots = [
      col < 5 ? pile(row * 5 + col, 5) : pile((row + 4) * 5 + col - 5, 5),
      pile(row * 10 + col, 10),
      row < 2 ? pile(row * 20 + col + 5, 20) : pile((row - 2) * 20 + (col < 5 ? col : col + 10), 20),
    ]
    const low = Math.min(1, Math.floor(g))
    const [a, b] = [spots[low], spots[low + 1]]
    return [mix(a[0], b[0], g - low), mix(a[1], b[1], g - low)]
  }
  const put = (cells, i, [x, y], state) => cells.set(i, { offset: [x - cells.homes[i].x, y, 0], ...state })

  const say = (why) => {
    const gb = traffic.target
    const g = flow.target
    kit.say(
      t(
        `The card draws ${n(power(gb), 0)} W and the water warms by ${celsius(rise(gb, g))}. `,
        `La carte absorbe ${n(power(gb), 0)} W et l’eau gagne ${celsius(rise(gb, g))}. `,
      ) + why,
    )
  }
  const waterEffect = [
    t(
      'Half the water shares the same heat, so the rise doubles. A chip that gets too hot slows down.',
      'Deux fois moins d’eau se partage la même chaleur : la hausse double. Une puce trop chaude ralentit.',
    ),
    t('This is the starting flow.', 'C’est le débit de départ.'),
    t('More water lowers the temperature, not the power.', 'Plus d’eau fait baisser la température, pas la puissance.'),
  ]

  return {
    steps: [
      {
        title: t('Moving a byte costs energy', 'Déplacer un octet coûte de l’énergie'),
        beats: [
          {
            shot: whole,
            say: t(
              'A weight, a number the model has learned, leaves **memory**. It passes through a cache to a register next to the arithmetic.',
              'Un poids, un nombre appris par le modèle, quitte la **mémoire**. Il passe par un cache puis rejoint un registre, près du calcul.',
            ),
          },
          {
            shot: card,
            say: t(
              'Put a counter at the memory exit. **1,000 GB** pass through it every second.',
              'Place un compteur à la sortie de la mémoire. **1 000 Go** la franchissent chaque seconde.',
            ),
          },
          {
            say: t(
              'Moving one byte costs 40 picojoules here. At 1,000 GB per second, the link draws **40 W**, or 40 joules each second.',
              'Déplacer un octet coûte ici 40 picojoules. À 1 000 Go par seconde, le lien absorbe **40 W**, soit 40 joules par seconde.',
            ),
          },
        ],
      },
      {
        title: t('Reuse saves trips', 'Réutiliser évite des trajets'),
        beats: [
          {
            shot: card,
            say: t(
              'Four multiplications need the same weight. Without reuse, it makes the trip from memory **four times**.',
              'Quatre multiplications ont besoin du même poids. Sans réutilisation, il fait **quatre fois** le trajet depuis la mémoire.',
            ),
          },
          {
            say: t(
              'The cache keeps it after one trip. **Three transfers** disappear, yet all four multiplications still take place.',
              'Le cache le garde après un seul trajet. **Trois transferts** disparaissent, mais les quatre multiplications ont toujours lieu.',
            ),
          },
          {
            say: t(
              'The electricity meter also counts the other circuits: 760 W. With the 40 W of the link, the card draws **800 W**.',
              'Le compteur électrique ajoute les autres circuits : 760 W. Avec les 40 W du lien, la carte absorbe **800 W**.',
            ),
          },
          {
            say: t(
              'Same text, half as many reads: the link drops to 20 W and the meter goes from 800 to **780 W**.',
              'Même texte, deux fois moins de lectures : le lien tombe à 20 W et le compteur passe de 800 à **780 W**.',
            ),
          },
        ],
      },
      {
        title: t('The water carries the heat away', 'L’eau emporte la chaleur'),
        beats: [
          {
            shot: cooling,
            say: t(
              'Back to 1,000 GB/s. In one second, the 800 joules drawn by the card end up as **heat** in the water.',
              'On revient à 1 000 Go/s. En une seconde, les 800 joules absorbés par la carte finissent en **chaleur** dans l’eau.',
            ),
          },
          {
            say: t(
              'It takes 4,180 J to warm 1 kg of water by 1°C. Here: 800 ÷ (4,180 × 0.04) = **4.78°C** warmer.',
              'Il faut 4 180 J pour réchauffer 1 kg d’eau de 1 °C. Ici : 800 ÷ (4 180 × 0,04) = **4,78 °C** de plus.',
            ),
          },
          {
            say: t(
              'Twice as much water shares the same heat: **+2.39°C**. The card still draws 800 W.',
              'Deux fois plus d’eau se partage la même chaleur : **+2,39 °C**. La carte absorbe toujours 800 W.',
            ),
          },
          {
            shot: piles,
            say: t(
              'In one second, 800 J give 400 tokens, at 2 J each. Slowed down, the card spends 720 J on 240 tokens: **3 J** each, 50% more.',
              'En une seconde, 800 J donnent 400 tokens, à 2 J chacun. Ralentie, la carte dépense 720 J pour 240 tokens : **3 J** chacun, 50 % de plus.',
            ),
          },
        ],
      },
    ],
    explore: [2, 1, 1],
    hint: t(
      'Halve the traffic, then double the water. Predict which one lowers the watts, and which one only lowers the degrees.',
      'Réduis le trafic de moitié, puis double l’eau. Prédis lequel fait baisser les watts, et lequel ne change que les degrés.',
    ),
    buttons: [
      {
        label: t('Traffic: 500 GB/s', 'Trafic : 500 Go/s'),
        on: () => traffic.target === 500,
        run() {
          kit.goto(2, 1)
          traffic.to(traffic.target === 500 ? 1000 : 500)
          say(
            traffic.target === 500
              ? t('Moving fewer bytes lowers both numbers.', 'Déplacer moins d’octets fait baisser les deux nombres.')
              : t('Traffic is back to 1,000 GB/s.', 'Le trafic revient à 1 000 Go/s.'),
          )
        },
      },
      ...[0, 1, 2].map((g) => ({
        label: t('Water: ', 'Eau : ') + n(kilos(g)) + ' kg/s',
        on: () => flow.target === g,
        run() {
          kit.goto(2, 1)
          flow.to(g)
          say(waterEffect[g])
        },
      })),
    ],
    reset() {
      traffic.set(1000)
      flow.set(1)
    },
    update(k) {
      // Settings of this instant.
      const gb = k.step < 2 ? 1000 * k(0, 1, 0.2, 0.6) - 500 * k(1, 3, 0.2, 0.5) : mix(500, traffic.value, k(2, 0, 0, 0.1))
      const g = mix(flow.value, 2, k(2, 2, 0.12, 0.78))
      const others = k(1, 2, 0.12, 0.74)
      const leave = k(2, 3, 0, 0.12)

      // Step 1. One weight, then a stream of bytes, then its cost.
      const ride = (token, u, unit) => {
        const a = clamp(u / 0.55)
        const b = clamp((u - 0.55) / 0.45)
        const end = units[unit].rest.position
        if (u < 0.55) token.place(long.at(ease(a)))
        else token.place(mix(CACHE, end.x, ease(b)), mix(mid, end.y, ease(b)), 0.9)
      }
      long.fade(0)
      inside.fade(0)
      weight.forEach((token) => token.fade(0))
      local.forEach((token) => token.fade(0))
      if (k.on(0, 0)) {
        const legs = [k(0, 0, 0.18, 0.45), k(0, 0, 0.52, 0.8)]
        weight[0].place(legs[1] > 0 ? inside.at(legs[1]) : long.at(legs[0])).fade(k(0, 0, 0.1, 0.16) * (1 - k(0, 0, 0.8, 0.84)))
        stack.forEach((layer) => layer.glow(0.5 * bump(k.raw(0, 0, 0.05, 0.3), 0.3)))
        cache.glow(bump(k.raw(0, 0, 0.38, 0.62), 0.3))
      }
      const landed = k(0, 0, 0.79, 0.84) * (1 - k(0, 1, 0, 0.1))
      if (landed > 0.5) register.write(register.initial + '\n' + n(0.7))
      register.tone(c.value, landed).glow(0.4 * landed)
      const stream = k.step === 1 && k.beat < 2 ? 0 : k(0, 1, 0.12, 0.25)
      lanes.forEach((lane, i) => lane.flow(k.seconds * 0.2 + i * 0.037, stream * (i === 1 ? clamp((gb - 500) / 300) : 1)))
      const trips = k.on(1, 0) ? [0, 1, 2, 3].filter((i) => k.raw(1, 0) > 0.2 + i * 0.16).length : k.on(1, 1) ? (k.raw(1, 1) > 0.2 ? 1 : 0) : 0
      counter
        .write(k.step === 1 && k.beat < 2 ? n(trips) + t(trips === 1 ? ' trip' : ' trips', trips > 1 ? ' trajets' : ' trajet') : rate(Math.round(gb / 10) * 10))
        .fade(k(0, 1, 0, 0.12))
      gate.fade(k(0, 1, 0, 0.12)).glow(0.5 * stream)
      // The operation first, then its result, then the cubes that result from it.
      const priced = k(0, 2, 0.3, 0.34) > 0.5
      cost.write(priced ? [price + ' = ', ['40 W', c.value]] : price).fade(k(0, 2, 0.1, 0.2) * (1 - k(1, 0, 0, 0.08)))

      // Step 2. Four trips, then one trip and four short ones.
      units.forEach((unit, i) => {
        const far = k(1, 0, 0.12 + i * 0.16 + 0.28, 0.12 + i * 0.16 + 0.34) * (1 - k(1, 1, 0, 0.08))
        const near = k(1, 1, 0.74 + i * 0.03, 0.8 + i * 0.03) * (1 - k(1, 2, 0, 0.08))
        const fed = Math.max(far, near)
        unit.tone(c.base, k.step === 1 && k.beat < 2 ? 1 - fed : 0).glow(0.5 * fed)
        if (fed > 0.5) unit.write('× ' + n(0.7))
        if (k.on(1, 0)) {
          const u = k.raw(1, 0, 0.12 + i * 0.16, 0.12 + i * 0.16 + 0.32)
          ride(weight[i], u, i)
          weight[i].fade(clamp(u * 12) * clamp((1 - u) * 12))
        }
        if (k.on(1, 1)) {
          const u = k.raw(1, 1, 0.5 + i * 0.03, 0.75 + i * 0.03)
          const end = unit.rest.position
          local[i].place(mix(CACHE, end.x, ease(u)), mix(mid, end.y, ease(u)), 0.9).fade(clamp(u * 12) * clamp((1 - u) * 12))
        }
      })
      if (k.on(1, 1)) weight[0].place(long.at(k(1, 1, 0.12, 0.4))).fade(k(1, 1, 0.08, 0.12) * (1 - k(1, 1, 0.42, 0.48)))
      const kept = k(1, 1, 0.4, 0.46) * (1 - k(1, 2, 0, 0.08))
      cache.write(kept > 0.5 ? 'cache\n' + n(0.7) : 'cache').tone(c.value, kept)
      if (kept > 0) cache.glow(0.4 * kept)
      spared.fade(k(1, 1, 0.8, 0.88) * (1 - k(1, 2, 0, 0.08)))

      // The meter fills with cubes: two for the link, 38 for everything else.
      const fallen = (i) => k.raw(2, 0, 0.16 + 0.38 * (1 - i / 39), 0.38 + 0.38 * (1 - i / 39))
      const regroup = k(2, 3, 0.1, 0.35)
      const half = clamp((gb - 500) / 500) // the cube that goes when the traffic is halved
      let paid = 0
      for (let i = 0; i < CUBES; i++) {
        const link = i < 2
        const born = link ? k(0, 2, 0.4 + 0.12 * (1 - i), 0.62 + 0.12 * (1 - i)) : stagger(others, i, CUBES, 0.8)
        if (born > 0.99) paid++
        const from = link ? [-1.9, mid - 0.4] : [mix(0.4, 5.2, (i - 2) / 37), mid - 0.3]
        const home = slot(i)
        const u = fallen(i)
        const down = inWater(i, g)
        const share = pile(CUBES - 1 - i, 10, PILES[0])
        const wet = [mix(home[0], down[0], ease(u)), mix(home[1], down[1], u * u)]
        const x = k.step < 2 ? mix(from[0], home[0], born) : mix(wet[0], share[0], regroup)
        const y = k.step < 2 ? mix(from[1], home[1], born * born) : mix(wet[1], share[1], regroup)
        const size = i === 0 && k.since(1, 3) ? half : 1
        put(energy, i, [x, y], {
          // Electricity enters the plate, heat comes out of it: the color changes while the plate hides the cube.
          color: u > 0.38 ? c.alert : link ? c.value : c.compute,
          amount: 1,
          scale: size * (k.step < 2 ? clamp(born * 8) : 1),
        })
        // The next second brings the next 40 cubes, so the meter never empties.
        put(refill, i, home, { color: link ? c.value : c.compute, scale: size })
      }
      refill.fade(k(2, 0, 0.8, 0.94) * (1 - leave)).dim(0.35)
      const watts = k.since(1, 3) ? power(gb) : 20 * paid
      // Nothing is measured before beat 3, so the display stays dark rather than showing a false 0.
      readout.write(k.since(0, 2) ? watt(watts) : '').glow(0.6 * bump(k.raw(1, 3, 0.2, 0.9), 0.2))
      const measuring = k(0, 2, 0.1, 0.2)
      trayName.write(measuring > 0.5 ? '1 cube = 20 W' : trayName.initial).fade(1 - k(1, 2, 0, 0.1))
      linkWatts.write(watt(gb * 0.04)).fade(k(0, 2, 0.76, 0.84) * (1 - k(2, 0, 0, 0.1)))
      restWatts.fade(k(1, 2, 0.74, 0.84) * (1 - k(2, 0, 0, 0.1)))
      const parts = k(2, 0, 0.04, 0.14) * (1 - leave)
      linkNow.write([rate(Math.round(gb / 10) * 10) + t(': ', ' : '), [watt(gb * 0.04), c.value]]).fade(parts)
      restNow.fade(parts)

      // Step 3. Heat in the water: the pile, the thermometer and the formula show the same number.
      const hot = k(2, 0, 0.35, 0.8)
      const dT = rise(gb, g)
      const read = k(2, 1, 0.25, 0.6)
      const still = 1 - clamp(Math.abs(g - Math.round(g)) * 12) // no formula while the flow changes
      water.object.scale.x = 2 ** (g - 1)
      water.fade(0.36).tone(c.alert, 0.6 * hot * clamp(dT / 9))
      streams.forEach((line, i) => line.fade(0.55).flow(k.seconds * 0.12 + i * 0.05))
      waterLabel.write(k.step < 2 ? t('water', 'eau') : t(`${n(kilos(g), 2)} kg of water\nper second`, `${n(kilos(g), 2)} kg d’eau\npar seconde`))
      cubeLabel.fade(k(2, 0, 0.12, 0.22) * (1 - leave))
      mercury.stretch((read * dT * DEGREE) / 3).fade(read > 0 ? 1 - leave : 0)
      glass.fade(0.3)
      bulb.tone(c.alert, clamp(read * 5))
      if (dT * read > 9) scale[1].fade(0) // the reading takes its place at the top of the glass
      reading.write('+' + celsius(dT * read)).move(0, read * dT * DEGREE, 0).fade(k(2, 1, 0.2, 0.3) * (1 - leave))
      // A line from the top of the pile to the thermometer: both have the same scale.
      const edge = (P * 5 * 2 ** g) / 2
      const span = (GLASS - 0.1 - edge) * k(2, 1, 0.05, 0.25)
      level.place(edge + span / 2, FLOOR + dT * DEGREE, 0.6).fade(span > 0.01 ? 1 - leave : 0)
      level.object.scale.x = Math.max(span, 0.001)
      formula.write(`${n(power(gb), 0)} ÷ (${n(4180, 0)} × ${n(kilos(g), 2)}) = ${celsius(dT)}`).fade(k(2, 1, 0.55, 0.65) * (1 - leave) * still)

      // One part of the machine at a time: the water waits for step 3, where the card gives way to it.
      const below = (1 - k(0, 1, 0, 0.12) + k(2, 0, 0, 0.12)) * (1 - leave)
      basin.forEach((item) => item.fade(item.opacity * below))
      const above = 1 - k(2, 0, 0, 0.12)
      deck.forEach((item) => item.fade(item.opacity * above))
      ;[tray, readout, plate].forEach((item) => item.fade(1 - leave))
      if (k.step < 2) plate.write(below > 0.5 ? plate.initial : '').dim(0.45 * (1 - below))
      // Trips are counted for a single weight, so the meter of the whole card steps back meanwhile.
      if (k.step === 1 && k.beat < 3) kit.focus(0.7 * k(1, 0, 0, 0.1) * (1 - k(1, 2, 0, 0.12)), deck, weight, local, spared, cost)

      // The last picture: the same cubes on 400 tokens, then a slower setting on 240.
      const slow = k.raw(2, 3, 0.42, 0.8)
      bases[0].fade(k(2, 3, 0.05, 0.2))
      bases[1].fade(k(2, 3, 0.36, 0.44))
      legend.fade(k(2, 3, 0.1, 0.2))
      shares[0].write([`${n(power(gb), 0)} J ÷ 400 = `, [n(power(gb) / 400) + t(' J per token', ' J par token'), c.compute]]).fade(k(2, 3, 0.35, 0.42))
      shares[1].fade(k(2, 3, 0.78, 0.84))
      for (let i = 0; i < 36; i++) {
        const u = clamp((slow - 0.5 * (i / 36)) / 0.5)
        const end = pile(i, 6, PILES[1])
        put(second, i, [end[0], mix(FLOOR + 2.8, end[1], u * u)], { scale: clamp(u * 8) })
      }
      second.fade(k.on(2, 3) ? 1 : 0)
      const compare = k(2, 3, 0.82, 0.9)
      same.move(0, ((power(gb) - 800) / 200) * P, 0).fade(compare * 0.9)
      extra.write('+' + n((1200 / power(gb) - 1) * 100, 0) + t('%', ' %')).fade(compare)
    },
  }
}

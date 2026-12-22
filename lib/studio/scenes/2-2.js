// One weight, 0.8, leaves the HBM for a compute circuit. Copies on the way save the long trip.
// Then three roads out of a GPU, drawn to scale, and the cost of starting a transfer.
export default function scene(kit) {
  const { t, n, colors: c, mix, stagger, bump } = kit
  // What happens to the copy in the L2 cache between two uses, and the size of the block, in MB.
  let keep = true
  let block = 4
  const MB = t(' MB', ' Mo')
  const GBs = t(' GB/s', ' Go/s')
  const reused = () => keep && block <= 50

  // ---- One GPU, seen from the front. The further right, the closer to the calculation ----
  const Y = 0.9
  const wall = kit.wall({ w: 13.8, h: 8.5, at: [0.15, 0.3] })
  // 80 cells for 80 GB, filled from the bottom.
  const shelf = kit.cells({ at: [-4.6, Y, 0.25], cols: 8, rows: 10, plane: 'wall', size: [0.34, 0.46, 0.42], gap: 0.06, color: '#2b4f75' })
  const rank = (i) => (9 - Math.floor(i / 8)) * 8 + (i % 8)
  const home = shelf.home(shelf.index(7, 5))
  const shelfName = kit.label({ at: [-4.6, 3.62, 0.4], anchor: 'bottom', text: t('HBM memory: 80 GB', 'Mémoire HBM : 80 Go'), color: c.memory })
  const filled = kit.label({ at: [-2.75, 2.75, 0.6], anchor: 'left', text: t('20 GB free', '20 Go libres'), color: c.memory })
  const model = kit.label({ at: [-2.75, -0.9, 0.6], anchor: 'left', text: t('model: 60 GB', 'modèle : 60 Go'), color: c.weight })

  // The road: 67 lines of 50 GB/s each, on a band that keeps them calm to the eye.
  kit.block({ at: [-1.2, Y, 0.01], size: [3.35, 5.16, 0.04], color: '#35566f', radius: 0.01, shadow: false })
  const road = kit.cells({ at: [-1.2, Y, 0.04], cols: 1, rows: 67, plane: 'wall', size: [3.35, 0.03, 0.03], gap: 0.047, color: '#3e617b', radius: 0.01, shadow: false })
  const traffic = kit.cells({ at: [-1.2, Y, 0.09], cols: 4, rows: 67, plane: 'wall', size: [0.34, 0.045, 0.05], gap: 0.032, color: c.weight, radius: 0.01, shadow: false })
  const roadName = kit.label({ at: [-1.2, 3.62, 0.4], anchor: 'bottom', text: n(3350) + GBs, color: c.value })

  const chip = kit.block({ at: [3.4, Y, 0.1], size: [6.3, 5.3, 0.2], color: c.deep, face: 'front' })
  const chipName = kit.label({ at: [3.3, 3.62, 0.4], anchor: 'bottom', text: t('Compute die', 'Puce de calcul'), color: c.compute })
  const l2 = kit.block({ at: [0.95, Y, 0.4], size: [1.15, 4.8, 0.4], color: c.base })
  // Every small cell is another SM. The large plate is one SM, opened up.
  const others = [2, -2].map((y) =>
    kit.cells({ at: [4.05, Y + y, 0.35], cols: 7, rows: 1, plane: 'wall', size: [0.54, 0.56, 0.3], gap: 0.09, color: '#23414f' }),
  )
  const sm = kit.block({ at: [4.05, Y, 0.25], size: [4.4, 3, 0.12], color: '#1d3a50' })
  const near = kit.block({ at: [2.55, Y, 0.45], size: [1.1, 1.7, 0.32], color: c.base })
  const register = kit.block({ at: [3.72, Y, 0.45], size: [0.98, 0.95, 0.32], color: c.base })
  const circuit = kit.block({ at: [5.25, Y, 0.5], size: [1.8, 1.7, 0.42], color: c.compute, face: 'front', text: '×', textSize: 0.38 })
  const l2Name = kit.label({ at: [0.95, 3.62, 0.4], anchor: 'bottom', text: t('L2 cache: 50 MB', 'Cache L2 : 50 Mo'), color: c.memory })
  const smName = kit.label({ at: [4.6, 3.62, 0.4], anchor: 'bottom', text: 'SM', color: c.compute })
  const nearName = kit.label({ at: [1.95, Y + 1.18, 0.7], anchor: 'left', text: t('shared memory: 228 KiB', 'mémoire partagée : 228 Kio'), color: c.memory, size: 's' })
  const registerName = kit.label({ at: [4.24, Y - 0.82, 0.7], anchor: 'right', text: t('register', 'registre'), color: c.memory, size: 's' })

  const input = kit.token({ at: [5.4, Y - 1.27, 0.9], text: t('input: 5', 'entrée : 5'), size: 's' })

  const cube = (at, text = n(0.8)) => kit.block({ at, size: [0.92, 0.8, 0.36], color: c.weight, face: 'front', text, textSize: 0.42 })
  const start = [-2.3, Y, 0.55]
  const inL2 = [0.95, Y, 0.8]
  const inNear = [2.55, Y, 0.8]
  const inRegister = [3.72, Y, 0.8]
  const inCircuit = [5.25, Y, 0.95]
  const weight = cube(start)
  const copyL2 = cube(inL2)
  const copyNear = cube(inNear)

  // The bill: what the HBM had to supply for three uses of the same block.
  const bill = [-4.65, -1.75, 1.15].map((x) => kit.block({ at: [x, -2.95, 0.25], size: [2.35, 1.25, 0.4], color: c.base, face: 'front', text: '', textSize: 0.46 }))
  const total = kit.block({ at: [4.65, -2.95, 0.3], size: [3.2, 1.25, 0.5], color: c.memory, face: 'front', text: '', textSize: 0.42 })
  const signs = [-3.2, -0.3, 2.65].map((x, i) => kit.label({ at: [x, -2.95, 0.5], text: i < 2 ? '+' : '=', style: 'plain', size: 'l' }))

  // ---- Three roads out of a GPU. Same scale: one line is 50 GB/s ----
  const map = kit.group({ at: [16, 0, 0] })
  const mapWall = kit.wall({ parent: map, w: 13, h: 7.7, at: [0, 0] })
  const gpu = kit.block({ parent: map, at: [-5.3, 0.05, 0.35], size: [1.6, 6.6, 0.7], color: c.compute, face: 'front', text: t('GPU 1\ndie', 'puce du\nGPU 1'), textSize: 0.33 })
  const PITCH = 0.042
  const lines = (y, count) =>
    kit.cells({ parent: map, at: [-0.4, y, 0.05], cols: 1, rows: count, plane: 'wall', size: [8, 0.026, 0.03], gap: PITCH - 0.026, color: count > 9 ? '#4f718a' : '#7fa3bb', radius: 0.008, shadow: false })
  // A load is as tall as its road. The single line is drawn a little taller, to stay visible.
  const load = (y, count) =>
    kit.cells({ parent: map, at: [-0.4, y, 0.12], cols: 1, rows: count, plane: 'wall', size: [1.1, count > 1 ? 0.034 : 0.07, 0.08], gap: PITCH - 0.034, color: c.value, radius: 0.01, shadow: false })
  const ROWS = [1.55, -1.15, -3]
  const lanes = [67, 9, 1]
  kit.block({ parent: map, at: [-0.4, ROWS[0], 0.01], size: [8, 67 * PITCH, 0.04], color: '#446579', radius: 0.01, shadow: false })
  const roads = lanes.map((count, i) => lines(ROWS[i], count))
  const loads = lanes.map((count, i) => load(ROWS[i], count))
  const ends = [
    [2.95, c.memory, t('its HBM', 'sa HBM')],
    [1.15, c.compute, 'GPU 2'],
    [1.15, c.base, t('server 2', 'serveur 2')],
  ].map(([h, color, text], i) => kit.block({ parent: map, at: [4.85, ROWS[i], 0.35], size: [2.4, h, 0.7], color, face: 'front', text, textSize: 0.38 }))
  const names = [
    [3.3, t('HBM: 67 lines, ', 'HBM : 67 lignes, ') + n(3350) + GBs],
    [-0.5, t('NVLink: 9 lines, ', 'NVLink : 9 lignes, ') + 450 + GBs],
    [-2.35, t('network: 1 line, ', 'réseau : 1 ligne, ') + 50 + GBs],
  ].map(([y, text]) => kit.label({ parent: map, at: [-0.4, y, 0.3], text }))
  const back = lines(-1.85, 9)
  const backLoad = load(-1.85, 9)
  const both = kit.label({ parent: map, at: [-0.4, -2.5, 0.3], text: [['450', c.value], t(' there + ', ' aller + '), ['450', c.value], t(' back = 900 GB/s', ' retour = 900 Go/s')] })

  // ---- Two messages on the 50 GB/s link. Each bar is the whole time of its message ----
  const board = kit.group({ at: [16, -10, 0] })
  const boardWall = kit.wall({ parent: board, w: 13, h: 7.4, at: [0, 0] })
  const L = 9
  const LEFT = -3.2
  const START = 5
  // The two bars have the same length, not the same scale. This sentence says it.
  const legend = kit.label({ parent: board, at: [LEFT + L / 2, 3.2, 0.3], style: 'plain', text: t('50 GB/s link. One bar = 100% of the time', 'Lien à 50 Go/s. Une barre = 100 % du temps') })
  const messages = [
    { y: 1.35, name: t('100 MB', '100 Mo'), size: [1.9, 1.5], move: 2000 },
    { y: -1.95, name: t('1 kB', '1 ko'), size: [1.1, 0.7], move: 0.02 },
  ].map(({ y, name, size, move }) => {
    const all = START + move
    const wait = (L * START) / all
    const bar = (x, length, color) =>
      kit.block({ parent: board, at: [x + length / 2, y, 0.35], size: [1.1, length, 0.6], color, turn: [0, 0, -Math.PI / 2], radius: 0.02 })
    return {
      track: kit.block({ parent: board, at: [LEFT + L / 2, y, 0.05], size: [L + 0.16, 1.26, 0.1], color: c.deep, face: 'front' }),
      parcel: kit.block({ parent: board, at: [-5.0, y, 0.4], size: [...size, 0.6], color: c.value, face: 'front', text: name, textSize: 0.4 }),
      bars: [bar(LEFT, wait, c.alert), bar(LEFT + wait, L - wait, c.value)],
      waits: kit.label({ parent: board, at: [LEFT, y + 1.06, 0.6], anchor: 'left', text: t('startup ', 'démarrage ') + '5 µs', color: c.alert }),
      moves: kit.label({ parent: board, at: [LEFT + L, y + 1.06, 0.6], anchor: 'right', text: t('transfer ', 'transfert ') + n(move) + ' µs', color: c.value }),
      sum: kit.label({ parent: board, at: [LEFT + L / 2, y - 1.08, 0.6], text: `5 + ${n(move)} = ${n(all)} µs`, size: 'l' }),
    }
  })

  const wide = { on: [shelf, chip, shelfName, chipName], yaw: -10, pitch: 7, pad: 0.03 }
  const side = { on: [shelf, chip, shelfName, chipName], yaw: 9, pitch: 7, pad: 0.03 }
  const inside = { on: [road, chip, l2Name, smName, nearName, registerName], yaw: -13, pitch: 8, pad: 0.03 }
  const count = { on: [shelf, chip, bill, total, shelfName, l2Name], yaw: 4, pitch: 6, pad: 0.03 }
  const compare = { on: [mapWall], yaw: -9, pitch: 6, pad: 0.02 }
  const time = { on: [boardWall], yaw: 5, pitch: 6, pad: 0.02 }

  const ask = (nextKeep, nextBlock, message) => () => {
    keep = nextKeep
    block = nextBlock
    kit.play(1, 2)
    kit.say(message)
  }

  return {
    steps: [
      {
        title: t('Start from main memory', 'Partir de la mémoire principale'),
        beats: [
          {
            shot: wide,
            say: t(
              'A **weight** is a learned number, here 0.8. A model has billions of them, stored in the GPU’s **HBM** memory.',
              'Un **poids** est un nombre appris, ici 0,8. Un modèle en compte des milliards, rangés dans la mémoire **HBM** du GPU.',
            ),
          },
          {
            shot: side,
            say: t(
              '**Capacity** is how much you can keep. One cell is 1 GB. This model fills 60 GB out of 80, so it fits.',
              'La **capacité** dit combien on peut garder. Une case vaut 1 Go. Ce modèle remplit 60 Go sur 80 : il tient.',
            ),
          },
          {
            shot: wide,
            say: t(
              '**Bandwidth** is how much moves per second: 3,350 GB/s. The circuits wait for what this road delivers.',
              'La **bande passante** dit combien on déplace par seconde : 3 350 Go/s. Les circuits attendent ce que cette route apporte.',
            ),
          },
        ],
      },
      {
        title: t('Move closer to the calculation', 'Se rapprocher du calcul'),
        beats: [
          {
            shot: wide,
            say: t(
              'First use. A copy of the weight leaves the HBM and stays in the **L2 cache**, which the SMs share.',
              'Premier usage. Une copie du poids quitte la HBM et reste dans le **cache L2**, que les SM se partagent.',
            ),
          },
          {
            shot: inside,
            say: t(
              'Inside one SM, a copy can stay in the **shared memory**. A **register** hands the weight to the circuit: 0.8 × 5 = **4**.',
              'Dans un SM, une copie peut rester en **mémoire partagée**. Un **registre** tend le poids au circuit : 0,8 × 5 = **4**.',
            ),
          },
          {
            shot: count,
            seconds: 12,
            say: t(
              'The same block is used three times. If its copy stays in the cache, the HBM supplies it only **once**. Otherwise, three times.',
              'Le même bloc sert trois fois. Si sa copie reste dans le cache, la HBM ne le fournit qu’**une fois**. Sinon, trois fois.',
            ),
          },
        ],
      },
      {
        title: t('Another GPU, another road', 'Un autre GPU, une autre route'),
        beats: [
          {
            shot: compare,
            say: t(
              'Each line moves 50 MB in 1 ms. The HBM has 67, **NVLink** has 9 towards another GPU, this network link has one.',
              'Une ligne déplace 50 Mo en 1 ms. La HBM en a 67, **NVLink** 9 vers un autre GPU, ce lien réseau une seule.',
            ),
          },
          {
            say: t(
              'The spec sheet says 900 GB/s for NVLink, but it adds both directions. One way, count on **450 GB/s**.',
              'La fiche annonce 900 Go/s pour NVLink, mais elle additionne l’aller et le retour. Dans un seul sens, compte **450 Go/s**.',
            ),
          },
          {
            shot: time,
            say: t(
              '100 MB at 50 GB/s: 5 µs to start, then 2,000 µs to transfer. Out of **2,005 µs**, the startup hardly counts.',
              '100 Mo à 50 Go/s : 5 µs de démarrage, puis 2 000 µs de transfert. Sur **2 005 µs**, le démarrage ne compte presque pas.',
            ),
          },
          {
            say: t(
              'For 1 kB, the transfer lasts 0.02 µs out of **5.02 µs**. Starting takes almost everything, so group small messages.',
              'Pour 1 ko, le transfert dure 0,02 µs sur **5,02 µs**. Le démarrage prend presque tout : groupe les petits messages.',
            ),
          },
        ],
      },
    ],
    explore: [1, 2, 1],
    hint: t(
      'The 4 MB block is used three times. Predict what the HBM must supply if you clear the cache between uses, then with an 80 MB block.',
      'Le bloc de 4 Mo sert trois fois. Prédis ce que la HBM doit fournir si tu vides le cache entre deux usages, puis avec un bloc de 80 Mo.',
    ),
    buttons: [
      {
        label: t('Keep the copy', 'Garder la copie'),
        on: () => keep && block === 4,
        run: ask(true, 4, t('The copy survives. Uses 2 and 3 start from the cache: 4 + 0 + 0 = 4 MB read from the HBM.', 'La copie reste. Les usages 2 et 3 partent du cache : 4 + 0 + 0 = 4 Mo lus dans la HBM.')),
      },
      {
        label: t('Clear the cache each time', 'Vider le cache à chaque fois'),
        on: () => !keep,
        run: ask(false, 4, t('Without a copy, every use makes the long trip: 4 + 4 + 4 = 12 MB read from the HBM.', 'Sans copie, chaque usage refait le long trajet : 4 + 4 + 4 = 12 Mo lus dans la HBM.')),
      },
      {
        label: t('80 MB block', 'Bloc de 80 Mo'),
        on: () => keep && block === 80,
        run: ask(true, 80, t('80 MB cannot fit in a 50 MB cache. In this model, each use reads everything again: 240 MB.', '80 Mo ne tiennent pas dans un cache de 50 Mo. Dans ce modèle, chaque usage relit tout : 240 Mo.')),
      },
    ],
    reset() {
      keep = true
      block = 4
    },
    update(k) {
      // Step 1. The model fills 60 cells, then one weight steps forward.
      const fill = k.raw(0, 0, 0.08, 0.5)
      const free = bump(k.raw(0, 1, 0.45, 1), 0.2)
      const used = bump(k.raw(0, 1, 0.12, 0.55), 0.25)
      // It goes back to its cell while the lesson talks about the whole memory, then leaves for good.
      const out = Math.max(k(0, 0, 0.58, 0.85) * (1 - k(0, 1, 0.02, 0.14)), k(1, 0, 0.14, 0.3))
      for (let i = 0; i < 80; i++) {
        const r = rank(i)
        const loaded = r < 60 ? stagger(fill, r, 60, 0.92) : 0
        const wave = r < 60 ? used : free
        shelf.set(i, { color: r < 60 ? c.weight : c.memory, amount: r < 60 ? loaded * 0.85 : 0.9 * free, offset: [0, 0, 0.28 * wave] })
      }
      model.fade(k(0, 1, 0.2, 0.35) * (1 - k(0, 2, 0, 0.1)))
      filled.fade(k(0, 1, 0.5, 0.65) * (1 - k(0, 2, 0, 0.1)))
      const flowing = k(0, 2, 0.14, 0.24) * (1 - k(1, 0, 0, 0.08))
      const trips = 3.2 * k.raw(0, 2, 0.14, 1)
      traffic.fade(flowing)
      if (flowing > 0)
        for (let i = 0; i < traffic.count; i++) {
          const [col, row] = [i % 4, Math.floor(i / 4)]
          const u = trips - 0.25 * col - 0.13 * ((row * 7) % 5)
          const x = -1.45 + 2.9 * (((u % 1) + 1) % 1)
          traffic.set(i, { offset: [x - (col - 1.5) * 0.372, 0, 0], scale: u > 0 ? 1 : 0 })
        }
      roadName.fade(k(0, 2, 0.12, 0.24) * (1 - k(1, 0, 0, 0.06)))
      // The capacity leaves the label when it is not the subject. The short name also fits on a phone.
      if (k.on(0, 2) || k.on(1, 2)) shelfName.write(t('HBM memory', 'Mémoire HBM'))

      // Step 2. The weight travels right. Each stop lights up when it holds a copy.
      const named = [k(1, 0, 0.07, 0.16), k(1, 1, 0.04, 0.14), k(1, 1, 0.34, 0.44)]
      const again = k(1, 2, 0, 0.06)
      l2Name.fade(named[0])
      nearName.fade(named[1] * (1 - again))
      registerName.fade(named[2] * (1 - again))
      chipName.fade(1 - k(1, 0, 0, 0.06))
      smName.fade(named[0])
      const sharing = k(1, 0, 0.72, 0.84) * (1 - k(1, 1, 0.02, 0.14))
      others.forEach((row) => row.tone(c.compute, 0.7 * sharing))
      const legs = [k(1, 0, 0.32, 0.66), k(1, 1, 0.12, 0.3), k(1, 1, 0.4, 0.52), k(1, 1, 0.6, 0.72)]
      const stops = [start, inL2, inNear, inRegister, inCircuit]
      const at = legs.reduce((p, leg, i) => p.map((v, axis) => mix(v, stops[i + 1][axis], leg)), start)
      // Leaving a copy, the weight dips or rises, so the two never read as one number.
      at[1] += -0.9 * hump(legs[1]) + 0.5 * hump(legs[2])
      weight.place(...at.map((v, axis) => mix([home.x, home.y, 0.5][axis], v, out))).size(mix(0.35, 1, out)).fade(Math.min(1, out * 8) * (1 - k(1, 1, 0.69, 0.73)))
      copyNear.fade(k(1, 1, 0.28, 0.32) * (1 - again))
      near.tone(c.memory, 0.75 * k(1, 1, 0.28, 0.34) * (1 - again))
      register.tone(c.memory, 0.75 * k(1, 1, 0.5, 0.56) * (1 - again))
      input.fade(k(1, 1, 0.46, 0.56) * (1 - again))

      // Three uses of the same block. The first one always crosses the road. The next ones start from the copy, if there is one.
      const size = () => n(block) + MB
      const trips3 = reused() ? [[0.1, 0.42], [0.5, 0.65], [0.73, 0.88]] : [[0.1, 0.34], [0.4, 0.62], [0.68, 0.9]]
      const uses = trips3.map(([from, to]) => k.raw(1, 2, from, to))
      const long = (i) => i === 0 || !reused()
      const inUse = k.on(1, 2) ? uses.findIndex((u) => u > 0 && u < 1) : -1
      // A long trip reaches the L2 at half time.
      const reached = (i) => kit.ease((uses[i] - 0.48) / 0.06)
      const left = (i) => kit.ease((uses[i] - 0.9) / 0.1)
      const held = block > 50 ? 0 : reused() ? reached(0) : Math.max(...uses.map((_, i) => reached(i) * (1 - left(i))))
      const l2Holds = k.since(1, 2) ? Math.max(1 - again, held) : k(1, 0, 0.64, 0.7)
      const tooBig = block > 50 && k.since(1, 2)
      copyL2.fade(l2Holds)
      if (again > 0.5) copyL2.write(size())
      l2.tone(tooBig ? c.alert : c.memory, 0.75 * (tooBig ? again : l2Holds))
      if (inUse >= 0) {
        const u = uses[inUse]
        const origin = [home.x, home.y, 0.5]
        let p
        let scale = 1
        const over = (v) => {
          p = inL2.map((x, axis) => mix(x, inCircuit[axis], kit.ease(v)))
          p[1] += 1.2 * hump(kit.ease(v))
        }
        if (!long(inUse)) over(u)
        else if (u < 0.12) {
          p = origin.map((v, axis) => mix(v, start[axis], kit.ease(u / 0.12)))
          scale = mix(0.35, 1, kit.ease(u / 0.12))
        } else if (u < 0.5) p = start.map((v, axis) => mix(v, inL2[axis], kit.ease((u - 0.12) / 0.38)))
        else over((u - 0.56) / 0.44)
        weight.place(p[0], p[1], p[2] + 0.2).size(scale).write(size()).fade(Math.min(1, long(inUse) ? u * 30 : 1, (1 - u) * 14))
      }

      // The circuit is red while it waits, green while it calculates. Its word and its color change together.
      const starts = [...trips3.map(([from]) => from).slice(1), 2]
      const served = trips3.map(([, to], i) => k(1, 2, to, to + 0.02) * (starts[i] > 1 ? 1 : 1 - k(1, 2, starts[i], starts[i] + 0.02)))
      const waiting =
        k.step === 0
          ? 1 - k(0, 2, 0.5, 0.58)
          : k.on(1, 0)
            ? k(1, 0, 0, 0.1)
            : k.on(1, 1)
              ? 1 - k(1, 1, 0.71, 0.76)
              : k.on(1, 2)
                ? again * (1 - Math.max(...served))
                : 0
      const entering = (k.on(1, 1) && legs[3] > 0.25) || (inUse >= 0 && uses[inUse] > (long(inUse) ? 0.86 : 0.7))
      const pulse = Math.max(...trips3.map(([, to]) => bump(k.raw(1, 2, to, Math.min(1, to + 0.1)), 0.3)))
      circuit.tone(c.alert, 0.95 * waiting).glow(0.6 * Math.max(bump(k.raw(1, 1, 0.7, 1), 0.3), pulse))
      circuit.write(waiting > 0.5 ? (entering ? '' : t('waits', 'attend')) : k.on(1, 1) ? `${n(0.8)} × 5\n= 4` : t('computes', 'calcule'))

      // The bill of the three uses. A use costs the HBM something when the block has crossed the road.
      if (tooBig) l2Name.write(t('L2: 50 MB < 80 MB', 'L2 : 50 Mo < 80 Mo'), c.alert)
      // The bill arrives once the camera has made room for it.
      const billed = k(1, 2, 0.07, 0.14)
      const paid = uses.map((u, i) => (long(i) ? reached(i) : kit.ease((u - 0.92) / 0.08)))
      const cost = uses.map((_, i) => (long(i) ? block : 0))
      bill.forEach((item, i) => {
        item
          .write(paid[i] > 0.5 ? `${t('use ', 'usage ')}${i + 1}\n${n(cost[i])}${MB}` : `${t('use ', 'usage ')}${i + 1}`)
          .tone(cost[i] ? c.value : c.compute, paid[i])
          .fade(billed)
      })
      signs.forEach((sign) => sign.fade(billed))
      const sum = cost.reduce((value, x, i) => value + (paid[i] > 0.5 ? x : 0), 0)
      total.write(`${t('read from HBM', 'lu dans la HBM')}\n${n(sum)}${MB}`).fade(billed).glow(0.6 * bump(k.raw(1, 2, 0.88, 1), 0.3))

      // Step 3. One load per line leaves at the same time, on roads of very different widths.
      const go = k.raw(2, 0, 0.2, 0.72)
      loads.forEach((item, i) => item.move(mix(-3.45, 3.45, go)).fade(k(2, 0, 0.14, 0.2) * (1 - k(2, 0, 0.7, 0.76)) * (i < 3 ? 1 : 0)))
      const landed = k(2, 0, 0.7, 0.78)
      ends.forEach((end, i) => {
        const amount = [3350, 450, 50][i]
        if (landed > 0.5 && k.on(2, 0)) end.write(`${end.initial}\n+ ${n(amount)}${MB}`)
        end.glow(0.5 * bump(k.raw(2, 0, 0.7, 1), 0.3))
      })
      names.forEach((label, i) => label.fade(k(2, 0, 0.06 + 0.04 * i, 0.16 + 0.04 * i) * (i === 2 ? 1 - k(2, 1, 0.02, 0.12) : 1)))
      const twoWays = k(2, 1, 0.12, 0.26)
      if (k.on(2, 1)) kit.focus(0.75 * twoWays, mapWall, gpu, ends[1], roads[1], loads[1], names[1], back, backLoad, both)
      ;[roads[2], ends[2]].forEach((item) => item.fade(1 - k(2, 1, 0.02, 0.12)))
      back.fade(twoWays)
      both.fade(k(2, 1, 0.55, 0.7))
      const cycle = 2 * k.raw(2, 1, 0.2, 0.95)
      const beat = cycle % 1
      if (k.on(2, 1)) loads[1].move(mix(-3.45, 3.45, beat)).fade(twoWays * bump(beat, 0.1))
      backLoad.move(mix(3.45, -3.45, beat)).fade(k.on(2, 1) ? twoWays * bump(beat, 0.1) : 0)

      legend.fade(k(2, 2, 0.04, 0.16))
      messages.forEach(({ track, parcel, bars, waits, moves, sum: whole }, i) => {
        const b = 2 + i
        // Time runs from left to right: the wait first, then the transfer.
        const first = i ? k(2, b, 0.14, 0.62) : k(2, b, 0.18, 0.24)
        const then = i ? k(2, b, 0.62, 0.68) : k(2, b, 0.26, 0.74)
        // The small message is already there, dimmed: a comparison is coming.
        const here = k(2, 2, 0.02, 0.12)
        track.fade(here * (i ? mix(0.4, 1, k(2, 3, 0, 0.12)) : 1))
        parcel.fade(here * (i ? mix(0.3, 1, k(2, 3, 0, 0.12)) : 1)).glow(0.6 * bump(k.raw(2, b, 0.02, 0.4), 0.3))
        bars[0].stretch(first).fade(first * 20)
        bars[1].stretch(then).fade(then * 20)
        waits.fade(k(2, b, i ? 0.3 : 0.2, i ? 0.4 : 0.3))
        moves.fade(k(2, b, i ? 0.68 : 0.5, i ? 0.76 : 0.62))
        whole.fade(k(2, b, 0.8, 0.88))
      })
      // The last picture gives both calculations the same light.
      if (k.on(2, 3)) kit.focus(0.45 * k(2, 3, 0, 0.12) * (1 - k(2, 3, 0.84, 0.95)), boardWall, legend, Object.values(messages[1]).flat())
    },
  }

  // Rises from 0 to 1, then falls back to 0: the height of a jump.
  function hump(u) {
    return 4 * u * (1 - u)
  }
}

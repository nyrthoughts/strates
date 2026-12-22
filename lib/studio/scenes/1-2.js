import { BoxGeometry, Color, InstancedMesh, Matrix4, MeshStandardMaterial } from 'three'

// A loading dock for capacity, bandwidth and latency, then double rulers for the units,
// then time drawn as bars, to compare one large request with a hundred small ones.
export default function scene(kit) {
  const { t, n, colors: c, mix, stagger, bump } = kit
  // A line never starts with a colon, and a number never leaves its unit.
  // Without WebGL, faces are sorted by their centre. Only a view from the front, or from above, stays correct.
  const view = (yaw, pitch) => (kit.flat ? { yaw: 0, pitch: pitch > 30 ? 88 : 0 } : { yaw, pitch })
  const GB = t('GB', 'Go')
  const MB = t('MB', 'Mo')
  const TB = t('TB', 'To')

  // Horizontal bars whose two ends move freely. Each one is { from, to, y, h, z, d, color }.
  const matrix = new Matrix4()
  const shade = new Color()
  const bars = (count, parent) => {
    const material = new MeshStandardMaterial({ color: '#ffffff', metalness: 0.05, roughness: 0.46, envMapIntensity: 0.5 })
    const mesh = new InstancedMesh(new BoxGeometry(1, 1, 1), material, count)
    for (let i = 0; i < count; i++) mesh.setColorAt(i, shade.set(c.value))
    mesh.frustumCulled = false
    mesh.receiveShadow = true
    const item = kit.custom(mesh, { parent })
    item.draw = (list) => {
      for (let i = 0; i < count; i++) {
        const bar = list[i]
        if (!bar || bar.to - bar.from < 1e-4) matrix.makeScale(0, 0, 0)
        else {
          const { from, to, y, h, z = 0.1, d = 0.2, color } = bar
          matrix.makeScale(to - from, h, d).setPosition((from + to) / 2, y, z)
          mesh.setColorAt(i, shade.set(color))
        }
        mesh.setMatrixAt(i, matrix)
      }
      mesh.instanceMatrix.needsUpdate = true
      mesh.instanceColor.needsUpdate = true
      return item
    }
    return item
  }

  // ---- The dock: 1 crate is 1 GB, 1 lane carries 1 GB per second -------------------------------------------
  const dock = kit.group()
  const LANES = [0, 1, 2, 3].map((i) => (i - 1.5) * 1.06)
  const [FAR, NEAR] = [5.1, 4.04]
  const TOP = 0.57
  const crate = (at) =>
    kit.block({ parent: dock, at, size: [0.88, 0.8, 0.88], color: c.value, text: `1 ${GB}`, textSize: 0.34 })
  const store = kit.block({ parent: dock, at: [-4.57, 0, 0], size: [2.3, 0.32, 4.5], color: c.base })
  const memory = kit.block({ parent: dock, at: [4.57, 0, 0], size: [2.3, 0.32, 4.5], color: c.base })
  const slotAt = (i) => [i < 4 ? FAR : NEAR, kit.flat ? 0.34 : 0.17, LANES[i % 4]]
  const slots = Array.from({ length: 8 }, (_, i) =>
    kit.block({ parent: dock, at: slotAt(i), size: [0.92, 0.06, 0.92], color: c.deep, shadow: false }),
  )
  const belt = kit.block({ parent: dock, at: [0, -0.04, 0], size: [6.5, 0.22, 4.5], color: c.plate, rough: 0.8 })
  const lanes = LANES.map((z) =>
    kit.path([[-3.1, 0.1, z], [3.1, 0.1, z]], { parent: dock, color: c.muted, width: 0.018, arrow: true }),
  )
  const crates = Array.from({ length: 8 }, (_, i) => crate([i < 4 ? -NEAR : -FAR, TOP, LANES[i % 4]]))
  const twins = [2, 3].map((i) => crate([-NEAR, TOP, LANES[i]]))
  const copies = crates.map(() => crate([-2.75, TOP, 0]))
  const gate = kit.block({ parent: dock, at: [-3.15, 0.5, 0], size: [0.24, 0.9, 4.5], color: c.alert })
  const request = kit.token({ parent: dock, at: [4, 1.3, LANES[3]], text: t('request', 'requête'), size: 'l' })
  const firstByte = kit.block({ parent: dock, at: [-2.9, 0.3, LANES[3]], size: [0.32, 0.32, 0.32], color: c.value })
  const storeName = kit.label({ parent: dock, at: [-4.57, 0.6, -2.5], anchor: 'bottom', size: 'm', color: c.value, text: t('storage\n2 GB file', 'stockage\nfichier de 2 Go') })
  const memoryName = kit.label({ parent: dock, at: [4.57, 0.6, -2.5], anchor: 'bottom', size: 'm', color: c.memory, text: t('memory\n8 GB capacity', 'mémoire\ncapacité 8 Go') })
  const beltName = kit.label({ parent: dock, at: [0, 0.6, -2.5], anchor: 'bottom', size: 'l', color: c.value, text: `4 ${GB}/s` })
  const result = kit.label({ parent: dock, at: [0, 0.6, 0], size: 'l', color: c.compute, text: t('8 GB ÷ 4 GB/s = 2 s', '8 Go ÷ 4 Go/s = 2 s') })
  // A time strip runs along the front edge.
  const SPAN = 5.72
  const strip = kit.block({ parent: dock, at: [0, 0, 2.95], size: [SPAN * 2 + 0.1, 0.2, 0.5], color: c.deep })
  const clock = bars(1, dock)
  const ticks = [0, 1, 2].map((s) =>
    kit.label({ parent: dock, at: [(s - 1) * SPAN * 0.97, 0, 3.35], anchor: 'top', size: 'm', style: 'plain', text: `${s} s` }),
  )
  const asked = kit.label({ parent: dock, at: [-SPAN + 0.5, 0, 3.35], anchor: 'top', size: 'm', style: 'plain', text: t('request', 'requête') })
  const received = kit.label({ parent: dock, at: [SPAN - 0.75, 0, 3.35], anchor: 'top', size: 'm', style: 'plain', text: t('first byte', 'premier octet') })
  const latency = kit.label({ parent: dock, at: [0, 0, 3.35], anchor: 'top', size: 'l', style: 'plain', color: c.alert, text: t('latency', 'latence') })

  // ---- Units: the same bar between two rulers ---------------------------------------------------------------
  const ruler = ({ max, value, marks, top, bottom, step }) => {
    const parent = kit.group()
    const at = (v) => -5 + (10 * v) / max
    const boards = [1.55, -1.55].map((y) => kit.block({ parent, at: [-0.7, y, 0], size: [12.6, 1.2, 0.16], color: c.base }))
    const rail = kit.block({ parent, at: [-0.7, 0, 0], size: [12.6, 1.7, 0.12], color: c.deep })
    const notches = bars(marks.length * 2, parent)
    const names = [0, 1].map((side) =>
      marks.map((v, i) =>
        kit.label({ parent, at: [at(v), side ? -1.68 : 1.68, 0.12], size: 'm', style: 'plain', text: (side ? bottom : top).mark(v, i) }),
      ),
    )
    const units = [top, bottom].map(({ unit }, side) =>
      kit.label({ parent, at: [-6.15, side ? -1.55 : 1.55, 0.12], size: 'm', style: 'plain', color: side ? c.compute : c.value, text: unit }),
    )
    const bar = bars(1, parent)
    const above = kit.label({ parent, at: [at(value), 2.3, 0.1], anchor: 'bottom', size: 'xl', color: c.value, text: top.name })
    const below = kit.label({ parent, at: [at(value), -2.3, 0.1], anchor: 'top', size: 'xl', color: c.compute, text: bottom.name })
    const factor = kit.label({ parent, at: [-1, 0, 0.3], size: 'l', text: step })
    return {
      parent,
      shot: { on: [boards, above, below], ...view(-9, 9), pad: 0.04 },
      draw(k, beat) {
        const grow = k(1, beat, 0.16, 0.5)
        const turn = k(1, beat, 0.6, 0.7)
        notches.draw(
          [0, 1].flatMap((side) =>
            marks.map((v) => ({ from: at(v) - 0.02, to: at(v) + 0.02, y: side ? -1.1 : 1.1, h: 0.26, z: 0.1, d: 0.06, color: c.metal })),
          ),
        )
        units[1].fade(mix(0.25, 1, turn))
        names[1].forEach((label) => label.fade(mix(0.25, 1, turn)))
        names[0].forEach((label) => label.dim(0.5 * turn))
        bar.draw([{ from: at(0), to: at(value * grow), y: 0, h: 1.3, z: 0.14, d: 0.24, color: c.value }])
        above.place(at(value * grow), 2.3, 0.1).write(top.count(value * grow))
        factor.fade(k(1, beat, 0.5, 0.58))
        below.fade(turn).lift(0.5 * (1 - turn))
      },
    }
  }
  const rate = ruler({
    max: 4000,
    value: 3350,
    marks: [0, 1000, 2000, 3000, 4000],
    step: '÷ 1 000'.replace(' 000', t(',000', ' 000')),
    top: { unit: `${GB}/s`, name: `${n(3350)} ${GB}/s`, mark: (v) => n(v), count: (v) => `${n(Math.round(v / 10) * 10)} ${GB}/s` },
    bottom: { unit: `${TB}/s`, name: `${n(3.35)} ${TB}/s`, mark: (v) => n(v / 1000) },
  })
  const delay = ruler({
    max: 0.03,
    value: 0.025,
    marks: [0, 0.01, 0.02, 0.03],
    step: '× 1 000'.replace(' 000', t(',000', ' 000')),
    top: { unit: 's', name: `${n(0.025, 3)} s`, mark: (v) => n(v), count: (v) => `${n(v, 3)} s` },
    bottom: { unit: 'ms', name: '25 ms', mark: (v) => n(Math.round(v * 1000)) },
  })

  // Eighty bits per second, packed by eight.
  const bits = kit.group()
  const brick = kit.cells({ parent: bits, at: [0, 0.75, 0], cols: 10, rows: 8, size: [0.84, 0.3, 0.34], gap: 0.12, color: c.base, plane: 'wall' })
  const bytes = Array.from({ length: 10 }, (_, i) =>
    kit.block({ parent: bits, at: [(i - 4.5) * 0.96, -1.72, 0.05], size: [0.92, 0.74, 0.5], color: c.compute, face: 'front', text: `1 ${GB}`, textSize: 0.35 }),
  )
  const bitName = kit.label({ parent: bits, at: [-4.8, 2.95, 0], anchor: 'left', size: 'xl', color: c.value, text: '80 Gb/s' })
  const byteName = kit.label({ parent: bits, at: [4.8, 2.95, 0], anchor: 'right', size: 'xl', color: c.compute, text: `80 ÷ 8 = 10 ${GB}/s` })
  const oneBit = kit.label({ parent: bits, at: [-5, 2.22, 0.1], anchor: 'right', size: 'm', style: 'plain', color: c.value, text: '1 Gb' })
  const eightBits = kit.label({ parent: bits, at: [-5, -1.72, 0.1], anchor: 'right', size: 'm', style: 'plain', color: c.compute, text: '8 Gb =' })
  const bitShot = { on: [brick, bytes, bitName, byteName, oneBit, eightBits], ...view(8, 9), pad: 0.04 }

  // ---- Time as bars. One line lasts 21 ms, and the next line continues it, as in a book ---------------------
  let requests = 100
  let bandwidth = 10
  let startup = 2
  const VOLUME = 100
  const LINE = 21
  const UNIT = 10 / LINE
  const copy = () => VOLUME / bandwidth
  const waiting = (count) => count * startup
  const totalOf = (count) => waiting(count) + copy()
  const ms = (v, digits = 1) => `${n(v, digits)} ms`
  const time = kit.group()
  // Alone, the single request fills the picture. Then its card shrinks to make room for the hundred.
  const TALL = { h: 4.9, bar: 3.2, bars: 2.3, name: 1.62 }
  const SHORT = { h: 2.7, bar: 4.3, bars: 1.1, name: 3.33 }
  const oneCard = kit.wall({ parent: time, at: [0, 5.6 - TALL.h / 2], w: 10.9, h: TALL.h })
  const manyCard = kit.wall({ parent: time, at: [0, 0.72], w: 10.9, h: 4.16 })
  const rows = Array.from({ length: 10 }, (_, i) => 1.95 - i * 0.3)
  const grooves = bars(11, time)
  const single = bars(4, time)
  const many = bars(260, time)
  const head = kit.block({ parent: time, at: [0, 0, 0.24], size: [0.06, 0.32, 0.1], color: c.text })
  const tallHead = kit.block({ parent: time, at: [0, TALL.bar, 0.24], size: [0.1, TALL.bars + 0.2, 0.1], color: c.text })
  const requestName = (count) =>
    t(
      `${n(count)} request${count > 1 ? 's' : ''} of ${n(VOLUME / count)} ${MB}`,
      `${n(count)} requête${count > 1 ? 's' : ''} de ${n(VOLUME / count)} ${MB}`,
    )
  const account = (count, wait, copied, digits) => [
    `${requestName(count)}${t(': ', ' : ')}`,
    [ms(wait, digits), c.alert],
    ' + ',
    [ms(copied, digits), c.value],
    ' = ',
    // While the clock runs, the total adds the two rounded numbers on screen.
    [ms(digits === 0 ? Math.round(wait) + Math.round(copied) : wait + copied, digits), c.compute],
  ]
  const singleName = kit.label({ parent: time, at: [-5, 5.24, 0.1], anchor: 'left', size: 17, style: 'plain', text: account(1, 2, 10) })
  const manyName = kit.label({ parent: time, at: [-5, 2.42, 0.1], anchor: 'left', size: 17, style: 'plain', text: account(100, 200, 10) })
  const startupName = kit.label({ parent: time, at: [-5, TALL.name, 0.1], anchor: 'left', size: 'm', style: 'plain', color: c.alert, text: t('startup', 'démarrage') })
  const division = () => t(`copy: ${VOLUME} MB ÷ ${n(bandwidth)} GB/s`, `copie : ${VOLUME} Mo ÷ ${n(bandwidth)} Go/s`)
  const copyName = kit.label({ parent: time, at: [-2.9, TALL.name, 0.1], anchor: 'left', size: 'm', style: 'plain', color: c.value, text: division() })
  const scale = kit.label({ parent: time, at: [5, -1.12, 0.1], anchor: 'right', size: 's', style: 'plain', color: c.muted, text: t('one line = 21 ms', 'une ligne = 21 ms') })

  // Cuts the first `until` milliseconds of `count` requests into bars, line after line.
  function schedule(count, until, lineAt, h) {
    const list = []
    const add = (start, end, color) => {
      let a = start
      const stop = Math.min(end, until)
      while (stop - a > 1e-6) {
        const line = Math.floor(a / LINE + 1e-9)
        const b = Math.min(stop, (line + 1) * LINE)
        list.push({ from: -5 + (a - line * LINE) * UNIT, to: -5 + (b - line * LINE) * UNIT, y: lineAt(line), h, z: 0.14, d: 0.16, color })
        a = b
      }
    }
    const each = copy() / count
    for (let i = 0; i < count; i++) {
      const start = i * (startup + each)
      add(start, start + startup, c.alert)
      add(start + startup, start + startup + each, c.value)
    }
    return list
  }
  // Startup and copy already spent after `now` milliseconds.
  function spent(count, now) {
    const each = copy() / count
    const over = Math.min(count, Math.floor(now / (startup + each) + 1e-9))
    const wait = over * startup + (over < count ? Math.min(startup, now - over * (startup + each)) : 0)
    return [wait, now - wait]
  }

  // ---- Two tasks: one after the other, or at the same time --------------------------------------------------
  const pair = kit.group()
  const pairWall = kit.wall({ parent: pair, at: [0.3, 1.6], w: 11.2, h: 5.5 })
  const at = (s) => -4.9 + s * 3.05
  const pairRows = [2.75, 0.75, -0.3]
  const pairGrooves = bars(3, pair)
  const pairNames = [
    kit.label({ parent: pair, at: [at(0), 3.62, 0.1], anchor: 'left', size: 'l', style: 'plain', text: t('one after the other', 'l’un après l’autre') }),
    kit.label({ parent: pair, at: [at(0), 1.62, 0.1], anchor: 'left', size: 'l', style: 'plain', text: t('at the same time', 'en même temps') }),
  ]
  const tasks = [
    [at(1), 0, t('read: 2 s', 'lire : 2 s'), 0, 2],
    [at(2.5), 0, t('compute: 1 s', 'calculer : 1 s'), 2, 3],
    [at(1), 1, t('read: 2 s', 'lire : 2 s'), 0, 2],
    [at(0.5), 2, t('compute: 1 s', 'calculer : 1 s'), 0, 1],
  ].map(([x, row, text, from, to]) => ({
    from,
    to,
    bar: kit.block({
      parent: pair,
      at: [x, pairRows[row], 0.14],
      size: [at(to) - at(from) - 0.05, 0.78, 0.2],
      color: to - from === 2 ? c.value : c.compute,
      face: 'front',
      text,
      textSize: 0.42,
      radius: 0.04,
    }),
  }))
  const pairTotals = [
    kit.label({ parent: pair, at: [at(3) + 0.18, pairRows[0], 0.3], anchor: 'left', size: 'xl', style: 'plain', color: c.compute, text: '3 s' }),
    kit.label({ parent: pair, at: [at(3) + 0.18, 0.22, 0.3], anchor: 'left', size: 'xl', style: 'plain', color: c.compute, text: '2 s' }),
  ]
  const cursor = kit.block({ parent: pair, at: [at(0), 1.2, 0.3], size: [0.06, 4.1, 0.06], color: c.text })

  const spaceShot = { on: [store, memory, belt, storeName, memoryName], ...view(0, 60), pad: 0.03 }
  const dockShot = { on: [store, memory, belt, strip, storeName, memoryName, beltName, ticks, asked, latency, received], ...view(0, 47), pad: kit.flat ? 0.05 : 0.02 }
  const oneShot = { on: [oneCard, singleName, startupName, copyName], ...view(-5, 6), pad: 0.03 }
  const timeShot = { on: [oneCard, manyCard, singleName, manyName, scale], ...view(-5, 6), pad: 0.01 }
  const pairShot = { on: [pairWall, pairNames, pairTotals], ...view(6, 7), pad: 0.02 }

  const sum = (count) =>
    t(
      `${n(count)} requests: ${ms(waiting(count))} of startup + ${ms(copy())} of copy = ${ms(totalOf(count))}.`,
      `${n(count)} requêtes : ${ms(waiting(count))} de démarrage + ${ms(copy())} de copie = ${ms(totalOf(count))}.`,
    )
  const replay = (why) => {
    kit.play(2, 3)
    kit.say(`${sum(requests)} ${why}`)
  }

  return {
    steps: [
      {
        title: t('Three questions, three units', 'Trois questions, trois unités'),
        beats: [
          {
            shot: spaceShot,
            say: t(
              '**Capacity** is what a memory can hold. Here it is 8 GB, all of it free, so the 2 GB file fits.',
              'La **capacité** est le volume qu’une mémoire peut contenir. Ici, 8 Go, tous libres : le fichier de 2 Go tient.',
            ),
          },
          {
            shot: dockShot,
            say: t(
              'This link can carry four 1 GB crates in one second. This rate, **4 GB/s**, is its **bandwidth**.',
              'Ce lien peut transporter quatre caisses de 1 Go par seconde. Ce débit, **4 Go/s**, est sa **bande passante**.',
            ),
          },
          {
            say: t(
              '**Latency** is a duration between two events. Here, from the read **request** to the first byte received.',
              'La **latence** est une durée entre deux événements. Ici, de la demande de lecture, ou **requête**, au premier octet reçu.',
            ),
          },
        ],
      },
      {
        title: t('Read the units precisely', 'Lire les unités sans deviner'),
        beats: [
          {
            shot: rate.shot,
            say: t(
              '1 TB is 1,000 GB. The bar does not move, only the ruler changes: 3,350 GB/s = **3.35 TB/s**.',
              '1 To vaut 1 000 Go. La barre ne bouge pas, seule la règle change : 3 350 Go/s = **3,35 To/s**.',
            ),
          },
          {
            shot: bitShot,
            say: t(
              'Small b means bit, capital B means byte. A byte packs **8 bits**, so 80 Gb/s is 10 GB/s.',
              'Gb compte des bits, Go des octets. Un octet réunit **8 bits**, donc 80 Gb/s font 10 Go/s.',
            ),
          },
          {
            shot: delay.shot,
            say: t(
              'One second is 1,000 milliseconds. So 0.025 s is easier to read as **25 ms**.',
              'Une seconde contient 1 000 millisecondes. 0,025 s se lit donc plus facilement **25 ms**.',
            ),
          },
        ],
      },
      {
        title: t('Startup time + volume ÷ bandwidth', 'Démarrages + volume ÷ débit'),
        beats: [
          {
            shot: dockShot,
            say: t(
              '8 GB cross four at a time. Divide the volume by the rate: 8 ÷ 4 = **2 seconds**.',
              '8 Go passent quatre par quatre. Divise le volume par le débit : 8 ÷ 4 = **2 secondes**.',
            ),
          },
          {
            shot: pairShot,
            say: t(
              'Add a 1 s computation to this 2 s read. One after the other: **3 s**. At the same time: **2 s**, the longer one.',
              'À ces 2 s de lecture s’ajoute 1 s de calcul. L’un après l’autre : **3 s**. En même temps : **2 s**, la plus longue.',
            ),
          },
          {
            shot: oneShot,
            get say() {
              return t(
                `Now read 100 MB at ${n(bandwidth)} GB/s. Wait ${ms(startup)} to start, then copy for ${ms(copy())}: **${ms(totalOf(1))}**.`,
                `Lis 100 Mo à ${n(bandwidth)} Go/s. Le démarrage prend ${ms(startup)}, la copie ${ms(copy())} : **${ms(totalOf(1))}** en tout.`,
              )
            },
          },
          {
            shot: timeShot,
            get say() {
              return t(
                `Same 100 MB, cut into ${n(requests)} requests in a row. Each one pays the startup again: **${ms(totalOf(requests))}** in total.`,
                `Les mêmes 100 Mo en ${n(requests)} requêtes successives. Chacune paie son démarrage : **${ms(totalOf(requests))}** en tout.`,
              )
            },
          },
        ],
      },
    ],
    explore: [2, 3, 1],
    hint: t(
      'Predict what shortens the 100 requests most: fewer requests, a faster link or a shorter startup. Then try all three.',
      'Prédis ce qui raccourcit le plus les 100 requêtes : en faire moins, un lien plus rapide ou un démarrage plus court. Puis essaie.',
    ),
    buttons: [
      {
        label: t('10 requests, not 100', '10 requêtes au lieu de 100'),
        on: () => requests === 10,
        run() {
          requests = requests === 10 ? 100 : 10
          replay(
            requests === 10
              ? t('Ten times fewer waits for the same data.', 'Dix fois moins d’attentes pour les mêmes données.')
              : t('The waits are back.', 'Les attentes sont revenues.'),
          )
        },
      },
      {
        label: t('Link 10 times faster', 'Débit 10 fois plus grand'),
        on: () => bandwidth === 100,
        run() {
          bandwidth = bandwidth === 100 ? 10 : 100
          replay(
            bandwidth === 100
              ? t('Only the copy gets shorter. The waits stay.', 'Seule la copie raccourcit. Les attentes restent.')
              : t('The copy takes 10 ms again.', 'La copie reprend 10 ms.'),
          )
        },
      },
      {
        label: t('Startup 10 times shorter', 'Démarrage 10 fois plus court'),
        on: () => startup === 0.2,
        run() {
          startup = startup === 0.2 ? 2 : 0.2
          replay(
            startup === 0.2
              ? t('Each request pays 0.2 ms, and every one of them benefits.', 'Chaque requête ne paie plus que 0,2 ms, et toutes y gagnent.')
              : t('Each request pays 2 ms again.', 'Chaque requête paie de nouveau 2 ms.'),
          )
        },
      },
    ],
    reset() {
      requests = 100
      bandwidth = 10
      startup = 2
    },
    update(k) {
      // Each picture leaves before the next one arrives.
      const enter = (s, b) => k(s, b, 0.07, 0.18)
      const leave = (s, b) => 1 - k(s, b, 0, 0.09)
      const loading = k.since(2, 0)
      dock.fade(loading ? enter(2, 0) * leave(2, 1) : leave(1, 0))
      rate.parent.fade(enter(1, 0) * leave(1, 1))
      bits.fade(enter(1, 1) * leave(1, 2))
      delay.parent.fade(enter(1, 2) * leave(2, 0))
      time.fade(enter(2, 2))
      pair.fade(enter(2, 1) * leave(2, 2))

      // The dock.
      const passing = k(0, 1, 0.16, 0.8)
      const asking = k(0, 2, 0, 0.1)
      const waitK = k.raw(0, 2, 0.14, 0.86)
      const moving = k(2, 0, 0.18, 0.84)
      // While the link shows its rate, the file waits in the background.
      const aside = loading ? 0 : 0.75 * k(0, 1, 0.02, 0.1) * (1 - asking)
      storeName.dim(aside)
      crates.forEach((item, i) => item.fade(loading || i === 2 || i === 3 ? 1 : 0).dim(loading ? 0.6 * kit.clamp((moving * 2 - (i < 4 ? 0 : 1)) * 5) : aside))
      copies.forEach((item, i) => {
        if (loading) {
          // The first four fill second 1, the other four fill second 2.
          const u = kit.clamp(moving * 2 - (i < 4 ? 0 : 1))
          const [x, , z] = slotAt(i)
          item.place(mix(i < 4 ? -NEAR : -FAR, x, u), TOP, z).fade(u > 0 ? 1 : 0)
        } else item.place(-2.75 + 5.5 * passing, 0.5, LANES[i % 4]).fade(i < 4 ? k(0, 1, 0.06, 0.14) * (1 - asking) : 0)
      })
      twins.forEach((item, i) => {
        const u = stagger(k(0, 0, 0.2, 0.75), i, 2, 0.3)
        const [x, , z] = slotAt(i + 2)
        item
          .place(mix(-NEAR, x, u), TOP + 1.5 * 4 * u * (1 - u), z)
          .fade(kit.clamp(u * 8) * (1 - k(0, 1, 0, 0.12)))
      })
      slots.forEach((slot, i) => slot.tone(c.memory, 0.35 * bump(k.raw(0, 0, 0.02 + i * 0.015, 0.2 + i * 0.015), 0.3)))
      memory.tone(c.memory, 0.3)
      const go = k(0, 2, 0.14, 0.34)
      const open = k(0, 2, 0.58, 0.66)
      const arrive = k(0, 2, 0.64, 0.86)
      gate
        .fade(loading ? 0 : asking * (1 - k(0, 2, 0.62, 0.68)))
        .lift(-0.8 * open)
        .glow(bump(k.raw(0, 2, 0.34, 0.6), 0.2))
      request.place(mix(4, -2.2, go), 1.3 + 0.2 * go, LANES[3]).fade(loading ? 0 : asking * (1 - k(0, 2, 0.5, 0.58)))
      firstByte
        .place(mix(-2.9, 4.04, arrive), 0.34, LANES[3])
        .fade(loading ? 0 : kit.clamp(arrive * 12))
        .glow(1)
      storeName.write(loading ? t('storage\n8 GB file', 'stockage\nfichier de 8 Go') : t('storage\n2 GB file', 'stockage\nfichier de 2 Go'))
      memoryName.write(k(2, 0, 0.84, 0.9) > 0.5 ? t('memory\nfull', 'mémoire\npleine') : t('memory\n8 GB capacity', 'mémoire\ncapacité 8 Go'))
      const rated = loading ? 1 - k(2, 0, 0.8, 0.88) : k(0, 1, 0.02, 0.1) * (1 - asking)
      beltName.fade(rated)
      result.fade(k(2, 0, 0.84, 0.92))
      lanes.forEach((lane) => lane.fade(loading ? 1 : mix(0.35, 1, k(0, 1, 0, 0.1))))

      // The time strip counts seconds, or the wait between two events.
      const timed = loading ? 1 : k(0, 1, 0.02, 0.1) * (1 - asking)
      ticks.forEach((label) => label.fade(timed))
      strip.fade(loading ? 1 : k(0, 1, 0.02, 0.1))
      const START = -SPAN * 0.97
      const reach = loading ? moving : k.on(0, 2) ? waitK : passing / 2
      clock
        .draw([{ from: START, to: START + 2 * SPAN * 0.97 * reach, y: 0.13, h: 0.1, z: 2.95, d: 0.36, color: k.on(0, 2) ? c.alert : c.value }])
        .fade(k.on(0, 2) || loading ? 1 : k(0, 1, 0.1, 0.16))
      asked.fade(loading ? 0 : asking)
      latency.fade(loading ? 0 : k(0, 2, 0.3, 0.4))
      received.fade(loading ? 0 : k(0, 2, 0.84, 0.9))

      // The units.
      rate.draw(k, 0)
      delay.draw(k, 2)
      for (let col = 0; col < 10; col++) {
        const pack = stagger(k(1, 1, 0.2, 0.78), col, 10, 0.5)
        for (let row = 0; row < 8; row++)
          brick.set(brick.index(col, row), { offset: [0, (row - 3.5) * 0.115 * pack, 0], color: c.value, amount: pack })
        bytes[col].fade(kit.clamp(pack * 2 - 1)).lift(0.4 * (1 - pack))
      }
      oneBit.lift(-0.4 * stagger(k(1, 1, 0.2, 0.78), 0, 10, 0.5))
      eightBits.fade(k(1, 1, 0.26, 0.34))
      byteName.fade(k(1, 1, 0.78, 0.86))

      // The time bars.
      const first = totalOf(1) * k(2, 2, 0.18, 0.7)
      const all = totalOf(requests) * k(2, 3, 0.25, 0.86)
      const tight = k(2, 3, 0, 0.18)
      const shown = k(2, 3, 0.15, 0.23)
      const fit = (key) => mix(TALL[key], SHORT[key], tight)
      oneCard.stretch(fit('h') / TALL.h).lift(TALL.h - fit('h'))
      single.draw(schedule(1, first, () => fit('bar'), fit('bars')))
      many.draw(schedule(requests, all, (line) => rows[line], 0.23))
      grooves.draw([
        { from: -5, to: 5, y: fit('bar'), h: fit('bars') + 0.08, z: 0.03, d: 0.06, color: c.deep },
        ...rows.map((y) => ({ from: -5, to: shown > 0.98 ? 5 : -5, y, h: 0.255, z: 0.03, d: 0.06, color: c.deep })),
      ])
      manyCard.fade(shown)
      scale.fade(shown)
      startupName.place(-5, fit('name'), 0.1)
      copyName.write(division()).place(Math.max(-2.9, -5 + startup * UNIT), fit('name'), 0.1).fade(first > startup ? 1 : 0)
      singleName.write(account(1, ...spent(1, first), first < totalOf(1) ? 0 : 1))
      manyName.write(account(requests, ...spent(requests, all), all < totalOf(requests) ? 0 : 1)).fade(shown)
      const line = Math.max(0, Math.ceil(all / LINE - 1e-6) - 1)
      head.place(-5 + (all - line * LINE) * UNIT, rows[line], 0.24).fade(k(2, 3, 0.23, 0.26) * (1 - k(2, 3, 0.86, 0.92)))
      tallHead.place(-5 + first * UNIT, TALL.bar, 0.24).fade(1 - k(2, 2, 0.7, 0.76))

      // The two orders.
      const now = 3 * k(2, 1, 0.18, 0.78)
      pairGrooves.draw(pairRows.map((y) => ({ from: at(0), to: at(3), y, h: 0.88, z: 0.03, d: 0.06, color: c.deep })))
      tasks.forEach(({ bar, from, to }) => bar.dim(1 - kit.clamp((now - from) / (to - from))))
      pairTotals[0].fade(kit.clamp((now - 2.96) * 25))
      pairTotals[1].fade(kit.clamp((now - 1.98) * 12))
      cursor.place(at(now), 1.2, 0.3).fade(1 - k(2, 1, 0.8, 0.86))
    },
  }
}

import { tr } from '@/lib/locale'
export function hardwareScene(api, id) {
  const { T, root, box, cyl, line, tag, group, pickable, feedback, seek } = api
  const ink = '#0e2337',
    deep = '#102c3a',
    steel = '#42657b',
    silver = '#accbd5',
    white = '#eaf8ff',
    teal = '#2cd4c2',
    cyan = '#75f7ea',
    copper = '#cf7042',
    orange = '#ff843a',
    gold = '#ffc56b',
    cream = '#fff1b3'
  const clamp = (x) => Math.max(0, Math.min(1, x))
  const ease = (x) => {
    const a = clamp(x)
    return a * a * (3 - 2 * a)
  }
  const frac = (x) => x - Math.floor(x)
  const color = (m, c, k = 0) => {
    m.material.color.set(c)
    if (m.material.emissive) {
      m.material.emissive.set(c)
      m.material.emissiveIntensity = k
    }
  }
  function block(p, x, y, z, w, h, d, c, k = 0, b = 0) {
    const m = box(p, x, y, z, w, h, d, c, b)
    if (k) color(m, c, k)
    return m
  }
  const led = (p, x, y, z, c = gold, s = 0.13) => block(p, x, y, z, s, s, s, c, 0.72)
  const label = (p, x, y, z, s, c = white, h = 0.36) => tag(p, x, y, z, s, c, h)
  function trace(p, path, c = steel, w = 0.018) {
    line(p, path, c, w)
  }
  function pin(p, x, y, z) {
    cyl(p, x, y, z, 0.18, 0.07, silver)
    cyl(p, x, y + 0.041, z, 0.132, 0.026, ink)
    cyl(p, x, y + 0.053, z, 0.08, 0.022, copper)
  }
  // Tiny metallization and BGA contacts share geometry and a single draw call per layer.
  function detail(p, items) {
    if (!api.webgl || !items.length) return
    const m = new T.InstancedMesh(
      new T.BoxGeometry(1, 1, 1),
      new T.MeshStandardMaterial({ metalness: 0.42, roughness: 0.31 }),
      items.length,
    )
    const a = new T.Object3D(),
      c = new T.Color()
    items.forEach(([x, y, z, w, h, d, tint], i) => {
      a.position.set(x, y, z)
      a.scale.set(w, h, d)
      a.updateMatrix()
      m.setMatrixAt(i, a.matrix)
      m.setColorAt(i, c.set(tint))
    })
    m.instanceMatrix.needsUpdate = true
    m.instanceColor.needsUpdate = true
    p.add(m)
  }
  function board(p, w, d, y, rich = false) {
    block(p, 0, y - 0.21, 0, w, 0.3, d, '#102f3d', 0, 0.09)
    block(p, 0, y - 0.124, 0, w + 0.005, 0.028, d + 0.005, copper)
    block(p, 0, y - 0.045, 0, w - 0.01, 0.086, d - 0.01, '#155058', 0, 0.028)
    for (const s of [-1, 1]) for (const r of [-1, 1]) pin(p, s * (w / 2 - 0.34), y + 0.012, r * (d / 2 - 0.34))
    if (!rich) return
    const cells = []
    for (let i = 0; i < 44; i++) {
      const x = (i - 21.5) * 0.153
      if (i === 11 || i === 12) continue
      cells.push([x, y + 0.011, d / 2 - 0.21, 0.116, 0.042, 0.415, i % 4 === 0 ? cream : gold])
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 11; i++) {
        const z = (i - 5) * 0.43
        block(p, side * (w / 2 - 0.27), y + 0.061, z, 0.32, 0.119, 0.24, i % 4 === 0 ? silver : ink)
        cells.push([side * (w / 2 - 0.27), y + 0.13, z, 0.16, 0.03, 0.255, copper])
      }
      for (let i = 0; i < 9; i++) {
        const x = 0.21 + i * 0.34,
          sg = i % 2 ? 1 : -1
        trace(
          p,
          [
            [x * side, y + 0.033, sg * 0.48],
            [x * side, y + 0.033, sg * 1.76],
            [(x + 0.37) * side, y + 0.033, sg * 2.13],
            [(x + 0.37) * side, y + 0.033, sg * (d / 2 - 0.44)],
          ],
          i % 3 === 0 ? gold : '#539799',
          0.016,
        )
        for (let f = 0; f < 5; f++)
          cells.push([side * (x + f * 0.05), y + 0.012, -2.54, 0.026, 0.021, 0.83, '#83b3a8'])
      }
    }
    for (let i = 0; i < 23; i++)
      for (let j = 0; j < 16; j++)
        cells.push([0.29 * (i - 11), y - 0.42, 0.29 * (j - 7.5), 0.111, 0.22, 0.117, i % 5 ? copper : gold])
    detail(p, cells)
  }
  function stack(p, x, y, z, w = 1, d = 1.2) {
    const a = group(p, x, y, z)
    block(a, 0, 0.05, 0, w, 0.091, d, copper, 0.05, 0.03)
    for (let i = 0; i < 4; i++)
      block(a, 0, 0.124 + i * 0.096, 0, w - 0.045, 0.077, d - 0.05, i % 2 ? '#496074' : '#70879b', 0, 0.015)
    block(a, 0, 0.485, 0, w, 0.11, d, ink, 0, 0.038)
    block(a, 0, 0.55, 0, w - 0.095, 0.033, d - 0.095, '#94adbe')
    block(a, 0, 0.574, 0, w - 0.15, 0.023, d - 0.15, '#253a50')
    block(a, -w * 0.24, 0.591, -d * 0.21, 0.26, 0.02, 0.052, gold)
    const a2 = []
    for (let i = 0; i < 9; i++) a2.push([0, 0.592, d * (0.01 + i * 0.036), w * 0.69, 0.008, 0.012, '#7693a2'])
    for (let i = 0; i < 12; i++)
      a2.push([w / 2 - 0.009, 0.24, d * (i - 5.5) * 0.071, 0.027, 0.38, 0.019, '#e0b486'])
    detail(a, a2)
    return a
  }
  function proc(p, x, y, z, w = 2.4, d = 2.4) {
    const a = group(p, x, y, z)
    block(a, 0, 0.115, 0, w, 0.23, d, ink, 0, 0.08)
    block(a, 0, 0.24, 0, w - 0.08, 0.052, d - 0.08, copper, 0.15)
    block(a, 0, 0.3, 0, w - 0.16, 0.08, d - 0.16, deep)
    const cells = []
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        block(
          a,
          ((i - 1.5) * (w - 0.25)) / 4,
          0.37,
          ((j - 1.5) * (d - 0.25)) / 4,
          (w - 0.34) / 4 - 0.02,
          0.074,
          (d - 0.34) / 4 - 0.02,
          j % 2 === i % 2 ? orange : gold,
          0.18,
        )
        for (let k = 0; k < 3; k++)
          cells.push([
            ((i - 1.5) * (w - 0.25)) / 4 + ((k - 1) * w) / 22,
            0.41,
            ((j - 1.5) * (d - 0.25)) / 4,
            0.022,
            0.008,
            d / 6,
            copper,
          ])
      }
    detail(a, cells)
    return a
  }
  if (id === 'home' || id === '2-1') {
    const home = id === 'home'
    const assembly = group(root, 0, 0.08, 0)
    const base = group(assembly, 0, -1.61, 0),
      bridge = group(assembly),
      hbm = group(assembly),
      die = group(assembly)
    board(base, 8.18, 6.55, 0, true)
    block(base, 0, 0.08, 0, 6.75, 0.115, 4.76, '#0d232b', 0, 0.045)
    const bumps = []
    for (let i = 0; i < 27; i++)
      for (let j = 0; j < 19; j++)
        bumps.push([(i - 13) * 0.239, 0.163, (j - 9) * 0.24, 0.112, 0.058, 0.115, (i + j) % 3 ? gold : copper])
    detail(base, bumps)
    for (let i = 0; i < 19; i++) block(base, (i - 9) * 0.328, 0.164, 2.26, 0.124, 0.075, 0.123, gold)
    block(bridge, 0, -0.2, 0, 6.91, 0.12, 4.92, ink, 0, 0.035)
    block(bridge, 0, -0.12, 0, 6.94, 0.055, 4.93, copper, 0.12, 0.024)
    block(bridge, 0, -0.045, 0, 6.96, 0.116, 4.95, '#2a636c', 0, 0.049)
    block(bridge, 0, 0.018, 0, 6.73, 0.034, 4.71, '#122d3b')
    block(bridge, 0, 0.056, 0, 3.91, 0.064, 4.29, '#79614c')
    block(bridge, 0, 0.093, 0, 3.78, 0.032, 4.17, '#152537')
    const rings = []
    for (let i = 0; i < 31; i++)
      for (let j = 0; j < 33; j++) {
        const x = (i - 15) * 0.115,
          z = (j - 16) * 0.117
        if (Math.abs(x) < 1.4 && Math.abs(z) < 1.54) continue
        rings.push([x, 0.117, z, 0.056, 0.027, 0.056, (i + j) % 2 ? gold : copper])
      }
    for (let i = 0; i < 49; i++)
      for (const s of [-1, 1]) rings.push([(i - 24) * 0.13, -0.326, 2.316 * s, 0.067, 0.16, 0.083, gold])
    for (const s of [-1, 1]) {
      for (let j = -1; j <= 1; j++) {
        stack(hbm, 2.65 * s, 0, j * 1.45, 1.07, 1.28)
        block(bridge, 2.65 * s, 0.067, j * 1.45, 1.12, 0.043, 1.318, '#b58d58')
      }
      for (let j = 0; j < 16; j++)
        rings.push([s * 3.34, 0.07, (j - 7.5) * 0.284, 0.11, 0.07, 0.149, j % 4 ? steel : silver])
      for (let j = 0; j < 13; j++) block(bridge, s * 3.288, -0.317, (j - 6) * 0.336, 0.105, 0.144, 0.105, gold)
    }
    detail(bridge, rings)
    block(die, 0, 0.04, 0, 3.78, 0.19, 4.14, '#643c32', 0, 0.069)
    block(die, 0, 0.118, 0, 3.79, 0.067, 4.15, orange, 0.42)
    block(die, 0, 0.22, 0, 3.73, 0.145, 4.09, '#263747', 0, 0.042)
    block(die, 0, 0.298, 0, 3.54, 0.051, 3.92, gold, 0.36)
    block(die, 0, 0.332, 0, 3.44, 0.038, 3.82, '#492b27')
    const parts = [],
      lanes = [],
      pulse = []
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 4; j++) {
        const x = (i - 3.5) * 0.391 + (i < 4 ? -0.105 : 0.105),
          z = (j - 1.5) * 0.904 + (j < 2 ? -0.047 : 0.047)
        const lane = block(die, x, 0.394, z, 0.342, 0.085, 0.823, i % 2 === j % 2 ? orange : gold, 0.26)
        lanes.push(lane)
        for (let k = 0; k < 7; k++) {
          for (const side of [-1, 1]) {
            parts.push([
              x + 0.075 * side,
              0.439,
              z + (k - 3) * 0.107,
              0.132,
              0.015,
              0.075,
              (k + i + j) % 3 === 0 ? '#8d4223' : '#f29947',
            ])
          }
          parts.push([x, 0.452, z + (k - 3) * 0.107, 0.024, 0.012, 0.046, cream])
        }
      }
    block(die, 0, 0.419, 0, 0.119, 0.046, 3.67, cream, 0.78)
    block(die, 0, 0.414, 0, 3.34, 0.03, 0.056, cream, 0.66)
    for (const s of [-1, 1]) {
      for (let k = 0; k < 23; k++) parts.push([(k - 11) * 0.154, -0.094, s * 1.931, 0.083, 0.12, 0.081, gold])
      for (let k = 0; k < 25; k++) parts.push([s * 1.76, -0.094, (k - 12) * 0.156, 0.084, 0.12, 0.084, gold])
      for (let k = -1; k <= 1; k++) {
        const light = led(assembly, s * 2, 0.3, k * 1.45, cyan, 0.105)
        pulse.push([light, s, k])
      }
    }
    detail(die, parts)
    const labels = []
    if (!home) {
      labels.push(label(bridge, 0, 0.35, 2.84, tr('Interposer', 'Interposeur'), cyan, 0.31))
      labels.push(label(hbm, -3.08, 1, 0.21, 'HBM', white, 0.36))
      labels.push(label(die, 0, 0.97, 0, tr('32 tasks', '32 tâches'), cream, 0.38))
      pickable(bridge, 'bridge')
      pickable(hbm, 'hbm')
      pickable(die, 'die')
    }
    let phase = 0,
      parallel = true,
      started = -1
    const order = ['bridge', 'hbm', 'die']
    const notes = [
      tr(
        'First connect the green board to the components with the interposer.',
        'D’abord, relie le support vert aux composants. Quelle pièce répartit les connexions ?',
      ),
      tr(
        'The board is wired. Install high-bandwidth memory next.',
        'Le support est câblé. Installe maintenant la mémoire qui fournira les données.',
      ),
      tr('Memory is in place. Add the compute die.', 'La mémoire est en place. Ajoute les circuits de calcul.'),
      tr(
        'Assembly complete. Press Play and compare one lane with eight.',
        'Assemblage réussi. Lance la lecture et compare les deux modes. Chaque case représente une tâche, pas un SM physique.',
      ),
    ]
    const update = (t, now = performance.now() / 1000) => {
      const seated = (n) => (phase < n ? 0 : phase > n ? 1 : ease((now - started) / 0.64))
      const f = home ? 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / 4) : 0
      bridge.position.y = -0.474 - (home ? f * 0.536 : seated(1) * 0.536)
      hbm.position.y = 0.235 - (home ? f * 1.147 : seated(2) * 1.147)
      die.position.y = 1.336 - (home ? f * 2.137 : seated(3) * 2.137)
      if (home) assembly.rotation.y = 0.065 * Math.sin((Math.PI * t) / 2)
      else {
        labels[0].visible = phase < 1
        labels[1].visible = phase < 2
        labels[2].visible = true
      }
      const count = Math.floor(clamp((t - 1) / 2) * 32)
      lanes.forEach((m, n) => {
        if (home) {
          color(m, n % 5 ? orange : gold, n % 5 ? 0.37 : 0.5)
          return
        }
        const done = t > 1 && (parallel ? n % 4 < count : (n % 4) * 8 + Math.floor(n / 4) < count)
        color(m, done ? cyan : n % 2 ? orange : gold, done ? 0.48 : 0.15)
        m.scale.y = done ? 2.15 : 1
      })
      pulse.forEach(([m, s, k], i) => {
        const p = frac(t * 1.37 + i * 0.149 + 0.31)
        m.position.set(
          s * (2.54 - 0.98 * p),
          hbm.position.y + 0.59 + (die.position.y - hbm.position.y - 0.18) * p,
          1.45 * k,
        )
        m.visible = home || t > 0
      })
    }
    update(0)
    if (home)
      return {
        steps: [
          [tr('Board', 'Support'), ''],
          [tr('Connections', 'Connexions'), ''],
          [tr('Memory', 'Mémoire'), ''],
          [tr('Compute', 'Calcul'), ''],
        ],
        update,
      }
    function install(part) {
      if (phase === 3) {
        feedback(notes[3])
        return
      }
      if (order[phase] !== part) {
        feedback(
          order.indexOf(part) < phase
            ? tr('You have installed this part. ', 'Cette pièce est déjà installée. ') + notes[phase]
            : tr('Install the other parts first. ', 'Cette pièce doit attendre. ') + notes[phase],
        )
        return
      }
      phase++
      started = performance.now() / 1000
      seek(0)
      update(0)
      feedback(notes[phase])
    }
    const mode = (p) => {
      parallel = p
      seek(1)
      feedback(
        p
          ? tr(
              'Eight tasks move forward together.',
              'Huit tâches avancent ensemble à chaque tour. Relance la lecture depuis cette étape.',
            )
          : tr(
              'One task advances per round.',
              'Une seule tâche avance à chaque tour. Observe les cases turquoise pendant la lecture.',
            ),
      )
    }
    return {
      steps: [
        [
          tr('Identify the parts', 'Repère les pièces'),
          tr(
            'The board carries connections. The interposer connects the compute die to its HBM stacks.',
            'Le support porte les connexions. L’interposeur relie la mémoire HBM à la puce de calcul orange. Place l’interposeur, puis la mémoire et enfin la puce.',
          ),
        ],
        [
          tr('Distribute work', 'Distribue le travail'),
          tr(
            'The 32 cells represent independent tasks. Look at how many start together when you change the number of lanes.',
            'Les 32 cases représentent 32 valeurs à doubler. Elles sont indépendantes. Le mode parallèle traite huit valeurs par tour dans ce modèle simplifié.',
          ),
        ],
        [
          tr('Compare speeds', 'Compare les rythmes'),
          tr(
            'A cell turns teal when its task finishes. Count the rounds with one lane, then eight.',
            'Une case devient turquoise quand sa tâche se termine. À durée égale par tour, huit voies terminent en quatre tours. Une voie en demande 32. Compare les deux modes au même instant.',
          ),
        ],
        [
          tr('Identify the circuits', 'Distingue les circuits'),
          tr(
            'On an NVIDIA GPU a warp groups 32 threads. This model illustrates lanes. Actual scheduling depends on the instructions and hardware.',
            'Un warp regroupe 32 threads sur GPU NVIDIA. L’animation compare des tâches logiques. La durée réelle dépend aussi des instructions, des attentes et de l’accès mémoire.',
          ),
        ],
      ],
      buttons: [
        [tr('Compute die', 'Puce de calcul'), () => install('die')],
        [tr('Interposer', 'Interposeur'), () => install('bridge')],
        [tr('HBM stacks', 'Mémoire HBM'), () => install('hbm')],
        [tr('1 lane', '1 voie'), () => mode(false)],
        [tr('8 lanes', '8 voies'), () => mode(true)],
      ],
      get assembled() {
        return phase
      },
      get lanes() {
        return parallel ? 8 : 1
      },
      hint: notes[0],
      pick: install,
      update,
      reset: () => {
        phase = 0
        parallel = true
        update(0)
      },
    }
  }
  const cam = [3, 8.3, 13.4]
  const choose = (index, items) =>
    items.forEach((obj, i) => {
      obj.visible = i === index
    })
  function plate(x, z, w, d) {
    const a = group(root, x, -0.75, z)
    block(a, 0, 0, 0, w, 0.28, d, ink, 0, 0.095)
    block(a, 0, 0.147, 0, w - 0.08, 0.02, d - 0.08, copper)
    block(a, 0, 0.202, 0, w - 0.128, 0.095, d - 0.128, deep, 0, 0.035)
    return a
  }
  if (id === '2-2') {
    board(root, 9.95, 5.2, -0.9, true)
    const mem = group(root, -3.55, -0.87, 0)
    for (let j = -1; j <= 1; j++) stack(mem, 0, 0, j * 1.18, 1.4, 1.05)
    label(mem, 0, 1.63, 0, 'HBM', white, 0.44)
    const cache = plate(-0.45, 0, 2, 3.7)
    label(cache, 0, 1.58, 0, tr('L2 cache', 'Cache L2'), cyan, 0.39)
    const cells = []
    for (let i = 0; i < 8; i++) cells.push(block(cache, 0, 0.416, (i - 3.5) * 0.39, 1.48, 0.226, 0.267, steel))
    proc(root, 2.96, -0.83, 0, 2.86, 3.55)
    label(root, 2.96, 0.81, 0, tr('Compute', 'Calcul'), cream, 0.42)
    const packets = []
    for (let i = 0; i < 4; i++) {
      const z = (i - 1.5) * 0.59
      trace(
        root,
        [
          [-3.55, -0.18, z],
          [2.94, -0.18, z],
        ],
        '#257f7e',
        0.026,
      )
      packets.push(led(root, -3.55, 0, z, cyan, 0.225))
    }
    const status = [tr('4 MB read', '4 Mo lus'), tr('8 MB read', '8 Mo lus'), tr('12 MB read', '12 Mo lus')].map(
      (t) => label(root, -0.15, 1.74, -1.92, t, gold, 0.45),
    )
    let keep = true
    function update(t) {
      const pass = Math.min(2, Math.floor(t)),
        p = t - pass,
        hit = pass > 0 && keep
      choose(keep ? 0 : pass, status)
      cells.forEach((m, n) => color(m, hit || p > 0.3 + n * 0.029 ? teal : steel, 0.15))
      packets.forEach((m, n) => {
        const f = clamp((p - n * 0.046) / 0.84)
        m.position.x = hit ? -0.45 + 3.41 * f : -3.55 + 6.51 * f
        m.position.y = 0.02 + 0.39 * Math.sin(Math.PI * f)
        color(m, hit ? cyan : gold, 0.75)
      })
    }
    function strategy(v) {
      keep = v
      seek(0)
      update(0)
      feedback(
        v
          ? tr(
              'The first pass fills the cache. Later passes reuse the copy.',
              'Le premier passage remplit le cache. Les deux suivants partent du centre.',
            )
          : tr(
              'Clearing the cache every round forces another read from memory.',
              'Le cache est vidé à chaque tour. Regarde les trois trajets depuis la HBM.',
            ),
      )
    }
    return {
      camera: cam,
      steps: [
        [
          tr('First read', 'Première lecture'),
          tr(
            'The GPU requests 4 MB. Follow the packets from memory to the compute units.',
            'Le GPU réclame 4 Mo. Les paquets dorés arrivent de la HBM et laissent une copie dans le cache L2. Le compteur indique le trafic HBM engagé.',
          ),
        ],
        [
          tr('Second use', 'Deuxième utilisation'),
          tr(
            'When the copy survives, the GPU can read locally. Clear the cache and watch the traffic change.',
            'Si la copie est disponible, les paquets turquoise viennent du cache. La HBM ne fournit rien de plus. Vide le cache pour voir le trajet complet.',
          ),
        ],
        [
          tr('Third use', 'Troisième utilisation'),
          tr(
            'Three uses require 4 MB from HBM with perfect reuse, or 12 MB without reuse.',
            'Trois usages demandent 4 Mo de lectures HBM si la copie reste disponible, ou 12 Mo si chaque usage relit le bloc. Compare les deux modes.',
          ),
        ],
      ],
      hint: tr(
        'Choose what the GPU does with the copy after each pass.',
        'Choisis ce que le GPU fait de la copie après chaque lecture.',
      ),
      buttons: [
        [tr('Keep copy', 'Conserver la copie'), () => strategy(true)],
        [tr('Clear every round', 'Vider à chaque tour'), () => strategy(false)],
      ],
      update,
      reset: () => {
        keep = true
        update(0)
      },
    }
  }
  if (id === '2-4') {
    const cells = [],
      names = [tr('Input X', 'Entrée X'), tr('Weights W', 'Poids W'), tr('Output Y', 'Sortie Y')]
    for (let k = 0; k < 3; k++) {
      const a = plate((k - 1) * 3.39, 0, 3, 3)
      label(a, 0, 0.95, -1.72, names[k], k === 2 ? cream : white, 0.38)
      for (let r = 0; r < 4; r++)
        for (let c = 0; c < 4; c++) {
          const m = block(a, (c - 1.5) * 0.653, 0.434, (r - 1.5) * 0.653, 0.574, 0.34, 0.574, steel, 0, 0.045)
          cells.push({ k, r, c, m })
        }
    }
    const results = [
      tr('128 reads', '128 lectures'),
      tr('64 reads', '64 lectures'),
      tr('32 reads', '32 lectures'),
    ].map((s) => label(root, 0, 1.54, -0.31, s, gold, 0.5))
    let tile = 2
    function update(t) {
      const across = 4 / tile,
        n = across ** 2,
        idx = Math.min(n - 1, Math.floor((t * n) / 4)),
        row = Math.floor(idx / across),
        col = idx % across
      choose(Math.log2(tile), results)
      cells.forEach(({ k, r, c, m }) => {
        const i = Math.floor(r / tile),
          j = Math.floor(c / tile)
        const active = k === 0 ? i === row : k === 1 ? j === col : i === row && j === col
        const done = k === 2 && i * across + j < idx
        m.position.y = active ? 0.75 : 0.434
        color(m, active ? [cyan, gold, orange][k] : done ? teal : steel, active ? 0.32 : 0)
      })
    }
    function setTile(n) {
      tile = n
      seek(0)
      update(0)
      feedback(
        tr('A tile of ', 'Une tuile de ') +
          n +
          ' × ' +
          n +
          tr(' reads ', ' lit ') +
          8 * n +
          tr(' values. We need ', ' valeurs. Il faut ') +
          16 / (n * n) +
          tr(' tile(s), or ', ' tuile(s), soit ') +
          128 / n +
          tr(' reads, ignoring reuse across tiles.', ' lectures, hors caches entre tuiles.'),
      )
    }
    return {
      camera: [1.25, 11.5, 10.8],
      steps: [
        [
          tr('Choose a tile', 'Choisis une tuile'),
          tr(
            'To fill the orange area, read the matching rows of X and columns of W.',
            'Pour produire la zone orange, utilise les lignes turquoise de X et les colonnes dorées de W. Chaque tableau contient 4 × 4 valeurs. Le compteur donne les lectures de toute la multiplication.',
          ),
        ],
        [
          tr('Follow the rows', 'Suis les lignes'),
          tr(
            'When the tile moves across columns, follow the input rows. Which values could remain close to the compute units?',
            'Quand la tuile change de colonne, les données de X peuvent rester identiques. Ici chaque nouvelle tuile recharge ses entrées.',
          ),
        ],
        [
          tr('Share values', 'Partage les valeurs'),
          tr(
            'In a 2 × 2 tile, two outputs share a row. Two others share a column. Count each input once per tile.',
            'Dans une tuile de 2 × 2, deux lignes et deux colonnes de longueur 4 suffisent pour quatre résultats. Cela représente 16 lectures pour cette tuile.',
          ),
        ],
        [
          tr('Check the total', 'Vérifie le total'),
          tr(
            'Sixteen outputs need 128 reads with no sharing. A single 4 × 4 tile reads just 32 input values.',
            'Les 16 résultats demandent 128 lectures avec des tuiles unitaires, 64 avec des tuiles de côté 2 et 32 avec une seule grande tuile. Les calculs utiles restent identiques.',
          ),
        ],
      ],
      hint: tr(
        'Change the tile size and predict the number of reads.',
        'Change la taille des tuiles pour modifier la zone de calcul et la quantité de données lues.',
      ),
      buttons: [1, 2, 4].map((n) => [tr('Tile ', 'Tuile ') + n + ' × ' + n, () => setTile(n)]),
      update,
      reset: () => {
        tile = 2
        update(0)
      },
    }
  }
  if (id === '3-1') {
    const a = plate(0, 0, 9.94, 5.1)
    stack(a, -3.83, 0.29, -1.13, 1.14, 1.12)
    proc(a, -3.83, 0.28, 1.02, 1.37, 1.37)
    const rows = [[], []],
      ticks = []
    for (let r = 0; r < 2; r++) {
      const z = r ? 1.03 : -1.13
      label(a, -3.83, 1.52, z, r ? tr('Compute', 'Calcul') : 'HBM', r ? gold : cyan)
      for (let j = 0; j < 12; j++) {
        rows[r].push(block(a, -2.63 + j * 0.61, 0.5, z, 0.52, 0.469, 0.86, steel, 0, 0.055))
      }
      const t = block(a, -2.94, 0.952, z, 0.083, 0.78, 1.03, white, 0.5)
      ticks.push(t)
    }
    const annotations = ['6 ms', '3 ms'].map((s) => label(root, 0.86, 1.4, -1.24, s, cyan, 0.49))
    const captions = ['2 ms', '1 ms'].map((s) => label(root, 0.86, 1.4, 1.06, s, gold, 0.49))
    let power = 0,
      bw = 0
    function update(t) {
      choose(power, captions)
      choose(bw, annotations)
      const elapsed = clamp(t / 3) * 6
      rows.forEach((arr, r) => {
        const time = r ? 2 / (1 + power) : 6 / (1 + bw)
        ticks[r].position.x = -2.94 + Math.min(time, elapsed) * 1.22
        arr.forEach((m, i) => {
          const used = i < 2 * time,
            done = i + 1 <= elapsed * 2
          m.scale.y = used ? 1 : 0.21
          color(m, used ? (done ? (r ? gold : cyan) : r ? copper : '#208684') : deep, used && done ? 0.44 : 0)
        })
      })
    }
    function set(p, b) {
      power = p
      bw = b
      seek(0)
      update(0)
      feedback(
        tr(
          'With full overlap, both tasks take at least ',
          'Avec les deux tâches en parallèle, il faut au minimum ',
        ) +
          Math.max(2 / (1 + p), 6 / (1 + b)) +
          tr(
            ' ms. The longer bar limits performance.',
            ' ms. La barre la plus longue fixe le plafond de vitesse.',
          ),
      )
    }
    return {
      camera: [2, 9, 13],
      steps: [
        [
          tr('Start two timers', 'Lance deux chronomètres'),
          tr(
            'Move 12 GB and perform 600 billion operations. Each segment lasts half a millisecond. Time runs from left to right.',
            'Douze Go doivent traverser la mémoire et 600 milliards de calculs doivent être exécutés. Chaque segment représente une demi-milliseconde. Le temps virtuel avance de gauche à droite.',
          ),
        ],
        [
          tr('Spot the first finish', 'Repère le premier arrêt'),
          tr(
            'At 300 TFLOP/s, compute can finish in 2 ms. Double compute speed to shorten the orange bar. Watch the other bar.',
            'À 300 TFLOP/s, le calcul peut finir en 2 ms. Doubler la puissance de calcul raccourcit la barre orange. Observe l’autre barre.',
          ),
        ],
        [
          tr('Spot the final finish', 'Repère le dernier arrêt'),
          tr(
            'At 2,000 GB/s, memory takes 6 ms. Double bandwidth to get 3 ms. With perfect overlap, the longer bar gives the minimum time.',
            'À 2 000 Go/s, la mémoire demande 6 ms. En doublant ce débit, elle demande 3 ms. Avec chevauchement idéal, la barre la plus longue donne la durée minimale.',
          ),
        ],
      ],
      buttons: [
        [tr('Baseline', 'Référence'), () => set(0, 0)],
        [tr('Compute × 2', 'Calcul × 2'), () => set(1, 0)],
        [tr('Bandwidth × 2', 'Mémoire × 2'), () => set(0, 1)],
      ],
      hint: tr(
        'Predict which change will speed up the entire task.',
        'Prédis lequel des deux changements accélère la tâche entière.',
      ),
      update,
      reset: () => {
        power = bw = 0
        update(0)
      },
    }
  }
  if (id === '3-2') {
    const a = plate(0, 0, 8.5, 4.04)
    const lots = [64, 296, 346, 512],
      groups = []
    const y0 = -0.44,
      scale = 0.0071
    const ridge = y0 + (990 / 3.35) * scale
    trace(
      root,
      [
        [-4.28, ridge, 0.85],
        [4.28, ridge, 0.85],
      ],
      cream,
      0.032,
    )
    label(root, -3.67, ridge + 0.45, 0.55, tr('Threshold · 295.5 FLOP/B', 'Seuil · 295,5 FLOP/o'), cream, 0.34)
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 1.99,
        b = lots[i]
      label(a, x, 0.75, 1.56, 'B = ' + b, white, 0.33)
      const m = block(root, x, y0, 0, 1.32, 1, 1.21, teal, 0.11)
      const values = [b, b / (1 + (2 * b) / 4096), b / (1 + (2 * b) / 512)]
      const labels = values.map((v) =>
        label(root, x, 0, -0.5, v.toLocaleString(tr('en-US', 'fr-FR'), { maximumFractionDigits: 1 }), white, 0.35),
      )
      groups.push({ m, values, labels })
    }
    let setting = 1
    function update(t) {
      groups.forEach(({ m, values, labels }, i) => {
        const val = values[setting],
          height = val * scale
        m.scale.y = height
        m.position.y = y0 + height / 2
        color(m, val >= 990 / 3.35 ? orange : teal, Math.min(3, Math.floor(t)) === i ? 0.57 : 0.06)
        choose(setting, labels)
        labels[setting].position.y = y0 + height + 0.34
      })
    }
    function change(s) {
      setting = s
      seek(0)
      update(0)
      feedback(
        [
          tr(
            'Ignoring activation traffic, B = 296 already reaches the threshold.',
            'Sans trafic des activations, B = 296 atteint déjà le seuil.',
          ),
          tr(
            'At width 4,096, the first batch to reach it has 346 rows.',
            'Avec la largeur 4 096, le premier lot entier qui l’atteint contient 346 lignes.',
          ),
          tr(
            'At width 512, intensity stays below 256 FLOP/B for every batch size.',
            'À la largeur 512, l’intensité reste sous 256 FLOP/o quel que soit le lot.',
          ),
        ][s],
      )
    }
    return {
      camera: [2.4, 4.2, 15.2],
      steps: [
        [
          tr('Compare four batches', 'Compare quatre lots'),
          tr(
            'Height measures FLOP per byte. The gold line marks 990 ÷ 3.35. Below it, memory sets the ceiling. The first batch contains 64 rows.',
            'La hauteur mesure les FLOP par octet. La ligne dorée vaut 990 ÷ 3,35. Au-dessous, la mémoire fixe le plafond. Le premier lot contient 64 lignes.',
          ),
        ],
        [
          tr('Inspect 296 rows', 'Observe 296 lignes'),
          tr(
            'Counting BF16 weights alone gives 296 FLOP/B for 296 rows. Include activation traffic and this batch may stay below the threshold.',
            'Avec les poids seuls en BF16, 296 lignes donnent 296 FLOP/o. En comptant le trafic des activations, ce lot peut rester sous le seuil.',
          ),
        ],
        [
          tr('Inspect 346 rows', 'Observe 346 lignes'),
          tr(
            'At width 4,096 for a square layer, 346 rows just cross the line at about 296 FLOP/B.',
            'Pour une couche carrée de largeur 4 096, le lot de 346 passe juste au-dessus de la ligne. Son intensité vaut environ 296 FLOP/o.',
          ),
        ],
        [
          tr('Reduce the width', 'Réduis la largeur'),
          tr(
            'At width 512 even 512 rows fall short. Counting inputs and outputs lowers the intensity of every batch.',
            'Pour une largeur de 512, même le lot de 512 ne suffit pas. La contribution des entrées et sorties abaisse l’intensité des quatre lots.',
          ),
        ],
      ],
      hint: tr(
        'Choose which transfers count. Orange columns cross the threshold.',
        'Choisis les transferts inclus dans le calcul. Les colonnes orange franchissent le seuil.',
      ),
      buttons: [
        [tr('Weights only', 'Poids seuls'), () => change(0)],
        [tr('Width 4,096', 'Largeur 4 096'), () => change(1)],
        [tr('Width 512', 'Largeur 512'), () => change(2)],
      ],
      update,
      reset: () => {
        setting = 1
        update(0)
      },
    }
  }
  if (id === '3-3') {
    plate(0, 0, 9.55, 4.48)
    const slabs = [],
      values = [10, 5, 1],
      x = (v) => -4.06 + v * 0.116
    trace(
      root,
      [
        [x(0), -0.39, 0.98],
        [x(70), -0.39, 0.98],
      ],
      silver,
    )
    for (let j = 0; j < 8; j++) {
      const p = group(root, x(10 * j), -0.42, -0.38)
      block(p, 0, 0.04, 0, 0.067, 0.065, 2.28, silver)
      label(p, 0, 0.18, 1.99, (j / 10).toLocaleString(tr('en-US', 'fr-FR')), white, 0.29)
      const s = block(root, 0, -0.15, 0, 0.071, 0.64, 1.47, teal, 0.28)
      slabs.push(s)
    }
    const input = group(root, x(37), 0, -1.19)
    block(input, 0, 0.435, 0, 0.092, 1.73, 0.115, gold, 0.54)
    label(input, 0, 1.83, 0, tr('Input 0.37', 'Entrée 0,37'), cream, 0.44)
    const target = led(root, x(37), 0.94, 0, cream, 0.31)
    const output = values.map((v) => {
      const q = Math.min(7, Math.round(37 / v))
      return label(
        root,
        x(q * v),
        0.93,
        0.98,
        'Code ' + q + ' · ' + ((q * v) / 100).toLocaleString(tr('en-US', 'fr-FR')),
        cyan,
        0.37,
      )
    })
    const gap = block(root, 0, 0.41, 0.39, 1, 0.066, 0.103, orange, 0.56)
    let step = 0
    function update(t) {
      const inc = values[step],
        n = Math.min(7, Math.round(37 / inc)),
        v = n * inc,
        p = ease((t - 0.75) / 1.56)
      slabs.forEach((s, j) => {
        s.position.x = x(j * inc)
        color(s, j === n ? cyan : teal, j === n ? 0.86 : 0.12)
        s.scale.y = j === n ? 1.69 : 1
      })
      target.position.set(x(37 + (v - 37) * p), 1.27 - 0.88 * p, -0.73 + 0.73 * p)
      gap.position.x = (x(37) + x(v)) / 2
      gap.scale.x = Math.abs(x(37) - x(v))
      gap.visible = t >= 1.56
      choose(step, output)
    }
    function change(s) {
      step = s
      seek(0)
      update(0)
      feedback(
        [
          tr('0.37 becomes 0.40. The error is 0.03.', '0,37 devient 0,40. L’écart est de 0,03.'),
          tr('0.37 becomes 0.35. The error is 0.02.', '0,37 devient 0,35. L’écart est de 0,02.'),
          tr(
            'The maximum is 0.07. Error rises to 0.30 despite the finer step.',
            'Le maximum est 0,07. L’écart monte à 0,30 malgré le pas plus fin.',
          ),
        ][s],
      )
    }
    return {
      camera: [2.5, 7.6, 13.5],
      steps: [
        [
          tr('Place the value', 'Place la valeur'),
          tr(
            'Gold marks 0.37. Teal ticks show zero and positive codes on a symmetric INT4 grid. The white ruler stays fixed.',
            'La tige dorée marque 0,37. Les graduations turquoise représentent les codes positifs et zéro sur une grille INT4 symétrique. La règle blanche reste fixe.',
          ),
        ],
        [
          tr('Find the tick', 'Trouve la graduation'),
          tr(
            'Divide 0.37 by the step. Round to the nearest integer code, then cap it at 7. The cube moves to the selected tick.',
            'Divise 0,37 par le pas choisi. Arrondis au code entier le plus proche, puis limite ce code à 7. Le cube rejoint la graduation retenue.',
          ),
        ],
        [
          tr('Measure the loss', 'Mesure la perte'),
          tr(
            'Orange connects the input to its reconstruction. A very fine step can put the entire grid below the input.',
            'Le segment orange relie l’entrée à sa valeur reconstruite. Avec un pas trop fin, la grille entière peut se trouver à gauche de la valeur à coder.',
          ),
        ],
      ],
      hint: tr(
        'Which step minimizes the orange segment for 0.37?',
        'Quel pas minimise la longueur du segment orange pour 0,37 ?',
      ),
      buttons: values.map((v, i) => [
        tr('Step of ', 'Pas de ') + (v / 100).toLocaleString(tr('en-US', 'fr-FR')),
        () => change(i),
      ]),
      update,
      reset: () => {
        step = 0
        update(0)
      },
    }
  }
  if (id === '3-4') {
    const a = plate(0, 0, 9.4, 5.13)
    const cells = [],
      caps = [],
      results = []
    const formats = ['BF16', 'FP8', 'INT4'],
      weights = [140, 70, 35]
    for (let r = 0; r < 2; r++)
      for (let j = 0; j < 16; j++) {
        const m = block(a, (j - 7.5) * 0.54, 0.6, -1.54 + r * 1.06, 0.46, 0.634, 0.831, teal, 0.12, 0.027)
        cells.push(m)
      }
    label(root, 0, 1.01, -1.72, tr('Capacity · 80 GB', 'Capacité · 80 Go'), white, 0.39)
    const tray = block(a, 0, 0.29, 1.23, 8.56, 0.054, 1.19, '#142e40')
    for (let i = 0; i < 3; i++) {
      caps.push(
        label(
          root,
          0,
          1.19,
          0.25,
          formats[i] + ' · ' + weights[i] + tr(' GB', ' Go'),
          i === 0 ? orange : cyan,
          0.42,
        ),
      )
      for (const extra of [0, 10]) {
        const v = weights[i]
        const text =
          v > 80
            ? tr('Over capacity', 'Capacité dépassée')
            : (3350 / (v + extra)).toLocaleString(tr('en-US', 'fr-FR'), { maximumFractionDigits: 1 }) +
              tr(' tokens/s · ceiling', ' tokens/s · plafond')
        results.push(label(root, 0, 0.15, 2.27, text, v > 80 ? orange : cream, 0.41))
      }
    }
    const packets = []
    for (let i = 0; i < 16; i++) packets.push(led(a, -3.92 + i * 0.52, 0.578, 1.22, gold, 0.275))
    let idx = 2,
      extra = 0
    function update(t) {
      const total = weights[idx],
        fit = total <= 80
      choose(idx, caps)
      choose(idx * 2 + extra / 10, results)
      cells.forEach((m, j) => {
        m.visible = j < 16 || j * 5 < total
        const used = j * 5 < total
        color(m, !used ? steel : j >= 16 ? orange : teal, used && j < 16 ? 0.24 : 0.055)
        m.scale.y = used ? 1 : 0.12
      })
      packets.forEach((m, j) => {
        m.visible = fit && j < Math.floor((16 * 35) / (total + extra))
        m.position.z = 1.21 - 0.15 * Math.sin(t * 6 + j * 0.3)
        color(m, frac(t * 1.2 - j * 0.092) < 0.26 ? cream : copper, 0.62)
      })
      tray.visible = fit
    }
    function set(i, e) {
      idx = i
      extra = e
      seek(0)
      update(0)
      feedback(
        weights[i] > 80
          ? tr(
              'Weights alone exceed 80 GB. This scenario cannot decode on a single card.',
              'Les poids dépassent à eux seuls les 80 Go. Le décodage sur une seule carte est bloqué dans ce scénario.',
            )
          : tr('Weights leave ', 'Les poids laissent ') +
              (80 - weights[i]) +
              tr(
                ' GB before other allocations. Simulated traffic per token is ',
                ' Go avant les autres allocations. Trafic simulé par token, ',
              ) +
              (weights[i] + e) +
              tr(
                ' GB. Measure actual scales and context separately.',
                ' Go. Les échelles et le contexte réels restent à mesurer.',
              ),
      )
    }
    return {
      camera: [2, 9.4, 12.88],
      steps: [
        [
          tr('Load the weights', 'Charge les poids'),
          tr(
            'Each of the sixteen cells holds 5 GB. Teal cells hold weights. A second orange row shows overflow beyond the 80 GB budget.',
            'Les seize cases de fond contiennent chacune 5 Go. Les cases turquoise représentent les poids en mémoire. Une seconde rangée orange signale un dépassement du budget de 80 Go.',
          ),
        ],
        [
          tr('Distinguish traffic', 'Distingue le trafic'),
          tr(
            'One conversation reads weights for each token. INT4 + 10 GB adds traffic per step. Those 10 GB represent transfers, outside the storage budget.',
            'Une conversation relit les poids à chaque token dans notre exemple. Le mode INT4 + 10 Go ajoute du trafic par étape. Les 10 Go ne représentent pas une réservation supplémentaire.',
          ),
        ],
        [
          tr('Compare ceilings', 'Compare les plafonds'),
          tr(
            'Each gold dot represents about 6 tokens/s. Divide 3,350 GB/s by traffic per token. This estimate ignores other limits.',
            'Les points dorés montrent le débit relatif, à raison d’environ 6 tokens/s par point. Le calcul exact divise 3 350 Go/s par le trafic par token. Les autres limites sont ignorées.',
          ),
        ],
      ],
      hint: tr(
        'Fit the 70 billion weights, then compare both INT4 scenarios.',
        'Fais tenir les 70 milliards de poids, puis compare les deux scénarios INT4.',
      ),
      buttons: [
        ['BF16', () => set(0, 0)],
        ['FP8', () => set(1, 0)],
        ['INT4', () => set(2, 0)],
        [tr('INT4 + 10 GB', 'INT4 + 10 Go'), () => set(2, 10)],
      ],
      update,
      reset: () => {
        idx = 2
        extra = 0
        update(0)
      },
    }
  }
}

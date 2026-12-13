import { tr } from '@/lib/locale'
// K[B,H,T,D] is stored contiguously, with D as the fastest-changing index.
export function tensor4(api, id) {
  const { T, root, box, line, tag, group, pickable, feedback, seek } = api
  const colors = ['#55b9f4', '#48d6be', '#b299ff']
  const dark = '#13293e',
    slate = '#354e65',
    gold = '#ffae52',
    white = '#ecf7ff'
  const camera = [4.1, 5.4, 15]
  const each = (n, fn) => Array.from({ length: n }, (_, i) => fn(i))
  const limit = (x) => Math.max(0, Math.min(1, x))
  const smooth = (x) => limit(x) ** 2 * (3 - 2 * limit(x))
  const vector = (x, y, z) => new T.Vector3(x, y, z)
  const format = (n) => n.toLocaleString(tr('en-US', 'fr-FR'), { maximumFractionDigits: 3 })
  // Every value is a multiple of 1/8 in a range exactly representable in BF16.
  const values = each(144, (i) => (((i * 13 + 7) % 61) - 30) / 8)
  const split = (n) => [Math.floor(n / 48), Math.floor(n / 16) % 3, Math.floor(n / 4) % 4, n % 4]
  const formula = (n) => 'K[' + split(n).join(', ') + '] = ' + format(values[n])
  let active = 18,
    previous = 0,
    solo = false
  let started = null,
    lastClock = 0,
    focusStarted = null,
    showMessage = false
  const slices = each(3, (b) => group(root, 0, 0, 0))
  const plates = each(3, (h) => {
    const y = (h - 1) * 1.53
    const g = group(root, -2.68, y - 0.39, 0)
    box(g, 0, 0, 0, 4.02, 0.085, 3.94, dark, 0.04)
    line(
      g,
      [
        [-1.99, 0.05, -1.95],
        [-1.99, 0.05, 1.95],
        [1.99, 0.05, 1.95],
      ],
      colors[h],
      0.022,
    )
    tag(g, -2.39, 0.36, 1.91, 'H' + h, colors[h], 0.33)
    return g
  })
  const rows = each(3, (h) => {
    const y = (h - 1) * 0.74 + 0.2
    box(root, 3.28, y, -0.18, 4.02, 0.63, 0.23, dark, 0.04)
    tag(root, 0.91, y, 0, 'H' + h, colors[h], 0.29)
    return each(16, (j) => {
      const x = 1.55 + j * 0.21 + Math.floor(j / 4) * 0.1
      const cell = box(root, x, y, 0.055, 0.162, 0.43, 0.24, colors[h], 0.014)
      pickable(cell, 'cell-' + (h * 16 + j))
      return cell
    })
  })
  const nodes = values.map((v, n) => {
    const [b, h, t, d] = split(n)
    const p = vector(-2.68 + (d - 1.5) * 0.965, (h - 1) * 1.53, (1.5 - t) * 0.965)
    const cube = box(slices[b], p.x, p.y, p.z, 0.765, 0.746, 0.765, colors[h], 0.065)
    pickable(cube, 'cell-' + (n % 48))
    // A tiny stripe on each cube encodes the magnitude of the synthetic value.
    const stripe = box(slices[b], p.x, p.y + 0.378, p.z, 0.075 + 0.13 * Math.abs(v), 0.024, 0.088, white, 0.006)
    return { cube, stripe, p, b, h, t, d }
  })
  // Draw labels with the same canvas and sprite sizing as the host renderer.
  function display(x, y, z, width, size, color) {
    const obj = tag(root, x, y, z, '0'.repeat(width), color, size)
    const tex = obj.material?.map
    const ctx = tex?.image?.getContext?.('2d')
    let old
    return (text) => {
      if (!ctx || old === text) return
      const c = tex.image
      ctx.clearRect(0, 0, c.width, c.height)
      ctx.lineWidth = 11
      ctx.strokeStyle = 'rgba(5,16,29,.95)'
      ctx.strokeText(text, c.width / 2, c.height / 2, c.width - 20)
      ctx.fillStyle = color
      ctx.fillText(text, c.width / 2, c.height / 2, c.width - 20)
      tex.needsUpdate = true
      old = text
    }
  }
  const conversation = display(-2.78, 2.98, 0, 16, 0.4, white)
  const value = display(3.04, 2.32, 0.02, 20, 0.385, gold)
  const address = display(3.19, -1.28, 0.02, 18, 0.35, white)
  const bytes = display(3.19, -1.93, 0.02, 17, 0.367, gold)
  tag(root, 3.25, 1.54, 0, tr('Memory order', 'Ordre en mémoire'), white, 0.32)
  tag(root, -2.74, -2.29, 2.09, tr('D · 4 numbers', 'D · 4 nombres'), white, 0.33)
  tag(root, -0.32, -2.08, -0.37, tr('T · 4 tokens', 'T · 4 tokens'), white, 0.31)
  line(
    root,
    [
      [-0.6, -1.88, 1.83],
      [-0.6, -1.88, -1.8],
      [-0.49, -1.88, -1.61],
    ],
    '#7c9cae',
    0.022,
  )
  const relay = each(9, (j) => box(root, 0, 0, 0, 0.08, 0.08, 0.08, gold, 0))
  const token = box(root, 0, 0, 0, 0.137, 0.137, 0.137, '#fff7bf', 0.018)
  const curve = new T.QuadraticBezierCurve3()
  function light(o, c, k) {
    o.material.color.set(c)
    if (o.material.emissive) {
      o.material.emissive.set(c)
      o.material.emissiveIntensity = k
    }
  }
  function update(time, elapsed = time * 4) {
    const board = Math.min(2, Math.floor(time))
    if (time !== lastClock && showMessage) {
      feedback('')
      showMessage = false
    }
    lastClock = time
    if (previous !== board) {
      previous = board
      started = elapsed
    }
    if (focusStarted === -1) focusStarted = elapsed
    const entry = started === null ? 1 : smooth((elapsed - started) / 0.69)
    const focus = focusStarted === null ? 1 : smooth((elapsed - focusStarted) / 0.65)
    const selected = board * 48 + active
    const [b, h, t, d] = split(selected)
    conversation(tr('Conversation B = ', 'Conversation B = ') + b)
    value(formula(selected))
    address(tr('Linear index   ', 'Indice linéaire   ') + selected)
    bytes(tr('Bytes ', 'Octets ') + 2 * selected + tr(' and ', ' et ') + (2 * selected + 1))
    slices.forEach((s, i) => {
      s.visible = i === board
    })
    plates.forEach((p, i) => {
      p.visible = !solo || i === h
    })
    for (const [i, obj] of nodes.entries()) {
      if (obj.b !== board) continue
      const { cube, stripe, p } = obj
      const hit = i === selected
      const row = obj.h === h && obj.t === t
      const travel = smooth((entry - 0.05 * (obj.t + obj.d + obj.h)) / 0.6)
      const scale = hit ? 1.08 + 0.09 * Math.sin(Math.PI * focus) : row ? 0.99 : 0.88
      const amount = (0.21 + 0.79 * travel) * scale
      cube.visible = stripe.visible = !solo || obj.h === h
      cube.position.set(p.x + (1 - travel) * 0.64, p.y + (1 - travel) * 0.35, p.z)
      cube.rotation.y = (1 - travel) * 1.04
      cube.scale.setScalar(amount)
      stripe.position.copy(cube.position)
      stripe.position.y += 0.378 * amount
      stripe.rotation.y = cube.rotation.y
      stripe.scale.setScalar(amount)
      light(cube, hit ? gold : colors[obj.h], hit ? 0.45 : row ? 0.23 : 0.045)
      if (!hit && !row) cube.material.color.multiplyScalar(obj.h === h ? 0.62 : 0.38)
      light(stripe, hit ? white : colors[obj.h], 0.46)
    }
    rows.forEach((r, head) =>
      r.forEach((cell, i) => {
        const hit = head === h && i === t * 4 + d
        const row = head === h && Math.floor(i / 4) === t
        light(cell, hit ? gold : row ? colors[h] : slate, hit ? 0.57 : row ? 0.18 : 0.03)
        cell.scale.y = hit ? 1.27 : 1
        cell.position.z = hit ? 0.21 : 0.055
      }),
    )
    curve.v0.copy(nodes[selected].cube.position)
    curve.v2.copy(rows[h][t * 4 + d].position)
    curve.v1.set(0.02, 1.13 + 0.61 * (h - 1), 2.48)
    relay.forEach((m, i) => curve.getPoint((i + 1) / 10, m.position))
    curve.getPoint(focus < 1 ? focus : (time * 1.55) % 1, token.position)
  }
  function choose(n, explanation = '') {
    active = n % 48
    const [b, h, t, d] = split(n)
    const time = b + 0.5
    lastClock = time
    seek(time)
    focusStarted = -1
    showMessage = true
    feedback(
      explanation +
        formula(n) +
        tr('. Index ', '. Indice ') +
        b +
        ' × 48 + ' +
        h +
        ' × 16 + ' +
        t +
        ' × 4 + ' +
        d +
        ' = ' +
        n +
        tr('. The number starts ', '. Le nombre commence à ') +
        n * 2 +
        tr(' bytes from the start of K.', ' octets du début de K.'),
    )
  }
  function pick(key) {
    const i = Number(String(key).split('-')[1])
    if (Number.isInteger(i) && i >= 0 && i < 48) choose(48 * previous + i)
  }
  function neighbor() {
    const n = previous * 48 + active
    if (n === 143) {
      choose(0, tr('End of the array. Return to the start. ', 'Fin du tableau. On repart au début. '))
      return
    }
    const explanation =
      (n + 1) % 48 === 0
        ? tr('New conversation. ', 'Nouvelle conversation. ')
        : (n + 1) % 16 === 0
          ? tr('Next head. ', 'Tête suivante. ')
          : (n + 1) % 4 === 0
            ? tr('Next token. ', 'Token suivant. ')
            : tr('Next coordinate. ', 'Coordonnée suivante. ')
    choose(n + 1, explanation)
  }
  return {
    camera,
    hint: tr(
      'Select a cell in the volume or use the controls to explore its address.',
      'Clique une case du volume ou de la mémoire. Pour atteindre une case cachée, isole sa tête. Les indices commencent à zéro.',
    ),
    steps: [
      [
        tr('Find the four axes', 'Trouver les quatre axes'),
        tr(
          'K holds attention keys. Each conversation B has three heads H. Each level has four tokens T from front to back. Each token has four values D from left to right. A mark shows each magnitude.',
          'K regroupe les clés d’attention. Chaque conversation B a trois têtes H. Chaque étage contient quatre tokens T, de l’avant vers le fond. Chaque token a quatre nombres D de gauche à droite. Le trait sur un cube indique la taille du nombre en valeur absolue.',
        ),
      ],
      [
        tr('Switch conversations', 'Changer de conversation'),
        tr(
          'B moves from 0 to 1. Watch the selected volume and its location in memory.',
          'B passe de 0 à 1. Observe la valeur orange au même endroit. Le sélecteur de conversation représente la quatrième dimension. Une tranche contient 3 × 4 × 4 = 48 nombres.',
        ),
      ],
      [
        tr('Read an address', 'Lire une adresse'),
        tr(
          'On the right, each line represents a contiguous range. Find the number selected in the volume.',
          'À droite, chaque ligne représente une tête. Les nombres voisins de chaque groupe de quatre appartiennent au même token. Clique une case et lis ses quatre indices dans l’ordre B, H, T, D. Les valeurs sont fictives.',
        ),
      ],
      [
        tr('Map volume to memory', 'Passer du volume à la mémoire'),
        tr(
          'Here D changes fastest. Then advance T, H and finally B. Follow the highlighted cell across a boundary.',
          'Ici, D varie en premier. On compte 48 nombres par conversation, 16 par tête et 4 par token. L’indice linéaire vaut B × 48 + H × 16 + T × 4 + D. Essaie le nombre suivant pour voir les retenues.',
        ),
      ],
      [
        tr('Count bytes', 'Compter les octets'),
        tr(
          'Each BF16 number uses two bytes. Multiply the linear index by two to get the offset.',
          'En BF16, un nombre occupe deux octets. Double son indice pour trouver sa position en octets. K seul contient 144 nombres, soit 288 octets. Un cache avec autant de valeurs V demanderait 576 octets pour cette couche, hors métadonnées.',
        ),
      ],
    ],
    buttons: [
      ...each(3, (b) => ['B = ' + b, () => choose(b * 48 + active)]),
      [tr('Next number', 'Nombre suivant'), neighbor],
      [
        tr('Isolate or group', 'Isoler ou réunir'),
        () => {
          solo = !solo
          focusStarted = -1
          showMessage = true
          feedback(
            solo
              ? tr('Only head H = ', 'Seule la tête H = ') +
                  Math.floor(active / 16) +
                  tr(
                    ' is visible. Each head keeps its memory addresses.',
                    ' reste visible. Les trois rangées de mémoire restent accessibles.',
                  )
              : tr('All three heads are visible.', 'Les trois têtes sont visibles pour cette conversation.'),
          )
        },
      ],
    ],
    pick,
    update,
    reset() {
      previous = lastClock = 0
      active = 18
      solo = showMessage = false
      started = focusStarted = null
    },
  }
}

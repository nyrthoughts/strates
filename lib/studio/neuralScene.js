// All moving parts depend on the lesson clock, so scrubbing works in either direction.
export function neuralScene(api, id, en = false) {
  const { T, root, box, cyl, tag, line, pickable, feedback } = api
  const t = (english, french) => (en ? english : french)
  const f = (n) => n.toLocaleString(en ? 'en-US' : 'fr-FR', { maximumFractionDigits: 5 })
  const navy = 0x18324b,
    blue = 0x5897ff,
    green = 0x3ad6b1,
    pink = 0xff779b,
    gold = 0xffbe54
  const white = 0xf1f6ff
  const seq = (length, fn) => Array.from({ length }, (_, i) => fn(i))
  const clip = (x) => Math.max(0, Math.min(1, x))
  const label = (x, y, z, color = white, size = 0.42) => {
    let sprite, previous
    return (value) => {
      if (value === previous) return
      previous = value
      if (sprite) {
        root.remove(sprite)
        sprite.material.map.dispose()
        sprite.material.dispose()
      }
      sprite = tag(root, x, y, z, String(value), color, size)
    }
  }
  function lamp(x, y, z, r, color) {
    const mesh = cyl(root, x, y, z, r, 0.32, color)
    mesh.rotation.x = Math.PI / 2
    mesh.material.emissive.set(color)
    mesh.material.emissiveIntensity = 0.24
    return mesh
  }
  function cable(a, b, color, thickness = 0.044) {
    const wire = line(root, [a, b], color, thickness)
    const dot = lamp(...a, 0.115, color)
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b)
    return (ratio, active = true) => {
      dot.visible = active && ratio > 0 && ratio < 1
      dot.position.copy(start).lerp(end, clip(ratio))
      wire.children[0].material.emissiveIntensity = active ? 0.48 : 0
    }
  }
  const scene = { camera: [1.8, 4, 15] }
  if (id === '10-1') {
    let x = 1,
      y = 1,
      w = 2,
      k = 3
    const score = (i, j) => w * i + j - k
    const tiles = seq(25, (i) => {
      const a = i % 5,
        b = Math.floor(i / 5)
      return pickable(
        box(root, (a - 2) * 1.42 - 0.45, -0.35, (2 - b) * 1.38, 1.3, 0.5, 1.27, navy, 0.09),
        String(i),
      )
    })
    seq(5, (i) => {
      tag(root, (i - 2) * 1.42 - 0.45, -0.22, 3.72, String(i), white, 0.39)
      tag(root, -4.4, -0.22, (2 - i) * 1.38, String(i), white, 0.39)
    })
    tag(root, -4.4, 0.1, -3.92, t('Stains y', 'Taches y'), blue, 0.37)
    tag(root, 4.24, -0.2, 3.68, t('Scratches x', 'Rayures x'), blue, 0.36)
    const border = cyl(root, 0, 0, 0, 0.048, 1, gold)
    const marker = cyl(root, 0, 0, 0, 0.31, 0.33, gold)
    const info = label(0, 0.5, -4.13, white, 0.52)
    const result = label(4.23, 1, 0.05, green, 0.51)
    function change(key) {
      if (key === 'w') w = (w % 4) + 1
      else if (key === 'k') k = (k % 4) + 1
      else {
        x = Number(key) % 5
        y = Math.floor(Number(key) / 5)
      }
      feedback(
        t('Selected box ', 'Boîte choisie ') +
          '(' +
          x +
          ', ' +
          y +
          '). ' +
          t('Score ', 'Score ') +
          score(x, y) +
          '.',
      )
    }
    return {
      camera: [1.4, 13, 9],
      hint: t(
        'Choose any tile. Blue means pass, green means recheck.',
        'Choisis une case. Bleu pour passer, vert pour contrôler.',
      ),
      steps: [
        [
          t('Measure', 'Mesurer'),
          t(
            'Each tile is one possible box. Read the two counts along the edges.',
            'Chaque case représente une boîte possible. Lis ses deux mesures sur les bords.',
          ),
        ],
        [
          t('Separate', 'Séparer'),
          t(
            'The gold line marks zero. Boxes exactly on it need a recheck.',
            'La ligne dorée représente zéro. Les boîtes sur cette ligne passent au contrôle.',
          ),
        ],
        [
          t('Change a weight', 'Changer un poids'),
          t(
            'Raise the scratch weight. Look for boxes that change color.',
            'Augmente le poids des rayures. Repère les boîtes qui changent de couleur.',
          ),
        ],
      ],
      buttons: [
        [t('Weight 1–4', 'Poids 1–4'), () => change('w')],
        [t('Threshold 1–4', 'Seuil 1–4'), () => change('k')],
      ],
      pick: change,
      reset() {
        x = 1
        y = 1
        w = 2
        k = 3
      },
      update(time) {
        tiles.forEach((tile, i) => {
          const margin = score(i % 5, Math.floor(i / 5))
          tile.material.color.set(margin >= 0 ? green : blue)
          tile.position.y = -0.35 + clip(time - 1) * clip(margin / 5) * 0.42
          tile.material.emissive.set(margin >= 0 ? green : blue)
          tile.material.emissiveIntensity = clip(1 - Math.abs(time * 2 - (i % 5))) * 0.45
        })
        const a = new T.Vector3(-3.29, 0.21, (2 - k) * 1.38)
        const b = new T.Vector3(-3.29 + (1.42 * k) / w, 0.21, 2.76)
        border.position.copy(a).lerp(b, 0.5)
        border.scale.y = a.distanceTo(b)
        border.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize())
        marker.position.copy(tiles[x + y * 5].position)
        marker.position.y += 0.56
        info(w + ' × ' + x + ' + ' + y + ' − ' + k + ' = ' + score(x, y))
        result(t('Class ', 'Classe ') + Number(score(x, y) >= 0))
      },
    }
  }
  if (id === '10-2') {
    let x = 0,
      y = 1,
      a = 1,
      rectify = true
    const locations = [
      [-4, 1.5, 0],
      [-4, -1.5, 0],
      [0, 1.5, -0.7],
      [0, -1.5, 0.7],
      [4, 0, 0],
    ]
    const nodes = locations.map((p, i) => pickable(lamp(...p, 0.69, blue), ['x', 'y', 'relu', 'a', 'relu'][i]))
    const values = locations.map(([x, y, z]) => label(x, y, z + 0.26, white, 0.54))
    const wires = [
      [0, 2],
      [1, 2],
      [0, 3],
      [1, 3],
      [2, 4],
      [3, 4],
    ].map(([i, j], n) => cable(locations[i], locations[j], [green, pink, pink, green, gold, gold][n]))
    const formula = label(0, 2.96, 0, green, 0.46),
      check = label(0, -2.94, 0, gold, 0.43)
    tag(root, -4, 2.52, 0, 'x', white, 0.44)
    tag(root, -4, -2.54, 0, 'y', white, 0.44)
    tag(root, 4, 1.16, 0, t('Decision', 'Décision'), white, 0.44)
    const act = (value) => (rectify ? Math.max(0, value) : value)
    function change(key) {
      if (key === 'x') x = 1 - x
      if (key === 'y') y = 1 - y
      if (key === 'a') a = 1 - a
      if (key === 'relu') rectify = !rectify
      const correct = seq(
        4,
        (i) => Number(act((i % 2) - (i >> 1)) + a * act((i >> 1) - (i % 2)) >= 0.5) === Number(i % 2 !== i >> 1),
      ).filter(Boolean).length
      feedback(t('Correct cases ', 'Cas corrects ') + correct + ' / 4.')
    }
    return {
      ...scene,
      hint: t(
        'Flip x and y. Disconnect the lower detector or bypass both ReLUs.',
        'Inverse x et y. Débranche le détecteur du bas ou contourne les deux ReLU.',
      ),
      steps: [
        [
          t('Route the bits', 'Transmettre les bits'),
          t(
            'Mint adds a bit. Pink subtracts it. Both detectors receive both bits.',
            'Le vert ajoute un bit. Le rose le soustrait. Chaque détecteur reçoit les deux bits.',
          ),
        ],
        [
          t('Clip the negatives', 'Couper les valeurs négatives'),
          t(
            'The upper detector computes ReLU(x − y). The lower one computes ReLU(y − x).',
            'En haut, calcule ReLU(x − y). En bas, calcule ReLU(y − x).',
          ),
        ],
        [
          t('Combine', 'Combiner'),
          t(
            'Add both outputs with the displayed weight a on the lower branch. Compare the sum with 0.5.',
            'Additionne les sorties avec le poids a sur la branche du bas. Compare la somme à 0,5.',
          ),
        ],
      ],
      buttons: [
        ['x ↔', () => change('x')],
        ['y ↔', () => change('y')],
        [t('Lower branch', 'Branche basse'), () => change('a')],
        ['ReLU ↔', () => change('relu')],
      ],
      pick: change,
      reset() {
        x = 0
        y = 1
        a = 1
        rectify = true
      },
      update(time) {
        const h = act(x - y),
          j = act(y - x),
          score = h + a * j
        const vector = [x, y, h, j, Number(score >= 0.5)]
        values.forEach((show, i) => {
          show(vector[i])
          nodes[i].material.color.set(vector[i] === 0 ? navy : vector[i] < 0 ? pink : green)
          nodes[i].material.emissiveIntensity = vector[i] === 0 ? 0.02 : 0.21
          nodes[i].scale.setScalar(1 + 0.13 * clip(1 - Math.abs(time - Math.floor(i / 2) - 0.5) * 2))
        })
        wires.forEach((flow, i) => flow(i < 4 ? time : time - 1.75, [x, y, x, y, h, a * j][i] !== 0))
        formula((rectify ? 'ReLU' : t('Linear', 'Linéaire')) + '    ·    a = ' + a)
        check(h + ' + ' + a + ' × (' + j + ') = ' + score + '    ·    XOR = ' + Number(x !== y))
      },
    }
  }
  if (id === '10-3') {
    let rate = 0.05,
      w = 1
    const v = 2
    const pts = seq(4, (i) => [-4.5 + i * 3, 0, 0.35 * Math.sin(i * 2)])
    const nodes = pts.map((p, i) => lamp(...p, 0.76, [blue, blue, green, gold][i]))
    const names = ['x', 'h', 'p', 'L']
    const labels = pts.map(([x, y, z], i) => {
      tag(root, x, 1.21, z, names[i], white, 0.46)
      return label(x, y, z + 0.22, white, 0.45)
    })
    const forward = seq(3, (i) => cable(pts[i], pts[i + 1], green))
    const backward = seq(3, (i) => cable([pts[i + 1][0], -1.56, 0], [pts[i][0], -1.56, 0], pink))
    const gradients = seq(3, (i) => label(pts[i][0] + 1.5, -2.17, 0, pink, 0.39))
    const weights = label(0, 2.52, 0, white, 0.47),
      updated = label(0, -3.03, 0, gold, 0.4)
    const change = () => {
      w = w === 1 ? -1 : 1
    }
    pickable(nodes[1], 'w')
    return {
      ...scene,
      steps: [
        [
          t('Forward', 'Aller'),
          t(
            'Compute h = ReLU(wx), then p = vh. The loss L is half the squared error relative to 6.',
            'Calcule h = ReLU(wx), puis p = vh. La perte L est la moitié du carré de l’écart à 6.',
          ),
        ],
        [
          t('Backward', 'Retour'),
          t(
            'Start with p − 6. Multiply by h to get the gradient of v. Pass through v, ReLU and x for the gradient of w.',
            'Pars de p − 6. Multiplie par h pour le gradient de v. Passe par v, ReLU et x pour celui de w.',
          ),
        ],
        [
          t('Take one step', 'Faire un pas'),
          t(
            'Subtract both scaled gradients together. Compare the new loss below to L in the last node.',
            'Soustrais les deux gradients pondérés en même temps. Compare la nouvelle perte en bas à L dans le dernier disque.',
          ),
        ],
      ],
      hint: t(
        'Compare a large step and a blocked neuron. The pink labels show partial derivatives of L.',
        'Compare un grand pas et un neurone bloqué. En rose, les dérivées partielles de L.',
      ),
      buttons: [
        [
          t('Small step', 'Petit pas'),
          () => {
            rate = 0.05
          },
        ],
        [
          t('Large step', 'Grand pas'),
          () => {
            rate = 0.2
          },
        ],
        ['w ↔', change],
      ],
      pick: change,
      reset() {
        rate = 0.05
        w = 1
      },
      update(time) {
        const h = Math.max(0, 2 * w),
          p = h * v,
          error = p - 6
        const dw = w > 0 ? error * 2 * v : 0,
          dv = error * h
        const nextW = w - rate * dw,
          nextV = v - rate * dv
        const next = Math.max(0, 2 * nextW) * nextV
        labels.forEach((show, i) => show(f([2, h, p, error ** 2 / 2][i])))
        forward.forEach((flow, i) => flow(3 * time - i))
        backward.forEach((flow, i) => flow(3 * (time - 1) - (2 - i)))
        gradients.forEach((show, i) => show(['∂L/∂w', '∂L/∂v', '∂L/∂p'][i] + ' = ' + f([dw, dv, error][i])))
        weights('w = ' + w + '     v = 2     η = ' + f(rate))
        updated('w′ = ' + f(nextW) + '    v′ = ' + f(nextV) + '    L′ = ' + f((next - 6) ** 2 / 2))
        nodes[3].scale.setScalar(1 + 0.18 * Math.sin(Math.PI * clip(time - 2)))
      },
    }
  }
  if (id === '10-4') {
    let bend = null,
      noise = 2
    const point = (x, y) => [4.2 * x, y * 1.17 - 2.78, 0]
    box(root, 0, -2.43, 0, 9.6, 0.13, 1.7, navy)
    seq(5, (i) => {
      const x = i / 2 - 1
      tag(root, 4.2 * x, -2.86, 0, 'x = ' + f(x), white, 0.34)
      box(root, 4.2 * x, -2.34, 0, 0.05, 0.12, 1.19, blue)
    })
    const train = [-1, 0, 1].map((x) => lamp(...point(x, 2 + x), 0.215, gold))
    const valid = [-0.5, 0.5].map((x) => lamp(...point(x, 2 + x), 0.215, green))
    const stems = [0, -0.5, 0.5].map(() => box(root, 0, 0, 0, 0.056, 1, 0.056, pink))
    const curve = seq(40, () => cyl(root, 0, 0, 0, 0.052, 1, blue))
    const trainInfo = label(-2.53, 3.15, 0, gold, 0.4),
      valInfo = label(2.54, 3.15, 0, green, 0.4)
    const dial = label(-3, 1.78, 0, blue, 0.54)
    const change = () => {
      noise = 2 - noise
    }
    pickable(train[1], 'noise')
    return {
      ...scene,
      steps: [
        [
          t('A clean signal', 'Signal propre'),
          t(
            'Blue follows 2 + x. The middle training reading in gold is too high.',
            'Le bleu suit 2 + x. La mesure centrale en or est trop haute.',
          ),
        ],
        [
          t('Follow the noise', 'Suivre le bruit'),
          t(
            'Bend the curve to reduce training error. Pink segments measure the distances to observations.',
            'Courbe la ligne pour réduire l’erreur d’entraînement. Les segments roses mesurent les écarts aux observations.',
          ),
        ],
        [
          t('Read the holdout', 'Lire la validation'),
          t(
            'Green points are independent validation data. Find the bend that minimizes their mean squared error.',
            'Les points verts sont des mesures indépendantes de validation. Trouve la courbure qui minimise leur erreur quadratique moyenne.',
          ),
        ],
      ],
      hint: t(
        'Play for an automatic fit. Choose a to lock the curve. Click the middle dot to remove or restore noise.',
        'Lance la lecture pour ajuster la courbe. Choisis a pour la figer. Clique au centre pour retirer ou remettre le bruit.',
      ),
      buttons: [
        ...seq(3, (i) => [
          'a = ' + i,
          () => {
            bend = i
          },
        ]),
        [t('Noise ↔', 'Bruit ↔'), change],
        [
          'Auto',
          () => {
            bend = null
          },
        ],
      ],
      pick: change,
      reset() {
        noise = 2
        bend = null
      },
      update(time) {
        const a = bend ?? 2 * clip(time - 1)
        const pred = (x) => 2 + x + a * (1 - x * x)
        train[1].position.set(...point(0, 2 + noise))
        curve.forEach((part, i) => {
          const x = i / 20 - 1,
            y = (i + 1) / 20 - 1
          const p = new T.Vector3(...point(x, pred(x))),
            q = new T.Vector3(...point(y, pred(y)))
          part.position.copy(p).lerp(q, 0.5)
          part.scale.y = p.distanceTo(q) + 0.012
          part.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), q.sub(p).normalize())
        })
        stems.forEach((stem, i) => {
          const node = [train[1], ...valid][i],
            x = node.position.x / 4.2
          const y = point(x, pred(x))[1]
          stem.position.set(4.2 * x, (node.position.y + y) / 2, 0)
          stem.scale.y = Math.max(0.001, Math.abs(node.position.y - y))
        })
        const rounded = (x) => f(Math.round(x * 1000) / 1000)
        trainInfo(t('Training ', 'Entraînement ') + rounded((a - noise) ** 2 / 3))
        valInfo('Validation ' + rounded((0.75 * a) ** 2))
        dial('a = ' + rounded(a))
      },
    }
  }
  let bits = [0, 0, 1, 1, 0]
  const cells = seq(5, (i) => pickable(box(root, (i - 2) * 2, 1.45, 0, 1.48, 1.25, 1.3, navy, 0.13), String(i)))
  const digits = seq(5, (i) => label((i - 2) * 2, 1.45, 0.77, white, 0.65))
  const outputs = seq(4, (i) => label((i - 1.5) * 2, 0, 0, green, 0.48))
  const states = seq(5, (i) => label((i - 2) * 2, -1.46, 0, gold, 0.42))
  const frame = box(root, 0, 1.45, -0.79, 3.89, 1.7, 0.25, green)
  const cursor = box(root, 0, -1.89, 0, 1.44, 0.07, 0.44, gold)
  const check = label(0, -2.85, 0, pink, 0.44)
  tag(root, 0, 2.88, 0, t('Filter [−1, +1]', 'Filtre [−1, +1]'), green, 0.47)
  tag(root, 0, -0.77, 0, 'h ← h/2 + x', gold, 0.36)
  function change(key) {
    bits[Number(key)] = 1 - bits[Number(key)]
  }
  return {
    ...scene,
    steps: [
      [
        t('Slide', 'Glisser'),
        t(
          'Subtract left from right under the green window. Find the largest output in the row below.',
          'Soustrais la gauche de la droite sous la fenêtre verte. Cherche la plus grande sortie en dessous.',
        ),
      ],
      [
        t('Accumulate', 'Accumuler'),
        t(
          'The gold row shows successive states. Halve the previous state before adding each bit.',
          'La ligne dorée donne les états successifs. Divise l’état précédent par deux avant d’ajouter le bit.',
        ),
      ],
      [
        t('Decide', 'Décider'),
        t(
          'The tree checks for a rise only between bits 2 and 3. Shift the strip left. Which result stays the same?',
          'L’arbre teste la montée entre les bits 2 et 3 seulement. Décale la bande à gauche. Quel résultat reste identique ?',
        ),
      ],
    ],
    hint: t(
      'Click a bit to flip it. Compare the strongest rise, the last state and the tree result.',
      'Clique sur un bit pour l’inverser. Compare la plus forte montée, l’état final et la réponse de l’arbre.',
    ),
    buttons: [
      [
        t('Rotate left', 'Décaler à gauche'),
        () => {
          bits.push(bits.shift())
        },
      ],
      [
        t('Rotate right', 'Décaler à droite'),
        () => {
          bits.unshift(bits.pop())
        },
      ],
      ['x₂ ↔', () => change('1')],
      ['x₃ ↔', () => change('2')],
    ],
    pick: change,
    reset() {
      bits = [0, 0, 1, 1, 0]
    },
    update(time) {
      let h = 0
      const edges = seq(4, (i) => bits[i + 1] - bits[i])
      frame.position.x = clip(time) * 6 - 3
      cursor.position.x = clip(time - 1) * 8 - 4
      bits.forEach((bit, i) => {
        cells[i].material.color.set(bit ? blue : navy)
        cells[i].material.emissive.set(pink)
        cells[i].material.emissiveIntensity = i === 1 || i === 2 ? clip(time - 2) * 0.5 : 0
        digits[i](bit)
        h = h / 2 + bit
        states[i](f(h))
        if (i < 4) outputs[i](edges[i])
      })
      check(
        'max = ' +
          Math.max(...edges) +
          '    h₅ = ' +
          f(h) +
          t('    tree = ', '    arbre = ') +
          Number(bits[1] === 0 && bits[2] === 1),
      )
    },
  }
}

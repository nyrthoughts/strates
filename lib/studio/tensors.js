import { tr } from '@/lib/locale'
// Shared visual primitives for the ten matrix, model and training scenes.
export function tensorScene(api, id) {
  const { T, root, box, cyl, line, tag, group, pickable, feedback, seek } = api
  const ink = '#15263c',
    dim = '#314a64',
    sky = '#59b6fa',
    jade = '#44dcc0',
    gold = '#ffae54',
    lilac = '#b09aff',
    pink = '#ff7689',
    white = '#f2f8ff'
  const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i))
  const clamp = (n) => Math.min(1, Math.max(0, n)),
    ease = (n) => clamp(n) ** 2 * (3 - 2 * clamp(n))
  const round = (n) => Math.round(n * 1000) / 1000
  const f = (n) => round(n).toLocaleString(tr('en-US', 'fr-FR'), { maximumFractionDigits: 3 }).replace('-', '−')
  const num = (n) => (n < 0 ? '(' + f(n) + ')' : f(n))
  const paint = (mesh, color) => {
    if (mesh.material?.color) mesh.material.color.set(color)
  }
  const phase = (t, n) => Math.min(Math.floor(t), n - 1)
  const label = (x, y, z, str, color = white, size = 0.34, p = root) => tag(p, x, y, z, str, color, size)
  const V = (x, y, z) => new T.Vector3(x, y, z)
  // Reuse a texture per readout. Changing the time never adds scene objects.
  function readout(x, y, z, size = 0.35, color = white, p = root) {
    if (typeof document === 'undefined' || !T.CanvasTexture) {
      return () => {}
    }
    const canvas = document.createElement('canvas')
    canvas.width = 1024
    canvas.height = 80
    const ctx = canvas.getContext('2d')
    if (!ctx) return () => {}
    const tex = new T.CanvasTexture(canvas)
    tex.colorSpace = T.SRGBColorSpace
    tex.minFilter = T.LinearFilter
    tex.generateMipmaps = false
    const mat = new T.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false })
    const sprite = new T.Sprite(mat)
    sprite.renderOrder = 6
    sprite.position.set(x, y, z)
    p.add(sprite)
    sprite.scale.set(12.8 * size, size, 1)
    sprite.raycast = () => {}
    let prev = ''
    const draw = (str, c = color) => {
      const key = String(str) + '|' + c
      if (key === prev) return
      prev = key
      ctx.clearRect(0, 0, 1024, 80)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = '700 52px system-ui,sans-serif'
      ctx.lineJoin = 'round'
      ctx.lineWidth = 8
      ctx.strokeStyle = 'rgba(6,17,31,.9)'
      ctx.strokeText(String(str), 512, 41, 1000)
      ctx.fillStyle = c
      ctx.fillText(String(str), 512, 41, 1000)
      tex.needsUpdate = true
    }
    draw.position = sprite.position
    return draw
  }
  function tile(x, y, z, w, h, c, key, depth = 0.38, p = root) {
    const g = group(p, x, y, z)
    box(g, 0, 0, -0.04, w, h, depth, ink, 0.045)
    const face = box(g, 0, 0, depth / 2, w * 0.94, h * 0.93, 0.096, c, 0.035)
    if (key != null) pickable(g, key)
    const set = readout(0, 0, depth / 2 + 0.07, Math.min(0.52, 0.72 * h), white, g)
    return { g, set, face, at: V(x, y, z + depth / 2 + 0.08), paint: (c) => paint(face, c) }
  }
  const base = (x, y, z, w, d, c = ink) => box(root, x, y, z, w, 0.18, d, c, 0.06)
  function bank(x, y, z, w, h, name, c) {
    box(root, x, y, z - 0.45, w, h, 0.4, ink, 0.07)
    box(root, x, y + h / 2 - 0.09, z - 0.22, w - 0.28, 0.055, 0.065, c, 0)
    label(x, y + h / 2 + 0.34, z, name, c, 0.38)
  }
  function connection(c, r = 0.022) {
    const g = group(root)
    const shaft = cyl(g, 0, 0, 0, r, 1, c)
    const arrow = box(g, 0, 0, 0, 0.13, 0.13, 0.13, c, 0.02)
    const up = V(0, 1, 0),
      dir = new T.Vector3()
    return (a, b, t, show = true) => {
      g.visible = !!show
      if (!show) return
      dir.subVectors(b, a)
      shaft.scale.y = dir.length()
      shaft.position.lerpVectors(a, b, 0.5)
      shaft.quaternion.setFromUnitVectors(up, dir.normalize())
      arrow.position.lerpVectors(a, b, t)
    }
  }
  const cycle = (t, k = 1) => (t * k) % 1
  const button = (text, fn) => [text, fn]
  const cam = [2.6, 3.8, 15]
  let clock = 0
  const move = (t) => {
    clock = t
    seek(t)
  }
  if (id === '2-3') {
    const X = [2, 1, 0, 3],
      W = [3, 1, 2, -1]
    let out = 0
    const slots = [X, W, []].map((_, m) => {
      const x = (m - 1) * 3.58,
        c = [sky, gold, jade][m]
      bank(
        x,
        0.7,
        -0.32,
        2.88,
        2.75,
        ['X · messages', tr('W · weights', 'W · poids'), tr('Y · results', 'Y · résultats')][m],
        c,
      )
      return range(4, (i) =>
        tile(x + ((i % 2) - 0.5) * 1.25, 1.25 - Math.floor(i / 2) * 1.15, -0.32, 1.13, 1.04, dim, 'xwy'[m] + i),
      )
    })
    label(-1.79, 0.7, 0, '×', white, 0.49)
    label(1.79, 0.7, 0, '=', white, 0.49)
    const pads = [-3.13, 0, 3.13].map((x, i) => {
      const a = tile(x, -1.42, 1.05, 2.58, 0.77, ink, null, 0.55)
      label(
        x,
        -2.12,
        1.06,
        [tr('Product 1', 'Produit 1'), tr('Product 2', 'Produit 2'), tr('Sum', 'Somme')][i],
        [sky, gold, jade][i],
        0.32,
      )
      return a
    })
    label(-1.57, -1.42, 1.2, '+', white, 0.46)
    label(1.56, -1.42, 1.2, '=', white, 0.46)
    const cables = [sky, gold, sky, gold, jade].map((c) => connection(c))
    const details = () => {
      const r = 2 * Math.floor(out / 2),
        c = out % 2
      const terms = [X[r] * W[c], X[r + 1] * W[2 + c]]
      return { r, c, terms, total: terms[0] + terms[1] }
    }
    function update(t) {
      clock = t
      const { r, c, terms, total } = details(),
        s = phase(t, 4)
      slots.forEach((arr, m) =>
        arr.forEach((a, i) => {
          const row = 2 * Math.floor(i / 2),
            col = i % 2
          const active = m === 0 ? row === r : m === 1 ? col === c : i === out
          const hit = m === 2 ? s >= 2 : s > 1 || (m === 0 ? col : row / 2) === s
          const value = m === 0 ? X[i] : m === 1 ? W[i] : X[row] * W[col] + X[row + 1] * W[2 + col]
          a.set(f(value), active ? white : '#afc5dc')
          a.paint(active ? (hit ? [sky, gold, jade][m] : ['#266b97', '#a6602b', '#157569'][m]) : dim)
          a.g.position.z = -0.32 + (active ? 0.1 : 0) + (active && hit ? 0.14 * Math.sin(Math.PI * cycle(t)) : 0)
        }),
      )
      pads[0].set(f(X[r]) + ' × ' + num(W[c]) + ' = ' + f(terms[0]))
      pads[1].set(f(X[r + 1]) + ' × ' + num(W[c + 2]) + ' = ' + f(terms[1]))
      pads[2].set(f(terms[0]) + ' + ' + num(terms[1]) + ' = ' + f(total))
      pads.forEach((a, i) => a.paint(s === i ? ['#245a81', '#a05823', '#197665'][i] : dim))
      for (let k = 0; k < 2; k++) {
        cables[2 * k](slots[0][r + k].at, pads[k].at, cycle(t, 1.5), s === k)
        cables[2 * k + 1](slots[1][c + 2 * k].at, pads[k].at, cycle(t, 1.5), s === k)
      }
      cables[4](pads[2].at, slots[2][out].at, cycle(t, 1.5), s >= 2)
    }
    function pick(key) {
      const m = key[0],
        i = +key[1]
      if (m === 'x') {
        X[i] = (X[i] + 1) % 5
        out = 2 * Math.floor(i / 2) + (out % 2)
      }
      if (m === 'w') {
        W[i] = W[i] >= 3 ? -2 : W[i] + 1
        out = 2 * Math.floor(out / 2) + (i % 2)
      }
      if (m === 'y') out = i
      const { r, c, total } = details()
      move(m === 'w' ? Math.floor(i / 2) : m === 'x' ? i % 2 : 0)
      feedback(
        tr('Row ', 'Ligne ') +
          (1 + r / 2) +
          tr(' of X, column ', ' de X, colonne ') +
          (c + 1) +
          tr(' of W. ', ' de W. ') +
          f(X[r]) +
          ' × ' +
          num(W[c]) +
          ' + ' +
          f(X[r + 1]) +
          ' × ' +
          num(W[c + 2]) +
          ' = ' +
          f(total) +
          '.',
      )
    }
    return {
      camera: cam,
      hint: tr(
        'Select a Y cell to trace its inputs.',
        'Clique une case de Y pour la décomposer. Clique un nombre de X ou W pour le modifier.',
      ),
      steps: [
        [
          tr('Choose a cell', 'Choisis une case'),
          tr(
            'The green cell takes a row from X and a column from W. Multiply their first entries.',
            'La case verte prend une ligne bleue et une colonne orange. Suis les fils vers le premier produit, le premier nombre de la ligne fois le premier de la colonne.',
          ),
        ],
        [
          tr('Second product', 'Le deuxième produit'),
          tr(
            'Move one position along the row and down the column. Multiply these entries too.',
            'Avance d’un rang dans la ligne et descends d’un rang dans la colonne. Observe le second produit en bas.',
          ),
        ],
        [
          tr('Sum the products', 'Additionne les produits'),
          tr(
            'Write the sum in the selected output cell. Trace the two paths that produced it.',
            'La somme revient dans la case verte. Chaque résultat demande deux multiplications et deux accumulations si le compteur démarre à zéro.',
          ),
        ],
        [
          tr('Change one input', 'Change une seule entrée'),
          tr(
            'Select a cell in X. Only outputs using that row can change. Try the same experiment with W.',
            'Clique une case de X. Les résultats de sa ligne changent si les poids associés sont non nuls. Clique dans W pour voir l’effet sur une colonne.',
          ),
        ],
      ],
      update,
      pick,
      buttons: [
        button(tr('Next cell', 'Case suivante'), () => pick('y' + ((out + 1) % 4))),
        button(tr('Change first weight', 'Changer le premier poids'), () => pick('w0')),
      ],
      get sample() {
        return [...X, ...W, out]
      },
      edit(values) {
        X.splice(0, 4, ...values.slice(0, 4))
        W.splice(0, 4, ...values.slice(4, 8))
        pick('y' + values[8])
      },
      reset() {
        X.splice(0, 4, 2, 1, 0, 3)
        W.splice(0, 4, 3, 1, 2, -1)
        out = 0
      },
    }
  }
  if (id === '4-1') {
    const words = [tr('check', 'chèque'), tr('bank', 'banque'), tr('seeds', 'graines')],
      rows = [
        [4, 1],
        [3, 4],
        [2, -3],
      ]
    let i = 1,
      other = false
    bank(-3.62, 0.2, -0.58, 3.18, 3.48, tr('Token table', 'Table des tokens'), sky)
    const wordTiles = rows.map((v, j) => {
      const p = tile(-3.64, 1.17 - j, -0.58, 2.76, 0.8, dim, 'word' + j)
      p.set(words[j] + '   [' + v.join('  ') + ']')
      return p
    })
    const norm = tile(0.08, 1.23, -0.51, 2.83, 0.86, dim, 'norm')
    const plus = tile(0.08, -1.06, -0.51, 2.83, 0.86, dim, 'context')
    const output = tile(3.62, 0.04, -0.51, 2.48, 1.06, dim, 'context')
    label(0.08, 2, -0.51, tr('Normalization', 'Normalisation'), lilac, 0.36)
    label(0.08, -1.84, -0.51, tr('Selected correction', 'Correction choisie'), gold, 0.35)
    label(3.62, 0.92, -0.51, tr('New row', 'Nouvelle ligne'), jade, 0.36)
    const equation = readout(0, -2.52, 0.2, 0.4)
    const direct = connection(sky),
      read = connection(lilac),
      adjust = connection(gold),
      add = connection(jade)
    const source = V(-2.24, 0.04, 0.7),
      target = V(2.36, 0.04, 0.7)
    label(0.08, 0.38, 0.68, tr('Original input', 'Entrée conservée'), sky, 0.3)
    function update(t) {
      clock = t
      const [a, b] = rows[i],
        rms = Math.sqrt((a * a + b * b) / 2)
      const d = other ? [2, -1] : [-1, 2]
      wordTiles.forEach((w, j) => {
        w.paint(j === i ? '#2974a6' : dim)
        w.g.position.z = j === i ? -0.34 : -0.58
      })
      norm.set(f(a / rms) + '    ' + f(b / rms))
      plus.set('[ ' + d.join('     ') + ' ]')
      output.set('[ ' + (a + d[0]) + '     ' + (b + d[1]) + ' ]')
      norm.paint(t >= 1 && t < 2 ? '#705caa' : dim)
      plus.paint(t >= 2 && t < 3 ? '#a25d23' : dim)
      output.paint(t >= 3 ? '#1d8877' : dim)
      source.y = wordTiles[i].at.y
      read(source, V(-1.29, 1.23, 0), cycle(t, 1.5), t < 2)
      adjust(V(0.08, 0.77, 0), V(0.08, -0.63, 0), cycle(t, 1.5), t >= 1 && t < 3)
      direct(source, target, cycle(t), t >= 2)
      add(V(1.52, -1.06, 0.14), target, cycle(t), t >= 2)
      equation(
        t < 1
          ? '« ' + words[i] + ' »   →   [ ' + a + '    ' + b + ' ]'
          : t < 2
            ? tr('Scale = √((', 'Échelle = √((') + a + '² + ' + num(b) + '²) / 2) ≈ ' + f(rms)
            : '[' + a + '   ' + b + ']  +  [' + d.join('   ') + ']  =  [' + (a + d[0]) + '   ' + (b + d[1]) + ']',
      )
    }
    function pick(k) {
      if (k.startsWith('word')) {
        i = +k.slice(4)
        move(0)
        feedback(
          tr('You are reading the row for “ ', 'Tu lis la ligne de « ') +
            words[i] +
            tr(' ”. It contains two coordinates.', ' ». Elle contient deux coordonnées.'),
        )
      } else if (k === 'norm') {
        move(1)
        feedback(
          tr(
            'Divide both coordinates by the same scale. Compare their relative sizes.',
            'Les deux coordonnées sont divisées par la même échelle. Ici les coefficients appris valent 1 et on néglige la petite constante.',
          ),
        )
      } else {
        other = !other
        move(3)
        feedback(
          tr(
            'The correction changed. Inspect the sum and the original input.',
            'La correction a changé. Regarde la ligne de départ, puis la somme à droite. Les corrections sont données pour illustrer deux contextes.',
          ),
        )
      }
    }
    return {
      camera: cam,
      steps: [
        [
          tr('Look up a token', 'Retrouve un token'),
          tr(
            'Each table entry holds a learned vector. Choose a word to retrieve its row.',
            'Chaque entrée de la table possède un vecteur de départ. Clique un mot et observe ses deux coordonnées.',
          ),
        ],
        [
          tr('Stabilize the values', 'Stabilise les nombres'),
          tr(
            'Estimate scale by squaring the coordinates, averaging and taking a square root. A small constant avoids division by zero.',
            'Pour estimer leur échelle, prends la racine de la moyenne des carrés. La branche du haut divise les deux nombres par cette échelle.',
          ),
        ],
        [
          tr('Add context', 'Ajoute le contexte'),
          tr(
            'A learned transformation supplies a correction that depends on context. Change the context to test it.',
            'Une transformation apprise fournirait une correction. Ici, deux corrections fictives te permettent de comparer deux contextes pour le même mot.',
          ),
        ],
        [
          tr('Trace the direct path', 'Suis le chemin direct'),
          tr(
            'The original row joins the correction through a residual connection. Which part stays fixed when context changes?',
            'La ligne originale rejoint la sortie par le fil bleu. La correction s’ajoute coordonnée par coordonnée à cette ligne.',
          ),
        ],
      ],
      hint: tr(
        'Choose a word on the left, then change the context.',
        'Choisis un mot à gauche. Clique la correction orange pour changer de contexte.',
      ),
      pick,
      update,
      buttons: [
        button(tr('Another word', 'Autre mot'), () => pick('word' + ((i + 1) % 3))),
        button(tr('Another context', 'Autre contexte'), () => pick('context')),
      ],
      reset() {
        i = 1
        other = false
      },
    }
  }
  if (id === '4-2') {
    const words = [tr('The', 'Le'), tr('lake', 'lac'), tr('is', 'est'), tr('blue', 'bleu')],
      keys = [0, 1, -1, 0.5],
      values = [2, 10, 6, 4]
    let row = 1,
      q = 1
    bank(-2.63, 0.03, -0.64, 4.88, 4.25, tr('Which cells are visible?', 'Quelles cases peut-on lire ?'), sky)
    const heads = words.map((w, i) => {
      const item = tile(-4.52, 1.43 - i * 0.915, -0.62, 0.86, 0.72, dim, 'r' + i)
      item.set(w)
      return item
    })
    const cells = range(16, (n) => {
      const i = Math.floor(n / 4),
        j = n % 4
      return tile(-3.58 + j * 0.92, 1.43 - i * 0.915, -0.62, 0.8, 0.72, ink, 's' + i + j)
    })
    base(2.65, -1.53, 0.15, 4.7, 2.24)
    const bars = range(4, (j) => {
      const x = 1.01 + 1.1 * j
      const g = group(root, x, -1.42, 0.06)
      const col = box(g, 0, 0.5, 0, 0.7, 1, 0.86, [sky, gold, jade, lilac][j], 0.03)
      const amount = readout(0, 0.37, 0, 0.33, white, g)
      const name = tile(x, -1.75, 0.99, 1, 0.51, dim, 'k' + j, 0.24)
      name.set('V ' + values[j])
      pickable(g, 'k' + j)
      return { col, amount, g }
    })
    label(2.64, 2.56, 0.1, tr('Shares after softmax', 'Parts après softmax'), gold, 0.38)
    const calc = readout(1.7, -2.64, 0.24, 0.38),
      source = readout(-2.8, -2.64, 0, 0.38, sky)
    const weights = () => {
      const s = keys.map((k, j) => (j > row ? 0 : Math.exp(q * k)))
      const z = s.reduce((a, b) => a + b)
      return s.map((v) => v / z)
    }
    const sum = () => weights().reduce((a, b, j) => a + b * values[j], 0)
    function update(t) {
      clock = t
      const w = weights()
      heads.forEach((a, i) => a.paint(row === i ? '#2378a6' : dim))
      cells.forEach((a, n) => {
        const i = Math.floor(n / 4),
          j = n % 4,
          allowed = j <= i
        a.paint(!allowed ? '#1b2a40' : i === row ? '#25628b' : dim)
        a.g.position.z = -0.62 + (i === row && allowed ? 0.18 + 0.12 * w[j] : 0)
        a.set(allowed ? f((i === row ? q : 1) * keys[j]) : '×', allowed ? white : '#78869a')
      })
      bars.forEach(({ col }, j) => {
        const he = 0.05 + w[j] * 2.92 * (0.8 + 0.2 * ease(t - 1))
        col.scale.y = he
        col.position.y = he / 2
        paint(col, j <= row ? [sky, gold, jade, lilac][j] : dim)
        bars[j].amount(f(Math.round(w[j] * 1000) / 10) + ' %')
        bars[j].amount.position?.set(0, he + 0.24, 0)
      })
      source(tr('Q for “ ', 'Q de « ') + words[row] + ' » = ' + f(q))
      calc(tr('Weighted sum of V ≈  ', 'Somme des parts × V  ≈  ') + f(sum()), jade)
    }
    function pick(k) {
      if (k[0] === 's' && +k[2] > +k[1]) {
        row = +k[1]
        move(0)
        feedback(
          '« ' +
            words[row] +
            tr(' ” precedes “ ', ' » précède « ') +
            words[+k[2]] +
            tr(
              ' ”. The causal mask excludes this cell. Its share stays zero.',
              ' ». Le masque causal exclut cette case. Sa part reste nulle.',
            ),
        )
        return
      }
      if (k[0] === 'r') {
        row = +k[1]
        move(0)
      } else if (k === 'q') {
        q = q === 1 ? 2 : 1
        move(1)
      } else {
        const j = +k.at(-1)
        row = k[0] === 's' ? +k[1] : Math.max(j, row)
        keys[j] = keys[j] >= 2 ? -1 : keys[j] + 0.5
        move(2)
      }
      feedback(
        tr('At “ ', 'À « ') +
          words[row] +
          ' », ' +
          (row + 1) +
          tr(' position(s) are visible. The mixture is ', ' position(s) sont visibles. Le mélange vaut ') +
          f(sum()) +
          '.',
      )
    }
    return {
      camera: [2, 3.3, 15],
      hint: tr(
        'Select a word to choose its query. Try changing the lake key.',
        'Clique un mot pour choisir sa ligne, puis un score pour modifier la clé de sa colonne.',
      ),
      steps: [
        [
          tr('Read left to right', 'Lis de gauche à droite'),
          tr(
            'The sentence is “The lake is blue”. A query can see its own position and earlier words. Future words stay hidden.',
            'La phrase est « Le lac est bleu ». Chaque ligne correspond à un mot. Une croix marque une source future. Clique « Le » puis « lac » pour comparer leurs accès.',
          ),
        ],
        [
          tr('Multiply Q by each key', 'Multiplie Q par chaque clé'),
          tr(
            'Each vector has one component here. Multiply the query by the visible keys to form scores.',
            'Ici chaque vecteur a une seule coordonnée. Les scores de la ligne choisie valent Q × K. Modifie un score et regarde les autres lignes qui partagent cette clé.',
          ),
        ],
        [
          tr('Inspect shares', 'Observe les parts'),
          tr(
            'Column height shows the share after softmax. Visible shares sum to one.',
            'La hauteur de chaque colonne suit la part du mot après softmax. Une source interdite garde une part de zéro. Les autres parts totalisent 100 % avant arrondi.',
          ),
        ],
        [
          tr('Mix the values', 'Mélange les valeurs'),
          tr(
            'Multiply each share by V under the bar. Sum the products. Doubling Q favors the highest scores.',
            'Multiplie chaque part par sa valeur V inscrite sous la barre, puis additionne ces produits. Doubler Q favorise les scores les plus hauts.',
          ),
        ],
      ],
      update,
      pick,
      buttons: [
        button(tr('Next word', 'Mot suivant'), () => pick('r' + ((row + 1) % 4))),
        button(tr('Change the key for “lake”', 'Modifier la clé de « lac »'), () => pick('k1')),
        button(tr('Toggle Q between 1 and 2', 'Q entre 1 et 2'), () => pick('q')),
      ],
      reset() {
        row = 1
        q = 1
        keys.splice(0, 4, 0, 1, -1, 0.5)
      },
    }
  }
  if (id === '4-3') {
    let n = 4,
      full = false
    base(-2.75, -0.64, 0, 4.48, 4.6)
    base(2.67, -0.64, 0, 4.72, 4.6)
    const cols = range(8, (i) => {
      const z = -1.86 + i * 0.53
      const g = group(root, -2.75, -0.54, z)
      range(8, (j) => box(g, (j - 3.5) * 0.48, 0.35, 0, 0.4, 0.7, 0.392, j < 4 ? sky : jade, 0.022))
      pickable(g, 'n' + (i + 1))
      return g
    })
    const pairs = range(64, (i) => {
      const b = box(
        root,
        0.82 + (i % 8) * 0.53,
        -0.35,
        -1.86 + Math.floor(i / 8) * 0.53,
        0.456,
        0.4,
        0.456,
        gold,
        0.02,
      )
      pickable(b, 'n' + (Math.max(Math.floor(i / 8), i % 8) + 1))
      return b
    })
    label(-2.75, 1.06, -1.4, tr('One computation per row', 'Un calcul par ligne'), sky, 0.4)
    label(2.64, 1.06, -1.4, tr('One cell per pair', 'Une case par couple'), gold, 0.4)
    const left = readout(-2.7, -1.12, 2.1, 0.41, sky),
      right = readout(2.7, -1.12, 2.1, 0.41, gold)
    const lesson = readout(0, 2.5, 0.02, 0.42)
    function update(t) {
      clock = t
      const count = full ? n * n : (n * (n + 1)) / 2
      const index = Math.min(n - 1, Math.floor(n * cycle(t)))
      cols.forEach((g, j) => {
        g.visible = j < n
        g.position.y = -0.54 + (j === index && t < 1 ? 0.39 : 0)
      })
      pairs.forEach((b, k) => {
        const i = Math.floor(k / 8),
          j = k % 8,
          active = full || j <= i
        b.visible = i < n && j < n
        b.scale.y = !active ? 0.12 : t >= 1 && t < 2 && index === i ? 2 : 1
        b.position.y = -0.54 + 0.2 * b.scale.y
        paint(b, !active ? dim : i === j ? lilac : j > i ? pink : gold)
      })
      left(n + ' × 1 280 = ' + f(n * 1280) + ' FLOP')
      right(count + ' × 32 = ' + f(count * 32) + ' FLOP')
      lesson(
        n +
          ' tokens     ·     ' +
          count +
          tr(' pairs     ·     ', ' couples     ·     ') +
          f(1280 * n + count * 32) +
          ' FLOP',
      )
    }
    function pick(k) {
      if (k === 'mask') full = !full
      else n = +k.slice(1)
      move(k === 'mask' ? 2 : 1)
      feedback(
        n +
          tr(' rows of 640 active weights. ', ' lignes de 640 poids actifs. ') +
          (full
            ? tr(
                'The full square also computes positions hidden by the causal mask.',
                'Le carré complet calcule aussi les cases futures en rose, qui seront masquées.',
              )
            : tr('The triangle holds ', 'Le triangle contient ') +
              (n * (n + 1)) / 2 +
              tr(' useful pairs including the purple diagonal.', ' couples utiles, diagonale violette comprise.')),
      )
    }
    return {
      camera: [3.2, 9.7, 13],
      steps: [
        [
          tr('Count rows', 'Compte les lignes'),
          tr(
            'Each blue row on the left represents the work of applying weights to one token.',
            'À gauche, chaque rangée bleue et verte représente un token de largeur huit. Les 640 poids de cette couche fictive demandent environ 1 280 opérations par ligne.',
          ),
        ],
        [
          tr('Count pairs', 'Compte les couples'),
          tr(
            'Each row on the right compares a query with keys. The diagonal includes the current position.',
            'Chaque ligne à droite compare un token à ceux qui le précèdent et à lui-même. Avec quatre tokens, tu comptes 1 + 2 + 3 + 4 cases colorées. Chaque couple coûte environ 4 × 8 opérations.',
          ),
        ],
        [
          tr('Compute the full square', 'Calcule le carré entier'),
          tr(
            'Switch between triangle and square. Compare useful pairs with work done before masking.',
            'Bascule entre triangle et carré. Les cases roses sont du travail supplémentaire si on calcule tout avant de masquer le futur.',
          ),
        ],
        [
          tr('Extend the text', 'Allonge le texte'),
          tr(
            'Go from four to eight tokens. Rows double. How many cells does the full square have now?',
            'Passe de quatre à huit tokens avec le masque actif. Les lignes doublent. Les couples utiles passent de 10 à 36. Observe les deux coûts en bas.',
          ),
        ],
      ],
      hint: tr(
        'Select a row to truncate the sequence or switch the mask.',
        'Clique une rangée pour couper le texte à cet endroit. Ajoute des tokens avec les boutons.',
      ),
      update,
      pick,
      buttons: [
        button('4 tokens', () => pick('n4')),
        button('8 tokens', () => pick('n8')),
        button(tr('Triangle or square', 'Triangle ou carré'), () => pick('mask')),
      ],
      reset() {
        n = 4
        full = false
      },
    }
  }
  if (id === '4-4') {
    const words = [
      tr('The', 'Le'),
      tr('black', 'chat'),
      tr('cat', 'noir'),
      tr('sleeps', 'dort'),
      tr('here', 'ici'),
      tr('too', 'aussi'),
    ]
    let chosen = 0
    const channels = range(6, (i) => {
      const x = (i - 2.5) * 1.55,
        g = group(root, x, 0, 0)
      box(g, 0, -1.55, 0, 1.42, 0.22, 2.5, ink, 0.04)
      const parts = range(2, (j) => {
        const h = group(g, 0, j * 1.09 - 1.2, 0)
        box(h, 0, -0.14, 0, 1.38, 0.13, 2.31, dim, 0.04)
        const kv = range(8, (k) =>
          box(
            h,
            k % 2 ? 0.32 : -0.32,
            0.23,
            (Math.floor(k / 2) - 1.5) * 0.51,
            0.53,
            0.6,
            0.45,
            k % 2 ? gold : sky,
            0.025,
          ),
        )
        return { h, kv }
      })
      const head = tile(x, 1.37, 0.16, 1.39, 0.64, dim, 'p' + i, 0.33)
      head.set(words[i])
      pickable(g, 'p' + i)
      const read = connection(jade, 0.017)
      return { x, g, parts, head, read }
    })
    label(-2.58, -2.01, 1.05, tr('K · keys', 'K · clés'), sky, 0.39)
    label(2.58, -2.01, 1.05, tr('V · values', 'V · valeurs'), gold, 0.39)
    const size = readout(0, 2.55, 0.16, 0.46)
    const query = tile(0, 0.66, -1.25, 0.87, 0.48, '#1d7665', null, 0.2)
    query.set('Q')
    function update(t) {
      clock = t
      const s = phase(t, 4),
        count = s === 0 ? 3 : s + 2
      if (t !== 1.32 && t !== 2.76 && t !== 3.84) chosen = 0
      const cur = chosen && chosen <= count ? chosen - 1 : count - 1
      let bytes = 0
      channels.forEach(({ x, parts, head, read }, i) => {
        const written = i < count
        head.g.visible = i <= count
        head.paint(!written ? '#196a61' : i === cur ? '#237ba0' : dim)
        parts.forEach(({ h, kv }, l) => {
          h.visible = written
          const a =
            s === 0 ? ease((t - l * 0.36) * 1.8) : i === count - 1 && s >= 2 ? ease((t - s) * 2 - l * 0.22) : 1
          h.scale.y = 0.14 + 0.86 * a
          if (written) bytes += 128
          kv.forEach((b, k) => paint(b, i > cur ? '#435571' : k % 2 ? gold : sky))
        })
        read(V(x, 0.26, -0.68), V(channels[cur].x, 0.64, -1.25), cycle(t, 1.25), written && i <= cur && t >= 1)
      })
      query.g.position.x = channels[cur].x
      query.g.visible = t >= 1
      size(
        count +
          tr(' positions × 256 B =   ', ' positions   ×   256 o   =   ') +
          f(bytes) +
          tr(' bytes', ' octets'),
      )
    }
    function pick(k) {
      const i = +k.slice(1)
      chosen = i + 1
      const t = i < 3 ? 1.32 : i === 3 ? 2.76 : 3.84
      if (i === 5) {
        chosen = 0
        move(3.88)
        feedback(
          tr(
            'The model just predicted “too”. It must process that token before adding its keys and values to the cache.',
            '« aussi » vient seulement d’être prédit. Il faudrait le traiter pour ajouter ses clés et ses valeurs au cache.',
          ),
        )
        return
      }
      move(t)
      feedback(
        tr('At “ ', 'À « ') +
          words[i] +
          tr(' ”, the query can read ', ' », la requête peut lire ') +
          (i + 1) +
          tr(
            ' position(s) in each layer.',
            ' position(s) dans chaque couche. Une paire de colonnes contient quatre clés bleues et quatre valeurs orange.',
          ),
      )
    }
    const jump = (t) => {
      chosen = 0
      move(t)
      feedback(
        tr(
          'Each processed position adds a column to K and V.',
          'Chaque position traitée ajoute 2 couches × 4 têtes × 2 vecteurs × 8 nombres × 2 octets = 256 octets.',
        ),
      )
    }
    return {
      camera: [3.1, 6.1, 15],
      steps: [
        [
          tr('Load three positions', 'Charge trois positions'),
          tr(
            'Process the first three words of the prompt together. Each layer stores keys and values for these positions.',
            'Les trois mots du texte sont traités ensemble, couche après couche. On réserve 256 octets par mot. Chaque brique représente un vecteur de huit nombres BF16.',
          ),
        ],
        [
          tr('Predict “sleeps”', 'Prédis « dort »'),
          tr(
            'Given the initial text the model proposes “sleeps”. Pause before it enters the model again.',
            'Le modèle propose « dort » à partir du texte connu. Il n’a encore calculé que les clés et valeurs des trois premières positions. Clique un mot pour voir quelles positions il peut lire.',
          ),
        ],
        [
          tr('Add one position', 'Ajoute une position'),
          tr(
            'The model processes “sleeps” to predict the next word. That operation adds its keys and values.',
            'Le modèle traite « dort » pour proposer « ici ». Il ajoute deux étages de clés et de valeurs. Les trois anciennes colonnes restent utilisables.',
          ),
        ],
        [
          tr('Reuse columns', 'Réutilise les colonnes'),
          tr(
            'After processing “here”, the cache holds five positions. The proposed “too” is still outside. Green wires show sources visible to Q.',
            'Après le traitement de « ici », cinq positions sont dans le cache. Le mot proposé « aussi » n’y figure pas encore. Les fils verts montrent les sources accessibles à la requête Q.',
          ),
        ],
      ],
      hint: tr(
        'Select a word to revisit a step in generation.',
        'Clique un mot pour remonter à sa position. Un mot en vert attend encore son calcul.',
      ),
      update,
      pick,
      buttons: [
        button(tr('Initial text', 'Texte initial'), () => jump(1.3)),
        button(tr('Add “sleeps”', 'Ajouter « dort »'), () => jump(2.8)),
        button(tr('Add “here”', 'Ajouter « ici »'), () => jump(3.84)),
      ],
      reset() {
        chosen = 0
      },
    }
  }
  if (id === '4-5') {
    let family = 0,
      bits = 16,
      selected = 1
    const heads = range(8, (i) => {
      const x = (i - 3.5) * 1.18
      const query = tile(x, -1.25, 1.78, 0.94, 0.77, dim, 'q' + i)
      query.set('Q' + (i + 1))
      const kv = group(root, x, 1.25, -1.6)
      const nodes = range(2, (j) => {
        const g = group(kv, j === 0 ? -0.26 : 0.26, 0, 0)
        range(4, (k) => box(g, 0, 0, (k - 1.5) * 0.45, 0.43, 0.63, 0.397, j ? gold : sky, 0.026))
        return g
      })
      pickable(kv, 'v' + i)
      return { x, kv, nodes, query, link: connection(jade, 0.021) }
    })
    const options = ['MHA', 'GQA', 'MQA'],
      groups = [1, 2, 8]
    base(0, -1.83, 1.74, 9.78, 1.18)
    const title = readout(0, 2.45, -0.15, 0.45)
    const info = readout(0, -2.37, 1.44, 0.43)
    label(-3.03, 0.12, -2.3, tr('K · keys', 'K · clés'), sky, 0.35)
    label(3.03, 0.12, -2.3, tr('V · values', 'V · valeurs'), gold, 0.35)
    const mode = (i) => {
      family = i
      move(i + 0.36)
      feedback(
        options[i] +
          tr(' keeps ', ' conserve ') +
          8 / groups[i] +
          tr(
            ' KV head(s) for eight queries.',
            ' tête(s) KV pour huit requêtes. La largeur par tête reste de 128 nombres.',
          ),
      )
    }
    function update(t) {
      clock = t
      family = Math.min(2, Math.floor(t))
      const width = groups[family],
        count = 8 / width,
        current = Math.floor(selected / width)
      heads.forEach(({ kv, nodes, query, link, x }, i) => {
        const k = Math.floor(i / width),
          anchor = (k * width + (width - 1) / 2 - 3.5) * 1.18
        kv.visible = i < count
        kv.position.x = (i * width + (width - 1) / 2 - 3.5) * 1.18
        kv.position.y = i === current ? 1.39 : 1.15
        nodes.forEach((node) => {
          node.scale.y = bits / 16
        })
        query.paint(i === selected ? '#267b6f' : k === current ? '#456e86' : dim)
        link(V(x, -0.85, 1.43), V(anchor, k === current ? 1.15 : 0.9, -1.12), cycle(t, 1.15), true)
      })
      title(
        options[family] +
          tr('    ·    8 queries    →    ', '    ·    8 requêtes    →    ') +
          count +
          tr(' head', ' tête') +
          (count > 1 ? 's' : '') +
          ' KV',
      )
      info(
        '2 × ' +
          count +
          ' × 128 × ' +
          bits / 8 +
          ' = ' +
          f((2 * count * 128 * bits) / 8) +
          tr(' bytes per token per layer', ' octets par token et par couche'),
      )
    }
    function pick(k) {
      const width = groups[family],
        i = +k.slice(1)
      selected = k[0] === 'v' ? i * width : i
      const a = Math.floor(selected / width) * width
      feedback(
        width === 1
          ? 'Q' + (a + 1) + tr(' has its own key and value pair.', ' dispose de sa propre paire de vecteurs.')
          : tr('Queries Q', 'Les requêtes Q') +
              (a + 1) +
              tr(' through Q', ' à Q') +
              (a + width) +
              tr(
                ' read the same keys and values.',
                ' lisent les mêmes clés et valeurs. Leurs scores peuvent différer.',
              ),
      )
      update(clock)
    }
    return {
      camera: [2.6, 5.4, 15],
      steps: [
        [
          tr('One pair per query', 'Une paire par requête'),
          tr(
            'In MHA each query head uses a separate key head and value head. Count the eight pairs.',
            'En MHA, chaque tête de requête a ses propres clés et valeurs. Ici huit têtes lisent huit paires. Bleu pour les clés, orange pour les valeurs.',
          ),
        ],
        [
          tr('Share by group', 'Partage par groupes'),
          tr(
            'In this GQA example two queries share each KV head. Follow the wires to locate both readers.',
            'En GQA, deux requêtes partagent une tête KV dans cet exemple. Les huit requêtes existent toujours. Le nombre de vecteurs à stocker est divisé par deux.',
          ),
        ],
        [
          tr('Maximum sharing', 'Partage maximal'),
          tr(
            'In MQA all eight queries read one pair of key and value heads. The queries themselves remain distinct.',
            'En MQA, les huit requêtes utilisent une seule paire de projections. Elles peuvent produire des poids d’attention différents, puisque les requêtes restent distinctes.',
          ),
        ],
        [
          tr('Reduce precision too', 'Réduis aussi la précision'),
          tr(
            'Toggle 16 and 8 bits. The number of values stays fixed while their storage size changes.',
            'Bascule entre 16 et 8 bits. Les briques perdent la moitié de leur épaisseur et le volume brut est divisé par deux. Les échelles ajoutent des données dans un vrai cache.',
          ),
        ],
      ],
      hint: tr(
        'Select a query to find its KV head.',
        'Clique une requête pour identifier sa paire KV. Les choix de partage correspondent à trois architectures distinctes.',
      ),
      update,
      pick,
      buttons: [
        ...options.map((v, i) => button(v, () => mode(i))),
        button(tr('8 or 16 bits', '8 ou 16 bits'), () => {
          bits = 24 - bits
          update(clock)
          feedback(
            tr('The cache now uses ', 'Le cache utilise maintenant ') +
              bits +
              tr(
                ' bits per value. The model parameters stay fixed.',
                ' bits par nombre. Les paramètres du modèle restent séparés.',
              ),
          )
        }),
      ],
      reset() {
        family = 0
        bits = 16
        selected = 1
      },
    }
  }
  if (id === '5-1') {
    let a = 0.1,
      w = 1
    const loss = (x) => (2 * x - 6) ** 2 / 2,
      grad = (x) => 2 * (2 * x - 6),
      step = (x) => x - a * grad(x)
    const pt = (x, z = 0) => V((x - 3) * 1.17, -1.33 + 0.101 * loss(x), z)
    const knot = (x, z) => pt(x, z).toArray()
    const path = range(41, (i) => i / 5 - 1)
    for (const z of [-1.85, -1, 0, 1, 1.85])
      line(
        root,
        path.map((x) => knot(x, z)),
        z === 0 ? gold : '#347796',
        z === 0 ? 0.054 : 0.017,
      )
    path.forEach((x, i) => {
      const v = pt(x)
      const b = box(root, v.x, v.y - 0.116, 0, 0.224, 0.136, 3.7, i % 5 === 0 ? '#2a6984' : '#183b59', 0.008)
      b.rotation.z = Math.atan((0.101 * grad(x)) / 1.17)
      if (i % 5 === 0) label(v.x, v.y - 0.32, 2.03, String(x), '#b8d8f3', 0.31)
    })
    const track = group(root)
    const ball = new T.Mesh(
      new T.SphereGeometry(0.2, 24, 16),
      new T.MeshStandardMaterial({ color: gold, emissive: gold, emissiveIntensity: 0.38 }),
    )
    track.add(ball)
    pickable(ball, 'rate')
    const slope = box(root, 0, 0, 0, 2.25, 0.064, 0.106, pink, 0)
    const dest = box(root, 0, 0, 0, 0.21, 0.2, 0.25, jade, 0.044)
    const route = connection(jade)
    const active = readout(0, 2.57, 0, 0.48),
      caption = readout(0, -2.55, 1.42, 0.44)
    label(0, -0.86, -1.35, tr('Minimum at w = 3', 'Minimum pour w = 3'), jade, 0.33)
    label(-4.45, 2.23, 0.25, tr('Loss', 'Perte'), gold, 0.34)
    function update(t) {
      clock = t
      const u = ease((t - 2) * 1.28),
        x1 = step(w),
        x = w + (x1 - w) * u
      track.position.copy(pt(x))
      track.position.y += 0.22
      slope.position.copy(pt(w, 0.2))
      slope.position.y += 0.08
      slope.rotation.z = Math.atan((0.101 * grad(w)) / 1.17)
      slope.visible = t >= 1 && t < 2.65
      dest.position.copy(pt(x1))
      dest.position.y += 0.18
      dest.visible = t >= 1.6 && t < 2.84
      route(pt(w, -0.36), pt(x1, -0.36), cycle(t), t >= 1.65 && t < 2.87)
      active(
        tr('Weights ', 'Poids ') +
          f(x) +
          tr('     ·     Prediction ', '     ·     Prédiction ') +
          f(2 * x) +
          tr('     ·     Loss ', '     ·     Perte ') +
          f(loss(x)),
        gold,
      )
      caption(
        t < 1
          ? tr('Target 6     ·     Input 2 ', 'Cible 6     ·     Entrée 2     ·     Taux ') + f(a)
          : t < 2
            ? tr('Initial slope = (2 × ', 'Pente au départ = (2 × ') + w + ' − 6) × 2 = ' + f(grad(w))
            : tr('Next w = ', 'w suivant = ') + f(w) + ' − ' + f(a) + ' × ' + num(grad(w)) + ' = ' + f(x1),
        t < 2 ? pink : jade,
      )
    }
    function test(rate) {
      a = rate
      move(2.95)
      const next = step(w)
      feedback(
        tr('The weight moves from ', 'Le poids passe de ') +
          f(w) +
          tr(' to ', ' à ') +
          f(next) +
          tr('. Loss moves from ', '. La perte passe de ') +
          f(loss(w)) +
          tr(' to ', ' à ') +
          f(loss(next)) +
          '. ' +
          (loss(next) > loss(w)
            ? tr(
                'The step overshoots and pushes the prediction farther away.',
                'Le pas dépasse la cible et éloigne la prédiction.',
              )
            : loss(next) === 0
              ? tr('You reached the minimum.', 'Tu as atteint le minimum.')
              : tr('The prediction moves closer to the target.', 'La prédiction se rapproche de la cible.')),
      )
    }
    return {
      camera: [2.3, 5.33, 15],
      steps: [
        [
          tr('Place the weight', 'Place le poids'),
          tr(
            'Read w from left to right. The height of the curve gives the loss for that choice.',
            'Le poids w se lit de gauche à droite. La hauteur suit la perte (2w − 6)² / 2. Le rail doré suit cette courbe. La profondeur répète le même tracé pour le rendre visible.',
          ),
        ],
        [
          tr('Find the slope', 'Trouve la pente'),
          tr(
            'The pink bar follows the slope at the starting point. Its sign tells you which way loss increases.',
            'La barre rose suit la pente locale de la courbe. Au poids 1, une pente de −8 indique que la perte baisse si le poids augmente légèrement.',
          ),
        ],
        [
          tr('Follow the update', 'Suis la correction'),
          tr(
            'Subtract the learning rate times the gradient. Track the new prediction and its error.',
            'On soustrait le taux multiplié par le gradient. Le point doré suit la courbe pour montrer le déplacement entre les deux poids.',
          ),
        ],
        [
          tr('Overshoot the target', 'Dépasse la cible'),
          tr(
            'Compare all three rates from the same starting point. Does a larger step always help?',
            'Compare les trois taux depuis le même point initial. Un taux de 0,25 atteint le fond. À 0,75 la perte augmente malgré la bonne direction de départ.',
          ),
        ],
      ],
      update,
      pick: () => test(a === 0.1 ? 0.25 : a === 0.25 ? 0.75 : 0.1),
      buttons: [0.1, 0.25, 0.75].map((v) => button(tr('Rate ', 'Taux ') + f(v), () => test(v))),
      hint: tr(
        'Select the gold point to change the starting weight.',
        'Clique le point doré pour changer le taux ou choisis un taux sous la scène.',
      ),
      reset() {
        a = 0.1
        w = 1
      },
    }
  }
  if (id === '5-2') {
    const plans = [5, 10, 20]
    let p = 0,
      usage = 300
    const layers = [sky, jade, gold]
    const blocks = range(3, (i) => {
      const g = group(root, -1.28, -1.69, 0.02)
      const nx = 2 ** (i + 1),
        nz = 16 / nx
      const slabs = range(3, (k) => {
        const slab = group(g, 0, k * 0.91, 0)
        range(nx, (x) =>
          range(nz, (z) =>
            box(
              slab,
              (x - (nx - 1) / 2) * 0.81,
              0.39,
              (z - (nz - 1) / 2) * 0.69,
              0.74,
              0.78,
              0.625,
              layers[k],
              0.03,
            ),
          ),
        )
        pickable(slab, 'layer' + k)
        return slab
      })
      return { g, slabs }
    })
    base(-1.28, -1.78, 0.02, 6.82, 5.91)
    const side = group(root, 3.94, -1.7, 0.12)
    range(8, (i) =>
      box(side, ((i % 2) - 0.5) * 0.68, 0.5, (Math.floor(i / 2) - 1.5) * 0.68, 0.61, 1, 0.61, lilac, 0.028),
    )
    pickable(side, 'future')
    base(3.94, -1.81, 0.12, 1.88, 3.1)
    const info = readout(-1.28, 2.52, 0, 0.44),
      train = readout(-1.23, -2.15, 2.47, 0.39)
    const demand = readout(3.94, -2.17, 1.42, 0.37, lilac)
    label(3.94, 2.56, 0, tr('Inference', 'Inférence'), lilac, 0.35)
    function update(t) {
      clock = t
      const n = plans[p],
        cost = (2 * n * usage) / 1000
      blocks.forEach(({ g, slabs }, i) => {
        g.visible = p === i
        slabs.forEach((s, j) => {
          s.visible = j === 0 || t >= 1
          s.position.y = j * 0.91 + (j ? j * 0.25 * (1 - ease(t - 1)) : 0)
        })
      })
      side.scale.y = 0.018 + cost * 0.302
      const factor = t < 1 ? 2 : 6
      info(n + tr(' B weights ×    ', ' Md de poids    ×    ') + 1000 / n + tr(' B tokens', ' Md de tokens'))
      train(factor + 'ND = ' + factor + ' × 10²¹ FLOP', t < 1 ? sky : jade)
      demand(f(cost) + ' × 10²¹ FLOP')
    }
    function choose(i) {
      p = i
      move(2.24)
      feedback(
        tr('For ', 'Pour ') +
          plans[p] +
          tr(' billion weights and ', ' milliards de poids et ') +
          1000 / plans[p] +
          tr(
            ' billion tokens the initial budget stays at 6 × 10²¹ FLOP. Compare the purple height for ',
            ' milliards de tokens, le budget initial reste de 6 × 10²¹ FLOP. Compare la hauteur violette pour ',
          ) +
          usage +
          tr(' billion tokens served.', ' milliards de tokens servis.'),
      )
    }
    function pick(k) {
      if (k === 'future') {
        usage = usage ? 0 : 300
        move(3.35)
        feedback(
          usage
            ? tr(
                'Each generated token adds work that depends on the size of the model.',
                'Chaque token de service ajoute environ deux opérations par poids actif.',
              )
            : tr(
                'Without future demand, only the training budget remains.',
                'Sans demande future, il reste seulement le budget initial.',
              ),
        )
      } else {
        const j = +k.at(-1)
        move(j ? 1.92 : 0.4)
        feedback(
          [
            tr(
              'Blue represents the forward pass.',
              'Le bleu représente la passe avant XW, environ 2ND opérations.',
            ),
            tr(
              'Green computes gradients for weights.',
              'Le vert calcule les gradients des poids, environ 2ND opérations.',
            ),
            tr(
              'Orange passes gradients to earlier layers.',
              'L’orange transmet les gradients aux entrées, environ 2ND opérations.',
            ),
          ][j],
        )
      }
    }
    return {
      camera: [5, 6.64, 15],
      steps: [
        [
          tr('Stack the operations', 'Empile les calculs'),
          tr(
            'The blue platform width represents model size. The other dimension depends on the training tokens.',
            'La largeur du plateau bleu représente les poids, sa profondeur le nombre de tokens. Un pavé couvre 2,5 milliards de poids et 25 milliards de tokens. Chaque multiplication avec accumulation compte deux opérations.',
          ),
        ],
        [
          tr('Add the backward pass', 'Ajoute le trajet retour'),
          tr(
            'Gradient computation adds two large matrix products for each forward product in this estimate.',
            'Le calcul des gradients ajoute deux couches. Clique une couleur pour voir son rôle. Les trois étages ensemble donnent environ 6ND FLOP.',
          ),
        ],
        [
          tr('Reallocate the budget', 'Redistribue le budget'),
          tr(
            'Change the model size. Observe how the training data changes for a fixed compute budget.',
            'Change la taille du modèle. Le plateau devient plus large et moins profond. Les seize pavés de chaque étage gardent le même coût total.',
          ),
        ],
        [
          tr('Add users', 'Ajoute les utilisateurs'),
          tr(
            'Purple height separately encodes inference matrix work for 300 billion tokens. A larger model needs more work per request. Check quality before deciding.',
            'La hauteur violette encode séparément le coût des matrices en inférence pour 300 milliards de tokens. Un gros modèle demande davantage de travail par requête. Compare la qualité avant de choisir.',
          ),
        ],
      ],
      hint: tr(
        'Change size and select a layer to inspect its cost.',
        'Change la taille puis clique la colonne violette pour retirer ou rétablir la demande future.',
      ),
      update,
      pick,
      buttons: [
        ...plans.map((v, i) => button(v + tr(' B weights', ' Md de poids'), () => choose(i))),
        button(tr('Toggle future use', 'Avec ou sans usage'), () => pick('future')),
      ],
      reset() {
        p = 0
        usage = 300
      },
    }
  }
  if (id === '5-3') {
    let n = 4,
      recompute = false
    const bins = [
      [tr('Weights', 'Poids'), 2, sky],
      [tr('Gradients', 'Gradients'), 2, jade],
      [tr('Copy', 'Copie'), 4, lilac],
      [tr('Mean', 'Moyenne'), 4, gold],
      [tr('Squares', 'Carrés'), 4, pink],
    ]
    const parts = bins.map(([name, bytes, c], i) => {
      const x = (i - 2) * 1.32 - 1.66,
        g = group(root, x, -1.42, 0)
      range(bytes, (k) => box(g, 0, 0.37 + 0.76 * k, 0, 1.06, 0.69, 1.54, c, 0.04))
      label(x, -1.9, 0.89, name, c, 0.282)
      const score = readout(x, -2.41, 0.87, 0.338, c)
      pickable(g, 's' + i)
      return { g, score, bytes }
    })
    base(-1.66, -1.57, 0.01, 6.79, 2.51)
    // A second scale accumulates all byte categories, including the activations.
    const stack = [
      ...bins,
      [tr('Activations', 'Activations'), 0, '#42ccd3'],
      [tr('Buffers', 'Tampons'), 0, '#b2bacb'],
    ].map(([name, , c], i) => {
      const b = box(root, 3.43, -1.4, 0, 1.73, 1, 1.67, c, 0.026)
      pickable(b, i === 5 ? 'activation' : i === 6 ? 'buffer' : 's' + i)
      return b
    })
    base(3.43, -1.57, 0.01, 2.02, 2.51)
    const unit = 0.028
    const y = -1.42 + 80 * unit
    line(
      root,
      [
        [2.34, y, -1],
        [4.52, y, -1],
        [4.52, y, 1],
        [2.34, y, 1],
        [2.34, y, -1],
      ],
      white,
      0.025,
    )
    label(5.02, y, 0.65, tr('80 GB', '80 Go'), white, 0.315)
    const note = readout(-1.57, 2.49, 0.36, 0.44),
      meter = readout(3.43, -2.01, 0.9, 0.41)
    const extra = readout(-1.6, 1.96, 0.36, 0.35)
    function update(t) {
      clock = t
      const a = recompute ? 10 : 24,
        values = [...bins.map((v) => v[1] * n), a, 4]
      let offset = 0
      stack.forEach((b, i) => {
        const height = values[i] * unit
        b.position.y = -1.42 + offset + height / 2
        b.scale.y = height - 0.012
        offset += height
      })
      parts.forEach(({ g, score, bytes }, i) => {
        score(f(bytes * n) + tr(' GB', ' Go'))
        g.position.z =
          (t < 1 && i < 2) || (t >= 1 && t < 2 && i >= 2) ? 0.26 * (0.5 + 0.5 * Math.sin(t * Math.PI * 2)) : 0
      })
      const total = 16 * n + a + 4
      meter(total + tr(' GB', ' Go'), total > 80 ? pink : jade)
      note(tr('16 bytes × ', '16 octets × ') + n + tr(' billion = ', ' milliards = ') + 16 * n + tr(' GB', ' Go'))
      extra(
        tr('Add ', 'Ajoute ') +
          a +
          tr(' GB for activations and 4 GB for buffers.', ' Go d’activations et 4 Go de tampons'),
      )
    }
    function pick(k) {
      if (k === 'activation') {
        recompute = !recompute
        move(3.21)
        feedback(
          recompute
            ? tr(
                'Activations drop from 24 to 10 GB in this example. The overhead depends on which operations run again.',
                'Les activations passent de 24 à 10 Go dans cet exemple. Le coût de recalcul dépend des opérations refaites.',
              )
            : tr(
                'Activations return to 24 GB.',
                'Les activations reviennent à 24 Go. Compare le sommet de la pile à la marque blanche.',
              ),
        )
        return
      }
      if (k === 'buffer') {
        move(2.2)
        feedback(
          tr(
            'The top 4 GB cover temporary buffers.',
            'Les 4 Go du sommet gris couvrent les autres allocations supposées dans cet exercice.',
          ),
        )
        return
      }
      const j = +k[1]
      move(j < 2 ? 0.55 : 1.45)
      feedback(
        [
          tr('BF16 weights supply the forward pass.', 'Les poids BF16 alimentent les calculs de la passe avant.'),
          tr(
            'BF16 gradients give the direction of increasing loss.',
            'Les gradients BF16 indiquent comment réduire l’erreur.',
          ),
          tr(
            'The main FP32 copy accumulates small weight updates.',
            'La copie principale FP32 accumule les petites mises à jour.',
          ),
          tr(
            'AdamW maintains a moving average of gradients.',
            'AdamW conserve une moyenne mobile des gradients signés en FP32.',
          ),
          tr(
            'AdamW also keeps a moving average of squared gradients.',
            'AdamW garde aussi une moyenne des carrés des gradients en FP32.',
          ),
        ][j] +
          tr(' This item uses ', ' Ce poste occupe ') +
          bins[j][1] * n +
          tr(' GB.', ' Go.'),
      )
    }
    return {
      camera: [2.44, 4.1, 15],
      steps: [
        [
          tr('Inspect the first two stacks', 'Inspecte les deux premières piles'),
          tr(
            'Each brick on the left stands for one byte per parameter. BF16 weights and gradients each use two bytes. Select a stack to inspect its cost.',
            'À gauche, une brique représente un octet par paramètre. En BF16, les poids prennent deux octets et les gradients deux autres. Clique une pile pour vérifier son coût.',
          ),
        ],
        [
          tr('Count the histories', 'Compte les historiques'),
          tr(
            'The next three stacks hold the FP32 copy and two optimizer moments, four bytes each.',
            'Les trois piles suivantes contiennent chacune quatre octets par poids. Une copie principale et deux moyennes en FP32 portent le coût à seize octets dans cette implémentation.',
          ),
        ],
        [
          tr('Compare with the limit', 'Compare au plafond'),
          tr(
            'The right column adds states, activations and temporary buffers. Check the 80 GB mark.',
            'La colonne de droite additionne ces états, les activations turquoise et les tampons gris. Le contour blanc marque 80 Go. Les deux côtés utilisent des échelles différentes.',
          ),
        ],
        [
          tr('Repeat some computation', 'Refais une partie du calcul'),
          tr(
            'Enable recomputation, then switch to seven billion weights. Can reducing stored activations alone make the model fit?',
            'Active le recalcul, puis passe à sept milliards de poids. Vérifie si le modèle tient quand tu réduis le stockage des activations sans toucher aux états.',
          ),
        ],
      ],
      hint: tr(
        'Select a stack to identify what it stores.',
        'Clique une pile pour comprendre son rôle. Le bouton de recalcul modifie uniquement les activations.',
      ),
      update,
      pick,
      buttons: [
        button(tr('4 or 7 billion', '4 ou 7 milliards'), () => {
          n = 11 - n
          move(2.2)
          feedback(
            tr('State alone uses ', 'Les états seuls occupent ') +
              16 * n +
              tr(' GB. ', ' Go. ') +
              (n === 7
                ? tr('It already exceeds 80 GB.', 'Ils dépassent déjà les 80 Go disponibles.')
                : tr('Only 16 GB remain for everything else.', 'Il reste 16 Go pour tout le reste.')),
          )
        }),
        button(tr('Toggle recomputation', 'Avec ou sans recalcul'), () => pick('activation')),
      ],
      reset() {
        n = 4
        recompute = false
      },
    }
  }
  if (id === '5-4') {
    let delta = 1,
      start = 1000
    bank(-3.84, 0.18, -0.66, 2.87, 3.86, tr('HBM · two blocks', 'HBM · deux blocs'), sky)
    const blocks = range(2, (i) => {
      const block = tile(-3.84, 0.98 - i * 1.63, -0.46, 2.49, 1.31, dim, 'score' + i)
      const labelValue = readout(0, -0.37, 0.43, 0.3, white, block.g)
      labelValue('V = ' + (i ? 10 : 2))
      return block
    })
    base(-0.34, -1.51, 0.08, 2.94, 2.7)
    const sram = group(root, -0.34, -1.38, 0.08)
    range(16, (i) =>
      box(sram, ((i % 4) - 1.5) * 0.605, 0, (Math.floor(i / 4) - 1.5) * 0.53, 0.54, 0.18, 0.46, dim, 0.014),
    )
    label(-0.34, -1.99, 0.49, tr('SRAM · one block', 'SRAM · un bloc'), lilac, 0.35)
    const active = tile(-0.34, 0.39, -0.08, 2.53, 1.38, '#53448e', 'switch')
    const lane = connection(lilac),
      carry = connection(jade)
    const out = range(3, (i) => {
      const p = tile(3.34, 1.43 - i * 0.95, -0.55, 2.94, 0.81, dim, 'state' + i)
      return p
    })
    label(3.34, 2.25, -0.55, tr('Running summary', 'Résumé conservé'), jade, 0.37)
    const answer = readout(3.34, -1.47, 0.1, 0.43, jade),
      eq = readout(-0.35, 2.53, 0.02, 0.4)
    const factor = readout(0, -2.56, 0.18, 0.41)
    function update(t) {
      clock = t
      const n = t < 1 ? 0 : 1,
        r = Math.max(start, start + delta),
        a = Math.exp(start - r),
        b = Math.exp(start + delta - r)
      const ready = t >= 2
      blocks.forEach((item, i) => {
        item.set('s = ' + f(start + i * delta))
        item.paint(i === n ? (i ? '#a66225' : '#236697') : dim)
      })
      active.set(tr('Block ', 'Bloc ') + (n + 1) + '   ·   V = ' + (n ? 10 : 2))
      active.g.position.y = 0.39 + 0.12 * Math.sin(t * 2 * Math.PI)
      lane(blocks[n].at, active.at, cycle(t), t < 2)
      carry(active.at, out[Math.min(2, Math.floor(3 * cycle(t)))].at, cycle(t, 3), t >= 2 && t < 3)
      out[0].set('m = ' + f(ready ? r : start))
      out[1].set('z = ' + f(ready ? a + b : 1))
      out[2].set('u = ' + f(ready ? 2 * a + 10 * b : 2))
      out.forEach((p, i) => p.paint(ready ? '#196e61' : dim))
      eq(
        t < 1
          ? tr('First maximum ', 'Premier maximum ') + f(start)
          : tr('Score gap = ', 'Écart des scores = ') + f(delta),
      )
      factor(
        t < 1
          ? 'exp(0) = 1     ·     u = 1 × 2'
          : t < 2
            ? tr('Previous scale factor = exp(', 'Facteur du passé = exp(') + f(start - r) + ') ≈ ' + f(a)
            : t < 3
              ? 'z ≈ ' + f(a) + ' + ' + f(b) + '     ·     u ≈ 2 × ' + f(a) + ' + 10 × ' + f(b)
              : tr('Output = u / z ≈ ', 'Sortie = u / z ≈ ') + f((2 * a + 10 * b) / (a + b)),
      )
      answer(t >= 3 ? 'u / z ≈ ' + f((2 * a + 10 * b) / (a + b)) : '')
    }
    function pick(k) {
      if (k.startsWith('state')) {
        const i = +k.at(-1)
        move(2.54)
        feedback(
          [
            tr('m is the largest score seen so far.', 'm est le plus grand score des deux blocs.'),
            tr(
              'z sums exponentials relative to the current maximum.',
              'z additionne les exponentielles après soustraction du maximum commun.',
            ),
            tr(
              'u sums each value V weighted by its exponential.',
              'u additionne chaque valeur V multipliée par son exponentielle décalée.',
            ),
          ][i],
        )
        return
      }
      if (k === 'score0') start = 1000 - start
      else delta = delta === 1 ? -2 : delta === -2 ? 0 : delta === 0 ? 2 : 1
      move(3.45)
      feedback(
        'Scores ' +
          f(start) +
          tr(' and ', ' et ') +
          f(start + delta) +
          tr('. The output is about ', '. La sortie vaut environ ') +
          f(2 + 8 / (1 + Math.exp(-delta))) +
          '. ' +
          (k === 'score0'
            ? tr(
                'Both scores shifted by the same amount, so their difference stays fixed.',
                'Leur écart reste identique malgré le décalage.',
              )
            : tr(
                'The share of the second block changes when the gap changes.',
                'Le poids du deuxième bloc change avec l’écart.',
              )),
      )
    }
    return {
      camera: [2.75, 4.08, 15],
      steps: [
        [
          tr('Summarize the first block', 'Résume le premier bloc'),
          tr(
            'Load the first block into fast memory. Keep the maximum, the normalization sum and the weighted sum.',
            'On charge le premier bloc en mémoire rapide. On garde le maximum m, la somme z des exponentielles décalées et la somme pondérée u. Le résumé suffit pour libérer la place du bloc.',
          ),
        ],
        [
          tr('Reuse fast memory', 'Réutilise la mémoire rapide'),
          tr(
            'The second block takes the same space. A new maximum can change the reference for both sums.',
            'Le deuxième bloc arrive au même endroit. Si son score est plus grand, il faut diminuer les contributions déjà comptées pour les exprimer sur la nouvelle échelle.',
          ),
        ],
        [
          tr('Adjust both sums', 'Ajuste les deux sommes'),
          tr(
            'Multiply the previous sums by exp(old maximum minus new maximum). Add the new contributions.',
            'Multiplie les anciennes sommes par le facteur du passé puis ajoute le deuxième bloc. Clique une case du résumé pour retrouver son rôle.',
          ),
        ],
        [
          tr('Divide once', 'Divise une seule fois'),
          tr(
            'The final ratio gives the same result as softmax over both blocks in exact arithmetic. No full score matrix is needed.',
            'On obtient la même sortie que si on avait conservé les deux scores ensemble. Change le premier score de 1 000 à 0 en gardant l’écart fixe. La sortie ne bouge pas.',
          ),
        ],
      ],
      hint: tr(
        'Select a block or change its scores.',
        'Clique un bloc ou utilise les boutons pour changer les scores. Les trois cases vertes détaillent le calcul.',
      ),
      update,
      pick,
      buttons: [
        button(tr('Shift both scores', 'Décaler les deux scores'), () => pick('score0')),
        button(tr('Change their gap', 'Changer leur écart'), () => pick('score1')),
      ],
      reset() {
        start = 1000
        delta = 1
      },
    }
  }
}

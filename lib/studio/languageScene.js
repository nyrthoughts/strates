// Each scene derives its position from the scrubber. Rewinding also rewinds the computation.
const cyan = '#5be7df',
  gold = '#ffbe68',
  lilac = '#beabff',
  rose = '#fd866d'
const slate = '#263e5b',
  steel = '#496987',
  white = '#edf7ff'
const ease = (x) => {
  const p = Math.max(0, Math.min(1, x))
  return p * p * (3 - 2 * p)
}
const row = (n, fn) => Array.from({ length: n }, (_, i) => fn(i))

export function languageScene(api, id, en = false) {
  const { root, group, box, line, cyl, tag, pickable, feedback, seek } = api
  const s = (fr, english) => (en ? english : fr)
  const fmt = (n) => n.toLocaleString(en ? 'en-US' : 'fr-FR', { maximumFractionDigits: 1 })
  const camera = [2.5, 4, 16]
  const shine = (object, color, value = 0.13) => {
    object.material.color.set(color)
    object.material.emissive.set(color)
    object.material.emissiveIntensity = value
  }
  // A finite family of sprites keeps both the WebGL and Canvas renderers in sync.
  function variants(parent, x, y, z, texts, color = white, size = 0.4) {
    const labels = texts.map((text) => tag(parent, x, y, z, text, color, size))
    return (index) =>
      labels.forEach((label, i) => {
        label.visible = index === i
      })
  }

  if (id === '11-1') {
    const words = ['ride', 'rider', 'ring']
    const rows = words.map((word, j) => {
      const rail = pickable(group(root, 0, 1.62 - 1.56 * j, (j - 1) * 0.68), j)
      box(rail, 0, -0.47, 0, 10.45, 0.13, 1.45, slate)
      tag(rail, -4.2, 0.1, 0.22, word, white, 0.49)
      const tiles = [...word].map((letter, i) => {
        const holder = group(rail)
        const tile = box(holder, 0, 0, 0, 1.19, 0.91, 1.01, steel, 0.1)
        const label = variants(holder, 0, 0.04, 0.56, [letter, i === 0 ? 'ri' : 'de'], white, 0.55)
        return { holder, tile, label }
      })
      const sizes = variants(
        rail,
        4.56,
        0.14,
        0.15,
        [word.length, word.length - 1, word.length - (j === 2 ? 1 : 2)].map(String),
        gold,
        0.47,
      )
      return { tiles, sizes }
    })
    const sum = variants(
      root,
      0,
      3.12,
      0,
      ['4 + 5 + 4 = 13 tokens', '3 + 4 + 3 = 10 tokens', '2 + 3 + 3 = 8 tokens'],
      white,
      0.51,
    )
    tag(root, -2, -2.94, 0.5, 'r + i  →  ri', cyan, 0.47)
    tag(root, 2, -2.94, 0.5, 'd + e  →  de', gold, 0.47)
    function jump(stage) {
      seek([0, 1.86, 2.9][stage])
      feedback(
        [
          s('Chaque lettre occupe une place.', 'Each letter takes one slot.'),
          s('Trois couples ri libèrent trois places.', 'Three ri pairs free three slots.'),
          s('Seuls ride et rider contiennent de.', 'Only ride and rider contain de.'),
        ][stage],
      )
    }
    return {
      camera,
      steps: [
        [
          s('Compter', 'Count'),
          s(
            'Compte les couples turquoise sans traverser les mots. Le couple ri revient trois fois.',
            'Count the teal pairs within word boundaries. The ri pair occurs three times.',
          ),
        ],
        [
          s('Fusionner ri', 'Merge ri'),
          s(
            'Les deux lettres se rapprochent. Chaque bloc commun portera un seul identifiant. Il reste dix positions.',
            'The two letters move together. Each merged tile gets one ID. Ten positions remain.',
          ),
        ],
        [
          s('Fusionner de', 'Merge de'),
          s(
            'La deuxième règle agit seulement sur les deux premiers mots. On peut reconstruire les treize lettres depuis huit tokens.',
            'The second rule applies only to the first two words. Eight tokens can reproduce all thirteen letters.',
          ),
        ],
      ],
      buttons: [
        [s('Lettres', 'Letters'), () => jump(0)],
        ['+ ri', () => jump(1)],
        ['+ de', () => jump(2)],
      ],
      hint: s(
        'Sélectionne une rangée pour vérifier sa découpe finale.',
        'Select a row to check its final segmentation.',
      ),
      pick(j) {
        seek(2.9)
        feedback(words[j] + '  →  ' + ['[ri, de]', '[ri, de, r]', '[ri, n, g]'][j])
      },
      update(t) {
        const a = ease((t - 0.99) * 1.5),
          b = ease((t - 2) * 1.5)
        const stage = +(a > 0.84) + +(b > 0.84)
        sum(stage)
        rows.forEach(({ tiles, sizes }, j) => {
          sizes(stage)
          tiles.forEach(({ holder, tile, label }, i) => {
            const first = i < 2,
              second = i > 1 && i < 4 && j < 2
            const progress = first ? a : second ? b : 0
            holder.position.x = -2.6 + 1.43 * (i - (i >= 1 ? a : 0) - (j < 2 && i >= 3 ? b : 0))
            holder.position.y = 0.32 * Math.sin(progress * Math.PI)
            holder.position.z = i % 2 ? 0.64 * Math.sin(progress * Math.PI) : 0
            holder.visible = !(i % 2 && progress > 0.84)
            if (i % 2) holder.scale.setScalar(1 - 0.8 * progress)
            label(progress > 0.84 ? 1 : 0)
            shine(tile, first ? cyan : second ? gold : steel, first || second ? 0.13 : 0.04)
          })
        })
      },
    }
  }

  if (id === '11-2') {
    const input = ['⊲', 'ride', 'costs', 'eight'],
      output = ['ride', 'costs', 'eight', '⊳']
    const square = group(root, -0.42, 0, 0)
    square.rotation.x = -0.24
    box(square, 0, 0, -0.4, 6.54, 5.09, 0.28, slate)
    const cells = row(4, (j) =>
      row(4, (i) => {
        const node = pickable(group(square, (i - 1.5) * 1.57, (1.5 - j) * 1.21, 0), [j, i])
        const tile = box(node, 0, 0, 0, 1.39, 1, 0.53, steel, 0.07)
        const show = variants(node, 0, 0.02, 0.32, ['×', '✓', '!'], white, 0.44)
        return { tile, show, node }
      }),
    )
    const arrows = row(4, (j) => {
      tag(square, (j - 1.5) * 1.57, 2.99, 0, input[j], cyan, 0.42)
      tag(square, -4.25, (1.5 - j) * 1.21, 0, input[j], white, 0.43)
      return variants(square, 4.51, (1.5 - j) * 1.21, 0, ['→  ' + output[j], '→  ' + output[j]], gold, 0.46)
    })
    tag(root, 0, -3.04, 0.13, s('Lecture permise  ✓      Futur  ×', 'Visible  ✓      Future  ×'), white, 0.38)
    let leak = false
    function toggle() {
      leak = !leak
      feedback(
        leak
          ? s('En rouge, les positions qui pourraient copier leur cible.', 'Red cells could copy their target.')
          : s('Le futur est de nouveau masqué.', 'Future positions are masked again.'),
      )
    }
    return {
      camera: [1.4, 3.1, 16],
      steps: input.map((token, j) => [
        token + '  →  ' + output[j],
        [
          s(
            'Le début ⊲ ne lit que lui-même. La cible ride est décalée d’une place.',
            'The start marker ⊲ can read only itself. Its target ride is shifted by one position.',
          ),
          s(
            'La deuxième requête lit le début et ride, puis prédit costs.',
            'The second query reads the start marker and ride, then predicts costs.',
          ),
          s(
            'La troisième ligne prédit eight sans jamais lire la quatrième colonne.',
            'Row three predicts eight without reading column four.',
          ),
          s(
            'La dernière ligne prédit la fin ⊳. Les quatre lignes peuvent être calculées ensemble pendant l’entraînement.',
            'The final row predicts the end marker ⊳. Training can compute all four rows together.',
          ),
        ][j],
      ]),
      buttons: [
        [s('Masquer ou révéler', 'Mask or reveal'), toggle],
        [s('Cible eight', 'Target eight'), () => seek(2.7)],
      ],
      hint: s(
        'Sélectionne une case. Sa colonne indique le token lu par la ligne.',
        'Select a cell. Its column identifies the token read by that row.',
      ),
      pick([j, i]) {
        seek(j + 0.7)
        feedback(
          input[j] +
            ' → ' +
            input[i] +
            ' · ' +
            (i <= j ? s('lecture permise', 'visible') : s('position future à masquer', 'future position to mask')),
        )
      },
      reset() {
        leak = false
      },
      update(t) {
        const current = Math.min(3, Math.floor(t))
        cells.forEach((r, j) => {
          arrows[j](j === current ? 1 : -1)
          r.forEach(({ tile, show, node }, i) => {
            const future = i > j,
              visible = !future || leak,
              lit = j === current
            const sweep = ease((t - j) * 5 - i * 0.75)
            node.position.z = visible ? 0.08 + (lit ? 0.35 + 0.37 * sweep : 0) : -0.15
            show(future ? (leak ? 2 : 0) : 1)
            shine(tile, future ? (leak ? rose : slate) : lit ? cyan : steel, lit && visible ? 0.29 : 0.035)
          })
        })
      },
    }
  }

  if (id === '11-3') {
    const colors = [cyan, gold, lilac],
      candidates = ['A', 'B', 'C']
    let cold = false,
      keepAll = false,
      u = 0.72
    const bars = row(3, (i) => {
      const node = pickable(group(root, (i - 1) * 3.04, -1.18, -0.5), i)
      box(node, 0, -0.07, 0, 2.32, 0.14, 1.92, slate)
      const column = box(node, 0, 0, 0, 1.67, 1, 1.29, colors[i], 0.05)
      const label = group(node)
      tag(node, 0, 0.28, 0.82, candidates[i], white, 0.48)
      const share = variants(
        label,
        0,
        0.36,
        0,
        ['60%', '30%', '10%', '78.3%', '19.6%', '2.2%', '66.7%', '33.3%', '0%', '80%', '20%'].map((x) =>
          en ? x : x.replace('.', ','),
        ),
        colors[i],
        0.44,
      )
      const segment = box(root, 0, -2.25, 0.3, 1, 0.32, 0.54, colors[i])
      return { column, label, share, segment }
    })
    const needle = cyl(root, 0, -2.21, 0.65, 0.058, 0.74, white)
    const marker = variants(
      root,
      0,
      -3.04,
      0.52,
      ['0.72 → A', '0.72 → B', '0.95 → B', '0.95 → C'].map((x) => (en ? x : x.replace('.', ','))),
      white,
      0.42,
    )
    const params = variants(
      root,
      0,
      3.24,
      0,
      ['T = 1  ·  p = 0.8', 'T = 0.5  ·  p = 0.8', 'T = 1  ·  p = 1', 'T = 0.5  ·  p = 1'].map((x) =>
        en ? x : x.replaceAll('.', ','),
      ),
      white,
      0.47,
    )
    function change(key) {
      if (key === 0) cold = !cold
      if (key === 1) keepAll = !keepAll
      if (key === 2) u = u === 0.72 ? 0.95 : 0.72
      seek(2.85)
      feedback(
        s(
          'Relis le tirage sur la bande de probabilités finales.',
          'Read the draw on the final probability strip.',
        ),
      )
    }
    return {
      camera,
      steps: [
        [
          s('Peser les choix', 'Weigh candidates'),
          s(
            'Les poids 6, 3 et 1 donnent 60, 30 et 10 %. À demi-température, utilise leurs carrés.',
            'Weights 6, 3 and 1 give 60, 30 and 10%. At half temperature use their squares.',
          ),
        ],
        [
          s('Filtrer puis normaliser', 'Filter and normalize'),
          s(
            'Au seuil de 80 %, garde A et B et redistribue leur masse sur toute la bande.',
            'At an 80% cutoff keep A and B, then stretch their shares across the entire strip.',
          ),
        ],
        [
          s('Tirer un token', 'Draw a token'),
          s(
            'Le trait blanc désigne un intervalle. Le token choisi devient une entrée du pas suivant. Son calcul ajoute une entrée au cache KV.',
            'The white cursor picks an interval. The chosen token becomes an input on the next step, adding an entry to the KV cache.',
          ),
        ],
      ],
      buttons: [
        [s('Température', 'Temperature'), () => change(0)],
        ['Top-p', () => change(1)],
        [s('Tirage', 'Draw'), () => change(2)],
      ],
      hint: s(
        'Sélectionne une colonne pour suivre son poids avant filtrage.',
        'Select a tower to trace its weight before filtering.',
      ),
      pick(i) {
        seek(0.82)
        feedback(candidates[i] + ' = ' + [6, 3, 1][i] ** (cold ? 2 : 1) + ' / ' + (cold ? 46 : 10))
      },
      reset() {
        cold = false
        keepAll = false
        u = 0.72
      },
      update(t) {
        const k = keepAll ? 0 : ease((t - 1) * 1.7)
        const values = cold ? [36, 9, 1] : [6, 3, 1]
        const sum = cold ? 46 : 10
        let x = -4.6
        const chosen = u === 0.72 ? (cold ? 0 : 1) : keepAll && !cold ? 2 : 1
        bars.forEach(({ column, label, share, segment }, i) => {
          const probability = (values[i] * (i === 2 ? 1 - k : 1)) / (sum - k)
          const h = 4.23 * probability + 0.05
          column.scale.y = h
          column.position.y = h / 2
          label.position.y = h
          share(k === 0 ? (cold ? 3 : 0) + i : k === 1 ? (i === 2 ? 8 : (cold ? 9 : 6) + i) : -1)
          segment.visible = probability > 0
          segment.scale.x = 9.2 * probability
          segment.position.x = x + segment.scale.x / 2
          x += segment.scale.x
          shine(column, colors[i], t >= 2 && chosen === i ? 0.39 : 0.07)
        })
        needle.position.x = 9.2 * (ease((t - 2) * 1.6) * u - 0.5)
        needle.visible = t >= 2
        marker(t < 2.6 ? -1 : u === 0.72 ? chosen : chosen + 1)
        params(+cold + 2 * keepAll)
      },
    }
  }

  if (id === '11-4') {
    let delta = 2,
      beta = 0.5
    const axis = group(root, 0, 0.28, 0)
    box(root, 0, -2.26, 0, 3.47, 0.3, 1.9, slate)
    cyl(root, 0, -1, 0.12, 0.33, 2.38, steel)
    const hub = cyl(root, 0, 0.28, 0.56, 0.47, 0.63, gold)
    hub.rotation.x = Math.PI / 2
    box(axis, 0, 0, 0, 7.89, 0.21, 0.44, steel)
    const trays = row(2, (i) => {
      const plate = pickable(group(axis, i ? 3.38 : -3.38, 0, 0), i)
      const color = i ? rose : cyan
      cyl(plate, 0, 0.09, 0, 1.32, 0.19, color)
      row(3, (n) => box(plate, 0, 0.36 + 0.21 * n, 0, 1.98, 0.17, 1.21, color, 0.05))
      tag(plate, 0, 1.23, 0, i ? s('B · Deviner', 'B · Guess') : s('A · Préciser', 'A · Clarify'), color, 0.42)
      return plate
    })
    const scores = variants(
      root,
      0,
      3.15,
      0,
      [0, 2, -2, 0, 2, -2].map((d, i) => {
        const b = i < 3 ? 0.5 : 1
        return 'Δ = ' + d + '   ·   β = ' + fmt(b) + '   ·   σ = ' + fmt(100 / (1 + Math.exp(-b * d))) + '%'
      }),
      white,
      0.47,
    )
    const track = row(21, (i) =>
      box(root, (i - 10) * 0.4, -2.93, 0.62, 0.33, 0.19, 0.45, i < 10 ? cyan : i === 10 ? white : rose),
    )
    function choose(d) {
      delta = d
      seek(2.85)
      feedback(
        d === 0
          ? s('A/B est identique au rapport de référence.', 'A/B matches the reference ratio.')
          : s('Le côté le plus élevé a gagné du poids relatif.', 'The higher side gained relative weight.'),
      )
    }
    return {
      camera: [1, 3.6, 16],
      steps: [
        [
          s('Figer la référence', 'Freeze the reference'),
          s(
            'À Δ = 0, le rapport de probabilités A/B n’a pas changé et le score vaut 50 %.',
            'At Δ = 0 the probability ratio A/B is unchanged and the score is 50%.',
          ),
        ],
        [
          s('Déplacer le rapport', 'Shift the ratio'),
          s(
            'La bascule suit le gain relatif de A face à B. Sélectionne une réponse pour changer le sens.',
            'The beam follows A’s gain relative to B. Select a response to change direction.',
          ),
        ],
        [
          s('Mesurer la préférence', 'Measure preference'),
          s(
            'La bande indique le score de A en turquoise. Change β à Δ fixe. Le rapport des probabilités reste identique.',
            'The strip shows A’s score in teal. Change β at fixed Δ. The probability ratio remains unchanged.',
          ),
        ],
      ],
      buttons: [
        ['Δ = +2', () => choose(2)],
        ['Δ = 0', () => choose(0)],
        ['Δ = −2', () => choose(-2)],
        [
          'β',
          () => {
            beta = beta === 1 ? 0.5 : 1
            choose(delta)
          },
        ],
      ],
      hint: s(
        'Sélectionne A ou B. La hauteur représente le gain relatif, la bande représente le score.',
        'Select A or B. Height shows relative gain and the strip shows the score.',
      ),
      pick(i) {
        choose(i ? -2 : 2)
      },
      reset() {
        delta = 2
        beta = 0.5
      },
      update(t) {
        const blend = ease((t - 0.85) * 1.25),
          d = delta * blend
        axis.rotation.z = -d * 0.135
        trays.forEach((tray) => {
          tray.rotation.z = -axis.rotation.z
        })
        scores(blend > 0 && blend < 1 ? -1 : (d === 0 ? 0 : d > 0 ? 1 : 2) + (beta === 1 ? 3 : 0))
        const p = 1 / (1 + Math.exp(-beta * d))
        track.forEach((tick, i) => {
          const active = Math.round(p * 20)
          tick.scale.y = i === active ? 2.2 : 1
          shine(tick, i === active ? white : i < active ? cyan : rose)
        })
      },
    }
  }

  const sources = [
    ['A', 'Lyon', s('avant mai', 'before May'), '6 €'],
    ['C', 'Lille', s('toute date', 'all dates'), '6 €'],
    ['B', 'Lyon', s('dès mai', 'from May'), '8 €'],
  ]
  let city = 0,
    may = true,
    filtered = true,
    limit = 2
  const cities = ['Lyon', 'Lille', '?']
  const request = variants(
    root,
    0,
    3.22,
    0,
    [...cities.map((x) => x + '  ·  30/04'), ...cities.map((x) => x + '  ·  01/05')],
    white,
    0.5,
  )
  const docs = sources.map(([id, name, date, price], i) => {
    const y = 1.86 - i * 1.86
    const folder = pickable(group(root, -3.08, y, 0), i)
    const card = box(folder, 0, 0, -0.15, 4.05, 1.45, 0.39, steel, 0.09)
    box(folder, -1.77, 0, 0.11, 0.13, 1.18, 0.11, gold)
    tag(folder, -0.37, 0.31, 0.15, id + '  ·  ' + name, white, 0.43)
    tag(folder, -0.36, -0.32, 0.15, date, cyan, 0.35)
    tag(folder, 1.31, 0.02, 0.16, price, gold, 0.49)
    const route = line(
      root,
      [
        [-1, y, 0],
        [0.17, y, 0.24],
        [1.39, 0, 0.39],
        [1.96, 0, 0.39],
      ],
      steel,
      0.038,
    )
    const slip = box(root, 0, 0, 0, 0.48, 0.32, 0.47, cyan)
    return { y, card, folder, slip, route }
  })
  box(root, 3.51, 0, 0, 3.38, 2.32, 1.08, slate, 0.13)
  tag(root, 3.47, 0.64, 0.63, s('Justificatif', 'Evidence'), white, 0.4)
  const verdict = variants(
    root,
    3.48,
    -0.22,
    0.63,
    [
      'A  ·  6 €',
      'C  ·  6 €',
      'B  ·  8 €',
      s('Quelle ville ?', 'Which city?'),
      s('À vérifier', 'Unverified'),
      '…',
    ],
    gold,
    0.46,
  )
  const query = variants(root, 0, -3.04, 0.28, [s('Ville + date', 'City + date'), 'k = 2', 'k = 3'], cyan, 0.44)
  function run(index) {
    if (index === 0) city = (city + 1) % 3
    if (index === 1) may = !may
    if (index === 2) {
      filtered = true
    }
    if (index === 3) {
      limit = filtered || limit === 3 ? 2 : 3
      filtered = false
    }
    seek(2.89)
    feedback(
      s(
        'Vérifie la ville et la période du justificatif retenu.',
        'Check the city and validity period on the selected record.',
      ),
    )
  }
  return {
    camera: [1, 2.4, 16],
    steps: [
      [
        s('Poser la question', 'Read the request'),
        s(
          'La date est au format jour/mois. Pour Lyon, la nouvelle fiche B prend effet le 1er mai.',
          'Dates use day/month. For Lyon the new record B takes effect on May 1.',
        ),
      ],
      [
        s('Choisir les passages', 'Select passages'),
        s(
          'Le classement brut est A, C, B. Compare les deux premiers résultats au filtrage par ville et date.',
          'The raw ranking is A, C, B. Compare the first two results against city and date filters.',
        ),
      ],
      [
        s('Contrôler la preuve', 'Check the evidence'),
        s(
          'Un prix exige une fiche valide. Si la ville manque, demande une précision. Si la fiche manque, suspends la réponse.',
          'A price requires a valid record. Ask for a missing city. Withhold the price if the record is unavailable.',
        ),
      ],
    ],
    buttons: [
      [s('Ville', 'City'), () => run(0)],
      [s('Date', 'Date'), () => run(1)],
      [s('Filtrer', 'Filter'), () => run(2)],
      ['Top-k', () => run(3)],
    ],
    hint: s(
      'Sélectionne une fiche pour simuler la demande qui la justifie.',
      'Select a record to load a matching request.',
    ),
    pick(i) {
      city = i === 1 ? 1 : 0
      may = i !== 0
      run(2)
    },
    reset() {
      city = 0
      may = true
      filtered = true
      limit = 2
    },
    update(t) {
      request(city + 3 * may)
      query(filtered ? 0 : limit - 1)
      const wanted = city === 2 ? 3 : city === 1 ? 1 : may ? 2 : 0
      const result = wanted === 3 ? 3 : filtered || wanted < limit ? wanted : 4
      verdict(t >= 2 ? result : 5)
      docs.forEach(({ y, card, folder, route, slip }, i) => {
        const included = city !== 2 && (filtered ? i === wanted : i < limit)
        const progress = ease((t - 0.96) * 1.21 - i * 0.06)
        shine(card, t < 0.65 ? steel : included ? (i === wanted ? cyan : rose) : slate)
        folder.position.z = included ? 0.5 * ease(t) : 0
        route.visible = included
        slip.visible = included && progress > 0 && progress < 1
        slip.position.set(
          -0.96 + 2.96 * progress,
          y * (1 - ease((progress - 0.39) * 2.4)),
          0.45 + Math.sin(progress * Math.PI) * 0.78,
        )
        slip.rotation.y = progress * Math.PI
        shine(slip, i === wanted ? cyan : rose)
      })
    },
  }
}

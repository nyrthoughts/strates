import { tr } from '@/lib/locale'
const fmt = (x) =>
  typeof x === 'number'
    ? x.toLocaleString(
        tr('en-US', 'fr-FR'),
        Math.abs(x) > 999999999 || (x !== 0 && Math.abs(x) < 0.0001)
          ? { notation: 'scientific', maximumSignificantDigits: 5 }
          : { maximumFractionDigits: Math.abs(x) < 1 ? 6 : 3 },
      )
    : String(x)
export function foundations(a, id) {
  const { T, root, box, cyl, tag, line, group, pickable, feedback, seek } = a,
    navy = '#122d3d',
    iron = '#375469',
    copper = '#ed9155',
    gold = '#ffb462',
    mint = '#56ebc7',
    cyan = '#74cffa',
    paper = '#e8f6ff',
    red = '#ff8055'
  const limit = (x) => Math.min(1, Math.max(0, x)),
    smooth = (x) => {
      const k = limit(x)
      return k * k * (3 - 2 * k)
    }
  const glow = (m, c, s = 0.16) => {
    m.material.color.set(c)
    m.material.emissive.set(c)
    m.material.emissiveIntensity = s
  }
  const slab = (p, x, y, z, w, d) => {
    box(p, x, y - 0.12, z, w, 0.24, d, iron, 0.08)
    box(p, x, y + 0.02, z, w - 0.12, 0.12, d - 0.12, navy, 0.045)
    for (let i of [-1, 1])
      for (let j of [-1, 1]) cyl(p, x + i * (w / 2 - 0.21), y + 0.092, z + j * (d / 2 - 0.21), 0.074, 0.04, copper)
  }
  function setTag(p, x, y, z, size = 0.48) {
    let curr, val
    return (v, color = paper) => {
      if (val === v + color) return
      val = v + color
      if (curr) {
        p.remove(curr)
        curr.material.map.dispose()
        curr.material.dispose()
      }
      curr = tag(p, x, y, z, String(v), color, size)
    }
  }
  const camera = [1.3, 7.3, 14]
  if (id === '1-1') {
    const board = group(root, 0, -0.52, 0)
    slab(board, 0, -0.22, 0, 10.65, 6.52)
    let n = 13,
      goal = 65
    const display = group(board, 0, 0.76, -2.32)
    display.rotation.x = -0.38
    box(display, 0, 0, 0, 8.24, 2.12, 0.46, iron, 0.12)
    box(display, 0, 0, 0.22, 8.04, 1.94, 0.15, '#061722', 0.065)
    const formula = setTag(display, 0, 0.43, 0.31, 0.5)
    const result = setTag(display, 0, -0.36, 0.31, 0.66)
    for (const side of [-1, 1]) {
      cyl(board, side * 3.76, 0, -2.05, 0.16, 0.32, copper)
      box(display, side * 3.86, 0, 0.306, 0.044, 1.5, 0.02, mint)
    }
    const tiles = Array.from({ length: 8 }, (_, i) => {
      const x = (i - 3.5) * 1.18,
        mask = 128 >> i,
        k = pickable(group(board, x, 0, 1.05), i)
      const path = [
        [x, -0.1, 0.24],
        [x, -0.1, -0.58],
        [x * 0.8, -0.1, -1.79],
      ]
      const wire = line(board, path, copper, 0.042)
      const signal = cyl(board, 0, 0, 0, 0.13, 0.16, mint)
      glow(signal, mint, 0.7)
      for (let j = 0; j < 3; j++) box(board, x + (j - 1) * 0.21, -0.115, 2.91, 0.095, 0.04, 0.44, gold)
      box(k, 0, 0, 0, 1.09, 0.28, 1.57, iron, 0.065)
      const key = group(k)
      const cap = box(key, 0, 0, 0, 0.96, 0.54, 1.32, mint, 0.12)
      const digit = setTag(key, 0, 0.31, 0.01, 0.59)
      const weight = setTag(k, 0, 0.045, 1.29, 0.42)
      const led = box(k, 0, 0.18, -0.77, 0.66, 0.08, 0.12, iron)
      return { key, cap, mask, digit, led, x, weight, wire, signal }
    })
    function update(t) {
      // Sweep one key per second, from 1 to 128. Add a weight only once its pulse reaches the display.
      const adding = t >= 1 && t < 3
      const terms = []
      tiles.forEach(({ key, cap, digit, mask, led, x, weight, wire, signal }, i) => {
        const active = !!(n & mask)
        const phase = (t - 1) * 4 - (7 - i)
        const scanning = phase >= 0 && phase < 1
        const settled = !adding || phase >= 0.92
        key.position.y = (active ? 0.51 : 0.37) + 0.17 * Math.sin(Math.PI * limit(phase))
        glow(cap, active ? copper : '#284763', active ? 0.26 : 0)
        digit(Number(active), active ? '#fff7d9' : '#c4dce6')
        weight(mask, scanning ? '#ffffff' : active ? gold : '#c0cddc')
        glow(led, scanning ? paper : active ? mint : iron, scanning ? 0.9 : active ? 0.42 : 0)
        for (const segment of wire.children)
          glow(segment, active && settled ? mint : iron, active && settled ? 0.28 : 0)
        signal.visible = active && scanning
        if (signal.visible) {
          const p = smooth(phase / 0.92)
          signal.position.set(x * (1 - 0.2 * limit((p - 0.4) / 0.6)), 0.055, 0.24 - 2.03 * p)
        }
        if (active && settled) terms.push(mask)
      })
      const total = terms.reduce((sum, weight) => sum + weight, 0)
      formula(t < 1 ? n.toString(2).padStart(8, '0') : terms.join(' + ') || '0', gold)
      const letter = t >= 3 && n >= 65 && n <= 90 ? '   ·   ' + String.fromCharCode(n) : ''
      result((adding ? tr('Sum  ', 'Somme  ') : tr('Value  ', 'Valeur  ')) + total + letter, mint)
    }
    function answer() {
      feedback(
        (Array.from({ length: 8 }, (_, j) => 128 >> j)
          .filter((x) => x & n)
          .join(' + ') || '0') +
          ' = ' +
          n +
          '. ' +
          (n === goal
            ? tr('Target reached. You wrote “', 'Objectif atteint. Tu as écrit « ') +
              String.fromCharCode(n) +
              tr('”.', ' ».')
            : tr('Target ', 'Cible : ') +
              goal +
              tr('. You need to ', '. Il faut ') +
              (goal > n ? tr('add ', 'ajouter ') : tr('subtract ', 'retirer ')) +
              Math.abs(goal - n) +
              '.'),
      )
    }
    const pick = (i) => {
      n ^= 128 >> Number(i)
      seek(4)
      answer()
    }
    return {
      camera: [0.3, 10.2, 14],
      steps: [
        [
          tr('One choice per switch', 'Un choix par touche'),
          tr(
            'Tap a cell to toggle it. A cell has two states, 0 and 1. We call this a bit.',
            'Touche une case pour l’allumer ou l’éteindre. Une case ne connaît que deux états, 0 et 1. On appelle cela un bit.',
          ),
        ],
        [
          tr('Read from the right', 'Lis depuis la droite'),
          tr(
            'Watch the four keys on the right. When a key reads 1, a pulse carries its value to the display.',
            'Observe les quatre touches de droite. Quand une touche affiche 1, un signal apporte sa valeur au compteur.',
          ),
        ],
        [
          tr('Add the columns', 'Additionne les colonnes'),
          tr(
            'Now watch the keys marked 16, 32, 64 and 128. The sum stays the same each time you pass a 0.',
            'Suis maintenant les touches 16, 32, 64 et 128. À chaque 0, la somme reste la même.',
          ),
        ],
        [
          tr('Interpret the result', 'Interprète le résultat'),
          tr(
            'The display shows the sum. For values 65 to 90, it also reads the same byte as a capital letter in UTF-8.',
            'Le panneau affiche la somme. Entre 65 et 90, il lit aussi le même octet comme une majuscule en UTF-8.',
          ),
        ],
      ],
      get sample() {
        return [n]
      },
      edit([value]) {
        n = value
        seek(4)
        answer()
      },
      update,
      pick,
      get hint() {
        if (n === goal)
          return tr(
            'Replay the animation to watch your sum grow.',
            'Relance l’animation pour voir ta somme se former.',
          )
        if (goal === 65 && (n === 64 || n === 1))
          return tr(
            `Keep ${n} on. Switch on ${65 - n} to write A.`,
            `Garde ${n} allumé. Active ${65 - n} pour écrire A.`,
          )
        if (goal === 65 && !n)
          return tr('Turn on 64 and 1 to write A.', 'Active les touches 64 et 1 pour écrire A.')
        return goal === 65
          ? tr(
              'Clear the board, then turn on 64 and 1 to write A.',
              'Éteins tout, puis active 64 et 1 pour écrire A.',
            )
          : tr(
              'Turn on the keys that add up to 90 to write Z.',
              'Active les touches qui donnent 90 pour écrire Z.',
            )
      },
      buttons: [
        [
          tr('Clear all', 'Tout éteindre'),
          () => {
            n = 0
            seek(0)
            answer()
          },
        ],
        [
          tr('Target A · 65', 'Cible A · 65'),
          () => {
            goal = 65
            seek(4)
            answer()
          },
        ],
        [
          tr('Target Z · 90', 'Cible Z · 90'),
          () => {
            goal = 90
            seek(4)
            answer()
          },
        ],
        [
          '+ 1',
          () => {
            n = (n + 1) % 256
            seek(4)
            answer()
          },
        ],
        [
          tr('Shift left', 'Décaler à gauche'),
          () => {
            n = (n * 2) % 256
            seek(0)
            answer()
          },
        ],
      ],
      reset() {
        n = 13
        goal = 65
      },
    }
  }
  if (id === '1-2') {
    let lanes = 1,
      delay = 0
    slab(root, 0, -1.2, 0, 11, 6)
    const sources = [-4, 4]
    sources.forEach((x, i) => {
      box(root, x, -0.9, 0, 2, 0.5, 4.7, iron)
      tag(root, x, 1.8, -1.9, i ? tr('Finish', 'Arrivée') : tr('Start', 'Départ'), paper, 0.42)
    })
    const rails = [-1.4, -0.45, 0.5, 1.45].map((z) => box(root, 0, -0.75, z, 6, 0.1, 0.42, iron))
    const loads = Array.from({ length: 12 }, (_, i) => {
      const o = pickable(group(root), i)
      box(o, 0, 0, 0, 0.53, 0.42, 0.6, i % 3 ? cyan : gold, 0.05)
      box(o, 0, 0.18, 0, 0.55, 0.08, 0.18, paper)
      return o
    })
    const counter = setTag(root, 0, 1.5, -2.3, 0.54)
    function update(t) {
      const u = 12 * limit((t - 0.4) / 3.1)
      let received = 0
      rails.forEach((m, i) => glow(m, i < lanes ? mint : iron, i < lanes ? 0.28 : 0))
      loads.forEach((m, i) => {
        const k = limit(u - delay - Math.floor(i / lanes)),
          z = ((i % 4) - 1.5) * 0.95
        m.position.set(
          k === 0 ? -4 : k === 1 ? 4 : -4 + 8 * k,
          k === 0 ? 0.42 - Math.floor(i / 4) * 0.5 : k === 1 ? -0.4 + Math.floor(i / 4) * 0.5 : -0.32,
          k === 0 || k === 1 ? z : ((i % lanes) - 1.5) * 0.95,
        )
        if (k === 1) received++
      })
      counter(received + tr(' / 12 delivered', ' / 12 livrés'), mint)
    }
    return {
      camera,
      steps: [
        [
          tr('Twelve blocks', 'Douze blocs'),
          tr(
            'The left stack represents data to transfer. Count the blocks before you open a lane.',
            'Une pile à gauche représente les données. Chaque cube occupe une place. La destination doit avoir assez de place pour tous.',
          ),
        ],
        [
          tr('Open a path', 'Ouvrir le chemin'),
          tr(
            'Each active green lane moves one block per round. Predict how quickly the left stack will shrink.',
            'Chaque voie active en vert déplace un bloc par tour. Regarde le nombre de blocs livrés au même instant avec une ou quatre voies.',
          ),
        ],
        [
          tr('Wait for startup', 'Attendre le départ'),
          tr(
            'A three-round delay cuts into the time available to move blocks. Can more lanes eliminate the delay itself?',
            'Un délai de trois tours réduit le temps disponible pour transporter les blocs. Ajoute-le et relance la lecture.',
          ),
        ],
        [
          tr('Read the result', 'Lire le résultat'),
          tr(
            'One lane can move twelve blocks in twelve rounds without delay. Compare widths and include the wait.',
            'Après douze tours, un seul chemin peut tout juste livrer douze blocs sans délai. Avec trois tours de retard il en reste trois à gauche.',
          ),
        ],
      ],
      update,
      hint: tr(
        'Change the transfer capacity and the initial delay independently.',
        'Fais varier capacité de transfert et délai de départ séparément.',
      ),
      buttons: [1, 2, 4]
        .map((n) => [
          n + tr(' lane', ' voie') + (n > 1 ? 's' : ''),
          () => {
            lanes = n
            seek(1.7)
            feedback(
              tr('Twelve blocks in ', 'Douze blocs en ') +
                (delay + 12 / n) +
                tr(' rounds, including startup.', ' tours, délai compris.'),
            )
          },
        ])
        .concat([
          [
            tr('Delay ± 3 rounds', 'Délai ± 3 tours'),
            () => {
              delay = 3 - delay
              seek(3.6)
              feedback(
                tr('Startup delay of ', 'Délai initial de ') +
                  delay +
                  tr(' rounds. Total time is ', ' tours. Le trajet complet prend ') +
                  (delay + 12 / lanes) +
                  tr(' rounds.', ' tours.'),
              )
            },
          ],
        ]),
      pick: (i) =>
        feedback(
          tr('Block ', 'Bloc ') +
            (+i + 1) +
            tr(
              ' of 12. Its size stays constant at any speed.',
              ' sur 12. Son volume reste le même quand le nombre de voies augmente.',
            ),
        ),
      reset() {
        lanes = 1
        delay = 0
      },
    }
  }
  if (id === '1-3') {
    let x = 2,
      y = 1,
      w = 3,
      v = 1
    const signals = [],
      labels = []
    slab(root, 0, -1.2, 0, 10, 5.5)
    for (let i = 0; i < 2; i++) {
      const z = i ? 1.38 : -1.38
      for (let k = 0; k < 3; k++) {
        let pos = -4 + k * 2.5
        const part = pickable(group(root, pos, 0, z), k * 2 + i)
        const b = box(part, 0, -0.43, 0, 1.58, 1.41, 1.36, [navy, iron, '#1f736f'][k], 0.12)
        labels[k * 2 + i] = setTag(part, 0, 0.57, 0.07, 0.55)
        if (k < 2) tag(root, pos + 1.24, 0.3, z, k === 0 ? '×' : '=', paper, 0.51)
      }
      const path = [
        [1, -0.5, z],
        [2.4, -0.5, z],
        [3.5, -0.5, 0],
      ]
      line(root, path, copper, 0.055)
      signals.push(cyl(root, 0, 0, 0, 0.16, 0.26, gold))
    }
    const result = setTag(root, 3.8, 1, 0, 0.8)
    box(root, 3.8, -0.15, 0, 1.7, 1.86, 2, navy, 0.09)
    ;[tr('Features', 'Indices'), tr('Weights', 'Poids'), tr('Products', 'Produits'), tr('Score', 'Score')].forEach(
      (s, i) => tag(root, [-4, -1.5, 1, 3.8][i], 1.53, -1.9, s, mint, 0.39),
    )
    function update(t) {
      const k = limit(t - 1.8)
      labels.forEach((fn, i) =>
        fn(i >= 4 && t < 1 ? '?' : [x, y, w, v, x * w, y * v][i], i === 2 || i === 3 ? gold : paper),
      )
      signals.forEach((m, i) => {
        m.visible = t >= 1.8 && t < 2.8
        m.position.set(1 + 2.8 * k, 0.14 + 0.7 * Math.sin(k * Math.PI), (i ? 1 : -1) * 1.38 * (1 - k))
      })
      result(t > 2.75 ? x * w + y * v : '?', gold)
    }
    const pick = (i) => {
      if (i === 0) x = (x + 1) % 5
      else if (i === 1) y = (y + 1) % 5
      else if (i === 2) w = w >= 3 ? -2 : w + 1
      else if (i === 3) v = v >= 3 ? -2 : v + 1
      seek(3.2)
      feedback(x + ' × (' + w + ') + ' + y + ' × (' + v + ') = ' + (x * w + y * v))
    }
    return {
      camera: [1.2, 6, 16],
      update,
      pick,
      steps: [
        [
          tr('Identify the features', 'Repère les indices'),
          tr(
            'Each row corresponds to a feature. Read its value before you look at its weight.',
            'Les deux rangées correspondent à deux informations du message. Regarde les valeurs de la colonne de gauche.',
          ),
        ],
        [
          tr('Multiply each row', 'Multiplie sur chaque ligne'),
          tr(
            'The weight controls how many points each occurrence contributes. Follow each row to its product.',
            'Un poids règle combien de points apporte une occurrence. Les deux produits peuvent être calculés en parallèle.',
          ),
        ],
        [
          tr('Combine the results', 'Réunis les résultats'),
          tr(
            'Both signals contribute to the score. Add the two products, including their signs.',
            'Les deux signaux apportent leurs contributions à la même somme. Elle dépend des deux lignes.',
          ),
        ],
        [
          tr('Try a negative weight', 'Teste un poids négatif'),
          tr(
            'Select a weight to change it. Predict which product changes and how the score moves.',
            'Clique sur un poids pour le modifier. Un poids négatif retire des points au score.',
          ),
        ],
      ],
      buttons: [
        [tr('First weight', 'Premier poids'), () => pick(2)],
        [tr('Second weight', 'Second poids'), () => pick(3)],
        [tr('First feature', 'Premier indice'), () => pick(0)],
        [tr('Second feature', 'Second indice'), () => pick(1)],
      ],
      hint: tr(
        'Make the score negative, then recover a positive score.',
        'Obtiens un score négatif, puis retrouve un score de 7.',
      ),
      reset() {
        x = 2
        y = 1
        w = 3
        v = 1
      },
    }
  }
  let hot = 1,
    draw = 0.5
  const prompt = [tr('The', 'Le'), tr('sky', 'ciel'), tr('is', 'est')],
    q = [-4.25, -2.55, -0.85],
    inputs = []
  slab(root, 0, -1.45, 0, 11, 6.4)
  prompt.forEach((str, i) => {
    const m = group(root, q[i], -0.15, 0)
    box(m, 0, 0, 0, 1.55, 0.68, 1.1, iron, 0.08)
    tag(m, 0, 0.55, 0.02, str, paper, 0.47)
    tag(m, 0, -0.1, 1.29, [7, 12, 4][i], mint, 0.39)
    inputs.push(m)
  })
  const bars = [],
    tags = [],
    p = () => 1 / (1 + Math.exp(-1 / hot))
  ;[tr('blue', 'bleu'), tr('gray', 'gris')].forEach((str, i) => {
    const z = i ? 1.65 : -1.65,
      m = box(root, 2, 0, z, 1.3, 1, 1.22, i ? '#98aaba' : '#3896ee', 0.05)
    bars.push(m)
    pickable(m, i)
    tags.push(setTag(root, 2, 0, z, 0.42))
    tag(root, 2, -0.86, z + 0.94, str, paper, 0.4)
    line(
      root,
      [
        [-0.3, -0.75, 0],
        [0.6, -0.75, z],
        [2, -0.75, z],
      ],
      copper,
      0.03,
    )
  })
  const answer = setTag(root, 4, 0.68, 0, 0.55)
  function update(t) {
    inputs.forEach((m, i) => {
      m.position.y = -0.66 + 0.84 * smooth(t * 3 - i)
    })
    bars.forEach((m, i) => {
      const pct = i ? 1 - p() : p(),
        h = 0.14 + 3.4 * pct * smooth(t - 0.8)
      m.scale.y = h
      m.position.y = h * 0.5 - 1.19
      tags[i](t > 1.4 ? Math.round(pct * 100) + ' %' : '?', paper)
    })
    answer(t >= 2.6 ? (draw < p() ? tr('blue', 'bleu') : tr('gray', 'gris')) : '?', gold)
  }
  function choose(k) {
    hot = k
    seek(2.25)
    feedback(
      tr('Temperature ', 'Température ') +
        fmt(k) +
        tr('. Blue has a ', '. Bleu reçoit ') +
        fmt(100 * p()) +
        tr(' % chance.', ' % de chances.'),
    )
  }
  function sample() {
    draw = Math.random()
    seek(3.3)
    feedback(
      tr('Draw ', 'Tirage ') +
        fmt(draw) +
        tr('. Below ', '. En dessous de ') +
        fmt(p()) +
        tr(' choose blue. Otherwise choose gray.', ' on prend bleu. Sinon on prend gris.'),
    )
  }
  return {
    camera,
    steps: [
      [
        tr('Write with numbers', 'Écrire en numéros'),
        tr(
          'These blocks represent three tokens. Each gets a vocabulary ID. The model uses these numbers to look up vectors.',
          'Ces trois blocs représentent trois morceaux de texte, appelés tokens. Leurs numéros sont ceux d’un dictionnaire fictif.',
        ),
      ],
      [
        tr('Compare two continuations', 'Comparer deux suites'),
        tr(
          'The columns show the two possible next tokens. Temperature changes how much a score difference matters.',
          'Les deux colonnes représentent les chances de « bleu » et de « gris ». Notre petit modèle préfère « bleu ».',
        ),
      ],
      [
        tr('Sample a continuation', 'Tirer une suite'),
        tr(
          'Each choice gets a share of the probability. Draw a number and compare it with the threshold.',
          'La chance de chaque suite dépend des scores et de la température. Le système tire un seul résultat.',
        ),
      ],
      [
        tr('Draw again', 'Recommencer'),
        tr(
          'Repeating the draw can change the result even if the scores stay fixed. Try a lower temperature.',
          'Chaque nouveau tirage peut changer le résultat, même si rien ne change dans les deux scores.',
        ),
      ],
    ],
    buttons: [
      [tr('Temperature 0.5', 'Température 0,5'), () => choose(0.5)],
      [tr('Temperature 1', 'Température 1'), () => choose(1)],
      [tr('Temperature 3', 'Température 3'), () => choose(3)],
      [tr('Draw next token', 'Tirer la suite'), sample],
    ],
    update,
    pick: sample,
    hint: tr(
      'Give gray a better chance. Compare several draws at each temperature.',
      'Donne plus de chances à « gris » sans changer les scores.',
    ),
    reset() {
      hot = 1
      draw = 0.5
    },
  }
}

// Prefill and decode: three prompt tokens enter the model together, each answer token enters alone.
// A shelf keeps K and V. One position weighs 256 bytes, four positions weigh 1,024.
export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, stagger, bump } = kit
  const X = [-4.3, -2.15, 0, 2.15, 4.3]
  const words = [t('Some', 'Un'), t('coffee', 'café'), '?', t('Yes', 'Oui'), t('please', 'merci')]
  const bytes = (v) => n(v) + t(v === 1 ? ' byte' : ' bytes', v === 1 ? ' octet' : ' octets')
  // The learner can paste a longer request, or remove the cache.
  const long = kit.smooth(0)
  const cached = kit.smooth(1)

  const store = t('KV cache', 'cache KV')
  const Y = { card: 3.3, body: 1.2, window: 0.92, shelf: -1.6, time: -3.7, board: -5.3 }
  kit.wall({ w: 20, h: 15, at: [0, -1.8] })
  const bubble = kit.block({ at: [-2.15, Y.card, 0.5], size: [4.4, 0.9, 0.45], color: c.value, face: 'front', text: t('Some coffee?', 'Un café ?') })
  const cards = words.map((text, i) =>
    kit.block({ at: [X[i], Y.card, 0.5], size: [1.95, 0.9, 0.45], color: c.value, face: 'front', text, textSize: 0.5 }),
  )
  // A copy of each word drops into the model, so the sentence stays readable on top.
  const plates = X.slice(0, 4).map((x, i) =>
    kit.block({ at: [x, Y.card, 0.5], size: [1.7, 0.74, 0.25], color: c.value, face: 'front', text: words[i], textSize: 0.46 }),
  )

  // The model: one lane per position, many small calculators in each lane.
  const body = kit.block({ at: [0, Y.body, 0.5], size: [11, 2.2, 1], color: c.base })
  const beam = kit.block({ at: [0, 2, 1.05], size: [11, 0.52, 0.2], color: c.weight, face: 'front', text: t('model', 'modèle'), textSize: 0.34 })
  const slots = X.map((x) => kit.block({ at: [x, 2.31, 0.5], size: [1.86, 0.03, 0.4], color: c.deep }))
  const windows = X.map((x) => kit.block({ at: [x, Y.window, 1], size: [1.95, 1.3, 0.1], color: c.deep }))
  const lanes = X.map((x) =>
    kit.cells({ at: [x, Y.window, 1.08], cols: 6, rows: 4, plane: 'wall', size: [0.24, 0.24, 0.1], gap: 0.06, color: c.base }),
  )
  const sweep = kit.block({ at: [0, 1.7, 1.35], size: [11, 0.16, 0.16], color: c.weight })

  // The shelf: one compartment per position.
  const back = kit.block({ at: [0, Y.shelf, 0.06], size: [11, 1.7, 0.1], color: c.deep })
  const rail = kit.block({ at: [0, -0.55, 0.5], size: [11, 0.52, 1], color: c.base, face: 'front', text: store, textSize: 0.34 })
  const ground = kit.block({ at: [0, -2.5, 0.5], size: [11, 0.16, 1], color: c.base })
  const sides = [-5.45, -3.225, -1.075, 1.075, 3.225, 5.45].map((x) =>
    kit.block({ at: [x, Y.shelf, 0.5], size: [0.1, 1.66, 0.96], color: c.base }),
  )
  const shelf = [back, rail, ground, sides]
  const chip = (x, y, color, text) => kit.block({ at: [x, y, 0.55], size: [0.82, 1.1, 0.5], color, face: 'front', text, textSize: 0.56 })
  const keys = X.slice(0, 4).map((x) => chip(x - 0.45, -1.87, c.memory, 'K'))
  const vals = X.slice(0, 4).map((x) => chip(x + 0.45, -1.87, c.value, 'V'))
  const queries = X.slice(0, 4).map((x) =>
    kit.block({ at: [x - 0.6, Y.window, 1.3], size: [0.54, 0.72, 0.3], color: c.compute, face: 'front', text: 'Q', textSize: 0.38 }),
  )
  const blend = X.slice(0, 4).map((x) => kit.ball({ at: [x + 0.45, -1.87, 1], r: 0.16, color: c.value }))
  // Each compartment carries the name of its word, then its weight.
  const tags = X.map((x, i) => kit.block({ at: [x, -1.05, 0.6], size: [1.9, 0.42, 0.2], color: c.deep, face: 'front', text: words[i], textSize: 0.33 }))
  const redone = kit.label({ at: [-2.75, -0.1, 1.5], size: 's', text: t('same results as before', 'mêmes résultats qu’avant'), color: c.alert })

  // The next word leaves the last lane used and joins the sentence.
  const exits = [2, 3].map((i) =>
    kit.path([[X[i], Y.window, 1.5], [X[i] + 1.07, Y.window, 1.5], [X[i] + 1.07, Y.card, 1.1], [X[i + 1], Y.card, 0.5]], { color: c.value, width: 0.045 }),
  )

  // One compartment, enlarged: 2 layers, 4 heads, 8 numbers for K and 8 for V.
  const grid = (x, color) => kit.cells({ at: [x, Y.board, 0.25], cols: 8, rows: 8, plane: 'wall', size: [0.36, 0.34, 0.3], gap: 0.05, color: c.base, tint: color })
  const plate = kit.block({ at: [-1.75, Y.board, 0], size: [8.9, 4.5, 0.12], color: c.deep })
  const grids = [grid(-2.75, c.memory), grid(0.85, c.value)]
  const heads = [t('K: 8 numbers', 'K : 8 nombres'), t('V: 8 numbers', 'V : 8 nombres')].map((text, i) =>
    kit.label({ at: [i ? 0.85 : -2.75, -3.42, 0.4], text, style: 'plain', color: i ? c.value : c.memory }),
  )
  const layers = [0, 1].map((i) =>
    kit.label({ at: [-4.5, i ? -6.25 : -4.6, 0.4], anchor: 'right', style: 'plain', size: 's', text: t(`layer ${i + 1}\n4 heads`, `couche ${i + 1}\n4 têtes`) }),
  )
  const zoom = [
    kit.path([[X[0] - 1, -2.55, 1], [-6.2, -3.05, 0.2]], { color: c.muted, width: 0.02 }),
    kit.path([[X[0] + 1, -2.55, 1], [2.7, -3.05, 0.2]], { color: c.muted, width: 0.02 }),
  ]
  const sums = [
    [16, t('numbers', 'nombres'), 2],
    [8, t('heads', 'têtes'), 32],
    [4, 'positions', 256],
  ].map(([times, what, size], i) =>
    kit.block({ at: [4.45, -3.75 - i * 1.55, 0.2], size: [3.1, 1.4, 0.3], color: i === 2 ? c.compute : c.base, face: 'front', text: `${times} ${what}\n× ${bytes(size)}\n= ${bytes(times * size)}`, textSize: 0.36 }),
  )

  // Time runs to the right.
  const T0 = -5.2
  const axis = kit.path([[T0, Y.time - 0.42, 0.2], [5.55, Y.time - 0.42, 0.2]], { color: c.muted, width: 0.025, arrow: true })
  const W = [3.4, 2.8]
  const spans = W.map((w) => kit.block({ at: [T0 + w / 2, Y.time, 0.35], size: [w, 0.56, 0.4], color: c.compute }))
  const phases = ['prefill', 'decode'].map((text) => kit.label({ at: [0, Y.time, 0.7], text, style: 'plain', size: 's' }))
  const marks = [3, 4].map((i) => kit.token({ at: [0, Y.time + 0.72, 0.6], text: words[i], size: 's' }))
  // A bracket under each pass shows what a stopwatch would measure.
  const brackets = W.map((w) => {
    const color = c.text
    return kit.path([[-w / 2, 0.16, 0], [-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, 0.16, 0]], { color, width: 0.028 })
  })
  const delays = [t('initial\ndelay', 'délai\ninitial'), t('between\ntwo tokens', 'entre\ndeux tokens')].map((text) =>
    kit.label({ at: [0, Y.time - 0.86, 0.4], anchor: 'top', style: 'plain', text }),
  )
  const scale = kit.label({ at: [5.6, Y.time - 0.98, 0.3], anchor: 'right', style: 'plain', size: 's', color: c.muted, text: t('time, not\nto scale', 'temps,\nsans échelle') })

  const machine = { on: [cards, body, rail, ground], yaw: -10, pitch: 13, pad: 0.03 }
  const detail = { on: [rail, ground, plate, sums, layers], yaw: 0, pitch: 6, pad: 0.02 }
  const all = { on: [cards, body, rail, axis, delays], yaw: -7, pitch: 9, pad: 0.02 }

  return {
    steps: [
      {
        title: t('Read all at once, write word by word', 'Lire d’un coup, écrire mot à mot'),
        beats: [
          {
            shot: machine,
            say: t(
              'Your request is cut into three **tokens**, small pieces of text. Each one gets a position in the model below.',
              'Ta demande est découpée en trois **tokens**, des morceaux de texte. Chacun a sa position dans le modèle, juste dessous.',
            ),
          },
          {
            say: t(
              '**Prefill**: all three tokens enter together. The GPU computes the three positions in parallel.',
              '**Prefill** : les trois tokens entrent ensemble. Le GPU calcule les trois positions en parallèle.',
            ),
          },
          {
            say: t(
              'The last position gives the scores used to choose what comes next. The first token of the answer is **Yes**.',
              'La dernière position donne les scores qui servent à choisir la suite. Le premier token de la réponse est **Oui**.',
            ),
          },
          {
            say: t(
              '**Decode**: “Yes” becomes an input in turn. It goes in alone, and the model proposes **please**.',
              '**Decode** : « Oui » devient une entrée à son tour. Il passe seul, et le modèle propose **merci**.',
            ),
          },
        ],
      },
      {
        title: t('Keep what stays valid', 'Garder ce qui reste valable'),
        beats: [
          {
            shot: machine,
            say: t(
              'Go back to “Yes”. Without memory, the model would redo the first three positions and find **the same results**.',
              'Reviens à « Oui ». Sans mémoire, le modèle referait les trois premières positions et trouverait **les mêmes résultats**.',
            ),
          },
          {
            say: t(
              'Earlier words never see “Yes”, so their results stay valid. The **KV cache** stores their keys and values.',
              'Les mots d’avant ne voient jamais « Oui » : leurs résultats restent valables. Le **cache KV** range leurs clés et leurs valeurs.',
            ),
          },
          {
            say: t(
              'Earlier queries **Q** have already done their search. They are discarded, and positions 1 to 3 stop computing.',
              'Les anciennes requêtes **Q** ont déjà fait leur recherche. On les jette, et les positions 1 à 3 ne calculent plus.',
            ),
          },
          {
            say: t(
              '“Yes” now goes in alone. Its position adds one K and one V to the cache.',
              '« Oui » passe maintenant tout seul. Sa position ajoute un K et un V au cache.',
            ),
          },
          {
            say: t(
              'Its query **Q** checks the four keys, then blends the four values. The model proposes **please**.',
              'Sa requête **Q** consulte les quatre clés, puis mélange les quatre valeurs. Le modèle propose **merci**.',
            ),
          },
        ],
      },
      {
        title: t('Weigh one compartment', 'Peser un compartiment'),
        beats: [
          {
            shot: detail,
            say: t(
              'Open one compartment. A head keeps 8 numbers for K and 8 for V, 2 bytes each: **32 bytes**.',
              'Ouvre un compartiment. Une tête garde 8 nombres pour K et 8 pour V, de 2 octets chacun : **32 octets**.',
            ),
          },
          {
            say: t(
              'This small model has 4 heads in each of its 2 layers. One position weighs 32 × 8 = **256 bytes**.',
              'Ce petit modèle a 4 têtes dans chacune de ses 2 couches. Une position pèse 32 × 8 = **256 octets**.',
            ),
          },
          {
            say: t(
              'Four positions weigh **1,024 bytes**. “please” is only proposed: its compartment stays empty.',
              'Quatre positions pèsent **1 024 octets**. « merci » est seulement proposé : son compartiment reste vide.',
            ),
          },
        ],
      },
      {
        title: t('Two delays to measure', 'Deux durées à mesurer'),
        beats: [
          {
            shot: all,
            say: t(
              'In prefill, the GPU reads the model’s **weights** once and uses them for all three positions. Its calculators stay busy.',
              'Au prefill, le GPU lit une fois les **poids** du modèle et s’en sert pour les trois positions. Ses calculateurs sont occupés.',
            ),
          },
          {
            say: t(
              'In decode, it reads all the weights again for **a single position**, plus the cache. Reading can take longer than computing.',
              'Au decode, il relit tous les poids pour **une seule position**, plus le cache. Lire peut prendre plus de temps que calculer.',
            ),
          },
          {
            say: t(
              'So measure two things: the **initial delay**, which grows with the request, and the time **between two tokens**.',
              'Mesure donc deux durées : le **délai initial**, qui grandit avec la demande, et le temps **entre deux tokens**.',
            ),
          },
        ],
      },
    ],
    explore: [3, 2, 1],
    hint: t(
      'Remove the cache: which positions compute again to write “please”? Then paste 3,000 tokens and predict which delay grows.',
      'Enlève le cache : quelles positions recalculent pour écrire « merci » ? Colle ensuite 3 000 tokens et prédis la durée qui s’allonge.',
    ),
    buttons: [
      ...[
        [0, t('Request: 3 tokens', 'Demande : 3 tokens'), t('Three tokens read together, then one position per step. The cache holds 4 positions: 1,024 bytes.', 'Trois tokens lus ensemble, puis une position par étape. Le cache contient 4 positions : 1 024 octets.')],
        [1, t('Request: 3,000 tokens', 'Demande : 3 000 tokens'), t('The initial delay grows: 3,000 positions to compute. The cache reaches 3,001 × 256 = 768,256 bytes.', 'Le délai initial s’allonge : 3 000 positions à calculer. Le cache atteint 3 001 × 256 = 768 256 octets.')],
      ].map(([value, label, message]) => ({
        label,
        on: () => long.target === value,
        run() {
          kit.goto(3, 2)
          long.to(value)
          cached.to(1)
          kit.say(message)
        },
      })),
      {
        label: t('Remove the cache', 'Enlever le cache'),
        on: () => cached.target === 0,
        run() {
          kit.goto(3, 2)
          long.to(0)
          cached.to(cached.target ? 0 : 1)
          kit.say(
            cached.target
              ? t('The cache is back. Only the position of “Yes” computes, and the wait between tokens shrinks.', 'Le cache est revenu. Seule la position de « Oui » calcule, et l’attente entre deux tokens raccourcit.')
              : t('0 bytes stored, but every new token makes all earlier positions compute again. Decode slows down.', '0 octet stocké, mais chaque nouveau token fait recalculer toutes les positions d’avant. Le decode ralentit.'),
          )
        },
      },
    ],
    reset() {
      long.set(0)
      cached.set(1)
    },
    update(k) {
      const many = long.value
      const keep = cached.value
      const prompt = long.target ? 3000 : 3
      const stored = cached.target ? prompt + 1 : 0

      // The request splits into cards.
      const split = k(0, 0, 0.3, 0.75)
      bubble.fade(1 - k(0, 0, 0.3, 0.4))
      cards.slice(0, 3).forEach((card, i) => card.move((1 - split) * (1 - i) * 0.75).fade(k(0, 0, 0.28, 0.38)))
      if (long.target) cards[1].write(t('2,998\ntokens', '2 998\ntokens'))

      // A copy of the word sinks into the model and wakes its lane.
      const drops = X.map(() => 0)
      const work = X.map(() => 0)
      const waste = X.map(() => 0)
      const run = (list, step, beat, from, to, hold = 1) => {
        for (const i of list) {
          const u = k(step, beat, from, to)
          if (k.on(step, beat) && u > 0 && u < 1) drops[i] = u
          if (k.on(step, beat)) work[i] = Math.max(work[i], k(step, beat, to - 0.06, to + 0.08) * (1 - k(step, beat, hold - 0.1, hold)))
        }
      }
      run([0, 1, 2], 0, 1, 0.18, 0.5, 2)
      if (k.on(0, 2)) [0, 1].forEach((i) => (work[i] = 1 - k(0, 2, 0, 0.2)))
      if (k.on(0, 2)) work[2] = 1
      run([3], 0, 3, 0.15, 0.4, 2)
      if (k.on(0, 3)) work[2] = 1 - k(0, 3, 0, 0.12)
      run([0, 1, 2, 3], 1, 0, 0.18, 0.45, 2)
      const again = k(1, 0, 0.45, 0.6) * (1 - k(1, 1, 0, 0.15))
      ;[0, 1, 2].forEach((i) => (waste[i] = again))
      run([3], 1, 3, 0.15, 0.4, 2)
      if (k.on(1, 4)) work[3] = 1

      // Step 4: one sweep of the weights per pass.
      const pass = [k(3, 0, 0.2, 0.7), k(3, 1, 0.2, 0.7)]
      if (k.step === 3) {
        const now = k.beat === 0 ? 0 : 1
        const rise = k.beat === 0 ? k(3, 0, 0.2, 0.5) : k(3, 1, 0.2, 0.5)
        ;[0, 1, 2].forEach((i) => (work[i] = now ? 1 - k(3, 1, 0, 0.12) : rise))
        if (now) work[3] = rise
        if (now) [0, 1, 2].forEach((i) => (waste[i] = (1 - keep) * k(3, 1, 0.4, 0.6)))
        const u = pass[now]
        sweep.place(0, mix(1.7, 0.2, u), 1.35).fade(k.beat < 2 ? k(3, k.beat, 0.12, 0.2) * (1 - k(3, k.beat, 0.7, 0.8)) : 0).glow(0.6)
      } else sweep.fade(0)

      plates.forEach((plate, i) => plate.place(X[i], mix(Y.card, 1.3, drops[i]), 0.5).fade(drops[i] > 0 ? 1 : 0))
      lanes.forEach((lane, i) => {
        const on = Math.max(work[i], waste[i])
        for (let j = 0; j < lane.count; j++) {
          const wake = stagger(on, j % 6, 6, 0.6)
          lane.set(j, { color: waste[i] > 0.5 ? c.alert : c.compute, amount: wake, offset: [0, 0, 0.08 * wake] })
        }
        lane.glow(on * 0.7)
      })

      // K and V come out of the lanes. The shelf holds them, the queries leave.
      // Step 4 plays both passes again, so the shelf empties and fills once more.
      const emptied = 1 - k(3, 0, 0, 0.12)
      const refill = [k(3, 0, 0.5, 0.82), k(3, 1, 0.5, 0.82)]
      const shown = k.step === 3 ? refill.map((u) => (emptied > 0 ? emptied : Math.min(1, u * 8))) : [k(1, 1, 0.1, 0.22), k(1, 3, 0.4, 0.5)]
      const fall = k.step === 3 ? refill.map((u) => (emptied > 0 ? 1 : u)) : [k(1, 1, 0.35, 0.85), k(1, 3, 0.55, 0.9)]
      const thrown = [k(1, 2, 0.25, 0.7), k(1, 4, 0.68, 0.76)]
      X.slice(0, 4).forEach((x, i) => {
        const late = i === 3 ? 1 : 0
        const u = late ? fall[1] : stagger(fall[0], i, 3, 0.7)
        const hop = 4 * u * (1 - u)
        ;[keys[i], vals[i]].forEach((item, j) =>
          item
            .place(mix(x + 0.6 * j, x + (j ? 0.45 : -0.45), u), mix(Y.window, -1.87, u), mix(1.3, 0.55, u) + 0.5 * hop)
            .size(mix(0.65, 1, u))
            .fade(shown[late] * (k.step === 3 ? keep : 1)),
        )
        if (k.step === 3) return queries[i].fade(0)
        const gone = thrown[late]
        queries[i].fade(shown[late] * (1 - gone)).move(0, late ? 0 : 0.9 * gone, 0.6 * gone).size(1 - 0.5 * gone)
        if (k.step === 1 && k.beat > 0) lanes[i].dim(shown[late] * (1 - (late ? k(1, 4, 0.68, 0.76) : k(1, 2, 0.6, 0.8))) * 0.8)
      })
      redone.fade(k(1, 0, 0.6, 0.72) * (1 - k(1, 1, 0, 0.1)))

      // The query of "Yes" reads the four compartments.
      if (k.on(1, 4)) {
        const reach = k(1, 4, 0.08, 0.18) * (1 - k(1, 4, 0.5, 0.58))
        // It stops at each key.
        const along = [0.2, 0.3, 0.4].reduce((sum, from) => sum + k(1, 4, from, from + 0.07), 0)
        queries[3].place(mix(X[3] - 0.6, X[0] - 0.45 + 2.15 * along, reach), mix(Y.window, -1.02, reach), mix(1.3, 1.4, reach))
        keys.forEach((key, i) => key.glow(Math.max(0, 1 - 1.4 * Math.abs(along - i)) * reach))
        vals.forEach((value, i) => value.glow(bump(k.raw(1, 4, 0.52 + 0.02 * i, 0.72), 0.3)))
      }

      // The four values meet in the lane of "Yes".
      blend.forEach((drop, i) => {
        const u = k(1, 4, 0.56 + 0.02 * i, 0.74)
        drop.place(mix(X[i] + 0.45, X[3], u), mix(-1.87, Y.window, u), 1 + 2.4 * u * (1 - u)).fade(k.on(1, 4) && u > 0 && u < 1 ? 1 : 0)
      })

      // The predicted word travels to the end of the sentence.
      const leave = (i, step, beat, from, to, lead = 0.14) => {
        const u = k(step, beat, from, to)
        exits[i].draw(k(step, beat, from - lead, from)).fade(1 - k(step, beat, to, to + 0.06))
        cards[i + 3].place(exits[i].at(u)).size(mix(0.58, 1, clamp((u - 0.62) / 0.38))).fade(k(step, beat, from, from + 0.03))
      }
      exits.forEach((path) => path.fade(0))
      if (k.on(0, 2)) leave(0, 0, 2, 0.4, 0.84)
      else cards[3].fade(k.since(0, 3) ? 1 : 0)
      if (k.on(0, 3)) leave(1, 0, 3, 0.52, 0.88)
      else if (k.on(1, 4)) leave(1, 1, 4, 0.75, 0.9, 0.03)
      else cards[4].fade(k.step === 1 ? 1 - k(1, 0, 0, 0.1) : k.step > 1 ? 1 : 0)

      // What the beams say follows the pass on screen.
      const model = t('model', 'modèle')
      const count = (v) => `${model}${t(': ', ' : ')}${n(v)} ${v > 1 ? t('positions at once', 'positions à la fois') : 'position'}`
      const reads = (v) => t(`weights read once for ${n(v)} position${v > 1 ? 's' : ''}`, `poids lus une fois pour ${n(v)} position${v > 1 ? 's' : ''}`)
      if (k.on(0, 1) && k(0, 1, 0.5, 0.52)) beam.write(count(3))
      else if (k.on(0, 3) && k(0, 3, 0.4, 0.42)) beam.write(count(1))
      else if (k.on(1, 0) && k(1, 0, 0.45, 0.47)) beam.write(count(4))
      else if (k.on(1, 3) && k(1, 3, 0.4, 0.42)) beam.write(count(1))
      else if (k.on(3, 0) && k(3, 0, 0.2, 0.22)) beam.write(reads(3))
      else if (k.since(3, 1)) beam.write(reads(cached.target ? 1 : prompt + 1))
      else beam.write(model)
      // The name of the shelf arrives with its first content. In step 4 it counts what it holds.
      const held = !cached.target ? 0 : k.on(3, 0) ? (k(3, 0, 0.7, 0.72) ? prompt : 0) : k.on(3, 1) && !k(3, 1, 0.7, 0.72) ? prompt : stored
      const sum = held ? `${n(held)} × 256 = ${bytes(held * 256)}` : t('empty', 'vide')
      const filling = k.on(3, 0) && cached.target && !held && k(3, 0, 0.5, 0.52)
      rail.write(filling ? store : k.step === 3 ? `${store}${t(': ', ' : ')}${sum}` : k.step === 0 || k.on(1, 0) || !k(1, 1, 0.06, 0.08) ? '' : store)
      rail.tone(c.memory, k(1, 1, 0.3, 0.6) * 0.35)

      // Step 3: one compartment, enlarged.
      const open = k(2, 0, 0.02, 0.18) * (1 - k(3, 0, 0, 0.08))
      ;[plate, ...grids, ...heads, ...layers].forEach((item) => item.fade(open))
      layers[1].fade(open * k(2, 1, 0.4, 0.55))
      zoom.forEach((path) => path.draw(k(2, 0, 0.02, 0.18)).fade(open))
      const first = k(2, 0, 0.25, 0.75)
      const rest = k(2, 1, 0.15, 0.8)
      grids.forEach((cells, j) => {
        for (let i = 0; i < 64; i++) {
          const row = Math.floor(i / 8)
          const lit = row === 0 ? stagger(first, (i % 8) + 8 * j, 16, 0.5) : stagger(rest, row - 1, 7, 0.3)
          cells.set(i, { color: j ? c.value : c.memory, amount: lit, offset: [0, row > 3 ? -0.14 : 0.14, 0.12 * lit] })
        }
      })
      sums.forEach((label, i) => label.fade(open * [k(2, 0, 0.75, 0.88), k(2, 1, 0.78, 0.9), k(2, 2, 0.6, 0.76)][i]))
      const weighed = k(2, 2, 0.12, 0.55)
      tags.forEach((tag, i) => {
        const done = stagger(weighed, i, 5, 0.2)
        tag.fade(open).glow(0.5 * bump(done, 0.3))
        if (done > 0.5) tag.write(`${words[i]}${t(': ', ' : ')}${i < 4 ? '256 ' + t('B', 'o') : t('empty', 'vide')}`)
      })
      if (k.step === 2) {
        const weigh = k.beat === 2 ? k(2, 2, 0, 0.12) : 0
        ;[keys, vals, tags].forEach((list) => list.forEach((item, i) => item.dim(i ? 0.6 * (1 - weigh) * k(2, 0, 0, 0.15) : 0)))
      }

      // Step 4: time.
      const show = k(3, 0, 0.05, 0.15)
      // Without a cache, one decode step repeats the whole prefill and adds one position.
      const prefill = mix(W[0], 5.1, many)
      const lengths = [prefill, mix(prefill + 0.9, W[1], keep)]
      const start = [T0, T0 + prefill + 0.08]
      const ends = start.map((from, i) => from + lengths[i] * pass[i])
      axis.fade(show)
      scale.fade(show)
      spans.forEach((span, i) => {
        span.place((start[i] + ends[i]) / 2, Y.time, 0.35).fade(k(3, i, 0.18, 0.22))
        span.object.scale.x = Math.max((ends[i] - start[i]) / W[i], 0.001)
        if (i) span.tone(c.alert, 1 - keep)
        phases[i].place((start[i] + ends[i]) / 2, Y.time, 0.7).fade(k(3, i, 0.5, 0.6))
        marks[i].place(ends[i], Y.time + 0.62, 0.7).fade(k(3, i, 0.7, 0.8))
        const measure = k(3, 2, i ? 0.5 : 0.12, i ? 0.78 : 0.4)
        const middle = (start[i] + ends[i]) / 2
        brackets[i].place(middle, Y.time - 0.72, 0.4).draw(measure).fade(measure > 0 ? 1 : 0)
        brackets[i].object.scale.x = lengths[i] / W[i]
        delays[i].place(middle, Y.time - 0.8, 0.4).fade(k(3, 2, i ? 0.72 : 0.32, i ? 0.84 : 0.44))
        if (k.on(3, 2)) span.glow(bump(k.raw(3, 2, i ? 0.45 : 0.1, i ? 0.95 : 0.5), 0.3))
      })
      if (k.step === 3) {
        // "Yes" and "please" appear when their pass ends.
        cards[3].dim(0.8 * k(3, 0, 0, 0.1) * (1 - k(3, 0, 0.7, 0.8)))
        cards[4].dim(0.8 * k(3, 0, 0, 0.1) * (1 - k(3, 1, 0.7, 0.8)))
      }
      if (k.step === 0) [back, rail, ground, ...sides].forEach((item) => item.dim(0.8))
      if (long.target && k.step === 3) tags[1].write('× ' + n(2998)).fade(keep * shown[0])
      // Decode reads the three stored positions, then adds the fourth.
      if (k.on(3, 1)) [keys, vals].forEach((list) => list.slice(0, 3).forEach((item) => item.glow(0.8 * bump(k.raw(3, 1, 0.15, 0.6), 0.25))))
    },
  }
}

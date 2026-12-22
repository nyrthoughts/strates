// One draw, two settings. Weights 6, 3 and 1 become stretches of a ruler and a point at 0.72 picks the next word.
// The words already read stay in a KV cache, which two requests share up to their first different word.
export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, stagger, bump } = kit
  const cities = ['Paris', 'Lyon', 'Lille']
  const tints = [c.value, '#ffdcae', '#d2803a']
  const weights = [6, 3, 1]
  const tagged = (i, w) => cities[i] + t(': ', ' : ') + n(w, 0)
  const pct = (v) => n(v * 100, 1) + t('%', ' %')
  // The learner can sharpen the weights, keep every candidate, move the point, or change the shared beginning.
  const cold = kit.smooth(0)
  const whole = kit.smooth(0)
  const point = kit.smooth(0.72)
  const other = kit.smooth(0)

  // ---- The request, and the slot where the next word goes.
  const X = [-4.3, -2.15, 0, 2.15, 4.3]
  const start = [t('Rent', 'Louer'), t('a', 'un'), t('bike', 'vélo'), t('in', 'à')]
  const Y = { ask: 3.6, model: 2.72, base: -0.2, name: -0.5, edge: -1.05, strip: -1.78, note: -2.6, shelf: 5.6, twin: 7.95 }
  const tile = (x, y, text) => kit.block({ at: [x, y, 0.3], size: [1.95, 0.8, 0.5], color: c.base, face: 'front', text, textSize: 0.44 })
  const ask = start.map((text, i) => tile(X[i], Y.ask, text))
  const slot = kit.block({ at: [X[4], Y.ask, 0.3], size: [1.95, 0.8, 0.5], color: c.deep, face: 'front', text: '?', textSize: 0.44 })
  const model = kit.block({ at: [0, Y.model, 0.3], size: [10.55, 0.5, 0.7], color: c.weight, face: 'front', text: t('model', 'modèle'), textSize: 0.34 })

  // ---- Weights: one cube is worth 1. At T = 0.5 a column of 6 opens into a square of 6 by 6.
  const P = 0.42
  const CX = [-3.8, -1.05, 1.05]
  const stacks = weights.map((w, i) =>
    kit.cells({ at: [CX[i], Y.base + (w * P) / 2, 0.3], cols: w, rows: w, plane: 'wall', size: [0.37, 0.37, 0.37], gap: P - 0.37, color: tints[i] }),
  )
  const names = weights.map((w, i) =>
    kit.block({ at: [CX[i], Y.name, 0.3], size: [i ? 1.75 : 2.6, 0.5, 0.45], color: tints[i], face: 'front', text: tagged(i, w), textSize: 0.34 }),
  )
  const sum = kit.block({ at: [4.1, 1.25, 0.25], size: [2.4, 1.2, 0.4], color: c.deep, face: 'front', text: '6 + 3 + 1\n= 10', textSize: 0.42 })
  const cubes = kit.cells({ at: [0, 0, 0.3], cols: 10, rows: 1, size: [0.37, 0.37, 0.37], gap: 0.05, color: c.value })
  const greedy = kit.label({ at: [CX[0] + 0.4, 1.75, 0.7], anchor: 'left', color: tints[0], text: t('greedy: the largest', 'glouton : le plus grand') })

  // ---- The ruler from 0 to 1.
  const x0 = -4.1
  const W = 9.2
  const at = (u) => x0 + W * u
  const ruler = (y) => {
    const tray = kit.block({ at: [at(0.5), y, 0.1], size: [W + 0.16, 1.12, 0.3], color: c.deep })
    const cap = kit.block({ at: [x0 - 0.78, y, 0.25], size: [1.36, 0.94, 0.6], color: c.base, face: 'front', text: 'T = 1', textSize: 0.34 })
    const parts = cities.map((_, i) => kit.block({ at: [at(0.5), y, 0.35], size: [4, 0.94, 0.5], color: tints[i], radius: 0.05 }))
    const plates = cities.map((text, i) =>
      kit.block({ at: [at(0.5), y, 0.62], size: [i === 2 ? 0.84 : 1.3, 0.86, 0.02], color: tints[i], face: 'front', text, textSize: 0.34, radius: 0.005, shadow: false }),
    )
    // Only the text of a plate is drawn, so that a name slides along its stretch without a seam.
    plates.forEach((plate) => (plate.mesh.visible = false))
    const edges = [0, 1, 2, 3].map(() => kit.label({ at: [at(0), y + 0.7, 0.4], style: 'plain', size: 's', color: c.text, text: '0' }))
    const notes = [0, 1].map((i) => kit.label({ at: [at(i ? 0.83 : 0.33), y - 0.86, 0.5], color: tints[i], text: i ? '36 ÷ 46' : '3 ÷ 9' }))
    return { y, tray, cap, parts, plates, edges, notes, all: [tray, cap, parts, plates, edges, notes] }
  }
  const main = ruler(Y.strip)
  const Y2 = -4.35
  const second = ruler(Y2)
  const goal = kit.block({ at: [at(0.4), Y.note, 0.3], size: [W * 0.8, 0.44, 0.3], color: c.compute, face: 'front', text: t('top-p: cover at least 80%', 'top-p : couvrir au moins 80 %'), textSize: 0.3 })
  const rod = kit.path([[0, -0.3, 0.78], [0, Y2 - 0.5, 0.78]], { color: c.text, width: 0.04 })
  const mark = kit.token({ at: [at(0.72), -0.12, 0.8], color: c.text, text: n(0.72) })
  const drawn = kit.block({ at: [X[4], Y.ask, 0.4], size: [1.95, 0.8, 0.5], color: tints[1], face: 'front', text: 'Lyon', textSize: 0.44 })
  const dots = kit.cells({ at: [0, 0, 0.35], cols: 30, rows: 1, size: [0.2, 0.2, 0.2], gap: 0.02, color: c.text })
  const tries = Array.from({ length: 30 }, (_, i) => (0.1 + i * 0.6180339887) % 1)

  // ---- The KV cache: one compartment per word already read.
  const shelfBack = kit.block({ at: [-1.075, Y.shelf, 0.05], size: [8.6, 1.9, 0.1], color: c.deep })
  const bars = [
    kit.block({ at: [-1.075, Y.shelf - 0.95, 0.4], size: [8.6, 0.12, 0.8], color: c.memory }),
    kit.block({ at: [-1.075, Y.shelf + 1.14, 0.4], size: [8.6, 0.46, 0.8], color: c.memory, face: 'front', text: t('KV cache', 'cache KV'), textSize: 0.34 }),
  ]
  const walls = [-5.35, -3.225, -1.075, 1.075, 3.2].map((x) => kit.block({ at: [x, Y.shelf, 0.4], size: [0.1, 1.9, 0.8], color: c.memory }))
  const chip = (x, y, text, h) => kit.block({ at: [x, y, 0.5], size: [0.86, h, 0.42], color: text === 'K' ? c.memory : c.value, face: 'front', text, textSize: 0.5 })
  const pair = (x, y, h = 1.3) => [chip(x - 0.47, y, 'K', h), chip(x + 0.47, y, 'V', h)]
  const kept = start.map((_, i) => pair(X[i], Y.shelf))
  const box = (y) => kit.block({ at: [X[4], y, 0.05], size: [2.1, 0.92, 0.1], color: c.deep })
  const ownBoxes = [box(Y.shelf - 0.5), box(Y.shelf + 0.5)]
  const own = [pair(X[4], Y.shelf - 0.5, 0.74), pair(X[4], Y.shelf + 0.5, 0.74)]
  const query = kit.block({ at: [X[4], Y.shelf, 1.05], size: [0.8, 0.8, 0.3], color: c.compute, face: 'front', text: 'Q', textSize: 0.5 })
  const twin = [...start, 'Paris'].map((text, i) => tile(X[i], Y.twin, text))
  const reuse = start.map((_, i) => kit.path([[X[i], Y.shelf + 1.42, 0.6], [X[i], Y.twin - 0.42, 0.6]], { color: c.memory, width: 0.05, arrow: true }))
  const tally = kit.label({ at: [1.25, Y.ask - 0.62, 0.5], anchor: 'top', size: 'l', text: t('6 words computed instead of 10', '6 mots calculés au lieu de 10') })
  const differ = kit.label({ at: [X[4], Y.twin + 0.52, 0.5], anchor: 'bottom', size: 's', text: t('first difference', 'première différence') })
  // Who writes which row. The second name leaves its corner when the first word becomes the first difference.
  const people = [
    kit.label({ at: [X[0], Y.ask - 0.52, 0.5], anchor: 'top', size: 's', text: t('customer 1', 'client 1') }),
    kit.label({ at: [X[0], Y.twin + 0.52, 0.5], anchor: 'bottom', size: 's', text: t('customer 2', 'client 2') }),
  ]
  const nucleus = kit.block({ at: [4.24, Y.name, 0.3], size: [1.72, 0.5, 0.45], color: c.compute, face: 'front', text: t('top-p 80%', 'top-p 80 %'), textSize: 0.28 })

  // ---- The reference test: the same columns, computed again through the cache.
  const copies = weights.map((_, i) => kit.cells({ at: [CX[i] + 0.24, Y.base + 3 * P, 0.3], cols: 1, rows: 6, plane: 'wall', size: [0.37, 0.37, 0.37], gap: P - 0.37, color: c.memory }))
  const legend = [
    kit.block({ at: [4.1, 2.05, 0.25], size: [2.5, 0.56, 0.35], color: c.value, face: 'front', text: t('without cache', 'sans cache'), textSize: 0.32 }),
    kit.block({ at: [4.1, 0.1, 0.25], size: [2.5, 0.56, 0.35], color: c.memory, face: 'front', text: t('with cache', 'avec cache'), textSize: 0.32 }),
  ]
  const verdict = kit.block({ at: [4.1, 1.08, 0.25], size: [2.5, 0.78, 0.35], color: c.deep, face: 'front', text: t('= identical', '= identiques'), textSize: 0.42 })

  const read = { on: [ask, slot, model, names, main.tray, main.cap], yaw: -8, pitch: 7, pad: 0.03 }
  const decide = { on: [ask, slot, model, names, main.tray, main.cap, goal], yaw: -4, pitch: 7, pad: 0.03 }
  const store = { on: [ask, slot, shelfBack, bars, ownBoxes, tally], yaw: 7, pitch: 9, pad: 0.03 }
  const share = { on: [ask, slot, shelfBack, ownBoxes, twin, tally, differ, people], yaw: 7, pitch: 7, pad: 0.03 }
  const test = { on: [ask, slot, shelfBack, bars, stacks, names, legend], yaw: -7, pitch: 7, pad: 0.03 }
  const rain = { on: [names, main.tray, main.cap, [x0, -3.05, 0.3, at(1), 0.7, 0.4]], yaw: -6, pitch: 9, pad: 0.03 }
  const compare = { on: [names, mark, main.tray, main.cap, second.tray, second.cap, second.notes], yaw: -6, pitch: 6, pad: 0.03 }

  // Draws a ruler: the edges of the three stretches for weights raised to a power, with or without the last one.
  function lay(strip, { power, out = 0, closed = 0, landed = 1, u = 0.72, aside = 1, y = strip.y, z = 0, seen = 1, formula = 0 }) {
    const v = weights.map((w) => w ** power)
    const full = v[0] + v[1] + v[2]
    const total = v[0] + v[1] + v[2] * (1 - closed)
    const b = [0, v[0] / total, (v[0] + v[1]) / total, 1]
    const gone = 1 - out
    strip.parts.forEach((part, i) => {
      const from = Math.min(b[i], landed)
      const to = i === 2 ? from + Math.max(0, Math.min(v[2] / full, landed - from)) : Math.min(b[i + 1], landed)
      const wide = Math.max(0, to - from)
      const drop = i === 2 ? out : 0
      part.object.scale.x = Math.max(0.0001, (wide * W - 0.05) / 4)
      part.object.position.set(at((from + to) / 2), y - 1.1 * drop, 0.35 + z)
      const show = seen * (wide * W > 0.08 ? 1 : 0) * (i === 2 ? gone : 1)
      part.fade(show)
      // The name avoids the point, so it stays readable when the rod crosses the ruler.
      const left = i === 1 ? Math.max(from, Math.min(u, to)) : from
      const right = i === 0 ? Math.min(to, Math.max(u, from)) : to
      const centre = mix((from + to) / 2, (left + right) / 2, right - left > 0.1 ? aside : 0)
      const room = i === 2 ? wide * W > 0.86 : wide * W > 1.35
      strip.plates[i].object.position.set(at(centre), y - 1.1 * drop, 0.62 + z)
      strip.plates[i].write(`${cities[i]}\n${pct((b[i + 1] - b[i]) * (i === 2 ? (v[2] / full) / Math.max(1e-6, 1 - b[2]) : 1))}`).fade(show * (room && landed >= b[i + 1] - 0.001 ? 1 : 0))
    })
    for (const block of [strip.tray, strip.cap]) {
      block.object.position.y = y
      block.object.position.z += z
    }
    strip.tray.fade(seen)
    strip.cap.fade(seen).write(`T = ${n(1 / power, 2)}`)
    const marks = [0, b[1], b[2], 1]
    strip.edges.forEach((label, i) => {
      const hidden = i === 2 && (closed > 0.98 || b[2] > 0.95) ? 0 : 1
      label.write(n(marks[i], 2)).place(at(marks[i]), y + 0.7, 0.4).fade(seen * hidden * (landed >= marks[i] - 0.001 ? 1 : 0))
    })
    strip.notes.forEach((label, i) => {
      const top = n(Math.round(v[i]))
      label.write(`${top} ÷ ${n(Math.round(total))}`).place(at((b[i] + b[i + 1]) / 2), y - 0.86, 0.5).fade(seen * formula)
    })
    return { v, b, total }
  }
  const pick = (u, b, closed) => (u < b[1] ? 0 : u < b[2] || closed > 0.5 ? 1 : 2)

  return {
    steps: [
      {
        title: t('One calculation, then one choice', 'Un calcul, puis un choix'),
        beats: [
          {
            shot: read,
            say: t(
              'The model reads the start of the request. It gives a **weight** to each possible next word: 6, 3 and 1.',
              'Le modèle lit le début de la demande. Il donne un **poids** à chaque suite possible : 6, 3 et 1.',
            ),
          },
          {
            say: t(
              'Lay the 10 cubes on a ruler from 0 to 1. Each word covers its share: **60%, 30% and 10%**.',
              'On pose les 10 cubes sur une règle de 0 à 1. Chaque mot couvre sa part : **60 %, 30 % et 10 %**.',
            ),
          },
          {
            say: t(
              'Always taking the largest weight is **greedy** decoding. Another way is to draw a random point between 0 and 1.',
              'Prendre toujours le plus grand poids, c’est le choix **glouton**. On peut aussi tirer un point au hasard entre 0 et 1.',
            ),
          },
          {
            say: t(
              'The point lands on 0.72, between 0.6 and 0.9. The drawn word is **Lyon**, and it joins the sentence.',
              'Le point tombe à 0,72, entre 0,6 et 0,9. Le mot tiré est **Lyon**, et il rejoint la phrase.',
            ),
          },
        ],
      },
      {
        title: t('Two settings: temperature and top-p', 'Deux réglages : température et top-p'),
        beats: [
          {
            shot: decide,
            say: t(
              'At **temperature** T = 0.5, each weight is squared. The column of 6 opens into a square of 36 cubes.',
              'À la **température** T = 0,5, chaque poids est mis au carré. La colonne de 6 devient un carré de 36 cubes.',
            ),
          },
          {
            say: t(
              'Paris now covers 36 ÷ 46 = 78.3% of the ruler. The point is still at 0.72, but it picks **Paris**.',
              'Paris couvre maintenant 36 ÷ 46 = 78,3 % de la règle. Le point est toujours à 0,72, mais il désigne **Paris**.',
            ),
          },
          {
            say: t(
              'Back to T = 1. **Top-p** keeps the smallest group that reaches 80%: Paris covers 60%, with Lyon 90%. Lille leaves.',
              'Retour à T = 1. **Top-p** garde le plus petit groupe qui atteint 80 % : Paris fait 60 %, avec Lyon 90 %. Lille sort.',
            ),
          },
          {
            say: t(
              'The two survivors share the whole ruler: 6 ÷ 9 and 3 ÷ 9. The point at 0.72 picks **Lyon** again.',
              'Les deux restants se partagent toute la règle : 6 ÷ 9 et 3 ÷ 9. Le point 0,72 désigne à nouveau **Lyon**.',
            ),
          },
        ],
      },
      {
        title: t('Reuse the shared beginning', 'Réutiliser le début commun'),
        beats: [
          {
            shot: store,
            say: t(
              'Reading a word produces two results, a key K and a value V. The model stores them in its **KV cache**.',
              'Lire un mot produit deux résultats, une clé K et une valeur V. Le modèle les range dans son **cache KV**.',
            ),
          },
          {
            say: t(
              'Lyon arrives. **Only this word is computed**: its query Q visits the 4 stored places, then it adds its own.',
              'Lyon arrive. **Seul ce mot est calculé** : sa requête Q consulte les 4 cases rangées, puis il ajoute la sienne.',
            ),
          },
          {
            shot: share,
            say: t(
              'Another customer writes the same words in the same order. The 4 stored places are **reused as they are**.',
              'Un autre client écrit les mêmes mots, dans le même ordre. Les 4 cases rangées resservent **telles quelles**.',
            ),
          },
          {
            say: t(
              'Paris is the first difference. From there, computing starts again: **6 words computed** instead of 10.',
              'Paris est la première différence. À partir de là, il faut calculer : **6 mots calculés** au lieu de 10.',
            ),
          },
        ],
      },
      {
        title: t('Test the calculation, then the draw', 'Tester le calcul, puis le tirage'),
        beats: [
          {
            shot: test,
            say: t(
              'To check the cache, impose the same words with and without it. The weights must be **identical**.',
              'Pour vérifier le cache, on impose les mêmes mots avec et sans lui. Les poids doivent être **identiques**.',
            ),
          },
          {
            say: t(
              'Here the cache is shifted by one word. The weights differ **before any draw**: the calculation is wrong.',
              'Ici, le cache est décalé d’un mot. Les poids diffèrent **avant tout tirage** : c’est le calcul qui est faux.',
            ),
          },
          {
            shot: rain,
            say: t(
              'The draw has its own test, over many points. Of these 30, **20 fall on Paris**: the expected 66.7%.',
              'Le tirage se teste à part, sur beaucoup de points. Sur ces 30, **20 tombent sur Paris** : les 66,7 % attendus.',
            ),
          },
          {
            shot: compare,
            say: t(
              'Same weights, same point 0.72. At T = 1 it picks **Lyon**. At T = 0.5 the edge moves to 0.8 and it picks **Paris**.',
              'Mêmes poids, même point 0,72. À T = 1, il désigne **Lyon**. À T = 0,5, la limite passe à 0,8 et il désigne **Paris**.',
            ),
          },
        ],
      },
    ],
    explore: [1, 3, 1],
    hint: t(
      'Lower the temperature and predict the word at the same point. Then change the first word: what remains of the cache?',
      'Baisse la température et prédis le mot au même point. Change ensuite le premier mot : que reste-t-il du cache ?',
    ),
    buttons: [
      {
        label: t('Temperature 0.5', 'Température 0,5'),
        on: () => cold.target === 1,
        run() {
          kit.goto(1, 3)
          cold.to(cold.target ? 0 : 1)
          kit.say(verdictText())
        },
      },
      {
        label: t('Keep all three words', 'Garder les trois mots'),
        on: () => whole.target === 1,
        run() {
          kit.goto(1, 3)
          whole.to(whole.target ? 0 : 1)
          kit.say(verdictText())
        },
      },
      {
        label: t('Move the point to 0.95', 'Déplacer le point à 0,95'),
        on: () => point.target === 0.95,
        run() {
          kit.goto(1, 3)
          point.to(point.target === 0.95 ? 0.72 : 0.95)
          kit.say(verdictText())
        },
      },
      {
        label: t('Change the first word', 'Changer le premier mot'),
        on: () => other.target === 1,
        run() {
          kit.goto(2, 3)
          other.to(other.target ? 0 : 1)
          kit.say(
            other.target
              ? t(
                  'The first difference is now word 1. Every later word depends on it, so all 10 words are computed.',
                  'La première différence est maintenant le mot 1. Tous les suivants en dépendent : les 10 mots sont calculés.',
                )
              : t('The first 4 words match again, so 4 calculations are saved.', 'Les 4 premiers mots sont à nouveau identiques : 4 calculs sont évités.'),
          )
        },
      },
    ],
    reset() {
      cold.set(0)
      whole.set(0)
      point.set(0.72)
      other.set(0)
    },
    update(k) {
      const free = k.step < 2
      // ---- Weights, temperature and top-p.
      // Temperature acts on the weights first. The ruler follows in the next sentence.
      const cooled = 1 - k(1, 2, 0.04, 0.22)
      const heat = Math.max(free ? cold.value : 0, k(1, 0, 0.3, 0.78) * cooled)
      const power = 1 + Math.max(free ? cold.value : 0, k(1, 1, 0.2, 0.62) * cooled)
      const stale = 0.75 * k(1, 0, 0.25, 0.4) * (1 - k(1, 1, 0.08, 0.2))
      const keepAll = free ? whole.value : 0
      const out = k(1, 2, 0.66, 0.86) * (1 - keepAll)
      const closed = k(1, 3, 0.15, 0.5) * (1 - keepAll)
      const scan = mix(mix(0.12, 0.93, k(0, 2, 0.62, 0.95)), 0.72, k(0, 3, 0.05, 0.25))
      const u = k.since(1) ? (free ? point.value : 0.72) : scan
      const grown = k(0, 0, 0.3, 0.85)
      const landed = k.raw(0, 1, 0.12, 0.88) * 10
      const decision = k.step === 2 ? 0 : 1
      const below = k.step < 2 ? 1 : k.step === 2 ? 1 - k(2, 0, 0, 0.12) : k(3, 0, 0, 0.15)
      const late = k(3, 2, 0, 0.14)

      const pinned = k(0, 3, 0.22, 0.34)
      const settled = k.since(1) ? 1 : k(0, 3, 0.36, 0.46)
      const strip1 = lay(main, {
        power,
        out,
        closed,
        landed: k.since(0, 2) ? 1 : Math.floor(landed + 1e-6) / 10,
        u,
        aside: k.since(1) ? 1 : k(0, 3, 0.2, 0.36),
        seen: k.step === 2 ? below : k.step === 3 ? late : k(0, 1, 0, 0.1) || 0.0001,
        formula: k.step === 1 ? Math.max(k(1, 1, 0.62, 0.74) * (1 - k(1, 2, 0, 0.08)), k(1, 3, 0.5, 0.62)) : k.step === 3 ? k(3, 3, 0, 0.12) : 0,
      })
      const chosen = pick(u, strip1.b, closed)
      main.tray.fade(k.step < 2 ? 1 : k.step === 2 ? below : late)
      main.cap.fade(k.step < 2 ? 1 : k.step === 2 ? below : late).write(`T = ${n(1 / (1 + heat), 2)}`).tone(c.value, 0.9 * heat).glow(bump(k.raw(1, 0, 0.08, 0.5), 0.25))
      const settledAgain = 1 - k(1, 2, 0, 0.08) + k(1, 3, 0.5, 0.65)
      const lit = k.step === 3 ? k(3, 3, 0.76, 0.9) : k.step === 2 ? 0 : k.step === 1 ? settledAgain * (1 - stale) : settled
      const show = (strip, winner, amount) =>
        strip.parts.forEach((part, i) => {
          const back = i === winner ? 0 : 0.6 * amount
          part.glow(i === winner ? 0.35 * amount : 0).dim(Math.max(back, stale))
          strip.plates[i].dim(Math.max(back, stale))
        })
      show(main, chosen, lit)

      stacks.forEach((stack, i) => {
        const w = weights[i]
        const half = (w - 1) / 2
        const rise = stagger(grown, i, 3, 0.4) * w
        const beside = k.step === 3 ? k(3, 0, 0.2, 0.35) * 0.24 : 0
        for (let j = 0; j < w * w; j++) {
          const col = j % w
          const up = w - 1 - Math.floor(j / w)
          const mid = col === Math.floor(half)
          const spread = clamp(heat * 1.0)
          stack.set(j, {
            offset: [-(col - half) * P * (1 - spread) - beside, 0, 0],
            scale: mid ? clamp(rise - up) : spread > 0.02 ? Math.min(1, spread * 1.6) : 0,
          })
        }
        stack.fade(below * (1 - late))
        names[i].write(rise < 0.5 ? cities[i] : tagged(i, w ** (1 + heat))).fade(k.step < 2 ? 1 : below)
        if (i === 2) {
          const away = k.step === 3 ? late : out
          names[i].dim(0.8 * away)
          stack.dim(0.8 * away)
        }
      })
      // Its work is over in step 2: only the weights, the ruler and the chosen word stay bright.
      const quiet = k.step === 1 ? 0.55 * k(1, 0, 0, 0.12) : 0
      model.fade(below * (1 - late)).glow(bump(k.raw(0, 0, 0.1, 0.6), 0.3)).dim(quiet)
      ask.forEach((block, i) => block.glow(0.6 * bump(clamp(k.raw(0, 0, 0.02, 0.4) * 1.6 - i * 0.15), 0.3)).dim(quiet))
      const v = weights.map((w) => Math.round(w ** (1 + heat)))
      const totals = v.map((x) => n(x, 0))
      sum
        .write(closed > 0.5 ? `${totals[0]} + ${totals[1]}\n= ${n(v[0] + v[1], 0)}` : `${totals.join(' + ')}\n= ${n(v[0] + v[1] + v[2], 0)}`)
        .fade(k.step < 2 ? k(0, 0, 0.85, 0.95) : k.step === 2 ? below : 0)

      // The cubes fly down one by one. The ruler grows when each of them lands.
      cubes.fade(k.on(0, 1) ? 1 : 0)
      let order = 0
      weights.forEach((w, i) => {
        for (let j = 0; j < w; j++, order++) {
          const fly = clamp(landed - order + 1)
          const home = cubes.home(order)
          const from = [CX[i], Y.base + (j + 0.5) * P, 0.32]
          const to = [at((order + 0.5) / 10), Y.strip, 0.5]
          const e = fly * fly * (3 - 2 * fly)
          cubes.set(order, {
            color: tints[i],
            scale: fly > 0 && fly < 1 ? 1 : 0,
            offset: [mix(from[0], to[0], e) - home.x, mix(from[1], to[1], e) - home.y, mix(from[2], to[2], e) + 1.2 * 4 * e * (1 - e) * 0.6 - home.z],
          })
        }
      })
      const largest = bump(k.raw(0, 2, 0.08, 0.62), 0.12)
      greedy.fade(largest)
      // A strong glow would give Paris the pale colour of Lyon, so the two others step back instead.
      stacks[0].glow(0.25 * largest)
      if (k.on(0, 2)) [stacks[1], stacks[2], names[1], names[2]].forEach((item) => item.dim(0.7 * largest))

      // ---- The random point. It stops at the edge of Lille, too narrow to be crossed without hiding its name.
      const seenPoint = k.step === 0 ? k(0, 2, 0.56, 0.62) : k.step === 1 ? 1 : k.step === 2 ? 0 : k(3, 3, 0, 0.1)
      const reach = (from) => (-0.3 - from) / (-0.3 - (Y2 - 0.5))
      const short = reach(Y.strip + 0.62)
      const crossing = reach(Y.strip - 0.47)
      const deep = k.step === 3 ? k(3, 3, 0.6, 0.76) : 0
      rod.move(at(u), 0, 0).fade(seenPoint).draw(mix(mix(short, crossing, k.step === 0 ? pinned : chosen === 2 ? 0 : 1), 1, deep))
      mark.place(at(u), -0.12, 0.8).write(n(u, 2)).fade(seenPoint)

      // The drawn word joins the sentence.
      const go = k(0, 3, 0.55, 0.82)
      const arrived = k.since(1) || k(0, 3, 0.8, 0.82) > 0.5
      drawn
        .place(mix(at(0.8), X[4], go), mix(Y.strip, Y.ask, go), mix(0.9, 0.45, go) + 1.2 * go * (1 - go))
        .fade(k.on(0, 3) && !arrived ? k(0, 3, 0.5, 0.55) : 0)
      // The flying word crosses the 0.9 mark: hide it for that moment.
      if (k.on(0, 3)) main.edges[2].fade(1 - bump(k.raw(0, 3, 0.46, 0.8), 0.15))
      const word = k.step >= 2 ? 1 : chosen
      slot.write(arrived && k.step < 3 ? cities[word] : '?').tone(tints[word], arrived && k.step < 2 ? 1 : 0)
      goal.fade(k.on(1, 2) ? k(1, 2, 0.26, 0.36) : k.on(1, 3) ? 1 - k(1, 3, 0, 0.1) : 0).stretch(1)

      // ---- The cache, shared by two requests.
      const upper = k.step === 2 ? 1 : k.step === 3 ? 1 - late : 0
      const shift = k(3, 1, 0.2, 0.45) * upper
      ;[shelfBack, ...bars, ...walls].forEach((item) => item.fade(upper))
      const put = k(2, 0, 0.3, 0.85)
      kept.forEach((chips, i) => {
        const rise = stagger(put, i, 4, 0.6)
        chips.forEach((block, j) =>
          block
            .move((1 - rise) * (j ? -0.23 : 0.23) + 2.15 * shift, (Y.ask + 0.3 - Y.shelf) * (1 - rise), 0.35 * (1 - rise))
            .size(mix(0.45, 1, rise))
            .fade(upper * (rise > 0.02 ? 1 : 0))
            .tone(c.alert, 0.75 * shift),
        )
      })
      const reading = k(2, 1, 0.08, 0.2)
      const trip = k(2, 1, 0.22, 0.6)
      const back = k(2, 1, 0.6, 0.7)
      const qx = mix(mix(X[4], X[0], trip), X[4], back)
      query.place(qx, mix(Y.ask + 0.1, Y.shelf, k(2, 1, 0.12, 0.22)) - 2 * k(2, 1, 0.7, 0.78), 1.05).fade(k(2, 1, 0.1, 0.14) * (1 - k(2, 1, 0.7, 0.76)))
      kept.forEach((chips, i) => {
        const close = k.on(2, 1) ? clamp(1 - Math.abs(qx - X[i]) / 1.4) * (1 - back) * reading : 0
        const used = k.on(2, 2) ? bump(clamp((k.raw(2, 2, 0.4, 1) * 1.5 - i * 0.12) / 1), 0.25) : 0
        chips.forEach((block) => block.glow(Math.max(close, used * 0.7)))
      })
      const grow = [k(2, 1, 0.76, 0.92), k(2, 3, 0.45, 0.68)]
      own.forEach((chips, i) => {
        const from = (i ? Y.twin - 0.4 : Y.ask + 0.3) - (Y.shelf + (i ? 0.5 : -0.5))
        chips.forEach((block, j) => block.move((1 - grow[i]) * (j ? -0.22 : 0.22), from * (1 - grow[i]), 0.35 * (1 - grow[i])).size(mix(0.45, 1, grow[i])).fade((k.step === 2 ? 1 : 0) * (grow[i] > 0.02 ? 1 : 0)))
        ownBoxes[i].fade((k.step === 2 ? 1 : 0) * (i ? k(2, 3, 0.1, 0.25) : k(2, 1, 0, 0.12)))
      })
      const wrong = k.step === 2 ? other.value : 0
      if (k.step === 2) ask.forEach((block, i) => block.tone(c.compute, stagger(k(2, 0, 0.12, 0.6), i, 4, 0.7)))
      // While Lyon is computed, the four words already in the cache rest. They light up again for the final count.
      if (k.step === 2) ask.forEach((block) => block.dim(0.65 * k(2, 1, 0.04, 0.18) * (1 - k(2, 3, 0.6, 0.74))))
      if (k.step === 2) slot.tone(c.compute, k(2, 1, 0.05, 0.18)).dim(1 - k(2, 1, 0, 0.12))
      twin.forEach((block, i) => {
        const shown = stagger(k(2, 2, 0.05, 0.4), Math.min(i, 3), 4, 0.6)
        if (i === 0 && wrong > 0.5) block.write(t('Book', 'Réserver'))
        if (i < 4) block.fade(k.step === 2 ? shown : 0).tone(wrong > 0.5 ? c.compute : c.memory, stagger(k(2, 2, 0.45, 0.85), i, 4, 0.6))
        else block.fade(k.step === 2 ? k(2, 3, 0.05, 0.15) : 0).tone(c.compute, k(2, 3, 0.22, 0.4))
      })
      reuse.forEach((path, i) => path.draw(stagger(k(2, 2, 0.4, 0.8), i, 4, 0.6)).fade((k.step === 2 ? k(2, 2, 0.38, 0.42) : 0) * (1 - wrong)))
      tally
        .write(
          k.on(2, 1)
            ? [[t('1 word computed', '1 mot calculé'), c.compute], t(' instead of 5', ' au lieu de 5')]
            : wrong > 0.5
              ? [[t('10 words computed', '10 mots calculés'), c.compute], t(' out of 10', ' sur 10')]
              : [[t('6 words computed', '6 mots calculés'), c.compute], t(' instead of 10', ' au lieu de 10')],
        )
        .fade(k.on(2, 1) ? k(2, 1, 0.82, 0.92) : k.step === 2 ? k(2, 3, 0.72, 0.85) : 0)
      differ.place(wrong > 0.5 ? X[0] + 1.1 : X[4], Y.twin + 0.52, 0.5).fade(k.step === 2 ? k(2, 3, 0.15, 0.28) : 0)

      const named = k.step === 2 ? k(2, 2, 0.05, 0.2) : 0
      people[0].fade(named)
      people[1].place(X[wrong > 0.5 ? 4 : 0], Y.twin + 0.52, 0.5).fade(named)

      // ---- With and without the cache.
      const testing = k.step === 3 ? 1 - late : 0
      const again = k(3, 0, 0.35, 0.75)
      const wrongWeights = [2, 5, 3]
      const shown = [0, 1, 2].map((i) => mix(weights[i] * stagger(again, i, 3, 0.4), wrongWeights[i], k(3, 1, 0.45, 0.75)))
      copies.forEach((stack, i) => {
        for (let j = 0; j < 6; j++) stack.set(j, { scale: clamp(shown[i] - (5 - j)) })
        stack.fade(testing)
      })
      legend[0].fade(testing * k(3, 0, 0.05, 0.2))
      legend[1].fade(testing * k(3, 0, 0.32, 0.42))
      const differs = k(3, 1, 0.6, 0.7) > 0.5
      verdict
        .write(differs ? t('≠ different', '≠ différents') : t('= identical', '= identiques'), differs ? c.alert : c.compute)
        .fade(testing * k(3, 0, 0.8, 0.9) * (k.on(3, 1) ? 1 - bump(k.raw(3, 1, 0.42, 0.68), 0.3) : 1))
      if (k.step === 3) [...ask, slot].forEach((block) => block.fade(1 - late))
      nucleus.fade(k.step === 3 ? k(3, 2, 0.05, 0.18) : 0)

      // ---- Many draws, then the same point on two rulers.
      const poured = k.raw(3, 2, 0.2, 0.78)
      const leave = k(3, 3, 0, 0.1)
      dots.fade(k.step === 3 && k.beat >= 2 ? 1 - leave : 0)
      tries.forEach((v, i) => {
        const fall = clamp(poured * 6 - (i / 29) * 5)
        const home = dots.home(i)
        const e = fall * fall
        dots.set(i, { offset: [at(v) - home.x, mix(0.75, Y.strip + 0.57, e) - home.y, 0.15], scale: fall > 0 ? 1 : 0 })
      })
      if (k.on(3, 2)) {
        const done = k(3, 2, 0.8, 0.88)
        main.notes[0].write(t('20 points out of 30\n= 66.7%', '20 points sur 30\n= 66,7 %')).place(at(1 / 3), Y.strip - 1.02, 0.5).fade(done)
        main.notes[1].write(t('10 out of 30\n= 33.3%', '10 sur 30\n= 33,3 %')).place(at(5 / 6), Y.strip - 1.02, 0.5).fade(done)
        main.edges.forEach((label) => label.fade(0))
      }
      const slide = k(3, 3, 0.1, 0.45)
      const open = k(3, 3, 0.45, 0.62)
      // The copy slides out from behind the first ruler.
      const strip2 = lay(second, { power: 1 + open, out: 1, closed: 1, y: mix(Y.strip, Y2, slide), z: -0.4 * (1 - slide), seen: slide > 0 ? 1 : 0, formula: k(3, 3, 0.58, 0.68) })
      second.cap.tone(c.value, 0.9 * open)
      if (k.step === 3) show(second, pick(0.72, strip2.b, 1), lit)
    },
  }

  // What the ruler says for the learner's settings.
  function verdictText() {
    const v = weights.map((w) => w ** (1 + cold.target))
    const kept = whole.target ? 3 : 2
    const total = v.slice(0, kept).reduce((a, b) => a + b)
    const edges = [v[0] / total, (v[0] + v[1]) / total]
    const i = point.target < edges[0] ? 0 : point.target < edges[1] || kept === 2 ? 1 : 2
    const from = i ? edges[i - 1] : 0
    const to = i === 2 || (i === 1 && kept === 2) ? 1 : edges[i]
    const lille = pct(v[2] / (v[0] + v[1] + v[2]))
    const why = whole.target
      ? t(`Without top-p, Lille keeps ${lille}.`, `Sans top-p, Lille garde ${lille}.`)
      : cold.target
        ? t('Paris alone makes 78.3%, below 80%: top-p keeps Lyon too.', 'Paris seul fait 78,3 %, moins de 80 % : top-p garde aussi Lyon.')
        : t('Top-p removes Lille.', 'Top-p écarte Lille.')
    return t(
      `${why} ${cities[i]} covers the ruler from ${n(from)} to ${n(to)}: the point at ${n(point.target)} picks ${cities[i]}.`,
      `${why} ${cities[i]} couvre la règle de ${n(from)} à ${n(to)} : le point ${n(point.target)} désigne ${cities[i]}.`,
    )
  }
}

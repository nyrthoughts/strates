// To write one token, the GPU rereads all its weights. Purple cubes cross the belt, and the time they take is laid out
// in front as a purple bar, with the word it pays for. Speed is bandwidth divided by the bytes that cross.
export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, ease, stagger, bump } = kit
  const GB = t(' GB', ' Go')
  const BAND = 3350
  const CUBE = 5
  // Milliseconds needed to read this many GB.
  const read = (gb) => (gb / BAND) * 1000
  const STEP = read(35)
  // 2 operations for each of the 70 billion weights, on an H100 that does 990 TFLOP/s.
  const WORK = (140e9 / 990e12) * 1000
  const MEASURED = [STEP, read(5), 14 - read(40)]

  // What the learner can change: the size of the model in memory, and how many people share one pass.
  const modes = {
    int4: { gb: 35, bits: 4, people: 1 },
    fp8: { gb: 70, bits: 8, people: 1 },
    bf16: { gb: 140, bits: 16, people: 1 },
    four: { gb: 35, bits: 4, people: 4 },
  }
  let mode = 'int4'

  // ---- The machine: a crate of memory, a belt, a GPU -----------------------------------------------------------------
  const Z = -3.85
  kit.floor({ w: 40, d: 40, y: -0.02, at: [0, 0] })
  const tray = kit.block({ at: [-3.85, 0.09, Z], size: [3.7, 0.18, 3.7], color: '#2f6b9c' })
  const rims = [
    [[-3.85, 0.3, Z - 1.79], [3.7, 0.6, 0.12]],
    [[-3.85, 0.3, Z + 1.79], [3.7, 0.6, 0.12]],
    [[-5.64, 0.3, Z], [0.12, 0.6, 3.7]],
    [[-2.06, 0.3, Z], [0.12, 0.6, 3.7]],
  ].map(([at, size]) => kit.block({ at, size, color: '#4488bd', radius: 0.04 }))
  const wells = kit.cells({ at: [-3.85, 0.19, Z], cols: 4, rows: 4, size: [0.72, 0.03, 0.72], gap: 0.13, color: c.deep, shadow: false })
  const cubes = kit.cells({ at: [-3.85, 0.5, Z], cols: 4, rows: 4, layers: 2, size: [0.6, 0.56, 0.6], gap: 0.25, color: c.weight })
  const lid = kit.block({ at: [-3.85, 0.78, Z], size: [3.8, 0.34, 3.8], color: '#5a9fd6', text: t('HBM\nmemory', 'mémoire\nHBM'), textSize: 0.66 })
  const belt = kit.block({ at: [-0.25, 0.07, Z], size: [3.5, 0.14, 1.1], color: c.base })
  const arrow = kit.path([[-1.6, 0.16, Z], [1.2, 0.16, Z]], { color: '#5f87a3', width: 0.03, arrow: true })
  const board = kit.block({ at: [3.6, 0.07, Z], size: [4.2, 0.14, 3], color: '#3f6078' })
  const gpu = kit.block({ at: [3.6, 0.515, Z], size: [3.2, 0.75, 2.1], color: '#35bfa2', text: 'GPU', textSize: 0.85 })
  const copies = kit.cells({ cols: 16, rows: 1, size: [0.6, 0.56, 0.6], color: c.weight })

  // ---- What the GPU writes -------------------------------------------------------------------------------------------
  const X0 = -5.6
  const MS = 0.262
  const X = (ms) => X0 + ms * MS
  const words = t(['On', 'the', 'old', 'sofa'], ['Il', 'dort', 'au', 'soleil'])
  const LINE = { bar: 0, work: 0.56, word: 1.42, tick: 2.25, gap: 2.5, bar2: 3.6, word2: 4.65, tick2: 5.5 }
  const card = { at: [-3.35, 0.2, 0], size: [4.5, 0.36, 0.9], color: '#d5e4ec', text: t('Where is the cat?', 'Où est le chat ?'), textSize: 0.46 }
  const question = kit.block(card)
  const asked = kit.block(card)
  const slots = words.map((_, i) => kit.block({ at: [X(STEP * (i + 1)) - 1.07, 0.04, LINE.word], size: [2.14, 0.08, 0.88], color: '#0d2233', shadow: false }))
  const tile = (text) => kit.block({ at: [0, 0.23, 0], size: [2.02, 0.3, 0.78], color: c.value, text, textSize: 0.52 })
  const tokens = words.map(tile)
  const tokens2 = words.slice(0, 3).map(tile)
  // Tokens for the other three conversations, under the first one.
  const others = kit.cells({ cols: 4, rows: 3, size: [2.02, 0.2, 0.78], color: c.value })

  // ---- Time, in milliseconds -----------------------------------------------------------------------------------------
  const mat = kit.block({ at: [0, 0, (LINE.bar + LINE.word) / 2 + 0.05], size: [11.6, 0.03, 2.25], color: c.plate, shadow: false })
  const mat2 = kit.block({ at: [0, 0, (LINE.bar2 + LINE.word2) / 2 + 0.05], size: [11.6, 0.03, 2.05], color: c.plate, shadow: false })
  const gridOf = (z, depth) => kit.cells({ at: [X(20), 0.02, z], cols: 5, rows: 1, size: [0.03, 0.02, depth], gap: 10 * MS - 0.03, color: '#4f7690', shadow: false })
  const grid = gridOf(mat.rest.position.z, 2.25)
  const grid2 = gridOf(mat2.rest.position.z, 2.05)
  const ticks = [10, 20, 30, 40].map((ms) =>
    kit.label({ at: [X(ms), 0.02, LINE.tick], style: 'plain', size: 's', color: c.muted, text: n(ms) + ' ms' }),
  )
  const barOf = (ms, z, color, text) => kit.block({ at: [0, 0.22, z], size: [ms * MS - 0.05, 0.36, 0.74], color, text, textSize: 0.48, radius: 0.05 })
  const bars = words.map(() => barOf(STEP, LINE.bar, c.weight, ''))
  const tints = [c.weight, c.memory, c.alert]
  const bars2 = [0, 1, 2].map(() => MEASURED.map((ms, j) => barOf(ms, LINE.bar2, '#7d9bae', j ? undefined : '')))
  const whole2 = [0, 1, 2].map(() => barOf(14, LINE.bar2, '#7d9bae', ''))
  // Lay a bar from one instant to another. Its text keeps its proportions.
  const lay = (bar, from, to) => {
    const full = bar.dimensions[0]
    const length = Math.max((to - from) * MS - 0.05, 0.001)
    bar.place(X((from + to) / 2), bar.rest.position.y, bar.rest.position.z)
    bar.mesh.scale.x = length / full
    return bar.fade(to - from > 0.25 ? 1 : 0)
  }
  // The same 0.14 ms of arithmetic, laid end to end along one read.
  const TIMES = Math.round(STEP / WORK)
  const work = kit.cells({ at: [X((TIMES * WORK) / 2), 0.16, LINE.work], cols: TIMES, rows: 1, size: [WORK * MS * 0.72, 0.24, 0.26], gap: WORK * MS * 0.28, color: c.compute, shadow: false })
  const hand = kit.block({ at: [0, 0.5, (LINE.bar + LINE.word2) / 2], size: [0.06, 0.1, 5.9], color: c.text, shadow: false })

  // ---- Labels --------------------------------------------------------------------------------------------------------
  const long = t('70 billion × 4 bits ÷ 8 = 35 GB', '70 milliards × 4 bits ÷ 8 = 35 Go')
  const held = kit.label({ at: [-4.4, 0.7, Z - 2], anchor: 'bottom', text: t('in memory: 35 GB', 'en mémoire : 35 Go'), color: c.weight })
  const moved = kit.label({ at: [3.7, 0.9, Z - 1.4], anchor: 'bottom', text: `35 ÷ ${n(BAND)} s = ${n(STEP)} ms`, color: c.value })
  const room = kit.label({ at: [-6, 0.1, Z], anchor: 'right', style: 'plain', text: t('HBM\n80 GB', 'HBM\n80 Go'), color: c.memory })
  const unit = kit.label({ at: [-3.85, 0, Z + 1.95], anchor: 'top', style: 'plain', text: t('1 cube = 5 GB', '1 cube = 5 Go'), color: c.weight })
  const speed = kit.label({ at: [-0.25, 0.05, Z + 0.7], anchor: 'top', text: n(BAND) + t(' GB/s', ' Go/s'), color: c.memory })
  const top = kit.label({ at: [X0 - 0.15, 0.1, 0.75], anchor: 'right', text: t('ceiling\n', 'plafond\n') + `${n(BAND)} ÷ 35\n= ${n(BAND / 35, 1)}\ntokens/s` })
  const top2 = kit.label({ at: [X0 - 0.15, 0.1, 4.2], anchor: 'right', text: t('measured\n', 'mesure\n') + n(1000 / 14, 1) + '\ntokens/s' })
  const short = kit.label({ at: [X0 - 0.12, 0.16, LINE.work], anchor: 'right', color: c.compute, text: t('140 billion\noperations:\n', '140 milliards\nd’opérations :\n') + n(WORK) + ' ms' })
  const ratio = kit.label({ at: [X(STEP) + 0.12, 0.16, LINE.work], anchor: 'left', color: c.compute, text: '× 74' })
  const extra = kit.label({ at: [X(14 + STEP + MEASURED[1] / 2), 0.5, LINE.gap + 0.25], color: c.memory, text: `+ ${n(MEASURED[1])} ms`, to: [X(14 + STEP + MEASURED[1] / 2), 0.4, LINE.bar2] })
  const idle = kit.label({ at: [X(42 - MEASURED[2] / 2) - 0.2, 0.5, LINE.gap + 0.25], color: c.alert, text: `+ ${n(MEASURED[2])} ms`, to: [X(42 - MEASURED[2] / 2), 0.4, LINE.bar2] })
  const watch = kit.label({ at: [0, 0.4, LINE.gap], text: '42 ms' })

  // ---- Movements -----------------------------------------------------------------------------------------------------
  // A copy of cube i hops onto the belt and rides into the GPU. p goes from 0 to 1. The original stays in memory.
  const from = [-1.75, 0.44, Z]
  const into = [2.5, 0.44, Z]
  const carry = (i, p, color) => {
    if (p <= 0 || p >= 1) return
    const home = cubes.home(i)
    const rest = copies.home(i)
    const hop = clamp(p / 0.45)
    const a = ease(hop)
    const x = mix(mix(home.x, from[0], a), into[0], clamp((p - 0.45) / 0.55))
    const y = mix(home.y, from[1], a) + Math.sin(a * Math.PI) * 0.75
    copies.set(i, { scale: 1, offset: [x - rest.x, y - rest.y, mix(home.z, from[2], a) - rest.z], color: color ?? null })
    if (!color) cubes.set(i, { color: '#ffffff', amount: 0.55 * (1 - hop) })
  }
  // One pass over the memory. u goes from 0 to 1. Returns the number of cubes that have reached the GPU.
  const pass = (u, count, context) => {
    if (u <= 0 || u >= 1) return u >= 1 ? count : 0
    const flight = (0.4 * 7) / count
    let landed = 0
    for (let i = 0; i < count; i++) {
      const p = (u - ((1 - flight) * i) / (count - 1)) / flight
      if (p >= 1) landed++
      carry(i, p, i === context ? c.memory : undefined)
    }
    gpu.glow(0.55 * bump(u, 0.12))
    return landed
  }
  // A finished token leaves the GPU and lands at the end of its interval.
  const send = (item, end, z, k, level = 0) => {
    // It comes forward first, then slides along its own row, so it never hides the rest.
    const a = ease(k)
    const x = mix(3.6, X(end) - 1.07, ease((k - 0.3) / 0.7))
    item.place(x, mix(0.7, 0.23 + level, a) + Math.sin(a * Math.PI) * 0.7, mix(Z + 0.6, z, ease(k / 0.6))).size(mix(0.5, 1, a)).fade(k * 8)
  }

  const wide = { on: [[-5.75, 0, Z - 1.9, 5.75, 0.6, 2.1], held, moved, room], yaw: 0, pitch: 47, pad: 0.035 }
  const timed = { on: [[-5.75, 0, Z - 1.9, 5.75, 0.6, 2.6], held, moved, top], yaw: 0, pitch: 47, pad: 0.035 }
  const near = { on: [[X0 - 0.1, 0, -0.7, -2, 0.5, 1.9], short], yaw: 0, pitch: 46 }
  const all = { on: [[-5.75, 0, Z - 1.9, 5.75, 0.6, 6.25], held, moved, top, top2], yaw: 0, pitch: 47, pad: 0.03 }

  const buttons = [
    ['int4', t('INT4: 35 GB to read', 'INT4 : 35 Go à lire'), t(
      'Each token rereads 35\u00a0GB in 10.45\u00a0ms. The ceiling is 95.7\u00a0tokens per second.',
      'Chaque token relit 35\u00a0Go en 10,45\u00a0ms. Le plafond vaut 95,7\u00a0tokens par seconde.',
    )],
    ['fp8', t('FP8: 70 GB to read', 'FP8 : 70 Go à lire'), t(
      'Twice the bytes, twice the wait: 3,350 ÷ 70 = 47.9\u00a0tokens per second. In 42\u00a0ms, only two words arrive.',
      'Deux fois plus d’octets, deux fois plus d’attente\u00a0: 3\u00a0350 ÷ 70 = 47,9\u00a0tokens par seconde. En 42\u00a0ms, deux mots seulement.',
    )],
    ['bf16', t('BF16: 140 GB to read', 'BF16 : 140 Go à lire'), t(
      '140\u00a0GB do not fit in 80\u00a0GB. A speed computed for this case means nothing: the model cannot even load.',
      '140\u00a0Go ne tiennent pas dans 80\u00a0Go. Calculer une vitesse n’a aucun sens\u00a0: le modèle ne se charge même pas.',
    )],
    ['four', t('4 conversations together', '4 conversations ensemble'), t(
      'One pass serves 4 people: 383\u00a0tokens per second in total. Each still gets 95.7. Their context is not counted here.',
      'Une lecture sert 4 personnes\u00a0: 383\u00a0tokens par seconde au total. Chacune en reçoit toujours 95,7, sans compter leur contexte.',
    )],
  ]

  return {
    steps: [
      {
        title: t('What stays and what travels', 'Ce qui reste et ce qui voyage'),
        beats: [
          {
            shot: wide,
            say: t(
              'You ask a question. A trained model writes its answer one **token** at a time, here one word. This is inference.',
              'Tu poses une question. Un modèle déjà entraîné répond **token** par token, ici mot par mot. C’est l’inférence.',
            ),
          },
          {
            say: t(
              'First count: the space it takes. 70\u00a0billion weights of 4\u00a0bits make **35\u00a0GB**. They fit in the 80\u00a0GB of memory.',
              'Premier compte\u00a0: la place occupée. 70\u00a0milliards de poids sur 4\u00a0bits font **35\u00a0Go**. Ils tiennent dans les 80\u00a0Go.',
            ),
          },
          {
            say: t(
              'Second count: the bytes that move. To write one token, the GPU reads **all its weights**. 35\u00a0GB cross.',
              'Second compte\u00a0: les octets déplacés. Pour écrire un token, le GPU lit **tous ses poids**. 35\u00a0Go traversent.',
            ),
          },
          {
            say: t(
              'For the next token, it reads everything again. **70\u00a0GB** have moved, yet memory still holds 35\u00a0GB.',
              'Pour le token suivant, il relit tout. **70\u00a0Go** ont voyagé, mais la mémoire contient toujours 35\u00a0Go.',
            ),
          },
        ],
      },
      {
        title: t('Reading memory sets the pace', 'La lecture en mémoire fixe la cadence'),
        beats: [
          {
            shot: timed,
            say: t(
              'Memory delivers 3,350\u00a0GB/s. Reading 35\u00a0GB takes 35 ÷ 3,350\u00a0s, so at least **10.45\u00a0ms** per token.',
              'La mémoire débite 3\u00a0350\u00a0Go/s. Lire 35\u00a0Go prend 35 ÷ 3\u00a0350\u00a0s, donc au moins **10,45\u00a0ms** par token.',
            ),
          },
          {
            shot: near,
            say: t(
              'Meanwhile the GPU does 140\u00a0billion operations in about **0.14\u00a0ms**. That time fits 74\u00a0times into one read.',
              'Pendant ce temps, le GPU fait 140\u00a0milliards d’opérations en **0,14\u00a0ms** environ. Une lecture dure 74\u00a0fois plus longtemps.',
            ),
          },
          {
            shot: timed,
            say: t(
              'So reading sets the pace. 3,350 ÷ 35 gives **95.7\u00a0tokens per second** at best. This is the ceiling.',
              'C’est donc la lecture qui décide. 3\u00a0350 ÷ 35 donne **95,7\u00a0tokens par seconde** au mieux. C’est le plafond.',
            ),
          },
        ],
      },
      {
        title: t('Compare with a stopwatch', 'Comparer avec un chronomètre'),
        beats: [
          {
            shot: all,
            say: t(
              'Suppose we time it: one token every **14\u00a0ms**, or 71.4 per second. After 42\u00a0ms, one word is still missing.',
              'Supposons cette mesure\u00a0: un token toutes les **14\u00a0ms**, soit 71,4 par seconde. À 42\u00a0ms, il manque un mot.',
            ),
          },
          {
            say: t(
              'First cause: forgotten bytes. The conversation so far and the scales add 5\u00a0GB to read, so **1.49\u00a0ms**.',
              'Première cause\u00a0: des octets oubliés. La conversation en cours et les échelles ajoutent 5\u00a0Go à lire, donc **1,49\u00a0ms**.',
            ),
          },
          {
            say: t(
              'Second cause: idle time. For **2.06\u00a0ms**, nothing crosses. The GPU waits between two calculations.',
              'Seconde cause\u00a0: des temps morts. Pendant **2,06\u00a0ms**, rien ne traverse. Le GPU attend entre deux calculs.',
            ),
          },
          {
            say: t(
              'The ceiling fits in three lines: **35\u00a0GB, 10.45\u00a0ms, 95.7\u00a0tokens/s**. If a measurement beats it, recheck the count.',
              'Le plafond tient en trois lignes\u00a0: **35\u00a0Go, 10,45\u00a0ms, 95,7\u00a0tokens/s**. Si une mesure le dépasse, revois ton compte.',
            ),
          },
        ],
      },
    ],
    explore: [1, 2, 1],
    hint: t(
      'Change what crosses the belt for each token. Before you click, predict how many words arrive in 42\u00a0ms.',
      'Change ce qui traverse pour chaque token. Avant de cliquer, prédis combien de mots arrivent en 42\u00a0ms.',
    ),
    buttons: buttons.map(([key, label, message]) => ({
      label,
      on: () => mode === key,
      run() {
        mode = key
        kit.play(1, 2)
        kit.say(message)
      },
    })),
    reset() {
      mode = 'int4'
    },
    update(k) {
      const second = k.since(1)
      const third = k.since(2)
      // The learner's setting shapes the picture that ends step 2, and leaves with it.
      const live = k.on(1, 2) ? mode : 'int4'
      const { gb, bits, people } = modes[live]
      const custom = live !== 'int4'
      const leaving = k.on(2, 0) && mode !== 'int4' ? 1 - k(2, 0, 0, 0.1) : 0
      const fits = gb <= 80
      const D = read(gb)

      // The close view of one interval, without the machine's labels.
      const zoom = k(1, 1, 0, 0.1) * (1 - k(1, 2, 0, 0.08))

      // ---- The machine
      for (const item of [tray, wells, cubes, belt, board, gpu, ...rims]) item.fade(1 - zoom)
      // Nothing can run when the model does not fit.
      if (!fits) for (const item of [belt, arrow, board, gpu, speed]) item.dim(0.75 * k(1, 2, 0.1, 0.2))
      const open = k(0, 1, 0.05, 0.25)
      lid.lift(open * 1.6).fade(1 - k(0, 1, 0.14, 0.28))
      const count = gb / CUBE
      const extras = k.on(1, 2) ? count : mode !== 'int4' && leaving ? modes[mode].gb / CUBE : 7
      const context = k(2, 1, 0.08, 0.22) * (1 - k(2, 3, 0.06, 0.2))
      const counted = k(0, 1, 0.28, 0.72)
      for (let i = 0; i < 32; i++) {
        const drop = i < 7 ? 1 : i < extras ? (leaving || stagger(k(1, 2, 0, 0.16), i - 7, extras - 7)) : 0
        const added = i === 7 && third ? context : 0
        const here = Math.max(drop, added)
        const over = i >= 16
        cubes.set(i, {
          scale: here,
          // What does not fit piles up on top, towards the front.
          offset: [0, (1 - here) * 1.2 - (over ? 0.2 : 0), over ? 0.85 : 0],
          color: added ? c.memory : over ? c.alert : null,
          amount: 1,
        })
        if (k.on(0, 1) && i < 7) cubes.set(i, { color: '#ffffff', amount: 0.6 * bump(clamp((counted * 8 - i) / 2)) })
      }
      for (let i = 0; i < 16; i++) copies.set(i, { scale: 0 })
      speed.fade(k(1, 0, 0.05, 0.15) * (1 - zoom))
      arrow.fade(0.9 * (1 - zoom))
      room.fade(k(0, 1, 0.2, 0.3) * (1 - zoom))
      unit.fade(k(0, 1, 0.3, 0.4) * (1 - k(1, 0, 0, 0.1)))

      // ---- Step 1. A question, its answer, then what each word costs.
      const go = k(0, 0, 0.12, 0.36)
      question.fade(1 - k(1, 0, 0, 0.1))
      asked
        .place(mix(card.at[0], 3.6, go), mix(0.22, 0.6, go) + Math.sin(go * Math.PI) * 1.2, mix(card.at[2], Z, go))
        .size(mix(1, 0.45, go))
        .fade(k.on(0, 0) && go < 0.98 ? 1 : 0)
      tokens.forEach((item) => item.fade(0))
      tokens2.forEach((item) => item.fade(0))
      if (k.on(0, 0)) {
        gpu.glow(0.6 * bump(k.raw(0, 0, 0.3, 0.9), 0.15))
        tokens.forEach((item, i) => send(item, STEP * (i + 1), LINE.word, k.raw(0, 0, 0.4 + i * 0.11, 0.54 + i * 0.11)))
      }
      if (k.on(0, 1))
        tokens.forEach((item, i) => {
          send(item, STEP * (i + 1), LINE.word, 1)
          item.fade(1 - k(0, 1, 0, 0.12))
        })
      let landed = 0
      if (k.on(0, 2)) {
        landed = pass(k.raw(0, 2, 0.12, 0.72), 7)
        send(tokens[0], STEP, LINE.word, k.raw(0, 2, 0.72, 0.85))
      }
      if (k.on(0, 3)) {
        landed = 7 + pass(k.raw(0, 3, 0.12, 0.72), 7)
        send(tokens[0], STEP, LINE.word, 1)
        send(tokens[1], STEP * 2, LINE.word, k.raw(0, 3, 0.72, 0.85))
      }

      // ---- Step 2. The time of one read, the time of the arithmetic, then four reads in a row.
      const laid = k(1, 0, 0, 0.12)
      mat.fade(laid)
      grid.fade(laid)
      const down = k(2, 0, 0, 0.12)
      ticks.forEach((label, i) => label.fade(laid * (1 - zoom)).place(X((i + 1) * 10), 0.02, mix(LINE.tick, LINE.tick2, down)))
      const passes = fits ? Math.floor(42 / D) : 0
      const end = passes * D
      let time = 0
      if (k.on(1, 0)) {
        if (k(1, 0, 0, 0.1) < 1)
          [0, 1].forEach((i) => {
            send(tokens[i], STEP * (i + 1), LINE.word, 1)
            tokens[i].fade(1 - k(1, 0, 0, 0.1))
          })
        const u = k.raw(1, 0, 0.18, 0.72)
        pass(u, 7)
        time = u * STEP
        if (u >= 1) send(tokens[0], STEP, LINE.word, k.raw(1, 0, 0.72, 0.85))
      } else if (k.on(1, 1)) {
        time = STEP
        send(tokens[0], STEP, LINE.word, 1)
      } else if (k.on(1, 2)) {
        time = mix(custom ? 0 : STEP, end, k.raw(1, 2, custom ? 0.18 : 0.12, 0.78))
        const now = Math.floor(time / D + 1e-6)
        if (now < passes) pass(time / D - now, count)
        for (let i = 0; i < passes; i++) {
          const fly = i === 0 && !custom ? 1 : i === passes - 1 ? k.raw(1, 2, 0.78, 0.88) : clamp((time - (i + 1) * D) / 5)
          send(tokens[i], D * (i + 1), LINE.word, fly, (people - 1) * 0.21)
        }
      } else if (third) {
        time = STEP * 4
        tokens.forEach((item, i) => send(item, STEP * (i + 1), LINE.word, 1))
      }
      bars.forEach((bar, i) => {
        const done = time >= (i + 1) * D - 1e-6
        lay(bar, i * D, Math.max(i * D, Math.min(time, (i + 1) * D))).write(done ? (zoom > 0.5 && !i ? t('reading: ', 'lecture : ') : '') + `${n(D, D > 20 ? 1 : 2)} ms` : '')
        if (!fits) bar.fade(0)
      })
      slots.forEach((slot) => slot.fade(D === STEP ? 1 : 0))
      // The other three people receive their token at the same instant as the first.
      for (let i = 0; i < 12; i++) {
        const col = i % 4
        const item = tokens[col].object
        const home = others.home(i)
        const level = Math.floor(i / 4)
        const shown = people > 1 && tokens[col].opacity > 0
        others.set(i, {
          scale: shown ? item.scale.x : 0,
          offset: [item.position.x - home.x, item.position.y - ((level + 1) * 0.21 + 0.05) * item.scale.x - home.y, item.position.z - home.z],
          color: c.deep,
          amount: level % 2 ? 0.12 : 0.28,
        })
      }

      // The arithmetic is so short that it has to be repeated to be seen.
      const repeat = k.raw(1, 1, 0.38, 0.8)
      const shownWork = 1 + Math.floor(repeat * (TIMES - 1) + 1e-6)
      work.fade(k(1, 1, 0.16, 0.24) * zoom)
      for (let i = 0; i < TIMES; i++) work.set(i, { scale: i < shownWork ? 1 : 0, color: c.deep, amount: i ? 0.45 : 0 })
      short.fade(k(1, 1, 0.18, 0.28) * zoom)
      ratio.write('× ' + shownWork).fade(k(1, 1, 0.36, 0.42) * zoom)

      // ---- Step 3. A second row, measured, then explained piece by piece.
      mat2.fade(down)
      grid2.fade(down)
      const clock = 42 * k.raw(2, 0, 0.18, 0.76)
      const known = [k(2, 1, 0.04, 0.16), k(2, 1, 0.52, 0.74), k(2, 2, 0.56, 0.78)]
      const split = k(2, 1, 0.02, 0.05) > 0.5
      whole2.forEach((bar, i) => {
        lay(bar, i * 14, Math.max(i * 14, Math.min(clock, (i + 1) * 14))).write(clock < (i + 1) * 14 - 1e-6 ? '' : '14 ms')
        if (split) bar.fade(0)
      })
      bars2.forEach((parts, i) => {
        let start = i * 14
        parts.forEach((bar, j) => {
          const stop = start + MEASURED[j]
          lay(bar, start, stop)
          if (!split) bar.fade(0)
          const lit = j ? clamp(known[j] * 3 - i) : known[0]
          bar.tone(tints[j], lit).glow(0.5 * bump(lit))
          if (!j) bar.write(lit > 0.5 ? `${n(STEP)} ms` : '')
          start = stop
        })
      })
      if (third) tokens2.forEach((item, i) => send(item, 14 * (i + 1), LINE.word2, i === 2 ? k.raw(2, 0, 0.76, 0.86) : clamp((clock - 14 * (i + 1)) / 5)))
      const timing = k(2, 0, 0.1, 0.18) * (1 - k(2, 1, 0, 0.08))
      hand.place(X(clock), 0.5, hand.rest.position.z).fade(timing)
      watch.write(n(clock, 0) + ' ms').place(X(clock), 0.4, LINE.gap).fade(timing)
      extra.fade(k(2, 1, 0.7, 0.8))
      idle.fade(k(2, 2, 0.74, 0.84))
      // The forgotten cube crosses alone, then in a full pass, and then nothing crosses.
      if (k.on(2, 1)) carry(7, k.raw(2, 1, 0.26, 0.54), c.memory)
      if (k.on(2, 2)) pass(k.raw(2, 2, 0.06, 0.5), 8, 7)
      const waiting = k(2, 2, 0.5, 0.58) * (1 - k(2, 3, 0, 0.1))
      if (waiting > 0) {
        gpu.tone(c.alert, 0.75 * waiting).write(waiting > 0.5 ? t('waiting', 'attente') : 'GPU')
        belt.tone(c.alert, 0.5 * waiting)
      }
      if (k.on(2, 3)) pass(k.raw(2, 3, 0.3, 0.58), 7)

      // ---- The two counts, then the formulas
      const seen = Math.min(7, Math.floor(counted * 8))
      const formula = `70 × ${bits} ÷ 8 = ${gb}${GB}`
      const recap = k(2, 3, 0.08, 0.2)
      held
        .write(
          k.on(0, 1) ? (counted > 0.98 ? long : t('in memory: ', 'en mémoire : ') + seen * CUBE + GB)
            : k.on(1, 2) || recap > 0.5 ? formula
            : k.since(2, 1) ? [['35' + GB, c.weight], [' + 5' + GB, c.memory]]
            : t('in memory: 35 GB', 'en mémoire : 35 Go'),
          fits ? c.weight : c.alert,
        )
        .fade(k(0, 1, 0.28, 0.36))
      if (k.on(0, 1)) held.place(mix(-4.4, -2.4, k(0, 1, 0.7, 0.74)), 0.7, Z - 2)
      if (k.on(2, 3)) held.fade(Math.abs(2 * recap - 1))
      moved
        .write(
          second ? `${gb} ÷ ${n(BAND)} s = ${n(D, D > 20 ? 1 : 2)} ms` : t('moved: ', 'déplacés : ') + landed * CUBE + GB,
        )
        .fade(
          k.on(2, 1) || k.on(2, 2) ? 1 - k(2, 1, 0, 0.08)
            : k.on(2, 3) ? k(2, 3, 0.52, 0.62)
            : k.on(1, 0) ? Math.max(1 - k(1, 0, 0, 0.06), k(1, 0, 0.7, 0.8)) : fits ? k(0, 2, 0.05, 0.15) : 0,
        )
      if (k.on(1, 0) && k(1, 0, 0.65, 0.7) < 1) moved.write(t('moved: ', 'déplacés : ') + '70' + GB)

      const rate = n(BAND / gb, 1)
      top
        .write(
          !fits ? t('does not fit\nin 80 GB', 'ne tient pas\ndans 80 Go')
            : people > 1 ? t('in total\n', 'au total\n') + `${people} × ${rate}\n= ${n((people * BAND) / gb, 0)}\ntokens/s`
            : t('ceiling\n', 'plafond\n') + `${n(BAND)} ÷ ${gb}\n= ${rate}\ntokens/s`,
          fits ? c.compute : c.alert,
        )
        .fade(custom ? k(1, 2, 0.14, 0.24) : k(1, 2, 0.74, 0.84))
      top2.fade(k(2, 0, 0.74, 0.84))

      // ---- Where to look
      const look = k(2, 0, 0.02, 0.14) * (1 - k(2, 1, 0, 0.08))
      kit.focus(0.55 * look, bars, bars2, whole2, tokens, tokens2, mat, mat2, grid, grid2, ticks, hand, watch, top, top2, slots)
      const upper = k(2, 1, 0, 0.1) * (1 - k(2, 3, 0, 0.1))
      for (const item of [...bars, ...tokens, top]) item.dim(0.5 * upper)
      const lower = k(2, 3, 0, 0.12)
      for (const item of [...bars2.flat(), ...tokens2, top2, extra, idle]) item.dim(0.5 * lower)
    },
  }
}

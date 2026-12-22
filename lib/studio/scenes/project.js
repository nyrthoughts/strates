// The capstone server: 1 to 4 cards hold a 70B model in FP8 and answer 16 conversations. Three limits, three results.
export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, stagger } = kit
  const gb = (v, digits = 1) => n(v, digits) + t(' GB', ' Go')
  const money = (v, digits = 2) => t('$' + n(v, digits), n(v, digits) + ' $')

  // Same figures as the capstone page, with FP8 weights, 16 conversations and 4,096 tokens of history.
  const WEIGHTS = 70
  const CACHE = (16 * 4096 * 80 * 8 * 128 * 2 * 2) / 1e9
  const DATA = WEIGHTS + CACHE
  const RESERVE = 8
  const CARD = 80
  let chosen = 4
  const present = [1, 1, 1, 1].map((v) => kit.smooth(v))
  const choose = (g) => {
    chosen = g
    present.forEach((p, i) => p.to(i < g ? 1 : 0))
  }

  // Text laid on a surface that moves or changes size: a block whose body stays invisible.
  const ink = (options) => {
    const item = kit.block({ shadow: false, face: 'front', ...options })
    item.mesh.visible = false
    return item
  }

  // Left: the server. One tank per card, 0.05 unit per GB.
  const SC = 0.05
  const Y0 = 0.65
  const FULL = 5
  const S = [-5.5, -4, -2.5, -1]
  const MID = (S[0] + S[3]) / 2
  kit.floor({ w: 17, d: 5.4, at: [0.8, 0.6], y: -2 })
  const chassis = kit.block({ at: [MID, -0.3, 0], size: [6.2, 0.6, 1.9], color: c.base, face: 'front', text: t('server', 'serveur'), textSize: 0.42 })
  kit.block({ at: [MID, -1.3, -0.2], size: [5.8, 1.4, 1.3], color: c.deep })
  const slots = S.map((x) => {
    const column = (color) => kit.block({ at: [x, Y0 + FULL / 2, 0], size: [1.3, FULL, 1], color, radius: 0.03 })
    const amount = (color) => ink({ at: [x, 2, 0.51], size: [1.24, 0.5, 0.01], color, text: '70', textSize: 0.46 })
    return {
      x,
      back: kit.block({ at: [x, Y0 + 2, -0.62], size: [1.36, 4, 0.12], color: c.deep }),
      card: kit.block({ at: [x, 0.32, 0], size: [1.3, 0.6, 1.1], color: c.compute, face: 'front', text: 'GPU', textSize: 0.44 }),
      reserve: column(c.muted),
      weights: column(c.weight),
      cache: column(c.memory),
      weightsText: amount(c.weight),
      cacheText: amount(c.memory),
      scan: kit.block({ at: [x, 3, 0], size: [1.42, 0.1, 1.16], color: c.compute, shadow: false }),
    }
  })
  const over = kit.block({ at: [S[0], Y0 + FULL / 2, 0], size: [1.3, FULL, 1], color: c.alert, radius: 0.03 })
  const cap = kit.block({ at: [MID, Y0 + CARD * SC, 0], size: [6.2, 0.06, 1.2], color: c.text })
  const capLabel = kit.label({ at: [-1.2, Y0 + CARD * SC - 0.12, 0.6], anchor: 'top', size: 's', text: 'max ' + gb(80, 0) })

  // Step 1 explains each layer beside the first tank.
  const NOTE = -3.02
  const note = (y, color, text) => kit.block({ at: [NOTE, y, 0.7], size: [2.95, 0.72, 0.16], color, face: 'front', text, textSize: 0.54 })
  const notes = {
    weights: note(2.4, c.weight, t('weights: 70 GB', 'poids : 70 Go')),
    cache: note(4.7, c.memory, t('cache: 21.5 GB', 'cache : 21,5 Go')),
    reserve: note(0.95, c.muted, t('reserve: 8 GB', 'réserve : 8 Go')),
  }
  const deal = kit.cells({ at: [0, 0, 0.4], cols: 3, rows: 4, size: [0.36, 0.36, 0.36], color: c.weight })

  // In front: 16 conversations. Each one gets one token per step.
  const people = kit.cells({ at: [MID, -1.27, 1.9], cols: 16, rows: 1, size: [0.3, 0.34, 0.34], gap: 0.085, color: c.metal })
  const strip = kit.block({ at: [MID, -1.72, 2.1], size: [6.2, 0.5, 0.5], color: c.deep, face: 'front', text: '16 conversations', textSize: 0.42 })
  const history = kit.cells({ at: [MID, -1.27, 1.9], cols: 16, rows: 1, size: [0.24, 0.24, 0.24], gap: 0.145, color: c.memory })
  const tokens = [0, 1, 2].map((layer) =>
    kit.cells({ at: [MID, -0.99 + layer * 0.24, 1.9], cols: 16, rows: 1, size: [0.22, 0.22, 0.22], gap: 0.165, color: c.value }),
  )

  // Right: one row per requirement. The result turns green under the limit, red above it.
  const X = 0.7
  const L = 5
  const row = (y) => ({
    title: kit.block({ at: [X + 3.7, y + 0.92, 0], size: [7.4, 0.66, 0.12], color: c.base, face: 'front', text: ' ', textSize: 0.5 }),
    track: kit.block({ at: [X + L / 2, y, -0.1], size: [L, 0.92, 0.12], color: c.deep, face: 'front', text: ' ', textSize: 0.56 }),
    value: kit.block({ at: [X + L + 1.25, y, 0.05], size: [2.3, 0.92, 0.3], color: c.base, face: 'front', text: ' ', textSize: 0.58 }),
  })
  const T = 1.65
  const C = -0.8
  const memory = row(4.1)
  const time = row(T)
  const cost = row(C)
  // A bar that grows to the right from the left edge of a track.
  const bar = (y, color) => kit.block({ at: [X + L / 2, y, 0.05], size: [0.72, L, 0.24], color, turn: [0, 0, -Math.PI / 2], radius: 0.02 })
  const spread = (item, y, from, length) => item.place(X + from + L / 2, y, 0.05).stretch(length / L)
  const inBar = (y, color, w) => ink({ at: [X, y, 0.18], size: [w, 0.6, 0.01], color, text: '4', textSize: 0.5 })
  const MS = L / 40
  const read = bar(T, c.memory)
  const readText = inBar(T, c.memory, 1.3)
  const swaps = [0, 1, 2].map(() => bar(T, c.alert))
  const swapTexts = [0, 1, 2].map(() => inBar(T, c.alert, 0.46))
  const hops = [0, 1, 2].map(() => kit.block({ at: [0, 3, 0.3], size: [0.42, 0.42, 0.42], color: c.alert }))
  const USD = L / 8
  const bill = bar(C, c.value)
  const excess = bar(C, c.alert)
  const limits = [
    [X + 30 * MS, T],
    [X + 4 * USD, C],
  ].map(([x, y]) => kit.block({ at: [x, y, 0.1], size: [0.09, 1.16, 0.5], color: c.text }))

  const rowOf = (r) => [r.title, r.track, r.value]
  const timeRow = [rowOf(time), read, readText, swaps, swapTexts, limits[0]]
  const costRow = [rowOf(cost), bill, excess, limits[1]]
  const whole = { on: [chassis, strip, rowOf(memory), rowOf(cost), [S[0] - 0.7, -1.9, 0, X + 7.4, 5.65, 0]], yaw: 3, pitch: 8, pad: 0.03 }

  return {
    steps: [
      {
        title: t('Fit the model in memory', 'Loger le modèle en mémoire'),
        beats: [
          {
            shot: { on: [[S[0] - 0.8, -0.75, 0, S[3] + 0.9, 5.1, 0]], yaw: -6, pitch: 8 },
            say: t(
              'Each GPU is a card with **80 GB** of memory. The weights of our model already take 70 GB.',
              'Chaque GPU est une carte avec **80 Go** de mémoire. Les poids de notre modèle en prennent déjà 70.',
            ),
          },
          {
            shot: whole,
            say: t(
              'Each of the 16 conversations keeps its history in the **cache**. Together they add 21.5 GB: already too much.',
              'Chacune des 16 conversations garde son historique dans le **cache**. Ensemble, elles ajoutent 21,5 Go : c’est déjà trop.',
            ),
          },
          {
            say: t(
              'A card also keeps 8 GB **in reserve**. The total is 99.5 GB: a single card cannot start the service.',
              'Une carte garde aussi 8 Go **de réserve**. Le total atteint 99,5 Go : une seule carte ne peut pas lancer le service.',
            ),
          },
          {
            say: t(
              'So we **share** the weights and the cache between several cards. Every card keeps its own reserve.',
              'On **partage** donc les poids et le cache entre plusieurs cartes. Chaque carte garde sa propre réserve.',
            ),
          },
        ],
      },
      {
        title: t('The time for one token', 'Le temps d’un token'),
        beats: [
          {
            say: t(
              'For each new token, every card **reads its whole share** again, at 2,000 GB per second.',
              'Pour chaque nouveau token, chaque carte **relit toute sa part**, à 2 000 Go par seconde.',
            ),
          },
          {
            say: t(
              'Then the cards **exchange** their partial results. Each extra card adds 4 ms.',
              'Puis les cartes **échangent** leurs résultats partiels. Chaque carte en plus ajoute 4 ms.',
            ),
          },
          {
            say: t(
              'The service allows **30 ms** per token. Adding cards shortens the reading but lengthens the exchanges.',
              'Le service accepte **30 ms** par token. Ajouter des cartes raccourcit la lecture, mais allonge les échanges.',
            ),
          },
        ],
      },
      {
        title: t('The price of a million tokens', 'Le prix d’un million de tokens'),
        beats: [
          {
            say: t(
              'At each step, all 16 conversations receive **one token**. Shorter steps give more tokens per second.',
              'À chaque pas, les 16 conversations reçoivent **un token** chacune. Des pas plus courts donnent plus de tokens par seconde.',
            ),
          },
          {
            say: t(
              'Each card costs **$4 per hour**. Divide the hourly bill by the tokens produced in one hour.',
              'Chaque carte coûte **4 $ par heure**. On divise la facture d’une heure par les tokens produits en une heure.',
            ),
          },
          {
            say: t(
              'The white mark is the limit: **$4 per million** tokens. Any spending beyond it turns red.',
              'Le trait blanc marque la limite : **4 $ par million** de tokens. La dépense qui la dépasse devient rouge.',
            ),
          },
        ],
      },
    ],
    explore: [2, 2, 1],
    hint: t(
      'Change the number of cards and look for three green results: memory, time and cost.',
      'Change le nombre de cartes et cherche trois résultats verts : la mémoire, le temps et le coût.',
    ),
    buttons: [
      t(
        '99.5 GB for a card of 80 GB. The service cannot start, so there is no time or cost to measure.',
        '99,5 Go pour une carte de 80 Go. Le service ne démarre pas : il n’y a ni temps ni coût à mesurer.',
      ),
      t(
        '53.7 GB per card, 26.9 ms per token and $3.73 per million. All three limits are met.',
        '53,7 Go par carte, 26,9 ms par token et 3,73 $ par million. Les trois limites sont respectées.',
      ),
      t(
        'Reading drops to 15.2 ms and exchanges take 8 ms. It is a little faster, but $4.84 per million is too much.',
        'La lecture descend à 15,2 ms et les échanges prennent 8 ms. C’est un peu plus rapide, mais 4,84 $ par million, c’est trop.',
      ),
      t(
        'Exchanges, 12 ms, now take longer than reading. No faster than 3 cards, and $6.51 per million.',
        'Les échanges, 12 ms, durent maintenant plus que la lecture. Pas plus rapide que 3 cartes, et 6,51 $ par million.',
      ),
    ].map((message, i) => ({
      label: i ? `${i + 1} ${t('GPUs', 'GPU')}` : '1 GPU',
      on: () => chosen === i + 1,
      run() {
        choose(i + 1)
        kit.goto(2, 2)
        kit.say(message)
      },
    })),
    reset() {
      chosen = 4
      present.forEach((p) => p.set(1))
    },
    update(k) {
      // Share of the data held by each card. Before the split, the first card holds everything.
      const split = k.raw(0, 3, 0.2, 0.8)
      const use = present.map((p, i) => (i ? p.value * stagger(split, i - 1, 3, 0.5) : 1))
      const cards = use.reduce((sum, v) => sum + v, 0)
      const drop = k(0, 0, 0.3, 0.62)
      const fill = k(0, 1, 0.3, 0.78)
      const hold = k(0, 2, 0.15, 0.45)
      const load = (WEIGHTS * drop + CACHE * fill) / cards
      const used = load + RESERVE * hold
      const fits = used <= CARD
      const ms = DATA / cards / 2
      const wait = 4 * (cards - 1)
      const rate = 16000 / (ms + wait)
      const price = (4 * cards * 1e6) / (3600 * rate)

      // One step of the service: read, exchange, answer. It plays once in step 2, three times in step 3, then loops.
      const run = k.raw(2, 0, 0.1, 0.94) * 3
      const looping = k.since(2, 1)
      const idle = looping || k.on(1, 2)
      const phase = idle ? (k.seconds / 2.6) % 1 : run % 1
      const cycling = fits && (idle || (k.on(2, 0) && run > 0 && run < 3))
      const scanning = k.on(1, 0) ? k.raw(1, 0, 0.2, 0.75) : cycling ? clamp(phase / 0.45) : 0

      slots.forEach((slot, i) => {
        const u = use[i]
        const share = u / cards
        const reserve = RESERVE * (i ? Math.min(1, u * 3) : hold) * SC
        const weights = WEIGHTS * share * (i ? 1 : drop) * SC
        const cache = CACHE * share * (i ? 1 : fill) * SC
        const lifted = i ? 0 : 2.4 * (1 - drop)
        const base = Y0 + reserve
        const limit = Y0 + CARD * SC
        const inside = clamp(limit - base - weights, 0, cache)
        const put = (item, y, h) => item.place(slot.x, y + FULL / 2, 0).stretch(h / FULL)
        put(slot.reserve, Y0, reserve).fade(reserve > 0.01 ? 1 : 0)
        put(slot.weights, base + lifted, i ? weights : WEIGHTS * share * SC).fade(i ? (weights > 0.01 ? 1 : 0) : k(0, 0, 0.22, 0.34))
        put(slot.cache, base + weights, inside).fade(inside > 0.01 ? 1 : 0)
        if (!i) over.place(slot.x, base + weights + inside + FULL / 2, 0).stretch((cache - inside) / FULL).fade(cache - inside > 0.01 ? 1 : 0)
        const told = i ? kit.ease((u - 0.6) / 0.4) : k(0, 3, 0.1, 0.25)
        slot.weightsText
          .write(n(WEIGHTS * share, 1))
          .place(slot.x, base + lifted + (WEIGHTS * share * SC) / 2, 0.51)
          .fade(told)
        slot.cacheText
          .write(n(CACHE * share, 1))
          .place(slot.x, base + weights + inside / 2, 0.51)
          .fade(inside > 0.5 ? told : 0)
        slot.back.fade(mix(0.25, 1, u))
        slot.card
          .fade(mix(0.2, 1, u))
          .write(k(2, 1, 0.15, 0.25) > 0.5 ? t('$4/h', '4 $/h') : 'GPU')
          .tone(k(2, 1, 0.15, 0.25) > 0.5 ? c.value : c.muted, k(2, 1, 0.15, 0.25) > 0.5 ? 1 : k(0, 2, 0.4, 0.5) * (1 - k(0, 3, 0.2, 0.4)))
        // A reading plate goes down through the data, from top to bottom.
        const moving = scanning > 0 && scanning < 1 && fits
        slot.scan.place(slot.x, mix(base + weights + cache, base, scanning), 0).glow(0.8).fade(moving ? u : 0)
      })
      cap.fade(k(0, 0, 0.04, 0.16))

      // Step 1. Notes beside the first tank, then a few pieces hop to the other cards.
      const leave = 1 - k(0, 3, 0, 0.14)
      capLabel
        .write('max ' + gb(80, 0) + (leave > 0.5 ? '' : t(' per card', ' par carte')))
        .place(mix(-1.75, -1.2, leave), Y0 + CARD * SC - 0.12, 0.6)
        .fade(k(0, 0, 0.04, 0.16))
      notes.weights.place(NOTE, Y0 + (35 + 8 * hold) * SC, 0.7).fade(k(0, 0, 0.6, 0.72) * leave)
      // Above the limit, so that the note never covers the white line or its label.
      notes.cache.place(NOTE, Y0 + (90 + hold) * SC, 0.7).fade(k(0, 1, 0.55, 0.7) * leave)
      notes.reserve.fade(k(0, 2, 0.35, 0.5) * leave)
      for (let i = 0; i < 12; i++) {
        const target = 1 + (i % 3)
        const u = stagger(split, (i % 3) * 2 + Math.floor(i / 3), 8, 0.45)
        const home = deal.home(i)
        const live = u > 0 && u < 1 && present[target].value > 0.5
        deal.set(i, {
          color: i < 9 ? c.weight : c.memory,
          scale: live ? 1 : 0,
          offset: [mix(S[0], S[target], u) - home.x, mix(4.4, 1.8, u) + 5.2 * u * (1 - u) - home.y, 0.4 - home.z],
        })
      }

      // The 16 conversations send their history to the cache, then receive tokens.
      const seated = k(0, 1, 0.02, 0.14)
      people.fade(seated)
      strip.fade(seated)
      const answered = fits ? 1 : 0
      for (let i = 0; i < 16; i++) {
        const home = history.home(i)
        const u = stagger(k.raw(0, 1, 0.16, 0.76), i, 16, 0.6)
        history.set(i, {
          scale: u > 0 && u < 1 ? 1 : 0,
          offset: [(S[0] - home.x) * u, mix(0.3, Y0 + 75 * SC - home.y, u) + 3 * u * (1 - u), (0.2 - home.z) * u],
        })
        people.set(i, { color: c.memory, amount: kit.ease(u * 3) * 0.8 })
      }
      tokens.forEach((layer, j) => {
        const now = looping ? (j < 2 ? 1 : clamp((phase - 0.62) / 0.3)) : clamp((run - j - 0.62) / 0.3)
        for (let i = 0; i < 16; i++) {
          const u = stagger(now, i, 16, 0.7)
          layer.set(i, { scale: u > 0 ? answered : 0, offset: [0, 1.1 * (1 - u) + 1.2 * u * (1 - u), -1.1 * (1 - u)] })
        }
      })

      // Row 1. What one card holds.
      const shownMemory = k(0, 1, 0.04, 0.16)
      const kept = hold > 0.5
      const plus = [' + ', c.text]
      rowOf(memory).forEach((item) => item.fade(shownMemory))
      memory.title.write([[t('weights', 'poids'), c.weight], plus, ['cache', c.memory], ...(kept ? [plus, [t('reserve', 'réserve'), c.muted]] : [])])
      memory.track.write([[n(WEIGHTS / cards, 1), c.weight], plus, [n((CACHE * fill) / cards, 1), c.memory], ...(kept ? [plus, [n(RESERVE), c.muted]] : [])])
      memory.value.write(gb(used)).tone(fits ? c.compute : c.alert)

      // Row 2. Reading, then exchanges, against 30 ms.
      const progress = k.raw(1, 0, 0.2, 0.75)
      const shownTime = k(1, 0, 0.02, 0.14)
      const judged = [k(1, 2, 0.15, 0.4), k(2, 2, 0.15, 0.4)]
      rowOf(time).forEach((item) => item.fade(shownTime))
      const alive = fits ? 1 : 0
      const readLength = ms * MS * progress
      spread(read, T, 0, readLength).fade(progress > 0.01 ? alive : 0)
      readText.write(n(ms, 1)).place(X + (ms * MS) / 2, T, 0.18).fade(k(1, 0, 0.75, 0.85) * alive)
      const trade = k.raw(1, 1, 0.12, 0.8)
      let spent = 0
      swaps.forEach((item, j) => {
        const there = use[j + 1]
        const u = kit.ease(clamp(trade * 3 - j))
        const length = 4 * MS * there * u
        const from = (ms + 4 * j) * MS
        spent += 4 * there * u
        spread(item, T, from + 0.02, Math.max(length - 0.04, 0)).fade(length > 0.05 ? alive : 0)
        swapTexts[j].place(X + from + 2 * MS, T, 0.18).fade(length > 0.4 ? alive : 0)
        // The same exchange, seen on the server: a red piece goes from one card to the next.
        const flight = k.on(1, 1) ? clamp(trade * 3 - j) : cycling ? clamp(((phase - 0.45) / 0.17) * 3 - j) : 0
        const height = Y0 + used * SC + 0.25
        hops[j]
          .place(mix(S[j], S[j + 1], kit.ease(flight)), height + 1.6 * flight * (1 - flight), 0.2)
          .fade(flight > 0 && flight < 1 && there > 0.5 ? alive : 0)
      })
      const unknown = t('N/A', 'N/D')
      time.title.write(
        !fits
          ? [[t('the service cannot start', 'le service ne démarre pas'), c.alert]]
          : k.on(1, 0) || k.on(1, 1)
            ? k.on(1, 0)
              ? `${gb(DATA / cards)} ÷ ${n(2000, 0)}${t(' GB/s', ' Go/s')} ≈ ${n(ms, 1)} ms`
              : [`${n(ms, 1)} ms + `, [`${n(Math.round(cards) - 1, 0)} × 4 ms`, c.alert]]
            : t('time per token, max 30 ms', 'temps par token, max 30 ms'),
      )
      time.value
        .write(fits ? `${n(ms * progress + spent, 1)} ms` : unknown)
        .tone(!fits ? c.muted : ms + wait <= 30 ? c.compute : c.alert, fits ? judged[0] : 0.6)
      limits[0].lift(1.1 * (1 - judged[0])).fade(k(1, 2, 0.12, 0.2))

      // Row 3. The hourly bill divided by the tokens of one hour, against 4 dollars.
      const billed = k(2, 1, 0.4, 0.8)
      cost.title.fade(k(2, 0, 0.04, 0.16))
      cost.track.write(k.on(2, 0) && fits ? 'tokens/s' : ' ').fade(k(2, 0, 0.04, 0.16))
      cost.value.fade(k(2, 0, 0.04, 0.16))
      const hour = (rate * 3600) / 1e6
      cost.title.write(
        !fits
          ? [[t('no tokens, no cost', 'aucun token, aucun coût'), c.alert]]
          : k.on(2, 0)
            ? `16 tokens ÷ ${n(ms + wait, 1)} ms`
            : k.on(2, 1)
              ? `${money(4 * cards, 0)} ÷ ${n(hour, 3)}${t(' M tokens', ' M de tokens')}`
              : t('cost per million, max $4', 'coût du million, max 4 $'),
      )
      cost.value
        .write(!fits ? unknown : k.on(2, 0) ? n(rate, 0) : money(price * billed))
        .tone(!fits ? c.muted : price <= 4 ? c.compute : c.alert, fits ? judged[1] : 0.6)
      const paid = price * billed
      const allowed = judged[1] > 0.5 ? Math.min(paid, 4) : paid
      spread(bill, C, 0, allowed * USD).fade(paid > 0.02 ? alive : 0)
      spread(excess, C, allowed * USD, (paid - allowed) * USD).fade(paid - allowed > 0.02 ? alive : 0)
      limits[1].lift(1.1 * (1 - judged[1])).fade(k(2, 2, 0.12, 0.2))

      // The row in progress stands out. The last picture shows the three rows at full strength.
      const server = [chassis, slots.map((s) => Object.values(s).slice(1)).flat(), over, cap, capLabel, hops, people, strip, tokens]
      kit.focus(0.45 * k(1, 0, 0, 0.1) * (1 - k(2, 0, 0, 0.12)), server, timeRow)
      kit.focus(0.45 * k(2, 0, 0, 0.12) * (1 - k(2, 2, 0, 0.12)), server, costRow)
    },
  }
}

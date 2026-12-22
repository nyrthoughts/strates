// One request, timed: 300 ms before the first token, then 20 intervals of 40 ms. A strip records every moment.
// From step 2 on, the camera looks straight down: the same instant is then at the same place on every row.
export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, bump } = kit
  const X = (ms) => -5.3 + ms * 0.0072
  const ms = (value) => n(value, 0) + ' ms'
  const you = t('you', 'toi')
  const names = [t('Leo', 'Léo'), t('Ines', 'Inès')]
  // Server times. Ines leaves at 180 ms, Leo would leave at 500 ms.
  const FREE = 180
  const LATE = 500
  // The learner can go back to a fixed batch, split the prefill, or ask for a single token.
  const fixed = kit.smooth(0)
  const split = kit.smooth(0)
  const single = kit.smooth(0)

  const floor = kit.floor({ w: 12.5, d: 9.9, at: [0.25, 0.5] })
  // A block one unit wide. span() stretches it between two instants.
  const bar = (color, z, d, h = 0.3, more = {}) =>
    kit.block({ at: [0, h / 2 + 0.02, z], size: [1, h, d], color, radius: 0.03, ...more })
  const span = (item, from, to, visible = 1) => {
    const width = Math.max(X(to) - X(from), 0.001)
    item.object.scale.x = width
    item.object.position.x = X(from) + width / 2
    return item.fade(width > 0.02 ? visible : 0)
  }

  // ---- The place: your phone, the network, a server with two slots.
  const Z = [-3.05, -1.45]
  const WAIT = -2.35
  const phone = kit.block({ at: [-4.5, 0.1, -2.25], size: [1.75, 0.2, 3.3], color: c.metal, radius: 0.1 })
  const glass = kit.block({ at: [-4.5, 0.21, -2.25], size: [1.5, 0.06, 2.95], color: c.deep })
  const page = kit.cells({ at: [-4.5, 0.29, -2.25], cols: 3, rows: 7, size: [0.36, 0.12, 0.3], gap: 0.07, color: c.value })
  const phoneLabel = kit.label({ at: [-4.5, 0.2, -3.95], anchor: 'bottom', text: t('Your screen', 'Ton écran') })
  const server = kit.block({ at: [1.45, 0.06, -2.25], size: [5.3, 0.12, 3.5], color: c.deep })
  const serverLabel = kit.label({ at: [1.45, 0.2, -4.05], anchor: 'bottom', color: c.compute, text: t('Server, 2 slots', 'Serveur, 2 places') })
  const slots = Z.map((z) => kit.block({ at: [1.45, 0.14, z], size: [5, 0.08, 1.35], color: c.base }))
  const seat = -0.25
  const people = names.map((text, i) =>
    kit.block({ at: [seat, 0.36, Z[i]], size: [1.3, 0.36, 0.95], color: c.memory, text, textSize: 0.46 }),
  )
  const work = [13, 5].map((cols, i) =>
    kit.cells({ at: [i ? 1.18 : 2.22, 0.3, Z[i]], cols, rows: 1, size: [0.21, 0.24, 0.6], gap: 0.05, color: c.base }),
  )
  const spot = kit.block({ at: [WAIT, 0.05, Z[1]], size: [1.6, 0.08, 1.2], color: c.alert })
  const spotLabel = kit.label({ at: [WAIT, 0.6, Z[1] - 0.75], anchor: 'bottom', color: c.alert, text: t('queue 160 ms', 'file 160 ms') })
  const request = kit.block({ at: [WAIT, 0.36, Z[1]], size: [1.3, 0.36, 0.95], color: c.value, text: you, textSize: 0.46 })
  const input = kit.cells({ at: [2.22, 0.3, Z[1]], cols: 8, rows: 1, size: [0.32, 0.24, 0.6], gap: 0.09, color: c.base })
  const go = kit.path([[-3.6, 0.36, Z[1]], [WAIT, 0.36, Z[1]]], { color: c.muted, width: 0.03 })
  const enter = kit.path([[WAIT, 0.36, Z[1]], [seat, 0.36, Z[1]]], { color: c.muted, width: 0.03 })
  const back = kit.path([[seat, 0.4, Z[1]], [seat, 0.4, -0.72], [-3.5, 0.4, -0.72]], { color: c.value, width: 0.035, arrow: true })
  const readLabel = kit.label({ at: [2.22, 0.1, Z[1] + 0.72], anchor: 'top', color: c.compute, text: 'prefill 100 ms' })
  const flying = kit.block({ at: [seat, 0.45, Z[1]], size: [0.36, 0.2, 0.3], color: c.value })

  // ---- The strip: everything your screen lives through, on a time axis.
  const S = 0.75
  const track = bar(c.deep, S, 1, 0.04, { shadow: false })
  const sent = bar(c.metal, S, 0.7)
  const waited = bar(c.alert, S, 0.7)
  const read = [0, 1].map(() => bar(c.compute, S, 0.7))
  const returned = bar(c.metal, S, 0.7)
  const strip = kit.cells({ at: [X(700), 0.2, S], cols: 21, rows: 1, size: [0.2, 0.36, 0.7], gap: 0.088, color: c.value })
  const tick = (z = S + 0.55) => kit.label({ at: [X(0), 0.1, z], anchor: 'top', style: 'plain', size: 's', text: '0 ms' })
  const zero = tick()
  const first = tick()
  const last = tick()
  const needle = kit.block({ at: [X(0), 0.45, S], size: [0.05, 0.9, 1.15], color: c.text })
  const clock = kit.label({ at: [X(0), 1.05, S], anchor: 'bottom', size: 'm', text: ms(300) })
  // Seen from above, one long needle crosses the two slots and the strip.
  const sweep = kit.block({ at: [X(0), 0.62, -0.55], size: [0.06, 0.06, 3.7], color: c.text })

  // Brackets under the strip: first the two parts, then the whole.
  const bracket = (z, color, text) => {
    const line = bar(color, z, 0.09, 0.06)
    const label = kit.label({ at: [X(550), 0.05, z + 0.16], anchor: 'top', color: color === c.metal ? c.text : color, text })
    return { line, label }
  }
  const B1 = 1.85
  const B2 = 3.35
  const ttft = bracket(B1, c.text, 'TTFT\n300 ms')
  const pace = `TPOT = 800 ÷ 20 = 40 ms\n${n(1000)} ÷ 40 = 25 tokens/s`
  const tpot = bracket(B1, c.value, pace)
  const whole = bracket(B2, c.metal, t('21 tokens ÷ 1.1 s = 19.1 tokens/s', '21 tokens ÷ 1,1 s = 19,1 tokens/s'))
  // The same delay as a sum. Its colors are those of the strip.
  const sum = kit.label({
    at: [X(0), 0.05, 3.65],
    anchor: 'left',
    size: 's',
    text: [
      [t('trip 20', 'réseau 20'), c.metal],
      ' + ',
      [t('queue 160', 'file 160'), c.alert],
      ' + ',
      ['prefill 100', c.compute],
      ' + ',
      [t('trip 20 ms', 'réseau 20 ms'), c.metal],
    ],
  })
  // One dash per interval, from the middle of a token to the middle of the next one.
  const hop = kit.cells({ at: [X(700), 0.2, S - 0.6], cols: 20, rows: 1, size: [0.21, 0.12, 0.16], gap: 0.078, color: c.text })
  const count = kit.label({ at: [X(700), 0.2, S - 0.8], anchor: 'bottom', text: t('20 intervals', '20 intervalles') })

  // ---- Twenty requests, sorted by total time.
  const totals = [900, 1300, 750, 2800, 1000, 1100, 850, 1900, 1150, 700, 1500, 950, 1250, 800, 1600, 1050, 900, 1400, 1200, 1100]
  const order = totals.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const rank = []
  order.forEach(([, i], place) => (rank[i] = place))
  // Columns lie on the floor and grow away from the viewer, two units per second.
  const H = (v) => v / 500
  const column = (place) => -5.2 + place * 0.55
  const F = 3.3
  const crowd = totals.map((v, i) =>
    kit.block({ at: [column(i), 0.17, F - H(v) / 2], size: [0.42, 0.3, 1], color: i === 5 ? c.value : '#4d6f86', radius: 0.03 }),
  )
  const mine = kit.label({ at: [column(rank[5]), 0.3, F - H(1100) - 0.1], anchor: 'bottom', color: c.value, text: `${you}\n${ms(1100)}` })
  const limit = kit.block({ at: [0, 0.36, F - H(1900)], size: [1, 0.05, 0.06], color: c.compute, shadow: false })
  const p95 = kit.label({
    at: [column(0) - 0.2, 0.3, F - H(1900) - 0.5],
    anchor: 'left',
    color: c.compute,
    text: 'p95 = ' + ms(1900),
    size: 'l',
  })
  const places = [1, 10, 19].map((r) =>
    kit.label({ at: [column(r - 1), 0.05, F + 0.12], anchor: 'top', style: 'plain', size: 's', color: c.text, text: String(r) }),
  )

  // ---- The two slots of the server, on the same time axis as the strip.
  const L = [-1.87, -0.74]
  const lanes = L.map((z) => kit.block({ at: [-0.1, 0.01, z], size: [11, 0.06, 0.95], color: c.deep, shadow: false }))
  const laneNames = L.map((z, i) =>
    kit.label({ at: [X(0) - 0.2, 0.2, z], anchor: 'right', style: 'plain', size: 's', text: `${t('Slot', 'Place')} ${i + 1}` }),
  )
  laneNames.push(kit.label({ at: [X(0) - 0.2, 0.2, S], anchor: 'right', style: 'plain', size: 's', text: t('Your\nscreen', 'Ton\nécran') }))
  const leoName = kit.label({ at: [X(660), 0.3, L[0]], anchor: 'left', color: c.memory, text: names[0] })
  const leo = kit.cells({ at: [X(260), 0.2, L[0]], cols: 13, rows: 1, size: [0.2, 0.36, 0.7], gap: 0.088, color: c.memory })
  const ines = bar(c.memory, L[1], 0.7, 0.36)
  const inesName = kit.label({ at: [X(90), 0.4, L[1]], color: c.memory, text: names[1] })
  const empty = bar(c.alert, L[1], 0.7, 0.1)
  const emptyLabel = kit.label({ at: [X(340), 0.2, L[1]], color: c.alert, text: t('empty', 'vide') })
  const mySlot = bar(c.value, L[1], 0.7, 0.36)
  const myName = kit.label({ at: [X(800), 0.4, L[1]], color: c.value, text: you })
  const pauses = [0, 1].map(() => bar(c.alert, L[0], 0.7, 0.1))
  const pauseLabel = kit.label({ at: [X(250), 0.45, L[0] - 0.5], anchor: 'bottom', color: c.alert, text: ms(140) })

  const instants = [FREE, LATE].map((v) => kit.label({ at: [X(v), 0.1, L[1] + 0.5], anchor: 'top', style: 'plain', size: 's', text: ms(v) }))

  const parts = [zero, first, last, ttft.label, tpot.label, whole.label]
  const near = { on: [phone, phoneLabel, server, serverLabel, clock, [-5.5, 0, -4, 4.1, 0.1, 1.6]], yaw: -5, pitch: 58 }
  const place = { on: [phone, phoneLabel, server, serverLabel, sum, [-5.5, 0, -4, 4.1, 0.1, 3.3]], yaw: -5, pitch: 58 }
  const above = { yaw: 0, pitch: 82 }
  const share = { on: [[X(0) - 0.1, 0, S - 0.7, X(1100) + 0.3, 0.3, 2.6], ttft.label, count], ...above }
  const ruler = { on: [[X(0) - 0.1, 0, S - 0.7, X(1100) + 0.3, 0.3, 4.3], ttft.label, tpot.label, whole.label, count], ...above }
  const chart = { on: [[column(0) - 0.3, 0, F - H(2800), column(19) + 0.3, 0.3, F], places, p95], ...above }
  const all = { on: [lanes, laneNames, pauseLabel, parts], ...above }

  return {
    steps: [
      {
        title: t('Before the first token', 'Avant le premier token'),
        beats: [
          {
            shot: near,
            say: t(
              'You send your prompt and the clock starts. On the server, Leo and Ines already hold the **two slots**.',
              'Tu envoies ta consigne et le chrono démarre. Au serveur, Léo et Inès occupent déjà les **deux places**.',
            ),
          },
          {
            say: t(
              'Your request **queues** for 160 ms, until Ines has received her last tokens. The red strip records this lost time.',
              'Ta requête **attend** 160 ms en file, le temps qu’Inès reçoive ses derniers tokens. La bande rouge note ce temps perdu.',
            ),
          },
          {
            say: t(
              '**Prefill** takes 100 ms. The model reads your whole prompt at once and fills its cache of keys and values.',
              'Le **prefill** dure 100 ms. Le modèle lit toute ta consigne d’un coup et remplit son cache de clés et valeurs.',
            ),
          },
          {
            shot: place,
            say: t(
              'The network takes 20 ms each way, so the first token reaches you at 300 ms. This is the **TTFT**, Time To First Token.',
              'Le réseau prend 20 ms à l’aller et au retour. Le premier token t’arrive à 300 ms : c’est le **TTFT**, Time To First Token.',
            ),
          },
        ],
      },
      {
        title: t('Then, the rhythm', 'Ensuite, la cadence'),
        beats: [
          {
            shot: place,
            say: t(
              'Your slot now produces one token at a time. The 21st reaches your screen at **1,100 ms**.',
              'Ta place produit maintenant un token à la fois. Le 21ᵉ s’affiche à **1 100 ms**.',
            ),
          },
          {
            shot: share,
            say: t(
              'Between 21 tokens there are 20 intervals, 800 ms in all. Each one lasts **40 ms**: this is the **TPOT**, Time Per Output Token.',
              'Entre 21 tokens, il y a 20 intervalles, soit 800 ms. Chacun dure **40 ms** : c’est le **TPOT**, Time Per Output Token.',
            ),
          },
          {
            shot: ruler,
            say: t(
              'You read 25 tokens/s after the first one. Count the wait too and the average falls to **19.1 tokens/s**.',
              'Après le premier, tu lis 25 tokens/s. En comptant aussi l’attente, la moyenne tombe à **19,1 tokens/s**.',
            ),
          },
          {
            shot: chart,
            say: t(
              'Now 20 requests, sorted by total time. 95% of 20 is 19: the **p95** is the 19th, at 1,900 ms. Only one took longer.',
              'Voici 20 requêtes, triées par durée totale. 95 % de 20 = 19 : le **p95** est la 19ᵉ, 1 900 ms. Une seule a pris plus longtemps.',
            ),
          },
        ],
      },
      {
        title: t('Give a slot back at once', 'Rendre une place aussitôt'),
        beats: [
          {
            shot: all,
            say: t(
              '**Fixed batch**: Ines leaves at 180 ms, but her slot stays empty until Leo ends. Your TTFT climbs to 620 ms.',
              '**Lot fixe** : Inès part à 180 ms, mais sa place reste vide jusqu’à la fin de Léo. Ton TTFT grimpe à 620 ms.',
            ),
          },
          {
            say: t(
              '**Continuous batching** fills a slot as soon as it is free. You start at 180 ms and your TTFT drops to 300 ms.',
              'Le **lot continu** remplit une place dès qu’elle se libère. Tu démarres à 180 ms et ton TTFT revient à 300 ms.',
            ),
          },
          {
            say: t(
              'It has a price. During your prefill, Leo receives nothing: one of his intervals lasts **140 ms** instead of 40.',
              'Il y a un prix. Pendant ton prefill, Léo ne reçoit rien : un de ses intervalles dure **140 ms** au lieu de 40.',
            ),
          },
        ],
      },
    ],
    explore: [2, 2, 1],
    hint: t(
      'Go back to the fixed batch. Which changes, the TTFT or the TPOT? Then split the prefill and watch Leo.',
      'Reviens au lot fixe. Qu’est-ce qui change, le TTFT ou le TPOT ? Coupe ensuite le prefill et regarde Léo.',
    ),
    buttons: [
      {
        label: t('Continuous batching', 'Lot continu'),
        on: () => fixed.target === 0 && split.target === 0,
        run() {
          kit.goto(2, 2)
          fixed.to(0)
          split.to(0)
          kit.say(t('You take the free slot at 180 ms. TTFT 300 ms, TPOT 40 ms.', 'Tu prends la place libre à 180 ms. TTFT 300 ms, TPOT 40 ms.'))
        },
      },
      {
        label: t('Fixed batch', 'Lot fixe'),
        on: () => fixed.target === 1,
        run() {
          kit.goto(2, 2)
          fixed.to(1)
          split.to(0)
          kit.say(
            t(
              'You start 320 ms later. TTFT goes from 300 to 620 ms. TPOT stays at 40 ms, and Leo is no longer interrupted.',
              'Tu démarres 320 ms plus tard. Le TTFT passe de 300 à 620 ms. Le TPOT reste à 40 ms et Léo n’est plus interrompu.',
            ),
          )
        },
      },
      {
        label: t('Split the prefill in two', 'Couper le prefill en deux'),
        on: () => split.target === 1,
        run() {
          kit.goto(2, 2)
          fixed.to(0)
          split.to(1)
          kit.say(
            t(
              'One token of Leo passes between the two halves. His longest interval drops to 90 ms. Your TTFT rises to 340 ms.',
              'Un token de Léo passe entre les deux moitiés. Son plus long intervalle tombe à 90 ms. Ton TTFT monte à 340 ms.',
            ),
          )
        },
      },
      {
        label: t('Answer of a single token', 'Réponse d’un seul token'),
        on: () => single.target === 1,
        run() {
          kit.goto(2, 2)
          single.to(single.target ? 0 : 1)
          kit.say(
            single.target
              ? t('No interval, so no TPOT. The TTFT is the only delay left to measure.', 'Aucun intervalle, donc aucun TPOT. Il ne reste que le TTFT à mesurer.')
              : t('21 tokens again, so 20 intervals to average.', 'De nouveau 21 tokens, donc 20 intervalles pour la moyenne.'),
          )
        },
      },
    ],
    reset() {
      fixed.set(0)
      split.set(0)
      single.set(0)
    },
    update(k) {
      const story = k.step < 2
      // ---- What the clock shows, and when your request gets its slot.
      const late = story ? 0 : k.on(2, 0) ? 1 : mix(1 - k(2, 1, 0.08, 0.86), 1, fixed.value)
      const halves = story ? 0 : split.value
      const alone = story ? 0 : single.value
      const start = mix(FREE, LATE, late)
      const arrival = start + 120 + 40 * halves
      const end = arrival + 800 * (1 - alone)
      let time = 20 * k(0, 0, 0.18, 0.75) + 160 * k(0, 1, 0.12, 0.8) + 100 * k(0, 2, 0.15, 0.8) + 20 * k(0, 3, 0.05, 0.35) + 800 * k(1, 0, 0.1, 0.85)
      if (k.on(2, 0)) time = 1420 * k(2, 0, 0.15, 0.88)
      if (k.since(2, 1)) time = 2000

      // The chart of the 20 requests takes the whole floor, then the strip starts again from zero.
      const open = k(2, 0, 0.03, 0.12)
      const shown = k.on(1, 3) ? 1 - k(1, 3, 0, 0.1) : k.step === 2 ? open : 1

      // ---- The strip.
      const upTo = (from, to) => [Math.min(from, time), Math.min(to, time)]
      span(sent, ...upTo(0, 20), shown)
      span(waited, ...upTo(20, start), shown)
      const half = 50 * halves
      span(read[0], ...upTo(start, start + 100 - half), shown)
      span(read[1], ...upTo(start + 140 - half, start + 140), halves)
      span(returned, ...upTo(arrival - 20, arrival), shown)
      span(track, -30, story ? 1140 : 1490, shown)
      zero.fade(shown)
      strip.move(X(arrival) - X(300)).fade(shown)
      for (let i = 0; i < 21; i++) {
        strip.set(i, { scale: clamp((time - arrival - i * 40 + 8) / 8) * (i ? 1 - alone : 1) })
      }
      const visible = k.step === 0 ? 1 : k.on(1, 0) ? 1 - k(1, 0, 0.92, 1) : k.on(2, 0) ? open - k(2, 0, 0.92, 1) : 0
      const flat = k.step === 2
      needle.move(X(time) - X(0)).fade(flat ? 0 : visible)
      sweep.move(X(time) - X(0)).fade(flat ? visible : 0)
      clock.place(X(time), flat ? 0.5 : 1.05, flat ? L[0] - 0.56 : S).write(ms(time)).fade(visible)

      const again = k.on(2, 0) ? clamp((time - arrival) / 10) : 1
      first.place(X(arrival), 0.1, S + 0.55).write(ms(arrival)).fade(k.on(1, 0) ? k(1, 0, 0.16, 0.26) : k.step ? again * shown : 0)
      const finished = k.on(2, 0) ? clamp((time - end) / 10 + 1) : 1
      last.place(X(end), 0.1, S + 0.55).write(ms(end)).fade((k.step === 0 ? 0 : k.on(1, 0) ? k(1, 0, 0.82, 0.92) : finished * shown) * (1 - alone))

      // ---- Brackets.
      const under = ({ line, label }, z, from, to, drawn, text) => {
        span(line, from, mix(from, to, drawn), drawn > 0 ? shown : 0)
        label.place(X((from + to) / 2), 0.05, z + 0.16).write(text).fade(clamp(drawn * 2 - 1) * shown)
      }
      const step3 = k.step === 2
      under(ttft, B1, 0, arrival, step3 ? again : k(0, 3, 0.35, 0.65), `TTFT\n${ms(arrival)}`)
      // First the 800 ms to share, then the 20 intervals, then the division, then the rate.
      const divided = step3 || k(1, 1, 0.76, 0.8) > 0.5
      under(
        tpot,
        B1,
        arrival + 12,
        alone > 0.5 ? arrival + 700 : end,
        step3 ? finished : k(1, 1, 0.12, 0.28),
        alone > 0.5
          ? t('no\nTPOT', 'pas de\nTPOT')
          : !divided
            ? ms(800)
            : step3 || k(1, 2, 0.1, 0.14) > 0.5
              ? pace
              : pace.split('\n')[0],
      )
      tpot.line.glow(step3 ? 0 : 0.6 * bump(k.raw(1, 1, 0.74, 0.98), 0.3))
      if (alone > 0.5) tpot.line.fade(0)
      const tokens = alone > 0.5 ? 1 : 21
      under(
        whole,
        B2,
        0,
        end,
        step3 ? finished : k(1, 2, 0.32, 0.62),
        `${tokens} token${tokens > 1 ? 's' : ''} ÷ ${n(end / 1000, 2)} s = ${n((1000 * tokens) / end, 1)} tokens/s`,
      )
      sum.fade(k(0, 3, 0.62, 0.76) * (1 - k(1, 0, 0, 0.1)))
      const counting = k(1, 1, 0.3, 0.72)
      const gaps = k.on(1, 1) || k.on(1, 2) ? 1 - k(1, 2, 0, 0.12) : 0
      hop.fade(gaps)
      for (let i = 0; i < 20; i++) hop.set(i, { scale: clamp(counting * 20 - i) })
      const counted = Math.max(1, Math.round(counting * 20))
      count.write(counted + (counted > 1 ? t(' intervals', ' intervalles') : t(' interval', ' intervalle'))).fade(gaps * clamp(counting * 25))

      // ---- The place.
      const here = k.step === 0 ? 1 : k.step === 1 ? 1 - k(1, 1, 0, 0.15) : 0
      for (const item of [phone, glass, page, phoneLabel, server, serverLabel, ...slots, spot, go, enter, back]) item.fade(here)
      for (let i = 0; i < 21; i++) page.set(i, { scale: clamp((time - 300 - i * 40 + 6) / 6) })
      work[0].fade(here * (1 - clamp((time - 600) / 40)))
      people[0].fade(here * (1 - clamp((time - 600) / 40)))
      // Leo stops while your prompt is being read.
      const leoTime = (i, pushed, cut) => 20 + 40 * i + (i < 5 ? 0 : i === 5 ? pushed * mix(100, 50, cut) : pushed * 100)
      for (let i = 0; i < 13; i++) work[0].set(i, { color: c.memory, amount: clamp((time - leoTime(i, 1, 0)) / 6) })
      const inesLeaves = k(0, 1, 0.8, 0.94)
      for (let i = 0; i < 5; i++) work[1].set(i, { color: c.memory, amount: clamp((time - 20 - 40 * i + 3) / 6) })
      work[1].fade(here * (1 - inesLeaves))
      people[1].move(0, 0.9 * inesLeaves, 0).fade(here * (1 - inesLeaves))
      const sending = clamp(time / 20)
      const seated = k(0, 2, 0.02, 0.15)
      request.place(seated > 0 ? enter.at(seated) : go.at(sending)).lift(0.5 * 4 * seated * (1 - seated)).fade(here)
      spot.tone(c.base, 1 - bump(k.raw(0, 1), 0.1)).glow(0.5 * bump(k.raw(0, 1), 0.1))
      const reading = clamp((time - 180) / 100)
      spotLabel.write(t('queue ', 'file ') + ms(clamp(time - 20, 0, 160))).fade((k.step ? 1 - k(1, 0, 0, 0.1) : 1) * clamp((time - 20) / 10))
      readLabel.write('prefill ' + ms(reading * 100)).fade((k.step ? 1 - k(1, 0, 0, 0.1) : 1) * clamp(reading * 12))
      input.fade(here * seated)
      for (let i = 0; i < 8; i++) input.set(i, { color: reading < 1 ? c.compute : c.memory, amount: clamp(reading * 3), stretch: 1 + 0.9 * bump(reading, 0.35) })
      input.glow(bump(reading, 0.3))
      back.draw(k(0, 3, 0, 0.06)).fade(here * (k.step ? 1 : k(0, 3, 0, 0.06)))
      const since = time - 280
      const trip = since < 0 || time >= 1100 ? 0 : (since % 40) / 20
      flying.place(back.at(clamp(trip))).fade(trip > 0 && trip < 1 ? here : 0)

      // ---- Twenty requests.
      const rise = k(1, 3, 0.09, 0.28)
      const sort = k(1, 3, 0.32, 0.7)
      const found = k(1, 3, 0.72, 0.8)
      const gone = 1 - k(2, 0, 0, 0.08)
      crowd.forEach((block, i) => {
        const shift = column(rank[i]) - column(i)
        const long = Math.max(H(totals[i]) * rise, 0.001)
        block.object.scale.z = long
        block
          .place(column(i) + shift * sort, 0.17 + 0.9 * Math.sin(Math.PI * sort) * (i % 3) * 0.5, F - long / 2)
          .fade(clamp(rise * 6) * gone)
          .tone(c.compute, rank[i] === 18 ? found : 0)
          .glow(rank[i] === 18 ? 0.3 * found : 0)
      })
      mine.place(mix(column(5), column(rank[5]), sort), 0.5, F - H(1100) * rise - 0.1).fade(rise * gone)
      // The line leaves the 19th column and passes above all the shorter ones.
      const traced = k(1, 3, 0.78, 0.9)
      const reach = Math.max(18.4 * 0.55 * traced, 0.001)
      limit.object.scale.x = reach
      limit.object.position.x = column(18) + 0.21 - reach / 2
      limit.fade(traced > 0.01 ? gone : 0)
      p95.fade(k(1, 3, 0.84, 0.92) * gone)
      places.forEach((label) => label.fade(k(1, 3, 0.68, 0.78) * gone))

      // ---- The slots on the time axis.
      lanes.forEach((lane) => lane.fade(open))
      laneNames.forEach((label) => label.fade(open))
      const pushed = step3 ? 1 - late : 0
      for (let i = 0; i < 13; i++) {
        const at = leoTime(i, pushed, halves)
        leo.set(i, { offset: [X(at) - X(20 + 40 * i), 0, 0], scale: open * clamp((time - at + 6) / 8) })
      }
      const held = step3 ? 1 : 0
      const leoEnd = leoTime(12, pushed, halves)
      leoName.place(X(leoEnd + 45), 0.3, L[0]).fade(held * clamp((time - leoEnd) / 20))
      span(ines, ...upTo(0, 180), held)
      inesName.fade(held * clamp((time - 90) / 30))
      span(empty, ...upTo(180, start), held)
      emptyLabel.place(X((180 + start) / 2), 0.2, L[1]).fade(held * clamp((time - 340) / 30) * clamp((start - 380) / 60))
      const finish = end - 20
      span(mySlot, ...upTo(start, finish), held)
      myName.place(X(Math.max((start + finish) / 2, start + 120)), 0.4, L[1]).fade(held * clamp((time - Math.min((start + finish) / 2, 1400)) / 30))
      // Under the slots: when Ines leaves, and when you take her place if it is later.
      instants[0].fade(held * clamp((time - 180) / 20))
      instants[1].place(X(start), 0.1, L[1] + 0.5).write(ms(start)).fade(held * clamp((time - start) / 20) * clamp((start - 420) / 50))
      const hole = k(2, 2, 0.2, 0.4) * pushed
      span(pauses[0], 180 + 14, leoTime(5, pushed, halves) - 14, hole)
      span(pauses[1], leoTime(5, pushed, halves) + 14, leoTime(6, pushed, halves) - 14, hole * halves)
      pauseLabel
        .place(X((180 + leoTime(5, pushed, halves)) / 2), 0.45, L[0] - 0.5)
        .write(ms(leoTime(5, pushed, halves) - 180))
        .fade(hole)

      // ---- What to look at.
      if (k.on(0, 1)) kit.focus(0.55 * bump(k.raw(0, 1), 0.1), floor, spot, spotLabel, request, people[1], work[1], waited, sent, needle, clock, track, slots[1])
      if (k.on(0, 2)) kit.focus(0.55 * bump(k.raw(0, 2), 0.1), floor, request, input, readLabel, read, needle, clock, track, slots[1])
      if (k.on(2, 2)) kit.focus(0.55 * bump(k.raw(2, 2), 0.18), floor, lanes, leo, leoName, laneNames[0], pauses, pauseLabel, mySlot, read, track)
    },
  }
}

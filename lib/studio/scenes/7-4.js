// Cost of a good answer: the same bill spread over fewer results makes each of them more expensive.
export default function scene(kit) {
  const { t, n, colors: c, mix, stagger, bump } = kit
  const usd = (value, digits = 0) => {
    const text = value.toFixed(digits).replace('.', t('.', ','))
    return t('$' + text, text + ' $')
  }
  // The learner can change the busy part of the hour, or what the extra dollar buys.
  let busy = 3
  let gain = 10
  const plans = [0, 10, 20].map((value) => ({ value, weight: kit.smooth(value === gain ? 1 : 0) }))
  const choose = (value) => {
    gain = value
    plans.forEach((plan) => plan.weight.to(plan.value === value ? 1 : 0))
  }

  const floor = kit.floor({ w: 12.4, d: 6.9, at: [-0.2, 0] })

  // Step 1. One rented hour, cut into nine parts of 400 seconds. Each busy part delivers a million tokens.
  const hour = kit.group()
  const X = (i) => -3.1 + i * 1
  const TIME = -2.1
  const WORK = 1.6
  const TOP = 0.95
  const rack = kit.block({ parent: hour, at: [-4.85, 1.55, -0.2], size: [1.5, 3.1, 1.6], color: c.deep })
  const lights = kit.cells({ parent: hour, at: [-4.85, 1.55, 0.62], cols: 3, rows: 8, plane: 'wall', size: [0.36, 0.2, 0.08], gap: 0.1, color: c.base })
  const server = kit.label({ parent: hour, at: [-4.85, 3.2, -0.2], anchor: 'bottom', text: t('server\n2,500 tokens/s', 'serveur\n2 500 tokens/s') })
  const parts = Array.from({ length: 9 }, (_, i) =>
    kit.block({ parent: hour, at: [X(i), 0.13, TIME], size: [0.94, 0.26, 1.25], color: c.base }),
  )
  const tick = (x, text) => kit.label({ parent: hour, at: [x, 0.8, TIME - 0.4], anchor: 'bottom', size: 's', style: 'plain', color: c.text, text })
  const ticks = [tick(X(0) - 0.3, '0 min'), tick(X(8) + 0.4, '60 min')]
  const cut = tick(X(2) + 0.5, '20 min')
  const millions = Array.from({ length: 9 }, (_, i) =>
    kit.block({ parent: hour, at: [X(i), TOP / 2, WORK], size: [0.88, TOP, 0.88], color: c.compute, face: 'front', text: '1 M', textSize: 0.5 }),
  )
  const THICK = 0.19
  const coins = Array.from({ length: 18 }, (_, j) =>
    kit.block({ parent: hour, at: [X(j >> 1), 0.26 + THICK * ((j % 2) + 0.5), TIME], size: [0.68, THICK - 0.025, 0.68], round: true, color: c.value }),
  )
  const bill = kit.label({ parent: hour, at: [X(4), 1.75, TIME], anchor: 'bottom', size: 'l', color: c.value, text: t('bill: $18', 'facture : 18 $') })
  const division = kit.label({ parent: hour, at: [X(4), 0, WORK + 0.7], anchor: 'top', size: 'l', text: t('$18 ÷ 9 M = $2 per million', '18 $ ÷ 9 M = 2 $ le million') })

  // Steps 2 and 3. One hundred answers. The amber column on each one is its share of the bill.
  const batch = kit.group()
  const CENT = 0.25
  const TALL = 10 * CENT
  const tiles = kit.cells({ parent: batch, at: [0, 0.06, 0], cols: 10, rows: 10, size: [0.76, 0.12, 0.46], gap: 0.08, color: c.metal })
  const shares = kit.cells({ parent: batch, at: [0, 0.12 + TALL / 2, 0], cols: 10, rows: 10, size: [0.4, TALL, 0.26], color: c.value, gap: 0 })
  // Columns stand on tiles, so they take the spacing of the tiles.
  shares.homes.forEach((p, i) => p.set(tiles.homes[i].x, 0, tiles.homes[i].z))
  const front = 2.95
  const left = tiles.homes[3].x + 0.42
  const right = tiles.homes[8].x
  const each = kit.label({ parent: batch, at: [left, 0, front], anchor: 'top', size: 'l', text: t('$2 ÷ 100 answers = $0.02', '2 $ ÷ 100 réponses = 0,02 $') })
  const wrong = kit.label({ parent: batch, at: [5.3, 1.6, -1.6], to: [right, 0.15, -1.6], color: c.alert, text: t('12 wrong', '12 fausses') })
  const late = kit.label({ parent: batch, at: [5.5, 1, 1.5], to: [right + 0.84, 0.15, 1.1], color: c.alert, text: t('8 too late', '8 en retard') })
  const extra = kit.label({ parent: batch, at: [right + 0.4, 0.45 + TALL, -2.3], anchor: 'bottom', size: 'l', color: c.value, text: t('+$1 ÷ 10 more = $0.10', '+1 $ ÷ 10 de plus = 0,10 $') })
  const mean = kit.label({ parent: batch, at: [left - 0.8, 1.3, -2.7], anchor: 'bottom', text: t('average: $3 ÷ 90 = $0.033', 'moyenne : 3 $ ÷ 90 = 0,033 $') })

  // One failed answer gets three new attempts. A verifier adds up the invoice and keeps the attempt that matches.
  const HOME = 58
  const seat = tiles.home(HOME)
  const CARD = [0, 1.85, 3.7].map((x) => x + 0.52)
  const AMOUNT = [372, 327, 312]
  const RIGHT = 2
  const invoice = kit.block({ parent: batch, at: [-1.98, 2.2, 1], size: [1.8, 1.7, 0.12], color: c.text, face: 'front', text: t('€260\n+ €52', '260 €\n+ 52 €'), textSize: 0.44 })
  const invoiceLabel = kit.label({ parent: batch, at: [-1.98, 3.14, 1], anchor: 'bottom', text: t('invoice', 'facture') })
  const tries = AMOUNT.map((amount, i) =>
    kit.block({ parent: batch, at: [CARD[i], 1.8, 1], size: [1.6, 0.9, 0.16], color: c.metal, face: 'front', text: t('€' + amount, amount + ' €'), textSize: 0.46 }),
  )
  const verifier = kit.block({ parent: batch, at: [CARD[0], 2.74, 1], size: [2.6, 0.6, 0.4], color: c.base, face: 'front', text: '260 + 52 = …', textSize: 0.36 })
  const verifierLabel = kit.label({ parent: batch, at: [CARD[0], 3.14, 1], anchor: 'bottom', color: c.compute, text: t('verifier', 'vérificateur') })
  const budget = kit.token({ parent: batch, at: [left, 2.5, 0], size: 'l', text: '+1 $' })

  const rent = { on: [hour], yaw: -9, pitch: 33, pad: 0.03 }
  const table = { on: [tiles, each, wrong, late, [-4.2, 0, -2.7, 4.2, 0.9, 2.7]], yaw: -16, pitch: 38, pad: 0.03 }
  const zoom = { on: [tries, invoice, invoiceLabel, [-2.9, 0.7, 1, 5.55, 3.7, 1]], yaw: -8, pitch: 14 }
  const whole = { on: [tiles, each, extra, mean, [-4.2, 0, -2.7, 4.2, 0.9, 2.7]], yaw: -16, pitch: 34, pad: 0.03 }

  return {
    steps: [
      {
        title: t('One hour, one bill', 'Une heure, une facture'),
        beats: [
          {
            shot: rent,
            say: t(
              'You rent a server for one hour. The meter adds $1 coins, one after the other, up to **$18**.',
              'Tu loues un serveur pour une heure. Le compteur ajoute des pièces de 1 $, l’une après l’autre, jusqu’à **18 $**.',
            ),
          },
          {
            say: t(
              'It works the whole hour at 2,500 tokens per second. It delivers **9 million** tokens.',
              'Il travaille toute l’heure, à 2 500 tokens par seconde. Il livre **9 millions** de tokens.',
            ),
          },
          {
            say: t(
              'Spread the 18 coins over the 9 blocks. One million tokens costs **$2**.',
              'On répartit les 18 pièces sur les 9 blocs. Un million de tokens coûte **2 $**.',
            ),
          },
          {
            say: t(
              'In a quiet hour, it works 20 minutes only. Same bill, 3 blocks: a million now costs **$6**.',
              'Pendant une heure creuse, il ne travaille que 20 minutes. Même facture, 3 blocs : le million coûte **6 $**.',
            ),
          },
        ],
      },
      {
        title: t('Count the useful answers', 'Compter les réponses utiles'),
        beats: [
          {
            shot: table,
            say: t(
              'Now the model reads 100 invoices for $2 in total. Each answer carries **2 cents** of the bill.',
              'Le modèle lit maintenant 100 factures pour 2 $ en tout. Chaque réponse porte **2 centimes** de la dépense.',
            ),
          },
          {
            say: t(
              'Check them. 12 amounts are wrong and 8 arrive too late. Their cents are **spent anyway**.',
              'On vérifie. 12 montants sont faux et 8 arrivent trop tard. Leurs centimes sont **dépensés quand même**.',
            ),
          },
          {
            say: t(
              'The 80 useful answers must carry the whole bill. Each success costs 2 ÷ 80 = **$0.025**.',
              'Les 80 réponses utiles portent alors toute la dépense. Chaque réussite coûte 2 ÷ 80 = **0,025 $**.',
            ),
          },
        ],
      },
      {
        title: t('Pay for more computing', 'Payer plus de calcul'),
        beats: [
          {
            shot: zoom,
            say: t(
              '**Test-time compute**: the model proposes several amounts per invoice. A verifier keeps the one that adds up.',
              '**Test-time compute** : le modèle propose plusieurs montants par facture. Un vérificateur garde celui qui tombe juste.',
            ),
          },
          {
            shot: whole,
            say: t(
              'The bill rises by $1 and 10 more answers become useful. On average, a success costs **$0.033**.',
              'La dépense monte de 1 $ et 10 réponses de plus deviennent utiles. En moyenne, une réussite coûte **0,033 $**.',
            ),
          },
          {
            say: t(
              'Now look at the extra dollar alone. It buys 10 successes at **$0.10** each, four times the price of the first 80.',
              'Regarde seulement le dollar ajouté. Il achète 10 réussites à **0,10 $** chacune, quatre fois plus cher que les 80 premières.',
            ),
          },
        ],
      },
    ],
    explore: [2, 2, 1],
    hint: t(
      'Change what the extra dollar buys. How high will its columns be? Then see an hour that is almost empty.',
      'Change ce que le dollar ajouté rapporte. Quelle hauteur auront ses colonnes ? Regarde ensuite une heure presque vide.',
    ),
    buttons: [
      ...[
        [10, t('$1 for 10 more', '1 $ pour 10 de plus'), t('$1 ÷ 10 = $0.10 per extra success. Worth it only if a good answer is worth more than that.', '1 $ ÷ 10 = 0,10 $ par réussite ajoutée. Le gain ne vaut son prix que si une bonne réponse vaut davantage.')],
        [20, t('$1 for 20 more', '1 $ pour 20 de plus'), t('Every answer is now useful. $1 ÷ 20 = $0.05 per extra success, half as much.', 'Toutes les réponses sont utiles. 1 $ ÷ 20 = 0,05 $ par réussite ajoutée, deux fois moins.')],
        [0, t('Same errors again', 'Les mêmes erreurs'), t('The candidates repeat the same mistakes. The extra dollar is spent on 20 useless answers.', 'Les candidats répètent les mêmes erreurs. Le dollar ajouté paie 20 réponses toujours inutiles.')],
      ].map(([value, label, message]) => ({
        label,
        on: () => busy === 3 && gain === value,
        run() {
          busy = 3
          choose(value)
          kit.goto(2, 2)
          kit.say(message)
        },
      })),
      {
        label: t('Server busy 7 min in 60', 'Serveur actif 7 min sur 60'),
        on: () => busy === 1,
        run() {
          busy = 1
          kit.play(0, 3)
          kit.say(t('In about 7 minutes, it delivers a single million. That million carries the whole bill: $18 instead of $2.', 'En 7 minutes environ, il livre un seul million. Ce million porte toute la facture : 18 $ au lieu de 2 $.'))
        },
      },
    ],
    reset() {
      busy = 3
      gain = 10
      plans.forEach((plan) => plan.weight.set(plan.value === gain ? 1 : 0))
    },
    update(k) {
      // Step 1. The meter fills the hour with coins, work fills it with tokens.
      hour.fade(1 - k(1, 0, 0, 0.12))
      const run = k.raw(0, 0, 0.18, 0.85)
      const quiet = k(0, 3, 0.1, 0.24)
      const work = k.raw(0, 1, 0.15, 0.82)
      parts.forEach((part, i) => {
        const done = stagger(work, i, 9, 0.2)
        const idle = i >= busy ? quiet : 0
        part.tone(idle > 0.5 ? c.alert : c.compute, idle > 0.5 ? (idle - 0.5) * 1.6 : done * (1 - 2 * idle)).glow(0.35 * done * (1 - idle))
      })
      for (let i = 0; i < 24; i++)
        lights.set(i, { color: c.compute, amount: k.on(0, 1) || k.on(0, 2) || k.on(0, 3) ? (Math.sin(k.seconds * 5 + i * 2.4) > -0.2 ? 1 : 0.25) * (1 - 0.85 * quiet) * k(0, 1, 0.05, 0.15) : 0 })
      const speed = k(0, 1, 0.04, 0.12) > 0.5
      server.write([t('server', 'serveur'), speed ? t('\n2,500 tokens/s', '\n2 500 tokens/s') : ''].join(''))
      cut.write(busy === 3 ? '20 min' : '7 min').place(X(busy - 1) + (busy === 3 ? 0.5 : 0.95), 0.35, TIME - 0.4).fade(quiet)
      if (busy === 1) ticks[0].fade(1 - quiet)
      bill.write(t('bill: ', 'facture : ') + usd(Math.round(18 * run))).fade(k(0, 0, 0.1, 0.18))
      millions.forEach((block, i) => {
        const out = stagger(work, i, 9, 0.2)
        const gone = i >= busy ? k(0, 3, 0.16, 0.34) : 0
        block.move(0, 0, (TIME - WORK) * (1 - out)).size(Math.max(0.01, mix(0.5, 1, out) * (1 - 0.6 * gone))).fade(Math.min(1, out * 6) * (1 - gone))
      })
      coins.forEach((coin, j) => {
        const own = j >> 1
        const spare = j - 2 * busy
        const born = stagger(run, j, 18, 0.2)
        const share = stagger(k.raw(0, 2, 0.15, 0.82), j, 18, 0.65)
        const move = spare < 0 ? 0 : stagger(k.raw(0, 3, 0.36, 0.88), spare, 18 - 2 * busy, 0.65)
        const on = TOP + THICK * ((j % 2) + 0.5)
        const to = spare < 0 ? [X(own), on] : [X(spare % busy), TOP + THICK * (2.5 + Math.floor(spare / busy))]
        const y = mix(mix(0.26 + THICK * ((j % 2) + 0.5), on, share), to[1], move)
        coin
          .place(mix(X(own), to[0], move), y + 0.9 * (1 - born) + 3.6 * share * (1 - share) + 4 * move * (1 - move), mix(TIME, WORK, share))
          .fade(Math.min(1, born * 4))
      })
      // The label counts the millions, then divides the bill by them.
      const now = quiet > 0.5 ? busy : 9
      const delivered = millions.filter((_, i) => stagger(work, i, 9, 0.2) > 0.9).length
      const shared = k(0, 2, 0.74, 0.86)
      division
        .write(
          shared > 0.5
            ? [[usd(18), c.value], ' ÷ ', [now + ' M', c.compute], ' = ', [usd(18 / now), c.value], t(' per million', ' le million')]
            : [[delivered + ' M', c.compute], t(' tokens', ' de tokens')],
        )
        .place(quiet > 0.5 ? X(4.6) : X(4), 0, WORK + (quiet > 0.5 ? 1.2 : 0.7))
        .fade(
          k(0, 1, 0.24, 0.32) *
            (k.on(0, 2) ? Math.abs(1 - 2 * shared) : 1) *
            (k.on(0, 3) ? Math.max(1 - k(0, 3, 0.1, 0.2), k(0, 3, 0.8, 0.9)) : 1),
        )

      // Step 2. Each answer first carries 2 cents. Then the useful ones carry the cents of the others.
      batch.fade(k(1, 0, 0.06, 0.18))
      const rise = k.raw(1, 0, 0.22, 0.85)
      const check = k.raw(1, 1, 0.12, 0.7)
      const carry = k(1, 2, 0.15, 0.75)
      const pour = k(2, 1, 0.5, 0.78)
      const split = k(2, 2, 0.15, 0.7)
      const fixing = k.raw(2, 1, 0.12, 0.5)
      for (let i = 0; i < 100; i++) {
        const col = i % 10
        const row = Math.floor(i / 10)
        const useful = col < 8
        const order = (col - 8) * 10 + row
        const slow = order >= 12
        let repaired = 0
        let after = 0
        let alone = 0
        let waste = 0
        for (const { value, weight } of plans) {
          const w = weight.value
          const good = useful || order < value
          if (!useful && good) repaired += w * stagger(fixing, order, value, 0.5)
          if (good) after += (w * 300) / (80 + value)
          alone += w * (useful ? 2.5 : good ? 100 / value : value ? 0 : 5)
          if (!useful && !value) waste += w
        }
        const seen = stagger(check, col, 10, 0.3)
        tiles.set(i, { color: useful || repaired > 0.5 ? c.compute : c.alert, amount: (useful || repaired > 0.5 ? 0.8 : slow ? 0.45 : 0.95) * seen * (repaired > 0 && !useful ? Math.abs(2 * repaired - 1) : 1) })
        // The cents of a useless answer fly to a useful one in the same row.
        const go = useful ? 0 : stagger(k.raw(1, 2, 0.12, 0.72), order, 20, 0.6)
        const flying = go > 0 && go < 1
        const own = 2 * stagger(rise, col, 10, 0.4)
        const first = useful ? mix(own, 2.5, carry) : go < 1 ? own : 0
        const cents = mix(mix(first, after, pour), alone, split)
        const away = flying ? tiles.homes[row * 10 + ((order * 3) % 8)].x - tiles.homes[i].x : 0
        shares.set(i, {
          stretch: cents / 10,
          scale: cents > 0.02 ? mix(1, 0.6, flying ? go : 0) : 0,
          offset: flying ? [away * go, 5 * go * (1 - go), 0] : null,
          color: waste > 0.5 ? c.alert : c.base,
          amount: waste > 0.5 ? split : useful ? 0.35 * split : 0,
        })
      }
      const divided = carry > 0.5
      // First the name of the tiles, then the division. The text changes while the label is hidden.
      const counted = k(1, 0, 0.72, 0.86)
      each
        .write(
          counted > 0.5
            ? [[usd(2), c.value], ' ÷ ', [divided ? t('80 useful', '80 utiles') : t('100 answers', '100 réponses'), divided ? c.compute : c.text], ' = ', [usd(divided ? 0.025 : 0.02, divided ? 3 : 2), c.value]]
            : [t('100 invoices for ', '100 factures pour '), [usd(2), c.value]],
        )
        .fade(
          k(1, 0, 0.1, 0.2) *
            (k.on(1, 0) ? Math.abs(1 - 2 * counted) : 1) *
            (k.on(1, 2) ? Math.min(1, 3 * Math.abs(2 * carry - 1)) : k.step === 2 ? (k.on(2, 0) ? 1 - k(2, 0, 0, 0.1) : k.on(2, 1) ? 0 : split) : 1),
        )
      const failing = k(1, 1, 0.68, 0.8) * (1 - k(2, 0, 0, 0.1))
      wrong.fade(failing)
      late.fade(failing)

      // Step 3. Three attempts for one invoice, then the effect of the extra dollar on the whole batch.
      const spread = k.raw(2, 0, 0.12, 0.42)
      const land = k(2, 1, 0.05, 0.2)
      const slide = [k(2, 0, 0.54, 0.6), k(2, 0, 0.7, 0.76)]
      const verdict = [k(2, 0, 0.47, 0.52), k(2, 0, 0.62, 0.67), k(2, 0, 0.79, 0.85)]
      const leaving = 1 - k(2, 1, 0, 0.1)
      tries.forEach((card, i) => {
        const up = stagger(spread, i, 3, 0.4)
        const down = i === RIGHT ? land : 0
        const u = up * (1 - down)
        card
          .place(mix(seat.x, CARD[i], u), mix(0.2, 1.8, u), mix(seat.z, 1, u))
          .size(mix(0.2, 1, u))
          .fade(Math.min(1, up * 4) * (i === RIGHT ? 1 - k(2, 1, 0.18, 0.22) : leaving))
          .tone(i === RIGHT ? c.compute : c.alert, 0.85 * verdict[i])
          .glow(i === RIGHT ? 0.5 * verdict[i] : 0)
      })
      invoice.fade(k(2, 0, 0.04, 0.14) * leaving)
      invoiceLabel.fade(k(2, 0, 0.04, 0.14) * leaving)
      const tested = slide[1] > 0.5 ? 2 : slide[0] > 0.5 ? 1 : 0
      const at = mix(mix(CARD[0], CARD[1], slide[0]), CARD[2], slide[1])
      const seen = k(2, 0, 0.36, 0.43) * leaving
      verifier
        .place(at, 2.74, 1)
        .write(
          verdict[tested] > 0.5
            ? ['260 + 52 ', [tested === RIGHT ? '=' : '≠', tested === RIGHT ? c.compute : c.alert], ' ' + AMOUNT[tested]]
            : '260 + 52 = …',
        )
        .fade(seen)
      verifierLabel.place(at, 3.14, 1).fade(seen)
      if (k.since(2, 0)) kit.focus(0.85 * k(2, 0, 0.02, 0.3) * (1 - k(2, 1, 0, 0.2)), tries, invoice, invoiceLabel, verifier, verifierLabel)
      const add = k(2, 1, 0.3, 0.55)
      budget.write('+' + usd(1)).place(left, mix(2.7, 0.7, add), 0).fade(k(2, 1, 0.16, 0.26) * (1 - k(2, 1, 0.5, 0.6)))
      const successes = 80 + gain
      mean
        .write([t('average: ', 'moyenne : '), [usd(3), c.value], ' ÷ ', [String(successes), c.compute], ' = ', [usd(3 / successes, gain ? 3 : 4), c.value]])
        .fade(k(2, 1, 0.74, 0.86))
      const lift = gain ? (100 / gain) * CENT : 5 * CENT
      extra
        .write(gain ? [[`+${usd(1)}`, c.value], ' ÷ ', [gain + t(' more', ' de plus'), c.compute], ' = ', [usd(1 / gain, 2), c.value]] : [[t('+$1 wasted', '+1 $ perdu'), c.alert]], gain ? c.value : c.alert)
        .place(right + 0.4, 0.45 + lift, -2.3)
        .fade(k(2, 2, 0.6, 0.75))
    },
  }
}

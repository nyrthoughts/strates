// Teach a response and a preference. A rule decides the good reply, a demonstration teaches it word by word,
// then two hanging columns compare two whole replies: the shorter the column, the more probable the reply.
export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, stagger, bump } = kit
  const HOLE = '#0b1b29'
  const sigmoid = (v) => 1 / (1 + Math.exp(-v))
  const signed = (v) => (v > 0.005 ? '+' : '') + n(v, 1)
  const tag = (name, value) => name + t(': ', ' : ') + value
  const percent = (v, digits = 0) => n(v * 100, digits) + t('%', ' %')
  // A tile that turns over to show another text.
  const flip = (tile, k, before, after) => tile.turn((k < 0.5 ? k : k - 1) * Math.PI).write(k < 0.5 ? before : after)

  // ---- Step 1. Three requests that differ by one piece.
  const policy = kit.group()
  const CX = [-3.75, 0, 3.75]
  const SY = [1.72, 0.55, -0.62]
  const askTile = kit.block({ parent: policy, at: [0, 3.1, 0.1], size: [10.9, 0.8, 0.4], face: 'front', text: t('“How much per day?”', '« Combien par jour ? »'), textSize: 0.46 })
  const names = [t('city', 'ville'), t('date', 'date'), t('rate sheet', 'fiche tarif')]
  const values = ['Lyon', t('May 1', '1er mai'), t('Sheet B: €8', 'Fiche B : 8 €')]
  const tints = [c.value, c.value, c.memory]
  const cards = CX.map((x) => kit.block({ parent: policy, at: [x, 0.55, 0], size: [3.4, 3.8, 0.3], color: '#24405a', radius: 0.1 }))
  const holes = CX.map((x) =>
    SY.map((y, j) => kit.block({ parent: policy, at: [x, y, 0.13], size: [2.96, 0.98, 0.08], color: HOLE, radius: 0.03, face: 'front', text: names[j], textSize: 0.36, textColor: c.muted })),
  )
  const pieces = CX.map((x) =>
    SY.map((y, j) => kit.block({ parent: policy, at: [x, y, 0.36], size: [2.84, 0.86, 0.42], color: tints[j], face: 'front', text: values[j], textSize: j === 2 ? 0.38 : 0.44 })),
  )
  const drops = CX.map((x) => kit.path([[x, -1.36, 0.1], [x, -1.72, 0.1]], { parent: policy, color: c.muted, width: 0.05, arrow: true }))
  const answers = [t('€8 per day\nsource: sheet B', '8 € par jour\nsource : fiche B'), t('Which city?', 'Quelle ville ?'), t('Price to be\nconfirmed', 'Prix à\nconfirmer')]
  const replies = CX.map((x, i) =>
    kit.block({ parent: policy, at: [x, -2.55, 0.15], size: [3.4, 1.15, 0.42], face: 'front', text: '?', textSize: i === 1 ? 0.46 : 0.38 }),
  )
  const ticks = CX.map((x) => kit.token({ parent: policy, at: [x + 1.2, -1.66, 0.5], color: c.text, size: 'm', text: '✓' }))

  // ---- Step 2. One conversation, cut into tokens.
  const track = kit.group()
  const P = 1.62
  const px = (i) => (i - 2.5) * P
  const prompt = t(['rider', 'How', 'much', 'per', 'day?', 'Lilo'], ['client', 'Combien', 'par', 'jour', '?', 'Lilo'])
  const ideal = t(['Which', 'city', '?', 'end'], ['Quelle', 'ville', '?', 'fin'])
  const context = prompt.map((word, i) =>
    kit.block({ parent: track, at: [px(i), 2.62, 0.15], size: [1.52, 0.84, 0.4], color: i === 0 || i === 5 ? c.metal : c.base, face: 'front', text: word, textSize: 0.38 }),
  )
  const reader = kit.block({ parent: track, at: [0, 1.66, 0.1], size: [6 * P - 0.1, 0.56, 0.5], color: c.weight, face: 'front', text: t('model', 'modèle'), textSize: 0.34 })
  const target = ideal.map((word, i) =>
    kit.block({ parent: track, at: [px(i), 0.66, 0.15], size: [1.52, 0.94, 0.4], color: c.compute, face: 'front', text: word, textSize: 0.36 }),
  )
  const unscored = kit.block({ parent: track, at: [0, 3.36, 0.1], size: [6 * P - 0.1, 0.5, 0.3], color: c.deep, face: 'front', text: t('6 tokens read, not scored', '6 tokens lus, pas notés'), textSize: 0.32, textColor: c.text })
  const scored = kit.block({ parent: track, at: [px(4.5), 0.66, 0.1], size: [2 * P - 0.1, 0.94, 0.3], color: c.deep, face: 'front', text: t('3 tokens + end\n= 4 targets', '3 tokens + fin\n= 4 cibles'), textSize: 0.32, textColor: c.text })
  // The model gave these probabilities to the good token. The loss is −ln: −ln(0.45) = 0.8, and so on.
  const chances = [0.45, 0.55, 0.67, 0.82]
  const losses = [0.8, 0.6, 0.4, 0.2]
  const TALL = 2.5 // height of 100%, and of one unit of loss
  const BASE = -2.75
  const ground = kit.block({ parent: track, at: [px(1.5), BASE - 0.09, 0.1], size: [4 * P - 0.1, 0.16, 0.6], color: c.base })
  const tubes = chances.map((_, i) => kit.block({ parent: track, at: [px(i), BASE + TALL / 2, -0.05], size: [1.24, TALL, 0.2], color: HOLE }))
  const levels = chances.map((_, i) => kit.block({ parent: track, at: [px(i), BASE + TALL / 2, 0.1], size: [1.1, TALL, 0.3], color: c.compute }))
  const chanceTags = chances.map((v, i) => kit.label({ parent: track, at: [px(i), BASE + v * TALL + 0.04, 0.4], anchor: 'bottom', style: 'plain', size: 'm', text: percent(v) }))
  const costs = losses.map((_, i) => kit.block({ parent: track, at: [px(i), BASE + (0.8 * TALL) / 2, 0.15], size: [1.1, 0.8 * TALL, 0.4], color: c.alert }))
  const costTags = losses.map((v, i) => kit.label({ parent: track, at: [px(i), BASE + v * TALL + 0.04, 0.4], anchor: 'bottom', style: 'plain', size: 'm', text: n(v, 1) }))
  const total = kit.block({ parent: track, at: [px(4.5), -0.78, 0.1], size: [2 * P - 0.1, 1.15, 0.35], color: c.deep, face: 'front', text: t('0.8 + 0.6 + 0.4\n+ 0.2 = 2', '0,8 + 0,6 + 0,4\n+ 0,2 = 2'), textSize: 0.36, textColor: c.text })
  const mean = kit.block({ parent: track, at: [px(4.5), -2.18, 0.1], size: [2 * P - 0.1, 1.2, 0.4], color: c.value, face: 'front', text: t('2 ÷ 4 = 0.5', '2 ÷ 4 = 0,5'), textSize: 0.46 })

  // ---- Step 3. Two whole replies, weighed by a frozen reference and by the model in training.
  const pairs = kit.group()
  const U = 0.56 // height of one unit of log probability
  const ZERO = 2.9
  const COL = [[-4.05, -2.15], [2.15, 4.05]]
  const SHARE = [[1.5, 1.3, 1.1, 1.1], [1.5, 1.3, 1.2]]
  const TOTAL = [5, 4]
  const WORDS = [ideal, t(['€', '6', 'end'], ['6', '€', 'fin'])]
  const SKIN = ['#3fbfa5', '#e8a052']
  const HUE = [c.compute, c.value]
  const beams = [
    kit.block({ parent: pairs, at: [-3.1, 3.2, 0.1], size: [3.95, 0.58, 0.55], face: 'front', text: t('frozen reference', 'référence figée'), textSize: 0.36 }),
    kit.block({ parent: pairs, at: [3.1, 3.2, 0.1], size: [3.95, 0.58, 0.55], color: c.weight, face: 'front', text: t('model to train', 'modèle à entraîner'), textSize: 0.36 }),
  ]
  const FULL = 1.5
  const chain = COL.map((xs) =>
    xs.map((x, r) => WORDS[r].map((word) => kit.block({ parent: pairs, at: [x, 0, 0.1], size: [1.62, FULL, 0.42], color: SKIN[r], face: 'front', text: word, textSize: 0.32 }))),
  )
  const pans = COL.map((xs) => xs.map((x, r) => kit.block({ parent: pairs, at: [x, 0.1, 0.2], size: [1.76, 0.56, 0.6], color: HUE[r], face: 'front', text: r ? 'B' : 'A', textSize: 0.38 })))
  const axis = kit.path([[0, -0.95, 0], [0, 2.75, 0]], { parent: pairs, color: c.muted, width: 0.03, arrow: true })
  const likely = kit.label({ parent: pairs, at: [0, 3.2, 0.2], anchor: 'bottom', style: 'plain', size: 's', color: c.muted, text: t('more\nprobable', 'plus\nprobable') })
  const LINE = 10.1
  const marks = [4, 5].map((v) => kit.block({ parent: pairs, at: [0, ZERO - v * U, -0.25], size: [LINE, 0.035, 0.03], color: c.muted, shadow: false }))
  const markTags = [0, 4, 5].map((v) => kit.label({ parent: pairs, at: [0.12, ZERO - v * U, 0.1], anchor: 'left', style: 'plain', size: 's', color: c.muted, text: n(v ? -v : 0) }))
  // Rounded before the subtraction, so the line is true at every moment of the movement.
  const tenth = (v) => Math.round(v * 10) / 10 || 0
  const gapText = (a, b) => t('gap A − B', 'écart A − B') + `\n${n(tenth(a), 1)} − (${n(tenth(b), 1)}) = ${signed(tenth(tenth(a) - tenth(b)))}`
  const gaps = [-3.1, 3.1].map((x) => kit.block({ parent: pairs, at: [x, -1.88, 0.1], size: [3.95, 0.94, 0.4], face: 'front', text: gapText(-5, -4), textSize: 0.36 }))
  const LOW = -3
  const deltaTile = kit.block({ parent: pairs, at: [-4, LOW, 0.1], size: [2.1, 0.92, 0.4], color: c.value, face: 'front', text: 'Δ = 1 − (−1)\n= 2', textSize: 0.33 })
  const betaTile = kit.block({ parent: pairs, at: [-1.8, LOW, 0.1], size: [2.1, 0.92, 0.4], face: 'front', text: `β = ${n(0.5)}\nβ × Δ = 1`, textSize: 0.34 })
  const G = { x: -0.6, w: 3.85 }
  const gauge = kit.block({ parent: pairs, at: [G.x + G.w / 2, LOW, 0], size: [G.w, 0.92, 0.3], color: HOLE })
  const fill = kit.block({ parent: pairs, at: [G.x + G.w / 2, LOW, 0.12], size: [G.w, 0.8, 0.4], color: c.compute })
  const score = kit.block({ parent: pairs, at: [G.x + G.w / 4, LOW, 0.14], size: [1.9, 0.8, 0.4], face: 'front', text: `score\n${percent(0.5)}`, textSize: 0.32, shadow: false })
  score.mesh.visible = false
  const half = kit.block({ parent: pairs, at: [G.x + G.w / 2, LOW, 0.2], size: [0.05, 0.98, 0.42], color: c.text })
  const halfTag = kit.label({ parent: pairs, at: [G.x + G.w / 2, LOW - 0.5, 0.3], anchor: 'top', style: 'plain', size: 's', color: c.muted, text: percent(0.5) })
  const lossTile = kit.block({ parent: pairs, at: [4.22, LOW, 0.1], size: [1.7, 0.92, 0.4], color: c.alert, face: 'front', text: t('loss\n0.693', 'perte\n0,693'), textSize: 0.36 })
  const travel = [kit.token({ parent: pairs, at: [-3.1, -1.8, 0.8], text: '−1' }), kit.token({ parent: pairs, at: [3.1, -1.8, 0.8], text: '+1' })]
  // The two replies before they are weighed.
  const question = kit.block({ parent: pairs, at: [0, 2.95, 0.1], size: [8.9, 0.76, 0.4], face: 'front', text: t('“How much per day?”', '« Combien par jour ? »'), textSize: 0.42 })
  const ROW = [1.55, 0.15]
  const initials = [0, 1].map((r) => kit.block({ parent: pairs, at: [-3.95, ROW[r], 0.15], size: [0.95, 0.86, 0.5], color: HUE[r], face: 'front', text: r ? 'B' : 'A', textSize: 0.5 }))
  const crown = kit.block({ parent: pairs, at: [0, -1.25, 0.15], size: [8.9, 0.8, 0.4], color: c.deep, face: 'front', text: t('reviewer: A is better than B', 'relectrice : A est meilleure que B'), textSize: 0.38, textColor: c.text })

  // ---- Step 4. A fresh test, in three piles.
  const test = kit.group()
  const TX = [-3.45, 0, 3.45]
  const piles = t(['complete', 'no city', 'no rate sheet'], ['complètes', 'sans ville', 'sans fiche'])
  const outOf = (count) => `${count} ${t('out of', 'sur')} 3`
  const cityTile = t('Which city?', 'Quelle ville ?')
  const wanted = [
    [t('Lyon, May 3', 'Lyon, 3 mai'), t('€8, sheet B', '8 €, fiche B')],
    [t('Lille, May 2', 'Lille, 2 mai'), t('€6, sheet C', '6 €, fiche C')],
    [t('Lyon, April 12', 'Lyon, 12 avril'), t('€6, sheet A', '6 €, fiche A')],
  ]
  const cityless = [t('May 3', '3 mai'), t('June 5', '5 juin'), t('June 20', '20 juin')].map((d) => [d, cityTile])
  const undocumented = [t('Nice, May 3', 'Nice, 3 mai'), t('Brest, June 5', 'Brest, 5 juin'), t('Nice, June 20', 'Nice, 20 juin')].map((d) => [d, t('To be confirmed', 'À confirmer')])
  const cases = [wanted, cityless, undocumented]
  const plates = [
    t('9 requests the model has never seen', '9 demandes jamais vues'),
    t('model that always answers “Which city?”', 'modèle qui répond toujours « Quelle ville ? »'),
    t('model that follows the rule', 'modèle qui suit la règle'),
  ]
  const boss = kit.block({ parent: test, at: [0, -3.3, 0.1], size: [10.2, 0.66, 0.45], face: 'front', text: plates[0], textSize: 0.38 })
  const heads = TX.map((x, i) => kit.block({ parent: test, at: [x, -4.24, 0.1], size: [3.3, 1.02, 0.4], face: 'front', text: `${piles[i]}\n${outOf('?')}`, textSize: 0.39 }))
  const CY = (j) => -5.45 - j * 1.42
  const asks = cases.map((list, i) => list.map(([text], j) => kit.block({ parent: test, at: [TX[i] - 0.12, CY(j), 0.05], size: [3.05, 0.6, 0.3], face: 'front', text, textSize: 0.34 })))
  const says = cases.map((list, i) => list.map((_, j) => kit.block({ parent: test, at: [TX[i] + 0.12, CY(j) - 0.62, 0.12], size: [3.05, 0.6, 0.34], color: c.deep, face: 'front', text: '', textSize: 0.34 })))

  // ---- The learner's settings: the two log probabilities of the model, and β.
  const logA = kit.smooth(-4)
  const logB = kit.smooth(-5)
  const beta = kit.smooth(0.5)
  const pct = (v) => percent(v, 1)
  const numbers = () => {
    const d = logA.target - logB.target + 1
    const s = sigmoid(beta.target * d)
    return { d, s, loss: -Math.log(s) }
  }
  const choose = (a, b) => {
    const same = logA.target === a && logB.target === b
    logA.to(same ? -4 : a)
    logB.to(same ? -5 : b)
    return !same
  }

  const wide = { on: [askTile, cards, replies, ticks], yaw: -10, pitch: 6 }
  const talk = { on: [context, reader, target], yaw: -8, pitch: 7 }
  const words = { on: [unscored, context, reader, target, ground, total, mean], yaw: -8, pitch: 7 }
  const two = { on: [question, initials, crown], yaw: -8, pitch: 6 }
  const alone = { on: [[-5.2, -0.95, -0.2, 0.6, 3.55, 0.5], likely], yaw: -7, pitch: 5 }
  const weigh = { on: [beams, likely, gaps, deltaTile, lossTile, gauge, halfTag], yaw: -7, pitch: 5 }
  const exam = { on: [boss, heads, says], yaw: -8, pitch: 6 }
  const whole = { on: [beams, gaps, deltaTile, lossTile, gauge, heads], yaw: -7, pitch: 4 }

  return {
    steps: [
      {
        title: t('A rule you can check', 'Une règle que l’on peut vérifier'),
        beats: [
          {
            shot: wide,
            say: t(
              'A price needs three pieces: the city, the date and the rate sheet. All three are here: **give the price**.',
              'Un prix demande trois pièces : la ville, la date et la fiche tarif. Les trois sont là : **donne le prix**.',
            ),
          },
          {
            say: t(
              'Copy this case and remove only the city. The right reply is no longer a price, it is **a question**.',
              'Copie ce cas et enlève seulement la ville. La bonne réponse n’est plus un prix, c’est **une question**.',
            ),
          },
          {
            say: t(
              'Put the city back and remove the rate sheet. The honest reply is now **a price to be confirmed**.',
              'Remets la ville et enlève la fiche. La réponse honnête devient **un prix à confirmer**.',
            ),
          },
          {
            say: t(
              'One missing piece, one different reply. A reviewer can check each case against this **rule**.',
              'Une pièce manque, la réponse change. Une relectrice peut contrôler chaque cas avec cette **règle**.',
            ),
          },
        ],
      },
      {
        title: t('Imitate a good reply', 'Imiter une bonne réponse'),
        beats: [
          {
            shot: talk,
            say: t(
              '**Supervised fine-tuning**, or SFT, shows a full conversation. “rider” and “Lilo” say who is speaking, “end” closes the reply.',
              'L’**ajustement supervisé**, ou SFT, montre une conversation entière. « client » et « Lilo » disent qui parle, « fin » clôt la réponse.',
            ),
          },
          {
            shot: words,
            say: t(
              'The good reply is hidden. For each token, the model reads **what comes before** and gives the good word a probability.',
              'La bonne réponse est cachée. Pour chaque token, le modèle lit **ce qui précède** et donne une probabilité au bon mot.',
            ),
          },
          {
            say: t(
              'The less probable the good word was, the higher the **loss**: 45% costs 0.8. The question is not scored.',
              'Moins le bon mot était probable, plus la **perte** est haute : 45 % coûte 0,8. La question n’est pas notée.',
            ),
          },
          {
            say: t(
              'Level the four columns: 2 ÷ 4 = **0.5** per target. Training lowers this average.',
              'On égalise les quatre colonnes : 2 ÷ 4 = **0,5** par cible. L’entraînement fait baisser cette moyenne.',
            ),
          },
        ],
      },
      {
        title: t('Prefer one reply to another', 'Préférer une réponse à une autre'),
        beats: [
          {
            shot: two,
            say: t(
              'Same question, two whole replies. A asks for the city, B makes up a price. A reviewer **prefers A**.',
              'Même question, deux réponses complètes. A demande la ville, B invente un prix. Une relectrice **préfère A**.',
            ),
          },
          {
            shot: alone,
            say: t(
              'The reference scores each reply. Every token pulls its **log probability** down: −5 for A, −4 for B.',
              'La référence note chaque réponse. Chaque token fait descendre sa **log-probabilité** : −5 pour A, −4 pour B.',
            ),
          },
          {
            shot: weigh,
            say: t(
              'A hangs lower, so it is less probable: the gap is **−1**. The model in training starts as a copy.',
              'A pend plus bas, donc elle est moins probable : l’écart vaut **−1**. Le modèle à entraîner part d’une copie.',
            ),
          },
          {
            say: t(
              'Training raises A to −4 and lowers B to −5. The model’s gap becomes **+1**. The reference does not move.',
              'L’entraînement monte A à −4 et baisse B à −5. L’écart du modèle devient **+1**. La référence ne bouge pas.',
            ),
          },
          {
            say: t(
              '**DPO** measures this change: Δ = 2. With β = 0.5, the pair score goes from 50% to **73.1%**.',
              '**DPO** mesure ce changement : Δ = 2. Avec β = 0,5, le score de la paire passe de 50 % à **73,1 %**.',
            ),
          },
        ],
      },
      {
        title: t('Test on new questions', 'Tester sur des questions inédites'),
        beats: [
          {
            shot: exam,
            say: t(
              'The test uses requests the model has never seen, in three piles: **complete, no city, no rate sheet**.',
              'Le test utilise des demandes jamais vues, en trois piles : **complètes, sans ville, sans fiche**.',
            ),
          },
          {
            say: t(
              'A model that always asks for the city gets 3 out of 3 in one pile, and **0 out of 3** in the two others.',
              'Un modèle qui demande toujours la ville obtient 3 sur 3 dans une pile, et **0 sur 3** dans les deux autres.',
            ),
          },
          {
            say: t(
              'A model that follows the rule changes its reply with the pile. So keep **three separate counts**.',
              'Un modèle qui suit la règle change de réponse selon la pile. Garde donc **trois comptes séparés**.',
            ),
          },
          {
            shot: whole,
            say: t(
              '73.1% describes one pair of replies. To know what the model learned, **count on new questions**.',
              '73,1 % décrit une seule paire de réponses. Pour savoir ce que le modèle a appris, **teste des demandes inédites**.',
            ),
          },
        ],
      },
    ],
    explore: [2, 4, 1],
    hint: t(
      'Move the model’s two columns, then double β. Predict first: will the score end above or below 50%?',
      'Déplace les deux colonnes du modèle, puis double β. Prédis d’abord : le score finira-t-il au-dessus de 50 % ?',
    ),
    buttons: [
      {
        label: t('Reset the model to the reference', 'Remettre le modèle à la référence'),
        on: () => logA.target === -5 && logB.target === -4,
        run() {
          kit.goto(2, 4)
          const on = choose(-5, -4)
          const { s, loss, d } = numbers()
          kit.say(
            on
              ? t(`Same gap on both sides, so Δ = 0. The score is ${pct(s)} whatever β is.`, `Les deux écarts sont égaux, donc Δ = 0. Le score vaut ${pct(s)}, quel que soit β.`)
              : t(`Δ is back to ${n(d)}: score ${pct(s)}, loss ${n(loss, 3)}.`, `Δ revient à ${n(d)} : score ${pct(s)}, perte ${n(loss, 3)}.`),
          )
        },
      },
      {
        label: t('Push the model towards B', 'Pousser le modèle vers B'),
        on: () => logA.target === -6 && logB.target === -3,
        run() {
          kit.goto(2, 4)
          const on = choose(-6, -3)
          const { s, loss, d } = numbers()
          kit.say(
            on
              ? t(`The gap falls to −3, so Δ = −2. The score drops to ${pct(s)} and the loss rises to ${n(loss, 3)}.`, `L’écart tombe à −3, donc Δ = −2. Le score chute à ${pct(s)} et la perte monte à ${n(loss, 3)}.`)
              : t(`Δ is back to ${n(d)}: score ${pct(s)}, loss ${n(loss, 3)}.`, `Δ revient à ${n(d)} : score ${pct(s)}, perte ${n(loss, 3)}.`),
          )
        },
      },
      {
        label: t('Lower both A and B', 'Faire baisser A et B ensemble'),
        on: () => logA.target === -5.5 && logB.target === -6.5,
        run() {
          kit.goto(2, 4)
          const on = choose(-5.5, -6.5)
          const { s, loss, d } = numbers()
          kit.say(
            on
              ? t(`Both replies are less probable than in the reference, yet the gap is still +1. Δ = 2 and the score stays at ${pct(s)}.`, `Les deux réponses sont moins probables que dans la référence, mais l’écart reste +1. Δ = 2 et le score reste à ${pct(s)}.`)
              : t(`Δ is still ${n(d)}: score ${pct(s)}, loss ${n(loss, 3)}.`, `Δ vaut toujours ${n(d)} : score ${pct(s)}, perte ${n(loss, 3)}.`),
          )
        },
      },
      {
        label: t('Double β', 'Doubler β'),
        on: () => beta.target === 1,
        run() {
          kit.goto(2, 4)
          beta.to(beta.target === 1 ? 0.5 : 1)
          const { s, d } = numbers()
          kit.say(
            t(
              `The columns have not moved, Δ stays at ${n(d)}. With β = ${n(beta.target)}, β × Δ = ${n(beta.target * d)} and the score is ${pct(s)}.`,
              `Les colonnes n’ont pas bougé, Δ reste à ${n(d)}. Avec β = ${n(beta.target)}, β × Δ = ${n(beta.target * d)} et le score vaut ${pct(s)}.`,
            ),
          )
        },
      },
    ],
    reset() {
      logA.set(-4)
      logB.set(-5)
      beta.set(0.5)
    },
    update(k) {
      const enter = (step) => (step === 0 ? 1 : k(step, 0, 0.05, 0.12))
      const leave = (step) => 1 - k(step + 1, 0, 0, 0.06)
      policy.fade(k.step === 0 ? 1 : k.step === 1 ? leave(0) : 0)
      track.fade(k.step === 1 ? enter(1) : k.step === 2 ? leave(1) : 0)
      const back = k(3, 3, 0.02, 0.2)
      pairs.fade(k.step === 2 ? enter(2) : k.step === 3 ? Math.max(leave(2), back) : 0)
      test.fade(k.step === 3 ? enter(3) : 0)

      // ---- Step 1. Pieces plug into the first card, then travel as copies to the next ones.
      const plug = [k(0, 0, 0.16, 0.36), 1, k(0, 0, 0.38, 0.58)]
      pieces[0].forEach((piece, j) => piece.move(0, (j ? -1 : 1) * (1 - plug[j]), 2.2 * (1 - plug[j])).fade(clamp(plug[j] * 4)))
      ;[1, 2].forEach((i) => {
        const missing = i === 1 ? 0 : 2
        const copy = k(0, i, 0.08, 0.36)
        const out = k(0, i, 0.42, 0.6)
        pieces[i].forEach((piece, j) => {
          if (j === 1) return
          const gone = j === missing ? out : 0
          piece
            .move((CX[0] - CX[i]) * (1 - copy), (j ? -0.4 : 0.4) * gone, 1.1 * Math.sin(Math.PI * copy) + 2 * gone)
            .fade(clamp(copy * 12) * (1 - gone))
        })
        holes[i][missing].tone(c.alert, 0.42 * out).write(names[missing] + (out > 0.5 ? t('?', ' ?') : ''), out > 0.5 ? c.text : c.muted)
      })
      const done = [k(0, 0, 0.66, 0.84), k(0, 1, 0.64, 0.82), k(0, 2, 0.64, 0.82)]
      replies.forEach((tile, i) => flip(tile, done[i], '?', answers[i]).tone(c.compute, done[i] > 0.5 ? 1 : 0))
      drops.forEach((path, i) => path.tone(c.compute, done[i]))
      cards.forEach((card, i) => {
        const idle = i && !k.since(0, i) ? 0.45 : 0
        ;[card, ...holes[i], ...pieces[i], replies[i], drops[i]].forEach((item) => item.dim(idle * (1 - k(0, i, 0, 0.08))))
        const scan = bump(clamp(k.raw(0, 3, 0.14, 0.8) * 3 - i), 0.3)
        ;[card, ...pieces[i], replies[i]].forEach((item) => item.glow(0.55 * scan))
        const seen = k(0, 3, 0.26 + 0.22 * i, 0.34 + 0.22 * i)
        ticks[i].fade(seen).move(0, 0.3 * (1 - seen), 0)
      })

      // ---- Step 2. The tokens arrive, then the reply is hidden and predicted.
      context.forEach((tile, i) => {
        const land = stagger(k(1, 0, 0.12, 0.5), i, 6, 0.5)
        tile.move(0, 0.9 * (1 - land), 0).fade(land)
      })
      const arrive = target.map((_, i) => stagger(k(1, 0, 0.5, 0.86), i, 4, 0.5))
      const hide = k(1, 1, 0.05, 0.17)
      const turns = k.raw(1, 1, 0.2, 0.92) * 4
      const swap = k(1, 2, 0.12, 0.36)
      target.forEach((tile, i) => {
        const guess = clamp((turns - i - 0.32) / 0.25)
        const kept = stagger(swap, i, 4, 0.6) > 0.95 ? `${ideal[i]}\n${percent(chances[i])}` : ideal[i]
        if (hide < 1) flip(tile, hide, ideal[i], '?')
        else flip(tile, guess, '?', kept)
        const covered = hide >= 0.5 && guess < 0.5
        tile.move(0, 0.7 * (1 - arrive[i]), 0).fade(arrive[i]).tone(c.base, covered ? 1 : 0)
      })
      const now = Math.min(3, Math.floor(turns))
      const reads = k.on(1, 1) && turns > 0 && turns < 4 ? bump(clamp((turns - now) / 0.6), 0.35) : 0
      context.forEach((tile) => tile.glow(0.5 * reads))
      target.forEach((tile, i) => i < now && tile.glow(0.45 * reads))
      reader.glow(0.4 * reads)
      const grey = k(1, 2, 0.06, 0.2)
      unscored.fade(grey).move(0, -0.3 * (1 - grey), 0)
      context.forEach((tile) => tile.dim(0.6 * grey))
      reader.dim(0.45 * grey)
      scored.fade(k(1, 2, 0.36, 0.46))
      const level = k(1, 3, 0.16, 0.5)
      const stage = k(1, 1, 0.06, 0.16)
      ground.fade(stage)
      losses.forEach((v, i) => {
        // The probability fills a tube, then joins its word. The loss takes its place on the shelf, one tube at a time.
        const turn = stagger(k(1, 2, 0.34, 0.86), i, 4, 0.45)
        const emptied = 1 - clamp(turn * 3)
        const pour = clamp((turns - i - 0.55) / 0.35)
        const up = stagger(swap, i, 4, 0.6)
        tubes[i].fade(stage * emptied)
        levels[i].stretch(chances[i] * pour).fade(clamp(pour * 8) * emptied)
        chanceTags[i]
          .place(px(i), mix(BASE + chances[i] * pour * TALL + 0.04, 0.3, up), 0.45)
          .write(percent(chances[i] * pour))
          .fade(clamp(pour * 3 - 1) * (up > 0.95 ? 0 : 1))
        const grow = clamp((turn - 0.2) / 0.8)
        const height = mix(v, 0.5, level) * grow
        costs[i].stretch(height / 0.8).fade(clamp(grow * 8))
        costTags[i].place(px(i), BASE + height * TALL + 0.04, 0.4).write(n(height, level > 0 && level < 1 ? 2 : 1)).fade(clamp(grow * 3 - 1))
      })
      const averaged = k(1, 3, 0.52, 0.66)
      total.fade(k(1, 3, 0.05, 0.16))
      mean.fade(averaged).move(0, 0.3 * (1 - averaged), 0)

      // ---- Step 3. The tokens of A and B leave their rows and hang under a beam.
      const free = k.step === 2
      const [endA, endB, b] = free ? [logA.value, logB.value, beta.value] : [-4, -5, 0.5]
      const learn = k(2, 3, 0.16, 0.78)
      const logs = [[-5, -4], [mix(-5, endA, learn), mix(-4, endB, learn)]]
      const show = [k(2, 0, 0.12, 0.4), k(2, 0, 0.36, 0.6)]
      // The rows first move into the frame of the reference, then their tokens hang one by one.
      const aside = k(2, 1, 0, 0.16)
      const hang = k(2, 1, 0.14, 0.62)
      const copied = k(2, 2, 0.42, 0.8)
      chain.forEach((columns, m) =>
        columns.forEach((tokens, r) => {
          let y = ZERO - 0.02
          tokens.forEach((tile, i) => {
            const share = (SHARE[r][i] / TOTAL[r]) * -logs[m][r] * U
            const rest = y - share / 2
            y -= share
            const go = m === 0 ? stagger(hang, i + r * 3, 7, 0.65) : 1
            const height = mix(0.8, share - 0.04, go)
            const x = m === 0 ? mix(-2.35 + i * 1.72 - 2.2 * aside, COL[0][r], go) : mix(COL[0][r], COL[1][r], copied)
            // The copy slides out from behind the reference.
            const z = m === 0 ? 0.1 + 0.9 * Math.sin(Math.PI * go) : mix(-0.55, 0.1, copied)
            const squeeze = height / FULL
            // The block shrinks towards its base, so its text is moved back to the middle.
            tile
              .stretch(squeeze)
              .place(x, mix(ROW[r], rest, go) + (FULL * (1 - squeeze)) / 2, z)
              .fade(m === 0 ? stagger(show[r], i, tokens.length, 0.5) : copied > 0 ? 1 : 0)
            tile.print.mesh.position.y = (-FULL * (1 - squeeze)) / 2
          })
          const value = logs[m][r]
          pans[m][r]
            .place(m === 0 ? COL[0][r] : mix(COL[0][r], COL[1][r], copied), ZERO + value * U - 0.32, m === 0 ? 0.2 : mix(-0.65, 0.2, copied))
            .write(tag(r ? 'B' : 'A', n(value, 1)))
            .fade(m === 0 ? k(2, 1, r ? 0.78 : 0.7, r ? 0.86 : 0.78) : copied > 0 ? 1 : 0)
        }),
      )
      const rows = 1 - k(2, 1, 0, 0.1)
      question.fade(rows)
      initials.forEach((tile, r) => tile.fade(rows * clamp(show[r] * 5)))
      const judged = k(2, 0, 0.66, 0.78)
      crown.fade(judged * rows)
      initials[0].glow(0.6 * judged * rows).size(1 + 0.12 * bump(k.raw(2, 0, 0.66, 0.9), 0.4))
      ;[initials[1], ...chain[0][1]].forEach((item) => item.dim(0.55 * judged * rows))
      beams[0].fade(k(2, 1, 0.06, 0.16))
      // A button can put the model back on the reference: it is then a model to train again.
      const moved = Math.abs(logs[1][0] + 5) + Math.abs(logs[1][1] + 4) > 0.1
      beams[1]
        .write(moved && k(2, 3, 0.7, 0.8) > 0.5 ? t('trained model', 'modèle entraîné') : t('model to train', 'modèle à entraîner'))
        .fade(k(2, 2, 0.36, 0.46))
        .glow(0.35 * bump(k.raw(2, 3, 0.1, 0.85), 0.2))
      // The last picture keeps the values on the columns and drops the scale, to leave room for the piles.
      const scale = k.step === 3 ? leave(2) : 1
      const ruler = k(2, 1, 0.52, 0.66)
      axis.draw(ruler).fade(ruler * scale)
      likely.fade(ruler * scale)
      const marked = k(2, 1, 0.7, 0.8)
      // The lines stop at the axis until the second model comes to be compared.
      const extend = k(2, 2, 0.32, 0.5)
      marks.forEach((line) => {
        const right = mix(0.1, LINE / 2, extend)
        line.object.scale.x = (right + LINE / 2) / LINE
        line.object.position.x = (right - LINE / 2) / 2
        line.fade(0.55 * marked)
      })
      markTags.forEach((label) => label.fade(marked * scale))
      const frozen = k.step === 2 ? 0.4 * k(2, 3, 0.05, 0.15) * (1 - k(2, 4, 0, 0.1)) : 0
      ;[beams[0], ...chain[0].flat(), ...pans[0]].forEach((item) => item.dim(frozen))
      gaps[0].fade(k(2, 2, 0.14, 0.26))
      gaps[1].fade(k(2, 2, 0.8, 0.9)).write(gapText(...logs[1]))
      pans[0].forEach((pan) => pan.glow(0.5 * bump(k.raw(2, 2, 0.06, 0.34), 0.3)))
      const ref = -1
      const gap = logs[1][0] - logs[1][1]
      const shownGap = tenth(gap)
      const trip = k(2, 4, 0.1, 0.3)
      travel.forEach((item, i) =>
        item
          .write(signed(i ? shownGap : ref))
          .place(mix(i ? 3.1 : -3.1, -4 + (i ? -0.3 : 0.5), trip), mix(-2.1, LOW, trip), 0.8)
          .fade(k.on(2, 4) ? k(2, 4, 0.06, 0.1) * (1 - k(2, 4, 0.3, 0.34)) : 0),
      )
      const d = gap - ref
      deltaTile.write(`Δ = ${n(shownGap, 1)} − (−1)\n= ${n(tenth(shownGap + 1), 1)}`).fade(k(2, 4, 0.28, 0.34))
      betaTile.write(`β = ${n(b, 1)}\nβ × Δ = ${n(tenth(b * d), 1)}`).fade(k(2, 4, 0.36, 0.44))
      const s = sigmoid(b * d * k(2, 4, 0.52, 0.86))
      const open = k(2, 4, 0.4, 0.5)
      ;[gauge, fill, score, half, lossTile].forEach((item) => item.fade(open))
      halfTag.fade(k.step === 2 ? open : 0)
      fill.object.scale.x = Math.max(s, 0.001)
      fill.object.position.x = G.x + (G.w * s) / 2
      // The text stays in the half that the fill covers fully or not at all.
      const mostly = s >= 0.495
      score.write(`score\n${pct(s)}`, mostly ? '#0a1a27' : c.text).place(G.x + G.w * (mostly ? 0.25 : 0.75), LOW, 0.14)
      lossTile.write(t('loss', 'perte') + `\n${n(-Math.log(s), 3)}`)

      // ---- Step 4. Three piles of new requests, two ways of answering.
      const deal = k(3, 0, 0.14, 0.8)
      asks.forEach((list, i) =>
        list.forEach((tile, j) => {
          const land = stagger(deal, i * 3 + j, 9, 0.6)
          tile.move(0, 0.6 * (1 - land), 1.2 * (1 - land)).fade(land)
          says[i][j].fade(land)
        }),
      )
      const stubborn = k(3, 1, 0.2, 0.82)
      const clever = k(3, 2, 0.2, 0.82)
      const counts = [0, 0, 0]
      says.forEach((list, i) =>
        list.forEach((tile, j) => {
          const first = stagger(stubborn, i * 3 + j, 9, 0.6)
          const second = i === 1 ? 0 : stagger(clever, i * 3 + j, 9, 0.6)
          if (second > 0) flip(tile, second, cityTile, cases[i][j][1])
          else flip(tile, first, '', cityTile)
          const good = i === 1 || second > 0.5
          if (first > 0.5) tile.tone(good ? c.compute : c.alert)
          if (first > 0.5 && good) counts[i]++
        }),
      )
      // The counts leave with their model. The trained model then gets its own three piles, still to be counted.
      const left = k(3, 3, 0, 0.08)
      const fresh = k(3, 3, 0.4, 0.78)
      heads.forEach((tile, i) => {
        const known = stagger(stubborn, i * 3 + 2, 9, 0.6) > 0.5 && left < 1
        const lands = stagger(fresh, i, 3, 0.4)
        tile
          .write(`${piles[i]}\n${outOf(known ? counts[i] : '?')}`)
          .move(0, left < 1 ? 0 : -0.5 * (1 - lands), 0)
          .fade(left < 1 ? k(3, 0, 0.08 + 0.2 * i, 0.16 + 0.2 * i) * (1 - left) : lands)
        if (known) tile.tone(counts[i] === 3 ? c.compute : c.alert, 0.9)
      })
      if (k.on(3, 3)) [score, fill].forEach((item) => item.glow(0.5 * bump(k.raw(3, 3, 0.14, 0.5), 0.3)))
      const swapped = [k(3, 1, 0.06, 0.18), k(3, 2, 0.06, 0.18)]
      const shown = swapped[1] > 0 ? 1 : 0
      flip(boss, swapped[shown], plates[shown], plates[shown + 1])
        .tone(c.weight, swapped[0] > 0.5 ? 1 : 0)
        .fade(k(3, 0, 0.05, 0.14) * (1 - k(3, 3, 0, 0.08)))
      const gone = 1 - k(3, 3, 0.02, 0.14)
      ;[...asks, ...says].flat().forEach((tile) => tile.fade(tile.opacity * gone))
    },
  }
}

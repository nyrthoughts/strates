// Find the evidence, then answer. Rate sheets lie on a calendar: one lane per city, one length per period,
// one height per price. The rider's city picks a lane, the rider's date picks a day, and one sheet is lit.
export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, stagger, bump } = kit
  const HOLE = '#0b1b29'
  const SLATE = '#2b475f'
  const euro = (v) => t(`€${v}`, `${v} €`)
  const sheetName = (id) => t('sheet ', 'fiche ') + id
  const source = (id) => t('source: sheet ', 'source : fiche ') + id
  // A tile that turns over to show another text.
  const flip = (tile, k, before, after) => tile.turn((k < 0.5 ? k : k - 1) * Math.PI).write(k < 0.5 ? before : after)
  // Tiles that lean back catch more light. A darker paint gives them the same colour as the others.
  const soft = (hex) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.76).toString(16).padStart(2, '0')).join('')

  // ---- Step 1. A dated catalog, a desk, and a model whose memory was set in March.
  const room = kit.group()
  const ground = kit.floor({ parent: room, w: 13.4, d: 4.4 })
  const shelf = kit.block({ parent: room, at: [-4.25, 2.6, -0.45], size: [3.4, 5.2, 0.5], color: '#24405a' })
  const shelfName = kit.block({ parent: room, at: [-4.25, 4.65, -0.1], size: [3.1, 0.72, 0.3], face: 'front', text: t('dated catalog', 'catalogue daté'), textSize: 0.42 })
  const SHELF = [3.55, 2.2, 0.85]
  const slots = SHELF.map((y) => kit.block({ parent: room, at: [-4.25, y, -0.18], size: [3.1, 1.24, 0.1], color: HOLE }))
  const shelfText = [
    t('A: Lyon, €6\nuntil April 30', 'A : Lyon, 6 €\njusqu’au 30 avril'),
    t('B: Lyon, €8\nfrom May 1', 'B : Lyon, 8 €\ndès le 1er mai'),
    t('C: Lille, €6\nall year', 'C : Lille, 6 €\ntoute l’année'),
  ]
  const shelved = SHELF.map((y, i) =>
    kit.block({ parent: room, at: [-4.25, y, 0], size: [2.98, 1.14, 0.3], color: c.memory, face: 'front', text: shelfText[i], textSize: 0.39 }),
  )
  const desk = kit.block({ parent: room, at: [0, 1.55, 0.2], size: [4.7, 0.74, 1.9], color: c.metal, face: 'front', text: t('context', 'contexte'), textSize: 0.48 })
  const legs = [-2.0, 2.0].map((x) => kit.block({ parent: room, at: [x, 0.6, 0.2], size: [0.3, 1.2, 1.5], color: c.metal }))
  const drawer = kit.block({ parent: room, at: [0, 0.76, 0.35], size: [3.4, 0.72, 1.2], color: c.deep, face: 'front', text: t('KV cache', 'cache KV'), textSize: 0.42, textColor: c.text })
  const asked = kit.block({ parent: room, at: [-1.32, 2.8, 0.2], size: [2.0, 1.72, 0.25], face: 'front', text: t('Lyon,\nMay 1:\nhow much?', 'Lyon,\n1er mai :\ncombien ?'), textSize: 0.38 })
  const onDesk = kit.block({ parent: room, at: [1.08, 2.52, 0.2], size: [2.55, 1.14, 0.3], color: c.memory, face: 'front', text: shelfText[1], textSize: 0.37 })
  const brain = kit.block({ parent: room, at: [4.35, 1.75, -0.1], size: [2.8, 3.5, 1.5], color: c.weight })
  const brainName = kit.block({ parent: room, at: [4.35, 2.95, 0.7], size: [2.5, 0.74, 0.12], color: c.weight, face: 'front', text: t('model', 'modèle'), textSize: 0.5 })
  const habit = kit.block({ parent: room, at: [4.35, 1.4, 0.75], size: [2.46, 1.6, 0.22], color: '#4b3f7a', face: 'front', text: t('weights\nin March:\nLyon = €6', 'poids\nen mars :\nLyon = 6 €'), textSize: 0.4, textColor: c.text })
  const spoken = kit.block({ parent: room, at: [4.35, 4.3, 0.1], size: [2.8, 1.25, 0.4], face: 'front', text: '?', textSize: 0.72 })
  const feed = kit.path([[2.42, 2.75, 0.3], [2.9, 2.75, 0.3]], { parent: room, color: c.muted, width: 0.07, arrow: true })
  const wire = kit.path([[-0.4, 3.2, 0.6], [1.4, 3.7, 0.9], [3.1, 3.0, 0.95]], { parent: room, color: c.muted, smooth: true })
  const asks = kit.token({ parent: room, at: [-1.3, 2.8, 0.6], text: t('May 1', '1er mai') })
  const recalled = kit.token({ parent: room, at: [4.35, 1.4, 1.1], text: euro(6) })

  // ---- Step 2. The calendar: six days, two cities.
  const map = kit.group()
  const DAY = 1.55
  const dx = (i) => -3.1 + DAY * i
  const EDGE = [dx(0) - DAY / 2, dx(2) + DAY / 2, dx(5) + DAY / 2]
  const LANE = { Lyon: 0.45, Lille: -1.25 }
  const PER_EURO = 0.2 // height of one euro
  const LEAN = -0.87 // tiles lean back to face the camera
  const board = kit.floor({ parent: map, w: 11.8, d: 4.9, at: [-0.25, 0.15] })
  const lanes = ['Lyon', 'Lille'].map((name) => kit.block({ parent: map, at: [-4.95, 0.2, LANE[name]], size: [1.85, 0.4, 1.46], text: name, textSize: 0.62 }))
  const days = t(['April\n28', 'April\n29', 'April\n30', 'May\n1', 'May\n2', 'May\n3'], ['28\navril', '29\navril', '30\navril', '1er\nmai', '2\nmai', '3\nmai']).map((text, i) =>
    kit.block({ parent: map, at: [dx(i), 0.28, 2.0], turn: [LEAN, 0, 0], size: [DAY - 0.1, 0.98, 0.16], color: i < 3 ? '#22394d' : SLATE, face: 'front', text, textSize: 0.38 }),
  )
  const slab = (id, price, city, from, to, text) => {
    const w = to - from - 0.1
    const h = price * PER_EURO
    return kit.block({ parent: map, at: [(from + to) / 2, h / 2, LANE[city]], size: [w, h, 1.46], color: c.memory, text: `${sheetName(id)}${t(': ', ' : ')}${euro(price)}${city === 'Lille' ? ', ' : '\n'}${text}`, textSize: city === 'Lille' ? 0.62 : 0.56 })
  }
  const sheets = [
    slab('A', 6, 'Lyon', EDGE[0], EDGE[1], t('until April 30', 'jusqu’au 30 avril')),
    slab('B', 8, 'Lyon', EDGE[1], EDGE[2], t('from May 1', 'dès le 1er mai')),
    slab('C', 6, 'Lille', EDGE[0], EDGE[2], t('all year', 'toute l’année')),
  ]
  const DATES = [t('Sunday, April 30', 'dimanche 30 avril'), t('Monday, May 1', 'lundi 1er mai')]
  const query = kit.block({ parent: map, at: [-3.65, 0.85, -3.05], turn: [LEAN, 0, 0], size: [4.4, 0.86, 0.3], color: SLATE, face: 'front', text: t('“Price per day?”', '« Prix par jour ? »'), textSize: 0.48 })
  const cityChip = kit.block({ parent: map, at: [-0.15, 0.85, -3.05], turn: [LEAN, 0, 0], size: [2.3, 0.86, 0.3], color: soft(c.value), face: 'front', text: 'Lyon', textSize: 0.46 })
  const dateChip = kit.block({ parent: map, at: [3.3, 0.85, -3.05], turn: [LEAN, 0, 0], size: [4.3, 0.86, 0.3], color: soft(c.value), face: 'front', text: DATES[0], textSize: 0.44 })
  const flyCity = kit.token({ parent: map, at: [-0.15, 1.0, -2.8], text: 'Lyon' })
  const flyDate = kit.token({ parent: map, at: [3.3, 1.0, -2.8], text: t('April 30', '30 avril') })
  // The light of the chosen day, one per lane that is still in play. It stops just above the sheet it crosses.
  const lights = ['Lyon', 'Lille'].map((name) => kit.block({ parent: map, at: [dx(3), 0.5, LANE[name]], size: [DAY - 0.05, 1, 1.52], color: '#fff1cf', shadow: false }))
  // Ranks given by a search without filters: A, C, B.
  const RANK = [
    [EDGE[0] + 0.4, 0.68, LANE.Lyon + 0.75],
    [EDGE[2] + 0.3, 1.1, LANE.Lille - 0.2],
    [EDGE[2] + 0.3, 1.0, LANE.Lyon + 0.2],
  ]
  const ranks = RANK.map((at, i) => kit.token({ parent: map, at, color: c.text, text: String(i + 1) }))

  // The desk in front of the calendar. Its tiles share one leaning plane.
  const plane = (x, v) => [x, 0.1 + v * Math.cos(LEAN), 3.75 + v * Math.sin(LEAN)]
  const leaning = (x, v, size, options) => kit.block({ parent: map, at: plane(x, v), turn: [LEAN, 0, 0], size, color: SLATE, face: 'front', ...options })
  const tray = leaning(-3.05, -0.2, [5.9, 1.95, 0.12], { color: soft(c.metal) })
  const trayName = leaning(-3.05, -0.87, [5.6, 0.46, 0.18], { color: soft(c.metal), text: t('context', 'contexte'), textSize: 0.4 })
  const ticket = leaning(-4.6, 0, [2.6, 1.2, 0.4], { text: t('Lyon, May 1:\nhow much?', 'Lyon, 1er mai :\ncombien ?'), textSize: 0.36 })
  const place = leaning(-1.6, 0, [2.8, 1.2, 0.2], { color: HOLE })
  const proof = leaning(-1.6, 0, [2.7, 1.12, 0.42], { color: soft(c.memory), text: '', textSize: 0.4 })
  const writer = leaning(0.95, 0, [1.8, 1.2, 0.5], { color: soft(c.weight), text: t('model', 'modèle'), textSize: 0.42 })
  const reply = leaning(3.7, 0, [3.5, 1.2, 0.42], { text: '?', textSize: 0.42 })

  // ---- Step 4 uses the same calendar. Three test requests, then what the search would have done.
  const TX = [-4.05, -0.2, 3.65]
  const tests = [t('Lyon, May 1', 'Lyon, 1er mai'), t('Lyon, April 30', 'Lyon, 30 avril'), t('May 1, no city', '1er mai, sans ville')]
  const expected = [t('€8, sheet B', '8 €, fiche B'), t('€6, sheet A', '6 €, fiche A'), t('Which city?', 'Quelle ville ?')]
  const requests = tests.map((text, i) => leaning(TX[i], 0.12, [3.65, 0.78, 0.3], { text, textSize: 0.42 }))
  const answers = tests.map((_, i) => leaning(TX[i], -0.74, [3.65, 0.86, 0.36], { color: c.deep, text: '?', textSize: 0.48 }))
  const findName = leaning(-0.2, -1.66, [11.35, 0.56, 0.2], { color: '#1a3044', text: t('three ways to find the sheet for Lyon, May 1', 'trois façons de trouver la fiche de Lyon, 1er mai'), textSize: 0.4, textColor: c.text })
  const finds = [
    t('k = 2 gives A, C\nB is missing', 'k = 2 donne A, C\nB manque'),
    t('k = 3 gives A, C, B\nB and 2 decoys', 'k = 3 donne A, C, B\nB et 2 leurres'),
    t('city + date\nB alone', 'ville + date\nB seule'),
  ].map((text, i) => leaning(TX[i], -2.52, [3.65, 1.12, 0.36], { color: [soft(c.alert), SLATE, soft(c.compute)][i], text, textSize: 0.4 }))

  // ---- Step 3. A search by resemblance, then the two links of the chain.
  const chain = kit.group()
  const KX = [-3.7, 0, 3.7]
  const wish = kit.block({ parent: chain, at: [0, 3.1, 0.1], size: [11, 0.78, 0.4], face: 'front', text: t('“Lyon, Monday, May 1: how much?”', '« Lyon, lundi 1er mai : combien ? »'), textSize: 0.44 })
  const cardText = [
    t('sheet A\nLyon, €6\nuntil April 30', 'fiche A\nLyon, 6 €\njusqu’au 30 avril'),
    t('sheet C\nLille, €6\nall year', 'fiche C\nLille, 6 €\ntoute l’année'),
    t('sheet B\nLyon, €8\nfrom May 1', 'fiche B\nLyon, 8 €\ndès le 1er mai'),
  ]
  const cards = KX.map((x, i) => kit.block({ parent: chain, at: [x, 1.2, 0.2], size: [3.3, 1.75, 0.45], color: c.memory, face: 'front', text: cardText[i], textSize: 0.4 }))
  const places = KX.map((x, i) => kit.token({ parent: chain, at: [x - 1.4, 2.24, 0.6], color: c.text, text: String(i + 1) }))
  // What the search hands to the model has the colour of the desk of step 1: green is kept for what is right.
  const windows = KX.map((x) => kit.block({ parent: chain, at: [x, 1.2, -0.1], size: [3.75, 2.2, 0.3], color: c.metal, radius: 0.04 }))
  const bar = kit.block({ parent: chain, at: [-1.85, -0.2, 0.1], size: [3.2, 0.62, 0.4], color: c.metal, face: 'front', text: 'k = 2', textSize: 0.42 })
  const LINK = -2.0
  const parts = [t('search', 'recherche'), t('reading', 'lecture'), t('answer', 'réponse')]
  const links = KX.map((x, i) => kit.block({ parent: chain, at: [x, LINK, 0.1], size: [3.0, 1.35, 0.5], face: 'front', text: `${parts[i]}\n?`, textSize: 0.42 }))
  const joints = [-1.85, 1.85].map((x) => kit.block({ parent: chain, at: [x, LINK, 0.1], size: [0.85, 0.3, 0.3], color: c.metal }))
  const falls = cards.map((_, i) => kit.token({ parent: chain, at: [KX[i], 0.4, 0.8], text: 'ACB'[i] }))
  // Three runs of the same question.
  const ROW = [-3.85, -5.0, -6.15]
  const heads = [t('run', 'essai'), t('the model reads', 'le modèle lit'), t('it answers', 'il répond')].map((text, i) =>
    kit.label({ parent: chain, at: [KX[i], -3.0, 0.3], style: 'plain', size: 'm', color: c.muted, text }),
  )
  const runs = [
    [t('no sheet', 'sans fiche'), t('nothing', 'rien'), euro(6), false],
    [t('sheet B given', 'fiche B fournie'), t('sheet B', 'fiche B'), t('€8, sheet B', '8 €, fiche B'), true],
    [t('search, k = 2', 'recherche, k = 2'), t('sheets A and C', 'fiches A et C'), t('€6, sheet A', '6 €, fiche A'), false],
  ]
  const runTiles = runs.map(([name, gets], r) => [
    kit.block({ parent: chain, at: [KX[0], ROW[r], 0.1], size: [3.4, 0.95, 0.4], face: 'front', text: name, textSize: 0.42 }),
    kit.block({ parent: chain, at: [KX[1], ROW[r], 0.1], size: [3.4, 0.95, 0.4], color: r ? c.memory : HOLE, face: 'front', text: gets, textSize: 0.42, textColor: r ? undefined : c.muted }),
    kit.block({ parent: chain, at: [KX[2], ROW[r], 0.1], size: [3.4, 0.95, 0.4], face: 'front', text: '?', textSize: 0.42 }),
  ])
  const verdicts = [
    kit.block({ parent: chain, at: [-2.8, -7.5, 0.1], size: [5.2, 0.95, 0.4], color: c.compute, face: 'front', text: t('the reading works', 'la lecture fonctionne'), textSize: 0.44 }),
    kit.block({ parent: chain, at: [2.8, -7.5, 0.1], size: [5.2, 0.95, 0.4], color: c.alert, face: 'front', text: t('the search fails', 'la recherche échoue'), textSize: 0.44 }),
  ]

  // ---- Step 4, middle. Twenty tries in a row: 0.9 × 0.9 × 0.9…
  const luck = kit.group()
  const N = 20
  const TALL = 3.4 // height of 100%
  const bx = (i) => -4.75 + i * 0.5
  const ledge = kit.block({ parent: luck, at: [0, -1.79, 0.1], size: [10.4, 0.16, 0.8], color: c.base })
  const columns = Array.from({ length: N }, (_, i) => kit.block({ parent: luck, at: [bx(i), -1.7 + (TALL * 0.9 ** (i + 1)) / 2, 0.1], size: [0.42, TALL * 0.9 ** (i + 1), 0.45], color: c.compute, radius: 0.04 }))
  const claim = kit.block({ parent: luck, at: [0, 2.75, 0.1], size: [10.4, 0.85, 0.4], color: c.weight, face: 'front', text: t('model that is wrong 1 time in 10', 'modèle qui se trompe 1 fois sur 10'), textSize: 0.44 })
  const tries = kit.block({ parent: luck, at: [-2.65, -2.5, 0.1], size: [5.1, 0.95, 0.4], face: 'front', text: '', textSize: 0.42 })
  const chance = kit.block({ parent: luck, at: [2.65, -2.5, 0.1], size: [5.1, 0.95, 0.4], color: c.value, face: 'front', text: '', textSize: 0.42 })
  const crest = kit.label({ parent: luck, at: [bx(0), 1.5, 0.4], anchor: 'bottom', style: 'plain', size: 'l', text: '90 %' })
  const opening = kit.label({ parent: luck, at: [bx(0), -1.7 + TALL * 0.9 + 0.08, 0.4], anchor: 'bottom', style: 'plain', size: 'm', text: t('90%', '90 %') })
  const factor = kit.label({ parent: luck, at: [2.5, 1.25, 0.4], size: 'l', text: [t('each try: ', 'chaque essai : '), [t('× 0.9', '× 0,9'), c.value]] })

  // ---- The learner's request.
  const ask = { city: 'Lyon', day: 3, filters: true }
  const cursor = kit.smooth(3)
  const lyonOut = kit.smooth(0)
  const lilleOut = kit.smooth(1)
  const ranked = kit.smooth(0)
  const pulse = kit.smooth(0)
  const settle = () => {
    cursor.to(ask.day)
    lyonOut.to(ask.city === 'Lille' && ask.filters ? 1 : 0)
    lilleOut.to(ask.city === 'Lyon' && ask.filters ? 1 : 0)
    ranked.to(ask.filters ? 0 : 1)
    pulse.set(1)
    pulse.to(0)
  }
  const A6 = { id: 'A', price: 6 }
  const B8 = { id: 'B', price: 8 }
  const C6 = { id: 'C', price: 6 }
  const lyonSheet = () => (ask.day === 3 ? B8 : A6)
  const line = ({ id, price }) => `${sheetName(id)}${t(': ', ' : ')}${euro(price)}`
  const outcome = () => {
    if (!ask.filters) return { proof: `${line(A6)}\n${line(C6)}`, reply: `${euro(6)}\n${source('A')}`, bad: true }
    if (!ask.city) return { proof: `${line(lyonSheet())}\n${line(C6)}`, reply: t('Which city?', 'Quelle ville ?') }
    const one = ask.city === 'Lille' ? C6 : lyonSheet()
    return { proof: line(one), reply: `${euro(one.price)} ${t('per day', 'par jour')}\n${source(one.id)}` }
  }
  const change = (patch) => {
    kit.goto(1, 4)
    Object.assign(ask, { filters: true }, patch)
    settle()
  }
  const back = () => kit.say(t('Back to Lyon on Monday, May 1: only sheet B fits, so the answer is €8.', 'Retour à Lyon, lundi 1er mai : seule la fiche B convient, donc la réponse est 8 €.'))

  const office = { on: [shelf, spoken, brain, desk], yaw: -9, pitch: 11 }
  const calendar = { on: [query, cityChip, dateChip, lanes, days, sheets], yaw: -4, pitch: 50 }
  const whole = { on: [query, cityChip, dateChip, lanes, days, sheets, tray, reply], yaw: -4, pitch: 50 }
  const ranking = { on: [wish, cards, places], yaw: -9, pitch: 7 }
  const linked = { on: [wish, cards, windows, links], yaw: -9, pitch: 7 }
  const three = { on: [heads, runTiles, verdicts], yaw: -9, pitch: 7 }
  const exam = { on: [lanes, days, sheets, requests, answers], yaw: -4, pitch: 50 }
  const odds = { on: [claim, ledge, tries, chance], yaw: -8, pitch: 8 }
  const recap = { on: [lanes, days, sheets, requests, answers, findName, finds], yaw: -4, pitch: 56 }

  return {
    steps: [
      {
        title: t('What the model knows, what it reads', 'Ce que le modèle sait, ce qu’il lit'),
        beats: [
          {
            shot: office,
            say: t(
              'The model finished training in March. Its **weights** kept Lyon = €6. Tonight the catalog gets a new price: €8.',
              'Le modèle a fini son entraînement en mars. Ses **poids** ont retenu Lyon = 6 €. Ce soir, le catalogue reçoit un nouveau prix : 8 €.',
            ),
          },
          {
            say: t(
              'A rider asks about May 1. With no sheet on the desk, the model answers from memory: **€6**, the old price.',
              'Un client demande le prix du 1er mai. Sans fiche sur le bureau, le modèle répond de mémoire : **6 €**, l’ancien prix.',
            ),
          },
          {
            say: t(
              'Put sheet B on the desk, next to the question. This desk is the **context**: the model reads it and answers €8.',
              'Pose la fiche B sur le bureau, à côté de la question. Ce bureau est le **contexte** : le modèle le lit et répond 8 €.',
            ),
          },
          {
            say: t(
              'Clear the desk and its KV cache, then ask again: €6 is back. Reading a sheet **does not change the weights**.',
              'Vide le bureau et son cache KV, puis repose la question : 6 € revient. Lire une fiche **ne change pas les poids**.',
            ),
          },
        ],
      },
      {
        title: t('Find the sheet, then answer', 'Trouver la fiche, puis répondre'),
        beats: [
          {
            shot: calendar,
            say: t(
              'Each sheet covers one city and some days. Its **length** shows the days it covers, its **height** shows the price.',
              'Chaque fiche vaut pour une ville et des jours précis. Sa **longueur** montre ces jours, sa **hauteur** montre le prix.',
            ),
          },
          {
            say: t(
              'First filter: the **city**. The rider says Lyon, so the sheet for Lille is set aside.',
              'Premier filtre : la **ville**. Le client dit Lyon, donc la fiche de Lille est mise de côté.',
            ),
          },
          {
            say: t(
              'Second filter: the **date**. For Sunday, April 30, the light falls on sheet A, even though sheet B is newer.',
              'Second filtre : la **date**. Pour dimanche 30 avril, la lumière tombe sur la fiche A, même si B est plus récente.',
            ),
          },
          {
            say: t(
              'One day later, sheet A has ended and sheet B has started. For Monday, May 1, the price is **€8**.',
              'Un jour plus tard, la fiche A est finie et la fiche B commence. Pour lundi 1er mai, le prix est **8 €**.',
            ),
          },
          {
            shot: whole,
            say: t(
              'Sheet B joins the question on the desk. The answer cites **its source**. Find, then write: this is called RAG.',
              'La fiche B rejoint la question sur le bureau. La réponse cite **sa source**. Chercher, puis rédiger : c’est le RAG.',
            ),
          },
        ],
      },
      {
        title: t('Find the broken link', 'Trouver le maillon en faute'),
        beats: [
          {
            shot: ranking,
            say: t(
              'Without filters, a search ranks the sheets by resemblance and does not check the dates. B, the right one, comes **third**.',
              'Sans filtre, une recherche classe les fiches par ressemblance, sans vérifier les dates. La bonne, B, arrive **troisième**.',
            ),
          },
          {
            shot: linked,
            say: t(
              'We keep the first k sheets. At **k = 2**, B stays outside. The model can only read the old price: the search failed.',
              'On garde les k premières fiches. À **k = 2**, B reste dehors. Le modèle ne lit que l’ancien prix : la recherche a échoué.',
            ),
          },
          {
            say: t(
              'At **k = 3**, B gets in with two decoys. If the answer is still €6, the search did its job and the reading failed.',
              'À **k = 3**, B entre avec deux leurres. Si la réponse reste 6 €, la recherche a réussi et c’est la lecture qui échoue.',
            ),
          },
          {
            shot: three,
            say: t(
              'Same question, three runs. Given sheet B, the model answers well. So the **search** is the link to repair.',
              'Même question, trois essais. Avec la fiche B fournie, le modèle répond bien. C’est donc la **recherche** à réparer.',
            ),
          },
        ],
      },
      {
        title: t('A rule before release', 'Une règle avant la mise en service'),
        beats: [
          {
            shot: exam,
            say: t(
              'Write the expected answers first. Lyon on May 1 must give sheet B. **The day before**, it must give sheet A.',
              'Écris d’abord les réponses attendues. Lyon le 1er mai doit donner la fiche B. **La veille**, la fiche A.',
            ),
          },
          {
            say: t(
              'Without a city, two sheets fit. The right answer is **a question**, so count these requests separately.',
              'Sans ville, deux fiches conviennent. La bonne réponse est **une question** : compte ces demandes à part.',
            ),
          },
          {
            shot: odds,
            say: t(
              'Twenty good answers in a row prove little. A model wrong 1 time in 10 still manages it **12%** of the time.',
              'Vingt bonnes réponses de suite prouvent peu. Un modèle qui se trompe 1 fois sur 10 y arrive dans **12 %** des cas.',
            ),
          },
          {
            shot: recap,
            say: t(
              'For Lyon on May 1, the search misses B at k = 2 and adds two decoys at k = 3. City and date leave **B alone**.',
              'Pour Lyon le 1er mai, la recherche rate B à k = 2 et ajoute deux leurres à k = 3. Ville et date laissent **B seule**.',
            ),
          },
        ],
      },
    ],
    explore: [1, 4, 1],
    hint: t(
      'Change the date, then the city. Predict first which sheet the light will fall on, and the price in the answer.',
      'Change la date, puis la ville. Prédis d’abord sur quelle fiche la lumière va tomber, et le prix de la réponse.',
    ),
    buttons: [
      {
        label: t('Ask for the day before', 'Demander la veille'),
        on: () => ask.filters && ask.day === 2,
        run() {
          const on = !(ask.filters && ask.day === 2)
          change({ day: on ? 2 : 3 })
          if (!on && ask.city === 'Lyon') return back()
          const one = ask.city === 'Lille' ? C6 : lyonSheet()
          kit.say(
            ask.city
              ? t(`On ${on ? 'April 30' : 'May 1'}, the light falls on sheet ${one.id}. The answer is €${one.price}, and it cites sheet ${one.id}.`, `Le ${on ? '30 avril' : '1er mai'}, la lumière tombe sur la fiche ${one.id}. La réponse est ${one.price} €, et elle cite la fiche ${one.id}.`)
              : t('The city is still missing. The light crosses two sheets, so the assistant asks.', 'La ville manque toujours. La lumière traverse deux fiches, donc l’assistant pose la question.'),
          )
        },
      },
      {
        label: t('Move the rental to Lille', 'Passer la location à Lille'),
        on: () => ask.filters && ask.city === 'Lille',
        run() {
          const on = !(ask.filters && ask.city === 'Lille')
          change({ city: on ? 'Lille' : 'Lyon' })
          const one = lyonSheet()
          kit.say(
            on
              ? t('Only sheet C fits: €6. Citing sheet A would give the same €6 with the wrong evidence, and the test would fail.', 'Seule la fiche C convient : 6 €. Citer la fiche A donnerait aussi 6 €, avec une mauvaise preuve : le test échouerait.')
              : t(`Back to Lyon: the light falls on sheet ${one.id}, so the answer is €${one.price}.`, `Retour à Lyon : la lumière tombe sur la fiche ${one.id}, donc la réponse est ${one.price} €.`),
          )
        },
      },
      {
        label: t('Remove the city', 'Retirer la ville'),
        on: () => ask.filters && !ask.city,
        run() {
          const on = !(ask.filters && !ask.city)
          change({ city: on ? null : 'Lyon' })
          const one = lyonSheet()
          kit.say(
            on
              ? t(`Two sheets fit: ${one.id} at €${one.price} and C at €6. No filter can choose, so the assistant asks for the city.`, `Deux fiches conviennent : ${one.id} à ${one.price} € et C à 6 €. Aucun filtre ne peut choisir, donc l’assistant demande la ville.`)
              : t(`The city is back: the light falls on sheet ${one.id}, so the answer is €${one.price}.`, `La ville est revenue : la lumière tombe sur la fiche ${one.id}, donc la réponse est ${one.price} €.`),
          )
        },
      },
      {
        label: t('Search without filters, k = 2', 'Chercher sans filtre, k = 2'),
        on: () => !ask.filters,
        run() {
          const on = ask.filters
          change({ city: 'Lyon', day: 3, filters: !on })
          if (!on) return back()
          kit.say(t('The search keeps A and C. Sheet B ranks third and stays out, so the model quotes the old price: €6.', 'La recherche garde A et C. La fiche B, troisième, reste dehors : le modèle cite l’ancien prix, 6 €.'))
        },
      },
    ],
    reset() {
      Object.assign(ask, { city: 'Lyon', day: 3, filters: true })
      cursor.set(3)
      lyonOut.set(0)
      lilleOut.set(1)
      ranked.set(0)
      pulse.set(0)
    },
    update(k) {
      const enter = (step) => k(step, 0, 0.02, 0.14)
      const leave = (step) => 1 - k(step + 1, 0, 0, 0.06)
      const aside = k(3, 2, 0, 0.06) * (1 - k(3, 3, 0.03, 0.12))
      room.fade(k.step === 0 ? 1 : k.step === 1 ? leave(0) : 0)
      map.fade(k.step === 1 ? enter(1) : k.step === 2 ? leave(1) : k.step === 3 ? enter(3) * (1 - aside) : 0)
      chain.fade(k.step === 2 ? enter(2) : k.step === 3 ? leave(2) : 0)
      luck.fade(k.step === 3 ? k(3, 2, 0.04, 0.12) * (1 - k(3, 3, 0, 0.05)) : 0)

      // ---- Step 1. The catalog changes. The weights do not.
      const arrive = k(0, 0, 0.4, 0.74)
      shelved[1].move(0, 0.7 * (1 - arrive), 3 * (1 - arrive)).fade(clamp(arrive * 5)).glow(0.6 * bump(k.raw(0, 0, 0.66, 0.98), 0.3))
      const lend = k(0, 2, 0.12, 0.4)
      const sweep = k(0, 3, 0.1, 0.32)
      onDesk
        .place(mix(-4.25, 1.08, lend), mix(2.2, 2.52, lend) + 1.3 * Math.sin(Math.PI * lend) + 0.2 * sweep, mix(0.1, 0.2, lend) + 1.4 * Math.sin(Math.PI * lend) + 1.6 * sweep)
        .fade(clamp(lend * 12) * (1 - sweep))
      // Into the model: the question, or the price read on the desk. Out of it: the answer.
      const ins = [k(0, 1, 0.12, 0.36), k(0, 2, 0.42, 0.57), k(0, 3, 0.4, 0.55)]
      const outs = [k(0, 1, 0.46, 0.7), k(0, 2, 0.59, 0.73), k(0, 3, 0.6, 0.73)]
      const passing = (list) => list.find((v) => v > 0 && v < 1) ?? 0
      const reading = ins.reduce((sum, v) => sum + bump(v, 0.2), 0)
      const inside = passing(ins)
      const outside = passing(outs)
      wire.fade(0)
      asks.place(wire.at(inside)).fade(bump(inside, 0.15)).write(k.beat === 2 ? euro(8) : t('May 1', '1er mai'))
      recalled
        // Along the right edge, so that it never covers the weights or the name.
        .place(mix(5.6, 4.35, clamp((outside - 0.75) * 4)), mix(k.beat === 2 ? 2.95 : 0.95, 4.2, outside), 1.15)
        .write(k.beat === 2 ? euro(8) : euro(6))
        .fade(bump(outside, 0.14))
      asked.glow(0.5 * bump(k.raw(0, 1, 0.06, 0.24), 0.3)).move(0, 0, 0.5 * bump(k.raw(0, 3, 0.3, 0.44), 0.4))
      feed.tone(c.value, reading)
      ;[brain, brainName].forEach((item) => item.glow(0.35 * reading))
      habit.glow(0.9 * bump(k.raw(0, 0, 0.1, 0.4), 0.3)).tone(c.weight, 0.5 * (bump(k.raw(0, 1, 0.34, 0.62), 0.3) + bump(k.raw(0, 3, 0.5, 0.7), 0.3)))
      drawer.tone(c.memory, 0.75 * k(0, 2, 0.42, 0.57) * (1 - sweep))
      const said = [k(0, 1, 0.68, 0.84), k(0, 2, 0.72, 0.86), k(0, 3, 0.72, 0.86)]
      const turn = said[2] > 0 ? 2 : said[1] > 0 ? 1 : 0
      const words = ['?', euro(6), euro(8), euro(6)]
      const spokenNow = said[turn] > 0.5 ? turn + 1 : turn
      flip(spoken, said[turn], words[turn], words[turn + 1]).tone(spokenNow === 2 ? c.compute : c.alert, spokenNow ? 1 : 0)

      // ---- Step 2. The sheets unroll, then the city and the date choose one.
      const testing = k.step === 3
      const free = k.step === 1 && k.beat === 4
      const drop = k(1, 0, 0.12, 0.5)
      const rise = k(1, 0, 0.52, 0.84)
      sheets.forEach((sheet, i) => {
        const land = testing ? 1 : stagger(drop, i, 3, 0.4)
        sheet.move(3 * (1 - land), 0, 0).fade(clamp(land * 3)).stretch(mix(0.14, 1, testing ? 1 : rise))
      })
      const [A, B, C] = sheets
      const sent = k(1, 1, 0.14, 0.44)
      const cut = k(1, 1, 0.5, 0.78)
      flyCity.place(mix(-0.15, lanes[0].top[0], sent), mix(1.0, 0.8, sent) + 0.9 * Math.sin(Math.PI * sent), mix(-2.8, LANE.Lyon, sent)).fade(bump(sent, 0.1))
      const dated = k(1, 2, 0.12, 0.38)
      flyDate.place(mix(3.3, dx(2), dated), mix(1.0, 0.7, dated) + 0.8 * Math.sin(Math.PI * dated), mix(-2.8, 2.2, dated)).fade(bump(dated, 0.1))
      flip(dateChip, k(1, 3, 0.1, 0.24), DATES[0], DATES[1])
      // The two filters: the day under the light, its strength, and how far each lane is set aside.
      let day = mix(2, 3, k(1, 3, 0.3, 0.66))
      let shine = k(1, 2, 0.4, 0.6)
      let lyonDim = 0
      let lilleDim = cut
      let lyonLit = k(1, 1, 0.42, 0.5)
      let reach = 0 // 0: the light crosses Lyon, 1: both lanes, -1: Lille
      if (free) {
        day = cursor.value
        lyonDim = lyonOut.value
        lilleDim = lilleOut.value
        reach = 1 - lilleOut.value - 2 * lyonOut.value
        shine = 1 - ranked.value
        lyonLit = shine
      }
      // ---- Step 4 replays the calendar with three test requests.
      const last = k(3, 3, 0.62, 0.8)
      if (testing) {
        const open = k(3, 1, 0.3, 0.52)
        const final = k.beat === 3
        day = final ? 3 : 3 - k(3, 0, 0.5, 0.66) + k(3, 1, 0.1, 0.28)
        shine = final ? last : k(3, 0, 0.12, 0.24)
        lilleDim = final ? last : k(3, 0, 0.1, 0.2) * (1 - open)
        lyonLit = shine
        reach = final ? 0 : open
      }
      const now = Math.round(day)
      days.forEach((tile, i) => tile.tone(soft(c.value), (i === now ? 1 : 0) * clamp(shine * 2)))
      // A sheet out of play darkens. The sheet under the light stays bright.
      const onB = clamp((day - 2.3) / 0.4)
      const crossed = [clamp(1 + reach), Math.abs(reach)]
      lights.forEach((light, i) => {
        const height = i ? 1.28 : mix(1.28, 1.68, onB)
        // The light enters the second lane from the front.
        light.place(dx(day), height / 2, LANE[i ? 'Lille' : 'Lyon'] + (i ? 0.76 * (1 - crossed[1]) : 0)).fade(0.42 * shine * clamp(crossed[i] * 4)).glow(1)
        light.object.scale.y = height
        light.object.scale.z = i ? Math.max(crossed[1], 0.01) : 1
      })
      const chosen = k.step === 1 ? k.beat >= 2 : testing
      const past = chosen ? shine : 0
      A.dim(0.75 * Math.max(past * onB, lyonDim * past)).glow(0.5 * past * (1 - onB) * (1 - lyonDim))
      B.dim(0.75 * Math.max(past * (1 - onB), lyonDim * past)).glow(0.5 * past * onB * (1 - lyonDim))
      C.dim(0.8 * lilleDim).glow(0.5 * past * (1 - lilleDim))
      lanes[0].tone(c.value, lyonLit * (1 - lyonDim)).dim(0.6 * lyonDim)
      lanes[1].tone(c.value, chosen ? shine * (1 - lilleDim) : 0).dim(0.6 * lilleDim)
      ranks.forEach((tag) => tag.fade(free ? ranked.value : 0))
      if (free && ranked.value > 0.01) {
        A.glow(0.5 * ranked.value)
        C.glow(0.5 * ranked.value)
        B.dim(0.75 * ranked.value)
      }

      // The desk: question, sheet, model, answer.
      ;[query, cityChip, dateChip].forEach((tile) => tile.fade(testing ? 0 : 1))
      const set = k.step === 1 ? k(1, 4, 0.06, 0.16) : k.step === 2 ? 1 : 0
      ;[tray, trayName, ticket, place, writer, reply].forEach((tile) => tile.fade(set))
      const carry = k(1, 4, 0.2, 0.48)
      const target = plane(-1.6, 0)
      proof
        .place(mix(B.top[0], target[0], carry), mix(B.top[1] + 0.1, target[1], carry) + 1.1 * Math.sin(Math.PI * carry), mix(B.top[2], target[2], carry) + 0.1)
        .fade(testing ? 0 : clamp(carry * 10) * set)
      const result = free ? outcome() : { proof: line(B8), reply: `${euro(8)} ${t('per day', 'par jour')}\n${source('B')}` }
      const flash = free ? 0.7 * pulse.value : 0
      proof.write(result.proof).glow(flash)
      writer.glow(0.6 * bump(k.raw(1, 4, 0.5, 0.76), 0.3))
      const wrote = k(1, 4, 0.68, 0.84)
      flip(reply, wrote, '?', result.reply).tone(soft(result.bad ? c.alert : c.compute), wrote > 0.5 ? 1 : 0).glow(flash)
      if (free) {
        const date = ask.day === 3 ? t('May 1', '1er mai') : t('April 30', '30 avril')
        cityChip.write(ask.city ?? t('city?', 'ville ?')).tone(soft(c.alert), ask.city ? 0 : 1)
        dateChip.write(DATES[ask.day - 2])
        ticket.write(`${ask.city ? `${ask.city}, ` : ''}${date}${t(':', ' :')}\n${t('how much?', 'combien ?')}`)
      }

      // ---- Step 4. The expected answers, one request at a time.
      const shown = [k(3, 0, 0.08, 0.16), k(3, 0, 0.46, 0.54), k(3, 1, 0.08, 0.16)]
      const proven = [k(3, 0, 0.26, 0.4), k(3, 0, 0.68, 0.82), k(3, 1, 0.6, 0.76)]
      requests.forEach((tile, i) => tile.fade(testing ? shown[i] : 0))
      answers.forEach((tile, i) => {
        flip(tile, proven[i], '?', expected[i]).fade(testing ? shown[i] : 0)
        if (proven[i] > 0.5) tile.tone(soft(c.compute), 1)
      })
      const found = [k(3, 3, 0.16, 0.28), k(3, 3, 0.4, 0.52), k(3, 3, 0.7, 0.84)]
      findName.fade(testing ? k(3, 3, 0.08, 0.18) : 0)
      finds.forEach((tile, i) => tile.fade(testing ? found[i] : 0).move(0, 0.3 * (1 - found[i]), 0))
      if (testing && k.beat === 3 && last < 1) {
        const pair = found[0] * (1 - last)
        A.glow(0.6 * pair)
        C.glow(0.6 * pair)
        B.glow(0.6 * found[1] * (1 - last)).dim(0.7 * found[0] * (1 - found[1]))
      }

      // ---- Step 3. The search sorts the sheets, a window keeps the first ones.
      const sort = k(2, 0, 0.42, 0.78)
      const drawn = k(2, 0, 0.1, 0.36)
      cards.forEach((card, i) => {
        const from = i === 0 ? 0 : i === 1 ? 2 : 1 // A, B, C before the search
        const depth = i === 1 ? 1.1 : i === 2 ? -0.2 : 0
        card
          .place(mix(KX[from], KX[i], sort), 1.2, 0.2 + depth * Math.sin(Math.PI * sort))
          .fade(stagger(drawn, from, 3, 0.4))
        places[i].fade(k(2, 0, 0.78, 0.86))
      })
      const keep = k(2, 1, 0.1, 0.26)
      const widen = k(2, 2, 0.12, 0.28)
      windows.forEach((frame, i) => frame.fade(i < 2 ? keep : widen))
      windows[2].move(-2.4 * (1 - widen), 0, -0.05)
      bar.fade(keep).write(widen > 0.5 ? 'k = 3' : 'k = 2').move(1.85 * widen, 0, 0)
      cards[2].dim(0.7 * k(2, 1, 0.12, 0.26) * (1 - widen))
      const sentTwo = k(2, 1, 0.36, 0.58)
      const sentThree = k(2, 2, 0.34, 0.56)
      falls.forEach((tag, i) => {
        const go = k.beat >= 2 ? sentThree : i < 2 ? sentTwo : 0
        tag.place(mix(KX[i], (i - 1) * 0.7, go), mix(0.4, LINK + 1.05, go), 0.9).fade(k.step === 2 ? bump(go, 0.12) : 0)
      })
      const chained = k(2, 1, 0.04, 0.14)
      ;[...links, ...joints].forEach((item) => item.fade(chained))
      const judged = [k(2, 1, 0.3, 0.4), k(2, 1, 0.58, 0.68), k(2, 1, 0.7, 0.8)]
      const again = [k(2, 2, 0.28, 0.38), k(2, 2, 0.58, 0.68), k(2, 2, 0.72, 0.82)]
      const first = [t('B is missing', 'B manque'), t('reads A and C', 'lit A et C'), t('€6, sheet A', '6 €, fiche A')]
      const second = [t('B is there', 'B est là'), t('picks A', 'choisit A'), t('€6, sheet A', '6 €, fiche A')]
      const hues = [[c.alert, c.compute], [null, c.alert], [c.alert, c.alert]]
      links.forEach((tile, i) => {
        const two = again[i] > 0
        const title = parts[i] + '\n'
        if (two) flip(tile, again[i], title + first[i], title + second[i])
        else flip(tile, judged[i], title + '?', title + first[i])
        const hue = two && again[i] > 0.5 ? hues[i][1] : judged[i] > 0.5 ? hues[i][0] : null
        if (hue) tile.tone(hue, 1)
      })
      // The second panel replaces the first one.
      const page = k(2, 3, 0, 0.1)
      ;[wish, bar, ...cards, ...places, ...windows, ...links, ...joints].forEach((item) => item.fade(item.opacity * (1 - page)))
      heads.forEach((label) => label.fade(k(2, 3, 0.06, 0.14)))
      runTiles.forEach((row, r) => {
        const from = 0.12 + r * 0.19
        const come = k(2, 3, from, from + 0.09)
        const done = k(2, 3, from + 0.09, from + 0.19)
        row[0].fade(come)
        row[1].fade(come).move(-0.6 * (1 - come), 0, 0)
        flip(row[2], done, '?', runs[r][2]).fade(come)
        if (done > 0.5) row[2].tone(runs[r][3] ? c.compute : c.alert, 1)
      })
      verdicts.forEach((tile, i) => {
        const come = k(2, 3, 0.72 + i * 0.08, 0.8 + i * 0.08)
        tile.fade(come).move(0, 0.3 * (1 - come), 0)
      })

      // ---- Step 4, middle. Each new try keeps 90% of the column before it.
      const walk = k.raw(3, 2, 0.16, 0.82) * N
      const at = Math.min(N - 1, Math.max(0, Math.ceil(walk) - 1))
      columns.forEach((column, i) => {
        const up = clamp(walk - i)
        column.fade(clamp(up * 4)).stretch(up).dim(i < at ? 0.35 : 0).tone(c.value, i === at ? 1 : 0)
      })
      const share = 0.9 ** (at + 1)
      const percent = n(share * 100, 0) + t('%', ' %')
      // Its number stays above the column before it, so the two never cross.
      crest.place(bx(at), -1.7 + TALL * (at ? 0.9 ** at : 0.9) + 0.08, 0.4).write(percent).fade(clamp(walk * 2))
      // The first column keeps its number, so that the fall from 90% to 12% can be read at the end.
      opening.fade(clamp(walk - 3))
      factor.fade(k(3, 2, 0.2, 0.3))
      tries.write(t(`${at + 1} good ${at ? 'answers' : 'answer'} out of ${at + 1}`, `${at + 1} bonne${at ? 's' : ''} réponse${at ? 's' : ''} sur ${at + 1}`))
      chance.write(t(`chance: ${percent}`, `probabilité : ${percent}`))
    },
  }
}

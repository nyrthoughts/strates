// A photo enters a language model: 196 squares become 196 rows, and each row takes one of 2,048 places.
export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, stagger, bump } = kit
  // A full space between thousands: the narrow one disappears at this size.
  const hash = (a, b = 0) => {
    const v = Math.sin(a * 127.1 + b * 311.7 + 7.3) * 43758.5453
    return v - Math.floor(v)
  }

  // ---- The photo: a dial with a red needle, 14 × 14 squares, and a small lamp in the corner --------------
  const SIDE = 14
  const kindAt = (col, row, angle) => {
    const x = col - 6.5
    const y = 6.5 - row
    const r = Math.hypot(x, y)
    if (col === 12 && row === 1) return 'lamp'
    if (r > 6.9) return 'back'
    if (r > 5.7) return 'rim'
    const [cx, cy] = [Math.cos(angle), Math.sin(angle)]
    const along = x * cx + y * cy
    if (r < 1.2) return 'hub'
    if (along > 0 && along < 5 && Math.abs(x * cy - y * cx) < 0.62) return 'needle'
    return 'face'
  }
  const paint = { back: '#31485c', rim: '#8aa0b0', face: '#e9f0f4', needle: '#e0383f', hub: '#33424e', lamp: '#22333f' }
  const LAMP = '#ffd23f'
  const picture = (angle, lit = false) =>
    Array.from({ length: SIDE * SIDE }, (_, i) => {
      const kind = kindAt(i % SIDE, Math.floor(i / SIDE), angle)
      return kind === 'lamp' && lit ? LAMP : paint[kind]
    })
  const average = (list) => {
    const sum = [0, 0, 0]
    for (const hex of list) for (let j = 0; j < 3; j++) sum[j] += parseInt(hex.slice(1 + 2 * j, 3 + 2 * j), 16) / list.length
    return '#' + sum.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
  }
  // Four neighbors merged into one square keep only their average color.
  const merged = (colors) =>
    colors.map((_, i) => {
      const x = 2 * Math.floor((i % SIDE) / 2)
      const y = 2 * Math.floor(i / SIDE / 2)
      return average([0, 1, SIDE, SIDE + 1].map((d) => colors[y * SIDE + x + d]))
    })

  // The learner chooses how many images enter, and how many rows each one keeps.
  const images = kit.smooth(8)
  const kept = kit.smooth(49)

  // ---- Upper panel: from the photo to the next word ------------------------------------------------------
  const top = kit.group({ at: [0, 4.1, 0] })
  const wallA = kit.wall({ parent: top, w: 13.4, h: 7.7, at: [0, 0] })
  const P = 0.285
  const angle = 0.36
  const photoColors = picture(angle)
  const photo = kit.cells({ parent: top, at: [-4.45, 0.95, 0.14], cols: SIDE, rows: SIDE, size: [0.265, 0.265, 0.2], gap: 0.02, plane: 'wall', color: c.base })
  const photoLabel = kit.label({ parent: top, at: [-4.45, 3.05, 0.3], anchor: 'bottom', text: t('196 squares', '196 carrés') })
  // One column of the photo stands for all of them: 14 squares, 14 rows of numbers, at the same height.
  const COLUMN = 9
  const sent = kit.cells({ parent: top, at: [-4.45 + (COLUMN - 6.5) * P, 0.95, 0.42], cols: 1, rows: SIDE, size: [0.265, 0.265, 0.2], gap: 0.02, plane: 'wall' })
  const encoder = kit.block({ parent: top, at: [-1.95, 0.95, 0.4], size: [0.5, 4.3, 0.9], color: c.base })
  const encoderLabel = kit.label({ parent: top, at: [-2.25, -1.72, 0.8], anchor: 'right', text: t('vision\nencoder', 'encodeur\nvisuel') })
  const NARROW = -0.95
  const narrow = kit.cells({ parent: top, at: [NARROW, 0.95, 0.14], cols: 4, rows: SIDE, size: [0.265, 0.265, 0.2], gap: 0.02, plane: 'wall', color: c.base })
  const narrowLabel = kit.label({ parent: top, at: [NARROW, 3.05, 0.3], anchor: 'bottom', text: t('1,024\nnumbers', '1 024\nnombres') })
  // Only one column of squares is drawn as rows. The picture says so as long as the learner could wonder.
  const narrowNote = kit.label({ parent: top, at: [NARROW, -1.2, 0.3], anchor: 'top', style: 'plain', size: 's', color: c.muted, text: t('14 rows\nof 196', '14 lignes\nsur 196') })
  const GATE = 0.15
  const gate = kit.block({ parent: top, at: [GATE, 0.95, 0.35], size: [0.72, 4.3, 0.8], color: '#4a3f78' })
  const weights = kit.cells({ parent: top, at: [GATE, 0.95, 0.78], cols: 2, rows: SIDE, size: [0.24, 0.24, 0.1], gap: 0.045, plane: 'wall', color: c.weight })
  const gateLabel = kit.label({ parent: top, at: [GATE - 0.7, -1.3, 0.9], anchor: 'top', color: c.weight, text: t('projector\n1,024 × 4,096', 'projecteur\n1 024 × 4 096') })

  // What the language model reads: rows of 16 cells, each cell standing for 256 numbers.
  const WIDE = 3.5
  const tray = kit.block({ parent: top, at: [WIDE, 0.43, 0.03], size: [4.86, 5.36, 0.14], color: c.deep, radius: 0.05 })
  const wide = kit.cells({ parent: top, at: [WIDE, 0.95, 0.2], cols: 16, rows: SIDE, size: [0.265, 0.265, 0.2], gap: 0.02, plane: 'wall', color: c.base })
  const wideLabel = kit.label({ parent: top, at: [WIDE, 3.05, 0.3], anchor: 'bottom', text: t('rows of 4,096 numbers', 'lignes de 4 096 nombres') })
  const TEXT_Y = [-1.45, -1.45 - P, -1.45 - 2 * P]
  const text = kit.cells({ parent: top, at: [WIDE, TEXT_Y[1], 0.2], cols: 16, rows: 3, size: [0.265, 0.265, 0.2], gap: 0.02, plane: 'wall', color: c.base })
  const words = kit.label({ parent: top, at: [5.94, TEXT_Y[1], 0.3], anchor: 'left', style: 'plain', size: 's', text: t('Photo\nof\na', 'Une\nphoto\nde') })
  const wideNote = kit.label({ parent: top, at: [5.94, 0.95, 0.3], anchor: 'left', style: 'plain', size: 's', color: c.muted, text: t('14 rows\nof 196', '14 lignes\nsur 196') })

  // The model, its guesses for the next word, and the caption that holds the right answer.
  const model = kit.block({ parent: top, at: [WIDE, -2.85, 0.3], size: [4.86, 1, 0.6], color: c.base, face: 'front', text: t('language model', 'modèle de langage'), textSize: 0.43 })
  const frozen = kit.label({ parent: top, at: [WIDE, -3.42, 0.6], anchor: 'top', color: c.memory, text: t('frozen', 'gelé'), size: 's' })
  // One lying bar per candidate word. Its length is the model's confidence.
  const START = -1.05
  const LONG = 1.7
  const lying = [0, 0, -Math.PI / 2]
  const guess = [t('cat', 'chat'), t('dial', 'cadran'), t('bike', 'vélo')]
  const aim = [t('up', 'haut'), t('right', 'droite'), t('down', 'bas')]
  const BY = [-2, -2.68, -3.36]
  const before = [0.5, 0.2, 0.3]
  const after = [0.08, 0.86, 0.06]
  const bars = BY.map((y) => kit.block({ parent: top, at: [START + LONG / 2, y, 0.25], size: [0.4, LONG, 0.4], turn: lying, color: c.metal }))
  const missing = kit.block({ parent: top, at: [START + LONG / 2, BY[1], 0.22], size: [0.4, LONG, 0.3], turn: lying, color: c.alert })
  const barLabels = BY.map((y, i) => kit.label({ parent: top, at: [START - 0.06, y, 0.4], anchor: 'right', style: 'plain', size: 's', text: guess[i] }))
  const nextLabel = kit.label({ parent: top, at: [START + 0.75, -1.72, 0.3], anchor: 'bottom', style: 'plain', size: 's', color: c.muted, text: t('next word', 'mot suivant') })
  const caption = kit.block({ parent: top, at: [-4.6, -2.68, 0.2], size: [3.7, 0.66, 0.3], color: '#dfeaf2', face: 'front', text: t('Photo of a dial', 'Une photo de cadran'), textSize: 0.34 })
  const captionLabel = kit.label({ parent: top, at: [-4.6, -2.25, 0.3], anchor: 'bottom', style: 'plain', size: 's', color: c.muted, text: t('its true caption', 'sa vraie légende') })
  // The error enters the model, climbs through what it read, and ends in the projector.
  const UP = 1.2
  const error = kit.path([[0.7, BY[1], 0.6], [UP, BY[1], 0.8], [UP, 0.95, 0.8], [0.68, 0.95, 0.85]], { parent: top, color: c.alert, width: 0.055, arrow: true, beads: 5, beadColor: '#ffd0d5' })
  const said = kit.path([[1.1, BY[1], 0.4], [0.75, BY[1], 0.4]], { parent: top, color: c.text, width: 0.04, arrow: true })

  // ---- Lower panel: the window. 64 columns of 32 places, filled column by column --------------------------
  const bottom = kit.group({ at: [0, -4.1, 0] })
  const wallB = kit.wall({ parent: bottom, w: 13.8, h: 7.95, at: [0, 0.14] })
  const TOTAL = 2048
  const ROWS = 32
  const PX = 0.19
  const LEFT = -6.08
  const GRID_Y = -0.55
  const seats = kit.cells({ parent: bottom, at: [0, GRID_Y, 0.08], cols: 64, rows: ROWS, size: [0.165, 0.115, 0.12], gap: 0.025, plane: 'wall', color: c.base, radius: 0.015 })
  const beyond = kit.cells({ parent: bottom, at: [6.08 + 2 * PX, GRID_Y, 0.1], cols: 4, rows: ROWS, size: [0.165, 0.115, 0.16], gap: 0.025, plane: 'wall', color: c.alert, radius: 0.015 })
  const xOf = (place) => LEFT + (place / ROWS) * PX
  const Q = 0.075
  const THUMB_Y = 2.45
  const angles = [2.6, 2.3, 2, 1.7, 1.4, 1.15, 0.9, 0.72, 0.6, 0.5]
  // The lamp lights up in one image only.
  const EVENT = 4
  const thumbs = angles.map((a, i) => {
    const sharp = picture(a, i === EVENT)
    return {
      sharp,
      blurred: merged(sharp),
      item: kit.cells({ parent: bottom, at: [xOf((i + 0.5) * 196), THUMB_Y, 0.1], cols: SIDE, rows: SIDE, size: [0.07, 0.07, 0.07], gap: 0.005, plane: 'wall', shadow: false, radius: 0.004 }),
    }
  })
  const lampAt = [xOf((EVENT + 0.5) * 196) + 5.5 * Q, THUMB_Y + 5.5 * Q, 0.16]
  const lampLabel = kit.label({ parent: bottom, at: [lampAt[0] - 0.1, lampAt[1] + 0.24, 0.16], to: lampAt, anchor: 'bottom', size: 's', text: t('lamp on', 'voyant allumé') })
  const mergeLabel = kit.label({ parent: bottom, at: [xOf(4 * 196), THUMB_Y - 0.62, 0.2], anchor: 'top', text: t('196 rows per frame', '196 lignes par image') })
  const windowLabel = kit.label({ parent: bottom, at: [0, 3.74, 0.2], text: t('window: 2,048 places, 1 cell = 1 row', 'fenêtre : 2 048 places, 1 case = 1 ligne') })
  const photosLabel = kit.label({ parent: bottom, at: [LEFT, -3.2, 0.2], anchor: 'left', color: c.value, text: '8 × 196 = 1 568' })
  // Created where it goes furthest, above ten images of 196 rows: the camera keeps that much room for it.
  const textLabel = kit.label({ parent: bottom, at: [xOf(2060), 1.78, 0.2], anchor: 'bottom', text: t('text\n200', 'texte\n200') })
  const sum = kit.label({ parent: bottom, at: [6.45, -3.2, 0.2], anchor: 'right', text: '2 048 − 1 568 − 200 = 280' })
  const free = kit.label({ parent: bottom, at: [xOf(1908), GRID_Y, 0.4], size: 'xl', color: c.compute, text: '280' })
  const freeLabel = kit.label({ parent: bottom, at: [xOf(1320), GRID_Y - 0.55, 0.4], anchor: 'top', style: 'plain', text: '' })
  const forReply = [t('places for the reply', 'places pour la réponse'), t('places for the reply\n(280 before)', 'places pour la réponse\n(280 avant)')]

  const opening = { on: [photo, tray, wideLabel, words, model], yaw: -10, pitch: 7 }
  const encode = { on: [photo, photoLabel, encoder, encoderLabel, narrow, narrowLabel, narrowNote], yaw: -12, pitch: 7 }
  const project = { on: [narrow, narrowLabel, gate, gateLabel, tray, wideLabel, wideNote, words, model], yaw: -8, pitch: 6 }
  const chain = { on: [photo, encoderLabel, narrowLabel, gateLabel, tray, wideLabel, wideNote, words, model], yaw: -8, pitch: 6 }
  const learn = { on: [wallA, words, barLabels, frozen], yaw: -8, pitch: 6, pad: 0.02 }
  const all = { on: [wallB, textLabel, windowLabel], yaw: -6, pitch: 6, pad: 0.02 }
  const near = { on: [thumbs[EVENT - 1].item, thumbs[EVENT].item, lampLabel, mergeLabel], yaw: -10, pitch: 6 }

  return {
    steps: [
      {
        title: t('A photo becomes rows of numbers', 'La photo devient des lignes de nombres'),
        beats: [
          {
            shot: opening,
            say: t(
              'This language model only reads rows of **4,096 numbers**, here one per word. The photo is just a grid of colors.',
              'Ce modèle de langage ne lit que des lignes de **4 096 nombres**, ici une par mot. La photo n’est qu’une grille de couleurs.',
            ),
          },
          {
            shot: encode,
            say: t(
              'A **vision encoder** cuts the photo into 196 squares. Each square comes out as a row of 1,024 numbers. Follow this column of 14.',
              'Un **encodeur visuel** découpe la photo en 196 carrés. Chaque carré ressort en une ligne de 1 024 nombres. Suis cette colonne de 14.',
            ),
          },
          {
            shot: project,
            say: t(
              'These rows are too short for the model. The **projector**, a learned matrix, turns 1,024 numbers into 4,096.',
              'Ces lignes sont trop courtes pour le modèle. Le **projecteur**, une matrice apprise, passe de 1 024 nombres à 4 096.',
            ),
          },
          {
            shot: chain,
            say: t(
              'Only the width changed: **196 rows** went in, 196 came out. The model reads them before the words, in the same format.',
              'Seule la largeur change : **196 lignes** entrent, 196 sortent. Le modèle les lit avant les mots, dans le même format.',
            ),
          },
        ],
      },
      {
        title: t('Teach the rows a meaning', 'Donner un sens aux lignes'),
        beats: [
          {
            shot: learn,
            say: t(
              'The right width is not enough. With an untrained projector, the model misreads the photo and expects the word **cat**.',
              'La bonne largeur ne suffit pas. Avec un projecteur non entraîné, le modèle comprend mal la photo et attend le mot **chat**.',
            ),
          },
          {
            say: t(
              'The caption says **dial**. The error travels back through the model, which stays frozen, and corrects the projector.',
              'La légende dit **cadran**. L’erreur remonte à travers le modèle, qui reste gelé, et corrige le projecteur.',
            ),
          },
          {
            say: t(
              'After many photos with their captions, the rows carry what the photo shows. The model now expects **dial**.',
              'Après beaucoup de photos légendées, les lignes portent ce que montre la photo. Le modèle attend maintenant **cadran**.',
            ),
          },
          {
            say: t(
              'Then the model itself is **adjusted** too, on questions about images, so that it follows instructions.',
              'Ensuite, le modèle lui-même est **ajusté**, avec des questions sur des images, pour qu’il suive des consignes.',
            ),
          },
        ],
      },
      {
        title: t('Every row takes a place', 'Chaque ligne prend une place'),
        beats: [
          {
            shot: all,
            say: t(
              'The model’s window holds **2,048 places**, one per row of numbers. Eight video frames of 196 rows each already fill 1,568.',
              'La fenêtre du modèle compte **2 048 places**, une par ligne de nombres. Huit images d’une vidéo, à 196 lignes chacune, en prennent 1 568.',
            ),
          },
          {
            say: t(
              'The text takes 200 more. That leaves **280 places** for the whole reply.',
              'Le texte en prend 200 de plus. Il reste **280 places** pour toute la réponse.',
            ),
          },
          {
            say: t(
              'The reply is written there, token by token. Each new token looks back at every row before it. At **0 free places**, it must stop.',
              'La réponse s’y écrit token par token. Chaque nouveau token consulte toutes les lignes d’avant. À **0 place libre**, elle s’arrête.',
            ),
          },
          {
            shot: near,
            say: t(
              'To save places, merge squares four by four: **49 rows** per frame instead of 196. The small lamp almost vanishes.',
              'Pour gagner de la place, on réunit les carrés par quatre : **49 lignes** par image au lieu de 196. Le petit voyant s’efface presque.',
            ),
          },
          {
            shot: all,
            say: t(
              'The eight frames now take only 392 places. The reply gets **1,456**, at the cost of fine detail.',
              'Les huit images ne prennent plus que 392 places. La réponse en reçoit **1 456**, au prix des petits détails.',
            ),
          },
        ],
      },
    ],
    explore: [2, 4, 1],
    hint: t(
      'Go back to 196 rows per frame, then switch to 10 frames. Predict the free places before you look.',
      'Reviens à 196 lignes par image, puis passe à 10 images. Prédis les places libres avant de regarder.',
    ),
    buttons: [
      ...[8, 10].map((count) => ({
        label: t(`${count} frames`, `${count} images`),
        on: () => images.target === count,
        run() {
          images.to(count)
          kit.say(verdict())
        },
      })),
      ...[196, 49].map((rows) => ({
        label: t(`${rows} rows per frame`, `${rows} lignes par image`),
        on: () => kept.target === rows,
        run() {
          kept.to(rows)
          kit.say(verdict())
        },
      })),
    ],
    reset() {
      images.set(8)
      kept.set(49)
    },
    update(k) {
      const upper = 1 - k(2, 0, 0.1, 0.25)
      const lower = k(2, 0, 0, 0.12)
      top.fade(upper)
      bottom.fade(lower)
      if (upper > 0) drawUpper(k)
      if (lower > 0) drawLower(k)
    },
  }

  function verdict() {
    const photos = images.target * kept.target
    const left = TOTAL - photos - 200
    const start = `${images.target} × ${kept.target} = ${n(photos)}. `
    return left < 0
      ? start + t(`With the text, ${n(-left)} places are missing. The end of the text is cut off, and nothing is left for the reply.`, `Avec le texte, il manque ${n(-left)} places. La fin du texte est coupée, et il ne reste rien pour la réponse.`)
      : start + t(`With 200 for the text, ${n(left)} places remain for the reply.`, `Avec 200 pour le texte, il reste ${n(left)} places pour la réponse.`)
  }

  function drawUpper(k) {
    const learned = k(1, 2, 0.2, 0.7)
    const doubt = k(1, 0, 0.05, 0.25) * (1 - learned)

    // Step 1. The photo opens into squares, and one column of squares crosses the encoder.
    const cut = k(0, 1, 0.08, 0.25)
    const traced = k(0, 1, 0.16, 0.27) * (1 - k(0, 2, 0.02, 0.14))
    for (let i = 0; i < SIDE * SIDE; i++)
      photo.set(i, { color: i % SIDE === COLUMN || traced === 0 ? photoColors[i] : blend(photoColors[i], '#22384b', 0.55 * traced), scale: mix(1.07, 0.9, cut) })
    photo.glow(0.6 * bump(k.raw(0, 0, 0.6, 1), 0.3))
    const calm = 1 - k(1, 0, 0, 0.1)
    photoLabel.fade(cut * calm)
    // It steps aside while the camera is on the encoder: that sentence is about the 1,024 numbers.
    wideLabel.fade(calm * (1 - k(0, 1, 0, 0.1) + k(0, 2, 0.05, 0.15)))
    for (let r = 0; r < SIDE; r++) {
      const go = k(0, 1, 0.28 + 0.022 * r, 0.42 + 0.022 * r)
      sent.set(r, { color: photoColors[r * SIDE + COLUMN], offset: [go * (-1.95 - (-4.45 + (COLUMN - 6.5) * P)), 0, 0], scale: 0.9 })
    }
    sent.fade(k(0, 1, 0.25, 0.28) * (1 - k(0, 1, 0.72, 0.76)))
    encoder.fade(k(0, 1, 0, 0.14)).tone(c.compute, 0.5 * bump(k.raw(0, 1, 0.28, 0.85), 0.2))
    encoderLabel.fade(k(0, 1, 0.02, 0.12) * (1 - k(0, 2, 0, 0.1) + k(0, 3, 0.02, 0.14)) * calm)
    narrowLabel.fade(k(0, 1, 0.6, 0.72) * calm)
    narrowNote.fade(k(0, 1, 0.6, 0.72) * (1 - k(0, 2, 0, 0.1)))
    wideNote.fade(k(0, 2, 0.5, 0.65) * calm)
    // Both labels start with the same count: the projector changed the width only.
    if (k.since(0, 3) && k(0, 3, 0, 0.12) > 0.5) {
      narrowLabel.write(t('196 rows\nof 1,024', '196 lignes\nde 1 024'), c.value)
      wideLabel.write(t('196 rows of 4,096', '196 lignes de 4 096'), c.value)
    }
    const sweep = k.step > 0 ? k.raw(1, 0, 0.08, 0.5) : k.raw(0, 3, 0.1, 0.85)
    const rowGlow = (r) => bump(clamp((sweep * (SIDE + 6) - r) / 3), 0.5)
    for (let r = 0; r < SIDE; r++)
      for (let j = 0; j < 4; j++) {
        const slide = (1 - k(0, 1, 0.4 + 0.022 * r, 0.56 + 0.022 * r)) * -1.45
        narrow.set(narrow.index(j, r), {
          color: c.value,
          amount: 0.15 + 0.85 * value(r, j * 5, 1),
          offset: [slide, 0, 0.25 * rowGlow(r)],
          scale: NARROW + (j - 1.5) * P + slide < -1.95 ? 0 : 1,
        })
      }

    // The projector: a short row goes in, a row four times wider comes out.
    for (let r = 0; r < SIDE; r++)
      for (let j = 0; j < 16; j++) {
        // The row slides out in one piece. What is still inside the projector stays hidden.
        const slide = (1 - k(0, 2, 0.24 + 0.024 * r, 0.5 + 0.024 * r)) * -5.5
        const shown = mix(value(r, j, 1), hash(r + 40, j), doubt)
        wide.set(wide.index(j, r), {
          color: c.value,
          amount: (0.15 + 0.85 * shown) * mix(1, 0.75, doubt),
          offset: [slide, 0, 0.25 * rowGlow(r)],
          scale: WIDE + (j - 7.5) * P + slide < GATE ? 0 : 1,
        })
      }
    const trained = k(1, 1, 0.68, 0.95) * 0.35 + 0.65 * k(1, 2, 0.1, 0.6)
    for (let i = 0; i < 28; i++) weights.set(i, { color: '#2c2450', amount: 0.75 * mix(hash(i, 3), hash(i, 9), trained) })
    const hum = bump(k.raw(0, 2, 0.25, 0.9), 0.2)
    const fix = bump(k.raw(1, 1, 0.66, 1), 0.2) + bump(k.raw(1, 2, 0.08, 0.65), 0.2)
    const built = k(0, 2, 0, 0.14)
    gate.glow(Math.max(hum, clamp(fix))).fade(built)
    weights.glow(clamp(fix)).fade(built)
    gateLabel.fade(k(0, 2, 0.02, 0.14) * calm)

    // The words are already in the format of the model.
    const asked = k(1, 3, 0.1, 0.24)
    words.fade(1 - asked)
    for (let r = 0; r < 3; r++) {
      const wake = k(0, 0, 0.15 + 0.15 * r, 0.35 + 0.15 * r)
      for (let j = 0; j < 16; j++)
        text.set(text.index(j, r), { color: '#e8f3fb', offset: [0, 0, 0.25 * rowGlow(SIDE + r)], amount: stagger(wake, j, 16) * (0.2 + 0.8 * mix(hash(r + 90, j), hash(r + 50, j), asked)) })
    }

    // Step 2. The model bets on the next word, the caption gives the answer, the error goes back.
    const bet = k(1, 0, 0.5, 0.8)
    const show = k(1, 0, 0.42, 0.52)
    const tuned = k(1, 3, 0.45, 0.8)
    const target = k(1, 1, 0.12, 0.28)
    model.fade(1 - k(0, 1, 0, 0.1) + k(0, 2, 0, 0.12)).glow(0.6 * bump(k.raw(1, 0, 0.2, 0.55), 0.3))
    const share = (i) => mix(mix(mix(before[i], after[i], learned), [0.4, 0.3, 0.3][i], asked), [0.08, 0.84, 0.08][i], tuned)
    const sure = learned * (1 - asked) + tuned
    bars.forEach((bar, i) => {
      bar.fade(show).stretch(share(i) * bet).tone(c.compute, i === 1 ? sure : 0)
      barLabels[i].fade(show).write((asked > 0.5 ? aim : guess)[i], i === 1 && sure > 0.5 ? c.compute : c.text)
    })
    nextLabel.fade(show)
    const gap = 1 - share(1)
    missing.fade(target).move(LONG * (1 - gap), 0, 0).stretch(gap * target)
    caption.fade(target).glow(0.4 * bump(k.raw(1, 1, 0.1, 0.45), 0.3))
    if (asked > 0.5) {
      caption.write(t('Where is it pointing?', 'Où pointe l’aiguille ?'))
      captionLabel.write(t('new text', 'nouveau texte'))
    }
    captionLabel.fade(target)
    frozen.fade(target * (1 - k(1, 3, 0.15, 0.3)))
    const back = k(1, 1, 0.34, 0.68)
    said.fade(show * (1 - k(1, 1, 0.3, 0.36) * (1 - k(1, 2, 0.6, 0.75)))).draw(show)
    error.draw(back).fade(k(1, 1, 0.32, 0.36) * (1 - k(1, 2, 0.55, 0.7))).flow(2 * k.raw(1, 1, 0.5, 1) + 4 * k.raw(1, 2, 0, 0.6), back)
    const adjust = k(1, 3, 0.2, 0.6)
    // The error crosses the frozen model, which comes out unchanged. Only the last beat changes it.
    const crossed = 0.45 * bump(k.raw(1, 1, 0.34, 0.66), 0.35)
    model
      .tone(adjust > 0 ? c.weight : c.alert, adjust > 0 ? adjust : crossed)
      .glow(Math.max(0.6 * bump(k.raw(1, 0, 0.2, 0.55), 0.3), bump(k.raw(1, 3, 0.15, 0.9), 0.25)))
    if (k.step === 1) kit.focus(0.6 * k(1, 0, 0, 0.12), wallA, photo, gate, weights, tray, wide, text, words, model, bars, missing, barLabels, nextLabel, caption, captionLabel, error, said, frozen)
  }

  // Once trained, squares that show the same thing give similar rows.
  function value(r, j, sharp) {
    const kind = kindAt(COLUMN, r, angle)
    const seed = { back: 11, rim: 23, face: 37, needle: 53, hub: 71, lamp: 5 }[kind]
    return mix(hash(r, j), hash(seed, j) * 0.85 + 0.15 * hash(r, j), sharp)
  }

  function drawLower(k) {
    const shrink = k(2, 4, 0.2, 0.75)
    const settled = k(2, 4, 0, 0.2)
    const rows = mix(196, kept.value, shrink)
    const count = mix(8, images.value, k(2, 4, 0, 0.1))
    const photos = count * rows
    const poured = k.raw(2, 0, 0.18, 0.88)
    const asked = k(2, 1, 0.15, 0.55)
    const reply = 280 * k.raw(2, 2, 0.12, 0.85) * (1 - k(2, 3, 0, 0.1))
    const end = photos + 200 * asked

    // Each image lands above its places, then fills them.
    const merge = k(2, 3, 0.25, 0.8) * mix(1, (196 - kept.value) / 147, settled)
    thumbs.forEach(({ item, sharp, blurred }, i) => {
      const land = k(2, 0, 0.12 + 0.08 * i, 0.22 + 0.08 * i)
      // The images shrink with their places, so one row holds them until they are half as wide.
      const small = clamp(rows / 196, 0.5, 1)
      item
        // Then every other image rises into a second row, and they stand two by two above the places they share.
        .place(
          mix(xOf((i + 0.5) * rows), xOf((2 * Math.floor(i / 2) + 1) * rows), kit.ease(clamp((98 - rows) / 49))),
          THUMB_Y + 0.9 * (1 - land) + (small - 1) * 0.525 + (i % 2 ? 0 : 1.12 * small * kit.ease(clamp((130 - rows) / 32))),
          0.1,
        )
        .size(small)
        .fade(land * clamp(count - i))
      const gather = clamp(merge * 2)
      const join = clamp(merge * 2 - 1)
      for (let j = 0; j < SIDE * SIDE; j++) {
        const [x, y] = [j % SIDE, Math.floor(j / SIDE)]
        const [dx, dy] = [x % 2 ? -0.5 : 0.5, y % 2 ? 0.5 : -0.5]
        const first = x % 2 === 0 && y % 2 === 0
        item.set(j, {
          color: join > 0 ? blend(sharp[j], blurred[j], join) : sharp[j],
          offset: [dx * Q * join, dy * Q * join, 0],
          scale: (join >= 1 ? (first ? 2 : 0) : mix(1, 2, join)) * (1 - 0.18 * gather * (1 - join)),
        })
      }
    })

    // Color of every place: image, text, reply or free.
    const reading = k.on(2, 2) ? bump(k.raw(2, 2, 0.1, 0.9), 0.1) : 0
    const wave = (k.raw(2, 2, 0.1, 0.9) * 2) % 1
    for (let i = 0; i < TOTAL; i++) {
      const col = i % 64
      const place = col * ROWS + Math.floor(i / 64)
      let color = c.base
      let amount = 0
      if (place < photos) {
        const image = Math.min(Math.floor(place / rows), 9)
        const inside = place - image * rows
        const filled = k.on(2, 0) ? clamp((poured * 8 - image) * 196 - inside) : 1
        color = image % 2 ? '#d9862f' : c.value
        amount = filled
      } else if (place < end) {
        color = '#e8f3fb'
        amount = 1
      } else if (place < end + reply) {
        color = c.compute
        amount = 1
      } else if (shrink > 0) {
        color = c.compute
        amount = 0.22 * shrink
      }
      if (reading > 0 && place < end) amount *= 1 - 0.4 * reading * (1 - clamp(1 - Math.abs(col - mix(70, -14, wave)) / 14))
      seats.set(i, { color, amount })
    }
    // Rows that find no place hang outside the window.
    const over = Math.max(0, end - TOTAL)
    beyond.fade(over > 0.5 ? 1 : 0)
    for (let i = 0; i < 4 * ROWS; i++) beyond.set(i, { scale: (i % 4) * ROWS + Math.floor(i / 4) < over ? 1 : 0 })

    // The numbers follow the picture while the images shrink.
    const [shownCount, perImage] = [Math.round(count), Math.round(rows)]
    const total = shownCount * perImage
    const left = TOTAL - total - 200
    windowLabel.fade(k(2, 0, 0.02, 0.12))
    photosLabel.write(`${shownCount} × ${perImage} = ${n(total)}`).fade(k(2, 0, 0.8, 0.92))
    textLabel.place(xOf(photos + 100) + 0.24 * clamp((196 - rows) / 147), 1.78, 0.2).fade(asked)
    sum
      .write([`${n(TOTAL)} − `, [n(total), c.value], ' − 200 = ', [n(left), left < 0 ? c.alert : c.compute]])
      .fade(k(2, 1, 0.5, 0.65))
    const remaining = Math.round(left - reply)
    const middle = xOf((Math.min(TOTAL, photos + 200) + TOTAL) / 2)
    const roomy = clamp((TOTAL - photos - 200 - 500) / 400)
    free
      .write(n(Math.max(0, remaining)), remaining <= 0 ? c.alert : c.compute)
      .place(middle, GRID_Y + 0.6 * roomy * shrink, 0.4)
      .fade(k(2, 1, 0.6, 0.75) * (left < 0 ? 0 : 1))
    freeLabel.write(forReply[images.target === 8 && kept.target === 49 ? 1 : 0]).place(middle, GRID_Y - 0.2, 0.4).fade((roomy * shrink - 0.8) * 5)
    const zoomed = k(2, 3, 0.08, 0.2) * (1 - settled)
    lampLabel.fade(zoomed)
    seats.dim(0.75 * zoomed)
    mergeLabel.write(merge > 0.75 ? t('49 rows per frame', '49 lignes par image') : t('196 rows per frame', '196 lignes par image')).fade(zoomed)
  }

  function blend(a, b, k) {
    let out = '#'
    for (let j = 1; j < 7; j += 2)
      out += Math.round(mix(parseInt(a.slice(j, j + 2), 16), parseInt(b.slice(j, j + 2), 16), k)).toString(16).padStart(2, '0')
    return out
  }
}

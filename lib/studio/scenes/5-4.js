// FlashAttention: 64 blocks computed on the chip, and a summary of three numbers revised with one factor.
// Scores 1,000 and 1,001, values 2 and 10, output 7.848.
export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, ease, stagger, bump } = kit
  const f3 = (v) => n(v, 3)
  const MiB = t(' MiB', ' Mio')
  // The learner can change the gap between the two scores, shift both, or stop subtracting the maximum.
  const gap = kit.smooth(1)
  const start = kit.smooth(1000)
  const raw = kit.smooth(0)

  // ---- The map: a large slow memory on the left, the chip and its small fast memory on the right.
  const map = kit.group()
  const TX = -2.8 // the score table
  const RZ = 0.45 // the road between the two
  const ground = kit.floor({ parent: map, w: 14.7, d: 8 })
  kit.block({ parent: map, at: [-3.45, 0.08, 0], size: [7.1, 0.16, 7.3], color: c.deep })
  kit.block({ parent: map, at: [5.05, 0.08, 0], size: [4.1, 0.16, 7.3], color: c.deep })
  const hbmLabel = kit.label({ parent: map, at: [-3.45, 0.2, -3.7], anchor: 'bottom', color: c.memory, text: t('HBM, slower', 'HBM, plus lente') })
  const chipLabel = kit.label({ parent: map, at: [5.05, 0.2, -3.7], anchor: 'bottom', color: c.compute, text: t('GPU chip', 'puce du GPU') })
  const table = kit.cells({ parent: map, at: [TX, 0.38, RZ], cols: 8, rows: 8, size: [0.56, 0.44, 0.56], gap: 0.07, color: c.base })
  const askers = kit.cells({ parent: map, at: [-6.1, 0.27, RZ], cols: 1, rows: 8, size: [0.56, 0.22, 0.56], gap: 0.07, color: c.compute })
  const sources = kit.cells({ parent: map, at: [TX, 0.27, -2.8], cols: 8, rows: 1, size: [0.56, 0.22, 0.56], gap: 0.07, color: c.memory })
  kit.label({ parent: map, at: [-6.1, 0.45, -2.3], anchor: 'bottom', style: 'plain', color: c.compute, text: 'Q' })
  kit.label({ parent: map, at: [-0.15, 0.4, -2.8], anchor: 'left', style: 'plain', color: c.memory, text: 'K, V' })
  kit.block({ parent: map, at: [1.55, 0.04, RZ], size: [2.9, 0.1, 2.2], color: c.base })
  // Fast memory: a frame that holds one block at a time.
  kit.block({ parent: map, at: [5.05, 0.22, 0.2], size: [2.8, 0.16, 2.8], color: c.memory })
  kit.block({ parent: map, at: [5.05, 0.24, 0.2], size: [2.45, 0.16, 2.45], color: c.deep })
  kit.label({ parent: map, at: [5.05, 0.3, -1.4], anchor: 'bottom', size: 's', color: c.memory, text: t('fast memory', 'mémoire rapide') })
  const tile = kit.cells({ parent: map, at: [5.05, 0.54, 0.2], cols: 4, rows: 4, size: [0.48, 0.4, 0.48], gap: 0.06, color: c.value })
  const digest = kit.block({ parent: map, at: [5.05, 0.31, 2.55], size: [2.8, 0.3, 1], color: c.compute, text: t('summary', 'résumé'), textSize: 0.5 })
  // A trip carries the table one block after the other: the fast memory never holds more than one.
  const cargo = kit.cells({ parent: map, at: [TX, 0.38, RZ], cols: 8, rows: 8, size: [0.5, 0.3, 0.5], gap: 0.13, color: c.value })
  // What one block leaves behind on its way to the summary.
  const drop = kit.ball({ parent: map, r: 0.17, color: c.value })
  const stream = kit.path([[0.05, 0.3, RZ], [3.6, 0.3, 0.2]], { parent: map, color: c.memory, width: 0.04, beads: 5, beadColor: c.text })
  const weight = kit.label({ parent: map, at: [TX, 0.2, 3.35], anchor: 'top', text: [`${n(8192)} × ${n(8192)} × 2` + t(' bytes = ', ' octets = '), ['128' + MiB, c.value]] })
  // With FlashAttention the grid is only a plan: nothing is stored there.
  const plan = kit.label({ parent: map, at: [TX, 0.2, 3.35], anchor: 'top', style: 'plain', size: 's', color: c.muted, text: t('only a plan, nothing stored', 'simple plan, rien de stocké') })
  const trips = [
    t('write the scores', 'écrire les scores'),
    t('read the scores', 'relire les scores'),
    t('write the shares', 'écrire les parts'),
    t('read the shares', 'relire les parts'),
  ]
  const allTrips = t('4 trips\n512 MiB', '4 trajets\n512 Mio')
  const counter = kit.label({ parent: map, at: [2, 0.2, 3.35], anchor: 'top', text: allTrips })

  // Two tracks on a time axis replace the map for one beat. One block per task. The panel faces the camera,
  // so that equal durations keep equal lengths.
  const clock = kit.group({ at: [0.35, 15, -5] })
  const track = kit.wall({ parent: clock, w: 15.6, h: 8 })
  const PX = (i) => (i - 2) * 2.92
  const lanes = [
    { y: 1.6, name: t('direct method', 'méthode directe'), parts: [0, 1, 1, 1, 1] },
    { y: -1.4, name: 'FlashAttention', parts: [0, 2] },
  ].map(({ y, name, parts }) => ({
    name: kit.label({ parent: clock, at: [PX(0) - 1.4, y + 1.25, 0.3], anchor: 'left', style: 'plain', text: name }),
    parts: parts.map((kind, i) =>
      kit.block({
        parent: clock,
        at: [PX(i), y, 0.3],
        size: [2.8, 1.7, 0.3],
        color: kind === 1 ? c.alert : c.compute,
        face: 'front',
        text: [t('compute', 'calcul'), t('trip', 'trajet'), t('recompute', 'recalcul')][kind],
        textSize: 0.5,
      }),
    ),
  }))
  const saved = kit.block({ parent: clock, at: [PX(3), -1.4, 0.12], size: [8.64, 1.7, 0.14], color: c.base, face: 'front', text: t('time saved', 'temps gagné'), textSize: 0.5 })
  const axis = kit.path([[PX(0) - 1.4, -2.7, 0.2], [PX(4) + 1.4, -2.7, 0.2]], { parent: clock, color: c.muted, width: 0.03, arrow: true, segments: 240 })
  const timeNote = kit.label({ parent: clock, at: [PX(4) + 1.4, -3.15, 0.2], anchor: 'right', style: 'plain', size: 's', color: c.muted, text: t('time (illustrative)', 'durée (illustrative)') })

  // ---- The workspace: one query, two blocks that use the same slot, two bars, three numbers.
  const desk = kit.group({ at: [-5.7, 6, -5] })
  const board = kit.wall({ parent: desk, w: 10.8, h: 6.9 })
  kit.block({ parent: desk, at: [-3.9, 1.35, 0.02], size: [2.8, 3.8, 0.1], color: c.memory })
  kit.block({ parent: desk, at: [-3.9, 1.35, 0.05], size: [2.62, 3.62, 0.1], color: c.deep })
  kit.label({ parent: desk, at: [-3.9, 3.12, 0.15], anchor: 'top', style: 'plain', size: 's', color: c.memory, text: t('fast memory', 'mémoire rapide') })
  const cards = [0, 1].map((i) => {
    const group = kit.group({ parent: desk, at: [-3.9, 1.15, 0.3] })
    const card = (y, h, color, text) => kit.block({ parent: group, at: [0, y, 0], size: [2.3, h, 0.4], color, face: 'front', text, textSize: 0.36 })
    card(1, 0.6, c.base, t('block ', 'bloc ') + (i + 1))
    card(-0.95, 0.95, c.value, t('value', 'valeur') + '\n' + (i ? 10 : 2))
    return { group, score: card(0.1, 0.95, c.value, 'score\n' + n(1001)) }
  })
  const floorY = -1.75
  const one = 1.3 // height of the number 1
  const BX = [-1.75, -0.35]
  const tall = 9
  const bars = BX.map((x) => kit.block({ parent: desk, at: [x, floorY + tall / 2, 0.3], size: [1, tall, 0.5], color: c.compute, radius: 0.04 }))
  const barLabels = BX.map((x) => kit.label({ parent: desk, at: [x, floorY + one + 0.08, 0.6], anchor: 'bottom', text: '0,368' }))
  const barNames = BX.map((x, i) => kit.label({ parent: desk, at: [x, floorY - 0.08, 0.5], anchor: 'top', style: 'plain', size: 's', text: t('block ', 'bloc ') + (i + 1) }))
  const mark = kit.path([[-2.4, floorY + one, 0.1], [0.35, floorY + one, 0.1]], { parent: desk, color: c.text, width: 0.018 })
  const tooBig = kit.label({ parent: desk, at: [-1.1, 2.6, 0.6], anchor: 'left', color: c.alert, text: `exp(${n(1000)})\n` + t('overflows', 'déborde') })
  const row = (y, h, color, text) => kit.block({ parent: desk, at: [3.05, y, 0.25], size: [4.2, h, 0.5], color, face: 'front', text })
  const notes = [row(2.85, 0.8, c.base, 'm = ' + n(1001)), row(1.65, 1.25, c.base, 'z = 1'), row(0.25, 1.25, c.base, 'u = 2')]
  const answer = row(-1.2, 1.25, c.compute, 'u ÷ z')
  const factor = kit.token({ parent: desk, at: [0, 0, 1], text: '× 0,368' })
  const carried = [0, 1, 2].map(() => kit.token({ parent: desk, at: [0, 0, 1], text: n(1001) }))
  // One line under the picture spells out the calculation in progress.
  const ribbon = kit.block({ parent: desk, at: [0, -2.85, 0.25], size: [10.2, 0.8, 0.5], color: c.deep, face: 'front', text: ' ', textSize: 0.38 })

  // ---- The program, with the numbers that each line produces.
  const code = [
    's = (q · K) / √d',
    t('r = max(m, maximum(s))', 'r = max(m, maximum(s))'),
    'a = exp(m − r)',
    'p = exp(s − r)',
    t('z = a × z + sum(p)', 'z = a × z + somme(p)'),
    t('u = a × u + sum(p × V)', 'u = a × u + somme(p × V)'),
    'm = r',
    t('return u / z', 'retourner u / z'),
  ]
  const page = kit.group({ at: [6.4, 6, -5] })
  const sheet = kit.wall({ parent: page, w: 11.2, h: 6.9 })
  const RY = (i) => 2.12 - i * 0.7
  const heads = [t('one query q', 'une requête q'), t('block 1: V = 2', 'bloc 1 : V = 2'), t('block 2: V = 10', 'bloc 2 : V = 10')]
  const CX = [-3.15, 0.85, 3.9]
  const CW = [4.6, 2.95, 2.95]
  heads.forEach((text, j) => kit.block({ parent: page, at: [CX[j], 2.95, 0.1], size: [CW[j], 0.6, 0.2], color: c.deep, face: 'front', text, textSize: 0.33 }))
  const linesOf = code.map((text, i) => kit.block({ parent: page, at: [CX[0], RY(i), 0.15], size: [CW[0], 0.6, 0.3], color: c.base, face: 'front', text, textSize: 0.34 }))
  const cells = [0, 1].map((j) =>
    code.slice(0, 7).map((_, i) => kit.block({ parent: page, at: [CX[j + 1], RY(i), 0.15], size: [CW[1], 0.6, 0.3], color: c.value, face: 'front', text: '0', textSize: 0.33 })),
  )
  const returned = kit.block({ parent: page, at: [2.375, RY(7), 0.15], size: [6, 0.6, 0.3], color: c.compute, face: 'front', text: '7,848', textSize: 0.4 })
  const cursor = kit.block({ parent: page, at: [CX[0], RY(0), 0.05], size: [4.8, 0.72, 0.2], color: c.value })

  const whole = { on: [ground, hbmLabel, chipLabel, counter], yaw: -8, pitch: 50, pad: 0.03 }
  const race = { on: [track], yaw: 0, pitch: 3, pad: 0.03 }
  const work = { on: [board], yaw: -6, pitch: 5, pad: 0.03 }
  const listing = { on: [sheet], yaw: 6, pitch: 5, pad: 0.03 }

  // The messages follow every setting, so that two changes in a row still give the right numbers.
  const result = () => f3((2 + 10 * Math.exp(gap.target)) / (1 + Math.exp(gap.target)))
  const fails = () => raw.target === 1 && start.target > 0
  const broken = () =>
    t(
      `exp(${n(1000)}) exceeds the largest FP32 number. The sums become infinite and the division fails, whatever the gap.`,
      `exp(${n(1000)}) dépasse le plus grand nombre FP32. Les sommes deviennent infinies et la division échoue, quel que soit l’écart.`,
    )
  const tell = {
    gap() {
      if (fails()) return broken()
      if (raw.target) return t(`Small raw scores do not overflow. The output is ${result()}.`, `De petits scores bruts ne débordent pas. La sortie vaut ${result()}.`)
      if (gap.target < 0)
        return t(
          `The second score is 2 below the first. The maximum does not move, so the past keeps its scale. The output is ${result()}.`,
          `Le second score est 2 sous le premier. Le maximum ne bouge pas, donc le passé garde son échelle. La sortie vaut ${result()}.`,
        )
      const factor = f3(Math.exp(-gap.target))
      return t(
        `The maximum rises by ${gap.target}, so the past is multiplied by ${factor}. The output is ${result()}.`,
        `Le maximum monte de ${gap.target}, donc le passé est multiplié par ${factor}. La sortie vaut ${result()}.`,
      )
    },
    start() {
      if (fails()) return broken()
      if (raw.target) return t(`Without the 1,000, exp no longer overflows. The raw version gives ${result()} too.`, `Sans les 1 000, exp ne déborde plus. La version brute donne aussi ${result()}.`)
      return t(
        `Only m moves. The gap is the same, so z, u and the output ${result()} do not change.`,
        `Seul m bouge. L’écart est le même : z, u et la sortie ${result()} ne changent pas.`,
      )
    },
    raw() {
      if (fails()) return broken()
      return raw.target
        ? t(`With small scores, the raw version still works. The sums change, but the output is still ${result()}.`, `Avec de petits scores, la version brute fonctionne encore. Les sommes changent, mais la sortie vaut toujours ${result()}.`)
        : t(`The maximum is subtracted again. No bar exceeds 1, and the output is ${result()}.`, `On retire de nouveau le maximum. Aucune barre ne dépasse 1 et la sortie vaut ${result()}.`)
    },
  }

  return {
    steps: [
      {
        title: t('The trips that cost time', 'Les trajets qui coûtent du temps'),
        beats: [
          {
            shot: whole,
            say: t(
              'Each of 8,192 queries scores 8,192 keys. In BF16, the full score table takes **128 MiB** per head.',
              'Chacune des 8 192 requêtes note 8 192 clés. En BF16, le tableau de scores pèse **128 Mio** par tête.',
            ),
          },
          {
            say: t(
              'The direct method writes this table to HBM, reads it back, writes the shares, then reads them: **4 trips**.',
              'La méthode directe écrit ce tableau en HBM, le relit, écrit les parts, puis les relit : **4 trajets**.',
            ),
          },
          {
            say: t(
              '**FlashAttention** cuts the table into blocks that fit in fast memory. Each block updates a summary, then gives up its place.',
              '**FlashAttention** découpe le tableau en blocs qui tiennent en mémoire rapide. Chacun met à jour un résumé, puis laisse sa place.',
            ),
          },
          {
            say: t(
              'All 64 blocks are computed, so no pair is skipped. But no score table is written to HBM.',
              'Les 64 blocs sont tous calculés : aucun couple n’est oublié. Mais aucun tableau de scores n’est écrit en HBM.',
            ),
          },
        ],
      },
      {
        title: t('Revise a sum with one factor', 'Corriger une somme avec un facteur'),
        beats: [
          {
            shot: work,
            say: t(
              'Follow one query. Block 1 has a score of 1,000, and exp(1,000) overflows. Subtract the maximum: exp(0) = **1**.',
              'Suis une seule requête. Le bloc 1 a un score de 1 000, et exp(1 000) déborde. On retire le maximum : exp(0) = **1**.',
            ),
          },
          {
            say: t(
              'Three numbers sum up the block: the maximum **m**, the sum **z**, and the weighted values **u** = 2 × 1. The block can go.',
              'Trois nombres résument le bloc : le maximum **m**, la somme **z** et les valeurs pondérées **u** = 2 × 1. Le bloc peut partir.',
            ),
          },
          {
            say: t(
              'Block 2 has a score of 1,001. It becomes the new reference, so one factor shrinks **all the past**: exp(−1) ≈ 0.368.',
              'Le bloc 2 a un score de 1 001. Il devient la référence : un seul facteur réduit **tout le passé**, exp(−1) ≈ 0,368.',
            ),
          },
          {
            say: t(
              'Block 2 adds 1 to z and 10 × 1 to u. Dividing u by z gives **7.848**.',
              'Le bloc 2 ajoute 1 à z et 10 × 1 à u. On divise u par z : **7,848**.',
            ),
          },
        ],
      },
      {
        title: t('The same steps as a program', 'Les mêmes étapes en programme'),
        beats: [
          {
            shot: listing,
            say: t(
              'The program runs the same lines for each block. In block 1 there is no past: a = 0, then z = 1 and u = 2.',
              'Le programme répète les mêmes lignes pour chaque bloc. Au bloc 1, il n’y a pas de passé : a = 0, puis z = 1 et u = 2.',
            ),
          },
          {
            say: t(
              'In block 2 the maximum r rises to 1,001. Line **a** gives the factor for the past: 0.368.',
              'Au bloc 2, le maximum r monte à 1 001. La ligne **a** donne le facteur du passé : 0,368.',
            ),
          },
          {
            say: t(
              'Lines **z** and **u** first shrink the past with a, then add the new block.',
              'Les lignes **z** et **u** réduisent d’abord le passé avec a, puis ajoutent le nouveau bloc.',
            ),
          },
          {
            say: t(
              'The division waits for the last block. Dividing earlier would lose the weight of each block in the total.',
              'La division attend le dernier bloc. Diviser plus tôt ferait perdre le poids de chaque bloc dans le total.',
            ),
          },
        ],
      },
      {
        title: t('More computation, less waiting', 'Plus de calculs, moins d’attente'),
        beats: [
          {
            shot: whole,
            say: t(
              'The backward pass needs the shares again. FlashAttention **recomputes** each block: 128 in total, and no table to read.',
              'La passe arrière a encore besoin des parts. FlashAttention **recalcule** chaque bloc : 128 au total, aucun tableau relu.',
            ),
          },
          {
            shot: race,
            say: t(
              'When the trips cost more than computing the blocks again, the total time drops, even with more operations.',
              'Quand les trajets coûtent plus cher que le recalcul des blocs, la durée totale baisse, même avec plus d’opérations.',
            ),
          },
          {
            shot: work,
            say: t(
              'The result is still exact, apart from rounding. Direct attention with scores 0 and 1 also gives **7.848**.',
              'Le résultat reste exact, aux arrondis près. L’attention directe avec les scores 0 et 1 donne aussi **7,848**.',
            ),
          },
        ],
      },
    ],
    explore: [3, 2, 1],
    hint: t(
      'The gap is the second score minus the first, here +1. Change it, or shift both scores: which numbers move?',
      'L’écart est le second score moins le premier, ici +1. Change-le, ou décale les deux scores : quels nombres bougent ?',
    ),
    buttons: [
      ...[
        [-2, t('Gap of −2 between the scores', 'Écart de −2 entre les scores')],
        [2, t('Gap of +2 between the scores', 'Écart de +2 entre les scores')],
      ].map(([value, label]) => ({
        label,
        on: () => gap.target === value,
        run() {
          gap.to(gap.target === value ? 1 : value)
          kit.say(tell.gap())
        },
      })),
      {
        label: t('Remove 1,000 from both scores', 'Retirer 1 000 aux deux scores'),
        on: () => start.target === 0,
        run() {
          start.to(start.target ? 0 : 1000)
          kit.say(tell.start())
        },
      },
      {
        label: t('Keep the raw scores', 'Garder les scores bruts'),
        on: () => raw.target === 1,
        run() {
          raw.to(raw.target ? 0 : 1)
          kit.say(tell.raw())
        },
      },
    ],
    reset() {
      gap.set(1)
      start.set(1000)
      raw.set(0)
    },
    update(k) {
      // Each place is lit only while the lesson needs it.
      map.fade(1 - k(1, 0, 0.05, 0.2) + k(3, 0, 0, 0.12) - k(3, 1, 0, 0.12))
      clock.fade(k(3, 1, 0.05, 0.18) * (1 - k(3, 2, 0, 0.12)))
      desk.fade(k(1, 0, 0, 0.12) - k(2, 0, 0.05, 0.2) + k(3, 2, 0, 0.12))
      page.fade(k(2, 0, 0, 0.12) - k(3, 0, 0.05, 0.2))

      // ---- Step 1. The direct method: four trips across the road.
      const fill = k(0, 0, 0.15, 0.75)
      const drain = k(0, 1, 0, 0.07)
      const clear = k(0, 2, 0, 0.14)
      const trip = [0, 1, 2, 3].map((i) => k.raw(0, 1, 0.09 + i * 0.21, 0.28 + i * 0.21))
      const live = k.on(0, 1) ? trip.findIndex((x) => x > 0 && x < 1) : -1
      // Progress of block j in trip i. About a quarter of the table is on the road at the same time.
      const flight = (i, j) => clamp((trip[i] * 1.28 - j / 63) / 0.28)
      const tiles = [0, 1, 2, 3].map((i) => k.raw(0, 2, 0.16 + i * 0.2, 0.36 + i * 0.2))
      const rest = k(0, 3, 0.12, 0.8)
      const again = k(3, 0, 0.2, 0.82)
      for (let i = 0; i < 64; i++) {
        const x = i % 8
        const y = Math.floor(i / 8)
        const wave = stagger(fill, x + y, 15, 0.85)
        // A score, then a share, exists in HBM only once its block has landed.
        const scored = clamp((flight(0, i) - 0.9) / 0.1) * (1 - clear)
        const shared = flight(2, i) > 0.95
        const flash = i < 4 ? k(0, 2, 0.32 + i * 0.2, 0.36 + i * 0.2) : stagger(rest, i - 4, 60, 0.9)
        const redo = bump(clamp(again * 1.4 - ((63 - i) / 63) * 1.2, 0, 0.2) / 0.2, 0.4)
        table.set(i, {
          stretch: mix(0.22, 1, scored) + 0.5 * redo,
          color: flash > 0 || shared ? c.compute : c.value,
          amount: flash > 0 ? Math.max(0.5 * flash, redo) : Math.max(0.45 * wave * (1 - drain), scored),
        })

        // The first and third trips go to HBM. The second and fourth come back to the chip.
        const q = live < 0 ? 0 : flight(live, i)
        const s = live % 2 ? 1 - q : q // 0 on the chip, 1 in HBM
        const home = table.home(i)
        const lane = (i % 3) - 1
        const road = RZ + lane * 0.66
        cargo.set(i, {
          scale: q > 0 && q < 1 ? Math.min(1, 7 * s) : 0,
          color: live > 1 ? c.compute : c.value,
          offset: [
            mix(4.3, home.x, s) - home.x,
            mix(0.6, home.y, s) + 0.55 * Math.sin(Math.PI * s) - home.y,
            (s < 0.4 ? mix(0.2 + lane * 0.5, road, ease(s / 0.25)) : mix(road, home.z, ease((s - 0.4) / 0.6))) - home.z,
          ],
        })
      }
      askers.glow(0.6 * bump(k.raw(0, 0), 0.25))
      sources.glow(0.6 * bump(k.raw(0, 0), 0.25))
      weight.fade(k(0, 0, 0.55, 0.7) * (1 - k(0, 1, 0, 0.08)))
      plan.fade(k(0, 2, 0.1, 0.2))

      // FlashAttention: the first four blocks one by one, then all the others.
      const busy = tiles.findIndex((x) => x > 0 && x < 1)
      const turn4 = busy < 0 ? 0 : tiles[busy]
      const beat = busy >= 0 ? ease(turn4 / 0.28) * ease((1 - turn4) / 0.2) : k.on(0, 3) ? bump(k.raw(0, 3, 0.08, 0.86), 0.12) : k.on(3, 0) ? bump(k.raw(3, 0, 0.16, 0.88), 0.12) : 0
      // Each block is computed first. Then its three numbers go to the summary, which lights up when they land.
      const many = (k.on(0, 3) ? k.raw(0, 3, 0.12, 0.8) : k.on(3, 0) ? k.raw(3, 0, 0.2, 0.82) : 0) * 8
      const cycle = busy >= 0 ? clamp((turn4 - 0.42) / 0.5) : many > 0 && many < 8 ? many % 1 : 0
      // On the way back, the kept numbers leave the summary and help to compute the block again.
      const fall = k.step === 3 ? 1 - ease(cycle / 0.5) : ease(cycle / 0.5)
      drop.place(5.05, 0.95 - 0.35 * fall + 0.5 * Math.sin(Math.PI * fall), mix(0.4, 2.12, fall)).fade(cycle > 0 && cycle < 0.55 ? Math.min(1, 12 * cycle) : 0)
      const received = bump(clamp(k.step === 3 ? cycle / 0.5 : (cycle - 0.45) / 0.55), 0.3)
      const chipOnly = k.step === 0 ? k(0, 1, 0.02, 0.08) * (1 - clear) : 0
      for (let i = 0; i < 16; i++) {
        const idle = 0.12
        const ripple = 0.75 + 0.25 * Math.sin(k.seconds * 3 + i * 1.7)
        tile.set(i, { stretch: Math.max(idle, beat * ripple, chipOnly * 0.6 * ripple), color: c.compute, amount: chipOnly > 0 ? k(0, 1, 0.46, 0.51) : 0 })
      }
      tile.fade(Math.max(beat, chipOnly))
      if (busy >= 0) {
        askers.set(0, { color: c.text, amount: 0.7 * beat })
        sources.set(busy, { color: c.text, amount: 0.7 * beat })
        table.set(busy, { color: c.value, amount: 1, stretch: mix(0.22, 1, beat) })
      }
      const flows = clear * (k.step === 0 ? 1 - k(0, 3, 0.86, 1) : 1)
      const flowing = k.on(0, 2) || k.on(0, 3) ? flows : k.on(3, 0) ? bump(k.raw(3, 0, 0.1, 0.95), 0.1) : 0
      stream.flow(k.seconds * 0.35, flowing).fade(flowing)
      digest.fade(k(0, 2, 0.02, 0.14)).glow(0.9 * received)
      // A block counts once it is in the summary.
      const first = tiles.filter((x) => x > 0.88).length
      const done = k.step < 3 ? first + Math.round(60 * rest) : 64 + Math.round(64 * again)
      const running = Math.max(0, trip.findLastIndex((x) => x > 0))
      // It counts trips beside the road, then blocks under the chip.
      if (k.since(0, 2) && !(k.on(0, 2) && k.k < 0.11)) counter.place(4.6, 0.2, 3.6)
      if (!k.since(0, 2)) counter.write(k.on(0, 1) && k.k < 0.93 ? `${trips[running]}\n${running + 1} × 128${MiB}` : allTrips).fade(k(0, 1, 0.06, 0.1))
      else if (k.on(0, 2) && k.k < 0.11) counter.write(allTrips).fade(1 - k(0, 2, 0, 0.1))
      else
        counter
          .write(
            t('blocks computed: ', 'blocs calculés : ') + done + (k.step < 3 ? t('\nscores written: 0', '\nscores écrits : 0') : t('\nshares read: 0', '\nparts relues : 0')) + MiB,
          )
          .fade(k(0, 2, 0.12, 0.2) * (1 - k(3, 1, 0, 0.12)))

      // ---- Step 2. Numbers that follow the learner's scores.
      // The spring crosses the last units slowly. Round it so that the numbers settle at once.
      const s0 = Math.abs(start.value - start.target) < 3 ? start.target : Math.round(start.value)
      const s1 = s0 + gap.value
      const top = Math.max(s0, s1)
      const lost = raw.value > 0.5 && s1 > 88
      const base = raw.value > 0.5 ? 0 : top
      const past = Math.exp(s0 - base)
      const fresh = Math.exp(s1 - base)
      const old = Math.exp(s0 - (raw.value > 0.5 ? 0 : s0))

      // Block 1: a bar that leaves the picture, then the same bar once the maximum is subtracted.
      const burst = k(1, 0, 0.3, 0.52)
      const tame = k(1, 0, 0.6, 0.8)
      const enter = k(1, 2, 0.03, 0.2)
      const rise = k(1, 2, 0.24, 0.36)
      const shrink = k(1, 2, 0.62, 0.76)
      const erased = k(1, 1, 0.8, 0.95)
      cards[0].group.move(mix(-3.4, 0, k(1, 0, 0.1, 0.26)), 0, 0).fade(k(1, 0, 0.1, 0.16) * (1 - erased))
      cards[1].group.move(mix(-3.4, 0, enter), 0, 0).fade(k(1, 2, 0.03, 0.12))
      const plain = (v) => n(Math.round(v), 0)
      const unit = (v) => (gap.value % 1 ? n(v, 1) : plain(v))
      cards.forEach((card, i) => card.score.write('score\n' + (i ? unit(s1) : plain(s0))))

      const height = (v) => clamp((v * one) / tall)
      const h0 = lost ? 1 : mix(height(old), height(past), shrink)
      const h1 = lost ? 1 : height(raw.value > 0.5 ? fresh : mix(Math.exp(s1 - s0), fresh, shrink))
      bars[0]
        .stretch(k.step === 1 && k.beat === 0 ? mix(burst, height(1), tame) : h0)
        .tone(c.alert, lost ? 1 : k.step === 1 && k.beat === 0 ? 1 - tame : 0)
        .fade(k(1, 0, 0.28, 0.32))
      bars[1].stretch(h1 * rise).tone(c.alert, lost ? 1 : 0).fade(k(1, 2, 0.23, 0.26))
      const over = lost ? 1 : 0
      tooBig.fade(Math.max(k(1, 0, 0.42, 0.52) * (1 - k(1, 0, 0.6, 0.68)), over))
      barLabels[0]
        .write(f3(mix(old, past, shrink)))
        .place(BX[0], floorY + h0 * tall + 0.08, 0.6)
        .fade(k(1, 0, 0.8, 0.9) * (1 - over))
      // A bar taller than the board keeps its number in sight.
      const above = floorY + h1 * rise * tall + 0.08
      barLabels[1]
        .write(f3(raw.value > 0.5 ? fresh : mix(Math.exp(s1 - s0), fresh, shrink)) + (above > 2.6 ? ' ↑' : ''))
        .place(BX[1], Math.min(above, 2.6), 0.6)
        .fade(k(1, 2, 0.33, 0.39) * (1 - over))
      // Once block 1 has left, its bar stands for everything already seen.
      barNames[0].write(erased > 0.5 ? t('the past', 'le passé') : t('block 1', 'bloc 1')).fade(k(1, 0, 0.28, 0.4))
      barNames[1].fade(k(1, 2, 0.25, 0.35))
      mark.fade(k(1, 0, 0.6, 0.8))

      // The summary. Every number travels from where it was made.
      // The ones for m and u fly over the labels of the bars.
      const go = (token, text, a, b, u) => token.write(text).place(mix(a[0], b[0], u), mix(a[1], b[1], u) + (b === U ? 1.1 : b === M ? 0.6 : 0) * Math.sin(Math.PI * u), 1).fade(u > 0 && u < 1 ? Math.min(1, 10 * u, 10 * (1 - u)) : 0)
      const send = [k(1, 1, 0.12, 0.28), k(1, 1, 0.34, 0.5), k(1, 1, 0.56, 0.74)]
      const bring = [k(1, 3, 0.1, 0.28), k(1, 3, 0.34, 0.54)]
      // The factor leaves the line that computed it, reaches u, then z.
      const spread = [k(1, 2, 0.64, 0.75), k(1, 2, 0.8, 0.88)]
      const M = [0.8, 2.85]
      const Z = [0.8, 1.65]
      const U = [0.8, 0.25]
      carried.forEach((token) => token.fade(0))
      if (k.on(1, 1)) {
        go(carried[0], plain(s0), [-3.9, 1.3], M, send[0])
        go(carried[1], f3(old), [BX[0], floorY + 0.7], Z, send[1])
        go(carried[2], '2 × ' + f3(old), [-3.9, 0.25], U, send[2])
      }
      if (k.on(1, 2) && s1 > s0) go(carried[0], unit(s1), [-3.9, 1.3], M, k(1, 2, 0.42, 0.52))
      if (k.on(1, 3)) {
        go(carried[0], '+ ' + f3(fresh), [BX[1], floorY + 0.7], Z, bring[0])
        go(carried[1], `+ 10 × ${f3(fresh)}`, [-3.9, 0.25], U, bring[1])
      }
      factor
        .write('× ' + f3(past / old))
        .place(mix(3.4, 0.65, spread[0]), mix(mix(-2.3, U[1], spread[0]), Z[1], spread[1]), 1.1)
        .fade(k(1, 2, 0.6, 0.64) * (1 - k(1, 2, 0.9, 0.95)))

      const known = [k(1, 1, 0.24, 0.3), k(1, 1, 0.46, 0.52), k(1, 1, 0.7, 0.76)]
      const moved = k(1, 2, 0.5, 0.52)
      const scaled = [spread[1] > 0.9, spread[0] > 0.9]
      const added = [bring[0] > 0.9, bring[1] > 0.9]
      notes[0].write(known[0] < 0.5 ? 'm' : raw.value > 0.5 ? t('m not used', 'm non utilisé') : `m = ${unit(moved > 0.5 ? top : s0)}`)
      notes[1].write(
        known[1] < 0.5 ? 'z' : lost ? 'z = ∞' : added[0] ? `z = ${f3(past)} + ${f3(fresh)}\n= ${f3(past + fresh)}` : scaled[0] ? `z = ${f3(past)}` : `z = ${f3(old)}`,
      )
      notes[2].write(
        known[2] < 0.5
          ? 'u'
          : lost
            ? 'u = ∞'
            : added[1]
              ? `u = 2 × ${f3(past)} + 10 × ${f3(fresh)}\n= ${f3(2 * past + 10 * fresh)}`
              : scaled[1]
                ? `u = 2 × ${f3(past)}`
                : `u = 2 × ${f3(old)}`,
      )
      notes.forEach((note, i) => note.tone(lost && i ? c.alert : c.value, 0.85 * known[i]))
      const output = (2 * past + 10 * fresh) / (past + fresh)
      const solved = k(1, 3, 0.66, 0.8)
      answer
        .write(lost ? t('∞ ÷ ∞\nno result', '∞ ÷ ∞\naucun résultat') : `u ÷ z\n= ${f3(output)}`)
        .tone(c.alert, lost ? 1 : 0)
        .fade(solved)
        .glow(0.8 * Math.max(bump(k.raw(1, 3, 0.66, 1), 0.3), bump(k.raw(3, 2, 0.6, 1), 0.3)))

      const e = Math.exp(gap.value)
      const g1 = n(gap.value, 1)
      const lines = [
        [k(1, 0, 0.58, 0.78), `exp(${plain(s0)} − ${plain(s0)}) = exp(0) = 1`],
        [k(1, 2, 0.12, 0.34), `exp(${unit(s1)} − ${plain(s0)}) = exp(${unit(gap.value)}) = ${f3(Math.exp(gap.value))}`],
        [k(1, 2, 0.5, 0.62), t('factor for the past: ', 'facteur du passé : ') + `exp(${plain(s0)} − ${unit(top)}) = exp(${unit(s0 - top)}) = ${f3(past)}`],
        [k(1, 3, 0.56, 0.8), t('output: ', 'sortie : ') + `${f3(2 * past + 10 * fresh)} ÷ ${f3(past + fresh)} = ${f3(output)}`],
        [k(3, 2, 0.24, 0.5), t(`direct, scores 0 and ${g1}: `, `calcul direct, scores 0 et ${g1} : `) + `(2 + 10 × ${f3(e)}) ÷ (1 + ${f3(e)}) = ${f3((2 + 10 * e) / (1 + e))}`],
      ]
      const current = lines.findLastIndex(([x]) => x > 0)
      const turn = current < 0 ? 0 : lines[current][0]
      // The line turns over to show its new side.
      ribbon
        .write(current < 0 || (turn < 0.5 && current === 0) ? ' ' : lines[turn < 0.5 ? current - 1 : current][1])
        .turn(Math.PI * (turn < 0.5 ? -turn : 1 - turn), 0, 0)
        .tone(c.base, 0.5)

      // ---- Step 3. A cursor runs the program, line after line, and each line writes its number.
      const runs = [k.raw(2, 0, 0.14, 0.88), k.raw(2, 1, 0.14, 0.8), k.raw(2, 2, 0.14, 0.76), k.raw(2, 3, 0.12, 0.4)]
      const lineAt = k.step < 2 ? 0 : k.beat === 0 ? runs[0] * 6.99 : k.beat === 1 ? runs[1] * 3.99 : k.beat === 2 ? 4 + runs[2] * 2.99 : 7
      const now = Math.floor(lineAt)
      const slide = kit.ease((lineAt - now) / 0.3)
      const before = k.on(2, 1) && now === 0 ? 6 : k.on(2, 2) && now === 4 ? 3 : k.on(2, 3) ? 6 : Math.max(0, now - 1)
      const glide = k.on(2, 3) ? k(2, 3, 0.1, 0.3) : slide
      cursor.place(CX[0], mix(RY(before), RY(now), glide), 0.05)
      const demo = [
        [n(1000), n(1000), 'exp(−∞) = 0', 'exp(0) = 1', '0 + 1 = 1', '0 + 2 = 2', n(1000)],
        [n(1001), n(1001), `exp(−1) = ${f3(Math.exp(-1))}`, 'exp(0) = 1', `${f3(0.367879)} + 1 = ${f3(1.367879)}`, `${f3(0.735759)} + 10 = ${f3(10.735759)}`, n(1001)],
      ]
      cells.forEach((column, j) =>
        column.forEach((cell, i) => {
          const at = j === 0 ? k(2, 0, 0.14 + (0.74 * (i + 0.35)) / 6.99, 0.14 + (0.74 * (i + 0.7)) / 6.99) : i < 4 ? k(2, 1, 0.14 + (0.66 * (i + 0.35)) / 3.99, 0.14 + (0.66 * (i + 0.7)) / 3.99) : k(2, 2, 0.14 + (0.62 * (i - 4 + 0.35)) / 2.99, 0.14 + (0.62 * (i - 4 + 0.7)) / 2.99)
          cell.write(demo[j][i]).move(-0.7 * (1 - at), 0, 0).fade(at)
          if (j === 0) cell.dim(0.4 * k(2, 1, 0, 0.12))
        }),
      )
      linesOf.forEach((line, i) => line.glow(i === now ? 0.5 : 0))
      returned.write(`${f3(10.735759)} ÷ ${f3(1.367879)} = ${f3(10.735759 / 1.367879)}`).move(-0.7 * (1 - k(2, 3, 0.4, 0.62)), 0, 0).fade(k(2, 3, 0.4, 0.62)).glow(0.7 * bump(k.raw(2, 3, 0.5, 1), 0.3))

      // ---- Step 4. Both methods start at the same time.
      const tick = k.raw(3, 1, 0.24, 0.82) * 5
      lanes.forEach((lane) => lane.parts.forEach((part, i) => part.fade(kit.ease((tick - i) / 0.8)).move(0, 0, 1.2 * (1 - kit.ease(tick - i)))))
      axis.draw(k(3, 1, 0.2, 0.82))
      saved.fade(k(3, 1, 0.82, 0.94))
    },
  }
}

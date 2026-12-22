// How GPUs share a sum: two circles of links, then 2 + 3 and 5 + 7 by hand, then eight GPUs in a ring.
export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, ease, stagger, bump } = kit
  const MB = t('MB', 'Mo')
  const each = t('sent per GPU: ', 'envoyé par GPU : ')
  // The learner chooses how many GPUs share the sum, and the size of the array.
  const gpus = kit.smooth(8)
  const tiny = kit.smooth(0)
  const SIZES = [128, 1]
  const SPEED = 40 // MB per ms
  const START = 0.005 // ms per round
  const count = () => gpus.target
  const megabytes = () => SIZES[tiny.target]
  const plan = (p, s) => {
    const sends = 2 * (p - 1)
    const volume = (sends * s) / p
    return { sends, chunk: s / p, volume, travel: volume / SPEED, start: sends * START, total: volume / SPEED + sends * START }
  }

  const floor = kit.floor({ w: 13, d: 8.2 })
  const loop = (x, z, a, b, y = 0.05) =>
    Array.from({ length: 49 }, (_, i) => {
      const angle = Math.PI * (i / 24 - 0.5)
      return [x + a * Math.cos(angle), y, z + b * Math.sin(angle)]
    })

  // ---- Eight GPUs. They stand in two groups of four, then in a ring. ----
  const HOME = [[-4.1, -1.28], [-2.3, -1.28], [2.3, -1.28], [4.1, -1.28], [4.1, 1.28], [2.3, 1.28], [-2.3, 1.28], [-4.1, 1.28]]
  // The ring is a flat oval: the middle stays free for the bill. With four GPUs, the corners remain.
  const SEATS = {
    8: [[-4.35, -2.15], [-1.5, -2.75], [1.5, -2.75], [4.35, -2.15], [4.35, 2.15], [1.5, 2.75], [-1.5, 2.75], [-4.35, 2.15]],
    4: [[-3.9, -2.2], [3.9, -2.2], [3.9, 2.2], [-3.9, 2.2]],
  }
  const KEPT = [0, 3, 4, 7]
  // Point of the ring after u seats. Between two seats the way bends outwards.
  const ring = (u, p) => {
    const i = Math.floor(u)
    const [a, b] = [SEATS[p][i % p], SEATS[p][(i + 1) % p]]
    const [x, z] = [mix(a[0], b[0], u - i), mix(a[1], b[1], u - i)]
    const bend = (p === 8 ? 0.25 : 0.4) * 4 * (u - i) * (1 - u + i)
    const reach = Math.hypot(a[0] + b[0], a[1] + b[1])
    return [x + (bend * (a[0] + b[0])) / reach, z + (bend * (a[1] + b[1])) / reach]
  }
  const TALL = 0.8
  const TOP = 0.2
  const pieces = (parent, p) => {
    const gap = 0.05
    return kit.cells({ parent, at: [0, TOP + TALL / 2, -0.2], cols: p, rows: 1, size: [1.44 / p - gap, TALL, 0.62], gap, color: c.value })
  }
  const cards = HOME.map(([x, z], i) => {
    const group = kit.group({ at: [x, 0, z] })
    const body = kit.block({ parent: group, at: [0, TOP / 2, 0], size: [1.5, TOP, 1.2], color: c.base })
    const name = kit.block({ parent: group, at: [0, TOP + 0.04, 0.37], size: [1.4, 0.08, 0.4], color: c.compute, text: 'GPU', textSize: 0.33 })
    const slab = kit.block({ parent: group, at: [0, TOP + TALL / 16, -0.2], size: [1.4, TALL / 8, 0.62], color: c.value })
    return { group, body, name, slab, sets: KEPT.includes(i) ? [pieces(group, 8), pieces(group, 4)] : [pieces(group, 8)] }
  })

  // ---- Step 1. A circle of fast links, then a circle of network. ----
  const partial = kit.label({ at: [0, 0.3, 0.02], to: [-1.62, 0.3, -1.4], text: t('partial sum', 'somme partielle'), color: c.value })
  const near = [-3.2, 3.2].map((x) => ({
    disc: kit.block({ at: [x, 0.015, 0], size: [5, 0.03, 5], round: true, color: '#1d4663', shadow: false }),
    line: kit.path(loop(x, 0, 2.5, 2.5), { color: c.text, width: 0.045, smooth: true, segments: 96 }),
    hub: kit.block({ at: [x, 0.2, 0], size: [1.6, 0.34, 0.6], color: c.metal, text: 'NVSwitch', textSize: 0.31 }),
    links: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) =>
      kit.path([[x + a * 0.5, 0.2, b * 0.28], [x + a * 0.9, 0.2, b * 0.75]], { color: c.metal, width: 0.05, beads: 1 }),
    ),
  }))
  const upLabel = kit.label({ at: [-3.2, 0.1, -2.6], text: [t('1st circle: ', '1er cercle : '), ['NVLink', c.text]], anchor: 'bottom' })
  const far = kit.path(loop(0, 0, 6.1, 3.3), { color: c.copper, width: 0.055, smooth: true, segments: 120 })
  const outLabel = kit.label({ at: [0, 0.1, 3.42], text: t('2nd circle: network', '2e cercle : réseau'), anchor: 'top', color: c.copper })
  const adapters = [-0.95, 0.95].map((x) => kit.block({ at: [x, 0.2, 1.62], size: [0.8, 0.34, 0.55], color: c.copper }))
  const cable = kit.path([[-0.95, 0.2, 1.9], [-0.95, 0.2, 2.55], [0.95, 0.2, 2.55], [0.95, 0.2, 1.9]], { color: c.copper, width: 0.06, beads: 3 })
  const stubs = [-1, 1].map((s) => kit.path([[s * 1.55, 0.2, 1.5], [s * 1.35, 0.2, 1.6]], { color: c.copper, width: 0.06 }))
  const adapterLabel = kit.label({ at: [0, 0.4, 1.62], text: t('network\ncards', 'cartes\nréseau'), size: 's', style: 'plain' })
  const cpus = [-0.95, 0.95].map((x) => kit.block({ at: [x, 0.25, -1.75], size: [1.1, 0.4, 0.75], color: c.base, text: 'CPU', textSize: 0.4 }))
  const idle = kit.label({ at: [0, 0.75, -2.2], text: t('no detour through the CPU', 'pas de détour par le CPU'), size: 's', anchor: 'bottom' })
  // The road that RDMA avoids: up to one CPU, across, and down again.
  const detour = [
    [[-1.5, 0.25, 0.62], [-1.05, 0.25, -1.28]],
    [[-0.36, 0.25, -1.72], [0.3, 0.25, -1.72]],
    [[1.05, 0.25, -1.28], [1.5, 0.25, 0.55]],
  ].map((points) => kit.path(points, { color: c.muted, width: 0.026, arrow: true }))
  const parcel = kit.block({ at: [0, 0.8, 0], size: [0.5, 0.5, 0.5], color: c.value })
  const direct = kit.path(
    [[-2.3, 0.58, 1.08], [-0.95, 0.75, 1.55], [-0.95, 0.6, 2.55], [0.95, 0.6, 2.55], [0.95, 0.75, 1.55], [2.3, 0.58, 1.08]],
    { width: 0.01 },
  )

  // ---- Step 2. A and B, large enough to add by hand. Column 1 on the left, column 2 on the right. ----
  const COLUMN = [-0.75, 1.75]
  const ROW = [-1.6, 1.6]
  const numbers = [[2, 5], [3, 7]]
  const sums = [5, 12]
  const sheets = ROW.map((z, i) => {
    const group = kit.group({ at: [0, 0, z] })
    kit.block({ parent: group, at: [0, 0.12, 0], size: [6.5, 0.24, 1.8], color: c.base })
    kit.block({ parent: group, at: [-2.6, 0.3, 0], size: [1, 0.16, 1.5], color: c.compute, text: i ? 'B' : 'A', textSize: 1 })
    return {
      group,
      slots: COLUMN.map((x, j) =>
        kit.block({ parent: group, at: [x, 0.49, 0], size: [2.25, 0.5, 1.4], color: c.value, text: String(numbers[i][j]), textSize: 0.95 }),
      ),
    }
  })
  const heads = COLUMN.map((x, j) =>
    kit.label({ at: [x, 0.3, -2.75], text: t('column ', 'colonne ') + (j + 1), anchor: 'bottom', size: 's', style: 'plain', color: c.muted }),
  )
  const lane = (x, up) => kit.path([[x, 0.3, up ? 0.62 : -0.62], [x, 0.3, up ? -0.55 : 0.55]], { color: c.value, width: 0.07, arrow: true })
  const lanes = [
    [lane(COLUMN[0], true), lane(COLUMN[1], false)],
    [lane(COLUMN[0], false), lane(COLUMN[1], true)],
  ]
  const RS = 'Reduce-Scatter'
  const stageName = kit.label({ at: [0.5, 0.3, 0.12], text: RS })
  const riders = COLUMN.map(() => kit.token({ at: [0, 1, 0], text: '12', size: 'xl' }))

  // ---- Step 3. The ring and its bill. ----
  // Upright pieces hide the ground behind a card, so the arrows stop before that.
  const inside = ([x, z], [cx, cz]) => Math.abs(x - cx) < 0.86 && z > cz - 1.4 && z < cz + 0.72
  const arcs = [8, 4].map((p) =>
    Array.from({ length: p }, (_, i) => {
      const ends = [ring(i, p), ring(i + 1, p)]
      const points = Array.from({ length: 41 }, (_, j) => ring(i + j / 40, p)).filter((q) => !ends.some((e) => inside(q, e)))
      return kit.path(points.map(([x, z]) => [x, 0.12, z]), { color: c.metal, width: 0.045, arrow: true, smooth: true })
    }),
  )
  const movers = HOME.map(() => kit.block({ at: [0, 0.6, 0], size: [0.15, TALL, 0.62], color: c.value }))
  const LEFT = -3.2
  const PER_MS = 6.4 / 5.67
  const sent = Array.from({ length: 14 }, () => kit.block({ at: [0, 0.2, 0], size: [1, 0.26, 0.62], color: c.value }))
  const starts = kit.block({ at: [0, 0.2, 0], size: [1, 0.26, 0.62], color: c.alert })
  const phase = kit.label({ at: [0, 0.1, 0.25], text: t('add: round 7 of 7', 'additionner : tour 7 sur 7') })
  const scale = kit.label({ at: [0, 0.1, 1.05], text: t('height: parts already added', 'hauteur : parts déjà additionnées'), size: 's', style: 'plain', color: c.muted })
  const tally = kit.label({ at: [0, 0.1, -1.72], text: `${each}14 × 16 ${MB} = 224 ${MB}`, color: c.value })
  const travel = kit.label({ at: [-1.2, 0.1, 0.16], text: `224 ${MB} ÷ 40 ${MB}/ms = 5,6 ms`, color: c.value })
  const starting = kit.label({ at: [-1.2, 0.1, 1.06], text: `14 × 5 µs = 0,07 ms`, color: c.alert })
  const total = kit.token({ at: [2.95, 0.1, 0.45], text: '= 5,67 ms', size: 'l', color: c.compute })
  const zoomed = kit.label({ at: [2.95, 0.1, 1.4], text: 'zoom × 50', size: 's', style: 'plain', color: c.muted })

  const alone = { on: [[-4.9, 0, -2, 4.9, 0.6, 2]], yaw: -7, pitch: 50 }
  const world = { on: [far, upLabel, outLabel], yaw: -7, pitch: 50, pad: 0.03 }
  const group = { on: [[-5.8, 0, -2.6, -0.6, 0.6, 2.6], upLabel], yaw: -12, pitch: 46 }
  const bridge = { on: [[-3.3, 0, -2.2, 3.3, 0.7, 2.7], idle], yaw: 6, pitch: 44 }
  const paper = { on: [sheets.map((s) => s.group), heads], yaw: 0, pitch: 58 }
  const circle = { on: [[-5.15, 0, -3.35, 5.15, 0.9, 3.35]], yaw: 5, pitch: 54, pad: 0.02 }

  return {
    steps: [
      {
        title: t('Two circles of GPUs', 'Deux cercles de GPU'),
        beats: [
          {
            shot: alone,
            say: t(
              'Eight GPUs each compute one part of a sum. Each result stays in the memory of its own GPU.',
              'Huit GPU calculent chacun une partie d’une somme. Chaque résultat reste dans la mémoire de son GPU.',
            ),
          },
          {
            shot: group,
            say: t(
              'First circle: an **NVSwitch** connects nearby GPUs over fast NVLink links. Widening this circle is **scale-up**.',
              'Premier cercle : un **NVSwitch** relie des GPU proches par des liens rapides, NVLink. L’élargir, c’est le **scale-up**.',
            ),
          },
          {
            shot: world,
            say: t(
              'Second circle: a network joins the groups. This is **scale-out**: more GPUs, over slower links.',
              'Second cercle : un réseau relie les groupes. C’est le **scale-out** : plus de GPU, avec des liens moins rapides.',
            ),
          },
          {
            shot: bridge,
            say: t(
              'With **RDMA**, the network cards read and write GPU memory directly. The CPU does not copy each byte.',
              'Avec le **RDMA**, les cartes réseau lisent et écrivent directement dans la mémoire des GPU. Le CPU ne recopie pas chaque octet.',
            ),
          },
        ],
      },
      {
        title: t('One sum, two exchanges', 'Une somme en deux échanges'),
        beats: [
          {
            shot: paper,
            say: t(
              'Take two GPUs. A holds 2 and 5, B holds 3 and 7. Both need the sum of **each column**.',
              'Prends deux GPU. A possède 2 et 5, B possède 3 et 7. Les deux veulent la somme de **chaque colonne**.',
            ),
          },
          {
            say: t(
              'B sends its 3 while A sends its 5. **A adds column 1** and **B adds column 2**.',
              'B envoie son 3 pendant que A envoie son 5. **A additionne la colonne 1**, **B la colonne 2**.',
            ),
          },
          {
            say: t(
              'A holds the sum 5 and B holds the sum 12. The adding is done, but the result is split: this is **Reduce-Scatter**.',
              'A détient la somme 5 et B la somme 12. Le calcul est fini, mais le résultat est réparti : c’est le **Reduce-Scatter**.',
            ),
          },
          {
            say: t(
              'They swap their sums: this is **All-Gather**. Both now hold 5 and 12. The two phases form an **All-Reduce**.',
              'Ils échangent leurs sommes : c’est l’**All-Gather**. Chacun a 5 et 12. Les deux phases forment un **All-Reduce**.',
            ),
          },
        ],
      },
      {
        title: t('Eight GPUs in a ring', 'Huit GPU en anneau'),
        beats: [
          {
            shot: circle,
            say: t(
              'Eight GPUs line up in a **ring**. Each one cuts its 128 MB array into 8 pieces of 16 MB.',
              'Huit GPU se rangent en **anneau**. Chacun coupe son tableau de 128 Mo en 8 morceaux de 16 Mo.',
            ),
          },
          {
            say: t(
              'Each round, every GPU sends one piece to its neighbor, which adds it to its own. After **7 rounds**, each holds one finished sum.',
              'À chaque tour, chacun envoie un morceau au voisin, qui l’ajoute au sien. Après **7 tours**, chacun détient une somme terminée.',
            ),
          },
          {
            say: t(
              'The finished sums then pass from neighbor to neighbor, for 7 more rounds. Each GPU has sent 14 pieces, or **224 MB**.',
              'Les sommes terminées passent ensuite de voisin en voisin, en 7 tours. Chaque GPU a envoyé 14 morceaux, soit **224 Mo**.',
            ),
          },
          {
            say: t(
              'At 40 MB per ms, the transfer takes 5.6 ms. The 14 startups of 5 µs add 0.07 ms. Total: **5.67 ms**.',
              'À 40 Mo par ms, le trajet prend 5,6 ms. Les 14 départs de 5 µs ajoutent 0,07 ms. Total : **5,67 ms**.',
            ),
          },
        ],
      },
    ],
    explore: [2, 3, 1],
    hint: t(
      'Shrink the array to 1 MB. Predict which part of the bar grows, then compare 8 GPUs with 4.',
      'Réduis le tableau à 1 Mo. Prédis quelle partie de la barre grandit, puis compare 8 GPU et 4 GPU.',
    ),
    buttons: [
      ...[0, 1].map((i) => ({
        label: t(`${SIZES[i]} MB array`, `Tableau de ${SIZES[i]} Mo`),
        on: () => tiny.target === i,
        run() {
          tiny.to(i)
          settle()
        },
      })),
      ...[4, 8].map((p) => ({
        label: `${p} GPU` + (kit.en ? 's' : ''),
        on: () => gpus.target === p,
        run() {
          gpus.to(p)
          settle()
        },
      })),
    ],
    reset() {
      gpus.set(8)
      tiny.set(0)
    },
    update,
  }

  function settle() {
    const p = count()
    const now = plan(p, megabytes())
    const other = plan(p === 8 ? 4 : 8, megabytes())
    const ms = (v) => n(v, 3) + ' ms'
    kit.goto(2, 3)
    kit.say(
      tiny.target
        ? t(
            `Transfer ${ms(now.travel)}, startups ${ms(now.start)}. On a small array, startups weigh heavily: ${p} GPUs take ${ms(now.total)}, ${12 - p} take ${ms(other.total)}.`,
            `Trajet ${ms(now.travel)}, départs ${ms(now.start)}. Sur un petit tableau, les départs pèsent lourd : ${ms(now.total)} à ${p} GPU, ${ms(other.total)} à ${12 - p}.`,
          )
        : t(
            `${now.sends} pieces of ${n(now.chunk)} MB make ${n(now.volume)} MB per GPU: ${ms(now.total)}, against ${ms(other.total)} with ${12 - p} GPUs. Startups are only ${ms(now.start)}.`,
            `${now.sends} morceaux de ${n(now.chunk)} Mo font ${n(now.volume)} Mo par GPU : ${ms(now.total)}, contre ${ms(other.total)} à ${12 - p} GPU. Les départs ne pèsent que ${ms(now.start)}.`,
          ),
    )
  }

  function update(k) {
    const p = count()
    const wide = clamp((gpus.value - 4) / 4) // 1 with eight GPUs, 0 with four
    const { sends, chunk, volume, travel: moving, start, total: whole } = plan(p, megabytes())
    const leave = k(1, 0, 0.02, 0.18)
    const back = k(2, 0, 0.02, 0.14)

    // Step 1. Each GPU produces its part, then the links appear.
    const town = 1 - leave
    const lineUp = k(2, 0, 0.12, 0.42)
    const cut = k(2, 0, 0.55, 0.8)
    const work = k.raw(0, 0, 0.12, 0.9)
    const nearUp = k(0, 1, 0.1, 0.4)
    near.forEach(({ disc, line, hub, links }, i) => {
      disc.fade(nearUp * town * 0.9)
      line.draw(nearUp).fade(nearUp > 0 ? town : 0)
      const plug = k(0, 1, 0.38, 0.52)
      hub.lift(-0.5 * leave).fade(plug * town)
      links.forEach((link) => link.draw(k(0, 1, 0.46, 0.6)).fade(plug * town).flow(k.seconds * 1.1 + i * 0.3, k(0, 1, 0.58, 0.66)))
    })
    partial.fade(k(0, 0, 0.5, 0.64) * (1 - k(0, 1, 0, 0.1)))
    upLabel.fade(k(0, 1, 0.3, 0.42) * (1 - k(0, 3, 0, 0.12)) * town)
    const farUp = k(0, 2, 0.12, 0.5)
    far.draw(farUp).fade(farUp > 0 ? town : 0)
    outLabel.fade(k(0, 2, 0.42, 0.54) * (1 - k(0, 3, 0, 0.12)))
    const wired = k(0, 2, 0.5, 0.64)
    adapters.forEach((block) => block.lift(-0.5 * leave).fade(wired * town))
    stubs.forEach((stub) => stub.fade(wired * town))
    cable.draw(k(0, 2, 0.56, 0.72)).fade(wired * town)
    cable.flow(k.seconds * 0.32, k(0, 2, 0.72, 0.8) * (1 - k(0, 3, 0, 0.1)))
    const rdma = k(0, 3, 0.02, 0.16)
    cpus.forEach((block) => block.lift(-0.6 * leave).fade(rdma * town))
    adapterLabel.fade(rdma * town)
    idle.fade(k(0, 3, 0.74, 0.86) * town)
    detour.forEach((path, i) => path.draw(k(0, 3, 0.12 + i * 0.05, 0.2 + i * 0.05)).fade(k(0, 3, 0.1, 0.14) * town * mix(1, 0.55, k(0, 3, 0.7, 0.86))))
    direct.fade(0)
    const ride = k(0, 3, 0.32, 0.72)
    parcel.place(direct.at(ride)).glow(0.6 * bump(k.raw(0, 3, 0.68, 0.95), 0.3)).fade(k(0, 3, 0.26, 0.32) * town)
    if (k.on(0, 3)) kit.focus(0.7 * rdma, floor, adapters, cable, stubs, cpus, detour, parcel, idle, adapterLabel, cards[5].group, cards[6].group)

    // Step 2. The numbers of A and B travel by column.
    const open = k(1, 0, 0.06, 0.4)
    const swap = [k(1, 1, 0.2, 0.44), k(1, 3, 0.18, 0.44)]
    const received = k(1, 1, 0.44, 0.49)
    const added = k(1, 1, 0.68, 0.8)
    const split = k(1, 2, 0.14, 0.4)
    const shared = k(1, 3, 0.44, 0.56)
    sheets.forEach(({ group: sheet, slots }, i) => {
      sheet
        .size(mix(0.25, 1, open))
        .place(mix(HOME[i ? 6 : 1][0], 0, open), 0, mix(HOME[i ? 6 : 1][1], ROW[i], open))
        .fade(k(1, 0, 0.04, 0.14) * (1 - back))
      slots.forEach((slot, j) => {
        const mine = i === j
        if (mine) {
          const addition = `${numbers[0][j]} + ${numbers[1][j]}`
          slot.write(split > 0.5 ? n(sums[j]) : added > 0.5 ? `${addition} = ${sums[j]}` : received > 0.5 ? addition : n(numbers[i][j]))
          slot.tone(c.compute, added).glow(0.6 * bump(k.raw(1, 1, 0.46, 0.95), 0.25) + 0.5 * bump(k.raw(1, 2, 0.1, 1), 0.3))
        } else {
          // A number that was sent is out of date: the finished sum replaces it.
          slot.write(shared > 0 ? n(sums[j]) : split < 0.5 ? n(numbers[i][j]) : '')
          slot.stretch(mix(mix(1, 0.2, split), 1, shared))
          slot.tone(shared > 0 ? c.compute : c.deep, shared > 0 ? 1 : split)
          slot.glow(bump(k.raw(1, 3, 0.45, 0.95), 0.25) * 0.6)
        }
      })
    })
    // The name of each phase stands between the two rows, once the arrows leave room.
    const together = k(1, 3, 0.66, 0.78)
    stageName
      .write(
        k.step < 1 || (k.step === 1 && k.beat < 3)
          ? RS + t(': one sum each', ' : une somme chacun')
          : k.step === 1 && k.k < 0.64
            ? 'All-Gather'
            : [RS + ' + All-Gather = ', ['All-Reduce', c.compute]],
      )
      .fade(
        k.step === 1 && k.beat === 3
          ? Math.max(1 - k(1, 3, 0, 0.06), k(1, 3, 0.1, 0.18) * (1 - k(1, 3, 0.54, 0.62)), together)
          : k(1, 2, 0.36, 0.48) * (1 - back),
      )
    const page = k(1, 0, 0.4, 0.5) * (1 - back)
    heads.forEach((head) => head.fade(page))
    lanes.forEach((pair, turn) =>
      pair.forEach((path) => {
        const beat = turn ? 3 : 1
        path.draw(k(1, beat, 0.06, 0.18)).tone(c.compute, turn).fade(k.on(1, beat) ? 1 - k(1, beat, 0.54, 0.66) : 0)
      }),
    )
    const second = k.step > 1 || (k.step === 1 && k.beat > 1)
    const trip = second ? swap[1] : swap[0]
    riders.forEach((rider, j) => {
      // First the partial number goes to the GPU that adds. Then the sum comes back.
      const from = second ? j : 1 - j
      const beat = second ? 3 : 1
      const shown = k(1, beat, second ? 0.14 : 0.18, second ? 0.18 : 0.22) * (1 - k(1, beat, 0.44, 0.48))
      rider
        .write(n(second ? sums[j] : numbers[from][j]), second ? c.compute : c.value)
        .place(COLUMN[j], 1 + 0.5 * bump(trip, 0.5), mix(ROW[from], ROW[1 - from], trip))
        .fade(shown)
    })

    // Step 3. Rounds of the ring. The first one is slower, so that it can be followed.
    const rounds = (raw) => {
      const y = raw * p
      return clamp(y < 2 ? y / 2 : y - 1, 0, p - 1)
    }
    const r1 = rounds(k.raw(2, 1, 0.1, 0.92))
    const r2 = rounds(k.raw(2, 2, 0.08, 0.86))
    // Contributions already added to a piece, as a share of all GPUs, and a flash while one lands.
    const mod = (v) => ((v % p) + p) % p
    const land = (r, i) => ease((r - i - 0.7) / 0.28)
    const parts = (g, piece) => {
      const a = mod(g - 1 - piece)
      const b = mod(g - piece)
      const add = a < p - 1 ? land(r1, a) : 0
      const copy = b < p - 1 ? land(r2, b) : 0
      return [mix(mix(1, a + 2, add), p, copy) / p, Math.max(bump(add, 0.4), bump(copy, 0.4))]
    }
    cards.forEach(({ group: card, name, slab, sets }, g) => {
      const seat = KEPT.indexOf(g)
      const [x, z] = seat < 0 ? SEATS[8][g] : SEATS[8][g].map((v, axis) => mix(SEATS[4][seat][axis], v, wide))
      const present = Math.max(town, back)
      card.place(mix(HOME[g][0], x, lineUp), -0.4 * (1 - present), mix(HOME[g][1], z, lineUp))
      card.fade(present * (seat < 0 ? 1 - k(2, 0, 0, 0.2) * (1 - wide) : 1))
      const busy = bump(clamp(work * 1.8 - g * 0.1), 0.3)
      name.glow(busy * (k.on(0, 0) ? 1 : 0))
      const made = k(0, 0, 0.3 + g * 0.05, 0.42 + g * 0.05)
      slab.stretch(made).fade(clamp(made * 5) * (1 - k(2, 0, 0.6, 0.66)))
      sets.forEach((cells, q) => {
        const size = q ? 4 : 8
        cells.fade(clamp(cut * 6) * (q ? 1 - wide : wide))
        for (let i = 0; i < size; i++) {
          const [share, flash] = size === p ? parts(q ? seat : g, i) : [r2 > 0 ? 1 : 1 / size, 0]
          // The pieces start side by side, then move apart. A piece flashes while it receives a contribution.
          cells.set(i, {
            offset: [-(i - (size - 1) / 2) * 0.045 * (1 - cut), 0, 0],
            stretch: share,
            color: flash > 0 ? c.text : c.compute,
            amount: flash > 0 ? 0.8 * flash : share > 0.99 ? 1 : 0,
          })
        }
      })
    })
    arcs.forEach((set, i) =>
      set.forEach((arc, j) => arc.draw(stagger(k(2, 0, 0.4, 0.62), j, set.length, 0.7)).fade((i ? 1 - wide : wide) * k(2, 0, 0.38, 0.42))),
    )
    const inSecond = r2 > 0
    const r = inSecond ? r2 : r1
    const round = Math.min(Math.floor(r), p - 2)
    const f = clamp((r - round) / 0.72)
    const flying = r > 0 && r < p - 1 && f < 1 && k.step === 2 && (k.beat === 1 || k.beat === 2)
    movers.forEach((mover, i) => {
      if (!flying || i >= p) return mover.fade(0)
      const piece = mod(inSecond ? i + 1 - round : i - round)
      const u = ease(f)
      const [x, z] = ring(i + u, p)
      const size = inSecond ? 1 : (round + 1) / p
      // A piece in flight is drawn wider, so that the eye can follow it.
      const swell = 1 + 0.7 * bump(u, 0.35)
      mover
        .place(x + (piece - (p - 1) / 2) * (1.44 / p), TOP + TALL / 2 + 0.35 * 4 * u * (1 - u) + 0.02, z - 0.2)
        .stretch(size)
        .tone(c.compute, inSecond ? 1 : 0)
        .glow(0.5 * bump(u, 0.3))
        .fade(clamp(f * 6))
      mover.object.scale.set((8 / p) * swell, mix(swell, 1, size), 1)
    })

    // The bill in the middle: one block per piece sent, then the time they take.
    const started = (v) => Math.min(p - 1, Math.ceil(v - 0.05))
    const done = started(r1) + started(r2)
    const zoom = mix(1, 50, tiny.value)
    const s = mix(SIZES[0], SIZES[1], tiny.value)
    const shown = plan(gpus.value, s)
    const piece = Math.min((shown.chunk / SPEED) * zoom * PER_MS, 1.1)
    sent.forEach((block, i) => {
      const grown = i < done ? 1 : 0
      block.place(LEFT + piece * (i + 0.5), 0.13, -0.82)
      block.object.scale.x = Math.max(piece - 0.04, 0.02)
      block.fade(grown)
    })
    const bill = k(2, 3, 0.45, 0.62)
    const red = Math.min(shown.start * zoom * PER_MS, 4)
    starts.place(LEFT + piece * sends + (red * bill) / 2 + 0.01, 0.13, -0.82).fade(k(2, 3, 0.44, 0.48))
    starts.object.scale.x = Math.max(red * bill, 0.01)
    const cutting = k(2, 0, 0.6, 0.72)
    phase
      .write((inSecond ? t('share: round ', 'partager : tour ') : t('add: round ', 'additionner : tour ')) + (round + 1) + t(' of ', ' sur ') + (p - 1))
      .fade(k(2, 1, 0.02, 0.1) * (1 - k(2, 3, 0, 0.12)))
    scale.fade(k(2, 1, 0.06, 0.16) * (1 - k(2, 2, 0, 0.1)))
    tally
      .write(
        done === 0
          ? `${megabytes()} ${MB} = ${p} × ${n(chunk, 3)} ${MB}`
          : done < sends
            ? `${each}${done} × ${n(chunk, 3)} ${MB}`
            : `${each}${sends} × ${n(chunk, 3)} ${MB} = ${n(volume)} ${MB}`,
      )
      .fade(cutting)
    travel.write(`${n(volume)} ${MB} ÷ ${SPEED} ${MB}/ms = ${n(moving, 3)} ms`).fade(k(2, 3, 0.16, 0.3))
    starting.write(`${sends} × 5 µs = ${n(start, 3)} ms`).fade(k(2, 3, 0.5, 0.62))
    total.write(`= ${n(whole, 3)} ms`).fade(k(2, 3, 0.72, 0.84))
    zoomed.fade(tiny.value * k(2, 1, 0, 0.1))
  }
}

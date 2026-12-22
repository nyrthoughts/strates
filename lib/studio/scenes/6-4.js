// Mixture of experts: a router picks two towers out of four, then eight towers on four GPUs share the queue.
export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, stagger, bump } = kit
  // The learner chooses how many tokens expert 3 receives, and which expert gets a copy.
  const hot = kit.smooth(12)
  const share3 = kit.smooth(1)
  const share1 = kit.smooth(0)
  const total = 40
  const rounds = 12

  // Four GPUs side by side. Each owns two experts at the back and the tokens in front of them.
  const G = [-5.4, -1.8, 1.8, 5.4]
  const X = G.flatMap((x) => [x - 0.95, x + 0.95])
  const wide = [-4.2, -1.4, 1.4, 4.2]
  const back = -2.2
  const cube = 0.88
  kit.floor({ w: 15, d: 7.8, at: [0, 0.45] })
  const plates = G.map((x) => kit.block({ at: [x, 0.03, 0.45], size: [3.4, 0.06, 7.3], color: c.deep, shadow: false }))
  const gpuNames = G.map((x, i) => kit.label({ at: [x, 0.1, 3.3], anchor: 'top', size: 's', color: c.compute, text: `GPU ${i + 1}` }))

  // One cube holds one billion parameters, so an expert is a tower of two.
  const tower = (x, name) => {
    const group = kit.group({ at: [x, 0.06, back] })
    const cubes = [0, 1].map((j) =>
      kit.block({ parent: group, at: [0, cube * (j + 0.5) + 0.02 * j, 0], size: [cube, cube, cube], color: c.weight, face: 'front', text: j ? name : undefined, textSize: 0.58 }),
    )
    return { group, cubes }
  }
  const experts = X.map((x, i) => tower(x, String(i + 1)))
  const copy = tower(G[2], '3')
  const shared = [0, 1, 2, 3].map((j) =>
    kit.block({ at: [(j - 1.5) * (cube + 0.03), 0.06 + cube / 2, 1.2], size: [cube, cube, cube], color: c.weight }),
  )
  const crowd = kit.label({ at: [0, 2.3, back], anchor: 'bottom', color: c.weight, text: t('8 experts of 2 billion', '8 experts de 2 milliards') })
  const common = kit.label({ at: [0, 0.2, 1.9], anchor: 'top', color: c.weight, text: t('4 billion\nshared', '4 milliards\ncommuns') })

  const unit = kit.label({ at: [4.7, 0.2, 2.2], color: c.weight, text: t('1 cube =\n1 billion', '1 cube =\n1 milliard') })

  // Step 1: router, scores, answers and their weighted sum.
  const named = kit.label({ at: [0, 3, back], anchor: 'bottom', color: c.weight, text: '4 experts' })
  const router = kit.block({ at: [0, 0.48, 1], size: [2.7, 0.96, 0.9], color: c.weight, face: 'front', text: t('router', 'routeur'), textSize: 0.6 })
  // The first row stays in front; the others are copies that travel.
  const vector = [0, 1, 2, 3].map(() => kit.cells({ at: [0, 0.45, 2.9], cols: 4, rows: 1, size: [0.4, 0.8, 0.4], gap: 0.07, color: c.value }))
  const vectorLabel = kit.label({ at: [-1.15, 0.4, 2.9], anchor: 'right', color: c.value, text: 'token' })
  const links = wide.map((x) => kit.path([[x * 0.28, 0.4, 0.5], [x, 0.4, -1.3]], { color: c.value, width: 0.045, arrow: true }))
  const tall = 2.2
  const raw = [0.56, 0.12, 0.24, 0.08]
  const kept = [0.7, 0, 0.3, 0]
  const scoreName = kit.label({ at: [wide[0] + 1.3, tall * raw[0] + 0.1, back], anchor: 'bottom', style: 'plain', color: c.compute, text: 'score' })
  const bars = wide.map((x) => kit.block({ at: [x + 1.15, tall / 2, back], size: [0.44, tall, 0.5], color: c.compute }))
  const scores = wide.map((x, i) => kit.label({ at: [x + 1.3, tall * kept[i] + 0.1, back], anchor: 'bottom', size: 'l', color: c.compute, text: n(kept[i], 1) }))
  const answers = [10, 20].map((value, i) => kit.token({ at: [wide[i * 2], 2.9, back], anchor: 'bottom', size: 'l', text: String(value) }))
  const slots = [-3.5, -0.5]
  const parts = [`${n(0.7, 1)} × 10`, `+ ${n(0.3, 1)} × 20`].map((text, i) => kit.token({ at: [slots[i], 0.5, 2.9], size: 'l', text }))
  const equals = kit.label({ at: [1.5, 0.5, 2.9], style: 'plain', size: 'xl', text: '=' })
  const output = kit.block({ at: [3.1, 0.6, 2.9], size: [2, 1.15, 0.8], color: c.value, face: 'front', text: '13', textSize: 0.82 })

  // Step 2: tokens cross the shared cubes, then split towards two experts.
  const picks = [[1, 5], [0, 2], [3, 6], [4, 7]]
  const riders = picks.flatMap(() => [0, 1].map(() => kit.ball({ at: [0, 0.4, 3.6], r: 0.24 })))
  const stored = kit.label({ at: [-4.7, 0.2, 2.2], size: 'l', color: c.memory, text: t('stored\n20 billion', 'stockés\n20 milliards') })
  const active = kit.label({ at: [4.7, 0.2, 2.2], size: 'l', color: c.compute, text: t('per token\n8 billion', 'par token\n8 milliards') })

  // Step 3: every GPU holds two tokens, each for two experts. A packet carries the number of the expert it must reach.
  const target = (i, j) => 2 * j + ((i + j) % 2)
  const slot = (i, j) => G[i] + (j - 1.5) * 0.82
  const unsorted = [2, 0, 3, 1]
  const packets = G.flatMap((_, i) =>
    G.map((_, j) =>
      kit.block({ at: [slot(i, j), 0.42, 2.7], size: [0.72, 0.72, 0.6], color: c.value, face: 'front', text: String(target(i, j) + 1), textSize: 0.56 }),
    ),
  )
  const merged = G.flatMap((x, i) =>
    [0, 1].map((p) =>
      kit.block({ at: [x + (p - 0.5) * 1.64, 0.42, 2.7], size: [1.4, 0.76, 0.64], color: c.compute, face: 'front', text: `${target(i, 2 * p) + 1} + ${target(i, 2 * p + 1) + 1}`, textSize: 0.56 }),
    ),
  )
  // Queues: one row per round, one column per expert. The ninth lane belongs to the copy.
  const pitch = 0.39
  const lanes = [...X, G[2]].map((x) =>
    kit.cells({ at: [x, 0.22, -1.25 + ((rounds - 1) * pitch) / 2], cols: 1, rows: rounds, size: [0.46, 0.3, 0.3], gap: pitch - 0.3, color: c.value }),
  )
  const line = kit.block({ at: [0, 0.2, 0], size: [14.3, 0.3, 0.05], color: c.text, shadow: false })
  const finish = kit.label({ at: [0, 0.1, 3.7], anchor: 'top', size: 'l', text: t('end: round 12', 'fin : tour 12') })
  const counts = [...X, G[2]].map((x) => kit.token({ at: [x, 2.05, back], anchor: 'bottom', size: 's', text: '4' }))
  const cost = kit.label({ at: [G[2], 3.5, back], anchor: 'bottom', color: c.weight, text: t('+ 2 billion', '+ 2 milliards') })

  // The volume of one exchange: 16 vectors, each copied to four remote experts.
  const batch = Array.from({ length: 5 }, () => kit.cells({ at: [G[0], 0.25, 2.4], cols: 4, rows: 4, size: [0.28, 0.28, 0.28], gap: 0.06, color: c.value }))
  const remote = [2, 4, 5, 7]
  const arcs = remote.map((e) => kit.path([[G[0], 0.5, 2.4], [mix(G[0], X[e], 0.5), 2.2, 0.8], [X[e], 0.35, -1.1]], { color: c.value, width: 0.035, smooth: true }))
  const many = kit.label({ at: [G[0], 0.6, 1.35], anchor: 'bottom', text: '16 tokens' })
  const bytes = kit.label({ at: [0, 2.3, back], anchor: 'bottom', text: t('16 tokens × 4 experts × 4,096 numbers\n× 2 bytes = 524,288 bytes one way', '16 tokens × 4 experts × 4\u202f096 nombres\n× 2 octets = 524\u202f288 octets à l’aller') })
  const both = kit.label({ at: [1.7, 0.3, 1.35], size: 'l', color: c.value, text: t('there and back: 1,048,576 bytes', 'aller-retour : 1\u202f048\u202f576 octets') })

  const stageOne = [[-5, 0, back - 0.5, 5.4, 3.3, 3.4], vectorLabel]
  const small = { on: stageOne, yaw: -8, pitch: 30, pad: 0.03 }
  const front = { on: stageOne, yaw: 5, pitch: 30, pad: 0.03 }
  const towers = experts.map((e) => e.group)
  const model = { on: [towers, shared, crowd, stored, active, unit, common], yaw: -5, pitch: 36, pad: 0.04 }
  const cluster = { on: [plates, towers, gpuNames], yaw: -6, pitch: 40, pad: 0.03 }
  const queue = { on: [plates, towers, finish, cost], yaw: 4, pitch: 44, pad: 0.03 }
  const network = { on: [plates, towers, gpuNames, bytes, both], yaw: -6, pitch: 38, pad: 0.03 }

  return {
    steps: [
      {
        title: t('Follow the router’s choice', 'Suivre le choix du routeur'),
        beats: [
          {
            shot: small,
            say: t(
              'A token arrives as a row of numbers. The **router**, a small learned calculation, scores each of the four **experts**.',
              'Un token arrive : une ligne de nombres. Le **routeur**, un petit calcul appris, note chacun des quatre **experts**.',
            ),
          },
          {
            say: t(
              'It keeps the top two and rescales them to add up to 1: **0.7** for expert 1 and **0.3** for expert 3.',
              'Il garde les deux meilleurs et ajuste leurs scores pour que la somme fasse 1 : **0,7** pour l’expert 1, **0,3** pour l’expert 3.',
            ),
          },
          {
            shot: front,
            say: t(
              'Only these two experts transform the token. For one of its numbers, the first answers **10** and the third **20**.',
              'Seuls ces deux experts transforment le token. Pour l’un de ses nombres, le premier répond **10** et le troisième **20**.',
            ),
          },
          {
            say: t(
              'Each answer counts according to its score: 0.7 × 10 + 0.3 × 20 = **13**.',
              'Chaque réponse compte selon son score : 0,7 × 10 + 0,3 × 20 = **13**.',
            ),
          },
        ],
      },
      {
        title: t('Separate capacity and work', 'Séparer capacité et travail'),
        beats: [
          {
            shot: model,
            say: t(
              'A larger model: 4 billion shared parameters and 8 experts of 2 billion each. That makes **20 billion** to store.',
              'Un modèle plus grand : 4 milliards de paramètres communs et 8 experts de 2 milliards. On en stocke **20 milliards**.',
            ),
          },
          {
            say: t(
              'A token crosses the 4 billion shared ones and 2 experts. It computes with only 4 + 2 × 2 = **8 billion**.',
              'Un token traverse les 4 milliards communs et 2 experts. Il ne calcule qu’avec 4 + 2 × 2 = **8 milliards**.',
            ),
          },
          {
            say: t(
              'Other tokens pick other experts. Together they use all of them, so memory must keep all **20 billion**.',
              'D’autres tokens choisissent d’autres experts. Ensemble, ils les utilisent tous : la mémoire garde les **20 milliards**.',
            ),
          },
        ],
      },
      {
        title: t('Experts across several GPUs', 'Des experts sur plusieurs GPU'),
        beats: [
          {
            shot: cluster,
            say: t(
              'Each GPU hosts two experts. It sorts its vectors by target expert, then all GPUs swap at once: an **All-to-All**.',
              'Chaque GPU héberge deux experts. Il trie ses vecteurs par expert visé, puis tous s’échangent les leurs : c’est l’**All-to-All**.',
            ),
          },
          {
            say: t(
              'The experts compute. A second exchange returns each result to its original GPU, which combines those of the same token.',
              'Les experts calculent. Un second échange ramène chaque résultat à son GPU d’origine, qui combine ceux d’un même token.',
            ),
          },
          {
            shot: queue,
            say: t(
              'Expert 3 gets 12 tokens, the seven others 4 each. At one token per round, they finish early, then **wait**, in red.',
              'L’expert 3 reçoit 12 tokens, les sept autres 4 chacun. À un token par tour, ils finissent tôt puis **attendent**, en rouge.',
            ),
          },
          {
            say: t(
              'A **copy** of expert 3 takes half its queue. All is done at round 6 instead of 12, for 2 billion more parameters.',
              'Une **copie** de l’expert 3 prend la moitié de sa file. Tout finit au tour 6 au lieu de 12, pour 2 milliards de paramètres en plus.',
            ),
          },
          {
            shot: network,
            say: t(
              'One GPU sends 16 tokens to 4 remote experts, 4,096 numbers of 2 bytes each. With the return: **1,048,576 bytes**.',
              `Un GPU envoie 16 tokens à 4 experts distants, ${n(4096, 0)} nombres de 2 octets chacun. Avec le retour : **${n(1048576, 0)} octets**.`,
            ),
          },
        ],
      },
    ],
    explore: [2, 3, 0.99],
    hint: t(
      'Copy expert 3, then expert 1. Which copy shortens the wait? Predict the last round before you press.',
      'Copie l’expert 3, puis l’expert 1. Quelle copie raccourcit l’attente ? Prédis le dernier tour avant d’appuyer.',
    ),
    buttons: [
      {
        label: t('5 tokens per expert', '5 tokens par expert'),
        on: () => hot.target === 5,
        run() {
          kit.goto(2, 3, 0.99)
          hot.to(5)
          share3.to(0)
          share1.to(0)
          kit.say(t('Same 40 tokens, evenly spread. All eight experts finish at round 5 and nobody waits.', 'Les mêmes 40 tokens, répartis également. Les huit experts finissent au tour 5 et personne n’attend.'))
        },
      },
      {
        label: t('12 tokens for expert 3', '12 tokens pour l’expert 3'),
        on: () => hot.target === 12 && !share3.target && !share1.target,
        run() {
          kit.goto(2, 3, 0.99)
          hot.to(12)
          share3.to(0)
          share1.to(0)
          kit.say(t('Still 40 tokens, but the group now needs 12 rounds. Seven experts wait for 8 rounds.', 'Toujours 40 tokens, mais le groupe a besoin de 12 tours. Sept experts attendent pendant 8 tours.'))
        },
      },
      {
        label: t('Copy expert 3', 'Copier l’expert 3'),
        on: () => share3.target === 1,
        run() {
          kit.goto(2, 3, 0.99)
          hot.to(12)
          share3.to(1)
          share1.to(0)
          kit.say(t('The long queue splits into 6 and 6. The end moves from round 12 to round 6, for 2 billion more parameters.', 'La longue file se coupe en 6 et 6. La fin passe du tour 12 au tour 6, pour 2 milliards de paramètres en plus.'))
        },
      },
      {
        label: t('Copy expert 1', 'Copier l’expert 1'),
        on: () => share1.target === 1,
        run() {
          kit.goto(2, 3, 0.99)
          hot.to(12)
          share3.to(0)
          share1.to(1)
          kit.say(t('Expert 1 was not the busy one. The end stays at round 12, yet the copy still takes 2 billion parameters.', 'L’expert 1 n’était pas surchargé. La fin reste au tour 12, et la copie occupe quand même 2 milliards de paramètres.'))
        },
      },
    ],
    reset() {
      hot.set(12)
      share3.set(1)
      share1.set(0)
    },
    update(k) {
      const first = k.step === 0
      const second = k.step === 1
      const third = k.step === 2
      const waves = third && (k.beat === 2 || k.beat === 3)
      const volume = k.on(2, 4)

      // Towers slide aside to make room for four more.
      const spread = k(1, 0, 0.06, 0.3)
      const light = experts.map(() => 0)
      const sleep = experts.map(() => 0)
      experts.forEach(({ group }, i) => {
        if (i < 4) group.place(mix(wide[i], X[i], spread), 0.06, back).size(mix(1.45, 1, spread))
        else group.place(X[i] + 3 * (1 - spread), 0.06, back).fade(first ? 0 : k(1, 0, 0.08, 0.28))
      })

      // Step 1. The token enters the router, scores rise, two experts answer.
      const enter = k(0, 0, 0.12, 0.38)
      const hop = k(0, 2, 0.12, 0.42)
      for (const cells of vector) [1, 0.45, 0.8, 0.3].forEach((h, i) => cells.set(i, { stretch: h }))
      const mixing = k(0, 3, 0, 0.12)
      vector[0].place(0, 0.45 + 0.8 * bump(enter, 0.5), mix(2.9, 1, enter)).fade(first ? 1 - k(0, 0, 0.34, 0.4) : 0)
      vector[3].fade(first && enter > 0.01 ? 1 - mixing : 0).dim(0.5 * k(0, 0, 0.42, 0.56))
      vectorLabel.fade(first ? 1 - mixing : 0).dim(0.5 * k(0, 0, 0.42, 0.56))
      named.fade(first ? 1 - k(0, 2, 0.46, 0.56) : 0)
      scoreName.fade(first ? k(0, 0, 0.78, 0.86) * (1 - k(0, 1, 0.08, 0.16)) : 0)
      router.fade(first ? 1 : 0).glow(bump(k.raw(0, 0, 0.35, 0.75), 0.3))
      const keep = k(0, 1, 0.15, 0.55)
      links.forEach((path, i) => path.draw(k(0, 0, 0.42, 0.58)).fade(!first ? 0 : (kept[i] ? 1 : 1 - keep) * (1 - 0.7 * mixing)))
      bars.forEach((bar, i) => {
        const grown = k(0, 0, 0.56, 0.84)
        const value = grown * mix(raw[i], kept[i], keep)
        bar.stretch(value).fade(first && value > 0.004 ? clamp(grown * 8) : 0)
        scores[i].fade(first && kept[i] ? k(0, 1, 0.5, 0.62) : 0)
        if (first && !kept[i]) sleep[i] = keep
      })
      ;[0, 2].forEach((e, i) => {
        const p = links[e].at(hop)
        vector[i + 1].place(p.x, 0.45 + 0.9 * bump(hop, 0.5), p.z).fade(first ? k(0, 2, 0.08, 0.12) * (1 - k(0, 2, 0.42, 0.5)) : 0)
        if (first) light[e] = bump(k.raw(0, 2, 0.4, 0.85), 0.3)
        const shift = k(0, 3, i ? 0.34 : 0.1, i ? 0.56 : 0.32)
        answers[i].fade(first ? k(0, 2, 0.62, 0.72) * (1 - 0.65 * shift) : 0)
        parts[i]
          .place(mix(wide[e], slots[i], shift), mix(3.1, 0.5, shift), mix(back, 2.9, shift))
          .fade(first ? k(0, 3, i ? 0.3 : 0.06, i ? 0.35 : 0.11) : 0)
      })
      equals.fade(first ? k(0, 3, 0.58, 0.64) : 0)
      output
        .write(n(7 * k(0, 3, 0.6, 0.68) + 6 * k(0, 3, 0.7, 0.8), 0))
        .fade(first ? k(0, 3, 0.56, 0.62) : 0)
        .glow(bump(k.raw(0, 3, 0.6, 0.95), 0.3) * 0.6)

      // Step 2. Twenty cubes are stored, eight work for a given token.
      const count = k(1, 0, 0.4, 0.82)
      const cubesLit = Math.round(20 * count)
      const present = second ? k(1, 0, 0.12, 0.3) : 0
      const lone = k(1, 1, 0, 0.12) * (1 - k(1, 2, 0, 0.12))
      crowd.fade(second ? k(1, 0, 0.3, 0.38) : 0)
      common.fade(second ? k(1, 0, 0.3, 0.38) : 0)
      stored.write(t(`stored\n${cubesLit} billion`, `stockés\n${cubesLit} milliards`)).fade(second ? k(1, 0, 0.38, 0.44) * (1 - 0.7 * lone) : 0)
      active.fade(second ? k(1, 1, 0.68, 0.78) : 0)
      unit.fade(second ? k(1, 0, 0.3, 0.38) * (1 - k(1, 1, 0.5, 0.6)) : 0)
      const trips = picks.map((_, i) => (i ? k.raw(1, 2, 0.08 + 0.16 * (i - 1), 0.48 + 0.16 * (i - 1)) : k.raw(1, 1, 0.12, 0.62)))
      shared.forEach((block, j) => {
        const through = Math.max(...trips.map((trip) => bump(clamp((trip - 0.12) / 0.5), 0.3)))
        block.fade(present).lift(-0.6 * (1 - present))
        block.glow(Math.max(second && k.beat === 0 ? bump(clamp(count * 20 - j, 0, 3) / 3, 0.4) : 0, 0.8 * through))
      })
      picks.forEach((pair, i) => {
        const trip = trips[i]
        const landed = i ? k(1, 2, 0.44 + 0.16 * (i - 1), 0.5 + 0.16 * (i - 1)) : k(1, 1, 0.58, 0.66)
        pair.forEach((e, j) => {
          const along = clamp(trip / 0.45)
          const leave = kit.ease(clamp((trip - 0.5) / 0.5))
          const ball = riders[i * 2 + j]
          ball.place(mix(0, X[e], leave), mix(mix(0.4, 1.25, kit.ease(along)), 0.9, leave) + 1.1 * 4 * leave * (1 - leave), mix(mix(3.6, 1.2, kit.ease(along)), back + 0.6, leave))
          ball.fade(second && trip > 0 ? clamp(trip * 12) * clamp((1 - trip) * 8) : 0)
          if (second) light[e] = Math.max(light[e], landed)
        })
      })
      if (second) {
        experts.forEach((_, i) => {
          if (k.beat === 0) light[i] = bump(clamp((count * 20 - 4 - 2 * i) / 4), 0.4)
          else sleep[i] = 1 - light[i]
        })
      }

      // Step 3. Packets are sorted, cross to the expert written on them, then come back and merge two by two.
      const ground = third ? k(2, 0, 0.02, 0.14) : 0
      plates.forEach((plate) => plate.fade(ground))
      gpuNames.forEach((label) => label.fade(waves ? 0 : ground))
      // The two halves of a pair touch at 0.84; one block replaces them at once, so the digits never overlap.
      const fused = k.on(2, 1) && k.raw(2, 1, 0, 1) >= 0.85
      packets.forEach((packet, index) => {
        const i = Math.floor(index / 4)
        const j = index % 4
        const sorted = k(2, 0, 0.2, 0.38)
        const go = kit.ease(clamp((k.raw(2, 0, 0.42, 0.86) - 0.1 * i) / 0.7))
        const home = kit.ease(clamp((k.raw(2, 1, 0.3, 0.74) - 0.1 * i) / 0.7))
        const trip = go * (1 - home)
        const join = k(2, 1, 0.76, 0.84)
        const desk = mix(slot(i, unsorted[j]), slot(i, j), sorted) + (j % 2 ? -0.05 : 0.05) * join
        const there = X[target(i, j)] + (Math.floor(i / 2) - 0.5) * 0.74
        // Packets that swap places pass above each other.
        const over = [0.85, 0, 0, 1.7][j] * 4 * sorted * (1 - sorted)
        packet
          .place(mix(desk, there, trip), 0.42 + over + (i === j ? 0.4 : 1.7) * 4 * trip * (1 - trip), mix(2.7, -0.75, trip))
          .fade(third && k.beat < 2 && !fused ? k(2, 0, 0.1, 0.17) : 0)
          .tone(c.compute, k(2, 1, 0.18, 0.3))
      })
      merged.forEach((block) => block.fade(fused ? 1 : 0).glow(0.6 * bump(k.raw(2, 1, 0.82, 1), 0.3)))
      if (k.on(2, 1)) light.fill(bump(k.raw(2, 1, 0.04, 0.4), 0.3))

      // Queues. One row is one round; a red tile is a round spent waiting.
      const moved = k.on(2, 3) ? k(2, 3, 0.4, 0.7) : 0
      const giver = share1.value > share3.value ? 0 : 2
      const passed = moved * Math.abs(share3.value - share1.value)
      const rest = (total - hot.value) / 7
      const before = X.map((_, i) => (i === 2 ? hot.value : rest))
      const half = Math.round(before[giver] / 2)
      const load = before.map((v, i) => (i === giver ? v - half * passed : v))
      const longest = Math.max(...load)
      const drop = k(2, 2, 0.1, 0.42)
      const sweep = k.on(2, 2) ? k.raw(2, 2, 0.46, 0.84) * longest : longest
      lanes.forEach((lane, i) => {
        lane.show(waves)
        for (let r = 0; r < rounds; r++) {
          // Half of the giver's queue walks over to the copy.
          const step = i === 8 ? r : i === giver ? r - (before[giver] - half) : -1
          const walk = step > -0.5 && step < half - 0.5 ? stagger(passed, step, half, 0.8) : 0
          const token = i === 8 ? walk > 0.002 : r < before[i] - 0.5 && !(i === giver && walk > 0.002)
          const fall = k.on(2, 2) ? stagger(drop, r, rounds, 0.8) : 1
          const idle = token || (i === 8 && passed < 0.98) ? 0 : clamp(Math.min(longest, sweep) - r)
          lane.set(r, {
            scale: token ? clamp(fall * 6) : idle,
            stretch: token ? 1 : 0.22,
            offset: token
              ? i === 8
                ? [(X[giver] - G[2]) * (1 - walk), 1.8 * bump(walk, 0.5), (before[giver] - half) * pitch * (1 - walk)]
                : [0, 2.2 * (1 - fall), 0]
              : [0, 0, 0],
            color: token ? c.compute : c.alert,
            amount: token ? clamp(sweep - r) : 1,
          })
        }
      })
      counts.forEach((label, i) => {
        const value = i === 8 ? half * passed : load[i]
        label.write(n(Math.round(value), 0)).fade(waves && (i < 8 || value > 0.5) ? k(2, 2, 0.3, 0.42) : 0)
      })
      const at = -1.25 - pitch / 2 + sweep * pitch
      line.place(0, 0.2, at + 0.02).fade(waves ? k(2, 2, 0.44, 0.5) : 0)
      finish
        .write(t('end: round ', 'fin : tour ') + n(Math.round(longest), 0))
        .place(0, 0.1, at + 0.12)
        .fade(waves ? k(2, 2, 0.84, 0.92) : 0)

      // The copy leaves expert 3 and settles on GPU 3.
      const cloned = Math.abs(share3.value - share1.value)
      const move = k.on(2, 3) ? k(2, 3, 0.12, 0.42) : 0
      const origin = X[giver]
      copy.group
        .place(mix(origin, G[2], move), 0.06 + 1.9 * bump(move, 0.45), back)
        .fade(k.on(2, 3) && cloned > 0.02 ? k(2, 3, 0.1, 0.14) * clamp(cloned) : 0)
      cost.fade(k.on(2, 3) ? k(2, 3, 0.34, 0.42) * clamp(cloned) : 0)
      copy.cubes[1].write(String(giver + 1))
      copy.cubes.forEach((block) => block.glow(0.25))

      experts.forEach(({ group, cubes }, i) => {
        cubes.forEach((block) => block.glow(light[i] * 0.7))
        group.dim(sleep[i] * 0.8)
      })

      // The volume of one exchange, from GPU 1 only.
      const show = volume ? k(2, 4, 0.06, 0.16) : 0
      const out = k(2, 4, 0.2, 0.5)
      const again = k(2, 4, 0.62, 0.84)
      batch.forEach((cells, i) => {
        if (!i) return cells.fade(show).tone(c.compute, k(2, 4, 0.8, 0.86))
        const trip = out * (1 - again)
        cells.place(arcs[i - 1].at(trip)).size(mix(1, 0.62, trip)).fade(show * clamp(trip * 30))
        if (again > 0) cells.tone(c.compute, again)
      })
      arcs.forEach((path) => path.draw(k(2, 4, 0.14, 0.3)).fade(show))
      many.fade(show)
      bytes.fade(volume ? k(2, 4, 0.48, 0.58) : 0)
      both.fade(volume ? k(2, 4, 0.82, 0.9) : 0)
      if (volume) experts.forEach(({ group }, i) => group.dim(remote.includes(i) ? 0 : 0.6 * show))
    },
  }
}

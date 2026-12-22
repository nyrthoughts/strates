// A robot arm and two clocks. The cube slides at 40 ms, the next photo comes at 100 ms, the arm corrects at 136 ms.
import { ConeGeometry, DoubleSide, Mesh, MeshStandardMaterial } from 'three'

export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, ease, stagger, bump } = kit
  // The learner can change the camera, the length of the computation, the motor clock and the use of a block.
  let period = 100
  let compute = 35
  let tick = 2
  let whole = false
  const SPAN = 200 // Milliseconds on the timeline.
  const SLIDE = 40

  // What happens when: which photo gets computed, when the controller reads the result, when the arm corrects.
  function plan() {
    const jobs = []
    for (let shot = 0; shot < SPAN; ) {
      const ready = shot + compute
      jobs.push({ shot, ready, read: Math.ceil(ready / tick) * tick })
      shot = Math.ceil(Math.max(ready, shot + period) / period) * period
    }
    const first = jobs[0].read
    const aware = jobs.find((job) => job.shot >= SLIDE)
    return { jobs, first, aware, react: whole ? first + 160 : aware.read }
  }

  // ---- The table: a camera, a cube, an arm ----
  const LEFT = -4
  const RIGHT = -1.7
  const HOVER = 2.35
  const GRAB = 1.3
  const table = kit.floor({ w: 15.5, d: 3.8, at: [-0.3, -0.3] })
  const mats = [LEFT, RIGHT].map((x) => kit.block({ at: [x, 0.03, 0], size: [1.3, 0.06, 1.3], color: c.deep }))
  const cube = kit.block({ at: [LEFT, 0.46, 0], size: [0.8, 0.8, 0.8], color: c.memory, radius: 0.08 })
  // Where the robot believes the cube is: a ghost of the cube inside a ring.
  const target = kit.group({})
  kit.path([[0, 0.1, 0.62], [0.62, 0.1, 0.62], [0.62, 0.1, -0.62], [-0.62, 0.1, -0.62], [-0.62, 0.1, 0.62], [0, 0.1, 0.62]], { parent: target, color: c.value, width: 0.05 })
  const ghost = kit.block({ parent: target, at: [0, 0.5, 0], size: [0.94, 0.94, 0.94], color: c.value, radius: 0.1, shadow: false })
  const targetLabel = kit.label({ at: [LEFT, 0.05, 1.25], text: t('target', 'cible'), color: c.value, size: 's' })

  kit.block({ at: [-6.1, 2.1, -1.6], size: [0.24, 4.2, 0.24], color: c.base })
  kit.block({ at: [-4.6, 4.2, -1.6], size: [3.2, 0.2, 0.24], color: c.base })
  const camera = kit.group({ at: [-2.85, 4.05, -1.35], turn: [-0.32, 0, 0] })
  const cameraBody = kit.block({ parent: camera, size: [1.1, 0.6, 0.7], color: c.metal })
  const lens = kit.block({ parent: camera, at: [0, -0.4, 0], size: [0.44, 0.26, 0.44], round: true, color: c.deep })
  const cameraLabel = kit.label({ at: [-3.55, 4.1, -1], anchor: 'right', size: 's', text: t('camera', 'caméra') })
  const beam = kit.custom(
    new Mesh(new ConeGeometry(2.6, 3.7, 4, 1, true).rotateY(Math.PI / 4), new MeshStandardMaterial({ color: c.memory, side: DoubleSide })),
    { at: [-2.85, 1.86, -0.62] },
  )

  // Two links of equal length. The elbow follows from the position of the gripper.
  const SHOULDER = [1.55, 1.05]
  const LINK = 3
  const foot = kit.block({ at: [1.55, 0.3, 0], size: [1.4, 0.6, 1.4], round: true, color: c.base })
  const pillar = kit.block({ at: [1.55, 0.8, 0], size: [0.8, 0.8, 0.6], color: c.base })
  const links = [0.52, 0.42].map((w) => kit.block({ size: [LINK, w, w], color: c.metal, radius: 0.16 }))
  const joints = [0.92, 0.76, 0.6].map((w) => kit.block({ size: [w, w * 0.86, w], round: true, color: c.base, turn: [Math.PI / 2, 0, 0] }))
  const hand = kit.group({})
  kit.block({ parent: hand, at: [0, -0.36, 0], size: [1.4, 0.2, 0.5], color: c.metal })
  const fingers = [-1, 1].map(() => kit.block({ parent: hand, size: [0.15, 0.78, 0.42], color: c.metal }))
  const arm = [foot, pillar, links, joints, hand]
  function pose(x, y, closed) {
    const dx = x - SHOULDER[0]
    const dy = y - SHOULDER[1]
    const d = Math.hypot(dx, dy)
    const h = Math.sqrt(Math.max(0, LINK * LINK - (d * d) / 4))
    const elbow = [(x + SHOULDER[0]) / 2 + (dy / d) * h, (y + SHOULDER[1]) / 2 - (dx / d) * h]
    const points = [SHOULDER, elbow, [x, y]]
    joints.forEach((joint, i) => joint.place(points[i][0], points[i][1], 0))
    links.forEach((link, i) => {
      const [a, b] = [points[i], points[i + 1]]
      link.place((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0).turn(0, 0, Math.atan2(b[1] - a[1], b[0] - a[0]))
    })
    hand.place(x, y, 0)
    fingers.forEach((finger, i) => finger.place((i ? 1 : -1) * mix(0.64, 0.49, closed), -0.8, 0))
  }

  // ---- What the robot knows: its last photo, then two computers ----
  const print = (options, w) => {
    const group = kit.group(options)
    const h = w * 0.62
    const frame = kit.block({ parent: group, size: [w, h, 0.14], color: '#dbe7ee' })
    kit.block({ parent: group, at: [0, 0, 0.05], size: [w * 0.9, h * 0.86, 0.1], color: c.deep })
    kit.block({ parent: group, at: [0, -h * 0.26, 0.09], size: [w * 0.8, h * 0.08, 0.08], color: c.base })
    const cubes = [-1, 1].map((side) =>
      kit.block({ parent: group, at: [side * w * 0.22, -h * 0.22 + w * 0.12, 0.12], size: [w * 0.24, w * 0.24, 0.1], color: c.memory, radius: 0.03 }),
    )
    return { group, frame, cubes, show: (right) => cubes.forEach((item, i) => item.fade(i ? right : 1 - right)) }
  }
  const photo = print({ at: [5, 3.05, -1.2] }, 3.2)
  kit.block({ at: [5, 1, -1.35], size: [0.3, 2.1, 0.16], color: c.base })
  const photoLabel = kit.label({ at: [5, 4.15, -1.1], anchor: 'bottom', size: 's', text: t('last photo', 'dernière photo') })
  const box = [[0, -0.5, 0], [0.5, -0.5, 0], [0.5, 0.5, 0], [-0.5, 0.5, 0], [-0.5, -0.5, 0], [0, -0.5, 0]]
  const found = kit.path(box, { parent: photo.group, at: [0, 0, 0.24], color: c.value, width: 0.035 })
  const policy = kit.block({ at: [6.3, 0.65, -0.2], size: [2, 1.2, 0.9], color: c.weight, face: 'front', text: t('policy', 'politique'), textSize: 0.44 })
  const controller = kit.block({ at: [3.72, 0.65, -0.2], size: [2.26, 1.2, 0.9], color: c.compute, face: 'front', text: t('controller', 'contrôleur'), textSize: 0.42 })
  const wire = (points) => kit.path(points, { color: c.muted, width: 0.035, arrow: true, beads: 3 })
  const wires = [
    wire([[-2.2, 4.2, -1.5], [2.5, 4.2, -1.5], [2.5, 3.05, -1.2], [3.3, 3.05, -1.2]]),
    wire([[6.25, 2.05, -0.6], [6.25, 1.35, -0.3]]),
    wire([[5.28, 0.65, 0], [4.94, 0.65, 0]]),
    wire([[2.6, 0.65, 0], [2.24, 0.65, 0]]),
    wire([[-2.85, 1.1, -1.2], [-2.85, 3.35, -1.2]]),
  ]
  const order = kit.token({ at: [0, 0, 0], text: t('target', 'cible'), size: 's' })
  const empty = kit.label({ at: [LEFT, 0.05, 1.25], text: t('nothing here', 'rien ici'), color: c.alert, size: 's' })

  // ---- The front of the bench is a timeline ----
  const U = 12.2 / SPAN
  const X = (ms) => -5.05 + ms * U
  const Z = 1.6
  const panel = kit.wall({ w: 15.5, h: 4.82, z: Z, at: [-0.3, -2.73] })
  const rows = { said: -0.86, event: -1.48, photo: -1.92, job: -2.46, command: -3.16, tick: -3.9, axis: -4.44 }
  const name = (y, color, text) => kit.label({ at: [X(0) - 0.55, y, Z + 0.1], anchor: 'right', style: 'plain', size: 's', color, text })
  const names = [
    name(-2.16, c.weight, t('policy', 'politique')),
    name(rows.command + 0.06, c.value, t('commands', 'commandes')),
    name(rows.tick - 0.08, c.compute, t('controller', 'contrôleur')),
  ]
  const cards = Array.from({ length: 4 }, () => print({ at: [0, rows.photo, Z + 0.1] }, 0.95))
  const jobs = Array.from({ length: 4 }, () =>
    kit.block({ at: [0, rows.job, Z + 0.12], size: [compute * U, 0.4, 0.24], color: c.weight }),
  )
  const lengths = jobs.map(() => kit.label({ at: [0, rows.job, Z + 0.3], style: 'plain', size: 's', text: '35 ms' }))
  const waiting = kit.block({ at: [0, rows.job, Z + 0.08], size: [1, 0.4, 0.16], color: c.alert })
  const commands = Array.from({ length: 4 }, () =>
    Array.from({ length: 8 }, (_, i) =>
      kit.block({ at: [0, rows.command, Z + 0.17], size: [20 * U - 0.08, 0.6, 0.34], color: c.value, face: 'front', text: String(i + 1), textSize: 0.42 }),
    ),
  )
  const slow = kit.cells({ at: [X(SPAN / 2 - 1), rows.tick, Z + 0.1], cols: 100, rows: 1, size: [0.066, 0.42, 0.2], gap: 2 * U - 0.066, color: c.base, radius: 0.01 })
  const fast = kit.cells({ at: [X(SPAN / 2 - 0.5), rows.tick, Z + 0.1], cols: 200, rows: 1, size: [0.036, 0.42, 0.2], gap: U - 0.036, color: c.base, radius: 0.01 })
  const late = kit.block({ at: [0, rows.event, Z + 0.08], size: [1, 0.16, 0.16], color: c.alert })
  const lateLabel = kit.label({ at: [X(SLIDE) + 0.1, rows.said, Z + 0.15], anchor: 'left', text: t('136 − 40 = 96 ms late', '136 − 40 = 96 ms de retard'), color: c.alert, size: 's' })
  const slid = kit.label({ at: [X(SLIDE) - 0.1, rows.said, Z + 0.15], anchor: 'right', size: 's', color: c.alert, text: t('cube slides at 40 ms', 'le cube glisse à 40 ms') })
  const head = kit.block({ at: [0, -2.66, Z + 0.4], size: [0.05, 3.34, 0.05], color: c.text })
  const now = kit.token({ at: [0, rows.axis, Z + 0.4], text: '36 ms' })
  const axis = Array.from({ length: 5 }, () => kit.label({ at: [0, rows.axis, Z + 0.2], style: 'plain', text: '136', color: c.text }))
  const reaction = kit.token({ at: [X(136), rows.axis, Z + 0.4], text: '136 ms' })
  const between = kit.path([[X(0), -2.38, Z + 0.12], [X(100), -2.38, Z + 0.12]], { color: c.weight, width: 0.03 })
  const gap = kit.label({ at: [X(50), -2.9, Z + 0.3], text: `${n(1000)} ÷ 10 Hz = 100 ms`, color: c.weight })
  const fifty = kit.label({ at: [X(108), rows.job + 0.1, Z + 0.3], anchor: 'left', text: `${n(1000)} ÷ 500 Hz = 2 ms\n50 × 2 ms = 100 ms`, color: c.compute })
  const push = kit.path([[-4.3, 1.75, 0.3], [-2.75, 1.75, 0.3]], { color: c.alert, width: 0.09, arrow: true })
  const chunk = kit.label({ at: [X(116), rows.job + 0.12, Z + 0.4], text: '8 × 20 = 160 ms', color: c.value })
  const brace = kit.block({ at: [X(116), rows.command + 0.42, Z + 0.1], size: [160 * U - 0.1, 0.06, 0.1], color: c.value })

  // A block that spans two moments.
  const span = (block, from, to) => {
    block.object.position.x = (X(from) + X(to)) / 2
    block.object.scale.x = Math.max(0.001, (X(to) - X(from)) / block.dimensions[0])
    return block
  }

  const cell = { on: [mats, camera, cameraLabel, photo.group, photoLabel, policy, controller, targetLabel], yaw: -11, pitch: 21, pad: 0.03 }
  const all = { on: [panel, camera, cameraLabel, photo.group, photoLabel, names], yaw: -3, pitch: 13, pad: 0.02 }

  const explain = (cause) => {
    const { react, aware } = plan()
    const at = n(react)
    const skipped = period === 50 && compute === 60 && (cause === 'photo' || cause === 'compute')
    const usual = react === 136
    const result = t(
      `The arm corrects at ${at} ms${usual ? '' : ' instead of 136 ms'}.`,
      `Le bras se corrige à ${at} ms${usual ? '' : ' au lieu de 136 ms'}.`,
    )
    kit.say(
      skipped
        ? t(
            `Computing takes 60 ms, but a photo comes every 50 ms. The photo at 50 ms is skipped. ${result}`,
            `Le calcul dure 60 ms, mais une photo arrive toutes les 50 ms. Celle de 50 ms est ignorée. ${result}`,
          )
        : cause === 'photo'
          ? t(`The first photo that shows the slide comes at ${aware.shot} ms. ${result}`, `La première photo qui montre la glissade arrive à ${aware.shot} ms. ${result}`)
          : cause === 'tick'
            ? tick === 1
              ? t(
                  `The controller reads twice as often, but only a photo can show the slide. ${result}`,
                  `Le contrôleur lit deux fois plus souvent, mais seule une photo montre la glissade. ${result}`,
                )
              : t(`The controller reads every 2 ms again. ${result}`, `Le contrôleur lit de nouveau toutes les 2 ms. ${result}`)
            : cause === 'compute'
              ? t(`The answer comes ${compute} ms after the photo. ${result}`, `La réponse arrive ${compute} ms après la photo. ${result}`)
              : whole
                ? t(`The new block waits until the eight commands are done. ${result}`, `Le nouveau bloc attend la fin des huit commandes. ${result}`)
                : t(`The new block replaces the rest of the old one. ${result}`, `Le nouveau bloc remplace la fin de l’ancien. ${result}`),
    )
  }
  const button = (label, on, change, cause) => ({
    label,
    on,
    run() {
      change()
      kit.play(2, 3)
      explain(cause)
    },
  })

  return {
    steps: [
      {
        title: t('Act, measure, correct', 'Agir, mesurer, corriger'),
        beats: [
          {
            shot: cell,
            say: t(
              'The robot sees the table only through its **camera**. Right after this photo, the cube slides.',
              'Le robot ne voit la table que par sa **caméra**. Juste après cette photo, le cube glisse.',
            ),
          },
          {
            say: t(
              '**Perception** finds the cube in the photo. The **policy**, a learned model, picks the action: go to that spot.',
              'La **perception** repère le cube sur la photo. La **politique**, un modèle appris, choisit l’action : aller à cet endroit.',
            ),
          },
          {
            say: t(
              'The photo is older than the slide. With no new measurement, the gripper closes on **thin air**.',
              'La photo est plus vieille que la glissade. Sans nouvelle mesure, la pince se ferme **dans le vide**.',
            ),
          },
          {
            say: t(
              'A new photo shows the cube and corrects the target. Act, measure, correct: this is a **closed loop**.',
              'Une nouvelle photo montre le cube et corrige la cible. Agir, mesurer, corriger : c’est une **boucle fermée**.',
            ),
          },
        ],
      },
      {
        title: t('A slow clock and a fast clock', 'Une horloge lente, une horloge rapide'),
        beats: [
          {
            shot: all,
            say: t(
              'The policy is slow. At **10 Hz** it decides ten times per second, so it needs a photo every **100 ms**.',
              'La politique est lente. À **10 Hz**, elle décide dix fois par seconde : une photo toutes les **100 ms**.',
            ),
          },
          {
            say: t(
              'The **local controller** is fast. At **500 Hz** it checks the gripper every **2 ms**, so 50 times between two photos.',
              'Le **contrôleur local** est rapide. À **500 Hz**, il vérifie la pince toutes les **2 ms**, soit 50 fois entre deux photos.',
            ),
          },
          {
            say: t(
              'Someone pushes the gripper. The controller feels it in the joints and brings it back **without any photo**.',
              'On pousse la pince. Le contrôleur le mesure dans les articulations et la ramène, **sans attendre de photo**.',
            ),
          },
          {
            say: t(
              'Now the cube slides. The joints have not moved, so the controller notices nothing. Only the **next photo** shows it.',
              'Le cube glisse. Les articulations n’ont pas bougé : le contrôleur ne remarque rien. Seule la **prochaine photo** le montre.',
            ),
          },
        ],
      },
      {
        title: t('Plan several commands ahead', 'Préparer plusieurs commandes d’avance'),
        beats: [
          {
            shot: all,
            say: t(
              'A photo at 0 ms, then 35 ms of computation. The controller reads every 2 ms, so it gets the target at **36 ms**.',
              'Une photo à 0 ms, puis 35 ms de calcul. Le contrôleur lit toutes les 2 ms : il prend la cible à **36 ms**.',
            ),
          },
          {
            say: t(
              'One computation can deliver eight commands of 20 ms: **160 ms** of movement. This is **action chunking**.',
              'Un seul calcul peut livrer huit commandes de 20 ms, soit **160 ms** de mouvement. C’est l’**action chunking**.',
            ),
          },
          {
            say: t(
              'At 40 ms the cube slides. The commands still aim at the old spot. The camera only sees it at **100 ms**.',
              'À 40 ms, le cube glisse. Les commandes visent encore l’ancien endroit. La caméra ne le voit qu’à **100 ms**.',
            ),
          },
          {
            say: t(
              'Again 35 ms of computation. At **136 ms** a new block replaces the last three commands. The arm is 96 ms late.',
              'Encore 35 ms de calcul. À **136 ms**, un nouveau bloc remplace les trois dernières commandes. Le bras a 96 ms de retard.',
            ),
          },
        ],
      },
    ],
    explore: [2, 3, 1],
    hint: t(
      'You want the arm to correct sooner. Which change helps most: more photos, or a faster controller? Predict, then try.',
      'Tu veux que le bras se corrige plus tôt. Vaut-il mieux plus de photos ou un contrôleur plus rapide ? Prédis, puis essaie.',
    ),
    buttons: [
      button(t('A photo every 50 ms', 'Une photo toutes les 50 ms'), () => period === 50, () => (period = 150 - period), 'photo'),
      button(t('Controller twice as fast', 'Contrôleur deux fois plus rapide'), () => tick === 1, () => (tick = 3 - tick), 'tick'),
      button(t('Computation takes 60 ms', 'Calcul de 60 ms'), () => compute === 60, () => (compute = 95 - compute), 'compute'),
      button(t('Run all eight commands', 'Jouer les huit commandes'), () => whole, () => (whole = !whole), 'whole'),
    ],
    reset() {
      period = 100
      compute = 35
      tick = 2
      whole = false
    },
    update(k) {
      const { jobs: work, first, aware, react } = plan()
      const last = k.step === 2
      // Time on the bench during the last step.
      const ms = !last ? 0 : k.beat === 0 ? first * k.raw(2, 0, 0.22, 0.7) : k.beat === 1 ? first : k.beat === 2 ? mix(first, aware.shot, k.raw(2, 2, 0.12, 0.86)) : mix(aware.shot, SPAN, k.raw(2, 3, 0.1, 0.88))
      const after = (from, length) => ease(clamp((ms - from) / length))

      // The cube slides once per step.
      const right = last ? after(SLIDE, 8) : k.step === 1 ? 1 - k(1, 3, 0.2, 0.42) : k(0, 0, 0.5, 0.75)
      const lifted = k(0, 3, 0.84, 0.96) * (1 - k(1, 0, 0, 0.12))
      cube.place(mix(LEFT, RIGHT, right), 0.46 + 0.6 * lifted, 0)

      // The gripper goes where the last photo said.
      const down = k(0, 2, 0.2, 0.42) * (1 - k(0, 3, 0, 0.14)) + (k(0, 3, 0.64, 0.75) - lifted * 0.55) * (1 - k(1, 0, 0.16, 0.3))
      const close = k(0, 2, 0.48, 0.6) * (1 - k(0, 3, 0, 0.06)) + k(0, 3, 0.75, 0.82) * (1 - k(1, 0, 0.12, 0.17))
      const hops = [1, 0.55, 0.3, 0.16, 0.08, 0.03, 0]
      const u = 6 * k.raw(1, 2, 0.42, 0.84)
      const hop = Math.min(5, Math.floor(u))
      const pushed = k(1, 2, 0.2, 0.32) * mix(hops[hop], hops[hop + 1], ease(clamp((u - hop) / 0.5)))
      const settled = last ? after(react + 50, 12) : 0
      const x = last
        ? mix(mix(RIGHT, LEFT, after(first, 60)), RIGHT, after(react, 50))
        : k.step === 1
          ? RIGHT + 1.05 * pushed
          : mix(mix(mix(LEFT, RIGHT, 0.5), LEFT, k(0, 1, 0.76, 0.94)), RIGHT, k(0, 3, 0.44, 0.62))
      pose(x, mix(HOVER, GRAB, last ? settled : down), last ? settled : close)
      const missed = k(0, 2, 0.6, 0.7) * (1 - k(0, 3, 0, 0.06))
      empty.fade(missed)
      fingers.forEach((finger) => finger.tone(c.alert, k(0, 2, 0.56, 0.64) * (1 - k(0, 3, 0, 0.08))))

      // Photos. Each one flashes, then replaces the previous picture.
      const flash = (at) => clamp(1 - Math.abs(ms - at - 3) / 5)
      const snap = last
        ? Math.max(bump(k.raw(2, 0, 0.06, 0.24), 0.3), k.since(2, 2) ? Math.max(...work.map((job) => (job.shot ? flash(job.shot) : 0)), k.on(2, 3) ? bump(k.raw(2, 3, 0, 0.14), 0.3) : 0) : 0)
        : Math.max(bump(k.raw(0, 0, 0.12, 0.42), 0.3), bump(k.raw(0, 3, 0.12, 0.32), 0.3), bump(k.raw(1, 3, 0.64, 0.88), 0.3))
      beam.fade(0.26 * snap)
      lens.tone(c.memory, snap).glow(snap)
      cameraBody.glow(0.6 * snap)
      photo.frame.glow(snap)
      const seen = last ? (k.beat > 1 ? after(aware.shot, 3) : 0) : k.step === 1 ? 1 - k(1, 3, 0.74, 0.78) : k(0, 3, 0.22, 0.27)
      const shown = k.step === 2 && k.on(2, 3) ? Math.max(seen, k(2, 3, 0.04, 0.09)) : seen
      photo.show(shown)
      const spot = k(0, 1, 0.14, 0.3)
      found.place((shown > 0.5 ? 1 : -1) * 3.2 * 0.22, -3.2 * 0.62 * 0.22 + 3.2 * 0.12, 0.24).draw(spot).fade(spot * Math.abs(2 * shown - 1))

      // The target follows the photo, never the cube itself.
      const aimed = last ? mix(1 - k(2, 0, 0.72, 0.86), 1, after(react, 4)) : k.step === 1 ? 1 : k(0, 3, 0.32, 0.44)
      const aimX = mix(LEFT, RIGHT, aimed)
      const known = k(0, 1, 0.7, 0.78)
      target.move(aimX, 0, 0).fade(known)
      ghost.fade(0.34 * clamp(Math.abs(aimX - mix(LEFT, RIGHT, right)) / 0.7) * (1 - k(0, 2, 0.44, 0.56) * (1 - k(0, 3, 0, 0.06))))
      targetLabel.place(aimX, 0.05, 1.25).fade(known * (1 - missed))
      const stops = [[5, 2.35, 0], [6.25, 1.55, 0.3], [3.75, 1.55, 0.3], [LEFT, 0.7, 0.8]]
      const legs = [k(0, 1, 0.32, 0.42), k(0, 1, 0.48, 0.57), k(0, 1, 0.6, 0.74)]
      order
        .place(...[0, 1, 2].map((axisIndex) => legs.reduce((at, leg, i) => mix(at, stops[i + 1][axisIndex], leg), stops[0][axisIndex])))
        .fade(k(0, 1, 0.28, 0.33) * (1 - k(0, 1, 0.73, 0.77)))
      const thinking = last ? Math.max(...work.map((job) => (ms > job.shot && ms < job.ready ? 1 : 0))) : bump(k.raw(0, 1, 0.38, 0.52), 0.3)
      policy.glow(thinking)
      const loop = k(0, 3, 0.1, 0.22) * (1 - k(1, 0, 0, 0.15))
      wires.forEach((path, i) => path.tone(c.value, loop).flow(k.raw(0, 3) * 3, loop).fade(i === 4 ? loop : 1))

      // ---- Timeline ----
      const awake = k(1, 0, 0.1, 0.25)
      const clear = last ? k(2, 0, 0, 0.1) : 0
      names[0].fade(awake)
      names[2].fade(k(1, 1, 0.05, 0.15))
      names[1].fade(k(2, 1, 0.05, 0.15))

      // Policy row. Photos, then the computation each one starts.
      cards.forEach((card, i) => {
        const at = i * (last ? period : 100)
        const used = !last || work.some((job) => job.shot === at)
        const visible = at < SPAN ? (last ? (i ? after(at - 1, 3) : k(2, 0, 0.12, 0.2)) : i < 2 ? k(1, 0, 0.2 + 0.3 * i, 0.32 + 0.3 * i) : 0) : 0
        // The cards of the previous step leave before the clock starts again.
        const old = last && clear < 1
        card.group.place(X(old ? i * 100 : at), rows.photo, Z + 0.1).fade(old ? (i < 2 ? 1 - clear : 0) : visible).dim(used || old ? 0 : 0.7)
        card.show(old ? 1 - i : last ? (at > SLIDE ? 1 : 0) : i ? 1 - k(1, 3, 0.74, 0.78) : 1)
        card.frame.glow(last ? 0 : i ? bump(k.raw(1, 3, 0.7, 0.98), 0.3) : 0)
      })
      jobs.forEach((bar, i) => {
        const job = work[i]
        const done = last && job ? clamp((ms - job.shot) / compute) : 0
        bar.fade(done > 0.01 ? 1 : 0)
        if (job) span(bar, job.shot, job.shot + Math.max(0.5, compute * done))
        lengths[i].write(`${compute} ms`).place(X((job?.shot ?? 0) + compute / 2), rows.job, Z + 0.3).fade((done - 0.75) * 5)
      })
      const held = whole ? work.filter((job) => job.read <= react).pop() : null
      waiting.fade(held && ms > held.ready ? 1 : 0)
      if (held) span(waiting, held.ready, Math.max(held.ready + 0.5, Math.min(ms, react)))

      // Command row. A new block takes the place of what was left of the old one.
      const starts = whole ? [first, react] : work.map((job) => job.read)
      commands.forEach((row, b) =>
        row.forEach((item, i) => {
          const from = starts[b] === undefined ? SPAN : starts[b] + 20 * i
          if (!last || from >= SPAN - 4) return item.fade(0)
          const land = b ? after(starts[b] - 1, 10) : stagger(k(2, 1, 0.18, 0.72), i, 8, 0.6)
          const next = starts[b + 1] ?? Infinity
          const swap = after(next - 1, 7)
          const cut = next > from && next < from + 20 ? mix(from + 20, next, swap) : from + 20
          const end = Math.min(cut, SPAN)
          const gone = from >= next ? swap : 0
          span(item, from + 0.6, Math.max(from + 0.7, end - 0.6))
          const place = item.object.position
          item.place(mix(6.25, place.x, land), mix(0.4, rows.command, land), mix(0.8, Z + 0.17, clamp(land * 4)) + 0.6 * Math.sin(Math.PI * clamp(land)) - 0.3 * gone)
          item.fade(clamp(land * 6) * (1 - gone)).write(end - from > 15 ? String(i + 1) : '')
          item.tone(c.base, ms > from + 1 ? 0 : 0.5).glow(ms > from && ms < end ? 0.7 : 0)
        }),
      )

      // Controller row. One tick per reading.
      const count = k(1, 1, 0.2, 0.75) * 50
      const wave = k.on(1, 2) ? 14 + u * 2 : k.on(1, 3) ? 26 + 24 * k.raw(1, 3, 0.15, 0.66) : -9
      const future = last ? clear : 0
      const ticks = (cells, step) => {
        for (let i = 0; i < cells.count; i++) {
          const lit = last ? (clear < 1 ? (i * step < 100 ? 1 - clear : 0) : i * step <= ms ? 1 : 0) : i < count ? 1 : 0
          const active = last ? clamp(1 - (ms - i * step) / 5) * lit : clamp(1.3 - Math.abs(i - wave) / 1.6)
          cells.set(i, { color: active > 0.3 && !last ? c.text : c.compute, amount: lit, stretch: 0.6 + 0.4 * lit + (last ? 0.5 : 0.9) * active, scale: i * step < 100 ? 1 : future })
        }
      }
      const present = last ? 1 : k(1, 1, 0.08, 0.2)
      ticks(slow, 2)
      ticks(fast, 1)
      slow.fade(tick === 2 ? present : 0)
      fast.fade(tick === 1 ? present : 0)
      between.draw(k(1, 0, 0.5, 0.72)).fade(k(1, 0, 0.5, 0.52) * (1 - clear))
      gap.fade(k(1, 0, 0.62, 0.74) * (1 - clear))
      fifty.fade(k(1, 1, 0.6, 0.75) * (1 - clear))
      const sensing = Math.max(bump(k.raw(1, 1, 0.15, 0.95), 0.2) * 0.6, bump(k.raw(1, 2, 0.24, 0.92), 0.2))
      joints.forEach((joint) => joint.tone(c.compute, sensing).glow(0.5 * sensing))
      push.fade(bump(k.raw(1, 2, 0.06, 0.56), 0.14)).move(0.9 * k(1, 2, 0.2, 0.32), 0, 0)
      controller.glow(last ? 0 : Math.max(bump(k.raw(1, 1), 0.2) * 0.6, bump(k.raw(1, 2, 0.35, 0.95), 0.2)))

      // Time marks and the delay between the slide and the correction.
      const running = last ? k(2, 0, 0.12, 0.2) * (1 - k(2, 3, 0.88, 0.93)) : 0
      const rest = k(2, 3, 0.94, 0.99)
      span(head, ms - 0.4, ms + 0.4).fade(running)
      now.place(X(ms), rows.axis, Z + 0.4).write(`${Math.round(ms)} ms`).fade(running)
      const marks = [0, first, aware.shot, whole ? aware.read : null, react]
      axis.forEach((label, i) => {
        const at = last ? marks[i] : [0, 100][i]
        if (at === undefined || at === null || i === 4) return label.fade(0)
        label.write(last ? n(at) : `${at} ms`).place(X(at), rows.axis, Z + 0.2)
        if (last && clear < 1) return label.write(i ? '100 ms' : '0 ms').place(X(i ? 100 : 0), rows.axis, Z + 0.2).fade(i < 2 ? 1 - clear : 0)
        // Two marks this close would touch on a phone. The photo time matters more than the first answer.
        const crowded = last && i === 1 && Math.abs(aware.shot - first) < 20
        label.fade(crowded ? 0 : last ? Math.max(rest, clamp((ms - at - 22) / 4)) : k(1, 0, 0.25 + 0.3 * i, 0.4 + 0.3 * i))
      })
      reaction
        .write(`${n(react)} ms${react > SPAN ? ' →' : ''}`)
        .place(X(Math.min(react, SPAN - 5)), rows.axis, Z + 0.4)
        .fade(last ? Math.max(rest, clamp((ms - react - 28) / 4)) : 0)
      const delay = last ? k.since(2, 2) && ms > SLIDE : false
      late.fade(delay ? 1 : 0)
      span(late, SLIDE, Math.max(SLIDE + 0.5, Math.min(ms, react, SPAN)))
      slid.fade(delay ? 1 : 0)
      lateLabel
        .write(`${n(react)} − ${SLIDE} = ${n(react - SLIDE)} ms ${t('late', 'de retard')}`)
        .fade(last ? k(2, 3, 0.8, 0.9) : 0)
      const total = last ? k(2, 1, 0.72, 0.84) * (1 - k(2, 2, 0.02, 0.12)) : 0
      chunk.fade(total)
      brace.fade(total)

      // Light what the sentence talks about.
      const world = [table, panel, mats, names]
      const time = [cards.map((card) => card.group), jobs, lengths, waiting, commands, slow, fast, head, now, axis, reaction, late, lateLabel, slid, chunk, brace, between, gap, fifty]
      const goal = [cube, target, targetLabel]
      const spotlight = (step, beat, ...keep) => {
        if (k.on(step, beat)) kit.focus(0.6 * bump(k.raw(step, beat), 0.1), world, keep)
      }
      spotlight(0, 2, arm, goal, empty, photo.group, photoLabel)
      spotlight(1, 0, time, camera, cameraLabel, beam, photo.group, photoLabel, policy, wires.slice(0, 2))
      spotlight(1, 1, time, arm, controller)
      spotlight(1, 2, time, arm, controller, goal, push)
      spotlight(1, 3, time, arm, goal, controller, camera, cameraLabel, beam, photo.group, photoLabel)
      spotlight(2, 0, time, camera, cameraLabel, beam, photo.group, photoLabel, policy, goal, wires.slice(0, 2))
      spotlight(2, 1, time, policy)
      spotlight(2, 2, time, arm, goal, camera, cameraLabel, beam)
      spotlight(2, 3, time, arm, goal, photo.group, photoLabel, policy)
    },
  }
}

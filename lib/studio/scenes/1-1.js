import { Color, InstancedMesh, Matrix4, MeshStandardMaterial, SphereGeometry } from 'three'

// A lighting desk for one byte: eight switches, and above each one the lamps it controls, from 128 down to 1.
export default function scene(kit) {
  const { t, n: num, colors: c, clamp, mix, stagger, bump } = kit
  // A French line never starts with a colon or a question mark.
  // Without WebGL, faces are sorted by their centre. Only a view from the front, or from above, stays correct.
  const view = (yaw, pitch) => (kit.flat ? { yaw: 0, pitch: 0 } : { yaw, pitch })
  const WEIGHTS = [128, 64, 32, 16, 8, 4, 2, 1]
  const COLUMNS = WEIGHTS.map((_, i) => i)
  const X = COLUMNS.map((i) => (i - 3.5) * 1.3)
  const LETTER_A = 65

  // The learner's byte. One spring per bit, so a switch glides when it is touched.
  let byte = 13
  const bitOf = (value, i) => (value & WEIGHTS[i] ? 1 : 0)
  const own = COLUMNS.map((i) => kit.smooth(bitOf(byte, i)))
  const setByte = (value, move = 'to') => {
    byte = value
    own.forEach((spring, i) => spring[move](bitOf(value, i)))
  }
  const terms = (value) => WEIGHTS.filter((w) => value & w).join(' + ') || '0'
  const lamps = (v) => `${num(v)} ${t(v === 1 ? 'lamp' : 'lamps', v < 2 ? 'lampe' : 'lampes')}`
  const digits = (value) => value.toString(2).padStart(8, '0')

  // ---- Lamps: every single one is drawn, so a group twice as large looks twice as large --------------------
  const GROUND = 0.9
  const PITCH = [0.15, 0.205]
  const spots = WEIGHTS.flatMap((count, column) =>
    Array.from({ length: count }, (_, j) => {
      const across = Math.min(count, 8)
      return {
        column,
        rank: j / count,
        x: X[column] + ((j % 8) - (across - 1) / 2) * PITCH[0],
        y: GROUND + (Math.floor(j / 8) + 0.5) * PITCH[1],
      }
    }),
  )
  const matrix = new Matrix4()
  const bulbs = (color, z) => {
    const geometry = new SphereGeometry(0.064, 16, 12)
    // Without WebGL the color comes from each lamp, not from the material.
    const material = new MeshStandardMaterial({ color: kit.flat ? '#ffffff' : color, roughness: 0.35 })
    const mesh = new InstancedMesh(geometry, material, spots.length)
    const tint = new Color(kit.flat ? color : '#ffffff')
    spots.forEach((_, i) => mesh.setColorAt(i, tint))
    mesh.frustumCulled = false
    const item = kit.custom(mesh, { pick: 'lamp' })
    item.draw = (size, hero) => {
      spots.forEach((spot, i) => {
        const k = Math.max(size(spot, i), 0.0001)
        const y = spot.column === 7 ? GROUND + (spot.y - GROUND) * hero : spot.y
        matrix.makeScale(k, k, k).setPosition(spot.x, y, z)
        mesh.setMatrixAt(i, matrix)
      })
      mesh.instanceMatrix.needsUpdate = true
      mesh.boundingSphere = null
      return item
    }
    return item
  }
  const boards = WEIGHTS.map((count, i) => {
    const w = Math.min(count, 8) * PITCH[0] + 0.08
    const h = Math.ceil(count / 8) * PITCH[1] + 0.08
    return kit.block({ at: [X[i], GROUND + h / 2 - 0.04, -0.08], size: [w, h, 0.12], color: c.deep, radius: 0.04 })
  })
  const dark = bulbs('#3d5c73', 0.02)
  const lit = bulbs(c.value, 0.04)
  // The very first lamp is drawn larger, with a halo: it is the whole subject of the first picture.
  const HERO = 2.6
  const halo = [0.42, 0.62].map((r) => kit.ball({ at: [X[7], GROUND + 0.1 * HERO, 0], r, color: c.value, shadow: false }))

  // ---- The desk: one module per group, with its switch ------------------------------------------------------
  const desk = kit.group({ at: [0, 0.7, 0.15], turn: [kit.flat ? 0 : -0.5, 0, 0] })
  const plates = X.map((x) => kit.block({ parent: desk, at: [x, -1.06, -0.12], size: [1.27, 2.2, 0.24], color: c.plate, rough: 0.8, radius: 0.05 }))
  const sizes = WEIGHTS.map((w, i) =>
    kit.block({ parent: desk, at: [X[i], -0.32, 0.06], size: [1.1, 0.46, 0.12], color: c.base, face: 'front', text: String(w), textSize: 0.36, pick: i }),
  )
  const tracks = X.map((x, i) =>
    kit.block({ parent: desk, at: [x, -1.34, 0.03], size: [0.86, 1.42, 0.06], color: c.deep, face: 'front', pick: i }),
  )
  const knobs = X.map((x, i) =>
    kit.block({ parent: desk, at: [x, -1.67, 0.2], size: [0.72, 0.7, 0.32], color: c.base, face: 'front', text: '0', textSize: 0.52, pick: i }),
  )

  // ---- Two screens reading the same byte ------------------------------------------------------------------
  const left = X[2] - 0.6
  const sumBoard = kit.block({ at: [left + 2.6, 3.12, -0.08], size: [5.2, 2.2, 0.12], color: c.deep })
  const formula = kit.block({ at: [left + 2.6, 3.7, 0.02], size: [5, 0.86, 0.08], color: c.deep, face: 'front', text: '8 + 4 + 1', textSize: 0.62, textColor: c.value })
  const total = kit.block({ at: [left + 2.6, 2.7, 0.02], size: [5, 1.14, 0.08], color: c.deep, face: 'front', text: '= 13', textSize: 1.05, textColor: c.compute })
  const sumName = kit.label({ at: [left + 2.6, 4.3, 0], anchor: 'bottom', size: 's', style: 'plain', text: t('number: add the groups', 'nombre : on additionne') })
  const textX = left + 6.6
  const textBoard = kit.block({ at: [textX, 3.12, -0.08], size: [2.3, 2.2, 0.12], color: c.deep })
  const glyph = kit.block({ at: [textX, 3.12, 0.02], size: [2.1, 2, 0.08], color: c.deep, face: 'front', text: 'A', textSize: 1.6, textColor: c.compute })
  const textName = kit.label({ at: [textX, 4.3, 0], anchor: 'bottom', size: 's', style: 'plain', text: t('text: UTF-8', 'texte : UTF-8') })

  const doubles = [6, 5, 4].map((i) =>
    kit.path([[X[i + 1], 1.3, 0.1], [(X[i] + X[i + 1]) / 2, 1.75, 0.1], [X[i], 1.3, 0.1]], { color: c.value, width: 0.022, arrow: true, smooth: true }),
  )
  const doubleNames = [6, 5, 4].map((i) =>
    kit.label({ at: [(X[i] + X[i + 1]) / 2, 1.86, 0.1], anchor: 'bottom', size: 'm', color: c.value, text: '× 2' }),
  )
  const carried = COLUMNS.map((i) => kit.token({ at: [X[i], 0.8, 0.8], text: String(WEIGHTS[i]), size: 'l' }))
  const copy = kit.token({ at: [0, 0, 1.4], text: digits(LETTER_A), size: 'l' })

  const first = { on: [[X[7] - 1, kit.flat ? -1.6 : -1.15, 0, X[7] + 1, 1.7, 0.9]], ...view(-10, 14) }
  const near = { on: [boards.slice(4), sizes.slice(4), tracks.slice(4), doubleNames], ...view(-10, 16) }
  const whole = { on: [boards, plates, sumBoard, textBoard, sumName, textName], ...view(-6, 12), pad: 0.03 }

  // UTF-8 never uses 192, 193 and 245 to 255. The other bytes above 127 belong to longer characters.
  const banned = (value) => value === 192 || value === 193 || value > 244
  // What a text program shows for this byte alone, and the sentence that says it.
  const decode = (value) => {
    if (banned(value)) return [t('not\nused', 'pas\nutilisé'), t('UTF-8 never uses this byte.', 'UTF-8 n’utilise jamais cet octet.')]
    if (value > 127)
      return [
        t('not\ncomplete', 'pas\ncomplet'),
        t('One byte above 127 is only a part of a UTF-8 character.', 'Au-dessus de 127, un octet seul n’est qu’un morceau de caractère en UTF-8.'),
      ]
    if (value < 32 || value === 127)
      return [t('no\nletter', 'pas de\nlettre'), t('In UTF-8 it is a control code, not a letter.', 'En UTF-8, c’est un code de contrôle, pas une lettre.')]
    if (value === 32) return [t('space', 'espace'), t('In UTF-8 it is a space.', 'En UTF-8, c’est un espace.')]
    const char = String.fromCharCode(value)
    return [char, t(`In UTF-8 it is “${char}”.`, `En UTF-8, c’est « ${char} ».`)]
  }
  const describe = (value) =>
    value ? `${terms(value)} = ${value}. ${decode(value)[1]}` : t('Every group is off, so the byte is worth 0.', 'Tous les groupes sont éteints : l’octet vaut 0.')
  const change = (value, message) => {
    setByte(value)
    kit.goto(2, 2)
    kit.say(message ?? describe(value))
  }
  // What the switches show right now. Only used to know which switch a click flips.
  let shown = byte

  return {
    steps: [
      {
        title: t('One switch, one group of lamps', 'Un interrupteur, un groupe de lampes'),
        beats: [
          {
            shot: first,
            say: t(
              'This switch controls one lamp. **0** is off, **1** is on. This choice between two states is a **bit**.',
              'Cet interrupteur commande une lampe. **0** : éteinte. **1** : allumée. Ce choix entre deux états est un **bit**.',
            ),
          },
          {
            shot: near,
            say: t(
              'Moving left, the groups hold 2, 4, then 8 lamps. Each group is **twice as large** as the previous one.',
              'Vers la gauche, les groupes ont 2, 4, puis 8 lampes. Chaque groupe est **deux fois plus grand** que le précédent.',
            ),
          },
          {
            shot: whole,
            say: t(
              'Keep doubling up to 128. Eight bits side by side make a **byte**. With every switch on, 255 lamps are lit.',
              'On double jusqu’à 128. Huit bits côte à côte forment un **octet**. Tout allumé, il éclaire 255 lampes.',
            ),
          },
        ],
      },
      {
        title: t('From the switches to a number', 'Des interrupteurs au nombre'),
        beats: [
          {
            shot: whole,
            get say() {
              return t(
                `Here is your byte: **${digits(byte)}**. Each 1 lights its whole group. Each 0 keeps its group off.`,
                `Voici ton octet : **${digits(byte)}**. Chaque 1 allume tout son groupe. Chaque 0 laisse le sien éteint.`,
              )
            },
          },
          {
            say: t(
              'Read from right to left. A **1** adds the size of its group to the sum. A **0** adds nothing.',
              'Lis de droite à gauche. Un **1** ajoute la taille de son groupe à la somme. Un **0** n’ajoute rien.',
            ),
          },
          {
            get say() {
              return t(
                `The sum is **${byte}**. Count the lamps that are on: you find ${byte} as well.`,
                `La somme vaut **${byte}**. Compte les lampes allumées : tu en trouves ${byte} aussi.`,
              )
            },
          },
        ],
      },
      {
        title: t('One byte, two readings', 'Un octet, deux lectures'),
        beats: [
          {
            shot: whole,
            say: t(
              'Now only 64 and 1 are on. The byte **01000001** is worth 64 + 1 = **65**.',
              'On allume seulement 64 et 1. L’octet **01000001** vaut 64 + 1 = **65**.',
            ),
          },
          {
            say: t(
              'A text program follows another rule, the **UTF-8** encoding. It reads the same byte as the letter **A**.',
              'Un logiciel de texte suit une autre règle, l’encodage **UTF-8**. Il lit le même octet comme la lettre **A**.',
            ),
          },
          {
            get say() {
              return t(
                `Your byte is back: ${digits(byte)}. Flip a switch, and **both readings** change together.`,
                `Ton octet revient : ${digits(byte)}. Change un interrupteur : **les deux lectures** changent ensemble.`,
              )
            },
          },
        ],
      },
    ],
    explore: [2, 2, 1],
    get hint() {
      return byte === LETTER_A
        ? t(
            'You wrote A. Now make Z, which is 90. Then turn everything on and add 1: what happens?',
            'Tu as écrit A. Fais maintenant Z, qui vaut 90. Puis allume tout et ajoute 1 : que se passe-t-il ?',
          )
        : t(
            'Touch the switches to write 65. First predict which ones must be on 1. Which letter appears?',
            'Touche les interrupteurs pour écrire 65. Prédis d’abord lesquels mettre sur 1. Quelle lettre apparaît ?',
          )
    },
    buttons: [
      { label: t('All off', 'Tout éteindre'), on: () => byte === 0, run: () => change(0) },
      {
        label: t('All on', 'Tout allumer'),
        on: () => byte === 255,
        run: () => change(255, t(`${terms(255)} = 255. No byte can hold more.`, `${terms(255)} = 255. Un octet ne peut pas valoir plus.`)),
      },
      {
        label: t('Add 1', 'Ajouter 1'),
        on: () => false,
        run() {
          if (byte === 255)
            change(0, t('256 would need a ninth switch. The byte falls back to 0.', '256 demanderait un neuvième interrupteur. L’octet retombe à 0.'))
          else change(byte + 1)
        },
      },
      {
        label: t('Shift every bit left', 'Décaler les bits à gauche'),
        on: () => false,
        run() {
          const before = byte
          const after = (before * 2) % 256
          if (!before) return change(0, t('There is no 1 to move. The byte stays at 0.', 'Aucun 1 à déplacer : l’octet reste à 0.'))
          change(
            after,
            before > 127
              ? t(
                  `The leftmost 1 falls out of the byte. ${before} × 2 = ${before * 2} does not fit, so ${after} remains.`,
                  `Le 1 de gauche sort de l’octet. ${before} × 2 = ${before * 2} ne tient pas : il reste ${after}.`,
                )
              : t(
                  `Every 1 moves to a group twice as large, so ${before} becomes ${after}.`,
                  `Chaque 1 passe dans un groupe deux fois plus grand : ${before} devient ${after}.`,
                ),
          )
        },
      },
    ],
    pick(key, cell) {
      const column = key === 'lamp' ? spots[cell]?.column : key
      if (column !== undefined) change(shown ^ WEIGHTS[column])
    },
    edit([value]) {
      change(clamp(Math.round(value) || 0, 0, 255))
    },
    report: () => ({ sample: [byte] }),
    reset() {
      setByte(13, 'set')
    },
    update(k) {
      // When each group enters the picture: 1 is there from the start, then 2, 4, 8, then the four large ones.
      const enter = COLUMNS.map((i) => {
        if (i === 7) return 1
        if (i > 3) return k(0, 1, 0.08 + (6 - i) * 0.28, 0.2 + (6 - i) * 0.28)
        return k(0, 2, 0.16 + (3 - i) * 0.15, 0.26 + (3 - i) * 0.15)
      })
      const shine = COLUMNS.map((i) => {
        if (i === 7) return k(0, 0, 0.4, 0.55)
        if (i > 3) return k(0, 1, 0.22 + (6 - i) * 0.28, 0.32 + (6 - i) * 0.28)
        return k(0, 2, 0.24 + (3 - i) * 0.15, 0.36 + (3 - i) * 0.15)
      })
      // Then the byte of the learner, the letter A, and the byte of the learner again.
      const toOwn = k(1, 0, 0.12, 0.5)
      const toA = k(2, 0, 0.15, 0.6)
      const back = k(2, 2, 0.15, 0.6)
      const level = COLUMNS.map((i) =>
        mix(
          mix(mix(shine[i], own[i].value, stagger(toOwn, i, 8)), bitOf(LETTER_A, i), stagger(toA, i, 8)),
          own[i].value,
          stagger(back, i, 8),
        ),
      )
      const value = level.reduce((sum, v, i) => sum + (v > 0.5 ? WEIGHTS[i] : 0), 0)
      shown = value

      // Reading: one column after the other, from the right.
      const scan = COLUMNS.map((i) => k.raw(1, 1, 0.1 + (7 - i) * 0.1, 0.2 + (7 - i) * 0.1))
      const read = scan.map((s) => (k.step > 1 || s > 0.85 ? 1 : 0))
      const count = k(1, 2, 0.15, 0.8)
      const counting = k.on(1, 2) && count < 1

      const hero = mix(HERO, 1, k(0, 1, 0, 0.12))
      let order = 0
      dark.draw((spot) => enter[spot.column] * (spot.column === 7 ? hero : 1), hero)
      lit.draw((spot) => {
        const on = clamp(level[spot.column] * 1.6 - spot.rank * 0.6)
        // While counting, each lamp swells in turn.
        const turn = on > 0.5 ? order++ : -1
        const pulse = counting && turn >= 0 ? bump(clamp((count * (value + 3) - turn) / 3), 0.5) : 0
        return enter[spot.column] * on * (1.12 + 0.5 * pulse) * (spot.column === 7 ? hero : 1)
      }, hero)
      boards[7].size(hero).move(0, 0.1 * (hero - 1), 0)
      const halos = kit.flat ? 0 : shine[7] * (1 - k(0, 1, 0, 0.12))
      halo.forEach((ball, i) => ball.fade(halos * (i ? 0.12 : 0.2)).glow(1))
      lit.glow(1)

      COLUMNS.forEach((i) => {
        const seen = scan[i] > 0 && scan[i] < 1 ? bump(scan[i], 0.25) : 0
        boards[i].fade(enter[i]).tone(c.value, 0.2 * level[i]).glow(0.4 * level[i])
        tracks[i].fade(enter[i])
        plates[i].fade(enter[i])
        // The unit is spelled out until the learner knows what these numbers count.
        sizes[i].write(k.step || k.beat > 1 ? String(WEIGHTS[i]) : lamps(WEIGHTS[i])).fade(enter[i]).tone(c.value, level[i]).glow(seen).move(0, 0, 0.14 * seen)
        knobs[i]
          .fade(enter[i])
          .move(0, 0.66 * level[i], 0.16 * seen)
          .write(level[i] > 0.5 ? '1' : '0')
          .tone(level[i] > 0.02 ? c.value : c.metal, Math.max(level[i], 0.5 * seen))
          .glow(seen)
        const fly = clamp((scan[i] - 0.15) / 0.7)
        const u = kit.ease(fly)
        const live = k.on(1, 1) && level[i] > 0.5 && fly > 0 && fly < 1
        carried[i].place(mix(X[i], left + 2.6, u), mix(0.7, 3.7, u), mix(0.9, 0.6, u)).fade(live ? 1 : 0)
      })
      const growth = [6, 5, 4].map((_, j) => k(0, 1, 0.06 + j * 0.28, 0.2 + j * 0.28) * (1 - k(0, 2, 0, 0.12)))
      doubles.forEach((path, j) => path.draw(growth[j]).fade(growth[j]))
      doubleNames.forEach((label, j) => label.fade(growth[j]))

      // The number screen. It counts lamps first, then shows the sum term by term.
      const screens = k(0, 2, 0.05, 0.16)
      ;[sumBoard, formula, total, textBoard, glyph].forEach((block) => block.fade(screens))
      const landed = COLUMNS.reduce((sum, i) => sum + (read[i] && level[i] > 0.5 ? WEIGHTS[i] : 0), 0)
      const summing = k.step === 1 && k.beat < 2
      const written = k.on(1, 0) || (k.on(1, 1) && k.k < 0.1)
      if (k.step === 0) formula.write('')
      else if (written) formula.write(toOwn > 0.5 ? digits(value) : '', c.text)
      else formula.write(k.step === 1 ? (landed ? terms(landed) : '') : terms(value))
      // Lamps counted so far: a lamp counts when it swells the most.
      const counted = clamp(Math.floor(count * (value + 3) - 0.5), 0, value)
      if (k.step === 0 || counting) total.write(lamps(counting ? counted : value), c.value)
      else total.write(summing ? '' : `= ${value}`, c.compute)
      total.glow(bump(k.raw(1, 2, 0.7, 1), 0.3))
      sumName.fade(k(1, 1, 0, 0.1))

      // The text screen receives a copy of the same eight digits.
      const carry = k(2, 1, 0.2, 0.55)
      const text = k(2, 1, 0.55, 0.65)
      copy
        .place(mix(0, textX, carry), mix(-0.6, 3.12, carry), mix(1.6, 0.5, carry))
        .fade(k(2, 1, 0.12, 0.2) * (1 - k(2, 1, 0.53, 0.6)))
      const char = decode(value)[0]
      glyph.write(text > 0.5 ? char : '', char.length > 1 ? c.muted : c.compute).glow(bump(k.raw(2, 1, 0.55, 0.95), 0.3))
      textName.fade(k(2, 1, 0.05, 0.2))
    },
  }
}

// The guide of lesson 1-1: 13 lamps fill groups of 8, 4, 2 and 1, then each group becomes one digit.
export default function scene(kit) {
  const { t, colors: c, clamp, mix, stagger, bump } = kit
  // A French line never starts with a colon.
  // Without WebGL, faces are sorted by their centre. Only a view from the front, or from above, stays correct.
  const view = (pitch) => ({ yaw: 0, pitch: kit.flat ? 88 : pitch })
  const SIZES = [8, 4, 2, 1]
  const X = [-3.95, -1.25, 1.35, 3.75]
  const PITCH = 0.92
  const FRONT = 1.75
  const RAIL = -3.15
  const HEIGHT = 0.42

  // How many lamps to sort. The learner can try another number.
  let lamps = 13
  const terms = () => SIZES.filter((size) => lamps & size).join(' + ')
  const digits = () => lamps.toString(2).padStart(4, '0')
  // Lamps still waiting when group i has its turn.
  const waiting = (i) => lamps % (SIZES[i] * 2)

  const rail = kit.block({ at: [0, 0, RAIL], size: [11.2, 0.2, 0.98], color: c.deep })
  const left = kit.label({ at: [0, 0.95, RAIL - 0.4], anchor: 'bottom', size: 'l', color: c.value, text: t('13 lamps', '13 lampes') })
  const groups = SIZES.map((size, i) => {
    const cols = Math.min(size, 2)
    const rows = size / cols
    const [w, d] = [cols * PITCH + 0.26, rows * PITCH + 0.2]
    const at = [X[i], 0, FRONT - d / 2]
    const tray = kit.block({ at, size: [w, 0.24, d], color: c.base })
    const spots = Array.from({ length: size }, (_, j) => [
      at[0] + ((j % cols) - (cols - 1) / 2) * PITCH,
      HEIGHT,
      at[2] + (Math.floor(j / cols) - (rows - 1) / 2) * PITCH,
    ])
    const sockets = spots.map(([x, , z]) => kit.block({ at: [x, kit.flat ? 0.24 : 0.12, z], size: [0.76, 0.05, 0.76], round: true, color: c.deep, shadow: false }))
    const name = kit.block({ at: [X[i], 0, FRONT + 0.42], size: [w, 0.24, 0.66], color: c.base, text: String(size), textSize: 0.52 })
    const digit = kit.block({ at: [X[i], 0.08, FRONT + 1.5], size: [1.16, 0.4, 1.16], color: c.base, text: lamps & size ? '1' : '0', textSize: 0.86 })
    const missing = kit.label({ at: [X[i], 1.5, at[2] - 0.5], anchor: 'bottom', size: 'm', color: c.alert, text: t('1 missing', 'il en manque 1') })
    return { size, tray, spots, sockets, name, digit, missing }
  })
  const balls = Array.from({ length: 15 }, () => kit.ball({ at: [0, HEIGHT, RAIL], r: 0.34, color: c.value }))
  const unlit = Array.from({ length: 15 }, () => kit.ball({ at: [0, HEIGHT, RAIL], r: 0.33, color: '#3d5c73' }))

  const line = { on: [rail, left], ...view(34), pad: 0.03 }
  const sorting = { on: [rail, left, groups.map((g) => [g.tray, g.name])], ...view(52), pad: kit.flat ? 0.05 : 0.02 }
  const all = { on: [rail, left, groups.map((g) => [g.tray, g.name, g.digit])], ...view(54), pad: kit.flat ? 0.05 : 0.02 }

  const turn = (i) => ({
    shot: i ? undefined : sorting,
    get say() {
      const size = SIZES[i]
      const now = waiting(i)
      const after = now - size
      if (!now) return t(`No lamp is left. The group of ${size} stays **empty**.`, `Il ne reste aucune lampe. Le groupe de ${size} reste **vide**.`)
      if (after < 0)
        return t(
          `The group of ${size} needs ${size} lamps. Only ${now} ${now > 1 ? 'are' : 'is'} left: the group stays **empty**.`,
          `Le groupe de ${size} demande ${size} lampes. Il n’en reste ${now > 1 ? `que ${now}` : 'qu’une'} : le groupe reste **vide**.`,
        )
      const rest = after
        ? t(`**${after}** left.`, `Il en reste **${after}**.`)
        : t('Every lamp has its place.', 'Toutes les lampes sont rangées.')
      if (size === 1) return t(`The last lamp fills the group of 1. ${rest}`, `La dernière lampe remplit le groupe de 1. ${rest}`)
      return t(`${size} lamps fill the group of ${size}. ${rest}`, `${size} lampes remplissent le groupe de ${size}. ${rest}`)
    },
  })

  return {
    steps: [
      {
        get title() {
          return t(`${lamps} lamps`, `${lamps} lampes`)
        },
        beats: [
          {
            shot: line,
            get say() {
              return t(
                `We light **${lamps} lamps**. The goal: write this number with zeros and ones only.`,
                `On allume **${lamps} lampes**. Le but : écrire ce nombre avec seulement des 0 et des 1.`,
              )
            },
          },
          {
            shot: sorting,
            say: t(
              'Four groups wait: 8, 4, 2 and 1 places. Each one must end up **full or empty**.',
              'Quatre groupes attendent : 8, 4, 2 et 1 places. Chacun doit finir **plein ou vide**.',
            ),
          },
        ],
      },
      { title: t('Groups', 'Groupes'), beats: SIZES.map((_, i) => turn(i)) },
      {
        title: 'Bits',
        beats: [
          {
            shot: all,
            say: t(
              'A full group is written **1**. An empty group is written **0**: one digit per group, whatever its size.',
              'Un groupe plein s’écrit **1**. Un groupe vide s’écrit **0** : un seul chiffre, quelle que soit sa taille.',
            ),
          },
          {
            get say() {
              if (lamps === 15)
                return t(
                  'The message is **1111**: every group is full. A 16th lamp would need one more group, of **16**.',
                  'Le message est **1111** : tout est plein. Une 16e lampe demanderait un groupe de **16**.',
                )
              return t(
                `The message is **${digits()}**. Read it back: ${terms()} = **${lamps}** lamps.`,
                `Le message est **${digits()}**. Relis-le : ${terms()} = **${lamps}** lampes.`,
              )
            },
          },
        ],
      },
    ],
    explore: [2, 1, 1],
    hint: t(
      'Pick another number of lamps. Predict which groups will be full, then watch the digits.',
      'Choisis un autre nombre de lampes. Prédis quels groupes seront pleins, puis regarde les chiffres.',
    ),
    buttons: [13, 10, 5, 15].map((value) => ({
      label: t(`${value} lamps`, `${value} lampes`),
      on: () => lamps === value,
      run() {
        lamps = value
        kit.play(1)
        kit.say(
          value === 15
            ? t(
                '15 lamps fill every group: 1111. A 16th lamp would need one more group, of 16.',
                '15 lampes remplissent tous les groupes : 1111. Une 16e demanderait un groupe de plus, de 16.',
              )
            : t(`${value} = ${terms()}, written ${digits()}.`, `${value} = ${terms()}, ce qui s’écrit ${digits()}.`),
        )
      },
    })),
    reset() {
      lamps = 13
    },
    update(k) {
      const rise = groups.map((_, i) => k(0, 1, 0.15 + i * 0.14, 0.38 + i * 0.14))
      const placed = groups.map(() => 0)
      const lightUp = k(0, 0, 0.12, 0.8)

      balls.forEach((ball, j) => {
        const seat = (j - (lamps - 1) / 2) * 0.82
        const lit = j < lamps ? stagger(lightUp, j, lamps, 0.3) : 0
        unlit[j].place(seat, HEIGHT, RAIL).fade(j < lamps && lit < 0.98 && k.on(0, 0) ? 1 : 0)
        let [x, y, z] = [seat, HEIGHT, RAIL]
        let taken = 0
        groups.forEach(({ size, spots }, i) => {
          const now = waiting(i)
          const first = lamps - now
          const fits = now >= size
          const count = fits ? size : now
          const rank = j - first
          if (j >= lamps || rank < 0 || rank >= count || !k.since(1, i)) return
          if (fits) {
            const u = stagger(k(1, i, 0.14, 0.74), rank, count, 0.72)
            ;[x, z] = [mix(seat, spots[rank][0], u), mix(RAIL, spots[rank][2], u)]
            y = HEIGHT + 1.5 * 4 * u * (1 - u)
            placed[i] += u > 0.96 ? 1 : 0
            taken = u
          } else {
            // Too few lamps: they hover above the sockets, then go back to the rail.
            const u = k(1, i, 0.14, 0.36) * (1 - k(1, i, 0.64, 0.84))
            ;[x, z] = [mix(seat, spots[rank][0], u), mix(RAIL, spots[rank][2], u)]
            y = HEIGHT + 0.7 * u + 0.8 * 4 * u * (1 - u)
          }
        })
        const pulse = taken ? bump(k.raw(2, 1, 0.12, 0.8), 0.3) * 0.12 : 0
        ball.place(x, y, z).size((0.6 + 0.4 * lit) * (1 + pulse)).fade(lit).glow(1)
      })

      // Lamps without a place. The count drops each time one lands.
      const rest = lamps - placed.reduce((sum, v) => sum + v, 0)
      // A lamp counts once its light covers the dark one.
      const lampsLit = balls.filter((_, j) => j < lamps && stagger(lightUp, j, lamps, 0.3) > 0.92).length
      const unit = (v) => t(v === 1 ? 'lamp' : 'lamps', v < 2 ? 'lampe' : 'lampes')
      if (k.step < 2) left.write(k.on(0, 0) ? `${lampsLit} ${unit(lampsLit)}` : k.step ? t(`${rest} left`, `reste ${rest}`) : `${lamps} ${unit(lamps)}`)

      const pop = groups.map((_, i) => k(2, 0, 0.12 + i * 0.16, 0.36 + i * 0.16))
      const scan = groups.map((_, i) => bump(k.raw(2, 1, 0.12 + i * 0.14, 0.32 + i * 0.14), 0.3))
      const read = groups.map((_, i) => k.raw(2, 1, 0.12 + i * 0.14, 0.32 + i * 0.14) > 0.5)
      groups.forEach(({ size, tray, sockets, name, digit, missing }, i) => {
        const now = waiting(i)
        const full = placed[i] === size ? 1 : 0
        const short = now > 0 && now < size ? k(1, i, 0.34, 0.42) * (1 - k(1, i, 0.62, 0.7)) : 0
        const glow = full * k(1, i, 0.7, 0.8)
        const settle = (item) => item.fade(rise[i]).lift(-0.5 * (1 - rise[i]))
        settle(tray).tone(short ? c.alert : c.value, short ? 0.55 * short : 0.35 * glow)
        sockets.forEach(settle)
        settle(name).tone(c.value, glow).glow(scan[i])
        missing
          .write(t(`${size - now} missing`, `il en manque ${size - now}`))
          .fade(short)
        digit
          .write(lamps & size ? '1' : '0')
          .move(0, 0.9 * 4 * pop[i] * (1 - pop[i]) + 0.25 * scan[i], -1.9 * (1 - pop[i]))
          .tone(lamps & size ? c.value : c.metal, lamps & size ? 1 : 0.25)
          .glow(scan[i])
          .fade(clamp(pop[i] * 5))
      })
      const sum = SIZES.filter((size, i) => lamps & size && read[i]).join(' + ')
      const total = k(2, 1, 0.74, 0.8) > 0.5
      // The same label then adds the full groups, one after the other.
      if (k.step === 2) left.write(k.beat ? sum + (total ? ` = ${lamps}` : '') : t('0 left', 'reste 0'), total ? c.compute : c.value)
      left.fade(k.step < 2 ? 1 : k.beat ? (sum ? 1 : 0) : 1 - k(2, 0, 0, 0.1))
    },
  }
}

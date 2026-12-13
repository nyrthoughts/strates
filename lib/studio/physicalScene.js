// Physical models use the same time axis for playback and scrubbing.
export function physicalScene(api, id, en = false) {
  const { root, group, box, cyl, line, tag, pickable, seek, feedback } = api
  const t = (fr, english) => (en ? english : fr)
  const fmt = (x, decimals = 2) => x.toLocaleString(en ? 'en-US' : 'fr-FR', { maximumFractionDigits: decimals })
  const white = '#effbff',
    slate = '#32546a',
    navy = '#0c2235',
    blue = '#68c5ff',
    warm = '#ff8553',
    mint = '#44f4bc',
    gold = '#ffc968'
  function paint(object, color, light = 0.12) {
    object.material.color.set(color)
    object.material.emissive.set(color)
    object.material.emissiveIntensity = light
  }
  function label(x, y, z, size = 0.45) {
    let current, last
    return (value, color = white) => {
      if (last === value + color) return
      last = value + color
      if (current) {
        root.remove(current)
        current.material.map.dispose()
        current.material.dispose()
      }
      current = tag(root, x, y, z, value, color, size)
    }
  }
  function platform(y, width, depth) {
    box(root, 0, y - 0.22, 0, width + 0.1, 0.26, depth + 0.1, slate, 0.08)
    box(root, 0, y - 0.06, 0, width, 0.12, depth, navy)
    for (const side of [-1, 1])
      for (const end of [-1, 1])
        cyl(root, side * (width / 2 - 0.23), y + 0.025, end * (depth / 2 - 0.23), 0.095, 0.05, gold)
  }

  if (id === '9-1') {
    // An ideal switch diagram. The colored strips show allowed paths, not current at equilibrium.
    const input = label(-3.75, 0.1, 0.62, 0.6),
      output = label(3.8, 0.1, 0.62, 0.62)
    box(root, 0, 0, -0.5, 10.6, 6.5, 0.4, slate, 0.12)
    box(root, 0, 0, -0.25, 10.35, 6.25, 0.24, navy, 0.08)
    for (const x of [-4.82, 4.82])
      for (const y of [-2.8, 2.8]) cyl(root, x, y, -0.05, 0.1, 0.1, gold).rotation.x = Math.PI / 2
    const switches = [1, -1].map((side) => {
      const y = side * 1.4,
        device = pickable(group(root, 0, y, 0), side === 1 ? 'p' : 'n')
      box(device, 0, 0, 0, 1.56, 1.42, 0.38, slate, 0.08)
      for (const end of [1, -1]) box(device, 0, end * 0.54, 0.28, 1.3, 0.25, 0.18, gold)
      box(device, -0.72, 0, 0.36, 0.1, 0.7, 0.18, blue)
      const channel = box(device, 0, 0, 0.23, 1, 0.88, 0.24, mint)
      line(
        root,
        [
          [-2.2, 0, 0.04],
          [-2.2, y, 0.04],
          [-0.72, y, 0.04],
        ],
        blue,
        0.06,
      )
      line(
        root,
        [
          [0, 0, 0.08],
          [0, side * 2.6, 0.08],
        ],
        gold,
        0.09,
      )
      box(root, 0, side * 2.65, 0.08, 2.9, 0.15, 0.2, gold)
      tag(root, 2.15, side * 2.65, 0.2, side > 0 ? '1 V' : '0 V', gold, 0.43)
      tag(device, 0, 0.02, 0.4, side > 0 ? 'p' : 'n', white, 0.48)
      return { channel, status: label(2.15, y, 0.16, 0.36) }
    })
    line(
      root,
      [
        [-3.2, 0, 0.04],
        [-2.2, 0, 0.04],
      ],
      blue,
      0.06,
    )
    const trace = box(root, 1.65, 0, 0.08, 3.3, 0.17, 0.23, mint)
    for (const side of [-1, 1]) {
      const pad = pickable(group(root, side * 3.75, 0, 0.2), 'toggle')
      box(pad, 0, 0, 0.01, 1.95, 1.16, 0.44, slate, 0.1)
      box(pad, 0, 0, 0.24, 1.76, 0.92, 0.06, navy)
      tag(root, side * 3.75, 0.98, 0.14, side < 0 ? t('Entrée', 'Input') : t('Sortie', 'Output'), white, 0.44)
    }
    const steps = [
      [
        t('Charger', 'Charge'),
        t(
          'À 0 V, le transistor p relie la sortie à l’alimentation. La bande verte indique un chemin conducteur.',
          'At 0 V, the p transistor connects the output to the supply. Green marks a conducting path.',
        ),
      ],
      [
        t('Décharger', 'Discharge'),
        t(
          'À 1 V, le n relie la sortie à la masse. Le p bloque le chemin vers le haut.',
          'At 1 V the n device connects the output to ground. The p device blocks the upper path.',
        ),
      ],
      [
        t('Hors garantie', 'Outside the guarantee'),
        t(
          'Au milieu, les deux transistors peuvent conduire. Impossible de garantir la sortie logique.',
          'In the middle both devices can conduct. The output logic level is uncertain.',
        ),
      ],
    ]
    let state = 0
    return {
      camera: [2, 3, 15],
      steps,
      hint: t(
        'Touche un plot pour changer l’entrée ou une grille pour activer son canal.',
        'Tap a pad to change the input or a gate to activate its channel.',
      ),
      buttons: [
        ['0 V', () => seek(0)],
        ['1 V', () => seek(1)],
        [fmt(0.5) + ' V', () => seek(2)],
      ],
      pick: (key) => seek(key === 'p' ? 0 : key === 'n' ? 1 : (state + 1) % 3),
      update(time) {
        state = Math.min(2, Math.floor(time))
        input(fmt([0, 1, 0.5][state]) + ' V', blue)
        output(['1', '0', '?'][state], state === 2 ? warm : mint)
        paint(trace, state === 2 ? warm : mint)
        switches.forEach(({ channel, status }, i) => {
          const uncertain = state === 2,
            on = state === i,
            color = uncertain ? warm : on ? mint : slate
          paint(channel, color, on ? 0.24 + 0.18 * Math.cos(time * Math.PI * 6) : 0.03)
          channel.scale.x = on ? 1 : uncertain ? 0.48 : 0.06
          status(uncertain ? '?' : on ? t('Passant', 'On') : t('Bloqué', 'Off'), on || uncertain ? color : white)
        })
      },
      reset() {
        state = 0
        seek(0)
      },
    }
  }
  if (id === '9-2') {
    platform(-1.55, 10.5, 5.5)
    const chip = pickable(group(root, -2.15, -1.48, 0), 'activity')
    box(chip, 0, 0.23, 0, 4.75, 0.52, 4.65, slate, 0.08)
    for (let i = 0; i < 16; i++)
      for (const side of [-1, 1]) box(chip, side * 2.49, 0.1, (i - 7.5) * 0.268, 0.25, 0.12, 0.09, gold)
    const cells = Array.from({ length: 64 }, (_, i) =>
      box(chip, ((i % 8) - 3.5) * 0.52, 0.72, (Math.floor(i / 8) - 3.5) * 0.52, 0.47, 0.44, 0.47, mint),
    )
    const bars = [1.55, 3.9].map((x, i) => {
      const holder = pickable(group(root, x, -1.55, 0), i ? 'voltage' : 'clock')
      box(holder, 0, 0.13, 0, 1.85, 0.26, 1.82, slate)
      const column = box(holder, 0, 0, 0, 1.35, 1, 1.35, i ? gold : mint)
      tag(root, x, -0.94, 1.8, i ? t('Fuite', 'Leakage') : t('Activité', 'Switching'), i ? gold : mint, 0.36)
      return { column, watts: label(x, 2.45, 0) }
    })
    const settings = label(-2.18, 2, 0, 0.48),
      total = label(2.62, 3.34, 0, 0.51)
    let voltage = 0.9,
      clock = 2,
      activity = 0.5
    function pick(key) {
      if (key === 'activity') activity = activity === 0.5 ? 0.25 : 0.5
      if (key === 'voltage') voltage = voltage === 0.9 ? 0.8 : 0.9
      if (key === 'clock') clock = clock === 2 ? 4 : 2
    }
    return {
      camera: [1.2, 8, 14],
      hint: t(
        'Touche la puce pour changer l’activité, puis compare les deux colonnes de puissance.',
        'Tap the chip to change activity, then compare the two power columns.',
      ),
      buttons: [
        [t('Tension', 'Voltage'), () => pick('voltage')],
        [t('Fréquence', 'Clock rate'), () => pick('clock')],
        [t('Activité', 'Activity'), () => pick('activity')],
      ],
      pick,
      steps: [
        [
          t('Compter les transitions', 'Count transitions'),
          t(
            'Chaque carré représente une part égale de la capacité totale de 80 nF. Les carrés verts se chargent à ce cycle ralenti.',
            'Each square represents an equal share of 80 nF. Green squares charge in this slowed cycle.',
          ),
        ],
        [
          t('Changer la tension', 'Change voltage'),
          t(
            'Compare 0,9 et 0,8 V. La puissance de commutation varie avec le carré de la tension.',
            'Compare 0.9 and 0.8 V. Switching power varies with voltage squared.',
          ),
        ],
        [
          t('Isoler les fuites', 'Isolate leakage'),
          t(
            'Double la fréquence. Le courant de fuite supposé constant à 10 A consomme la même puissance à tension fixe.',
            'Double the clock rate. Our assumed 10 A leakage current draws the same power at fixed voltage.',
          ),
        ],
      ],
      update(time) {
        const dynamic = 80 * activity * voltage ** 2 * clock,
          leak = 10 * voltage
        const cycle = Math.floor(time * clock * 3)
        cells.forEach((cell, i) => {
          const active = (i * 13 + cycle * 17) % 64 < 64 * activity
          cell.position.y = active ? 0.9 : 0.68
          paint(cell, active ? mint : navy, active ? 0.24 : 0.02)
        })
        bars.forEach(({ column, watts }, i) => {
          const power = i ? leak : dynamic
          column.scale.y = power / 37
          column.position.y = 0.26 + column.scale.y / 2
          watts(fmt(power) + ' W', i ? gold : mint)
        })
        total('Σ ' + fmt(dynamic + leak) + ' W')
        settings(fmt(voltage) + ' V  ·  ' + clock + ' GHz  ·  ' + activity * 100 + ' %', blue)
      },
      reset() {
        voltage = 0.9
        clock = 2
        activity = 0.5
      },
    }
  }

  if (id === '9-3') {
    platform(-1.25, 10, 5.7)
    const memory = pickable(group(root, -3.55, -1.16, 0), 'memory')
    for (let i = 0; i < 8; i++) {
      box(memory, 0, 0.15 + i * 0.18, 0, 1.58, 0.15, 2.25, slate)
      box(memory, -0.01, 0.22 + i * 0.18, 0, 1.43, 0.04, 2.11, gold)
    }
    for (let i = 0; i < 7; i++)
      line(
        root,
        [
          [-2.78, -1.16, (i - 3) * 0.31],
          [-1, -1.16, (i - 3) * 0.31],
        ],
        gold,
        0.036,
      )
    const packets = Array.from({ length: 7 }, (_, i) =>
      box(root, 0, -1.05, (i - 3) * 0.31, 0.18, 0.16, 0.16, gold),
    )
    const plate = pickable(group(root, 0.68, -1.2, 0), 'water')
    box(plate, 0, 0.3, 0, 3.5, 0.6, 3.56, slate, 0.11)
    box(plate, 0, 0.69, 0, 3.27, 0.2, 3.3, warm)
    for (let i = 0; i < 15; i++) box(plate, 0, 0.93, (i - 7) * 0.216, 3.16, 0.41, 0.1, '#c16b4c')
    // A single conceptual flow path, from the supply through the cold plate to the return.
    const path = [
      [4.6, 0.25, 1.23],
      [-0.53, 0.25, 1.23],
      [-0.53, 0.25, 0.41],
      [1.9, 0.25, 0.41],
      [1.9, 0.25, -0.41],
      [-0.53, 0.25, -0.41],
      [-0.53, 0.25, -1.23],
      [4.6, 0.25, -1.23],
    ]
    const lengths = [0]
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i]
      line(
        plate,
        [
          [a[0] - 0.68, a[1] + 1.2, a[2]],
          [b[0] - 0.68, b[1] + 1.2, b[2]],
        ],
        i < 4 ? blue : i === 4 ? gold : warm,
        0.14,
      )
      lengths.push(lengths[i - 1] + Math.hypot(b[0] - a[0], b[2] - a[2]))
    }
    const drops = Array.from({ length: 12 }, () => box(root, 0, 0.25, 0, 0.27, 0.31, 0.27, white, 0.08))
    const bandwidth = label(-3.6, 1.23, 0, 0.42),
      power = label(0.48, 1.94, 0, 0.51)
    const flow = label(3.69, 1.04, 1.25, 0.39),
      heat = label(3.69, 1.04, -1.25, 0.42)
    tag(root, 0.61, -0.59, 2.35, t('Plaque froide', 'Cold plate'), white, 0.41)
    let traffic = 1000,
      rate = 0.04
    function pick(key) {
      if (key === 'memory') traffic = 1500 - traffic
      if (key === 'water') rate = rate === 0.04 ? 0.08 : 0.04
    }
    return {
      camera: [1.2, 12, 13],
      pick,
      hint: t(
        'Touche la pile mémoire pour ajuster le trafic et le serpentin pour régler le débit.',
        'Tap the memory stack for traffic and the pipe for water flow.',
      ),
      buttons: [
        [t('Trafic mémoire', 'Memory traffic'), () => pick('memory')],
        [t('Débit d’eau', 'Water flow'), () => pick('water')],
      ],
      steps: [
        [
          t('Transporter', 'Transfer'),
          t(
            'À 40 pJ par octet, chaque tranche de 500 Go/s demande 20 W. Les autres circuits absorbent 760 W.',
            'At 40 pJ per byte, each 500 GB/s adds 20 W. The other circuits draw 760 W.',
          ),
        ],
        [
          t('Refroidir', 'Cool'),
          t(
            'Les repères blancs suivent l’eau. Elle entre côté bleu et sort côté orange. La valeur affichée indique son échauffement.',
            'White markers follow the water. It enters on the blue side and leaves on the orange side. Read the temperature rise.',
          ),
        ],
        [
          t('Distinguer les effets', 'Separate effects'),
          t(
            'Double le débit d’eau et compare la puissance. La pompe se trouve hors du périmètre du calcul.',
            'Double water flow and compare power. The pump is outside this calculation.',
          ),
        ],
      ],
      update(time) {
        const watts = 760 + traffic * 0.04
        packets.forEach((packet, i) => {
          packet.position.x = -2.74 + 1.6 * ((i / 7 + time * traffic * 0.004) % 1)
        })
        drops.forEach((drop, i) => {
          const distance = ((i / drops.length + time * rate * 18) % 1) * lengths[lengths.length - 1]
          const j = lengths.findIndex((x) => x > distance)
          const a = path[j - 1],
            b = path[j],
            u = (distance - lengths[j - 1]) / (lengths[j] - lengths[j - 1])
          drop.position.set(a[0] + u * (b[0] - a[0]), 0.32, a[2] + u * (b[2] - a[2]))
        })
        bandwidth(fmt(traffic) + t(' Go/s', ' GB/s'), gold)
        power(fmt(watts) + ' W')
        flow(fmt(rate) + ' kg/s', blue)
        heat('+' + fmt(watts / (4180 * rate)) + ' °C', warm)
      },
      reset() {
        traffic = 1000
        rate = 0.04
      },
    }
  }
  if (id === '9-4') {
    platform(-1.61, 10.5, 6.85)
    const racks = Array.from({ length: 20 }, (_, index) => {
      const x = ((index % 5) - 2) * 1.76,
        z = (Math.floor(index / 5) - 1.5) * 1.55
      const rack = pickable(group(root, x, -1.56, z), index)
      box(rack, 0, 1.04, 0, 1.24, 2.08, 1.08, slate, 0.06)
      box(rack, 0, 1.04, 0.53, 1.07, 1.95, 0.11, navy)
      for (let i = 0; i < 6; i++) box(rack, 0, 0.29 + 0.3 * i, 0.61, 0.94, 0.13, 0.08, slate)
      const led = box(rack, 0.43, 1.02, 0.68, 0.06, 1.75, 0.05, mint)
      const lid = box(rack, 0, 2.1, 0, 1.14, 0.1, 0.99, mint)
      return { led, lid }
    })
    const conditions = label(0, 2.51, -2.05, 0.46),
      count = label(0, 1.52, -2.05, 0.55)
    const throughput = label(0, -0.68, 3.47, 0.5)
    const watts = [40, 44, 42]
    let ratio = 1.2,
      active = 20
    const steps = [
      [
        t('Avant la mise à jour', 'Before the update'),
        t(
          'Chaque baie consomme 40 kW. Avec un rapport de 1,20, les vingt baies occupent tout le budget.',
          'Each rack draws 40 kW. At a ratio of 1.20, all twenty racks use the entire budget.',
        ),
      ],
      [
        t('Après la mise à jour', 'After the update'),
        t(
          'Chaque baie demande maintenant 44 kW. Les baies orange restent hors service pour protéger le budget.',
          'Each rack needs 44 kW. Orange racks stay offline to meet the budget.',
        ),
      ],
      [
        t('Avec le cache', 'With the cache'),
        t(
          'Le cache ramène la baie à 42 kW. Modifie le rapport de puissance et vérifie si le débit atteint encore 15 000 tokens/s.',
          'The cache brings each rack down to 42 kW. Change the power ratio and see if throughput still reaches 15,000 tokens/s.',
        ),
      ],
    ]
    return {
      camera: [2.7, 10, 14],
      steps,
      hint: t(
        'Touche une baie pour vérifier son état sous la limite de 960 kW.',
        'Tap a rack to check its status under the 960 kW limit.',
      ),
      buttons: [
        ...watts.map((w, i) => [
          w + ' kW',
          () => {
            feedback('')
            seek(i)
          },
        ]),
        [
          t('Rapport ×1,20 / ×1,21', 'Ratio ×1.20 / ×1.21'),
          () => {
            ratio = ratio === 1.2 ? 1.21 : 1.2
            feedback('')
          },
        ],
      ],
      pick: (index) =>
        feedback(
          t('Baie ', 'Rack ') +
            (index + 1) +
            (index < active
              ? t(' en service, 800 tokens/s utiles.', ' online, 800 useful tokens/s.')
              : t(' hors service, budget insuffisant.', ' offline, insufficient power budget.')),
        ),
      update(time) {
        const power = watts[Math.min(2, Math.floor(time))]
        active = Math.floor(960 / (power * ratio))
        racks.forEach(({ led, lid }, i) => {
          paint(led, i < active ? mint : navy, i < active ? 0.4 + 0.3 * Math.sin(time * 13 + i * 0.7) : 0.01)
          paint(lid, i < active ? mint : warm, 0.18)
        })
        conditions(power + ' kW  ×  ' + fmt(ratio) + '   ·   ' + fmt(active * power * ratio) + ' / 960 kW', gold)
        count(active + t(' baies actives', ' active racks'))
        throughput(fmt(active * 800) + ' tokens/s', active * 800 >= 15000 ? mint : warm)
      },
      reset() {
        ratio = 1.2
        active = 20
        seek(0)
      },
    }
  }
}

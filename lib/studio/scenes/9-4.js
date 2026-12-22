// A site's power as the length of a shelf: 960 kW is 9.6 units, a 40 kW rack is 0.4 unit wide.
// Cooling slides between the racks and pushes the last ones over the edge. Whatever sticks out has to go.
import { BoxGeometry, BufferAttribute, Color, Mesh, MeshStandardMaterial } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const RACKS = 24
const TALL = 2.3
const LEFT = -4.8
const RIGHT = 4.8
const GROUND = -1.55

// One cabinet in a single mesh: a body, eight servers and their status lights.
function cabinet() {
  const part = (w, h, d, x, y, z, light) => {
    const box = new BoxGeometry(w, h, d).translate(x, y, z)
    box.setAttribute('color', new BufferAttribute(new Float32Array(box.attributes.position.count * 3).fill(light), 3))
    return box
  }
  const parts = [part(0.385, TALL, 1.3, 0, 0, 0, 0.5)]
  for (let i = 0; i < 8; i++) {
    const y = (i - 3.5) * 0.27
    parts.push(part(0.32, 0.22, 0.04, 0, y, 0.65, 0.2), part(0.2, 0.06, 0.03, 0, y, 0.68, 1.5))
  }
  return mergeGeometries(parts)
}

export default function scene(kit) {
  const { t, n, colors: c, mix, clamp, ease, stagger, bump } = kit
  // The narrow space of French thousands disappears at this size, so use a full one.
  const fixed = (v) => v.toFixed(2).replace('.', t('.', ','))
  const pct = (v) => n(v, 1) + t('%', ' %')

  // The learner can change the power of a rack, the total-to-IT ratio and the share of useful tokens.
  const rackPower = kit.smooth(40)
  const ratio = kit.smooth(1.2)
  const useful = kit.smooth(0.8)
  const fits = (p, r) => Math.floor(960 / (p * r) + 1e-9)
  const out = Array.from({ length: RACKS }, (_, i) => kit.smooth(i < 20 ? 0 : 1))

  kit.floor({ w: 14.4, d: 4.4, at: [1.3, 0.3], y: GROUND })
  kit.block({ at: [0, -0.13, 0], size: [9.6, 0.26, 1.7], color: c.base })
  for (const x of [LEFT + 0.3, RIGHT - 0.3]) kit.block({ at: [x, (GROUND - 0.26) / 2, -0.3], size: [0.3, -GROUND - 0.26, 0.9], color: c.base })
  const limit = kit.block({ at: [RIGHT + 0.04, 1.42, 0], size: [0.07, 2.84, 1.75], color: c.text, shadow: false })
  const limitLabel = kit.label({ at: [RIGHT + 0.04, 2.9, 0.4], anchor: 'bottom', text: t('limit 960 kW', 'limite 960 kW') })

  const geometry = cabinet()
  const racks = Array.from({ length: RACKS }, (_, i) => {
    const mesh = new Mesh(geometry, new MeshStandardMaterial({ color: '#8aa4b5', vertexColors: true, roughness: 0.5, metalness: 0.1, envMapIntensity: 0.5 }))
    mesh.castShadow = mesh.receiveShadow = true
    return kit.custom(mesh, { at: [LEFT + 0.2 + i * 0.4, TALL / 2, 0] })
  })
  // What each rack costs besides its own power: pumps, fans and distribution losses.
  const extras = racks.map((_, i) => kit.block({ at: [LEFT + 0.44 + i * 0.48, TALL / 2, 0], size: [0.08, TALL, 1.3], color: c.metal, radius: 0.01 }))
  const fan = kit.group({ at: [4, 1.25, 0.78] })
  kit.block({ parent: fan, size: [1.36, 0.1, 1.36], round: true, color: c.deep, turn: [Math.PI / 2, 0, 0] })
  const blades = kit.group({ parent: fan, at: [0, 0, 0.1] })
  for (let i = 0; i < 4; i++) {
    const arm = kit.group({ parent: blades, turn: [0, 0, (i * Math.PI) / 2] })
    kit.block({ parent: arm, at: [0.31, 0.06, 0], size: [0.5, 0.24, 0.05], color: c.metal, turn: [0.5, 0, 0.12] })
  }

  // The calculation in progress, and above it the line it comes from.
  const row = (y, textColor) => kit.block({ at: [-1.1, y, 0.1], size: [7.4, 0.8, 0.3], color: c.deep, face: 'front', text: '', textColor, textSize: 0.42 })
  const ROW = 0.84
  const screen = row(3.5, c.value)
  const above = row(3.5 + ROW, c.muted)
  const screenName = kit.label({ at: [-1.1, 4, 0.3], anchor: 'bottom', size: 's', color: c.muted, text: t('racks alone', 'baies seules') })
  const extraLabel = kit.label({ at: [-1.2, -0.62, 0.95], text: t('+ 8 kW per rack: pumps, fans, losses', '+ 8 kW par baie : pompes, ventilateurs, pertes'), color: c.metal })

  // Both parts, measured under the shelf once they are sorted.
  const bars = [c.compute, c.metal].map((color) => kit.block({ at: [0, -0.66, 0.55], size: [1, 0.46, 0.5], color, radius: 0.03 }))
  const barLabels = [
    kit.label({ at: [-0.8, -0.66, 0.9], text: t('IT: 10 MWh', 'informatique : 10 MWh'), color: c.compute }),
    kit.label({ at: [4, -0.66, 0.9], text: '2 MWh', color: c.metal }),
  ]
  // The building's 2 MWh, laid end to end: five times along the IT part, six along the total.
  const lengths = Array.from({ length: 6 }, (_, i) =>
    kit.block({ at: [LEFT + 0.8 + i * 1.6, -1.31, 0.95], size: [1.52, 0.44, 0.4], color: c.metal, radius: 0.03, face: 'front', text: String(i + 1), textSize: 0.34 }),
  )
  const twentieth = kit.label({ at: [5.5, 1.7, 0.6], anchor: 'left', color: c.alert, text: t('20th rack', '20ᵉ baie') })
  const margin = kit.label({ at: [5.5, 1.9, 0.6], anchor: 'left', to: [RIGHT, 1.5, 0.6], text: t('2.4 kW\nleft', 'marge\n2,4 kW') })

  // Above each rack, its output in one second: ten tiles of 100 tokens.
  const TILE = 0.18
  const tiles = kit.cells({ at: [0, 0, 0.2], cols: RACKS, rows: 10, size: [0.31, 0.13, 0.3], gap: 0.05, color: c.compute, plane: 'wall' })
  const tileY = (row) => TALL + 0.24 + row * TILE
  const made = kit.label({ at: [LEFT + 0.55, tileY(4.5), 0.4], anchor: 'left', text: t('1,000 tokens/s\n100 per block', '1 000 tokens/s\n100 par bloc') })
  const good = kit.label({ at: [LEFT + 0.55, tileY(3.5), 0.4], anchor: 'left', color: c.compute, text: t('800 useful, or 80%', '800 utiles, soit 80 %') })
  const late = kit.label({ at: [LEFT + 0.55, tileY(8.5), 0.4], anchor: 'left', color: c.alert, text: t('200 wrong or too late', '200 faux ou trop tard') })

  const whole = { on: [[LEFT - 0.1, GROUND, 0, 7.5, 4.75, 0.6]], yaw: 9, pitch: 11, pad: 0.03 }
  const one = { on: [[LEFT - 0.8, 1.7, 0, -2, tileY(9.6), 0.6], made, good, late], yaw: 6, pitch: 8, pad: 0.05 }
  const work = { on: [[LEFT - 0.1, GROUND, 0, 7.5, 6.05, 0.6]], yaw: 7, pitch: 9, pad: 0.02 }

  const facts = () => {
    const p = rackPower.target
    const r = ratio.target
    const e = useful.target
    const count = fits(p, r)
    return t(
      `${count} racks draw ${n(count * p * r, 1)} kW at the meter and deliver ${n(count * 1000 * e, 0)} useful tokens/s, at ${n((p * r) / e, 1)} J each.`,
      `${count} baies tirent ${n(count * p * r, 1)} kW au compteur et livrent ${n(count * 1000 * e, 0)} tokens utiles/s, à ${n((p * r) / e, 1)} J chacun.`,
    )
  }
  const change = (setting, a, b, whenOn, whenOff) => {
    kit.goto(2, 2)
    setting.to(setting.target === b ? a : b)
    const count = fits(rackPower.target, ratio.target)
    out.forEach((o, i) => o.to(i < count ? 0 : 1))
    kit.say((setting.target === b ? whenOn : whenOff) + ' ' + facts())
  }

  return {
    steps: [
      {
        title: t('The site meter counts everything', 'Le compteur du site inclut tout'),
        beats: [
          {
            shot: whole,
            say: t(
              'This site can draw **960 kW**. A rack is a cabinet full of servers. At 40 kW each, 24 racks seem to fit.',
              'Ce site peut tirer **960 kW**. Une baie est une armoire de serveurs. À 40 kW chacune, 24 baies semblent tenir.',
            ),
          },
          {
            say: t(
              'Pumps, fans and electrical losses take another 8 kW per rack. The **last four** go over the limit.',
              'Pompes, ventilateurs et pertes électriques prennent 8 kW de plus par baie. Les **quatre dernières** dépassent la limite.',
            ),
          },
          {
            say: t(
              'Let’s sort the two parts. Over one period, the site uses 12 MWh and its IT equipment 10. The ratio, **1.20**, is called **PUE**.',
              'Séparons les deux parts. Sur une période, le site consomme 12 MWh, dont 10 pour l’informatique. Le rapport, **1,20**, s’appelle le **PUE**.',
            ),
          },
          {
            say: t(
              'The other 2 MWh are one fifth of the IT part, **20%**, but one sixth of the total, **16.7%**.',
              'Les 2 MWh restants valent un cinquième de la part informatique, **20 %**, mais un sixième du total, **16,7 %**.',
            ),
          },
        ],
      },
      {
        title: t('Round down to whole racks', 'Arrondir à la baie entière'),
        beats: [
          {
            shot: whole,
            say: t(
              'With 960 kW at the meter, 960 ÷ 1.20 = **800 kW** remain for IT. That feeds 800 ÷ 40 = **20 racks**.',
              'Avec 960 kW au compteur, il reste 960 ÷ 1,20 = **800 kW** pour l’informatique. De quoi alimenter 800 ÷ 40 = **20 baies**.',
            ),
          },
          {
            say: t(
              'Now each rack needs 42 kW. 800 ÷ 42 = **19.05**, so the twentieth sticks out past the limit.',
              'Chaque baie demande maintenant 42 kW. 800 ÷ 42 = **19,05** : la vingtième dépasse la limite.',
            ),
          },
          {
            say: t(
              'You cannot switch on 0.05 of a rack. Round down: **19 racks** draw 957.6 kW and leave 2.4 kW.',
              'On n’allume pas 0,05 baie. On arrondit vers le bas : **19 baies** tirent 957,6 kW et laissent 2,4 kW de marge.',
            ),
          },
          {
            say: t(
              'On a hot day, cooling takes more. At a ratio of 1.30, the same site feeds only **17 racks**.',
              'Un jour de chaleur, le refroidissement prend davantage. Avec un rapport de 1,30, le même site n’alimente plus que **17 baies**.',
            ),
          },
        ],
      },
      {
        title: t('Count the useful work', 'Compter le travail utile'),
        beats: [
          {
            shot: one,
            say: t(
              'One rack writes 1,000 tokens per second. Only 80% end up in correct answers delivered on time: **800 useful tokens**.',
              'Une baie écrit 1 000 tokens par seconde. Seuls 80 % finissent dans des réponses justes et livrées à temps : **800 utiles**.',
            ),
          },
          {
            shot: work,
            say: t(
              'Back to 20 racks of 40 kW. Working independently, they deliver 20 × 800 = **16,000 useful tokens** per second.',
              'On revient à 20 baies de 40 kW. Si elles sont indépendantes, elles livrent 20 × 800 = **16 000 tokens utiles** par seconde.',
            ),
          },
          {
            say: t(
              '960 kW means 960,000 joules per second. Shared between 16,000 tokens: **60 J** each, of which 50 J for the servers.',
              '960 kW, c’est 960 000 joules par seconde. Partagés entre 16 000 tokens : **60 J** chacun, dont 50 J pour les serveurs.',
            ),
          },
          {
            say: t(
              'At the same power, 90% useful tokens make 18,000 per second. Each one now costs **53.3 J**.',
              'À puissance égale, 90 % de tokens utiles en font 18 000 par seconde. Chacun ne coûte plus que **53,3 J**.',
            ),
          },
        ],
      },
    ],
    explore: [2, 2, 1],
    hint: t(
      'Change one thing at a time. Predict which change removes racks, and which one only lowers the joules per token.',
      'Change une seule chose à la fois. Prédis quel changement retire des baies, et lequel ne réduit que les joules par token.',
    ),
    buttons: [
      {
        label: t('Racks of 42 kW', 'Baies de 42 kW'),
        on: () => rackPower.target === 42,
        run: () => change(rackPower, 40, 42, t('Each rack draws 2 kW more.', 'Chaque baie tire 2 kW de plus.'), t('Back to 40 kW per rack.', 'Retour à 40 kW par baie.')),
      },
      {
        label: t('Hot day: ratio 1.30', 'Jour chaud : rapport 1,30'),
        on: () => ratio.target === 1.3,
        run: () => change(ratio, 1.2, 1.3, t('Cooling needs more power, so two racks must be switched off.', 'Le refroidissement demande plus de puissance : il faut éteindre deux baies.'), t('Back to a ratio of 1.20.', 'Retour au rapport de 1,20.')),
      },
      {
        label: t('90% useful tokens', '90 % de tokens utiles'),
        on: () => useful.target === 0.9,
        run: () => change(useful, 0.8, 0.9, t('Same power, more useful work.', 'Même puissance, plus de travail utile.'), t('Back to 80% useful tokens.', 'Retour à 80 % de tokens utiles.')),
      },
    ],
    reset() {
      rackPower.set(40)
      ratio.set(1.2)
      useful.set(0.8)
      out.forEach((o, i) => o.set(i < 20 ? 0 : 1))
    },
    update(k) {
      // The settings of this instant. Steps 1 and 2 tell their own story, step 3 follows the learner.
      const back = k(2, 0, 0, 0.2)
      const p = k.step < 2 ? 40 + 2 * k(1, 1, 0.45, 0.7) : mix(42, rackPower.value, back)
      const r = k.step < 2 ? 1.2 + 0.1 * k(1, 3, 0.1, 0.42) : mix(1.3, ratio.value, back)
      const e = mix(useful.value, 0.9, k(2, 3, 0.15, 0.45))
      const extra = p * (r - 1) * k(0, 1, 0.08, 0.46)
      const sorted = k.step === 0 ? k(0, 2, 0.06, 0.6) : k.step === 1 ? 1 - k(1, 1, 0.03, 0.42) : back
      const fallen = racks.map((_, i) => {
        const story =
          i > 19 ? k.raw(0, 1, 0.48 + 0.06 * (23 - i), 0.66 + 0.06 * (23 - i))
          : i === 19 ? k.raw(1, 2, 0.12, 0.45)
          : i > 16 ? k.raw(1, 3, 0.44 + 0.12 * (18 - i), 0.7 + 0.12 * (18 - i))
          : 0
        return k.step < 2 ? story : mix(story, out[i].value, back)
      })
      const standing = fallen.reduce((sum, f) => sum - f, RACKS)
      const it = (standing * p) / 100
      const rest = (standing * extra) / 100
      const count = Math.round(standing)

      // Step 1. Racks light up, cooling pushes them apart, the last ones fall.
      const lit = k(0, 0, 0.15, 0.85)
      const green = new Color(c.compute)
      const red = new Color(c.alert)
      let breach = 0
      // 800 ÷ 40: the budget is handed out, one rack after the other.
      const served = k.raw(1, 0, 0.52, 0.86) * 23 // 3 more, so that the light also leaves the last rack
      // Energy climbs from the bars through the racks to the useful tokens that share it.
      const climb = k.raw(2, 2, 0.34, 0.74)
      const pulse = (from) => bump(clamp((climb - from) / 0.4), 0.4)
      racks.forEach((rack, i) => {
        const f = fallen[i]
        const width = p / 100
        const x = LEFT + mix((i * (p + extra)) / 100, i * width, sorted) + width / 2
        const over = clamp((x + width / 2 - RIGHT) / 0.06)
        breach = Math.max(breach, over * (1 - f))
        const heap = 23 - i
        const tip = ease(f * 1.3)
        const askew = heap % 2 ? 1 : -1 // so that the pile looks fallen, not stacked
        rack
          .place(mix(x, 6.35 + askew * (0.05 + 0.03 * (heap % 3)), tip), mix(TALL / 2, GROUND + 0.2 + heap * 0.4, clamp(f * 1.15 - 0.15) ** 2), 0)
          .turn(0, askew * (0.05 + 0.025 * (heap % 3)) * tip, (-Math.PI / 2) * tip)
          .tone(green.clone().lerp(red, Math.max(over, clamp(f * 4))), stagger(lit, i, RACKS, 0.6))
          .glow(i < 20 ? Math.max(bump(clamp((served - i) / 3), 0.4), 0.7 * pulse(0.15)) : 0)
        rack.object.scale.x = p / 40
        const slide = 4 * sorted * (1 - sorted)
        extras[i]
          .place(LEFT + mix((i * (p + extra) + p) / 100, it + (i * extra) / 100, sorted) + extra / 200, TALL / 2, 1.5 * slide)
          .fade(extra > 0.05 ? 1 - clamp(f * 3) : 0)
          .glow(0.6 * bump(k.raw(0, 1, 0.05, 0.5), 0.3))
        extras[i].object.scale.x = Math.max(extra / 8, 0.01)
      })
      limit.fade(0.45 + 0.4 * breach).tone(c.alert, breach)
      extraLabel.fade(k(0, 1, 0.12, 0.24) * (1 - k(0, 2, 0, 0.08)))
      fan.place(LEFT + it + rest / 2, 1.25, 0.8).size(clamp(rest / 1.6, 0.4, 1.3)).fade(clamp(sorted * 6 - 5))
      blades.turn(0, 0, -k.seconds * 2.4)

      // The two parts, measured in MWh, then in kW, then in joules per token.
      const measured = clamp(sorted * 6 - 5)
      ;[[LEFT, it], [LEFT + it, rest]].forEach(([x, w], i) => {
        bars[i].place(x + w / 2, -0.66, 0.55).fade(measured).tone(c.value, 0.75 * pulse(0))
        bars[i].object.scale.x = Math.max(w - 0.03, 0.01)
        barLabels[i].place(x + w / 2, -0.66, 0.9).fade(measured * (k.step === 2 ? k(2, 1, 0, 0.1) : 1))
      })
      const shared = k(2, 2, 0.72, 0.76) > 0.5 // the energy has reached the tokens
      const perToken = k.step === 2 && shared
      const share = (kw) => (perToken ? n(kw / (count * e), 1) + ' J' : n(kw, 1) + ' kW')
      const [servers, building] = k.step === 0 ? ['10 MWh', '2 MWh'] : [share(count * p), share(count * extra)]
      barLabels[0].write((perToken ? t('servers: ', 'serveurs : ') : t('IT: ', 'informatique : ')) + servers)
      barLabels[1].write(building)
      if (k.step === 0 && k.beat > 1 && measured > 0.5) limitLabel.write(t('site: 12 MWh', 'site : 12 MWh'))
      const laid = k.raw(0, 3, 0.1, 0.8)
      lengths.forEach((length, i) => {
        const on = ease(clamp((laid - (i < 5 ? i * 0.11 : 0.75)) / 0.11))
        length.move(0, 0, 0.8 * (1 - on)).fade(k.on(0, 3) ? on : 0)
      })

      // Step 2. The twentieth rack, then the margin.
      twentieth.fade(k(1, 1, 0.72, 0.82) * (1 - k(1, 2, 0, 0.1)))
      margin.fade(k(1, 2, 0.6, 0.72) * (1 - k(1, 3, 0, 0.1)))

      // Step 3. Ten tiles per rack, of which some never help anyone.
      const first = k(2, 0, 0.16, 0.46)
      const others = k(2, 1, 0.15, 0.7)
      const judged = k(2, 0, 0.5, 0.68)
      racks.forEach((rack, i) => {
        const grown = i ? stagger(others, i - 1, RACKS - 1, 0.7) : first
        for (let row = 0; row < 10; row++) {
          const cell = tiles.index(i, row)
          const home = tiles.homes[cell]
          const show = clamp(grown * 10 - row) * (1 - clamp(fallen[i] * 4))
          const wasted = judged * (1 - clamp(e * 10 - row))
          tiles.set(cell, {
            offset: [LEFT + ((i + 0.5) * p) / 100 - home.x, tileY(row) - 0.3 * (1 - show) - home.y, 0],
            scale: k.step === 2 ? show : 0,
            color: wasted ? c.alert : c.value,
            amount: wasted || pulse(0.32 + row * 0.035),
          })
        }
      })
      made.fade(k(2, 0, 0.4, 0.48) * (1 - k(2, 0, 0.5, 0.56)))
      good.fade(k(2, 0, 0.62, 0.72) * (1 - k(2, 1, 0, 0.1)))
      late.fade(k(2, 0, 0.62, 0.72) * (1 - k(2, 1, 0, 0.1)))

      // The screen shows the calculation of the moment. While a value glides, round it before the
      // calculation, so that every line on the screen is true.
      const each = p + extra
      const eachShown = k.step ? Math.round(each * 10) / 10 : Math.round(each)
      const perRack = t(' kW per rack', ' kW par baie')
      const site = `${t('site: ', 'site : ')}${count} × ${n(eachShown, 1)} = ${n(count * eachShown, 1)} kW`
      const budget = `960 ÷ ${fixed(1.2)} = 800 kW`
      const percent = Math.round(e * 100)
      const tokens = count * 10 * percent
      const useful1s = `${count} × ${n(10 * percent, 0)} = ${n(tokens, 0)} ${t('useful tokens/s', 'tokens utiles/s')}`
      const power = Math.round(count * each * 10) * 100
      const cost = (good, sum) => good + t('%: ', ' % : ') + `${n(power, 0)} ÷ ${n(sum, 0)} = ${n(power / sum, 1)} J`
      let text = site
      let name = ''
      let from = '' // the line above
      let risen = 1 // it rises from the screen when a new line takes its place
      if (k.step === 0) {
        const powered = racks.filter((_, i) => stagger(lit, i, RACKS, 0.6) > 0.5).length
        const added = `40 + ${eachShown - 40} = ${eachShown}${perRack}`
        if (k.beat === 0) {
          text = `${powered} × 40 = ${powered * 40} kW`
          name = t('racks alone', 'baies seules')
        } else if (k.beat === 1) {
          from = added
          risen = k(0, 1, 0.04, 0.14)
        } else if (k.beat === 2) {
          if (measured > 0.5) {
            text = `12 MWh ÷ 10 MWh = ${fixed(1.2)}`
            name = t('PUE: site ÷ IT', 'PUE : site ÷ informatique')
          } else from = added
        } else {
          const toIt = '2 ÷ 10 = ' + pct(20) + t(' of the IT part', ' de l’informatique')
          text = laid < 0.55 ? '2 ÷ 10' : toIt
          if (laid > 0.84) {
            from = toIt
            text = '2 ÷ 12 = ' + pct(16.7) + t(' of the total', ' du total')
            risen = ease((laid - 0.84) / 0.12)
          }
        }
      } else if (k.step === 1) {
        if (k.beat === 0) {
          const next = k.raw(1, 0) > 0.46
          text = next ? '800 ÷ 40' + (served >= 20 ? t(' = 20 racks', ' = 20 baies') : '') : budget
          name = next ? '' : t('IT budget', 'budget informatique')
          from = next ? budget : ''
          risen = k(1, 0, 0.46, 0.54)
        } else if (k.beat === 1) {
          text = `800 ÷ ${Math.round(p)} = ${n(800 / Math.round(p))} ${t('racks', 'baies')}`
          from = budget
        } else from = `42 × ${fixed(r)} = ${n(eachShown, 1)}${perRack}`
      } else if (k.beat < 2) text = useful1s
      else if (k.beat === 2) {
        const now = k.raw(2, 2)
        from = useful1s
        risen = k(2, 2, 0.06, 0.14)
        const joules = n(power, 0) + ' J'
        text =
          now < 0.06 ? useful1s
          : now < 0.32 ? `${n(power / 1000, 1)} kW = ${joules} ${t('per second', 'par seconde')}`
          : `${joules} ÷ ${n(tokens, 0)}` + (shared ? ` = ${n(power / tokens, 1)} J ${t('per token', 'par token')}` : '')
      } else {
        text = cost(percent, tokens)
        from = cost(80, count * 800)
        risen = k(2, 3, 0.02, 0.12)
      }
      const raised = back * 1.3
      const shown = k.step === 2 ? k(2, 1, 0.6, 0.7) : 1
      screen.move(0, raised, 0).write(text, breach > 0.5 ? c.alert : c.value).fade(shown)
      screenName.move(0, raised, 0).write(name).fade(name ? shown : 0)
      above
        .move(0, raised - ROW * (1 - risen), -0.05)
        .write(from)
        .fade(from ? risen * shown * (k.on(2, 3) ? 1 - clamp((useful.value - 0.8) * 20) : 1) : 0)
      if (k.on(0, 3)) kit.focus(0.55 * bump(k.raw(0, 3), 0.1), screen, above, limitLabel, bars, barLabels, lengths, extras, fan)
      if (k.on(2, 0)) kit.focus(0.5 * k(2, 0, 0, 0.12), tiles, racks[0], made, good, late)
    },
  }
}

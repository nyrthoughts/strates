// Photos and captions on one compass: [3, 4] has length 5, becomes [0.6, 0.8] and matches "a dog" better than "a train".
import {
  BoxGeometry,
  Color,
  ConeGeometry,
  DataTexture,
  ExtrudeGeometry,
  InstancedMesh,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  SRGBColorSpace,
  Shape,
  Vector3,
} from 'three'

const W = 192
const H = 132

// Small illustrations drawn from distances to simple shapes. (x, y) goes right and up, in tenths of the picture height.
function draw(paintAll) {
  const data = new Uint8Array(W * H * 4)
  const unit = H / 10
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const x = (i + 0.5) / unit - W / unit / 2
      const y = (j + 0.5) / unit
      let color = [0, 0, 0]
      const paint = (rgb, distance) => {
        const amount = Math.min(1, Math.max(0, 0.5 - distance * unit))
        if (amount) color = color.map((v, c) => v + (rgb[c] - v) * amount)
      }
      const circle = (cx, cy, r) => Math.hypot(x - cx, y - cy) - r
      const oval = (cx, cy, a, b) => (Math.hypot((x - cx) / a, (y - cy) / b) - 1) * Math.min(a, b)
      const rect = (cx, cy, w, h, r = 0.1) => {
        const dx = Math.abs(x - cx) - w / 2 + r
        const dy = Math.abs(y - cy) - h / 2 + r
        return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - r
      }
      const stick = (ax, ay, bx, by, r) => {
        const [ux, uy] = [bx - ax, by - ay]
        const k = Math.min(1, Math.max(0, ((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy)))
        return Math.hypot(x - ax - ux * k, y - ay - uy * k) - r
      }
      const roof = (cx, base, half, high) => Math.max(base - y, ((Math.abs(x - cx) * high) / half + y - base - high) / Math.hypot(high / half, 1))
      paintAll({ x, y, paint, circle, oval, rect, stick, roof })
      data.set([...color.map((v) => Math.round(Math.min(255, Math.max(0, v)))), 255], (j * W + i) * 4)
    }
  return data
}
const field = ({ y, paint }, sky, ground, line) => {
  paint(sky.map((v) => v - y * 3), -1)
  paint(ground, y - line)
}
// A dog in profile. s is its size, head scales the head.
function dog({ paint, circle, oval, rect, stick }, cx, foot, s, coat, dark, head = 1) {
  const at = (x, y) => [cx + x * s, foot + y * s]
  const limb = (ax, ay, bx, by, r) => stick(...at(ax, ay), ...at(bx, by), r * s)
  paint(coat, limb(-0.92, 1.15, -1.4, 1.75, 0.1))
  for (const leg of [-0.5, 0.42]) paint(dark, rect(...at(leg, 0.45), 0.2 * s, 0.95 * s, 0.05))
  for (const leg of [-0.74, 0.66]) paint(coat, rect(...at(leg, 0.45), 0.22 * s, 0.95 * s, 0.05))
  paint(coat, oval(...at(0, 1.08), 1.02 * s, 0.44 * s))
  paint(coat, limb(0.7, 1.2, 1.02, 1.7, 0.27))
  paint(coat, circle(...at(1.1, 1.82), 0.4 * s * head))
  paint(coat, limb(1.2, 1.7, 1.62, 1.64, 0.18 * head))
  paint(dark, limb(0.92, 2.05, 0.74, 1.55, 0.15 * head))
  paint([32, 30, 34], circle(...at(1.78, 1.7), 0.1 * s))
  paint([32, 30, 34], circle(...at(1.26, 1.92), 0.065 * s))
  paint([214, 64, 60], limb(0.7, 1.5, 1.02, 1.3, 0.06))
}
function train({ paint, rect, circle }, cx, foot, s) {
  const at = (a, b) => [cx + a * s, foot + b * s]
  paint([88, 96, 104], rect(cx, foot - 0.12, 40, 0.16, 0.02))
  for (const w of [-3.1, -2.2, 0.4, 1.3, 2.9]) paint([48, 56, 66], circle(...at(w, 0.34), 0.34 * s))
  paint([222, 74, 62], rect(...at(-0.2, 1.75), 8 * s, 2.6 * s, 0.5 * s))
  paint([244, 240, 230], rect(...at(-0.2, 1), 8 * s, 0.32 * s, 0.02))
  for (const w of [-3.1, -1.7, -0.3, 1.1]) paint([184, 222, 238], rect(...at(w, 2.15), 1.02 * s, 0.86 * s, 0.14 * s))
  paint([184, 222, 238], rect(...at(3, 2.12), 1.24 * s, 0.98 * s, 0.24 * s))
  paint([250, 226, 140], circle(...at(3.55, 1.02), 0.17 * s))
}
const PICTURES = {
  both(p) {
    field(p, [176, 212, 230], [150, 142, 126], 3.6)
    train(p, -0.3, 3.5, 1.62)
    dog(p, -0.4, 0.8, 2.15, [176, 118, 66], [116, 74, 42])
  },
  dog(p) {
    field(p, [190, 220, 232], [126, 172, 98], 3.4)
    dog(p, -0.6, 1.1, 3.1, [176, 118, 66], [116, 74, 42])
  },
  train(p) {
    field(p, [186, 216, 232], [150, 142, 126], 2.6)
    train(p, 0.1, 2.5, 1.62)
  },
  house(p) {
    field(p, [182, 216, 234], [126, 172, 98], 2.4)
    p.paint([240, 226, 200], p.rect(0, 3.7, 7, 4.2, 0.05))
    p.paint([184, 84, 66], p.roof(0, 5.6, 4.5, 3.2))
    p.paint([108, 74, 54], p.rect(-1.5, 2.9, 1.5, 2.7, 0.1))
    for (const w of [0.6, 2.3]) p.paint([150, 204, 228], p.rect(w, 3.9, 1.2, 1.3, 0.1))
  },
  puppy(p) {
    field(p, [206, 222, 214], [146, 184, 108], 3.6)
    dog(p, -0.7, 1.3, 2.7, [232, 190, 122], [178, 130, 74], 1.22)
  },
}

export default function scene(kit) {
  const { n, colors: c, mix, stagger, bump, clamp } = kit
  // A French line never breaks inside guillemets, a vector or a number, nor before : ; ?
  const t = (en, fr) => kit.t(en, fr.replace(/ (?=[:;?»])|(?<=«) |(?<=\d) (?=\d{3}(?!\d))|(?<=\[[\d,]+ ;) /g, '\u00a0'))
  // The learner moves the arrow of the photo.
  const px = kit.smooth(3)
  const py = kit.smooth(4)
  const TRAIN = t('a train', 'un train')
  const DOG = t('a dog', 'un chien')
  const pair = (a, b, digits = 2) => (kit.en ? `[${n(a, digits)}, ${n(b, digits)}]` : `[${n(a, digits)} ; ${n(b, digits)}]`)
  const TILT = -1.15 // Cards almost lie on the table, because the camera looks from above.
  const two = (v) => v.toFixed(2).replace('.', kit.en ? '.' : ',')
  // "≈" as soon as a displayed number is rounded.
  const equals = (...values) => (values.every((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6) ? '=' : '≈')

  // The drawing without WebGL sorts whole faces, so a wide table would hide what lies on it.
  if (!kit.flat) kit.floor({ w: 16, d: 9.6, at: [0.1, 0.9] })

  // Without WebGL there are no textures: the photo becomes a mosaic of small blocks.
  function mosaic(data, w, h) {
    const [cols, rows] = [24, 16]
    const mesh = new InstancedMesh(new BoxGeometry(w / cols, h / rows, 0.02), new MeshStandardMaterial(), cols * rows)
    const homes = []
    for (let i = 0; i < cols * rows; i++) {
      const [x, y] = [((i % cols) + 0.5) / cols, (Math.floor(i / cols) + 0.5) / rows]
      const pixel = (Math.floor(y * H) * W + Math.floor(x * W)) * 4
      homes.push(new Vector3((x - 0.5) * w, (y - 0.5) * h, 0))
      mesh.setMatrixAt(i, new Matrix4().setPosition(homes[i]))
      mesh.setColorAt(i, new Color(`rgb(${data.slice(pixel, pixel + 3).join()})`))
    }
    mesh.userData.bounds = [w / cols, h / rows, 0.02]
    return { mesh, homes }
  }

  // ---- Cards ----------------------------------------------------------------------------------------------
  function photoCard(name, at, w) {
    const h = (w * H) / W
    const holder = kit.group({ at: [at[0], at[1] + h * 0.3, at[2]], turn: [TILT, 0, 0] })
    const data = draw(PICTURES[name])
    if (kit.flat) {
      const { mesh, homes } = mosaic(data, w, h)
      Object.assign(kit.custom(mesh, { parent: holder, at: [0, 0, 0.06] }), { homes })
      return holder
    }
    kit.block({ parent: holder, size: [w + 0.16, h + 0.16, 0.08], color: '#eef3f2' })
    const texture = new DataTexture(data, W, H)
    Object.assign(texture, { colorSpace: SRGBColorSpace, magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 8 })
    texture.needsUpdate = true
    const print = new Mesh(new BoxGeometry(w, h, 0.02), new MeshStandardMaterial({ map: texture, roughness: 0.7, metalness: 0, envMapIntensity: 0.5 }))
    kit.custom(print, { parent: holder, at: [0, 0, 0.05] })
    return holder
  }
  const caption = (text, at, w = 1.9, h = 0.72, textSize = 0.36) =>
    kit.block({ at: [at[0], at[1] + 0.32, at[2]], size: [w, h, 0.1], color: c.memory, face: 'front', text, textSize, turn: [TILT, 0, 0] })

  // Where the photo and the two captions wait before they are encoded.
  const HOME = [[-6.45, 0, -0.9], [-6.35, 0, 1.5], [-6.35, 0, 2.9]]
  // At first they face each other.
  const FIRST = [[-5.1, 0, 0.9], [-1.5, 0, -0.1], [-1.5, 0, 1.6]]
  const photo = photoCard('both', HOME[0], 2.1)
  const captions = [caption(TRAIN, HOME[1]), caption(DOG, HOME[2])]
  const question = kit.label({ at: [-3.1, 0.5, 0.8], size: 'l', text: '?' })

  // ---- Two encoders ---------------------------------------------------------------------------------------
  const encoders = [
    kit.block({ at: [-3.65, 0.45, -0.9], size: [2.36, 0.9, 1.7], color: c.weight, text: t('image\nencoder', 'encodeur\nd’image'), textSize: 0.44 }),
    kit.block({ at: [-3.65, 0.45, 2.2], size: [2.36, 0.9, 2.2], color: c.weight, text: t('text\nencoder', 'encodeur\nde texte'), textSize: 0.44 }),
  ]
  const outputs = [-0.9, 1.5, 2.9].map((z, i) =>
    kit.block({ at: [-1.15, 0.2, z], size: [1.7, 0.4, 0.86], color: c.value, text: i ? pair(0, 1) : pair(3, 4), textSize: 0.48 }),
  )
  const wire = (points) => kit.path(points, { color: c.value, width: 0.03, arrow: true, beads: 3 })
  const wires = [-5.28, -2.42].flatMap((x) => [-0.9, 1.5, 2.9].map((z) => wire([[x, 0.3, z], [x + 0.4, 0.3, z]])))
  const order = [t('[train, dog]', '[train ; chien]'), t('[dog, train]', '[chien ; train]')]
  const codes = [-1.9, 0.45].map((z, i) => kit.label({ at: [0.5, 0.42, z], anchor: 'right', size: 's', text: order[i] }))
  // Each projection takes its place between an encoder, which moves left, and its vectors.
  const ROOM = 2.05
  const press = [-0.9, 2.2].map((z, i) =>
    kit.block({ at: [-3.2, 0.24, z], size: [1.74, 0.44, i ? 2.3 : 1.02], color: c.weight, text: 'projection', textSize: 0.4 }),
  )
  const exits = [-0.9, 1.5, 2.9].map((z) => wire([[-2.3, 0.3, z], [-2.02, 0.3, z]]))

  // ---- The map of raw vectors: one tile per whole coordinate ----------------------------------------------
  const U = 0.48
  const MX = -5.9
  const OZ = 2.5
  const map = kit.cells({ at: [MX + 4 * U, 0.05, OZ - 4 * U], cols: 9, rows: 9, size: [0.42, 0.1, 0.42], gap: 0.06, color: '#24445f', pick: 'map' })
  const mapNames = [
    kit.label({ at: [MX + 8 * U + 0.3, 0.1, OZ + 0.42], anchor: 'top', size: 's', style: 'plain', color: c.muted, text: 'train →' }),
    kit.label({ at: [MX, 0.1, OZ - 8 * U - 0.35], anchor: 'bottom', size: 's', style: 'plain', color: c.muted, text: t('dog ↑', 'chien ↑') }),
  ]
  const point = kit.label({ at: [MX + 3 * U + 0.35, 0.2, OZ - 4 * U + 0.2], anchor: 'left', color: c.value, text: pair(3, 4) })

  // ---- The compass: every arrow has length 1 --------------------------------------------------------------
  const OX = 0.9
  const R = 4.3
  const slice = new Shape()
  slice.moveTo(-0.55, -0.55)
  slice.lineTo(R + 0.15, -0.55)
  slice.lineTo(R + 0.15, 0)
  slice.absarc(0, 0, R + 0.15, 0, Math.PI / 2, false)
  slice.lineTo(-0.55, R + 0.15)
  slice.closePath()
  const dish = new Mesh(new ExtrudeGeometry(slice, { depth: 0.08, bevelEnabled: false, curveSegments: 48 }), new MeshStandardMaterial({ color: c.deep, roughness: 0.6, metalness: 0.05, envMapIntensity: 0.5 }))
  dish.geometry.rotateX(-Math.PI / 2)
  dish.receiveShadow = true
  const compass = kit.custom(dish, { at: [OX, 0, OZ] })
  const arc = Array.from({ length: 33 }, (_, i) => [OX + R * Math.cos((i * Math.PI) / 64), 0.11, OZ - R * Math.sin((i * Math.PI) / 64)])
  const rim = kit.path(arc, { color: c.muted, width: 0.025, smooth: true, segments: 96 })
  const rimLabel = kit.label({ at: [OX + R * 0.92 + 0.2, 0.2, OZ - R * 0.39], anchor: 'left', size: 's', style: 'plain', color: c.muted, text: t('length 1', 'longueur 1') })

  // An arrow lying on the table. aim() sets its start, direction, length and thickness.
  function arrow(color) {
    const holder = kit.group()
    const shaft = kit.block({ parent: holder, size: [1, 0.12, 0.15], color, radius: 0.03 })
    const tip = new Mesh(new ConeGeometry(0.19, 0.46, 24), new MeshStandardMaterial({ color, roughness: 0.46, metalness: 0.05, envMapIntensity: 0.5 }))
    tip.geometry.rotateZ(-Math.PI / 2)
    tip.castShadow = true
    const head = kit.custom(tip, { parent: holder })
    return {
      holder,
      parts: [shaft, head],
      aim(x, z, angle, length, y = 0.2) {
        const size = Math.min(1, length / 1.1)
        const body = Math.max(0.01, length - 0.42 * size)
        shaft.place(body / 2, 0, 0)
        shaft.object.scale.set(body, size, size)
        head.place(length - 0.23 * size, 0, 0).size(size)
        holder.place(x, y, z).turn(0, angle, 0)
        return holder
      },
    }
  }
  const raw = arrow(c.value)
  const unit = arrow(c.value)
  const sources = [arrow(c.memory), arrow(c.memory)]
  const small = kit.path(
    Array.from({ length: 17 }, (_, i) => [MX + U * Math.cos((i * Math.PI) / 32), 0.14, OZ - U * Math.sin((i * Math.PI) / 32)]),
    { color: c.text, width: 0.02, smooth: true },
  )

  // Shadows of the photo's arrow on each caption's arrow.
  const shadows = [
    kit.block({ at: [OX, 0.2, OZ + 0.32], size: [1, 0.22, 0.26], color: c.value }),
    kit.block({ at: [OX - 0.32, 0.2, OZ], size: [0.26, 0.22, 1], color: c.value }),
  ]
  const drops = [0, 1].map(() => kit.block({ at: [OX, 0.16, OZ], size: [1, 0.03, 0.03], color: c.text, shadow: false }))
  const scoreLabels = [
    kit.label({ at: [OX + 0.6 * R, 0.3, OZ + 0.56], anchor: 'top', size: 'l', text: n(0.6) }),
    kit.label({ at: [OX - 0.56, 0.3, OZ - 0.8 * R], anchor: 'right', size: 'l', text: n(0.8) }),
  ]
  const slab = (x, w, text) => kit.block({ at: [x, 0.12, 4.65], size: [w, 0.24, 0.8], color: c.base, text, textSize: 0.46 })
  const slabs = [slab(-4, 4.2, '√(3² + 4²) = 5'), slab(1.6, 5.6, `${pair(3, 4)} / 5 = ${pair(0.6, 0.8)}`)]
  const lengthName = kit.label({ at: [-4, 0.24, 4.2], anchor: 'bottom', size: 's', style: 'plain', color: c.muted, text: t('length', 'longueur') })
  const sum = kit.label({ at: [4.6, 0.3, 4.6], anchor: 'left', text: `${n(0.6)} + ${n(0.8)}\n= ${n(1.4)}` })
  // The doubled arrow takes the same way to the compass.
  const echo = arrow(c.value)

  // ---- Training board: 4 photos, 4 captions, 16 scores ----------------------------------------------------
  const BX = (col) => -1.4 + col * 1.78
  const BZ = (row) => -1.35 + row * 1.42
  const names = ['dog', 'train', 'house', 'puppy']
  const boardPhotos = names.map((name, i) => photoCard(name, [-3.4, 0, BZ(i) + 0.05], 1.42))
  const boardTexts = [DOG, TRAIN, t('a house', 'une maison'), t('a puppy', 'un chiot')].map((text, i) => {
    const sign = caption(text.replace(' ', '\n'), [BX(i), 0.12, -2.95], 1.62, 1.06, 0.4)
    return sign
  })
  const before = [
    [0.42, 0.35, 0.51, 0.38],
    [0.47, 0.33, 0.43, 0.52],
    [0.36, 0.54, 0.44, 0.31],
    [0.45, 0.39, 0.28, 0.41],
  ]
  const after = [
    [0.93, 0.12, 0.08, 0.34],
    [0.11, 0.95, 0.16, 0.07],
    [0.09, 0.15, 0.94, 0.13],
    [0.39, 0.06, 0.12, 0.91],
  ]
  const TALL = 1.05
  const bars = before.map((line, row) =>
    line.map((_, col) => kit.block({ at: [BX(col), TALL / 2, BZ(row)], size: [1.3, TALL, 1.02], color: c.base, text: '', textSize: 0.42 })),
  )
  const count = kit.label({ at: [BX(3) + 1.2, 0.3, BZ(0)], anchor: 'left', text: t('4 × 4\n= 16 scores', '4 × 4\n= 16 scores') })
  const good = kit.label({ at: [BX(3) + 1.2, 0.3, BZ(1.2)], anchor: 'left', color: c.compute, text: t('4 matched\npairs', '4 bonnes\npaires') })
  const others = kit.label({ at: [BX(3) + 1.2, 0.3, BZ(2.4)], anchor: 'left', color: c.muted, text: t('12 others', '12 autres') })
  const verdict = kit.label({ at: [BX(0), 0.2, BZ(3) + 0.72], anchor: 'top', color: c.alert, text: t('true, but marked wrong', 'vrai, mais compté faux') })
  const hammer = kit.block({ at: [BX(0), 1.9, BZ(3)], size: [1.36, 0.3, 1.08], color: c.alert, text: t('wrong', 'faux'), textSize: 0.4 })

  const top = [0, 0, -3.3, 1.8, 0.9, -3]
  const side = [5.2, 0, 2.2, 7.1, 0.9, 2.9]
  const start = { on: [[-6.6, 0, -0.5, -0.5, 1.2, 2.2]], yaw: -6, pitch: 56 }
  const machines = { on: [[-7.5, 0, -1.8, -6, 1, 3.3], encoders, outputs], yaw: -4, pitch: 60 }
  const shared = { on: [encoders, outputs, compass, side, top], yaw: 0, pitch: 68, pad: 0.03 }
  const joined = { on: [[-6.95, 0, -1.8, -6, 0.9, 3.4], outputs, compass, side, top], yaw: 0, pitch: 68, pad: 0.03 }
  const steps = { on: [map, mapNames, [-1.4, 0, 0, 2.9, 0.3, 1.1]], yaw: 0, pitch: 76 }
  const all = { on: [map, slabs, compass, side, top], yaw: 0, pitch: 76, pad: 0.03 }
  const closing = { ...all, on: [...all.on, sum] }
  const board = { on: [boardPhotos, boardTexts, bars, count, good, others, verdict], yaw: 0, pitch: 62, pad: 0.04 }

  const targetCos = () => {
    const length = Math.hypot(px.target, py.target)
    return [px.target / length, py.target / length]
  }
  const choose = (x, y, message) => ({
    on: () => px.target === x && py.target === y,
    run() {
      const same = px.target === x && py.target === y
      kit.goto(2, 4)
      px.to(same ? 3 : x)
      py.to(same ? 4 : y)
      kit.say(
        same
          ? t('Back to [3, 4]. Length 5, scores 0.6 and 0.8: “a dog” wins.', 'Retour à [3 ; 4]. Longueur 5, scores 0,6 et 0,8 : « un chien » gagne.')
          : message,
      )
    },
  })

  return {
    steps: [
      {
        title: t('One encoder for each kind of input', 'Un encodeur par type de donnée'),
        beats: [
          {
            shot: start,
            say: t(
              'A photo is made of pixels, a caption is made of words. Nothing lets you compare them directly.',
              'Une photo est faite de pixels, une légende est faite de mots. Rien ne permet de les comparer directement.',
            ),
          },
          {
            shot: machines,
            say: t(
              'Each kind of input gets its own **encoder**, a network that turns it into a row of numbers, a vector.',
              'Chaque type de donnée a son **encodeur** : un réseau qui en fait une suite de nombres, un vecteur.',
            ),
          },
          {
            shot: shared,
            say: t(
              'Trained separately, they use **different codes**. The first number says “train” for one and “dog” for the other.',
              'Entraînés séparément, ils ont **deux codes différents**. Le premier nombre dit « train » pour l’un, « chien » pour l’autre.',
            ),
          },
          {
            shot: joined,
            say: t(
              'Learned **projections** bring both codes into one shared space. The same direction now has the same meaning.',
              'Des **projections** apprises amènent les deux codes dans un espace commun. Une même direction a alors le même sens.',
            ),
          },
        ],
      },
      {
        title: t('Compare directions, not lengths', 'Comparer les directions'),
        beats: [
          {
            shot: steps,
            say: t(
              'The photo gives [3, 4]: 3 steps toward “train”, 4 toward “dog”. The arrow has a **length of 5**.',
              'La photo donne [3 ; 4] : 3 pas vers « train », 4 vers « chien ». La flèche a une **longueur de 5**.',
            ),
          },
          {
            shot: all,
            say: t(
              'Divide both numbers by 5: [0.6, 0.8]. The arrow now has **length 1**. Only its direction is left.',
              'Divise les deux nombres par 5 : [0,6 ; 0,8]. La flèche a une **longueur de 1**. Il ne reste que sa direction.',
            ),
          },
          {
            say: t(
              'This arrow’s shadow on each caption’s arrow is the **cosine**: 0.6 for “a train”, 0.8 for “a dog”. The dog wins.',
              'L’ombre de cette flèche sur chaque légende est le **cosinus** : 0,6 pour « un train », 0,8 pour « un chien ». Le chien gagne.',
            ),
          },
          {
            say: t(
              'Double the arrow: [6, 8], length 10. After the division it lands on the **same point**. Being long earns nothing.',
              'Double la flèche : [6 ; 8], longueur 10. Après division, elle tombe **au même point**. Être longue ne rapporte rien.',
            ),
          },
        ],
      },
      {
        title: t('Learn from pairs', 'Apprendre avec des paires'),
        beats: [
          {
            shot: board,
            say: t(
              'To train both encoders, compare 4 photos with 4 captions. The **16 scores** are almost random at first.',
              'Pour entraîner les encodeurs, on compare 4 photos à 4 légendes. Au départ, les **16 scores** tombent presque au hasard.',
            ),
          },
          {
            say: t(
              'The true pairs form the **diagonal**. Each one should beat its whole row, then its whole column.',
              'Les vraies paires forment la **diagonale**. Chacune doit battre toute sa ligne, puis toute sa colonne.',
            ),
          },
          {
            say: t(
              '**Training** adjusts both encoders. Little by little, these 4 scores go up and the 12 others go down.',
              '**L’entraînement** ajuste les deux encodeurs. Peu à peu, ces 4 scores montent et les 12 autres baissent.',
            ),
          },
          {
            say: t(
              'The puppy is also a dog, yet the rule marks “a dog” as **wrong**. The signal contradicts itself.',
              'Le chiot est aussi un chien, mais la règle compte « un chien » comme **faux**. Le signal se contredit.',
            ),
          },
          {
            shot: closing,
            say: t(
              'Back to our photo: 0.8 beats 0.6. These scores rank captions. They are **not probabilities**: their sum is 1.4.',
              'Retour à notre photo : 0,8 bat 0,6. Ces scores classent les légendes. Ce ne sont **pas des probabilités** : leur somme fait 1,4.',
            ),
          },
        ],
      },
    ],
    explore: [2, 4, 1],
    hint: t(
      'Click a tile of the map to move the photo’s arrow. Can you make “a train” win? Can you get a tie?',
      'Touche une case de la carte pour déplacer la flèche de la photo. Peux-tu faire gagner « un train » ? Obtenir une égalité ?',
    ),
    buttons: [
      {
        label: t('Double it: [6, 8]', 'Doubler : [6 ; 8]'),
        ...choose(
          6,
          8,
          t('The length goes from 5 to 10. The direction is the same, so the scores stay at 0.6 and 0.8.', 'La longueur passe de 5 à 10. La direction est la même, donc les scores restent 0,6 et 0,8.'),
        ),
      },
      {
        label: t('Move to [4, 4]', 'Passer à [4 ; 4]'),
        ...choose(4, 4, t('As much train as dog: both scores are about 0.71. It is a tie.', 'Autant de train que de chien : les deux scores valent environ 0,71. Égalité.')),
      },
      {
        label: t('Move to [4, 3]', 'Passer à [4 ; 3]'),
        ...choose(4, 3, t('The arrow leans toward “a train”, which wins with 0.8 against 0.6.', 'La flèche penche vers « un train », qui gagne avec 0,8 contre 0,6.')),
      },
      {
        label: t('Shrink to [0, 0]', 'Réduire à [0 ; 0]'),
        ...choose(0, 0, t('Length 0: you cannot divide by 0. This vector has no direction, so it has no score.', 'Longueur 0 : on ne peut pas diviser par 0. Ce vecteur n’a pas de direction, donc pas de score.')),
      },
    ],
    pick(key, cell) {
      if (key !== 'map') return
      const x = cell % 9
      const y = 8 - Math.floor(cell / 9)
      kit.goto(2, 4)
      px.to(x)
      py.to(y)
      if (!x && !y) {
        kit.say(t('[0, 0] has no direction, so it has no score.', '[0 ; 0] n’a pas de direction, donc pas de score.'))
        return
      }
      const [a, b] = targetCos()
      const winner = Math.abs(a - b) < 1e-9 ? t('It is a tie.', 'Égalité.') : a > b ? t('“A train” wins.', '« Un train » gagne.') : t('“A dog” wins.', '« Un chien » gagne.')
      kit.say(`${pair(x, y)}${t(': length ', ' : longueur ')}${n(Math.hypot(x, y))}, scores ${n(a)}${t(' and ', ' et ')}${n(b)}. ${winner}`)
    },
    reset() {
      px.set(3)
      py.set(4)
    },
    update(k) {
      // The doubling of step 2 uses the same arrow as the learner's own settings.
      const doubled = k.step === 1 ? 1 + k(1, 3, 0.18, 0.5) : 1
      const arrived = (setting) => (Math.abs(setting.value - setting.target) < 0.01 ? setting.target : setting.value)
      const [x, y] = [arrived(px) * doubled, arrived(py) * doubled]
      const size = Math.hypot(x, y)
      const alive = clamp(size * 3 - 0.1) // 0 when the vector has no direction.
      const angle = size > 0.02 ? Math.atan2(y, x) : Math.atan2(4, 3)
      const cos = size > 0.02 ? [x / size, y / size] : [0, 0]

      const training = k(2, 0, 0, 0.12) * (1 - k(2, 4, 0, 0.12)) // The board replaces the compass.
      const math = 1 - training
      const mapped = k(1, 0, 0.04, 0.16) * math // The map replaces the encoders.
      const machine = 1 - k(1, 0, 0, 0.12)

      // ---- Step 1. Encoders, then two codes on one compass.
      const read = [k(0, 1, 0.17, 0.24), k(0, 1, 0.46, 0.54), k(0, 1, 0.52, 0.6)]
      const give = [k(0, 1, 0.3, 0.42), k(0, 1, 0.66, 0.78), k(0, 1, 0.72, 0.84)]
      const depart = k(0, 2, 0.04, 0.2)
      const room = k(0, 3, 0.02, 0.2)
      const pressed = k(0, 3, 0.2, 0.34)
      const leaves = k(0, 3, 0.4, 0.56)
      encoders.forEach((block, i) => {
        const work = bump(k.raw(0, 1, i ? 0.5 : 0.14, i ? 0.86 : 0.46), 0.25)
        block.move(-ROOM * room, 0.08 * work, 0).fade(k(0, 1, 0.02, 0.12) * machine).glow(0.8 * work)
      })
      wires.forEach((path, i) => {
        const shown = i < 3 ? read[i] : give[i - 3]
        path.move(i < 3 ? 0 : -ROOM * room, 0, 0).draw(shown).fade(shown * machine * (i < 3 ? 1 - depart : 1)).flow(k.seconds * 0.6, k.on(0, 1) && shown > 0.5 ? 1 : 0)
      })
      const swap = k(0, 3, 0.56, 0.86)
      outputs.forEach((block, i) => {
        if (i) block.write(leaves > 0 === (i === 1) ? pair(1, 0) : pair(0, 1))
        if (!i) block.write(pair(x, y, 1))
        const told = i ? k.raw(0, 2, 0.68, 0.96) : k.raw(0, 2, 0.54, 0.82)
        block.glow(0.5 * bump(told, 0.3)).move(-1.2 * (1 - give[i]) - ROOM * room * (1 - leaves), 0, 0).fade(give[i] * machine)
      })
      codes.forEach((label, i) =>
        label
          .write(i && leaves > 0 ? order[0] : order[i], i && !leaves ? c.alert : c.text)
          .move(leaves > 0 ? -0.35 : 0, 0, 0)
          .fade(k(0, 2, 0.54 + 0.14 * i, 0.64 + 0.14 * i) * (1 - k(0, 3, 0, 0.06) + k(0, 3, 0.58, 0.66)) * machine),
      )
      // The raw vectors slide under the projection and come out in the shared code.
      press.forEach((block) => {
        const settled = k(0, 3, 0.56, 0.64)
        block
          .move(0, 1.6 * (1 - pressed) + 0.46 * (1 - settled), 0)
          .fade(k(0, 3, 0.16, 0.24) * machine)
          .glow(0.6 * bump(k.raw(0, 3, 0.32, 0.6), 0.25))
      })
      exits.forEach((path) => path.draw(k(0, 3, 0.56, 0.62)).fade(k(0, 3, 0.55, 0.58) * machine))

      // ---- The compass and its captions. They first sit on each other's place.
      const present = (1 - k(1, 0, 0, 0.1) + k(1, 1, 0, 0.14)) * math
      const opened = k(0, 2, 0, 0.1) * present
      const rows = k(0, 1, 0, 0.17) // From face to face to one row each.
      question.fade(1 - rows)
      compass.fade(kit.flat ? 0 : opened)
      rim.fade(opened)
      rimLabel.fade(opened * k(1, 1, 0.76, 0.86) * clamp((angle - 0.4) * 8 - 1))
      const turn = [mix(Math.PI / 2, 0, swap), mix(0, Math.PI / 2, swap)]
      sources.forEach((item, i) => {
        const grow = k(0, 2, 0.06 + 0.06 * i, 0.36 + 0.06 * i)
        item.aim(OX, OZ, turn[i], Math.max(0.05, R * grow), 0.18).fade(opened * clamp(grow * 8))
        const far = R + 0.95 + (i ? 1.3 : -2.3) * Math.sin(Math.PI * swap)
        const [gx, gz] = [OX + far * Math.cos(turn[i]), OZ - (far + 0.1) * Math.sin(turn[i])]
        const hop = 0.4 * Math.sin(Math.PI * swap) + 1.2 * Math.sin(Math.PI * grow)
        captions[i]
          .place(mix(mix(FIRST[i + 1][0], HOME[i + 1][0], rows), gx, grow), 0.26 + hop, mix(mix(FIRST[i + 1][2], HOME[i + 1][2], rows), gz, grow))
          .size(mix(1.25, 1, rows))
          .fade(present)
      })

      // ---- The photo follows the tip of its arrow.
      const landed = k(0, 2, 0.16, 0.48)
      const divide = k(1, 1, 0.2, 0.46)
      const travel = k(1, 1, 0.54, 0.84)
      const tip = (ox, length, a = angle) => [ox + length * Math.cos(a), OZ - length * Math.sin(a)]
      const rawLength = size * U
      const onCompass = k.step === 0 ? landed : k.step === 1 && k.beat === 0 ? 1 - k(1, 0, 0, 0.2) : travel * alive
      const homeAt = [mix(FIRST[0][0], HOME[0][0], rows), mix(FIRST[0][2], HOME[0][2], rows)]
      // The card touches the tip with its lower left corner, so it hides neither the arrow nor a caption.
      const corner = tip(OX, R, clamp(angle, 0.42, 1.15))
      const far = [corner[0] + 1.08, corner[1] - 0.8]
      const nearBy = tip(MX, rawLength + 0.85)
      const from = k.step === 0 ? homeAt : nearBy
      const cardSize = k.step === 0 ? mix(1.4, 1, rows) : mix(0.8, 1, onCompass)
      photo
        .place(mix(from[0], far[0], onCompass), mix(mix(0.6, 0.45, rows), 0.45, onCompass) + 1.2 * Math.sin(Math.PI * onCompass), mix(from[1], far[1], onCompass))
        .size(cardSize)
        .fade(math)
      if (k.on(0, 0)) {
        photo.lift(0.25 * bump(k.raw(0, 0, 0.12, 0.5), 0.3))
        captions.forEach((card, i) => card.lift(0.25 * bump(k.raw(0, 0, 0.46 + i * 0.1, 0.84 + i * 0.1), 0.3)).glow(0.5 * bump(k.raw(0, 0, 0.46 + i * 0.1, 0.84 + i * 0.1), 0.3)))
      }

      // ---- Step 2. Three steps right, four steps up, then the arrow and its length.
      map.fade(mapped)
      mapNames.forEach((label) => label.fade(mapped))
      const counted = k(1, 0, 0.18, 0.56) * (Math.round(x) + Math.round(y))
      const [ix, iy] = [Math.round(x), Math.round(y)]
      for (let i = 1; i <= 8; i++) {
        map.set(map.index(i, 8), { color: c.value, amount: i <= ix ? 0.5 * clamp(counted - i + 1) : 0 })
        map.set(map.index(Math.min(8, ix), 8 - i), { color: c.value, amount: i <= iy ? 0.5 * clamp(counted - ix - i + 1) : 0 })
      }
      map.set(map.index(Math.min(8, ix), 8 - Math.min(8, iy)), { color: c.value, amount: k(1, 0, 0.5, 0.58) * alive })
      const drawn = k(1, 0, 0.58, 0.78)
      raw.aim(MX, OZ, angle, Math.max(0.02, rawLength * drawn), 0.22).fade(mapped * clamp(drawn * 8) * alive)
      raw.parts.forEach((part) => part.dim(0.72 * (k(1, 1, 0.12, 0.2) - k(1, 1, 0.84, 0.94))))
      const high = clamp(x - 4.5) // Far to the right, the numbers go above the tip.
      point.write(pair(x, y, 1)).place(MX + x * U + mix(0.32, -0.9, high), 0.2, OZ - y * U + mix(0.16, -0.62, high)).fade(k(1, 0, 0.5, 0.58) * mapped)
      const numbers = [x, y].map((v) => n(v, 1))
      const parked = k(1, 1, 0, 0.16)
      const [sx, sz] = [mix(0.75, -4, parked), mix(0.6, 4.65, parked)]
      slabs[0].write(`√(${numbers[0]}² + ${numbers[1]}²) ${equals(size)} ${n(size)}`).place(sx, 0.12, sz).fade(k(1, 0, 0.76, 0.86) * math)
      lengthName.place(sx, 0.24, sz - 0.45).fade(k(1, 0, 0.76, 0.86) * math)

      slabs[1].write(`${pair(x, y, 1)} / ${n(size)} ${equals(...cos)} ${size > 0.02 ? pair(...cos) : '?'}`).fade(k(1, 1, 0.3, 0.42) * math)

      // Dividing by the length brings the tip onto a circle of radius 1. The compass is that circle, enlarged.
      small.fade(mapped * k(1, 1, 0.06, 0.16))
      const step0 = k.step === 0
      const origin = step0 ? OX : mix(MX, OX, travel)
      const length = step0 ? R * landed : mix(mix(rawLength, U, divide), R, travel)
      const there = step0 ? opened * clamp(landed * 8) : k.step === 1 && k.beat === 0 ? 1 - k(1, 0, 0, 0.1) : 1
      const showUnit = k.step === 1 && k.beat === 0 ? [OX, R] : [origin, length]
      unit.aim(showUnit[0], OZ, angle, Math.max(0.02, showUnit[1]), mix(0.26, 0.24, travel) + 0.8 * Math.sin(Math.PI * travel) * (k.step === 1 ? 1 : 0)).fade(there * math * alive)
      unit.parts.forEach((part) => part.glow(0.6 * bump(k.raw(1, 3, 0.78, 1), 0.3)))
      const again = [k(1, 3, 0.52, 0.64), k(1, 3, 0.64, 0.84)]
      echo
        .aim(mix(MX, OX, again[1]), OZ, angle, Math.max(0.02, mix(mix(rawLength, U, again[0]), R, again[1])), 0.27 + 0.8 * Math.sin(Math.PI * again[1]))
        .fade(k.on(1, 3) ? clamp(k.raw(1, 3, 0.5, 0.54)) * (1 - k(1, 3, 0.84, 0.9)) * alive : 0)

      // The shadows are the two cosines.
      const cast = [k(1, 2, 0.14, 0.42), k(1, 2, 0.46, 0.74)]
      const decided = k(1, 2, 0.8, 0.9)
      const best = Math.max(...cos)
      shadows.forEach((bar, i) => {
        const long = Math.max(0.01, R * cos[i] * cast[i])
        const wins = decided * (best - cos[i] < 0.005 ? 1 : 0) * alive
        if (i) {
          bar.object.scale.z = long
          bar.place(OX - 0.32, 0.2, OZ - long / 2)
        } else {
          bar.object.scale.x = long
          bar.place(OX + long / 2, 0.2, OZ + 0.32)
        }
        bar.fade(clamp(cast[i] * 10) * math * alive).tone(c.compute, wins).glow(0.3 * wins)
        const text = size > 0.02 ? n(cos[i]) : '?'
        scoreLabels[i]
          .write(text, wins > 0.5 ? c.compute : c.text)
          .place(i ? OX - 0.56 : OX + R * Math.min(0.9, cos[0]), 0.3, i ? OZ - R * cos[1] : OZ + 0.56)
          .fade(clamp(cast[i] * 4 - 3) * math)
        // A thin line from the tip to the caption's arrow.
        const [tx, tz] = [OX + R * cos[0], OZ - R * cos[1]]
        const span = Math.max(0.01, (i ? tx - OX : OZ - tz) * k(1, 2, i ? 0.46 : 0.14, i ? 0.56 : 0.24))
        drops[i].object.scale.x = span
        if (i) drops[i].place(tx - span / 2, 0.16, tz)
        else drops[i].place(tx, 0.16, tz + span / 2).turn(0, Math.PI / 2, 0)
        drops[i].fade(0.7 * clamp(k(1, 2, i ? 0.44 : 0.12, i ? 0.5 : 0.18)) * math * alive)
        captions[i].tone(c.compute, k.step === 0 ? 0 : wins * 0.85)
      })
      sum.write(size > 0.02 ? `${n(cos[0])} + ${n(cos[1])}\n${equals(...cos)} ${n(cos[0] + cos[1])}` : '?').fade(k(2, 4, 0.6, 0.72) * alive)

      // ---- Step 3. The training board.
      const grow = k(2, 0, 0.26, 0.86)
      const learn = k(2, 2, 0.2, 0.85)
      const lift = k(2, 3, 0.16, 0.36)
      const hit = k(2, 3, 0.5, 0.64)
      const conflict = k(2, 3, 0.08, 0.18)
      // The board is read row by row, then column by column.
      const reading = [k.raw(2, 1, 0.24, 0.58), k.raw(2, 1, 0.62, 0.96)]
      const scan = reading.map((r) => bump(r, 0.08))
      const chosen = (way, i) => bump(clamp(reading[way] * 4 - i), 0.12)
      const unread = (row, col) => Math.max(scan[0] * (1 - chosen(0, row)), scan[1] * (1 - chosen(1, col)))
      boardPhotos.forEach((card, i) => card.fade(training * k(2, 0, 0.08 + i * 0.03, 0.18 + i * 0.03)))
      boardTexts.forEach((card, i) => card.fade(training * k(2, 0, 0.12 + i * 0.03, 0.22 + i * 0.03)))
      bars.forEach((line, row) =>
        line.forEach((bar, col) => {
          const up = stagger(grow, row * 4 + col, 16, 0.6)
          let value = mix(before[row][col], after[row][col], learn)
          const twin = row === 3 && col === 0
          if (twin) value = mix(mix(value, 0.86, lift), 0.31, hit)
          const pairUp = row === col ? k(2, 1, 0.08, 0.2) : 0
          bar
            .stretch(value * up)
            .write(up > 0.9 ? two(value) : '')
            .fade(training * clamp(up * 12))
            .tone(twin && conflict > 0 ? c.alert : c.compute, twin ? conflict * 0.9 : pairUp)
          if (twin && conflict) bar.glow(0.3 * conflict)
          else bar.dim(Math.max(0.55 * conflict, 0.65 * unread(row, col)))
        }),
      )
      boardPhotos.forEach((card, i) => card.dim(Math.max(i < 3 ? 0.6 * conflict : 0, 0.65 * scan[0] * (1 - chosen(0, i)))))
      boardTexts.forEach((card, i) => card.dim(Math.max(i ? 0.6 * conflict : 0, 0.65 * scan[1] * (1 - chosen(1, i)))))
      count.fade(training * k(2, 0, 0.8, 0.9))
      good.fade(training * k(2, 1, 0.16, 0.26))
      others.fade(training * k(2, 2, 0.12, 0.22))
      const raised = k(2, 3, 0.74, 0.88)
      hammer.place(BX(0), mix(mix(2.1, TALL * 0.31 + 0.15, hit), 1.7, raised), BZ(3)).fade(training * k(2, 3, 0.38, 0.48) * (1 - raised))
      verdict.fade(training * k(2, 3, 0.64, 0.74))
    },
  }
}

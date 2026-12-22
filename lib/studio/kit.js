// Building blocks for the 3D lessons. docs/scenes.md explains how to compose them.
//
// Every item returns to its resting state before each frame. A scene's update() therefore describes one
// instant and nothing else, so scrubbing backwards always shows the same picture as playing forwards.
import {
  Box3,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  ConeGeometry,
  CurvePath,
  CylinderGeometry,
  Group,
  InstancedMesh,
  LinearFilter,
  LineCurve3,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  QuadraticBezierCurve3,
  SRGBColorSpace,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  TubeGeometry,
  Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { bump, clamp, ease, mix, stagger } from './math.js'
export { bump, clamp, ease, mix, stagger }

// One color, one meaning, in all lessons.
export const colors = {
  value: '#ffb057', // a number that travels or changes
  compute: '#46e0be', // circuits that calculate, and correct results
  memory: '#6db5ff', // anything that stores
  weight: '#b9a0ff', // learned parameters
  alert: '#ff6b7a', // waiting, waste, error
  text: '#f3faff',
  muted: '#9db8c7',
  base: '#2f4d66', // inactive block
  deep: '#152b3e', // recess, chip body
  plate: '#11304a', // ground and back panel
  metal: '#a9c0cc',
  copper: '#c98650',
}

const FONT = '"DM Sans", system-ui, sans-serif'
const vec = (p) => (p instanceof Vector3 ? p.clone() : new Vector3(...p))
const lines = (text) =>
  (Array.isArray(text) ? [text] : String(text).split('\n')).map((row) =>
    (Array.isArray(row) ? row : [row]).map((s) => (Array.isArray(s) ? s : [String(s), null])),
  )
const keyOf = (text) => (Array.isArray(text) ? JSON.stringify(text) : String(text))

function writeRows(pen, rows, x, y, size, leading, color) {
  rows.forEach((row, i) => {
    const total = row.reduce((sum, [s]) => sum + pen.measureText(s).width, 0)
    let left = x - total / 2
    for (const [s, tint] of row) {
      pen.fillStyle = tint || color
      pen.fillText(s, left, y + (i - (rows.length - 1) / 2) * size * leading)
      left += pen.measureText(s).width
    }
  })
}

// Keep a number with its unit, and French punctuation with its word, when a sentence wraps.
const units = '%|°C|[kMGT]?(?:B|o|b|bit|W|Wh|J|V|Hz)(?:/s)?|[kMGT]?FLOPs?(?:/s)?|ms|µs|ns|nm|mm|s|h|m'
const tidy = (text, french) => {
  if (typeof text !== 'string') return text
  text = text
    .replaceAll('\u202f', '\u00a0')
    .replace(new RegExp(`(\\d) (?=(?:${units})(?![\\p{L}\\d]))`, 'gu'), '$1\u00a0')
  if (!french) return text
  return text
    .replace(/ (?=[:;?!»])/g, '\u00a0')
    .replaceAll('« ', '«\u00a0')
    .replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0')
}

export function createKit({ scene, doc, lang, flat, hooks }) {
  const root = new Group()
  scene.add(root)
  const items = []
  const targets = []
  const geometries = new Map()
  const shared = (key, make) => {
    if (!geometries.has(key)) geometries.set(key, make())
    return geometries.get(key)
  }
  const en = lang === 'en'
  const t = (english, french) => tidy(en ? english : french, !en)
  const locale = en ? 'en-US' : 'fr-FR'
  const n = (value, digits = 2) =>
    (Object.is(value, -0) ? 0 : value).toLocaleString(locale, { maximumFractionDigits: digits }).replace('-', '−').replaceAll('\u202f', '\u00a0')

  // ---- Items ---------------------------------------------------------------------------------------------

  class Item {
    constructor(object, options = {}) {
      this.object = object
      this.owner = options.parent instanceof Item ? options.parent : null
      ;(this.owner?.object ?? options.parent ?? root).add(object)
      if (options.at) object.position.set(...options.at)
      if (options.turn) object.rotation.set(...options.turn)
      this.rest = {
        position: object.position.clone(),
        rotation: object.rotation.clone(),
        scale: object.scale.clone(),
      }
      this.reset()
      if (options.pick !== undefined) {
        object.userData.pickKey = options.pick
        targets.push(object)
      }
      items.push(this)
    }
    reset() {
      this.object.position.copy(this.rest.position)
      this.object.rotation.copy(this.rest.rotation)
      this.object.scale.copy(this.rest.scale)
      this.opacity = 1
      this.shade = 0
      this.light = 0
      this.tint = null
      this.tintAmount = 0
    }
    // Offset from the resting position.
    move(x = 0, y = 0, z = 0) {
      this.object.position.set(this.rest.position.x + x, this.rest.position.y + y, this.rest.position.z + z)
      return this
    }
    // Absolute position in the parent. Accepts a point from path.at().
    place(x, y, z) {
      if (x instanceof Vector3) this.object.position.copy(x)
      else if (Array.isArray(x)) this.object.position.set(...x)
      else this.object.position.set(x, y, z)
      return this
    }
    lift(y) {
      this.object.position.y += y
      return this
    }
    turn(x = 0, y = 0, z = 0) {
      this.object.rotation.set(this.rest.rotation.x + x, this.rest.rotation.y + y, this.rest.rotation.z + z)
      return this
    }
    size(k) {
      this.object.scale.copy(this.rest.scale).multiplyScalar(Math.max(k, 0.0001))
      return this
    }
    fade(k) {
      this.opacity = clamp(k)
      return this
    }
    show(visible) {
      this.opacity = visible ? 1 : 0
      return this
    }
    dim(k) {
      this.shade = Math.max(this.shade, clamp(k))
      return this
    }
    glow(k) {
      this.light = clamp(k)
      return this
    }
    // Blend from the resting color to another one.
    tone(color, k = 1) {
      this.tint = color
      this.tintAmount = clamp(k)
      return this
    }
    get alpha() {
      return this.opacity * (this.owner ? this.owner.alpha : 1)
    }
    get dimmed() {
      return Math.max(this.shade, this.owner ? this.owner.dimmed : 0)
    }
    within(item) {
      return this === item || !!this.owner?.within(item)
    }
    commit() {
      this.object.visible = this.alpha > 0.004
    }
    // Resting position in world space.
    get center() {
      root.updateMatrixWorld(true)
      return this.object.getWorldPosition(new Vector3())
    }
  }

  const scratch = new Color()
  const ink = new Color('#0b1b29')
  function paintMaterial(item, material, base) {
    material.color.copy(base)
    if (item.tint) material.color.lerp(scratch.set(item.tint), item.tintAmount)
    if (material.emissive) {
      material.emissive.copy(material.color)
      material.emissiveIntensity = 0.04 + item.light * 0.5
    }
    material.color.lerp(ink, item.dimmed * 0.72)
    if (material.emissive) material.emissiveIntensity *= 1 - item.dimmed * 0.9
    const alpha = item.alpha
    const transparent = alpha < 0.996
    if (material.transparent !== transparent && !material.userData.alwaysTransparent) {
      material.transparent = transparent
      material.needsUpdate = true
    }
    material.opacity = alpha
    material.depthWrite = alpha > 0.5
    // A shadow cannot fade, so it comes and goes when the object is half visible.
    if (item.mesh && item.shadow !== undefined) item.mesh.castShadow = item.shadow && alpha > 0.5
  }
  const surface = (color, options = {}) =>
    new MeshStandardMaterial({
      color,
      metalness: options.metal ?? 0.05,
      roughness: options.rough ?? 0.46,
      envMapIntensity: 0.5,
    })
  // Dark text on bright blocks, light text on dark ones.
  const inkOn = (color) => (0.3 * color.r + 0.59 * color.g + 0.11 * color.b > 0.22 ? '#0a1a27' : colors.text)

  // Text painted on a face of a block. It follows the block and shrinks to fit the face.
  class Print {
    constructor(parent, w, h, options) {
      this.w = w
      this.h = h
      this.options = options
      const k = Math.min(190, 900 / Math.max(w, h))
      this.canvas = Object.assign(doc.createElement('canvas'), {
        width: Math.max(8, Math.round(w * k)),
        height: Math.max(8, Math.round(h * k)),
      })
      this.scale = k
      this.texture = new CanvasTexture(this.canvas)
      this.texture.colorSpace = SRGBColorSpace
      this.texture.anisotropy = 8
      this.mesh = new Mesh(
        shared('plane' + [w, h], () => new PlaneGeometry(w, h)),
        new MeshBasicMaterial({ map: this.texture, transparent: true, depthWrite: false }),
      )
      this.mesh.material.userData.alwaysTransparent = true
      this.mesh.renderOrder = 3
      this.mesh.userData.print = this
      parent.add(this.mesh)
      this.key = null
    }
    set(text, color) {
      const key = keyOf(text) + color
      if (key === this.key) return
      this.key = key
      this.text = Array.isArray(text) ? text.flat().filter((s) => typeof s === 'string' && s[0] !== '#').join('') : String(text)
      const pen = this.canvas.getContext('2d')
      const rows = lines(text)
      const { width, height } = this.canvas
      pen.clearRect(0, 0, width, height)
      let size = (this.options.textSize ?? this.h * (rows.length > 1 ? 0.74 / rows.length : 0.56)) * this.scale
      const font = () => (pen.font = `700 ${size}px ${FONT}`)
      font()
      const widest = Math.max(...rows.map((row) => row.reduce((sum, [s]) => sum + pen.measureText(s).width, 0)))
      if (widest > width * 0.9) {
        size *= (width * 0.9) / widest
        font()
      }
      this.capHeight = (size * 0.7) / this.scale
      this.inkWidth = Math.min(widest, width * 0.9) / this.scale
      this.inkHeight = (size * 1.2 * rows.length) / this.scale
      pen.textBaseline = 'middle'
      writeRows(pen, rows, width / 2, height / 2 + size * 0.06, size, 1.2, color)
      this.texture.needsUpdate = true
    }
  }

  class Block extends Item {
    constructor(options) {
      const [w, h, d] = options.size
      super(new Group(), options)
      this.dimensions = [w, h, d]
      this.color = new Color(options.color ?? colors.base)
      this.options = options
      this.material = surface(this.color, options)
      const radius = Math.min(options.radius ?? 0.06, w * 0.3, h * 0.3, d * 0.3)
      this.mesh = new Mesh(
        options.round
          ? shared('cyl' + [w, h], () => new CylinderGeometry(w / 2, w / 2, h, 48))
          : shared('box' + [w, h, d, radius], () => new RoundedBoxGeometry(w, h, d, 3, radius)),
        this.material,
      )
      this.shadow = options.shadow ?? true
      this.mesh.castShadow = this.shadow
      this.mesh.receiveShadow = true
      this.mesh.userData.bounds = [w, h, d]
      this.mesh.userData.backdrop = options.backdrop
      this.object.add(this.mesh)
      this.face = options.face ?? 'top'
      this.initial = options.text
      if (options.text !== undefined) this.write(options.text)
      this.stretched = 1
    }
    reset() {
      super.reset()
      this.stretched = 1
      if (this.print && this.initial !== undefined) this.write(this.initial)
    }
    // Change the text on the face. Call it on every update when the text depends on time.
    write(text, color) {
      const [w, h, d] = this.dimensions
      if (!this.print) {
        const top = this.face === 'top'
        this.print = new Print(this.object, w, top ? d : h, this.options)
        if (top) this.print.mesh.rotation.x = -Math.PI / 2
        this.print.mesh.position.set(0, top ? h / 2 + 0.006 : 0, top ? 0 : d / 2 + 0.006)
      }
      this.wanted = text
      this.wantedColor = color ?? this.options.textColor
      return this
    }
    // Height from 0 to 1, anchored at the bottom. This is how bars grow.
    stretch(k) {
      this.stretched = Math.max(k, 0.002)
      return this
    }
    commit() {
      super.commit()
      if (!this.object.visible) return
      const h = this.dimensions[1]
      this.mesh.scale.y = this.stretched
      this.mesh.position.y = (-h * (1 - this.stretched)) / 2
      paintMaterial(this, this.material, this.color)
      if (this.print) {
        const face = scratch.copy(this.color)
        if (this.tint) face.lerp(new Color(this.tint), this.tintAmount)
        this.print.set(this.wanted, this.wantedColor ?? inkOn(face))
        if (this.face === 'top') this.print.mesh.position.y = h * (this.stretched - 0.5) + 0.006
        this.print.mesh.material.opacity = this.alpha * (1 - this.dimmed * 0.6)
      }
    }
    // Top of the block at rest, in the parent's coordinates.
    get top() {
      const p = this.rest.position
      return [p.x, p.y + this.dimensions[1] / 2, p.z]
    }
  }

  class Ball extends Item {
    constructor(options) {
      const r = options.r ?? 0.2
      super(new Group(), options)
      this.color = new Color(options.color ?? colors.value)
      this.material = surface(this.color, options)
      this.mesh = new Mesh(
        shared('ball' + r, () => new SphereGeometry(r, 32, 20)),
        this.material,
      )
      this.shadow = options.shadow ?? true
      this.mesh.castShadow = this.shadow
      this.object.add(this.mesh)
    }
    commit() {
      super.commit()
      if (this.object.visible) paintMaterial(this, this.material, this.color)
    }
  }

  class Holder extends Item {
    constructor(options = {}) {
      super(new Group(), options)
    }
  }

  // Any three.js mesh, managed like the other items. Its own color becomes the resting color.
  class Custom extends Item {
    constructor(mesh, options = {}) {
      super(new Group(), options)
      this.object.add(mesh)
      this.mesh = mesh
      this.material = mesh.material
      this.color = mesh.material.color.clone()
    }
    commit() {
      super.commit()
      if (this.object.visible) paintMaterial(this, this.material, this.color)
    }
  }

  // Text that keeps a constant size on screen whatever the camera does.
  const sizes = { s: 13, m: 15.5, l: 20, xl: 28 }
  class Label extends Item {
    constructor(options) {
      const canvas = doc.createElement('canvas')
      const texture = new CanvasTexture(canvas)
      texture.colorSpace = SRGBColorSpace
      texture.minFilter = LinearFilter
      texture.generateMipmaps = false
      const material = new SpriteMaterial({ map: texture, transparent: true, depthWrite: false, depthTest: false })
      const sprite = new Sprite(material)
      sprite.renderOrder = 20
      super(sprite, options)
      Object.assign(this, { canvas, texture, material, options })
      this.style = options.style ?? 'pill'
      this.px = typeof options.size === 'number' ? options.size : sizes[options.size ?? 'm']
      const anchors = { center: [0.5, 0.5], bottom: [0.5, 0], top: [0.5, 1], left: [0, 0.5], right: [1, 0.5] }
      sprite.center.set(...anchors[options.anchor ?? 'center'])
      this.pivot = sprite.center.clone()
      this.initial = options.text ?? ''
      this.initialColor = options.color ?? (this.style === 'solid' ? colors.value : colors.text)
      this.density = 2
      this.screenScale = 1
      if (options.to) {
        this.leader = new Mesh(
          shared('leader', () => new CylinderGeometry(1, 1, 1, 6)),
          new MeshBasicMaterial({ color: this.initialColor, transparent: true, depthWrite: false }),
        )
        this.leader.material.userData.alwaysTransparent = true
        this.leader.renderOrder = 19
        this.target = vec(options.to)
        ;(this.owner?.object ?? root).add(this.leader)
      }
      this.reset()
    }
    reset() {
      super.reset()
      if (this.canvas) this.write(this.initial, this.initialColor)
    }
    write(text, color = this.initialColor) {
      this.wanted = text
      this.wantedColor = color
      return this
    }
    // Space taken by the resting text. The camera reserves it.
    measure() {
      this.write(this.initial).draw()
      this.restWidth = this.cssWidth
      this.restHeight = this.cssHeight
    }
    // Small scenes shrink their labels, but never below what a reader can make out.
    get size() {
      return Math.max(this.px * this.screenScale, Math.min(this.px, 11))
    }
    draw() {
      const px = this.size
      const key = keyOf(this.wanted) + this.wantedColor + px + this.density
      if (key === this.key) return
      this.key = key
      this.text = Array.isArray(this.wanted)
        ? this.wanted.flat().filter((s) => typeof s === 'string' && s[0] !== '#').join('')
        : String(this.wanted)
      const rows = lines(this.wanted)
      const pen = this.canvas.getContext('2d')
      const k = this.density
      const font = `${this.style === 'plain' ? 650 : 700} ${px * k}px ${FONT}`
      pen.font = font
      const widest = Math.max(...rows.map((row) => row.reduce((sum, [s]) => sum + pen.measureText(s).width, 0)))
      const padX = this.style === 'plain' ? 4 * k : px * 0.62 * k
      const padY = this.style === 'plain' ? 2 * k : px * 0.36 * k
      const w = Math.ceil(widest + padX * 2)
      const h = Math.ceil(rows.length * px * 1.24 * k + padY * 2)
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w
        this.canvas.height = h
        this.texture.dispose()
      } else pen.clearRect(0, 0, w, h)
      pen.font = font
      pen.textBaseline = 'middle'
      if (this.style !== 'plain') {
        pen.beginPath()
        pen.roundRect?.(k * 0.75, k * 0.75, w - k * 1.5, h - k * 1.5, Math.min(h * 0.32, 11 * k))
        pen.fillStyle = this.style === 'solid' ? this.wantedColor : 'rgba(7,20,32,.86)'
        pen.fill()
        if (this.style === 'pill') {
          pen.globalAlpha = 0.5
          pen.lineWidth = 1.2 * k
          pen.strokeStyle = this.wantedColor
          pen.stroke()
          pen.globalAlpha = 1
        }
      } else {
        pen.lineWidth = 4 * k
        pen.lineJoin = 'round'
        pen.strokeStyle = 'rgba(8,22,34,.9)'
        rows.forEach((row, i) => {
          const line = row.map(([s]) => s).join('')
          pen.strokeText(
            line,
            (w - pen.measureText(line).width) / 2,
            h / 2 + (i - (rows.length - 1) / 2) * px * 1.24 * k + px * k * 0.05,
          )
        })
      }
      writeRows(pen, rows, w / 2, h / 2 + px * k * 0.05, px * k, 1.24, this.style === 'solid' ? '#0a1a27' : this.wantedColor)
      this.texture.needsUpdate = true
      this.cssWidth = w / k
      this.cssHeight = h / k
    }
    commit() {
      super.commit()
      this.material.opacity = this.alpha * (1 - this.dimmed * 0.72)
      if (this.leader) {
        this.leader.visible = this.object.visible
        this.leader.material.opacity = this.material.opacity * 0.75
      }
      if (this.object.visible) this.draw()
    }
    // Called by the stage once the camera is placed.
    fit(worldPerPixel) {
      this.object.scale.set(this.cssWidth * worldPerPixel, this.cssHeight * worldPerPixel, 1)
      if (!this.leader) return
      const from = this.object.position
      const span = this.target.clone().sub(from)
      const length = Math.max(span.length(), 0.001)
      this.leader.position.copy(from).addScaledVector(span, 0.5)
      this.leader.scale.set(0.8 * worldPerPixel, length, 0.8 * worldPerPixel)
      this.leader.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), span.multiplyScalar(1 / length))
    }
  }

  // ---- Paths ---------------------------------------------------------------------------------------------

  function curveOf(points, smooth) {
    const ps = points.map(vec)
    if (ps.length === 2) return new LineCurve3(...ps)
    if (smooth) return new CatmullRomCurve3(ps, false, 'centripetal')
    const path = new CurvePath()
    let from = ps[0]
    for (let i = 1; i < ps.length - 1; i++) {
      const corner = ps[i]
      const before = from.clone().sub(corner)
      const after = ps[i + 1].clone().sub(corner)
      const r = Math.min(0.28, before.length() * 0.45, after.length() * 0.45)
      const a = corner.clone().add(before.setLength(r))
      const b = corner.clone().add(after.setLength(r))
      path.add(new LineCurve3(from, a))
      path.add(new QuadraticBezierCurve3(a, corner, b))
      from = b
    }
    path.add(new LineCurve3(from, ps[ps.length - 1]))
    return path
  }
  const up = new Vector3(0, 1, 0)
  class Path extends Item {
    constructor(points, options = {}) {
      super(new Group(), options)
      this.curve = curveOf(points, options.smooth ?? false)
      this.color = new Color(options.color ?? colors.muted)
      this.width = options.width ?? 0.035
      this.material = surface(this.color, { metal: 0, rough: 0.5 })
      const segments = options.segments ?? Math.max(24, points.length * 14)
      this.geometry = new TubeGeometry(this.curve, segments, this.width, 10, false)
      this.mesh = new Mesh(this.geometry, this.material)
      this.mesh.userData.curve = this.curve.getSpacedPoints(24)
      this.ring = 10 * 6
      this.total = segments
      this.object.add(this.mesh)
      if (options.arrow) {
        const r = Math.max(this.width * 3.4, 0.09)
        this.head = new Mesh(
          shared('cone' + r, () => new ConeGeometry(r, r * 2.3, 20)),
          this.material,
        )
        this.object.add(this.head)
      }
      this.beads = Array.from({ length: options.beads ?? 0 }, () => {
        const bead = new Mesh(
          shared('bead' + this.width, () => new SphereGeometry(Math.max(this.width * 2.3, 0.07), 14, 10)),
          new MeshBasicMaterial({ color: options.beadColor ?? colors.value, transparent: true }),
        )
        bead.material.userData.alwaysTransparent = true
        this.object.add(bead)
        return bead
      })
      this.drawn = 1
      this.flowing = null
    }
    reset() {
      super.reset()
      this.drawn = 1
      this.flowing = null
    }
    // Point at fraction k, in the parent's coordinates. Feed it to token.place().
    at(k) {
      return this.curve.getPointAt(clamp(k))
    }
    // Reveal the line from its start.
    draw(k) {
      this.drawn = clamp(k)
      return this
    }
    // Beads travel along the line. k counts trips, so 3 sends each bead across three times.
    flow(k, amount = 1) {
      this.flowing = [k, amount]
      return this
    }
    commit() {
      super.commit()
      if (!this.object.visible) return
      this.mesh.visible = this.drawn > 0.002
      this.geometry.setDrawRange(0, Math.ceil(this.total * this.drawn) * this.ring)
      this.mesh.userData.drawn = this.drawn
      paintMaterial(this, this.material, this.color)
      if (this.head) {
        this.head.visible = this.drawn > 0.03
        const k = Math.max(this.drawn, 0.03)
        this.head.position.copy(this.curve.getPointAt(k))
        this.head.quaternion.setFromUnitVectors(up, this.curve.getTangentAt(k).normalize())
      }
      this.beads.forEach((bead, i) => {
        bead.visible = !!this.flowing && this.flowing[1] > 0.01
        if (!bead.visible) return
        const u = (this.flowing[0] + i / this.beads.length) % 1
        bead.position.copy(this.curve.getPointAt(u))
        bead.material.opacity = this.flowing[1] * this.alpha * clamp(Math.min(u, 1 - u) * 12) * (1 - this.dimmed)
      })
    }
  }

  // ---- Many identical cells ------------------------------------------------------------------------------

  class Cells extends Item {
    constructor(options) {
      super(new Group(), options)
      const { cols, rows, gap = 0.06 } = options
      const layers = options.layers ?? 1
      const [w, h, d] = options.size ?? [0.3, 0.3, 0.3]
      this.cols = cols
      this.rows = rows
      this.count = cols * rows * layers
      this.color = new Color(options.color ?? colors.base)
      this.material = surface('#ffffff', options)
      this.mesh = new InstancedMesh(
        new RoundedBoxGeometry(w, h, d, 2, Math.min(options.radius ?? 0.04, w * 0.25, h * 0.25, d * 0.25)),
        this.material,
        this.count,
      )
      this.mesh.frustumCulled = false
      this.shadow = options.shadow ?? true
      this.mesh.castShadow = this.shadow
      this.mesh.receiveShadow = true
      this.mesh.userData.bounds = [w, h, d]
      this.object.add(this.mesh)
      // 'floor' lays rows along z, 'wall' stacks them downwards.
      const wall = options.plane === 'wall'
      this.homes = Array.from({ length: this.count }, (_, i) => {
        const layer = Math.floor(i / (cols * rows))
        const row = Math.floor(i / cols) % rows
        const x = ((i % cols) - (cols - 1) / 2) * (w + gap)
        const r = row - (rows - 1) / 2
        return wall
          ? new Vector3(x, -r * (h + gap), layer * (d + gap))
          : new Vector3(x, layer * (h + gap), r * (d + gap))
      })
      this.states = this.homes.map(() => ({}))
      this.mesh.setColorAt(0, this.color)
    }
    reset() {
      super.reset()
      this.states?.forEach((s) => {
        s.color = null
        s.amount = 1
        s.offset = null
        s.scale = 1
        s.stretch = 1
      })
    }
    index(col, row = 0, layer = 0) {
      return layer * this.cols * this.rows + row * this.cols + col
    }
    // { color, amount, offset: [x, y, z], scale, stretch }. Anything left out keeps its resting value.
    set(i, state) {
      Object.assign(this.states[i], state)
      return this
    }
    // Resting center of a cell in the parent's coordinates.
    home(i) {
      return this.homes[i].clone().add(this.rest.position)
    }
    commit() {
      super.commit()
      if (!this.object.visible) return
      const h = this.mesh.userData.bounds[1]
      this.states.forEach((s, i) => {
        const p = this.homes[i]
        const [x, y, z] = s.offset ?? [0, 0, 0]
        const k = Math.max(s.scale, 0.0001)
        const tall = Math.max(s.stretch, 0.002)
        matrix.makeScale(k, k * tall, k)
        matrix.setPosition(p.x + x, p.y + y - (h * k * (1 - tall)) / 2, p.z + z)
        this.mesh.setMatrixAt(i, matrix)
        shade.copy(this.color)
        if (this.tint) shade.lerp(scratch.set(this.tint), this.tintAmount)
        if (s.color) shade.lerp(scratch.set(s.color), s.amount)
        shade.lerp(ink, this.dimmed * 0.72)
        this.mesh.setColorAt(i, shade)
      })
      this.mesh.instanceMatrix.needsUpdate = true
      this.mesh.instanceColor.needsUpdate = true
      // The raycaster caches this sphere, which no longer matches once cells move.
      this.mesh.boundingSphere = null
      const alpha = this.alpha
      if (this.material.transparent !== alpha < 0.996) {
        this.material.transparent = alpha < 0.996
        this.material.needsUpdate = true
      }
      this.material.opacity = alpha
      this.material.emissive.set('#ffffff')
      this.material.emissiveIntensity = 0.02 + this.light * 0.2
    }
  }
  const matrix = new Matrix4()
  const shade = new Color()

  // ---- Charts --------------------------------------------------------------------------------------------

  // A plane facing the viewer with axes. p(x, y) converts data to a position in the parent.
  function plot(options) {
    const { w = 6, h = 3.4, x: [x0, x1], y: [y0, y1], at = [0, 0, 0], parent } = options
    const holder = new Holder({ at, parent })
    const scale = (v, a, b, log) =>
      log ? (Math.log(v) - Math.log(a)) / (Math.log(b) - Math.log(a)) : (v - a) / (b - a)
    const p = (x, y, z = 0) => [
      (scale(x, x0, x1, options.logX) - 0.5) * w,
      (scale(y, y0, y1, options.logY) - 0.5) * h,
      z,
    ]
    const color = options.color ?? colors.muted
    const axes = [
      path([[-w / 2, -h / 2, 0], [w / 2 + 0.25, -h / 2, 0]], { parent: holder, color, width: 0.022, arrow: true }),
      path([[-w / 2, -h / 2, 0], [-w / 2, h / 2 + 0.25, 0]], { parent: holder, color, width: 0.022, arrow: true }),
    ]
    const labels = []
    if (options.xLabel)
      labels.push(
        label({ parent: holder, at: [w / 2 + 0.25, -h / 2 - 0.2, 0], anchor: 'top', style: 'plain', size: 's', color, text: options.xLabel }),
      )
    if (options.yLabel)
      labels.push(
        label({ parent: holder, at: [-w / 2, h / 2 + 0.42, 0], anchor: 'bottom', style: 'plain', size: 's', color, text: options.yLabel }),
      )
    for (const [value, text = n(value)] of (options.xTicks ?? []).map((v) => [v].flat()))
      labels.push(
        label({ parent: holder, at: [p(value, y0)[0], -h / 2 - 0.14, 0], anchor: 'top', style: 'plain', size: 's', color, text }),
      )
    for (const [value, text = n(value)] of (options.yTicks ?? []).map((v) => [v].flat()))
      labels.push(
        label({ parent: holder, at: [-w / 2 - 0.14, p(x0, value)[1], 0], anchor: 'right', style: 'plain', size: 's', color, text }),
      )
    return Object.assign(holder, {
      p,
      axes,
      labels,
      // fn(x) or a list of [x, y] points.
      curve(source, extra = {}) {
        const count = extra.samples ?? 64
        const points =
          typeof source === 'function'
            ? Array.from({ length: count + 1 }, (_, i) => {
                const u = i / count
                const x = options.logX ? x0 * (x1 / x0) ** u : mix(x0, x1, u)
                return p(x, source(x), 0.02)
              })
            : source.map(([x, y]) => p(x, y, 0.02))
        return path(points, { parent: holder, smooth: true, width: 0.04, segments: 120, ...extra })
      },
      dot(x, y, extra = {}) {
        return ball({ parent: holder, at: p(x, y, 0.05), r: 0.11, ...extra })
      },
    })
  }

  // ---- Factories -----------------------------------------------------------------------------------------

  const block = (options) => new Block(options)
  const ball = (options = {}) => new Ball(options)
  const label = (options) => new Label(options)
  const path = (points, options) => new Path(points, options)
  const cells = (options) => new Cells(options)
  const group = (options) => new Holder(options)
  const custom = (mesh, options) => new Custom(mesh, options)
  // A number on the move: dark text on a solid amber tag, always readable.
  const token = (options) => new Label({ style: 'solid', size: 'm', ...options })
  // The ground the lesson stands on.
  const floor = ({ w = 11, d = 6.4, y = 0, at = [0, 0], ...options } = {}) =>
    new Block({ size: [w, 0.24, d], at: [at[0], y - 0.12, at[1]], color: colors.plate, radius: 0.1, rough: 0.7, shadow: false, backdrop: true, ...options })

  // An upright panel behind the lesson. It suits diagrams that read from left to right.
  const wall = ({ w = 11, h = 6, z = 0, at = [0, 0], ...options } = {}) =>
    new Block({ size: [w, h, 0.2], at: [at[0], at[1], z - 0.1], color: colors.plate, radius: 0.09, rough: 0.8, shadow: false, backdrop: true, ...options })

  // Everything outside the listed items fades back. k goes from 0 (no effect) to 1.
  function focus(k, ...keep) {
    const list = keep.flat(4).filter(Boolean)
    if (k <= 0) return
    for (const item of items) {
      if (item instanceof Holder) continue
      if (!list.some((other) => item.within(other))) item.dim(k)
    }
  }

  // A value the learner controls. It glides to its target in real time instead of jumping.
  const springs = []
  function smooth(initial) {
    const spring = {
      value: initial,
      target: initial,
      to(v) {
        spring.target = v
      },
      set(v) {
        spring.value = spring.target = v
      },
    }
    springs.push(spring)
    return spring
  }

  const kit = {
    en,
    t,
    n,
    colors,
    clamp,
    mix,
    ease,
    stagger,
    bump,
    root,
    block,
    ball,
    label,
    token,
    path,
    cells,
    plot,
    group,
    custom,
    floor,
    wall,
    focus,
    smooth,
    // Feedback after a learner action, shown under the buttons.
    say: hooks.say,
    // Play the lesson from a step and a beat to the end of that step.
    play: hooks.play,
    // Jump to the end of a beat without playing.
    goto: hooks.goto,
    flat,
  }

  return {
    kit,
    root,
    items,
    targets,
    get labels() {
      return items.filter((item) => item instanceof Label)
    },
    prints: () => items.filter((item) => item.print),
    begin() {
      for (const item of items) item.reset()
    },
    commit() {
      for (const item of items) item.commit()
    },
    // Returns true while a spring still moves.
    settle(dt, instantly) {
      let moving = false
      for (const spring of springs) {
        const gap = spring.target - spring.value
        const small = Math.abs(gap) < 1e-3 * Math.max(1, Math.abs(spring.target))
        spring.value = instantly || small ? spring.target : spring.value + gap * (1 - Math.exp(-dt * 8))
        if (spring.value !== spring.target) moving = true
      }
      return moving
    },
    // World corners of what a shot must show, at rest. Labels are returned apart: their size depends on distance.
    extent(on) {
      root.updateMatrixWorld(true)
      const box = new Box3()
      const texts = []
      const members = new Set()
      const visit = (entry) => {
        if (Array.isArray(entry)) {
          if (entry.length === 6 && entry.every(Number.isFinite)) {
            box.expandByPoint(new Vector3(...entry.slice(0, 3)))
            box.expandByPoint(new Vector3(...entry.slice(3)))
          } else entry.forEach(visit)
          return
        }
        if (!entry?.object) return
        for (const item of items) {
          if (!item.within(entry)) continue
          members.add(item)
          if (item instanceof Label) texts.push(item)
          else if (item.mesh) {
            if (item.mesh.isInstancedMesh) {
              const [w, h, d] = item.mesh.userData.bounds
              for (const p of item.homes) {
                const c = p.clone().applyMatrix4(item.object.matrixWorld)
                box.expandByPoint(c.clone().add(new Vector3(w, h, d).multiplyScalar(0.5)))
                box.expandByPoint(c.sub(new Vector3(w, h, d).multiplyScalar(0.5)))
              }
            } else {
              item.mesh.geometry.computeBoundingBox()
              box.union(item.mesh.geometry.boundingBox.clone().applyMatrix4(item.mesh.matrixWorld))
            }
          }
        }
      }
      visit(on)
      const { min, max } = box
      const corners = box.isEmpty()
        ? []
        : Array.from({ length: 8 }, (_, i) => new Vector3(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z))
      return { corners, members, texts: [...new Set(texts)].map((label) => ({ label, at: label.center })) }
    },
  }
}

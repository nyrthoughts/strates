// Pixels to tokens: a 224 × 224 photo of a gauge, cut into 14 × 14 squares, one row of numbers per square.
import {
  BoxGeometry,
  Color,
  DataTexture,
  ExtrudeGeometry,
  InstancedBufferAttribute,
  InstancedMesh,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  SRGBColorSpace,
  Shape,
  Vector3,
} from 'three'

const SIDE = 224
const FINE = 28 // The photo is made of 28 × 28 tiles of 8 pixels. Larger patches are groups of tiles.
const BIG = 14
const D = 8

// The photo, computed pixel by pixel: a dial from 0 to 10 whose red needle shows 6.7.
function takePhoto() {
  const data = new Float32Array(SIDE * SIDE * 3)
  const digits = {
    0: [7, 5, 5, 5, 7],
    1: [2, 6, 2, 2, 7],
    2: [7, 1, 7, 4, 7],
    4: [5, 5, 7, 1, 1],
    6: [7, 4, 7, 5, 7],
    8: [7, 5, 7, 5, 7],
  }
  const mid = SIDE / 2
  const cover = (distance) => Math.min(1, Math.max(0, 0.5 - distance)) // 1 inside a shape, soft over one pixel
  const angleOf = (value) => ((225 - 27 * value) * Math.PI) / 180
  const needle = angleOf(20 / 3)
  for (let y = 0; y < SIDE; y++)
    for (let x = 0; x < SIDE; x++) {
      const dx = x + 0.5 - mid
      const dy = mid - y - 0.5
      const r = Math.hypot(dx, dy)
      let color = [70 - y * 0.12, 104 - y * 0.18, 122 - y * 0.16]
      const paint = (rgb, amount) => {
        color = color.map((v, i) => v + (rgb[i] - v) * amount)
      }
      const shine = 1 - Math.min(1, Math.abs(dx + 6) / 26)
      paint([92 + 90 * shine, 104 + 90 * shine, 112 + 90 * shine], y > mid ? cover(Math.abs(dx) - 24) : 0)
      const rimLight = (dy - dx) / r
      paint([128 + 74 * rimLight, 140 + 74 * rimLight, 148 + 74 * rimLight], cover(r - 104))
      paint([40, 52, 62], cover(r - 92))
      paint([240, 238, 226], cover(r - 89))
      // Ticks, then a red arc from 8 to 10.
      let turn = (225 - (Math.atan2(dy, dx) * 180) / Math.PI + 720) % 360
      if (turn > 315) turn -= 360
      const value = turn / 27
      if (value >= 8 && value <= 10) paint([222, 104, 88], cover(Math.abs(r - 80) - 4))
      const near = Math.round(value)
      if (near >= 0 && near <= 10) {
        const off = Math.abs(Math.sin(((value - near) * 27 * Math.PI) / 180) * r)
        const long = near % 2 === 0
        paint([38, 48, 58], cover(off - (long ? 2 : 1.1)) * cover(Math.abs(r - (long ? 77 : 80)) - (long ? 8 : 5)))
      }
      for (const mark of [0, 2, 4, 6, 8, 10]) {
        const a = angleOf(mark)
        const text = String(mark)
        const px = 3
        const u = Math.floor((x - (mid + 57 * Math.cos(a) - (text.length * 4 - 1) * px * 0.5)) / px)
        const v = Math.floor((y - (mid - 57 * Math.sin(a) - 2.5 * px)) / px)
        const glyph = digits[text[Math.floor(u / 4)]]
        if (u >= 0 && v >= 0 && v < 5 && u % 4 < 3 && glyph && (glyph[v] >> (2 - (u % 4))) & 1) paint([38, 48, 58], 1)
      }
      const along = dx * Math.cos(needle) + dy * Math.sin(needle)
      const across = Math.abs(dy * Math.cos(needle) - dx * Math.sin(needle))
      paint([214, 38, 46], cover(Math.max(across - (5.4 - along * 0.045), -22 - along, along - 84)))
      paint([34, 44, 54], cover(r - 11))
      color.forEach((v, i) => (data[(y * SIDE + x) * 3 + i] = Math.round(Math.min(255, Math.max(0, v)))))
    }
  return data
}

export default function scene(kit) {
  const { n, colors: c, mix, stagger, bump, clamp } = kit
  // A French line never breaks inside guillemets, a vector or a number, nor before : ; ?
  const t = (en, fr) => kit.t(en, fr.replace(/ (?=[:;?»])|(?<=«) |(?<=\d) (?=\d{3}(?!\d))|(?<=\[[\d,]+ ;) /g, '\u00a0'))
  const photo = takePhoto()
  const rgb = (x, y) => [0, 1, 2].map((i) => photo[(y * SIDE + x) * 3 + i])
  const css = (v) => `rgb(${v.map(Math.round).join(',')})`

  // The learner can follow another square, change the patch side, or remove the positions.
  const START = 65
  let followed = START
  const level = kit.smooth(2) // 0: side 32, 1: side 16, 2: side 8
  const lost = kit.smooth(0)

  // ---- The photo, one textured tile per 8 × 8 pixels ------------------------------------------------------
  const S = 4.8
  const PX = -3.6
  const PY = 0.55
  const pixels = new Uint8Array(SIDE * SIDE * 4)
  for (let y = 0; y < SIDE; y++)
    for (let x = 0; x < SIDE; x++) pixels.set([...rgb(x, SIDE - 1 - y), 255], (y * SIDE + x) * 4)
  const texture = new DataTexture(pixels, SIDE, SIDE)
  Object.assign(texture, { colorSpace: SRGBColorSpace, magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 8 })
  texture.needsUpdate = true
  function tiles(count, side) {
    const geometry = new BoxGeometry(1, 1, 1)
    const { position, uv } = geometry.attributes
    for (let i = 0; i < uv.count; i++) uv.setXY(i, position.getX(i) + 0.5, position.getY(i) + 0.5)
    const cell = new InstancedBufferAttribute(new Float32Array(count * 3), 3)
    geometry.setAttribute('cell', cell)
    const material = new MeshStandardMaterial({ map: texture, roughness: 0.62, metalness: 0, envMapIntensity: 0.5 })
    // Each tile shows its own part of the photo.
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 cell;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = vMapUv * cell.z + cell.xy;')
    }
    const mesh = new InstancedMesh(geometry, material, count)
    mesh.frustumCulled = false
    mesh.castShadow = mesh.receiveShadow = true
    const show = (i, col, row) => cell.setXYZ(i, col / side, 1 - (row + 1) / side, 1 / side)
    return { mesh, show, cell }
  }
  const sheet = tiles(FINE * FINE, FINE)
  const homes = []
  for (let i = 0; i < FINE * FINE; i++) {
    const [col, row] = [i % FINE, Math.floor(i / FINE)]
    sheet.show(i, col, row)
    homes.push(new Vector3(((col + 0.5) / FINE - 0.5) * S, (0.5 - (row + 0.5) / FINE) * S, 0))
    if (kit.flat) sheet.mesh.setColorAt(i, new Color(css(rgb(col * 8 + 4, row * 8 + 4))))
  }
  sheet.mesh.userData.bounds = [S / FINE, S / FINE, 0.26]
  const picture = Object.assign(kit.custom(sheet.mesh, { at: [PX, PY, 0.2], pick: 'photo' }), { homes })

  // Left edge of every column of tiles, for a given amount of space between patches.
  function columns(gap32, gap16, gap8) {
    const w = (S - 6 * gap32 - 7 * gap16 - 14 * gap8) / FINE
    let x = -S / 2 + w / 2
    const at = [x]
    for (let i = 1; i < FINE; i++) at.push((x += w + (i % 4 === 0 ? gap32 : i % 2 === 0 ? gap16 : gap8)))
    return { w, at }
  }
  // A fixed shuffle of the 196 squares.
  const order = Array.from({ length: BIG * BIG }, (_, i) => i)
  let seed = 11
  for (let i = order.length - 1; i > 0; i--) {
    seed = (seed * 1103515245 + 12345) % 2147483648
    const j = seed % (i + 1)
    ;[order[i], order[j]] = [order[j], order[i]]
  }

  // The drawing without WebGL sorts whole faces, and a wide panel would hide blocks at its edges.
  if (!kit.flat) kit.wall({ w: 13.3, h: 7.6, at: [0, -0.35] })
  const half = S / 2
  const wideLine = kit.path([[PX - half, PY + half + 0.24, 0.3], [PX + half, PY + half + 0.24, 0.3]], { color: c.value, width: 0.03, arrow: true })
  const highLine = kit.path([[PX - half - 0.24, PY + half, 0.3], [PX - half - 0.24, PY - half, 0.3]], { color: c.value, width: 0.03, arrow: true })
  const wide = kit.label({ at: [PX, PY + half + 0.42, 0.3], anchor: 'bottom', text: t('224 columns', '224 colonnes') })
  const total = kit.label({ at: [PX + half + 0.4, PY, 0.3], anchor: 'left', size: 'l', text: t('14 × 14\n= 196 patches', '14 × 14\n= 196 carrés') })
  const high = kit.label({ at: [PX - half - 0.42, PY, 0.3], anchor: 'right', text: t('224\nrows', '224\nlignes') })
  const scan = kit.block({ at: [PX, PY, 0.45], size: [S, 0.05, 0.1], color: c.value, shadow: false })
  const scanDown = kit.block({ at: [PX, PY, 0.45], size: [0.05, S, 0.1], color: c.value, shadow: false })

  // Four thin bars around the square that the lesson follows.
  const mark = kit.group({ at: [PX, PY, 0.42] })
  const edge = 0.42
  const outline = [
    [0, edge / 2, edge + 0.05, 0.05],
    [0, -edge / 2, edge + 0.05, 0.05],
    [edge / 2, 0, 0.05, edge],
    [-edge / 2, 0, 0.05, edge],
  ].map(([x, y, w, h]) => kit.block({ parent: mark, at: [x, y, 0], size: [w, h, 0.1], color: c.value, shadow: false }))

  // Thin straight lines that can be aimed again in every picture: a path of the kit keeps its two ends.
  const matrix = new Matrix4()
  const size3 = new Vector3()
  const spin = new Quaternion()
  const FRONT = new Vector3(0, 0, 1)
  function lines(count, color) {
    const mesh = new InstancedMesh(
      new BoxGeometry(1, 1, 1),
      new MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, envMapIntensity: 0.3 }),
      count,
    )
    mesh.frustumCulled = false
    mesh.userData.bounds = [0.1, 0.1, 0.1]
    // The drawing without WebGL reads the color of each instance.
    if (kit.flat) for (let i = 0; i < count; i++) mesh.setColorAt(i, new Color(color))
    const item = Object.assign(kit.custom(mesh), { homes: [] })
    // Draw line i from (x0, y0) towards (x1, y1). drawn = 1 reaches the end.
    const aim = (i, [x0, y0], [x1, y1], drawn, width) => {
      const span = Math.max(Math.hypot(x1 - x0, y1 - y0) * drawn, 0.0001)
      const angle = Math.atan2(y1 - y0, x1 - x0)
      matrix.makeRotationFromQuaternion(spin.setFromAxisAngle(FRONT, angle))
      matrix.scale(size3.set(span, width, width))
      matrix.setPosition(x0 + (Math.cos(angle) * span) / 2, y0 + (Math.sin(angle) * span) / 2, 0.42)
      mesh.setMatrixAt(i, matrix)
      mesh.instanceMatrix.needsUpdate = true
    }
    return { item, aim }
  }

  // ---- Zoom: 16 × 16 pixels, then one pixel, then three numbers -------------------------------------------
  const ZX = 1.4
  const ZY = 0.55
  const zoom = kit.cells({ at: [ZX, ZY, 0.3], cols: 16, rows: 16, plane: 'wall', size: [0.21, 0.21, 0.2], gap: 0.015, radius: 0.02 })
  const zoomLabel = kit.label({ at: [ZX, ZY - 2, 0.3], anchor: 'top', text: '16 × 16 pixels' })
  // Two lines go from the followed square to the zoom. They start on its frame, wherever the learner puts it.
  const rays = lines(2, c.value)
  const cube = kit.block({ at: [4.3, 2.15, 0.6], size: [0.9, 0.9, 0.5], color: '#ffffff' })
  const cubeLabel = kit.label({ at: [4.95, 2.15, 0.6], anchor: 'left', text: '1 pixel' })
  // The pixel that leaves the zoom keeps a frame and a thread to its copy.
  const PIXEL = [7, 9]
  const spot = zoom.home(zoom.index(...PIXEL))
  const ring = kit.group({ at: [spot.x, spot.y, 0.5] })
  ;[[0, 0.13, 0.32, 0.05], [0, -0.13, 0.32, 0.05], [0.135, 0, 0.05, 0.3], [-0.135, 0, 0.05, 0.3]].forEach(([x, y, w, h]) =>
    kit.block({ parent: ring, at: [x, y, 0], size: [w, h, 0.08], color: c.value, shadow: false }),
  )
  const thread = kit.path([[spot.x + 0.15, spot.y + 0.08, 0.5], [3.82, 2.05, 0.6]], { color: c.value, width: 0.016 })
  const channels = [t('red', 'rouge'), t('green', 'vert'), t('blue', 'bleu')]
  const pure = ['#ff4f5e', '#43d17c', '#4f8dff']
  const amounts = channels.map((_, i) =>
    kit.block({ at: [5.05, 0.75 - i * 1.02, 0.4], size: [2.3, 0.56, 0.4], color: pure[i], radius: 0.04 }),
  )
  const tracks = channels.map((_, i) => kit.block({ at: [5.05, 0.75 - i * 1.02, 0.12], size: [2.36, 0.62, 0.12], color: c.deep, radius: 0.04 }))
  const amountLabels = channels.map((name, i) => kit.label({ at: [3.8, 1.27 - i * 1.02, 0.62], anchor: 'left', style: 'plain', text: `${name} 214` }))

  // A 3 × 3 filter reads the zoom and writes its answers in a map of 14 × 14.
  const filter = kit.group({ at: [ZX, ZY, 0.62] })
  const reach = 3 * 0.225
  ;[[0, reach / 2, reach, 0.05], [0, -reach / 2, reach, 0.05], [reach / 2, 0, 0.05, reach], [-reach / 2, 0, 0.05, reach]].forEach(([x, y, w, h]) =>
    kit.block({ parent: filter, at: [x, y, 0], size: [w, h, 0.14], color: c.weight, shadow: false }),
  )
  const answers = kit.cells({ at: [5.05, ZY, 0.3], cols: 14, rows: 14, plane: 'wall', size: [0.15, 0.15, 0.16], gap: 0.015, radius: 0.02, color: c.deep })
  const filterLabel = kit.label({ at: [ZX, ZY + 1.95, 0.3], anchor: 'bottom', color: c.weight, text: t('filter: 3 × 3 pixels', 'filtre : 3 × 3 pixels') })
  const answersLabel = kit.label({ at: [5.05, ZY - 1.35, 0.3], anchor: 'top', text: t('edges found', 'bords trouvés') })

  // ---- Unrolling: 3 × 256 numbers, a learned matrix, one short row ----------------------------------------
  const WX = 2.8
  const GRID = -0.75 // Height of the three grids. The square they come from stays above them.
  const ROW = { y: 1.42, w: 6.9, h: 0.92 } // One row of 768 numbers.
  const planes = kit.cells({ at: [WX, 0, 0.3], cols: 16, rows: 16, layers: 3, plane: 'wall', size: [0.12, 0.12, 0.12], gap: 0.005, shadow: false })
  // Flat faces: rounded edges would shimmer once a number is thinner than a pixel of the screen.
  planes.mesh.geometry = new BoxGeometry(0.12, 0.12, 0.12)
  const planeLabels = channels.map((name, i) => kit.label({ at: [WX + (i - 1) * 2.45, GRID - 1.15, 0.4], anchor: 'top', text: `${name}\n16 × 16 = 256` }))
  const stripTotal = kit.label({ at: [WX, 2.2, 0.4], anchor: 'bottom', text: t('256 + 256 + 256 = 768 numbers', '256 + 256 + 256 = 768 nombres') })
  const trapezoid = new Shape()
  trapezoid.moveTo(-3.45, 0.55)
  trapezoid.lineTo(3.45, 0.55)
  trapezoid.lineTo(1.75, -0.55)
  trapezoid.lineTo(-1.75, -0.55)
  trapezoid.closePath()
  const funnelMesh = new Mesh(
    new ExtrudeGeometry(trapezoid, { depth: 0.4, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 }),
    new MeshStandardMaterial({ color: c.weight, roughness: 0.46, metalness: 0.05, envMapIntensity: 0.5 }),
  )
  funnelMesh.castShadow = true
  const funnel = kit.custom(funnelMesh, { at: [WX, -0.35, 0.05] })
  const funnelLabel = kit.label({ at: [WX, -0.35, 0.6], color: c.weight, text: t('learned matrix\n768 × D', 'matrice apprise\n768 × D') })
  // Numbers flow through the matrix on both sides of its name.
  const flows = [-3, -2.35, -1.7, 1.7, 2.35, 3].map((x) =>
    kit.path([[WX + x, 0.9, 0.62], [WX + x * 0.52, -1.32, 0.62]], { color: c.value, width: 0.014, beads: 4 }),
  )
  const outLabel = kit.label({ at: [WX, -2.2, 0.4], anchor: 'top', text: t('D numbers, like a word', 'D nombres, comme un mot') })
  const sameLabel = kit.label({ at: [0.1, 1.86, 0.4], anchor: 'bottom', size: 's', color: c.weight, text: t('same\nmatrix', 'même\nmatrice') })

  // ---- The list of rows: 1, 2, the followed square, 196 ---------------------------------------------------
  const LX = 4.3
  const TX = 2.05 // A copy of each square stands next to its row.
  const LY = [2.45, 1.5, 0.05, -1.4]
  const HIGH = 0.84
  const vectorCells = (color) => (_, i) =>
    kit.cells({ at: [LX, LY[i], 0.3], cols: D, rows: 1, size: [0.36, HIGH, 0.34], gap: 0.05, color, radius: 0.03 })
  const rows = LY.map(vectorCells(c.value))
  const places = LY.map(vectorCells(c.weight))
  const numbers = LY.map((y) => kit.label({ at: [TX - 0.42, y, 0.4], anchor: 'right', style: 'plain', text: '196' }))
  const dots = [0.78, -0.67].map((y) => kit.label({ at: [LX, y, 0.4], style: 'plain', color: c.muted, text: '· · ·' }))
  const listLabel = kit.label({ at: [3.7, -2.05, 0.4], anchor: 'top', text: t('196 rows of D numbers', '196 lignes de D nombres') })
  const courier = tiles(4, BIG)
  courier.mesh.castShadow = false
  // Without WebGL there is no texture: each tile keeps one color of the photo.
  if (kit.flat) for (let i = 0; i < 4; i++) courier.mesh.setColorAt(i, new Color('#ffffff'))
  const couriers = kit.custom(courier.mesh)
  couriers.homes = []
  courier.mesh.userData.bounds = [0.3, 0.3, 0.2]
  // Rows shown in the list. The followed square always has its own row.
  const slots = () => (followed < 2 ? [0, 1, 2, 195] : followed > 194 ? [0, 1, 194, 195] : [0, 1, followed, 195])

  // The projection is really computed, with one fixed matrix for every square.
  const weights = Array.from({ length: 768 * D }, (_, i) => Math.sin(i * 12.9898 + 4.1) * Math.cos(i * 0.31))
  const normal = (list) => {
    const mean = list.reduce((a, b) => a + b, 0) / list.length
    const spread = Math.sqrt(list.reduce((a, b) => a + (b - mean) ** 2, 0) / list.length)
    return list.map((v) => (v - mean) / (spread || 1))
  }
  const vectors = new Map()
  function vector(square) {
    if (!vectors.has(square)) {
      const [col, row] = [square % BIG, Math.floor(square / BIG)]
      const sums = Array(D).fill(0)
      for (let i = 0; i < 256; i++)
        rgb(col * 16 + (i % 16), row * 16 + Math.floor(i / 16)).forEach((v, ch) => {
          for (let j = 0; j < D; j++) sums[j] += (v / 255) * weights[(i * 3 + ch) * D + j]
        })
      vectors.set(square, normal(sums).map((v) => 0.1 + 0.48 / (1 + Math.exp(-1.6 * v))))
    }
    return vectors.get(square)
  }
  const placeVector = (square) => Array.from({ length: D }, (_, j) => 0.2 + 0.16 * Math.sin(square * (0.21 + 0.13 * j) + j * 1.7))

  // ---- The bill: one tile holds 196 × 196 scores ----------------------------------------------------------
  const board = kit.cells({ at: [3.75, PY, 0.25], cols: 4, rows: 4, plane: 'wall', size: [1.06, 1.06, 0.3], gap: 0.06, color: c.compute })
  const BX = 3.75 - 2.21
  const BY = PY + 2.21
  const boardTop = kit.label({ at: [3.75, BY + 0.12, 0.4], anchor: 'bottom', text: t('784 patches', '784 carrés') })
  const boardLeft = kit.label({ at: [BX - 0.12, PY, 0.4], anchor: 'right', text: t('784\npatches', '784\ncarrés') })
  const tileLabel = kit.label({ at: [BX + 0.53, BY - 0.53, 0.6], size: 's', style: 'plain', text: n(38416) })
  const oneRow = kit.label({ at: [BX + 1.25, BY - 0.53, 0.4], anchor: 'left', text: t('1 patch\n= 196 scores', '1 carré\n= 196 scores') })
  const fan = lines(BIG * BIG, c.compute)
  const COLS = [[-4.6, 3.2], [-0.95, 3.9], [3.75, 5.3]]
  const line = (y) => COLS.map(([x, w]) => kit.block({ at: [x, y, 0.15], size: [w, 0.66, 0.3], face: 'front', text: '', textSize: 0.4 }))
  const bill = [line(-2.5), line(-3.3)]
  const billOf = (side) => {
    const per = SIDE / side
    return [`224 / ${side} = ${per}`, `${per}² = ${n(per * per)}` + t(' patches', ' carrés'), `${n(per * per)}² = ${n(per ** 4)} scores`]
  }

  const hero = { on: [picture, wide, high], yaw: -16, pitch: 8 }
  const counted = { on: [picture, wide, high, total], yaw: -16, pitch: 8 }
  const zoomed = { on: [picture, zoom, zoomLabel, amounts, cube, cubeLabel, filterLabel, answers], yaw: -5, pitch: 6 }
  const work = { on: [[-0.75, -2.5, 0, 6.35, 2.4, 0.4], stripTotal, outLabel], yaw: 7, pitch: 7 }
  const both = { on: [picture, rows, listLabel], yaw: -7, pitch: 7 }
  const final = { on: [picture, board, boardTop, bill], yaw: -5, pitch: 6, pad: 0.03 }

  const side = () => [32, 16, 8][level.target]
  // Place cell i of an item at (x, y, z) in the panel, w wide and h high.
  function put(cells, i, x, y, z, w, h, color) {
    const [w0, h0] = cells.mesh.userData.bounds
    const home = cells.home(i)
    const scale = w / w0
    const tall = h / (h0 * scale)
    cells.set(i, { scale, stretch: tall, offset: [x - home.x, y - home.y + (h0 * scale * (1 - tall)) / 2, z - home.z], color, amount: 1 })
  }

  return {
    steps: [
      {
        title: t('A grid of numbers', 'Une grille de nombres'),
        beats: [
          {
            shot: hero,
            say: t(
              'Here is the photo of a dial. The computer stores it as a grid: **224 rows** and **224 columns** of pixels.',
              'Voici la photo d’un cadran. L’ordinateur en garde une grille : **224 lignes** et **224 colonnes** de pixels.',
            ),
          },
          {
            shot: zoomed,
            say: t(
              'Zoom in on one square of the needle. It holds 16 × 16 **pixels**, each with a single color.',
              'Zoome sur un carré de l’aiguille. Il contient 16 × 16 **pixels**, chacun d’une seule couleur.',
            ),
          },
          {
            say: t(
              'One pixel is **three numbers** from 0 to 255: how much red, how much green, how much blue.',
              'Un pixel, c’est **trois nombres** de 0 à 255 : la quantité de rouge, de vert et de bleu.',
            ),
          },
          {
            say: t(
              'A **convolution** slides one small filter over the grid. The same weights look for edges everywhere.',
              'Une **convolution** déplace un petit filtre sur la grille. Les mêmes poids cherchent des bords partout.',
            ),
          },
          {
            shot: counted,
            say: t(
              'A Vision Transformer first cuts the photo into 14 × 14 = **196 squares**, called patches.',
              'Un Vision Transformer commence par découper la photo en 14 × 14 = **196 carrés**, les patches.',
            ),
          },
        ],
      },
      {
        title: t('One row of numbers per patch', 'Une ligne de nombres par carré'),
        beats: [
          {
            shot: work,
            say: t(
              'Our patch splits into three grids of **256 numbers**. The red one is bright all over, because white also contains red.',
              'Notre carré donne trois grilles de **256 nombres**. Celle du rouge est claire partout, car le blanc contient aussi du rouge.',
            ),
          },
          {
            say: t(
              'Lay the lines of each grid end to end. The patch becomes one long row of **768 numbers**.',
              'Mets les lignes de chaque grille bout à bout. Le carré devient une longue suite de **768 nombres**.',
            ),
          },
          {
            say: t(
              'A **learned matrix** turns the 768 numbers into D numbers, the same length as the vector of a word.',
              'Une **matrice apprise** change ces 768 nombres en D nombres, la même longueur que le vecteur d’un mot.',
            ),
          },
          {
            shot: both,
            say: t(
              'The same matrix treats every patch. The photo is now a list of **196 rows**, like a sentence of 196 words.',
              'La même matrice traite chaque carré. La photo devient une liste de **196 lignes**, comme une phrase de 196 mots.',
            ),
          },
        ],
      },
      {
        title: t('Keep the position, count the cost', 'Garder la position, compter le coût'),
        beats: [
          {
            shot: both,
            say: t(
              'Shuffle the patches: the rows stay the same. Attention alone **cannot tell** where the needle pointed.',
              'Mélange les carrés : les lignes restent les mêmes. L’attention seule **ne sait plus** où pointait l’aiguille.',
            ),
          },
          {
            say: t(
              'So each row receives a learned **position vector**, its place label. The model knows where each patch goes.',
              'On ajoute donc à chaque ligne un **vecteur de position** appris, son étiquette de place. Le modèle s’y retrouve.',
            ),
          },
          {
            shot: final,
            say: t(
              'Attention compares every patch with all 196. That makes 196 × 196 = **38,416 scores** per head.',
              'L’attention compare chaque carré aux 196 carrés. Cela fait 196 × 196 = **38 416 scores** par tête.',
            ),
          },
          {
            say: t(
              'Halve the side of a patch: 4 times more patches, but **16 times more scores**. Detail has a price.',
              'Divise le côté des carrés par deux : 4 fois plus de carrés, mais **16 fois plus de scores**. Le détail se paie.',
            ),
          },
        ],
      },
    ],
    explore: [2, 3, 1],
    hint: t(
      'Predict the number of scores before you change the side. You can also click a patch of the photo to follow it.',
      'Prédis le nombre de scores avant de changer le côté. Tu peux aussi toucher un carré de la photo pour le suivre.',
    ),
    buttons: [
      ...[32, 16, 8].map((value, i) => ({
        label: t(`${value} px patches`, `Carrés de ${value} px`),
        on: () => level.target === i && !lost.target,
        run() {
          kit.goto(2, 3)
          level.to(i)
          lost.to(0)
          kit.say(
            [
              t(
                '49 patches and 2,401 scores: 16 times fewer. But one patch now covers a large piece of the dial.',
                '49 carrés et 2 401 scores : 16 fois moins. Mais un seul carré couvre un grand morceau du cadran.',
              ),
              t('196 patches and 38,416 scores: one full block.', '196 carrés et 38 416 scores : un bloc entier.'),
              t(
                '784 patches and 614,656 scores: 16 blocks of 38,416. Each old patch now holds 4 small ones.',
                '784 carrés et 614 656 scores : 16 blocs de 38 416. Chaque ancien carré en contient 4 petits.',
              ),
            ][i],
          )
        },
      })),
      {
        label: t('Remove the positions', 'Retirer les positions'),
        on: () => lost.target === 1,
        run() {
          kit.goto(2, 3)
          level.to(1)
          lost.to(lost.target ? 0 : 1)
          kit.say(
            lost.target
              ? t(
                  'Same 196 patches, same 38,416 scores. Only the place of each patch is lost, and the reading with it.',
                  'Mêmes 196 carrés, mêmes 38 416 scores. Seule la place de chaque carré est perdue, et la mesure avec elle.',
                )
              : t('The positions are back. The dial can be read again.', 'Les positions sont revenues. Le cadran redevient lisible.'),
          )
        },
      },
    ],
    pick(key, cell) {
      if (key !== 'photo') return
      followed = Math.floor(Math.floor(cell / FINE) / 2) * BIG + Math.floor((cell % FINE) / 2)
      const [col, row] = [followed % BIG, Math.floor(followed / BIG)]
      const [r, g, b] = rgb(col * 16 + 7, row * 16 + 9)
      lost.set(0)
      kit.goto(0, 2)
      kit.say(
        t(
          `Row ${row + 1}, column ${col + 1}. This pixel holds red ${r}, green ${g}, blue ${b}.`,
          `Ligne ${row + 1}, colonne ${col + 1}. Ce pixel contient rouge ${r}, vert ${g}, bleu ${b}.`,
        ),
      )
    },
    reset() {
      followed = START
      level.set(2)
      lost.set(0)
    },
    update(k) {
      const [col, row] = [followed % BIG, Math.floor(followed / BIG)]
      const pixel = (x, y) => rgb(col * 16 + x, row * 16 + y)

      // ---- The photo: gaps between patches, and the shuffle.
      const cut = k(0, 4, 0.28, 0.72)
      const halved = k(2, 3, 0.14, 0.42)
      const depth = mix(1, level.value, halved)
      const open = 0.05 * cut
      const thick = mix(0.26, 0.12, cut)
      const small = clamp(depth - 1)
      const large = clamp(1 - depth)
      const { w, at } = columns(mix(open, 0.04, small), mix(open, 0.04, small) * (1 - large), 0.04 * small)
      const mix1 = k(2, 0, 0.16, 0.78) * (1 - k(2, 1, 0.52, 0.88))
      const shuffle = Math.max(mix1, lost.value * k(2, 3, 0.9, 1))
      const tileAt = (big, sub) => {
        const goal = order[big]
        const u = shuffle <= 0 ? 0 : stagger(shuffle, (big * 37) % 196, 196, 0.985)
        const x = mix(at[(big % BIG) * 2 + (sub % 2)], at[(goal % BIG) * 2 + (sub % 2)], u)
        const y = -mix(at[Math.floor(big / BIG) * 2 + (sub >> 1)], at[Math.floor(goal / BIG) * 2 + (sub >> 1)], u)
        return [x, y, 4 * u * (1 - u) * (0.4 + ((big * 53) % 97) / 90)]
      }
      for (let big = 0; big < BIG * BIG; big++)
        for (let sub = 0; sub < 4; sub++) {
          const [x, y, z] = tileAt(big, sub)
          matrix.makeScale(w, w, thick)
          matrix.setPosition(x, y, z)
          sheet.mesh.setMatrixAt((Math.floor(big / BIG) * 2 + (sub >> 1)) * FINE + (big % BIG) * 2 + (sub % 2), matrix)
        }
      sheet.mesh.instanceMatrix.needsUpdate = true
      // The close view of one square leaves the photo out.
      const alone = k(1, 0, 0, 0.18) * (1 - k(1, 3, 0, 0.18))
      picture.fade(1 - alone)
      sheet.mesh.boundingSphere = null

      // The mark stays on the followed square, even while it moves.
      // With squares of 32 pixels, it grows to the one that contains the followed square.
      const corner = (Math.floor(row / 2) * BIG + Math.floor(col / 2)) * 2
      const toward = (p, q) => p.map((v, i) => mix(v, q[i], large))
      const a = toward(tileAt(followed, 0), tileAt(corner, 0))
      const b = toward(tileAt(followed, 3), tileAt(corner + BIG + 1, 3))
      const here = [PX + (a[0] + b[0]) / 2, PY + (a[1] + b[1]) / 2, 0.4 + a[2]]
      const marked = k(0, 1, 0.08, 0.16)
      mark.place(here).size((b[0] - a[0] + w + 0.05) / edge).fade(marked * (1 - alone))
      outline.forEach((bar) => bar.glow(0.6 * bump(k.raw(0, 1, 0, 0.3), 0.3)))

      // ---- Step 1.
      const down = k(0, 0, 0.18, 0.5)
      const across = k(0, 0, 0.52, 0.82)
      const sized = 1 - k(0, 1, 0, 0.1)
      const recount = k(0, 4, 0.7, 0.8)
      const measured = sized + recount
      highLine.draw(down).fade(measured)
      wideLine.draw(across).fade(measured)
      const counting = k.step === 0 && k.beat === 0
      const count = (u) => n(Math.max(1, Math.round(SIDE * (counting ? u : 1))))
      const done = recount > 0
      high.write(done ? '224 / 16\n= 14' : count(down) + t('\nrows', '\nlignes')).fade(k(0, 0, 0.18, 0.24) * measured)
      wide.write(done ? '224 / 16 = 14' : count(across) + t(' columns', ' colonnes')).fade(k(0, 0, 0.52, 0.58) * measured)
      total.fade(k(0, 4, 0.74, 0.84))
      if (k.step > 0) for (const item of [highLine, wideLine, high, wide, total]) item.fade(0)
      scan.move(0, half - S * down, 0).fade(k.on(0, 0) ? bump(k.raw(0, 0, 0.14, 0.54), 0.1) : 0)
      scanDown.move(-half + S * across, 0, 0).fade(k.on(0, 0) ? bump(k.raw(0, 0, 0.48, 0.86), 0.1) : 0)

      const near = k(0, 1, 0.18, 0.62)
      const leave = 1 - k(0, 4, 0, 0.12)
      const again = k(1, 0, 0, 0.04) * (1 - k(1, 1, 0.02, 0.12)) * (k.step === 1 ? 1 : 0)
      const fly = k(1, 0, 0.02, 0.24)
      for (let i = 0; i < 256; i++) zoom.set(i, { color: css(pixel(i % 16, Math.floor(i / 16))), amount: 1 })
      if (k.step === 0)
        zoom
          .place(mix(here[0], ZX, near), mix(here[1], ZY, near), mix(0.42, 0.3, near) + 1.2 * near * (1 - near))
          .size(mix(0.09, 1, near))
          .fade(k(0, 1, 0.14, 0.18) * leave)
      else
        zoom
          .place(mix(here[0], WX, fly), mix(here[1], 1.35, fly), mix(0.42, 0.3, fly) + 1.2 * fly * (1 - fly))
          .size(mix(0.09, 0.5, fly))
          .fade(again)
      zoomLabel.fade(k(0, 1, 0.6, 0.7) * leave * (k.step ? 0 : 1))
      const beam = k(0, 1, 0.5, 0.66) * leave * (k.step ? 0 : 1)
      rays.item.fade(0.8 * clamp(beam * 6))
      ;[1, -1].forEach((s, i) =>
        rays.aim(i, [here[0] + edge / 2, here[1] + (s * edge) / 2], [ZX - 1.8, ZY + 1.8 * s], beam, 0.028),
      )

      // One pixel leaves the zoom and opens into three amounts.
      const [px, py] = PIXEL
      const out = k(0, 2, 0.12, 0.42)
      const parts = pixel(px, py)
      const shut = 1 - k(0, 3, 0, 0.1)
      const from = zoom.home(zoom.index(px, py))
      cube
        .tone(css(parts))
        .place(mix(from.x, 4.3, out), mix(from.y, 2.15, out), mix(0.45, 0.6, out) + 1.6 * out * (1 - out))
        .size(mix(0.24, 1, out))
        .fade(k(0, 2, 0.08, 0.12) * shut)
      const picked = k(0, 2, 0.02, 0.1) * shut * (k.step ? 0 : 1)
      ring.fade(picked)
      thread.draw(out).fade(0.8 * picked * clamp(out * 8))
      cubeLabel.fade(k(0, 2, 0.4, 0.46) * shut * (k.step ? 0 : 1))
      // The other pixels step back while this one speaks.
      if (picked > 0)
        for (let i = 0; i < 256; i++)
          if (i !== zoom.index(px, py)) zoom.set(i, { color: css(pixel(i % 16, Math.floor(i / 16)).map((v, ch) => mix(v, [21, 43, 62][ch], 0.5 * picked))) })
      amounts.forEach((bar, i) => {
        const grown = k(0, 2, 0.44 + i * 0.13, 0.6 + i * 0.13)
        const length = Math.max((parts[i] / 255) * grown, 0.01)
        bar.object.scale.x = length
        bar.move(-1.15 * (1 - length), 0, 0).fade(k(0, 2, 0.42 + i * 0.13, 0.44 + i * 0.13) * shut)
        tracks[i].fade(k(0, 2, 0.4 + i * 0.13, 0.44 + i * 0.13) * shut)
        amountLabels[i].write(`${channels[i]} ${n(Math.round(parts[i] * grown))}`).fade(k(0, 2, 0.42 + i * 0.13, 0.48 + i * 0.13) * shut)
      })

      // The filter reads line after line. The map keeps its answers.
      const slide = k.raw(0, 3, 0.16, 0.84) * 14
      const lineNow = Math.min(13, Math.floor(slide))
      const forward = lineNow % 2 === 0
      const inside = Math.min(1, slide - lineNow)
      const step = 0.225
      const filterX = (forward ? inside : 1 - inside) * 13
      const lineAt = lineNow + clamp((inside - 0.9) / 0.1) * (lineNow < 13 ? 1 : 0)
      const filtering = k(0, 3, 0.06, 0.14) * leave * (k.step ? 0 : 1)
      filter.place(ZX + (filterX - 6.5) * step, ZY + (6.5 - lineAt) * step, 0.5).fade(filtering * (1 - k(0, 3, 0.86, 0.94)))
      filterLabel.fade(filtering)
      answers.fade(filtering)
      answersLabel.fade(filtering)
      if (filtering > 0) {
        const red = (x, y) => pixel(x, y)[0] - pixel(x, y)[1]
        for (let i = 0; i < 196; i++) {
          const [x, y] = [i % 14, Math.floor(i / 14)]
          const seen = y < lineNow || (y === lineNow && (forward ? x <= filterX : x >= filterX)) || slide >= 14
          // An edge detector: the difference between two opposite corners.
          let sum = 0
          for (const [dx, dy, weight] of [[0, 0, 2], [1, 0, 1], [0, 1, 1], [2, 2, -2], [1, 2, -1], [2, 1, -1]]) sum += weight * red(x + dx, y + dy)
          answers.set(i, { color: c.compute, amount: seen ? 0.12 + 0.88 * clamp(Math.abs(sum) / 420) : 0 })
        }
      }

      // ---- Step 2. Three color grids, unrolled into one row.
      const apart = k(1, 0, 0.32, 0.72)
      const unroll = k.raw(1, 1, 0.14, 0.84)
      const gone = 1 - k(1, 3, 0, 0.12)
      const working = k.step === 1 && gone > 0
      planes.fade(k(1, 0, 0.3, 0.33) * gone * (k.step === 1 ? 1 : 0))
      if (working)
        for (let layer = 0; layer < 3; layer++)
          for (let i = 0; i < 256; i++) {
            const [x, y] = [i % 16, Math.floor(i / 16)]
            const v = pixel(x, y)[layer] / 255
            const pitch = mix(0.1125, 0.125, apart)
            const gx = mix(WX, WX + (layer - 1) * 2.45, apart) + (x - 7.5) * pitch
            const gy = mix(1.35, GRID, apart) + (7.5 - y) * pitch
            // Each line of a grid takes its place in the row: first the red numbers, then green, then blue.
            const u = stagger(unroll, y, 16, 0.6)
            const slot = ROW.w / 768
            put(
              planes,
              planes.index(x, y, layer),
              mix(gx, WX - ROW.w / 2 + (layer * 256 + i + 0.5) * slot, u),
              mix(gy, ROW.y, u),
              0.3 + (2 - layer) * 0.05 * (1 - apart) + 0.5 * 4 * apart * (1 - apart) * (1 - u) + 0.7 * 4 * u * (1 - u),
              mix(pitch * 0.96, slot, u),
              mix(pitch * 0.96, ROW.h, u),
              new Color(c.deep).lerp(new Color(pure[layer]), 0.08 + 0.92 * v).getStyle(),
            )
          }
      planeLabels.forEach((label) => label.fade(k(1, 0, 0.76, 0.86) * (1 - k(1, 1, 0.02, 0.12))))
      stripTotal.fade(k(1, 1, 0.82, 0.92) * gone)

      // The matrix, then the row that comes out of it.
      const arrive = k(1, 2, 0.08, 0.26)
      const gate = k(1, 3, 0.04, 0.24)
      funnel
        .place(mix(WX, 0.1, gate), mix(-0.35, 0.35, gate) - 0.5 * (1 - arrive), mix(0.05, 0.1, gate) + 0.8 * (1 - arrive))
        .turn(0, 0, (gate * Math.PI) / 2)
        .size(mix(1, 0.42, gate))
        .fade(arrive * (1 - k(2, 0, 0, 0.12)))
        .glow(0.6 * bump(k.raw(1, 2, 0.3, 0.8), 0.2) + 0.5 * bump(k.raw(1, 3, 0.3, 0.95), 0.1))
      funnelLabel.fade(k(1, 2, 0.24, 0.32) * gone)
      sameLabel.fade(gate * (1 - k(2, 0, 0, 0.1)))
      flows.forEach((path) => path.draw(k(1, 2, 0.26, 0.36)).fade(0.55 * (k.on(1, 2) ? 1 - k(1, 2, 0.84, 0.92) : 0)).flow(k.raw(1, 2, 0.28, 0.9) * 2.2, k.on(1, 2) ? bump(k.raw(1, 2, 0.3, 0.88), 0.1) : 0))
      outLabel.fade(k(1, 2, 0.8, 0.88) * gone)

      const list = slots()
      const mine = list.indexOf(followed)
      const stay = 1 - k(2, 2, 0, 0.1)
      const label = k(2, 1, 0.12, 0.42)
      const others = [0, 1, 2, 3].filter((i) => i !== mine)
      rows.forEach((vectorRow, i) => {
        const values = vector(list[i])
        const turn = others.indexOf(i)
        const appear = i === mine ? 1 : k(1, 3, 0.39 + turn * 0.17, 0.52 + turn * 0.17)
        for (let j = 0; j < D; j++) vectorRow.set(j, { stretch: values[j] * (i === mine ? stagger(k(1, 2, 0.44, 0.8), j, D) : 1) })
        if (i === mine) vectorRow.place(mix(WX, LX, gate), mix(-1.72, LY[i], gate), 0.3).fade(k(1, 2, 0.42, 0.46) * stay)
        else vectorRow.place(mix(0.9, LX, appear), mix(0.35, LY[i], appear), 0.3).size(mix(0.2, 1, appear)).fade(k(1, 3, 0.4 + turn * 0.17, 0.43 + turn * 0.17) * stay)
        // The position vector lands on top: adding two vectors means adding them number by number.
        const land = stagger(label, i, 4)
        places[i].fade(k.step === 2 ? k(2, 1, 0.1 + i * 0.04, 0.14 + i * 0.04) * stay : 0).move(0, 0.55 * (1 - land), 0.9 * (1 - land))
        const extra = placeVector(list[i])
        for (let j = 0; j < D; j++) places[i].set(j, { stretch: extra[j], offset: [0, HIGH * values[j] * land, 0] })
        const back = k(2, 1, 0.4, 0.5)
        const named = (i === mine ? k(1, 3, 0.22, 0.3) : k(1, 3, 0.5 + turn * 0.17, 0.56 + turn * 0.17)) * (1 - k(2, 0, 0.1, 0.24)) + back
        numbers[i].write(String(list[i] + 1), back > 0 ? c.weight : i === mine ? c.value : c.muted).fade(named * stay)
      })
      dots[0].fade(k(1, 3, 0.8, 0.9) * stay * (list[2] > 2 ? 1 : 0))
      dots[1].fade(k(1, 3, 0.8, 0.9) * stay * (list[2] < 194 ? 1 : 0))
      const pinned = k(2, 1, 0.42, 0.5)
      listLabel
        .write(
          pinned > 0 ? t(`patch ${followed + 1}: row ${row + 1}, column ${col + 1}`, `carré ${followed + 1} : ligne ${row + 1}, colonne ${col + 1}`) : listLabel.initial,
          pinned > 0 ? c.weight : c.text,
        )
        .fade((k(1, 3, 0.86, 0.94) * (1 - k(2, 1, 0.06, 0.12)) + pinned) * stay)

      // A copy of each square flies through the matrix and stays next to its row. The photo keeps the originals.
      list.forEach((square, slot) => {
        const turn = others.indexOf(slot)
        const start = slot === mine ? 0.04 : 0.26 + turn * 0.17
        const u = k(1, 3, start, start + 0.26)
        const x0 = PX + at[(square % BIG) * 2] + w / 2
        const y0 = PY - at[Math.floor(square / BIG) * 2] - w / 2
        // Halfway, every copy passes through the center of the matrix.
        const [p, q] = [clamp(u * 2), clamp(u * 2 - 1)]
        const size = u > 0 ? mix(0.34, 0.6, Math.min(1, u * 3)) : 0.0001
        courier.show(slot, square % BIG, Math.floor(square / BIG))
        if (kit.flat) courier.mesh.setColorAt(slot, new Color(css(rgb((square % BIG) * 16 + 7, Math.floor(square / BIG) * 16 + 9))))
        matrix.makeScale(size, size, u > 0 ? 0.24 : 0.0001)
        matrix.setPosition(mix(mix(x0, 0.1, p), TX, q), mix(mix(y0, 0.35, p), LY[slot], q), 0.5 + 0.9 * Math.sin(Math.PI * u) - 0.15 * u)
        courier.mesh.setMatrixAt(slot, matrix)
      })
      courier.cell.needsUpdate = true
      courier.mesh.instanceMatrix.needsUpdate = true
      couriers.fade(k.since(1, 3) ? stay : 0)

      // ---- Step 3. The bill.
      const reachOut = k(2, 2, 0.12, 0.38)
      const sweep = k(2, 2, 0.5, 0.78)
      const first = mix(0.06, 1, sweep) // The first line of the block, then all the others.
      const fanning = k.on(2, 2) ? k(2, 2, 0.12, 0.16) * (1 - k(2, 2, 0.46, 0.54)) : 0
      fan.item.fade(0.75 * fanning)
      if (fanning > 0) {
        for (let i = 0; i < BIG * BIG; i++) {
          const [tx, ty] = [PX + (at[(i % BIG) * 2] + at[(i % BIG) * 2 + 1]) / 2, PY - (at[Math.floor(i / BIG) * 2] + at[Math.floor(i / BIG) * 2 + 1]) / 2]
          fan.aim(i, here, [tx, ty], stagger(reachOut, i, BIG * BIG, 0.7), 0.016)
        }
      }
      if (k.on(2, 2)) scan.move(0, half - S * sweep, 0).fade(bump(k.raw(2, 2, 0.46, 0.82), 0.1))
      oneRow.fade(k(2, 2, 0.36, 0.44) * (1 - k(2, 3, 0, 0.1)))
      const more = k(2, 3, 0.46, 0.84)
      const target = clamp(level.value - 1) // How much of the other 15 blocks is wanted.
      const less = clamp(1 - level.value) * halved
      const mini = mix(1, 0.25, less)
      board.fade(k(2, 2, 0.32, 0.38))
      for (let i = 0; i < 16; i++)
        board.set(
          i,
          i
            ? { scale: Math.max(0.001, stagger(Math.min(more, target), i - 1, 15, 0.7)) }
            : { scale: mini, stretch: first, offset: [-0.53 * (1 - mini), 0.53 * (1 - mini) + 1.06 * mini * (1 - first), 0] },
        )
      tileLabel.fade(k(2, 2, 0.78, 0.86) * (1 - clamp(less * 3)))
      // One score for each pair, so both sides of the board count the squares.
      const full = Math.min(more, target)
      const reach = mix(1.06 * mini, 4.42, full)
      const squares = full > 0.6 ? 784 : less > 0.5 ? 49 : 196
      boardTop.write(squares + t(' patches', ' carrés')).place(BX + reach / 2, BY + 0.12, 0.4).fade(k(2, 2, 0.3, 0.4))
      boardLeft.write(squares + t('\npatches', '\ncarrés')).place(BX - 0.12, BY - Math.max(reach / 2, 0.5), 0.4).fade(k(2, 2, 0.3, 0.4))
      const texts = [billOf(16), billOf(side())]
      const second = level.target === 1 ? 0 : 1
      bill[0].forEach((cell, i) => cell.write(texts[0][i]).fade(k(2, 2, [0.04, 0.12, 0.8][i], [0.12, 0.2, 0.88][i])))
      bill[1].forEach((cell, i) =>
        cell
          .write(texts[1][i])
          .fade(k(2, 3, [0.2, 0.34, 0.84][i], [0.28, 0.42, 0.92][i]) * second)
          .tone(i === 2 ? c.compute : c.base, i === 2 ? 1 : 0),
      )
      bill[0][2].tone(c.compute, 1 - 0.75 * k(2, 3, 0.84, 0.92) * second)
    },
  }
}

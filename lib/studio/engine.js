import { tr, english } from '@/lib/locale'
import { physicalScene } from './physicalScene'
import { neuralScene } from './neuralScene'
import { languageScene } from './languageScene'
import { multimodalScene } from './multimodalScene'
import { computerScene } from './computerScene'
import {
  BoxGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  InstancedMesh,
  LinearFilter,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  QuadraticBezierCurve3,
  Raycaster,
  SRGBColorSpace,
  Scene,
  SphereGeometry,
  Spherical,
  Sprite,
  SpriteMaterial,
  TubeGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import { tensor4 } from './tensor4'
import { hardwareScene } from './hardware'
import { tensorScene } from './tensors'
import { systemsScene } from './systems'
import { foundations } from './foundations'

const THREE = {
  BoxGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  InstancedMesh,
  LinearFilter,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  QuadraticBezierCurve3,
  Raycaster,
  SRGBColorSpace,
  Scene,
  SphereGeometry,
  Spherical,
  Sprite,
  SpriteMaterial,
  TubeGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
}
const clamp = THREE.MathUtils.clamp
const secondsPerStep = 4

function sceneBuilder(id) {
  if (id === '1-5') return computerScene
  if (id.startsWith('9-')) return physicalScene
  if (id.startsWith('10-')) return neuralScene
  if (id.startsWith('11-')) return languageScene
  if (id.startsWith('12-')) return multimodalScene
  if (id === 'tensor4') return tensor4
  if (id === 'home') return hardwareScene
  if (id === 'project') return systemsScene
  if (id.startsWith('1-')) return foundations
  if (id === '2-3' || /^[45]-/.test(id)) return tensorScene
  return /^[23]-/.test(id) ? hardwareScene : systemsScene
}

function drawingSurface(doc) {
  const options = { antialias: true, alpha: true, powerPreference: 'high-performance' }
  const canvas = doc.createElement('canvas')
  try {
    const gl = canvas.getContext('webgl2', options) || canvas.getContext('webgl', options)
    if (gl) {
      const renderer = new THREE.WebGLRenderer({ ...options, canvas, context: gl })
      renderer.outputColorSpace = THREE.SRGBColorSpace
      return { canvas, renderer }
    }
  } catch {
    // A browser may allow context creation but reject a required WebGL capability.
  }
  const fallback = doc.createElement('canvas')
  if (!fallback.getContext('2d'))
    throw new Error(tr('This browser cannot display the scene.', 'Ce navigateur ne peut pas afficher la scène.'))
  return { canvas: fallback, renderer: null }
}

function sceneApi(T, scene, seek, feedback, doc, flat) {
  const root = new T.Group(),
    axes = new T.Vector3(0, 1, 0),
    cache = new Map()
  scene.add(root)
  function group(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group()
    g.position.set(x, y, z)
    parent.add(g)
    return g
  }
  function shape(parent, x, y, z, key, create, color) {
    if (!cache.has(key)) cache.set(key, create())
    const o = new T.Mesh(cache.get(key), new T.MeshStandardMaterial({ color, metalness: 0.23, roughness: 0.51 }))
    o.position.set(x, y, z)
    parent.add(o)
    return o
  }
  function box(parent, x, y, z, w, h, d, color, bevel = 0.025) {
    const o = shape(
      parent,
      x,
      y,
      z,
      'b' + [w, h, d, bevel],
      () => {
        const r = Math.min(bevel, w * 0.24, h * 0.24, d * 0.24)
        if (!r || flat) return new T.BoxGeometry(w, h, d)
        const geo = new T.BoxGeometry(w, h, d, 3, 3, 3),
          attr = geo.attributes.position,
          n = geo.attributes.normal
        for (let i = 0; i < attr.count; i++) {
          const a = new T.Vector3().fromBufferAttribute(attr, i)
          const q = new T.Vector3(...a.toArray().map((u, j) => Math.sign(u) * ([w, h, d][j] / 2 - r)))
          const dir = new T.Vector3(
            ...a.toArray().map((v, j) => (Math.abs(v) > [w, h, d][j] * 0.4 ? Math.sign(v) : 0)),
          ).normalize()
          q.addScaledVector(dir, r)
          attr.setXYZ(i, q.x, q.y, q.z)
          n.setXYZ(i, dir.x, dir.y, dir.z)
        }
        return geo
      },
      color,
    )
    o.userData.bounds = [w, h, d]
    return o
  }
  function cyl(parent, x, y, z, r, h, color) {
    const o = shape(parent, x, y, z, 'c' + [r, h], () => new T.CylinderGeometry(r, r, h, r < 0.1 ? 10 : 32), color)
    o.userData.bounds = [2 * r, h, 2 * r]
    return o
  }
  function line(parent, ps, color, width = 0.025) {
    const g = group(parent)
    for (let i = 1; i < ps.length; i++) {
      const a = new T.Vector3(...ps[i - 1]),
        b = new T.Vector3(...ps[i]),
        mid = a.clone().lerp(b, 0.5),
        v = b.sub(a)
      if (v.length() < 0.00001) continue
      const o = cyl(g, ...mid.toArray(), width, v.length(), color)
      o.quaternion.setFromUnitVectors(axes, v.normalize())
      o.material.emissive.set(color)
      o.material.emissiveIntensity = 0.28
    }
    return g
  }
  function tag(parent, x, y, z, text, color = '#ffffff', size = 0.34) {
    const c = doc.createElement('canvas'),
      ctx = c.getContext('2d'),
      font = '700 60px "DM Sans", system-ui, sans-serif'
    ctx.font = font
    c.width = Math.ceil(ctx.measureText(text).width) + 40
    c.height = 94
    ctx.font = font
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineWidth = 12
    ctx.strokeStyle = 'rgba(5,16,29,.95)'
    ctx.lineJoin = 'round'
    ctx.strokeText(text, c.width / 2, 48)
    ctx.fillStyle = new T.Color(color).getStyle()
    ctx.fillText(text, c.width / 2, 48)
    const tex = new T.CanvasTexture(c)
    tex.colorSpace = T.SRGBColorSpace
    const obj = new T.Sprite(
      new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false }),
    )
    obj.position.set(x, y, z)
    obj.scale.set((c.width / 94) * size * 1.23, size * 1.23, 1)
    obj.renderOrder = 15
    parent.add(obj)
    return obj
  }
  function pickable(o, k) {
    o.userData.pickKey = k
    return o
  }
  return { T, root, box, cyl, line, tag, group, pickable, feedback, seek, webgl: !flat }
}
function projectedDraw(scene, camera, threeCanvas) {
  const can = threeCanvas,
    ctx = can.getContext('2d'),
    w = can.width,
    h = can.height,
    T = THREE
  scene.updateMatrixWorld(true)
  camera.updateMatrixWorld(true)
  const project = (p) => {
    p.project(camera)
    return [((1 + p.x) * w) / 2, ((1 - p.y) * h) / 2, p.z]
  }
  ctx.clearRect(0, 0, w, h)
  let items = [],
    labels = []
  scene.traverseVisible((o) => {
    if (o.isSprite && o.material.map?.image) {
      let p = o.getWorldPosition(new T.Vector3()),
        [x, y] = project(p.clone()),
        size = o.getWorldScale(new T.Vector3())
      let k = h / (2 * Math.tan((camera.fov * Math.PI) / 360) * -p.applyMatrix4(camera.matrixWorldInverse).z)
      labels.push(() =>
        ctx.drawImage(o.material.map.image, x - (size.x * k) / 2, y - (size.y * k) / 2, size.x * k, size.y * k),
      )
      return
    }
    if (!o.isMesh || o.isInstancedMesh || !o.material.color) return
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox()
    let b = o.geometry.boundingBox,
      pts = Array.from({ length: 8 }, (_, i) =>
        project(
          new T.Vector3(
            i & 1 ? b.max.x : b.min.x,
            i & 2 ? b.max.y : b.min.y,
            i & 4 ? b.max.z : b.min.z,
          ).applyMatrix4(o.matrixWorld),
        ),
      )
    ;[
      [0, 1, 3, 2],
      [4, 5, 7, 6],
      [0, 4, 6, 2],
      [1, 5, 7, 3],
      [2, 3, 7, 6],
      [0, 1, 5, 4],
    ].forEach((indices, i) => {
      const ps = indices.map((j) => pts[j]),
        z = ps.reduce((a, p) => a + p[2], 0) / 4
      items.push([
        z,
        ps,
        o.material.color.clone().multiplyScalar([0.7, 0.9, 0.58, 0.66, 1.25, 0.5][i]).getStyle(),
        o.material.opacity,
      ])
    })
  })
  items.sort((a, b) => b[0] - a[0])
  for (let [, points, c, opacity] of items) {
    ctx.beginPath()
    ctx.moveTo(...points[0])
    for (let i = 1; i < 4; i++) ctx.lineTo(...points[i])
    ctx.closePath()
    ctx.globalAlpha = opacity
    ctx.fillStyle = c
    ctx.fill()
    ctx.globalAlpha = 1
  }
  labels.forEach((fn) => fn())
}

function releaseScene(scene, renderer) {
  const resources = new Set()
  scene.traverse((object) => {
    if (object.geometry) resources.add(object.geometry)
    if (object.isInstancedMesh) resources.add(object)
    if (!object.material) return
    for (const material of [object.material].flat()) {
      for (const entry of Object.values(material)) if (entry?.isTexture) resources.add(entry)
      resources.add(material)
    }
  })
  resources.forEach((resource) => resource.dispose())
  scene.clear()
  if (renderer) {
    renderer.dispose()
    renderer.forceContextLoss()
  }
}

export function mountStudio(host, id, onState) {
  const doc = host.ownerDocument
  const win = doc.defaultView
  const { canvas, renderer } = drawingSurface(doc)
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200)
  const gpu = id === '2-1' || id === 'home'
  const reduced = win.matchMedia('(prefers-reduced-motion: reduce)')
  const now = () => win.performance.now() / 1000
  let destroyed = false,
    offscreen = false,
    contextLost = false
  let t = 0,
    speed = 1,
    playing = false,
    message = ''
  let zoom = 1,
    drift = gpu && !reduced.matches,
    driftTime = 0
  let last = 0,
    frame = 0,
    animateUntil = 0,
    lastReport = 0
  let width = 0,
    height = 0
  let total = Infinity

  const sun = new THREE.DirectionalLight(0xffefd7, 2.15)
  const rim = new THREE.DirectionalLight(0xbadfff, 2.56)
  const side = new THREE.DirectionalLight(0xffba7d, 0.89)
  sun.position.set(5, 10, 7)
  rim.position.set(-5, 4, -7)
  side.position.set(-8, 1, 4)
  scene.add(sun, rim, side, new THREE.HemisphereLight(0xe8f8ff, 0x5379a3, 1.63))

  function setTime(value) {
    if (!Number.isFinite(value)) return
    t = clamp(value, 0, total)
    playing = false
  }
  const api = sceneApi(
    THREE,
    scene,
    setTime,
    (value) => {
      message = value || ''
    },
    doc,
    !renderer,
  )
  let config
  try {
    config = sceneBuilder(id)(api, id, english)
  } catch (error) {
    releaseScene(scene, renderer)
    throw error
  }
  const steps = config.steps.map(([title]) => title)
  const buttons = (config.buttons || []).map(([title]) => title)
  total = steps.length
  const startCamera = config.camera || (gpu ? [8, 6.6, 12] : [8, 7, 12])
  const initial = new THREE.Spherical().setFromVector3(new THREE.Vector3(...startCamera))
  const orbit = initial.clone()
  const pointer = new THREE.Vector2()
  const raycaster = new THREE.Raycaster()
  const touches = new Map()
  let clickOrigin = null
  const listeners = new win.AbortController()
  const listen = (target, type, callback, options = {}) =>
    target.addEventListener(type, callback, { ...options, signal: listeners.signal })

  function report() {
    if (destroyed) return
    const step = Math.min(total - 1, Math.floor(t))
    const [title, description] = config.steps[step]
    onState({
      t,
      playing,
      total,
      step,
      title,
      description,
      buttons,
      hint: config.hint || '',
      message,
      webgl: !!renderer && !contextLost,
      steps,
      assembled: config.assembled ?? 0,
      lanes: config.lanes,
      sample: config.sample,
    })
  }

  function paint(elapsed = now()) {
    if (destroyed || !width || !height || contextLost) return
    config.update(t, elapsed)
    const cluster = id.startsWith('6-') || id === 'project'
    const extra = Math.max(0, Math.abs(Math.cos(orbit.phi)) - 0.43) * 4
    const framing = Math.max(gpu ? 9.34 + extra : cluster ? 9.6 : 8.75, (gpu ? 12.08 : 13.3) / camera.aspect)
    if (gpu) {
      // Center the exploded board in perspective and keep its corners in view on rotation.
      api.root.position.y = (1.19 * Math.sin(orbit.phi)) / Math.sin(initial.phi)
    }
    orbit.radius = framing / (2 * Math.tan((camera.fov * Math.PI) / 360) * zoom)
    camera.position.setFromSpherical(orbit)
    camera.lookAt(0, 0, 0)
    camera.updateMatrixWorld()
    if (renderer) renderer.render(scene, camera)
    else projectedDraw(scene, camera, canvas)
  }

  function visible() {
    return !destroyed && !contextLost && !doc.hidden && !offscreen && width && height
  }
  function schedule() {
    if (!frame && visible() && (playing || drift || now() < animateUntil)) {
      frame = win.requestAnimationFrame(tick)
    }
  }
  function tick(ms) {
    frame = 0
    if (!visible()) {
      last = 0
      return
    }
    const elapsed = ms / 1000
    const dt = last ? clamp(elapsed - last, 0, 0.1) : 0
    last = elapsed
    if (playing) {
      t = Math.min(total, t + (dt * speed) / secondsPerStep)
      if (t >= total) playing = false
      if (!playing || elapsed - lastReport >= 1 / 30) {
        report()
        lastReport = elapsed
      }
    }
    if (drift) {
      driftTime += dt
      orbit.theta = initial.theta + 0.14 * Math.sin(driftTime * 0.41)
    }
    paint(elapsed)
    schedule()
  }
  function resize() {
    if (destroyed) return
    width = host.clientWidth
    height = host.clientHeight
    if (!width || !height) return
    const density = Math.min(win.devicePixelRatio || 1, renderer ? 2 : 1.5)
    if (renderer) {
      renderer.setPixelRatio(density)
      renderer.setSize(width, height, false)
    } else {
      canvas.width = Math.round(width * density)
      canvas.height = Math.round(height * density)
    }
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    paint()
    schedule()
  }

  function refresh(animate = false) {
    if (destroyed) return
    drift = false
    if (animate) animateUntil = now() + 0.88
    paint()
    report()
    schedule()
  }
  function interact(action) {
    if (destroyed || !action) return
    playing = false
    drift = false
    action()
    refresh(true)
  }
  function zoomBy(factor) {
    if (!(factor > 0 && Number.isFinite(factor))) return
    zoom = clamp(zoom * factor, 0.52, 3.1)
    drift = false
    paint()
  }
  function rotate(dx, dy) {
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) return
    orbit.theta -= dx * 0.008
    orbit.phi = clamp(orbit.phi - dy * 0.008, 0.06, Math.PI - 0.06)
    drift = false
    paint()
  }
  function recenter() {
    orbit.copy(initial)
    zoom = 1
    drift = false
    paint()
  }
  function pick(x, y) {
    if (!config.pick || !width || !height) return
    const rect = canvas.getBoundingClientRect()
    pointer.set((2 * (x - rect.left)) / rect.width - 1, 1 - (2 * (y - rect.top)) / rect.height)
    raycaster.setFromCamera(pointer, camera)
    for (const hit of raycaster.intersectObject(api.root, true)) {
      let key,
        shown = true
      for (let node = hit.object; node; node = node.parent) {
        if (!node.visible) shown = false
        if (key === undefined) key = node.userData.pickKey
      }
      if (shown && key !== undefined) {
        interact(() => config.pick(key))
        return
      }
    }
  }

  function down(event) {
    if (event.button !== 0) return
    drift = false
    host.focus({ preventScroll: true })
    canvas.setPointerCapture(event.pointerId)
    const point = [event.clientX, event.clientY]
    touches.set(event.pointerId, point)
    clickOrigin = touches.size === 1 ? point : null
  }
  function move(event) {
    const previous = touches.get(event.pointerId)
    if (!previous) return
    const x = event.clientX,
      y = event.clientY
    touches.set(event.pointerId, [x, y])
    if (clickOrigin && Math.hypot(x - clickOrigin[0], y - clickOrigin[1]) > 4) clickOrigin = null
    if (touches.size === 1 && !clickOrigin) {
      rotate(x - previous[0], y - previous[1])
    } else if (touches.size === 2) {
      const [, [ax, ay]] = [...touches].find(([key]) => key !== event.pointerId)
      const oldDistance = Math.hypot(ax - previous[0], ay - previous[1])
      if (oldDistance > 2) zoomBy(Math.hypot(ax - x, ay - y) / oldDistance)
    }
  }
  function up(event) {
    if (!touches.delete(event.pointerId)) return
    if (clickOrigin && event.type === 'pointerup') pick(event.clientX, event.clientY)
    clickOrigin = null
  }
  function onKey(event) {
    const keys = {
      ArrowLeft: () => rotate(20, 0),
      ArrowRight: () => rotate(-20, 0),
      ArrowUp: () => rotate(0, 20),
      ArrowDown: () => rotate(0, -20),
      '+': () => zoomBy(1.15),
      '=': () => zoomBy(1.15),
      '-': () => zoomBy(1 / 1.15),
      Home: recenter,
    }
    if (!Object.hasOwn(keys, event.key) || event.altKey || event.ctrlKey || event.metaKey) return
    event.preventDefault()
    keys[event.key]()
  }
  function resumeVisible() {
    last = 0
    if (visible()) {
      paint()
      schedule()
    }
  }
  listen(canvas, 'pointerdown', down)
  listen(canvas, 'pointermove', move)
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(canvas, event, up)
  listen(
    canvas,
    'wheel',
    (event) => {
      if (!event.ctrlKey && !event.altKey && doc.activeElement !== host) return
      event.preventDefault()
      const factor = event.deltaMode === 1 ? 15 : event.deltaMode === 2 ? height : 1
      zoomBy(Math.exp(-event.deltaY * factor * 0.0016))
    },
    { passive: false },
  )
  listen(host, 'keydown', onKey)
  listen(doc, 'visibilitychange', resumeVisible)
  listen(reduced, 'change', () => {
    if (reduced.matches) drift = false
  })
  listen(canvas, 'webglcontextlost', (event) => {
    event.preventDefault()
    contextLost = true
    playing = false
    message = tr(
      'Graphics interrupted. Restart 3D rendering.',
      'Rendu graphique interrompu. La scène reprendra dès que la carte sera disponible.',
    )
    report()
  })
  listen(canvas, 'webglcontextrestored', () => {
    contextLost = false
    message = ''
    resize()
    report()
  })
  const observer = new win.ResizeObserver(resize)
  const visibility = new win.IntersectionObserver((entries) => {
    offscreen = !entries[entries.length - 1].isIntersecting
    resumeVisible()
  })
  host.appendChild(canvas)
  observer.observe(host)
  visibility.observe(host)
  resize()
  report()

  return {
    play() {
      if (destroyed || contextLost) return
      if (t >= total) t = 0
      last = 0
      playing = true
      refresh()
    },
    pause() {
      playing = false
      refresh()
    },
    seek(value) {
      setTime(value)
      refresh()
    },
    rate(value) {
      if (Number.isFinite(value) && value > 0) speed = value
    },
    reset() {
      if (destroyed) return
      setTime(0)
      message = ''
      orbit.copy(initial)
      zoom = 1
      config.reset?.()
      refresh(true)
    },
    recenter,
    zoom: zoomBy,
    edit(sample) {
      if (config.edit) interact(() => config.edit(sample))
    },
    invoke(index) {
      interact(config.buttons?.[index]?.[1])
    },
    rotate,
    destroy() {
      if (destroyed) return
      destroyed = true
      listeners.abort()
      touches.clear()
      observer.disconnect()
      visibility.disconnect()
      win.cancelAnimationFrame(frame)
      canvas.remove()
      releaseScene(scene, renderer)
    },
  }
}

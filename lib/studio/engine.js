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
export const secondsPerStep = 4

// Camera tracks are functions of lesson time so scrubbing replays exactly the same view.
// Keep text-heavy boards nearly front-on. The die and racks benefit from more parallax.
function cameraTrack(id) {
  if (id === '2-1' || id === 'home') return { swing: 0.18, rise: 0.21, push: 0.08 }
  if (id === '1-1') return { swing: 0.048, rise: 0.22, push: 0.065 }
  if (id === '1-5' || id === '2-3' || id === '2-4' || id === 'tensor4')
    return { swing: 0.045, rise: 0.12, push: 0.045 }
  if (id.startsWith('6-') || id === 'project') return { swing: 0.15, rise: 0.1, push: 0.03 }
  if (/^[239]-/.test(id)) return { swing: 0.102, rise: 0.09, push: 0.035 }
  return { swing: 0.047, rise: 0.046, push: 0.03 }
}

// Vertical span and center offset for the front edges of the different lab benches.
function benchFrame(id) {
  if (id === '7-2') return [11.65, 1.85]
  if (id.startsWith('6-') || id === 'project') return [10.8, 0.2]
  if (/^[78]-/.test(id) || id === '9-4') return [10.15, 0.81]
  if (id === '10-1' || id === '9-3') return [9.55, 0]
  return [8.75, 0]
}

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
    const o = new T.Mesh(cache.get(key), new T.MeshStandardMaterial({ color, metalness: 0.17, roughness: 0.45 }))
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
  const targets = []
  function pickable(o, k) {
    targets.push(o)
    o.userData.pickKey = k
    return o
  }
  return { T, root, box, cyl, line, tag, group, pickable, targets, feedback, seek, webgl: !flat }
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
    cueEnd = null,
    message = ''
  let zoom = 1,
    guided = true,
    dolly = 1
  let last = 0,
    frame = 0,
    animateUntil = 0,
    lastReport = 0
  let width = 0,
    height = 0
  let total = Infinity

  const sun = new THREE.DirectionalLight(0xfff2d9, 2.3)
  const rim = new THREE.DirectionalLight(0x8ccfff, 2.8)
  const fill = new THREE.DirectionalLight(0xd9f9ff, 0.68)
  sun.position.set(-6, 10, 6)
  rim.position.set(6, 3, -7)
  scene.add(sun, rim, fill, new THREE.HemisphereLight(0xe6f7ff, 0x769dbb, 1.35))

  function stop() {
    playing = false
    cueEnd = null
  }
  function setTime(value) {
    if (!Number.isFinite(value)) return
    t = clamp(value, 0, total)
    stop()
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
  const track = cameraTrack(id)
  const [floor, offsetY] = benchFrame(id)
  api.root.position.y += offsetY
  const pointer = new THREE.Vector2()
  const raycaster = new THREE.Raycaster()
  const touches = new Map()
  let clickOrigin = null
  let hover = null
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
    // These two labs animate placement on the wall clock as well as the playback clock.
    if (reduced.matches && (gpu || id === 'tensor4')) config.update(t, elapsed + 1)
    if (guided) {
      const phase = reduced.matches ? 0 : (Math.PI * t) / total
      const focus = Math.sin(phase) ** 2
      orbit.theta = initial.theta + track.swing * Math.sin(2 * phase)
      orbit.phi = initial.phi - track.rise * focus
      dolly = 1 + track.push * focus
    }
    const extra = Math.max(0, Math.abs(Math.cos(orbit.phi)) - 0.43) * 4
    const framing = Math.max(gpu ? 9.82 + extra : floor, (gpu ? 12.08 : 13.3) / camera.aspect)
    if (gpu) {
      // Center the exploded board in perspective and keep its corners in view on rotation.
      api.root.position.y = (1.19 * Math.sin(orbit.phi)) / Math.sin(initial.phi)
    }
    orbit.radius = framing / (2 * Math.tan((camera.fov * Math.PI) / 360) * zoom * dolly)
    camera.position.setFromSpherical(orbit)
    fill.position.copy(camera.position)
    camera.lookAt(0, 0, 0)
    camera.updateMatrixWorld()
    // Brighten only the hovered surface, restoring the animation's exact color after drawing.
    const color = hover?.material?.color
    const base = color?.clone()
    if (color) color.lerp(white, 0.18)
    if (renderer) renderer.render(scene, camera)
    else projectedDraw(scene, camera, canvas)
    if (color) color.copy(base)
  }

  function visible() {
    return !destroyed && !contextLost && !doc.hidden && !offscreen && width && height
  }
  function schedule() {
    if (!frame && visible() && (playing || now() < animateUntil)) {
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
      const end = cueEnd ?? total
      t = Math.min(end, t + (dt * speed) / secondsPerStep)
      if (t >= end) stop()
      if (!playing || elapsed - lastReport >= 1 / 30) {
        report()
        lastReport = elapsed
      }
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
    if (animate && !reduced.matches) animateUntil = now() + 0.88
    paint()
    report()
    schedule()
  }
  function interact(action) {
    if (destroyed || !action) return
    stop()
    action()
    refresh(true)
  }
  function interruptCue() {
    if (cueEnd === null) return
    stop()
    report()
  }
  function zoomBy(factor) {
    if (!(factor > 0 && Number.isFinite(factor))) return
    interruptCue()
    zoom = clamp(zoom * factor, 0.52, 3.1)
    guided = false
    paint()
  }
  function rotate(dx, dy) {
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) return
    interruptCue()
    orbit.theta -= dx * 0.008
    orbit.phi = clamp(orbit.phi - dy * 0.008, 0.06, Math.PI - 0.06)
    guided = false
    paint()
  }
  function recenter() {
    interruptCue()
    guided = true
    zoom = 1
    paint()
  }
  function hitAt(x, y) {
    if (!config.pick || !width || !height) return
    const rect = canvas.getBoundingClientRect()
    pointer.set((2 * (x - rect.left)) / rect.width - 1, 1 - (2 * (y - rect.top)) / rect.height)
    raycaster.setFromCamera(pointer, camera)
    for (const hit of raycaster.intersectObjects(api.targets, true)) {
      let key,
        shown = true
      for (let node = hit.object; node; node = node.parent) {
        if (!node.visible) shown = false
        if (key === undefined) key = node.userData.pickKey
      }
      if (shown && key !== undefined) return { object: hit.object, key }
    }
  }

  const white = new THREE.Color(0xffffff)
  function highlight(object) {
    if (object === hover) return
    hover = object
    canvas.style.cursor = hover ? 'pointer' : ''
    paint()
  }
  function down(event) {
    if (event.button !== 0) return
    interruptCue()
    highlight(null)
    host.focus({ preventScroll: true })
    canvas.setPointerCapture(event.pointerId)
    const point = [event.clientX, event.clientY]
    touches.set(event.pointerId, point)
    clickOrigin = touches.size === 1 ? point : null
  }
  function move(event) {
    const previous = touches.get(event.pointerId)
    if (!previous) {
      if (!playing && event.pointerType === 'mouse') highlight(hitAt(event.clientX, event.clientY)?.object || null)
      return
    }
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
    if (clickOrigin && event.type === 'pointerup') {
      const hit = hitAt(event.clientX, event.clientY)
      if (hit) interact(() => config.pick(hit.key))
    }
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
  listen(canvas, 'pointerleave', () => highlight(null))
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(canvas, event, up)
  listen(
    canvas,
    'wheel',
    (event) => {
      // After clicking a part, normal scrolling must still reach the next lesson action.
      if (!event.ctrlKey && !event.altKey && !host.closest('.scene.large')) return
      event.preventDefault()
      const factor = event.deltaMode === 1 ? 15 : event.deltaMode === 2 ? height : 1
      zoomBy(Math.exp(-event.deltaY * factor * 0.0016))
    },
    { passive: false },
  )
  listen(host, 'keydown', onKey)
  listen(doc, 'visibilitychange', resumeVisible)
  listen(reduced, 'change', () => {
    if (reduced.matches) interruptCue()
    paint()
  })
  listen(canvas, 'webglcontextlost', (event) => {
    event.preventDefault()
    contextLost = true
    stop()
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
    cue(chapter) {
      if (destroyed || contextLost || !Number.isInteger(chapter) || chapter < 0 || chapter >= total) return
      // Stop inside the requested chapter. Its final boundary belongs to the next explanation.
      highlight(null)
      if (reduced.matches || touches.size) setTime(chapter + 0.8)
      else {
        t = chapter
        cueEnd = t + 0.9
        last = 0
        playing = true
      }
      if (visible()) paint()
      report()
      schedule()
    },
    play() {
      if (destroyed || contextLost) return
      if (t >= total) t = 0
      cueEnd = null
      highlight(null)
      last = 0
      playing = true
      refresh()
    },
    pause() {
      stop()
      refresh()
    },
    seek(value) {
      setTime(value)
      refresh(id === 'tensor4')
    },
    rate(value) {
      if (Number.isFinite(value) && value > 0) speed = value
    },
    reset() {
      if (destroyed) return
      setTime(0)
      message = ''
      guided = true
      zoom = 1
      config.reset?.()
      refresh(true)
    },
    recenter,
    zoom: zoomBy,
    edit(sample, restoring = false) {
      if (!config.edit) return
      interact(() => {
        config.edit(sample)
        if (restoring) message = ''
      })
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

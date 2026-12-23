// Plays one lesson scene: narration clock, camera, input and rendering.
import {
  Color,
  DirectionalLight,
  HemisphereLight,
  PCFSoftShadowMap,
  PMREMGenerator,
  PerspectiveCamera,
  Raycaster,
  SRGBColorSpace,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { clamp, createKit, ease, mix } from './kit.js'
import { drawFlat } from './flat.js'
import { clockAt, timeline } from './clock.js'
import { FOV, RAD, frame } from './camera.js'

function renderTarget(doc, forceFlat) {
  const options = { antialias: true, alpha: true, powerPreference: 'high-performance' }
  if (!forceFlat)
    try {
      const canvas = doc.createElement('canvas')
      const gl = canvas.getContext('webgl2', options)
      if (gl) {
        const renderer = new WebGLRenderer({ ...options, canvas, context: gl })
        renderer.outputColorSpace = SRGBColorSpace
        renderer.shadowMap.enabled = true
        renderer.shadowMap.type = PCFSoftShadowMap
        return { canvas, renderer }
      }
    } catch {
      // A browser may allow context creation but reject a required WebGL capability.
    }
  return { canvas: doc.createElement('canvas'), renderer: null }
}

// Room kept between a label and the edge of the picture, in pixels.
const EDGE = 4

export function mountStage(host, build, { lang, onState = (_state) => {}, flat: forceFlat = false }) {
  const doc = host.ownerDocument
  const win = doc.defaultView
  const { canvas, renderer } = renderTarget(doc, forceFlat)
  const scene = new Scene()
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 300)
  const reduced = win.matchMedia('(prefers-reduced-motion: reduce)')
  const now = () => win.performance.now() / 1000

  let t = 0
  let playing = false
  let stopAt = null
  let speed = 1
  let message = ''
  let destroyed = false
  let offscreen = false
  let contextLost = false
  let gated = false
  let released = -1
  let request = 0
  let last = 0
  let lastPaint = 0
  let animateUntil = 0
  let width = 0
  let height = 0
  let frozen = false
  // The learner's own viewpoint is an offset, so the camera keeps following the explanation.
  const view = { yaw: 0, pitch: 0, zoom: 1 }

  const sun = new DirectionalLight('#fff4e2', 1.45)
  sun.position.set(-5, 11, 7)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.radius = 5
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.03
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 })
  const rim = new DirectionalLight('#8fd0ff', 0.9)
  rim.position.set(7, 4, -8)
  scene.add(sun, rim, new HemisphereLight('#e9f6ff', '#7d9bb0', 0.45))
  let environment
  if (renderer) {
    const generator = new PMREMGenerator(renderer)
    environment = generator.fromScene(new RoomEnvironment(renderer), 0.04).texture
    scene.environment = environment
    generator.dispose()
  }

  const stop = () => {
    playing = false
    stopAt = null
  }
  const setTime = (value) => {
    if (!Number.isFinite(value)) return
    message = ''
    t = clamp(value, 0, line.total)
    released = -1
    stop()
  }
  const start = (from, until) => {
    message = ''
    t = from
    stopAt = until
    released = -1
    last = 0
    playing = true
  }
  const endOf = (step) => line.moment(step, line.plan[step].beats.length - 1, 1)
  const studio = createKit({
    scene,
    doc,
    lang,
    flat: !renderer,
    hooks: {
      say: (value) => {
        message = value || ''
      },
      play: (step, beat = 0) => {
        if (reduced.matches) setTime(endOf(step))
        else start(line.moment(step, beat), endOf(step))
      },
      goto: (step, beat = 0, k = 1) => setTime(line.moment(step, beat, k)),
    },
  })

  function release() {
    const resources = new Set()
    scene.traverse((object) => {
      if (object.geometry) resources.add(object.geometry)
      if (object.isInstancedMesh) resources.add(object)
      for (const material of [object.material].flat().filter(Boolean)) {
        for (const entry of Object.values(material)) if (entry?.isTexture) resources.add(entry)
        resources.add(material)
      }
    })
    resources.forEach((resource) => resource.dispose())
    scene.clear()
    if (renderer) {
      environment?.dispose()
      sun.shadow.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    }
  }

  let config
  let line
  try {
    config = build(studio.kit)
    line = timeline(config.steps)
  } catch (error) {
    release()
    throw error
  }
  // One flat list of beats with their shot. A beat without a shot keeps the previous one.
  const shots = []
  const firstBeat = []
  for (const step of config.steps) {
    firstBeat.push(shots.length)
    step.beats.forEach((beat, i) => {
      const shot = beat.shot ?? (i === 0 ? step.shot : undefined) ?? shots[shots.length - 1]
      if (!shot) throw new Error('The first beat needs a shot')
      shots.push(shot)
    })
  }
  studio.begin()
  studio.commit()
  const extents = new Map()
  for (const shot of new Set(shots)) extents.set(shot, studio.extent(shot.on))
  let solved = new Map()

  function solve(shot) {
    if (solved.has(shot)) return solved.get(shot)
    const { corners, texts } = extents.get(shot)
    const yaw = (shot.yaw ?? 0) * RAD
    const pitch = (shot.pitch ?? 24) * RAD
    let result = frame([...corners, ...texts.map((text) => text.at)], yaw, pitch, camera.aspect, shot.pad)
    // Labels have a fixed size in pixels, so the space they need grows with the distance. A few rounds settle it.
    const right = new Vector3(Math.cos(yaw), 0, -Math.sin(yaw))
    const above = new Vector3(-Math.sin(yaw) * Math.sin(pitch), Math.cos(pitch), -Math.cos(yaw) * Math.sin(pitch))
    for (let round = 0; round < 5 && texts.length; round++) {
      const unit = (2 * result.distance * Math.tan((FOV * RAD) / 2)) / height
      const points = texts.flatMap(({ label, at }) => {
        const { x, y } = label.pivot
        const w = label.restWidth * unit
        const h = label.restHeight * unit
        return [
          [-x * w, -y * h],
          [(1 - x) * w, (1 - y) * h],
        ].map(([a, b]) => at.clone().addScaledVector(right, a).addScaledVector(above, b))
      })
      result = frame([...corners, ...points], yaw, pitch, camera.aspect, shot.pad)
    }
    solved.set(shot, result)
    return result
  }

  function placeCamera(clock) {
    const slot = line.plan[clock.step].beats
    const index = firstBeat[clock.step] + clock.beat
    let { yaw, pitch, distance, target } = solve(shots[index])
    target = target.clone()
    const { seconds } = slot[clock.beat]
    const k = ease((clock.k * seconds) / Math.min(1.5, seconds * 0.45))
    if (!frozen && !reduced.matches && index > 0 && k < 1 && shots[index - 1] !== shots[index]) {
      const before = solve(shots[index - 1])
      yaw = mix(before.yaw, yaw, k)
      pitch = mix(before.pitch, pitch, k)
      distance = before.distance ** (1 - k) * distance ** k
      target.lerpVectors(before.target, target, k)
    }
    // A slow sway reveals depth without competing with the lesson.
    if (!frozen && !reduced.matches) yaw += 1.6 * RAD * Math.sin((clock.seconds * Math.PI) / 9)
    yaw += view.yaw
    pitch = clamp(pitch + view.pitch, -0.2, Math.PI / 2 - 0.02)
    camera.position
      .set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
      .multiplyScalar(distance / view.zoom)
      .add(target)
    camera.lookAt(target)
    camera.updateMatrixWorld()
  }

  const plain = (text) => text.replaceAll('**', '')
  function report() {
    if (destroyed) return
    const clock = clockAt(line, t)
    const current = config.steps[clock.step]
    onState({
      t,
      playing,
      total: line.total,
      step: clock.step,
      beat: clock.beat,
      beats: current.beats.length,
      title: current.title,
      caption: current.beats[clock.beat].say,
      description: current.beats.map((beat) => plain(beat.say)).join(' '),
      elapsed: clock.seconds,
      duration: line.duration,
      buttons: (config.buttons ?? []).map(({ label, on, ready }) => ({
        label: typeof label === 'function' ? label() : label,
        pressed: on?.(),
        disabled: ready ? !ready() : false,
      })),
      hint: config.hint ?? '',
      message,
      webgl: !!renderer && !contextLost,
      steps: config.steps.map((step) => step.title),
      ...config.report?.(clock),
    })
  }

  const framed = (item) => {
    const { step, beat } = line.locate(t)
    return extents.get(shots[firstBeat[step] + beat]).members.has(item)
  }
  const onScreen = (p) => [((1 + p.x) * width) / 2, ((1 - p.y) * height) / 2]
  // Left, top, width and height of a label in CSS pixels.
  function place(label) {
    const [x, y] = onScreen(label.object.getWorldPosition(new Vector3()).project(camera))
    const { center } = label.object
    return [x - center.x * label.cssWidth, y - (1 - center.y) * label.cssHeight, label.cssWidth, label.cssHeight]
  }
  const white = new Color('#ffffff')
  const probe = new Vector3()
  let hover = null
  function paint(time = now()) {
    if (destroyed || !width || !height || contextLost) return false
    const moving = studio.settle(clamp(time - lastPaint, 0, 0.1), reduced.matches)
    lastPaint = time
    const clock = clockAt(line, t, time)
    studio.begin()
    config.update(clock)
    studio.commit()
    placeCamera(clock)
    const unit = (2 * Math.tan((FOV * RAD) / 2)) / height
    for (const label of studio.labels) {
      if (!label.object.visible) continue
      const depth = -label.object.getWorldPosition(probe).applyMatrix4(camera.matrixWorldInverse).z
      label.fit((unit * depth) / (label.object.parent.getWorldScale(probe).x || 1))
      // Slide a label back into the picture when the edge would cut it. Once most of it is out, let it leave.
      const { center } = label.object
      center.copy(label.pivot)
      const [x, y, w, h] = place(label)
      const outside = (from, size, room) => Math.max(EDGE - from, 0) - Math.max(from + size + EDGE - room, 0)
      const [dx, dy] = [outside(x, w, width), outside(y, h, height)]
      const [sx, sy] = [clamp(dx, -w * 0.45, w * 0.45), clamp(dy, -h * 0.45, h * 0.45)]
      center.x -= sx / w
      center.y += sy / h
      label.edge = framed(label) ? 1 : 1 - ease(Math.max(Math.abs(dx - sx), Math.abs(dy - sy)) / 14)
      label.material.opacity *= label.edge
    }
    // Brighten only the hovered surface, restoring the exact color after drawing.
    const color = hover?.material?.color
    const base = color?.clone()
    if (color) color.lerp(white, 0.2)
    if (renderer) renderer.render(scene, camera)
    else drawFlat(scene, camera, canvas)
    if (color) color.copy(base)
    return moving
  }

  const visible = () => !destroyed && !contextLost && !doc.hidden && !offscreen && width && height
  function schedule(force = false) {
    if (!request && visible() && (force || playing || now() < animateUntil)) request = win.requestAnimationFrame(tick)
  }
  function tick(ms) {
    request = 0
    if (!visible()) {
      last = 0
      return
    }
    const time = ms / 1000
    const dt = last ? clamp(time - last, 0, 0.1) : 0
    last = time
    if (playing) {
      const { step, beat } = line.locate(t)
      const { beats, seconds } = line.plan[step]
      let next = t + (dt * speed) / seconds
      // While narration is on, a beat waits for its sentence to finish.
      const edge = (beat + 1 < beats.length ? line.moment(step, beat + 1) : step + 1) - 1e-4
      if (gated && released < firstBeat[step] + beat && next >= edge) next = Math.max(t, edge)
      const end = stopAt ?? line.total
      t = Math.min(end, next)
      if (t >= end) stop()
      report()
    }
    schedule(paint(time))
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
    solved = new Map()
    for (const label of studio.labels) {
      label.density = density
      label.screenScale = clamp(Math.min(width / 700, height / 400), 0.74, 1.2)
      label.measure()
    }
    schedule(paint())
  }
  function refresh(animate = false) {
    if (destroyed) return
    if (animate && !reduced.matches) animateUntil = now() + 0.3
    const moving = paint()
    report()
    schedule(moving)
  }
  function interact(action) {
    if (destroyed || !action) return
    stop()
    action()
    refresh(true)
  }
  function rotate(dx, dy) {
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) return
    view.yaw -= dx * 0.008
    view.pitch = clamp(view.pitch + dy * 0.008, -1.2, 1.2)
    if (!playing) paint()
  }
  function zoomBy(factor) {
    if (!(factor > 0 && Number.isFinite(factor))) return
    view.zoom = clamp(view.zoom * factor, 0.5, 4)
    if (!playing) paint()
  }
  function recenter() {
    Object.assign(view, { yaw: 0, pitch: 0, zoom: 1 })
    if (!playing) paint()
  }

  const pointer = new Vector2()
  const raycaster = new Raycaster()
  function hitAt(x, y) {
    if (!config.pick || !width) return
    const rect = canvas.getBoundingClientRect()
    pointer.set((2 * (x - rect.left)) / rect.width - 1, 1 - (2 * (y - rect.top)) / rect.height)
    raycaster.setFromCamera(pointer, camera)
    for (const hit of raycaster.intersectObjects(studio.targets, true)) {
      let key
      let shown = true
      for (let node = hit.object; node; node = node.parent) {
        if (!node.visible) shown = false
        if (key === undefined) key = node.userData.pickKey
      }
      if (shown && key !== undefined) return { object: hit.object, key, cell: hit.instanceId }
    }
  }
  function highlight(object) {
    if (object === hover) return
    hover = object
    canvas.style.cursor = hover ? 'pointer' : ''
    if (!playing) paint()
  }
  const listeners = new win.AbortController()
  const listen = (target, type, callback, options = {}) =>
    target.addEventListener(type, callback, { ...options, signal: listeners.signal })
  const touches = new Map()
  let clickOrigin = null
  // On a phone, a vertical swipe scrolls the page. Only a sideways one turns the picture then.
  let scrolls = false
  let turns = true
  listen(canvas, 'pointerdown', (event) => {
    if (event.button !== 0) return
    highlight(null)
    host.focus({ preventScroll: true })
    canvas.setPointerCapture(event.pointerId)
    const point = [event.clientX, event.clientY]
    touches.set(event.pointerId, point)
    clickOrigin = touches.size === 1 ? point : null
    scrolls = event.pointerType === 'touch' && win.getComputedStyle(canvas).touchAction === 'pan-y'
    turns = true
  })
  listen(canvas, 'pointermove', (event) => {
    const previous = touches.get(event.pointerId)
    const x = event.clientX
    const y = event.clientY
    if (!previous) {
      if (!playing && event.pointerType === 'mouse') highlight(hitAt(x, y)?.object ?? null)
      return
    }
    touches.set(event.pointerId, [x, y])
    if (clickOrigin && Math.hypot(x - clickOrigin[0], y - clickOrigin[1]) > 4) {
      const vertical = Math.abs(y - clickOrigin[1]) > Math.abs(x - clickOrigin[0])
      clickOrigin = null
      turns = !(scrolls && vertical)
    }
    if (touches.size === 1 && !clickOrigin && turns) rotate(x - previous[0], scrolls ? 0 : y - previous[1])
    else if (touches.size === 2) {
      const [, [ax, ay]] = [...touches].find(([key]) => key !== event.pointerId)
      const before = Math.hypot(ax - previous[0], ay - previous[1])
      if (before > 2) zoomBy(Math.hypot(ax - x, ay - y) / before)
    }
  })
  listen(canvas, 'pointerleave', () => highlight(null))
  const lift = (event) => {
    if (!touches.delete(event.pointerId)) return
    if (clickOrigin && event.type === 'pointerup') {
      const hit = hitAt(event.clientX, event.clientY)
      if (hit) interact(() => config.pick(hit.key, hit.cell))
    }
    clickOrigin = null
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(canvas, type, lift)
  listen(
    canvas,
    'wheel',
    (event) => {
      // Normal scrolling must still reach the next lesson action.
      if (!event.ctrlKey && !event.altKey && !host.closest('.scene.large')) return
      event.preventDefault()
      const factor = event.deltaMode === 1 ? 15 : event.deltaMode === 2 ? height : 1
      zoomBy(Math.exp(-event.deltaY * factor * 0.0016))
    },
    { passive: false },
  )
  listen(host, 'keydown', (event) => {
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
  })
  const wake = () => {
    last = 0
    if (visible()) schedule(paint())
  }
  listen(doc, 'visibilitychange', wake)
  listen(reduced, 'change', () => {
    if (reduced.matches) stop()
    refresh()
  })
  listen(canvas, 'webglcontextlost', (event) => {
    event.preventDefault()
    contextLost = true
    stop()
    message = studio.kit.t(
      'Graphics interrupted. The scene returns as soon as the graphics card is available.',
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
  const sizes = new win.ResizeObserver(resize)
  const visibility = new win.IntersectionObserver((entries) => {
    offscreen = !entries[entries.length - 1].isIntersecting
    wake()
  })
  host.appendChild(canvas)
  sizes.observe(host)
  visibility.observe(host)
  resize()
  report()

  return {
    // Play one step, then wait on its final picture while the learner reads.
    cue(step) {
      if (destroyed || contextLost || !Number.isInteger(step) || step < 0 || step >= line.total) return
      highlight(null)
      Object.assign(view, { yaw: 0, pitch: 0, zoom: 1 })
      studio.kit.play(step)
      refresh()
    },
    play() {
      if (destroyed || contextLost) return
      highlight(null)
      // From the last picture, playing means playing again.
      start(t > line.total - 0.01 ? 0 : t, null)
      refresh()
    },
    pause() {
      stop()
      refresh()
    },
    seek(value) {
      setTime(value)
      refresh()
    },
    // The picture where the learner's own changes matter most.
    explore() {
      const [step, beat = 0, k = 1] = config.explore ?? [0, 0, 0]
      setTime(line.moment(step, beat, k))
      refresh()
    },
    rate(value) {
      if (Number.isFinite(value) && value > 0) speed = value
    },
    // Read the current step aloud. Each beat then waits until release() is called.
    narrate(value) {
      gated = value
      if (value) {
        const { step, beat, k } = line.locate(t)
        const over = beat === line.plan[step].beats.length - 1 && k > 0.98
        start(line.moment(step, over ? 0 : beat), endOf(step))
      }
      refresh()
    },
    release() {
      const { step, beat } = line.locate(t)
      released = firstBeat[step] + beat
    },
    reset() {
      if (destroyed) return
      setTime(0)
      message = ''
      config.reset?.()
      Object.assign(view, { yaw: 0, pitch: 0, zoom: 1 })
      refresh(true)
    },
    recenter,
    zoom: zoomBy,
    rotate,
    edit(sample, restoring = false) {
      if (!config.edit) return
      interact(() => {
        config.edit(sample)
        if (restoring) message = ''
      })
    },
    invoke(index) {
      interact(config.buttons?.[index]?.run)
    },

    // The rest serves tools/ only.
    freeze(value) {
      frozen = value
      paint()
    },
    captions: () => config.steps.map((step) => step.beats.map((beat) => beat.say)),
    moments: () =>
      line.plan.map((step, i) => step.beats.map((_, b) => [line.moment(i, b, 0.5), line.moment(i, b, 0.97)])),
    inspect() {
      const rows = []
      for (const label of studio.labels) {
        if (!label.object.visible || (label.material.opacity < 0.2 && label.edge > 0.95)) continue
        const [x, y, w, h] = place(label)
        rows.push({
          kind: 'label',
          framed: framed(label),
          text: label.text,
          x,
          y,
          w,
          h,
          cap: label.size * 0.7,
          dim: label.dimmed > 0.4 || label.material.opacity < 0.2,
          fading: label.edge < 0.95 && label.alpha > 0.9 && label.dimmed < 0.4,
        })
      }
      for (const item of studio.prints()) {
        const { print } = item
        let shown = true
        for (let node = print.mesh; node; node = node.parent) if (!node.visible) shown = false
        if (!shown || !print.text?.trim() || print.mesh.material.opacity < 0.3) continue
        const at = (px, py) => onScreen(new Vector3(px, py, 0).applyMatrix4(print.mesh.matrixWorld).project(camera))
        const corners = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([a, b]) => at((a * print.inkWidth) / 2, (b * print.inkHeight) / 2))
        const xs = corners.map((c) => c[0])
        const ys = corners.map((c) => c[1])
        const [a, b] = [at(0, 0), at(0, print.capHeight)]
        rows.push({
          kind: 'print',
          framed: framed(item),
          text: print.text,
          x: Math.min(...xs),
          y: Math.min(...ys),
          w: Math.max(...xs) - Math.min(...xs),
          h: Math.max(...ys) - Math.min(...ys),
          cap: Math.hypot(b[0] - a[0], b[1] - a[1]),
          dim: print.mesh.material.opacity < 0.75,
        })
      }
      const { calls, triangles } = renderer?.info.render ?? {}
      return { width, height, rows, calls, triangles }
    },
    destroy() {
      if (destroyed) return
      destroyed = true
      listeners.abort()
      touches.clear()
      sizes.disconnect()
      visibility.disconnect()
      win.cancelAnimationFrame(request)
      canvas.remove()
      release()
    },
  }
}

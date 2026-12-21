import { useEffect, useId, useRef, useState } from 'react'
import { OrthographicCamera, Vector3 } from 'three'
import { Move3D, Pause, Play, RotateCcw } from 'lucide-react'
import { tr } from '@/lib/locale'

const sizes = [8, 4, 2, 1]
const columns = [-3.75, -1.25, 1.25, 3.75]
const colors = ['#ffd08a', '#ffd08a', '#93b8d1', '#ffd08a']
const limit = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
function ease(x: number) {
  const u = limit(x)
  return u * u * (3 - 2 * u)
}
const frames = [tr('13 lamps', '13 lampes'), tr('Groups', 'Groupes'), tr('Bits', 'Bits')]
const captions = [
  tr(
    'Each glowing sphere is one lamp. Count them before splitting them up.',
    'Chaque boule de lumière représente une lampe. Tu peux les compter avant de les regrouper.',
  ),
  tr(
    'First 8 lamps, then 4. Only 1 is left. It cannot fill the pair of sockets.',
    'On range 8 lampes, puis 4. Il en reste une seule. Elle ne suffit pas à remplir les deux emplacements.',
  ),
  tr(
    'A full group gets a 1. The two empty places belong to one switch, so they get a single 0.',
    'Un groupe rempli donne un 1. Les deux places vides dépendent du même bouton, donc on écrit un seul 0.',
  ),
]

// The camera projects world coordinates to the SVG surface. Text stays
// parallel to the screen so the column values remain legible while orbiting.
function Diagram({ t, yaw, pitch }: { t: number; yaw: number; pitch: number }) {
  const uid = useId()
  const cluster = ease(t / 0.46)
  const lift = ease((t - 0.55) / 0.4)
  const angle = yaw + 0.08 * (1 - lift)
  const tilt = limit(pitch - 0.28 * lift, 0.46, 1.33)
  const zoom = 1 - 0.34 * Math.abs(Math.sin(angle))
  const eye = new OrthographicCamera(-350, 350, 230, -230, 0.1, 200)
  eye.zoom = 60 * zoom
  eye.position.set(
    30 * Math.sin(angle) * Math.cos(tilt),
    30 * Math.sin(tilt),
    30 * Math.cos(angle) * Math.cos(tilt),
  )
  eye.lookAt(0, 0, 0)
  eye.updateProjectionMatrix()
  eye.updateMatrixWorld()
  function project(x: number, y: number, z: number) {
    const p = new Vector3(x, y, z).project(eye)
    return { x: (1 + p.x) * 350, y: (1 - p.y) * 230 + lift * 44, depth: p.z }
  }
  const point = (x: number, y: number, z: number) => {
    const p = project(x, y, z)
    return p.x + ',' + p.y
  }
  const traces = []
  for (let i = -5; i <= 5; i++) {
    traces.push(<path key={'x' + i} d={`M${point(i, -0.36, -2.7)} L${point(i, -0.36, 2.7)}`} />)
  }
  for (let i = -3; i <= 3; i++) {
    traces.push(<path key={'z' + i} d={`M${point(-5.5, -0.36, i)} L${point(5.5, -0.36, i)}`} />)
  }

  const lights = []
  let index = 0
  for (const [group, x] of columns.entries()) {
    const n = sizes[group]
    const rows = Math.ceil(n / 2)
    for (let i = 0; i < n; i++) {
      const sx = x + (n === 1 ? 0 : i % 2 === 0 ? -0.47 : 0.47)
      const sz = (Math.floor(i / 2) - (rows - 1) / 2) * 0.93
      const socket = Array.from({ length: 24 }, (_, j) =>
        point(sx + 0.36 * Math.cos((j * Math.PI) / 12), 0.025, sz + 0.36 * Math.sin((j * Math.PI) / 12)),
      ).join(' ')
      const empty = group === 2
      const key = group + '-' + i
      const from = (index - 6) * 0.78
      const v = ease((t - group * 0.065 - i * 0.007) / 0.293)
      const progress = empty ? 1 : v
      const lx = from * (1 - progress) + sx * progress
      const lz = sz * progress
      const h = 0.43 + Math.sin(progress * Math.PI) * (0.48 + i * 0.075)
      const center = project(lx, h, lz)
      const base = project(lx, 0.025, lz)
      lights.push({ depth: center.depth, key, socket, empty, center, base })
      if (!empty) index++
    }
  }
  const radius = zoom * (18 + 2 * (1 - cluster) - 3 * lift)
  return (
    <svg viewBox="0 0 700 460" className="fbProjection" aria-hidden="true">
      <defs>
        <radialGradient id={uid + 'sphere'} cx=".38" cy=".25" r=".76">
          <stop stopColor="#fffde0" />
          <stop offset=".34" stopColor="#ffe28d" />
          <stop offset=".71" stopColor="#ff9b26" />
          <stop offset=".92" stopColor="#cc5418" />
          <stop offset="1" stopColor="#ffbf60" />
        </radialGradient>
        <radialGradient id={uid + 'air'}>
          <stop stopColor="#ffbb38" stopOpacity=".65" />
          <stop offset="1" stopColor="#ff9b24" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g stroke="#6bb2cf" opacity=".14" strokeWidth="1.4">
        {traces}
      </g>
      <g opacity={ease(t / 0.25)}>
        {columns.map((x, g) => {
          const face = (y: number) => [
            point(x - 1.13, y, -2.09),
            point(x + 1.13, y, -2.09),
            point(x + 1.13, y, 2.09),
            point(x - 1.13, y, 2.09),
          ]
          const upper = face(0),
            lower = face(-0.32)
          const label = project(x, -0.2, 2.75)
          return (
            <g key={g}>
              <polygon points={lower.join(' ')} fill="#041427" />
              {[0, 1, 2, 3].map((i) => (
                <polygon
                  key={i}
                  points={[upper[i], upper[(i + 1) % 4], lower[(i + 1) % 4], lower[i]].join(' ')}
                  fill={i === 2 ? '#203c51' : '#0e2539'}
                  stroke="#628698"
                  strokeWidth="1"
                />
              ))}
              <polygon
                points={upper.join(' ')}
                fill={g === 2 ? '#192d43' : '#213b50'}
                stroke={colors[g]}
                strokeWidth={2}
                strokeDasharray={g === 2 ? '6 7' : undefined}
              />
              <text
                x={label.x}
                y={label.y}
                fill={colors[g]}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="32"
                fontWeight="720"
              >
                {sizes[g]}
              </text>
            </g>
          )
        })}
      </g>
      {lights.map(({ key, socket, empty }) => (
        <polygon
          key={key}
          points={socket}
          opacity={ease(t / 0.25)}
          fill="#071725"
          stroke={empty ? '#abcddd' : '#698394'}
          strokeWidth="2.4"
          strokeDasharray={empty ? '5 4' : undefined}
        />
      ))}
      {lights
        .filter((l) => !l.empty)
        .sort((a, b) => b.depth - a.depth)
        .map(({ key, center: c, base }) => (
          <g key={key}>
            <ellipse
              cx={base.x}
              cy={base.y}
              rx={radius}
              ry={radius * Math.sin(tilt) * 0.8}
              fill="#030a11"
              fillOpacity={cluster * 0.78}
            />
            <circle cx={c.x} cy={c.y} r={radius * 2.55} fill={`url(#${uid}air)`} />
            <circle cx={c.x} cy={c.y} r={radius} fill={`url(#${uid}sphere)`} stroke="#ffe5ad" strokeWidth="1.4" />
            <ellipse
              cx={c.x - radius * 0.32}
              cy={c.y - radius * 0.38}
              rx={radius * 0.19}
              ry={radius * 0.12}
              fill="white"
            />
          </g>
        ))}
      <g opacity={1 - ease(t / 0.12)}>
        <path d="M48 366 V384 H315 M385 384 H652 V366" fill="none" stroke="#ffce86" strokeWidth="2" />
        <text x="350" y="396" fill="#ffcf8a" fontSize="36" fontWeight="750" textAnchor="middle">
          13
        </text>
      </g>
      {columns.map((x, i) => {
        const amount = ease((t - 0.53 - i * 0.055) / 0.27)
        const anchor = project(x, 0.15, -2.05)
        const p = project(x, amount * 2.62 + 0.2, -2.05)
        return (
          <g opacity={amount} key={x}>
            <path
              d={`M${anchor.x} ${anchor.y} L${p.x} ${p.y}`}
              fill="none"
              stroke={colors[i]}
              strokeWidth="2"
              strokeDasharray="4 6"
            />
            <g transform={`translate(${p.x} ${p.y}) scale(${zoom * amount})`}>
              <rect
                width="78"
                height="78"
                x="-39"
                y="-39"
                rx="16"
                fill={i === 2 ? '#162a40' : '#ffce81'}
                stroke={colors[i]}
                strokeWidth="2"
              />
              <text
                textAnchor="middle"
                dominantBaseline="central"
                y="0"
                fontWeight="760"
                fontSize="52"
                fill={i === 2 ? colors[i] : '#493007'}
              >
                {i === 2 ? 0 : 1}
              </text>
            </g>
          </g>
        )
      })}
    </svg>
  )
}

export function BinaryTransform({ done, initialFrame }: { done: () => void; initialFrame: number }) {
  const [fraction, seek] = useState(initialFrame)
  const [running, play] = useState(false)
  const [view, orbit] = useState({ yaw: 0, pitch: 0.98 })
  const start = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null)
  const current = useRef(fraction)
  const notify = useRef(done)
  useEffect(() => {
    notify.current = done
  }, [done])
  function setTime(n: number) {
    current.current = n
    seek(n)
    if (n >= 1) {
      play(false)
      notify.current()
    }
  }
  useEffect(() => {
    if (!running) return
    let id = 0,
      last = performance.now()
    function frame(now: number) {
      const delta = limit(now - last, 0, 60)
      last = now
      setTime(Math.min(1, current.current + delta / 9100))
      if (current.current < 1) id = requestAnimationFrame(frame)
    }
    id = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(id)
  }, [running])
  const stage = fraction < 0.09 ? 0 : fraction < 0.65 ? 1 : 2
  function rotate(yaw: number, pitch: number) {
    orbit({ yaw: limit(yaw, -0.72, 0.72), pitch: limit(pitch, 0.63, 1.31) })
  }
  return (
    <div className="fbAnimation">
      <div
        className="fbOrbit"
        tabIndex={0}
        role="group"
        aria-label={tr(
          'Use arrow keys or drag to rotate the four lamp groups.',
          'Fais pivoter la scène avec les flèches du clavier ou par glissement.',
        )}
        onKeyDown={(e) => {
          const direction: Record<string, number[]> = {
            ArrowUp: [0, 0.13],
            ArrowDown: [0, -0.13],
            ArrowLeft: [-0.13, 0],
            ArrowRight: [0.13, 0],
          }
          const d = direction[e.key]
          if (d) {
            e.preventDefault()
            rotate(view.yaw + d[0], view.pitch + d[1])
          }
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          start.current = { ...view, x: e.clientX, y: e.clientY }
        }}
        onLostPointerCapture={() => {
          start.current = null
        }}
        onPointerMove={(e) => {
          const s = start.current
          if (s) rotate(s.yaw + (s.x - e.clientX) * 0.008, s.pitch + (s.y - e.clientY) * 0.008)
        }}
      >
        <Diagram t={fraction} {...view} />
      </div>
      <div className="fbRotateTip">
        <Move3D size={16} />
        {tr('Drag to rotate', 'Glisse pour pivoter')}
        <button
          onClick={() => orbit({ yaw: 0, pitch: 0.98 })}
          aria-label={tr('Recenter camera', 'Recentrer la caméra')}
        >
          <RotateCcw size={16} />
        </button>
      </div>
      <p aria-live="polite">{captions[stage]}</p>
      <div className="fbTransport">
        <button
          aria-label={running ? 'Pause' : tr('Play the animation', 'Lire l’animation')}
          onClick={() => {
            if (fraction === 1) setTime(0)
            play(!running)
          }}
        >
          {running ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}
        </button>
        <input
          type="range"
          min={0}
          max={1000}
          step={1}
          value={Math.round(fraction * 1000)}
          aria-label={tr('Animation position', 'Position de l’animation')}
          aria-valuetext={frames[stage]}
          onChange={(event) => {
            play(false)
            setTime(event.currentTarget.valueAsNumber / 1000)
          }}
        />
      </div>
      <div className="fbFrames">
        {frames.map((text, i) => (
          <button
            key={text}
            aria-pressed={stage === i}
            onClick={() => {
              play(false)
              setTime(i / 2)
            }}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  )
}

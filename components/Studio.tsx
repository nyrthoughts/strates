'use client'
import { poster, tr } from '@/lib/locale'

import { useEffect, useRef, useState } from 'react'
import {
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Plus,
  Minus,
  Scan,
  RotateCcw,
  GripVertical,
  Check,
  MousePointer2,
  Move3d,
  AudioLines,
  VolumeX,
  Hand,
  LoaderCircle,
} from 'lucide-react'
import { mountStudio, secondsPerStep } from '@/lib/studio/engine'
import type { SceneState } from '@/lib/types'
import './scene.css'

const parts = [
  [tr('Interposer', 'Interposeur'), tr('Connects memory to the die.', 'Relie la mémoire à la puce.')],
  [tr('HBM stacks', 'Mémoire HBM'), tr('Store data for computation.', 'Stocke les données à calculer.')],
  [
    tr('Compute die', 'Puce de calcul'),
    tr('Runs operations in parallel.', 'Exécute les opérations en parallèle.'),
  ],
]
const placeOrder = [1, 2, 0]
const empty: SceneState = {
  t: 0,
  total: 1,
  playing: false,
  step: 0,
  title: '',
  description: '',
  steps: [],
  hint: '',
  buttons: [],
  message: '',
  webgl: true,
  assembled: 0,
}
export type Commands = {
  pause: () => void
  edit: (values: number[]) => void
  invoke: (index: number) => void
  seek: (value: number) => void
  cue: (chapter: number) => void
  restart: () => void
  play: () => void
}
type SceneProps = {
  id: string
  saved?: number
  sample?: number[]
  onUpdate?: (s: SceneState) => void
  actions?: React.MutableRefObject<Commands | null>
  showControls?: boolean
}

function Part({ i }: { i: number }) {
  const colors = [
    ['#87c5bc', '#347478', '#123e49'],
    ['#63859f', '#345774', '#192e41'],
    ['#ffc270', '#ef692b', '#8c321c'],
  ][i]
  return (
    <svg aria-hidden="true" viewBox="0 0 68 52" className="piece">
      {(i === 1 ? [-5, 0, 5] : [0]).map((y, j) => (
        <g key={y} transform={`translate(0 ${-y})`}>
          <path d="M3 23 34 9 65 23 65 29 34 44 3 29Z" fill={colors[2]} />
          <path d="M3 23 34 38 34 44 3 29Z" fill={colors[1]} />
          <path d="M3 23 34 8 65 23 34 38Z" fill={colors[0]} stroke={colors[2]} strokeWidth=".65" />
          {!i && (
            <g stroke="#21605e" fill="none">
              <path d="M11 23 33 12 56 23 34 34Z M16 24 33 16 50 24 34 31Z" />
              <path d="m16 19 24 11m-15-14 24 11m-21 2 19-10" />
            </g>
          )}
          {i === 1 &&
            j === 2 &&
            [0, 1, 2].map((n) => (
              <path
                key={n}
                d={`M${14 + n * 8} ${23 - n * 4} l14 -6 16 8 -14 6Z`}
                fill="#213d5b"
                stroke="#8caec4"
              />
            ))}
          {i === 2 && (
            <g transform="matrix(1 .48 -1 .48 34 12)">
              {Array.from({ length: 16 }, (_, n) => (
                <rect
                  key={n}
                  x={(n % 4) * 6}
                  y={Math.floor(n / 4) * 6}
                  width={5}
                  height={5}
                  fill={n % 3 ? '#d86326' : '#f19338'}
                  stroke="#aa4816"
                  strokeWidth=".5"
                />
              ))}
            </g>
          )}
        </g>
      ))}
    </svg>
  )
}

export function Assembly({
  state,
  actions,
}: {
  state: SceneState
  actions: React.MutableRefObject<Commands | null>
}) {
  const lanes = state.lanes || 8
  const n = state.assembled || 0
  const ticks = Math.floor(32 * Math.max(0, Math.min(1, (state.t - 1) / 2)))
  const count = Math.min(32, ticks * lanes)
  return (
    <div className="assembly">
      <div className="row between">
        <h2>{n === 3 ? tr('Your GPU is ready', 'Ton GPU est monté') : tr('Build the GPU', 'Monte le GPU')}</h2>
        <span className="partCount">
          {n} {tr('/ 3 parts', '/ 3 pièces')}
        </span>
      </div>
      {n < 3 ? (
        <>
          <p>
            {tr(
              'Drag parts onto the board or select them to install them in order.',
              'Glisse les pièces sur le support ou clique dessus pour les installer dans l’ordre.',
            )}
          </p>
          <div className="parts">
            {parts.map(([label, desc], i) => (
              <button
                type="button"
                className={i < n ? 'seated' : ''}
                disabled={i < n}
                key={i}
                draggable={i >= n}
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/strates-piece', String(placeOrder[i]))
                  e.dataTransfer.effectAllowed = 'copy'
                }}
                onClick={() => actions.current?.invoke(placeOrder[i])}
              >
                <Part i={i} />
                <span>
                  <strong>{label}</strong>
                  <small>{desc}</small>
                </span>
                {i < n ? <Check size={19} /> : <GripVertical size={18} />}
              </button>
            ))}
          </div>
          <div className="callout" role="status">
            <MousePointer2 size={18} />
            <span>
              {state.message ||
                tr(
                  'Start with the part that connects the circuits.',
                  'Commence par la pièce qui relie les circuits.',
                )}
            </span>
          </div>
        </>
      ) : (
        <>
          <p>
            {tr(
              'How many rounds does it take to double 32 numbers? Choose a lane count and watch the cells.',
              'Combien de tours faut-il pour doubler 32 nombres ? Choisis le nombre de voies et observe les cases turquoise.',
            )}
          </p>
          <div className="buttons">
            {[1, 8].map((v, i) => (
              <button
                aria-pressed={lanes === v}
                key={v}
                onClick={() => {
                  actions.current?.invoke(i + 3)
                  actions.current?.play()
                }}
              >
                <Play size={14} fill="currentColor" />
                {v === 1 ? tr('1 lane', '1 voie') : tr('8 lanes', '8 voies')}
              </button>
            ))}
          </div>
          <div className="laneBoard">
            {Array.from({ length: 32 }, (_, i) => (
              <i key={i} className={i < count ? 'finished' : ''} />
            ))}
          </div>
          <div className="row between">
            <strong>
              {count} {tr('/ 32 tasks', '/ 32 tâches')}
            </strong>
            <span>
              {Math.min(ticks, 32 / lanes)} / {32 / lanes} {tr('rounds', 'tours')}
            </span>
          </div>
          <p className="callout">
            {tr(
              'Each lane finishes one task per round here. Data transfers and dependencies can slow down a real GPU.',
              'Ici, chaque voie finit une tâche par tour. Les transferts et les dépendances peuvent ralentir un vrai GPU.',
            )}
          </p>
          <button
            className="textBtn"
            onClick={() => {
              actions.current?.restart()
            }}
          >
            <RotateCcw size={16} />
            {tr('Disassemble GPU', 'Démonter le GPU')}
          </button>
        </>
      )}
    </div>
  )
}

export function Experiment({
  state,
  actions,
}: {
  state: SceneState
  actions: React.MutableRefObject<Commands | null>
}) {
  return (
    <div className="experiment">
      <h2>{state.title}</h2>
      <p>{state.description.replaceAll('**', '')}</p>
      {state.hint && <p className="scenePrompt">{state.hint}</p>}
      <div className="buttons">
        {state.buttons.map((label, i) => (
          <button onClick={() => actions.current?.invoke(i)} key={i}>
            {label}
          </button>
        ))}
      </div>
      {state.message && (
        <div role="status" className="callout">
          <Hand size={18} />
          {state.message}
        </div>
      )}
      <button className="textBtn" onClick={() => actions.current?.restart()}>
        <RotateCcw size={16} />
        {tr('Reset experiment', 'Réinitialiser l’expérience')}
      </button>
    </div>
  )
}

export function Scene({ id, saved = 0, sample, onUpdate, actions, showControls = false }: SceneProps) {
  const host = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const engine = useRef<ReturnType<typeof mountStudio> | null>(null)
  const [speed, setSpeed] = useState(1)
  const [large, setLarge] = useState(false)
  const [hover, setHover] = useState(false)
  const [audio, setAudio] = useState(false)
  const [voice, setVoice] = useState(false)
  const [voiceError, setVoiceError] = useState(false)
  const [s, setState] = useState<SceneState>(empty)
  const [error, setError] = useState(false)
  const [retry, setRetry] = useState(0)
  const push = useRef(onUpdate)
  push.current = onUpdate
  const restored = useRef(id === '2-1' ? saved : 0)
  const startSample = useRef(sample)
  const local = useRef<Commands | null>(null)
  const controls = actions || local
  useEffect(() => {
    const el = host.current
    if (!el) return
    setVoice('speechSynthesis' in window)
    let starting = true
    let pending: SceneState | undefined
    try {
      const api = mountStudio(el, id, (value: SceneState) => {
        // The RAM prediction only applies before the two operands have been loaded.
        if (id === '1-5' && value.step > 0 && value.message) value = { ...value, message: '' }
        setState(value)
        if (!starting) push.current?.(value)
        else pending = value
      })
      engine.current = api
      controls.current = {
        edit: (v) => api.edit(v),
        invoke: (i) => api.invoke(i),
        seek: (v) => api.seek(v),
        cue: (chapter) => {
          setAudio(false)
          api.cue(chapter)
        },
        play: () => api.play(),
        pause: () => {
          api.pause()
          setAudio(false)
        },
        restart: () => api.reset(),
      }
      if (id === '2-1') placeOrder.slice(0, restored.current).forEach((i) => api.invoke(i))
      if (startSample.current) api.edit(startSample.current, true)
      starting = false
      if (pending) push.current?.(pending)
      const esc = (e: KeyboardEvent) => {
        if (e.key === 'Escape') setLarge(false)
      }
      window.addEventListener('keydown', esc)
      return () => {
        window.removeEventListener('keydown', esc)
        api.destroy()
        engine.current = null
        controls.current = null
      }
    } catch (e) {
      console.error(e)
      setError(true)
    }
  }, [id, controls, retry])
  useEffect(() => {
    if (!large) return
    const old = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    host.current?.focus()
    return () => {
      document.body.style.overflow = old
    }
  }, [large])
  useEffect(() => {
    if (!audio || !s.description) return
    const line = new SpeechSynthesisUtterance(s.description.replaceAll('**', ''))
    line.lang = tr('en-US', 'fr-FR')
    line.onend = () => setAudio(false)
    line.onerror = () => {
      setAudio(false)
      setVoiceError(true)
    }
    window.speechSynthesis.speak(line)
    return () => {
      line.onend = null
      line.onerror = null
      window.speechSynthesis.cancel()
    }
  }, [audio, s.description])
  const toggle = () => {
    setAudio(false)
    s.playing ? engine.current?.pause() : engine.current?.play()
  }
  const ratio = (100 * s.t) / (s.total || 1)
  const duration = `${Math.floor(s.t * secondsPerStep)} / ${s.total * secondsPerStep} s`
  const ready = !!s.steps.length
  const playLabel = s.playing
    ? tr('Pause', 'Pause')
    : s.t >= s.total
      ? tr('Replay animation', 'Revoir l’animation')
      : tr('Play animation', 'Lire l’animation')
  const byte = id === '1-1' ? s.sample?.[0] : undefined
  return (
    <>
      <div
        ref={panel}
        className={`scene ${large ? 'large' : ''} ${hover ? 'dropping' : ''}`}
        role={large ? 'dialog' : undefined}
        aria-modal={large || undefined}
        aria-label={large ? tr('3D experiment', 'Expérience 3D') : undefined}
        onKeyDown={(e) => {
          if (!large || e.key !== 'Tab') return
          const targets = e.currentTarget.querySelectorAll<HTMLElement>('button:enabled, input, [tabindex="0"]')
          const first = targets[0]
          const last = targets[targets.length - 1]
          if (e.shiftKey ? e.target === first : e.target === last) {
            e.preventDefault()
            ;(e.shiftKey ? last : first).focus()
          }
        }}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes('text/strates-piece')) {
            e.preventDefault()
            e.dataTransfer.dropEffect = 'copy'
            setHover(true)
          }
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) setHover(false)
        }}
        onDrop={(e) => {
          e.preventDefault()
          setHover(false)
          const key = e.dataTransfer.getData('text/strates-piece')
          if (/^[012]$/.test(key)) engine.current?.invoke(+key)
        }}
      >
        {!ready && id !== 'project' && id !== 'tensor4' && <img src={poster(id)} alt="" className="poster" />}
        <div
          className="world"
          ref={host}
          role="group"
          aria-label={tr('3D scene, drag to rotate', 'Scène 3D, fais glisser pour pivoter')}
          tabIndex={0}
        />
        {byte !== undefined && (
          <div
            className="sceneSwitches"
            role="group"
            aria-label={tr('Keyboard switches', 'Interrupteurs au clavier')}
          >
            {Array.from({ length: 8 }, (_, i) => {
              const weight = 128 >> i
              return (
                <button
                  key={weight}
                  aria-pressed={Boolean(byte & weight)}
                  onClick={() => engine.current?.edit([byte ^ weight])}
                >
                  {weight}
                </button>
              )
            })}
          </div>
        )}
        {error && (
          <button
            className="errorBtn"
            onClick={() => {
              setError(false)
              setRetry((v) => v + 1)
            }}
          >
            {tr('Restart 3D rendering', 'Relancer le rendu 3D')}
          </button>
        )}
        <div className="top3">
          <span title={s.webgl ? tr('3D view', 'Vue 3D') : tr('3D projection', 'Projection 3D')}>
            {ready ? <Move3d size={18} /> : <LoaderCircle className="loading" />}
            {tr('Drag to rotate', 'Glisse pour pivoter')}
          </span>
          <div className="toolset">
            <button
              title={tr('Zoom out', 'Zoom arrière')}
              aria-label={tr('Zoom out', 'Zoom arrière')}
              onClick={() => engine.current?.zoom(1 / 1.16)}
            >
              <Minus />
            </button>
            <button
              title={tr('Zoom in', 'Zoom avant')}
              aria-label={tr('Zoom in', 'Zoom avant')}
              onClick={() => engine.current?.zoom(1.16)}
            >
              <Plus />
            </button>
            <button
              title={tr('Recenter', 'Recentrer la vue')}
              aria-label={tr('Recenter', 'Recentrer la vue')}
              onClick={() => engine.current?.recenter()}
            >
              <Scan />
            </button>
            <button
              title={large ? tr('Exit full screen', 'Réduire') : tr('Full screen', 'Plein écran')}
              aria-label={large ? tr('Exit full screen', 'Réduire') : tr('Full screen', 'Plein écran')}
              onClick={() => setLarge(!large)}
            >
              {large ? <Minimize2 /> : <Maximize2 />}
            </button>
          </div>
        </div>
        {hover && <strong className="target">{tr('Drop the part here', 'Dépose la pièce ici')}</strong>}
        <div className="low3">
          {id === '12-1' && !large && (
            <div className="sceneDimensions">
              <span>16 × 16 px</span>
              <span>16 × 6</span>
            </div>
          )}
          {voiceError && (
            <p role="status">
              {tr('Speech unavailable on this device', 'Lecture vocale indisponible sur cet appareil')}
            </p>
          )}
          <div className="timeline">
            <button className="play" title={playLabel} aria-label={playLabel} disabled={!ready} onClick={toggle}>
              {s.playing ? (
                <Pause size={17} fill="currentColor" />
              ) : s.t >= s.total ? (
                <RotateCcw size={19} />
              ) : (
                <Play size={17} fill="currentColor" />
              )}
            </button>
            <div className="timeBar">
              <div className="timeTitle">
                <strong title={s.title}>{s.title || tr('Preparing model', 'Préparation du modèle')}</strong>
                <span>{duration}</span>
              </div>
              <div className="track">
                {s.steps.map((name, i) => (
                  <i
                    key={i}
                    title={name}
                    style={{
                      background: `linear-gradient(90deg,#ff8650 ${ratio * s.total - i * 100}%,#475768 ${ratio * s.total - i * 100}%)`,
                    }}
                  />
                ))}
                <b className="sceneNeedle" style={{ left: `${ratio}%` }} aria-hidden="true" />
                <input
                  aria-label={tr('Animation position', 'Position de l’animation')}
                  aria-valuetext={`${s.title} · ${duration}`}
                  title={tr(
                    'Drag to scrub. Use Page Up or Page Down to jump between scenes.',
                    'Glisse pour explorer. Page haut et Page bas changent de séquence.',
                  )}
                  type="range"
                  value={s.t}
                  min={0}
                  max={s.total}
                  step={0.005}
                  onKeyDown={(e) => {
                    if (e.key !== 'PageUp' && e.key !== 'PageDown') return
                    e.preventDefault()
                    setAudio(false)
                    engine.current?.seek(s.step + (e.key === 'PageUp' ? 1 : -1))
                  }}
                  onChange={(e) => {
                    setAudio(false)
                    engine.current?.seek(+e.target.value)
                  }}
                />
              </div>
            </div>
            <button
              className="speed"
              title={tr('Playback speed', 'Vitesse de lecture')}
              aria-label={tr('Playback speed', 'Vitesse de lecture') + ' ' + speed + '×'}
              onClick={() => {
                const rate = speed === 1 ? 0.5 : speed === 0.5 ? 2 : 1
                setSpeed(rate)
                engine.current?.rate(rate)
              }}
            >
              {speed.toLocaleString(tr('en-US', 'fr-FR'))}×
            </button>
            {voice && (
              <button
                className="listen"
                aria-label={
                  audio
                    ? tr('Stop narration', 'Arrêter la narration')
                    : tr('Listen to this step', 'Écouter cette étape')
                }
                title={
                  audio
                    ? tr('Stop narration', 'Arrêter la narration')
                    : tr('Listen to this step', 'Écouter cette étape')
                }
                onClick={() => {
                  engine.current?.pause()
                  setVoiceError(false)
                  setAudio(!audio)
                }}
              >
                {audio ? <VolumeX size={18} /> : <AudioLines size={18} />}
              </button>
            )}
          </div>
          {large && (
            <div className="largeDesc">
              {(s.message || s.description).replaceAll('**', '')}
              <div className="buttons">
                {s.buttons.map((v, i) => (
                  <button key={i} onClick={() => engine.current?.invoke(i)}>
                    {v}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      {showControls && <Experiment state={s} actions={controls} />}
    </>
  )
}

export function ProjectScene() {
  return (
    <div className="projectScene">
      <Scene id="project" showControls />
    </div>
  )
}

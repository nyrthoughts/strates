'use client'
import { english, tr } from '@/lib/locale'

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
import { mountStage } from '@/lib/studio/stage'
import { loadScene } from '@/lib/studio/scenes'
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
const empty: SceneState = {
  t: 0,
  total: 1,
  playing: false,
  step: 0,
  beat: 0,
  beats: 0,
  title: '',
  caption: '',
  description: '',
  elapsed: 0,
  duration: 0,
  steps: [],
  hint: '',
  buttons: [],
  message: '',
  webgl: true,
}
export type Commands = {
  pause: () => void
  edit: (values: number[]) => void
  invoke: (index: number) => void
  seek: (value: number) => void
  cue: (chapter: number) => void
  explore: () => void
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
  const count = state.finished || 0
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
                  e.dataTransfer.setData('text/strates-piece', String(i))
                  e.dataTransfer.effectAllowed = 'copy'
                }}
                onClick={() => actions.current?.invoke(i)}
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
                onClick={() => actions.current?.invoke(i + 3)}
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
              {state.rounds || 0} / {32 / lanes} {tr('rounds', 'tours')}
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
      <h2>{tr('Your turn', 'À toi de jouer')}</h2>
      <p>{state.hint}</p>
      <div className="buttons">
        {state.buttons.map(({ label, pressed, disabled }, i) => (
          <button aria-pressed={pressed} disabled={disabled} onClick={() => actions.current?.invoke(i)} key={i}>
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
  const engine = useRef<ReturnType<typeof mountStage> | null>(null)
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
    let unmounted = false
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLarge(false)
    }
    window.addEventListener('keydown', esc)
    loadScene(id)
      .then((build) => {
        if (unmounted) return
        let starting = true
        let pending: SceneState | undefined
        const api = mountStage(el, build, {
          lang: english ? 'en' : 'fr',
          onState(value: SceneState) {
            setState(value)
            if (!starting) push.current?.(value)
            else pending = value
          },
        })
        engine.current = api
        const silently =
          <A extends unknown[]>(run: (...args: A) => void) =>
          (...args: A) => {
            setAudio(false)
            run(...args)
          }
        controls.current = {
          edit: api.edit,
          invoke: silently(api.invoke),
          seek: silently(api.seek),
          cue: silently(api.cue),
          explore: silently(api.explore),
          play: silently(api.play),
          pause: silently(api.pause),
          restart: silently(() => {
            api.reset()
            api.explore()
          }),
        }
        if (id === '2-1') for (let i = 0; i < restored.current; i++) api.invoke(i)
        if (startSample.current) api.edit(startSample.current, true)
        // These two pages have no lesson path to position the scene.
        if (id === 'project' || id === 'tensor4') api.explore()
        starting = false
        if (pending) push.current?.(pending)
      })
      .catch((e) => {
        console.error(e)
        if (!unmounted) setError(true)
      })
    return () => {
      unmounted = true
      window.removeEventListener('keydown', esc)
      engine.current?.destroy()
      engine.current = null
      controls.current = null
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
  // Read one sentence per beat. The picture waits for the voice, and the voice starts with the picture.
  useEffect(() => {
    engine.current?.narrate(audio)
    return () => window.speechSynthesis?.cancel()
  }, [audio])
  useEffect(() => {
    if (!audio || !s.caption) return
    const line = new SpeechSynthesisUtterance(s.caption.replaceAll('**', ''))
    line.lang = tr('en-US', 'fr-FR')
    line.onend = () => {
      engine.current?.release()
      if (s.beat === s.beats - 1) setAudio(false)
    }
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
  }, [audio, s.caption])
  const toggle = () => {
    setAudio(false)
    s.playing ? engine.current?.pause() : engine.current?.play()
  }
  const clock = (seconds: number) =>
    Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0')
  const ratio = (100 * s.t) / (s.total || 1)
  const duration = `${clock(s.elapsed)} / ${clock(s.duration)}`
  const ready = !!s.steps.length
  // The first picture sets the scene. Its caption waits, so that it cannot answer the opening question.
  // Once the learner changes something, the picture no longer shows what the caption says.
  const caption = !s.message && (s.t > 0 || s.playing) ? s.caption : ''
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
          <p className="narration" key={caption}>
            <span>{caption.split('**').map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part))}</span>
          </p>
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
                disabled={!ready}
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
                  if (audio) engine.current?.pause()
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
              <p>{s.message || s.hint}</p>
              <div className="buttons">
                {s.buttons.map(({ label, pressed, disabled }, i) => (
                  <button key={i} aria-pressed={pressed && !disabled} disabled={disabled} onClick={() => controls.current?.invoke(i)}>
                    {label}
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

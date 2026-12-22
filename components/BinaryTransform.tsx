import { useEffect, useRef, useState } from 'react'
import { Move3D, Pause, Play, RotateCcw } from 'lucide-react'
import { english, tr } from '@/lib/locale'
import { mountStage } from '@/lib/studio/stage'
import { loadScene } from '@/lib/studio/scenes'
import type { SceneState } from '@/lib/types'

const tabs = [tr('13 lamps', '13 lampes'), tr('Groups', 'Groupes'), tr('Bits', 'Bits')]

// The scene of lib/studio/scenes/lamps.js, with the compact controls of the guide.
// `done` runs once the learner has seen the last picture.
export function BinaryTransform({ done, initialFrame }: { done: () => void; initialFrame: number }) {
  const host = useRef<HTMLDivElement>(null)
  const stage = useRef<ReturnType<typeof mountStage> | null>(null)
  const notify = useRef(done)
  const start = useRef(initialFrame)
  const [state, setState] = useState<SceneState | null>(null)
  const [seen, setSeen] = useState(initialFrame >= 1)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    notify.current = done
  }, [done])
  useEffect(() => {
    const el = host.current
    if (!el) return
    let gone = false
    loadScene('lamps')
      .then((build) => {
        if (gone) return
        const api = mountStage(el, build, { lang: english ? 'en' : 'fr', onState: setState })
        stage.current = api
        if (start.current >= 1) api.explore()
      })
      .catch((error) => {
        console.error(error)
        if (!gone) setFailed(true)
      })
    return () => {
      gone = true
      stage.current?.destroy()
      stage.current = null
    }
  }, [attempt])
  const end = !!state && state.t >= state.total - 0.001
  useEffect(() => {
    if (!end) return
    setSeen(true)
    notify.current()
  }, [end])

  const step = state?.step ?? 0
  return (
    <div className="fbAnimation">
      <div
        ref={host}
        className="world fbOrbit"
        style={{
          position: 'relative',
          inset: 'auto',
          width: '100%',
          height: 'auto',
          aspectRatio: '1.55',
          maxHeight: 'clamp(300px, 41vh, 470px)',
          touchAction: 'pan-y',
        }}
        tabIndex={0}
        role="group"
        aria-label={tr(
          'Lamps and their four groups in 3D. Use the arrow keys or drag to rotate.',
          'Les lampes et leurs quatre groupes en 3D. Fais pivoter avec les flèches ou par glissement.',
        )}
      />
      <div className="fbRotateTip" style={{ minHeight: 40 }}>
        {failed ? (
          <button
            style={{ width: 'auto', padding: '0 12px' }}
            onClick={() => {
              setFailed(false)
              setAttempt(attempt + 1)
            }}
          >
            {tr('Restart 3D rendering', 'Relancer le rendu 3D')}
          </button>
        ) : seen ? (
          <>
            {tr('Try with', 'Essaie avec')}
            {state?.buttons.map(({ label, pressed }, i) => (
              <button
                key={label}
                aria-label={label}
                aria-pressed={pressed}
                style={{ border: '1px solid', borderColor: pressed ? '#ffc166' : '#7090a380' }}
                onClick={() => {
                  // Run the sorting again, and carry on until the digits appear.
                  stage.current?.invoke(i)
                  stage.current?.play()
                }}
              >
                {parseInt(label)}
              </button>
            ))}
            {tr('lamps', 'lampes')}
          </>
        ) : (
          <>
            <Move3D size={16} />
            {tr('Drag to rotate', 'Glisse pour pivoter')}
          </>
        )}
        <button
          onClick={() => stage.current?.recenter()}
          aria-label={tr('Recenter camera', 'Recentrer la caméra')}
          title={tr('Recenter camera', 'Recentrer la caméra')}
        >
          <RotateCcw size={16} />
        </button>
      </div>
      <p aria-live="polite">
        {state?.caption
          .split('**')
          .map((part, i) => (i % 2 ? <b key={i} style={{ color: '#ffbe7d' }}>{part}</b> : part))}
      </p>
      <div className="fbTransport">
        <button
          aria-label={state?.playing ? tr('Pause', 'Pause') : tr('Play the animation', 'Lire l’animation')}
          onClick={() => (state?.playing ? stage.current?.pause() : stage.current?.play())}
        >
          {state?.playing ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}
        </button>
        <input
          type="range"
          min={0}
          max={1000}
          step={1}
          value={Math.round((1000 * (state?.t ?? 0)) / (state?.total || 1))}
          aria-label={tr('Animation position', 'Position de l’animation')}
          aria-valuetext={state?.steps[step]}
          onChange={(event) => stage.current?.seek((event.currentTarget.valueAsNumber / 1000) * (state?.total ?? 1))}
        />
      </div>
      <div className="fbFrames">
        {(state?.steps ?? tabs).map((text, i) => (
          <button key={i} aria-pressed={step === i} onClick={() => stage.current?.cue(i)}>
            {text}
          </button>
        ))}
      </div>
    </div>
  )
}

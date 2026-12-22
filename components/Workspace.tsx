'use client'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  BookOpen,
  Check,
  CircleHelp,
  Clapperboard,
  Dices,
  Images,
  List,
  Map,
  NotebookPen,
  Search,
  StickyNote,
  X,
  Layers,
  AudioWaveform,
  ChevronDown,
  CalendarClock,
} from 'lucide-react'
import { tr, switchLanguage, english } from '@/lib/locale'
import { done, modules, nameOf, order } from '@/lib/curriculum'
import { itinerary, positionPatch, resume, stepKey, type Step } from '@/lib/journey'
import { introductions } from '@/lib/introductions'
import type { Lesson, Progress, SceneState } from '@/lib/types'
import { FirstBits, firstResume, firstSteps } from './FirstBits'
import { Assembly, Experiment, Scene, type Commands } from './Studio'
import { Matrix, Measures, Question, Reading, Recall, References, Working } from './Study'
import './journey.css'

type Props = {
  lesson: Lesson
  progress: Progress
  update: (p: Progress) => void
  open: (k: string) => void
  go: (route: string) => void
}

const kinds: Record<Step['kind'], string> = {
  guide: tr('Try it', 'Manipulation'),
  intro: tr('Your prediction', 'Ta prédiction'),
  reading: tr('How it works', 'Comprendre'),
  experiment: tr('Explore in 3D', 'Manipuler en 3D'),
  example: tr('Worked example', 'Exemple guidé'),
  measure: tr('Test a change', 'Expérience'),
  problem: tr('Exercise', 'Exercice'),
  recall: tr('From memory', 'De mémoire'),
}
function stepTitle(l: Lesson, s: Step) {
  switch (s.kind) {
    case 'guide':
      return firstSteps[s.index]
    case 'intro':
      return introductions[l.id]?.title || nameOf(l)
    case 'reading':
      return l.sections[s.index][0]
    case 'experiment':
      return kinds.experiment
    case 'example':
      return l.example[0]
    case 'measure':
      return l.lab.title
    case 'problem':
      return kinds.problem + ' ' + (s.index + 1) + ' · ' + l.quiz[s.index][0].replaceAll('**', '')
    case 'recall':
      return tr('Explain in your own words', 'Expliquer avec tes mots')
  }
}

function Drawer({ label, close, children }: { label: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    const before = document.body.style.overflow
    dialog.showModal()
    document.body.style.overflow = 'hidden'
    const selected = dialog.querySelector<HTMLElement>('[aria-current=step]')
    selected?.focus({ preventScroll: true })
    selected?.scrollIntoView({ block: 'nearest' })
    return () => {
      dialog.close()
      document.body.style.overflow = before
    }
  }, [])
  return (
    <dialog
      className="journeyDrawer"
      aria-label={label}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="modalTop row between">
        <h2>{label}</h2>
        <button aria-label={tr('Close', 'Fermer')} onClick={close}>
          <X />
        </button>
      </div>
      <div className="drawerContent">{children}</div>
    </dialog>
  )
}

function Tools({ lesson: l, open, go }: Pick<Props, 'lesson' | 'open' | 'go'>) {
  return (
    <>
      <div className="lessonTools">
        <button onClick={() => open('note')}>
          <StickyNote />
          {tr('My note', 'Ma note')}
        </button>
        <button onClick={() => open('lexique')}>
          <BookOpen />
          {tr('Glossary', 'Lexique')}
        </button>
        <button onClick={() => open('search')}>
          <Search />
          {tr('Search', 'Rechercher')}
        </button>
        <button onClick={() => open('photos')}>
          <Images />
          {tr('Hardware photos', 'Photos du matériel')}
        </button>
        <button onClick={() => open('video')}>
          <Clapperboard />
          {tr('Video tour', 'Visite vidéo')}
        </button>
        <button onClick={() => open('challenge')}>
          <Dices />
          {tr('Extra challenge', 'Défi surprise')}
        </button>
        {(l.id === '2-3' || l.id === '4-5') && (
          <button onClick={() => go('tenseur')}>
            <Layers />
            {tr('4D tensor', 'Tenseur 4D')}
          </button>
        )}
        {l.i === 10 && (
          <button onClick={() => go('trainer')}>
            <AudioWaveform />
            {tr('Train a model', 'Entraîner un modèle')}
          </button>
        )}
      </div>
      <References lesson={l} />
      <div className="lessonTools">
        <button onClick={() => go('revisions')}>
          <CalendarClock />
          {tr('Review', 'Révisions')}
        </button>
        <button onClick={() => go('carnet')}>
          <NotebookPen />
          {tr('Notebook', 'Carnet')}
        </button>
        <button onClick={() => open('guide')}>
          <CircleHelp />
          {tr('How to study', 'Mode d’emploi')}
        </button>
      </div>
    </>
  )
}

function Prediction({ lesson, choice, choose }: { lesson: Lesson; choice?: number; choose: (n: number) => void }) {
  const prompt = introductions[lesson.id]
  if (!prompt) return <h2>{lesson.lead}</h2>
  const { title, story, question, choices, answer, reason } = prompt
  return (
    <div className="introTask">
      <h2>{title}</h2>
      <p>{story}</p>
      <strong>{question}</strong>
      <div className="introChoices">
        {choices.map((c, i) => (
          <button
            key={i}
            aria-pressed={choice === i}
            data-right={choice === i && choice === answer}
            onClick={() => choose(i)}
          >
            <span>{choice === i && choice === answer ? <Check size={18} /> : i === 0 ? 'A' : 'B'}</span>
            {c}
          </button>
        ))}
      </div>
      <div role="status">
        {choice !== undefined && (
          <p className="introResult" data-right={choice === answer}>
            <strong>
              {choice === answer ? tr('Exactly. ', 'Exact. ') : tr('Look closer. ', 'Regarde de plus près. ')}
            </strong>
            {reason}
          </p>
        )}
      </div>
    </div>
  )
}

// The same exercise surface changes from counting combinations to interpreting a weighted byte.
function LightExercise({ index }: { index: number }) {
  const [width, setWidth] = useState(2)
  const [weights, showWeights] = useState(false)
  const capacity = 2 ** width
  if (index === 0)
    return (
      <div className="journeyScene codeStudio">
        <div>
          <span>{tr('Available codes', 'Codes disponibles')}</span>
          <div className="codeGrid" aria-live="polite">
            {Array.from({ length: capacity }, (_, i) => (
              <span key={i} data-extra={i >= 17}>
                <b>{i.toString(2).padStart(width, '0')}</b>
              </span>
            ))}
          </div>
          <p>
            {tr(
              'One code per lighting scene. Count the all-zero code too.',
              'Un code par ambiance. Compte aussi le code qui ne contient que des zéros.',
            )}
          </p>
          <div
            className="codeChoices"
            role="group"
            aria-label={tr('Try a code length', 'Tester une longueur de code')}
          >
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} onClick={() => setWidth(n)} aria-pressed={n === width}>
                {n} {n === 1 ? 'bit' : 'bits'}
              </button>
            ))}
          </div>
          <output>
            {capacity} {tr('codes for 17 lighting scenes', 'codes pour 17 ambiances')}
          </output>
        </div>
      </div>
    )
  return (
    <div className="journeyScene codeStudio">
      <div>
        <span>{tr('Lamp groups', 'Groupes de lampes')}</span>
        <div className="codeBytes">
          {Array.from('10110000', (v, i) => (
            <span key={i} data-lit={v === '1'}>
              <b>{v}</b>
              <small>{weights ? 128 >> i : '?'}</small>
            </span>
          ))}
        </div>
        <p>
          {tr(
            'Each 1 turns on a whole group. A 0 leaves that group off.',
            'Chaque 1 allume un groupe entier. Un 0 laisse ce groupe éteint.',
          )}
        </p>
        <button className="valuesToggle" aria-pressed={weights} onClick={() => showWeights(!weights)}>
          {weights
            ? tr('Hide group sizes', 'Masquer les tailles')
            : tr('Show group sizes', 'Voir la taille des groupes')}
        </button>
      </div>
    </div>
  )
}

function Cafe() {
  const [accent, setAccent] = useState(false)
  const word = accent ? 'café' : 'cafe'
  const bytes = new TextEncoder().encode(word)
  return (
    <div className="journeyScene codeStudio">
      <div>
        <span>{tr('One box per byte', 'Une case par octet')}</span>
        <div className="cafeBytes">
          {Array.from(word, (letter, i) => (
            <div key={i}>
              <strong>{letter}</strong>
              {Array.from(new TextEncoder().encode(letter), (n, j) => (
                <code key={j}>{n.toString(2).padStart(8, '0')}</code>
              ))}
            </div>
          ))}
        </div>
        <output>
          {bytes.length} {tr('bytes', 'octets')} · {bytes.length * 8} bits
        </output>
        <button className="valuesToggle" aria-pressed={accent} onClick={() => setAccent(!accent)}>
          {accent ? tr('Remove accent', 'Retirer l’accent') : tr('Add an accent', 'Ajouter l’accent')}
        </button>
      </div>
    </div>
  )
}

export function Workspace({ lesson: l, progress, update, open, go }: Props) {
  const module = modules[l.i]
  const steps = itinerary(l, firstSteps.length)
  const first = l.id === '1-1'
  const [at, move] = useState(() => resume(l, progress, steps, first ? firstResume() : 0))
  const [drawer, show] = useState<'plan' | 'tools' | null>(null)
  const [ready, allow] = useState(false)
  const [choice, choose] = useState<number>()
  const [scene, reportScene] = useState<SceneState>()
  const api = useRef<Commands | null>(null)
  const stage = useRef<HTMLDivElement>(null)
  const step = steps[at]
  const { kind, index } = step
  const isProblem = kind === 'problem'
  const isRecall = kind === 'recall'
  const hasScene =
    kind === 'intro' || kind === 'reading' || kind === 'experiment' || (!first && kind === 'example')
  const missing = l.quiz.findIndex((_, i) => !progress['ok' + l.id + i])
  const passed = done(l, progress)
  const following = module.lessons[l.j + 1]
  const info = { lesson: l, progress, update }
  const lessonPlan = tr('Lesson steps', 'Étapes de la leçon')
  const tools = tr('Resources', 'Ressources')
  const oneColumn = isRecall || (!first && isProblem)
  const check = isProblem && !progress['ok' + l.id + index]
  const active = stepKey(step)
  const waiting =
    (kind === 'guide' && !ready) || (kind === 'intro' && choice === undefined && !!introductions[l.id])
  const byte = progress['v1-1-0']
  const data = first
    ? [Number.isInteger(byte) && byte >= 0 && byte <= 255 ? byte : 19]
    : l.id === '2-3'
      ? progress.matrix
      : undefined
  function report(s: SceneState) {
    reportScene(s)
    if (s.sample?.length === 1 && s.sample[0] !== progress['v1-1-0']) update({ 'v1-1-0': s.sample[0] })
    if (s.sample?.length === 9 && s.sample.join(',') !== progress.matrix?.join(',')) update({ matrix: s.sample })
    if (l.id === '2-1' && s.assembled !== (progress.assembled || 0)) update({ assembled: s.assembled })
  }
  // A step without a scene unmounts it. Forget its state, so that the next one is positioned once it has loaded.
  useEffect(() => {
    if (!hasScene) reportScene(undefined)
  }, [hasScene])
  // Keep the learner's viewpoint and edits when moving through the explanation.
  const total = hasScene ? scene?.total : undefined
  useEffect(() => {
    if (!total || !api.current) return
    const apiNow = api.current
    if (kind === 'reading') {
      apiNow.cue(index)
    } else if (kind === 'example') apiNow.seek(total)
    else if (kind === 'experiment') apiNow.explore()
    else if (kind === 'intro') apiNow.seek(0)
  }, [kind, index, total, l])
  function jump(n: number) {
    if (!steps[n]) return
    show(null)
    if (n !== at) {
      api.current?.pause()
      allow(false)
      move(n)
      update(positionPatch(l, steps[n]))
    }
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: 'instant' })
      stage.current?.focus({ preventScroll: true })
    })
  }
  function advance() {
    if (!isRecall) {
      jump(at + 1)
      return
    }
    if (missing >= 0) {
      jump(steps.findIndex((s) => s.kind === 'problem' && s.index === missing))
      return
    }
    if (!passed) {
      const due = new Date()
      due.setDate(due.getDate() + 1)
      due.setHours(0, 0, 0, 0)
      update({ ['done' + l.id]: true, ['due' + l.id]: due.getTime(), ['level' + l.id]: 0 })
      return
    }
    go(following ? 'cours/' + following.id : 'cas/' + (l.i + 1))
  }
  const primary = isRecall
    ? missing >= 0
      ? tr('Solve exercise ', 'Résoudre l’exercice ') + (missing + 1)
      : passed
        ? following
          ? tr('Next lesson', 'Leçon suivante')
          : tr('Start case study', 'Cas pratique')
        : tr('I can explain it', 'Je sais l’expliquer')
    : tr('Continue', 'Continuer')
  const openMenu = (which: 'plan' | 'tools') => {
    api.current?.pause()
    show(which)
  }
  const indicator = tr('Step ', 'Étape ') + (at + 1) + ' / ' + steps.length
  return (
    <section className="journey">
      <header className="journeyHeader">
        <button className="courseExit" onClick={() => go('parcours')}>
          <img src="/favicon.svg" alt="Strates" />
          <span>{tr('Course', 'Parcours')}</span>
        </button>
        <div className="journeyIdentity">
          <span>
            {tr('Module ', 'Module ')}
            {order.indexOf(l.i) + 1} · {module.title}
          </span>
          <h1>{nameOf(l)}</h1>
        </div>
        <div className="journeyTools">
          <button
            className="stepMenu"
            onClick={() => openMenu('plan')}
            aria-label={lessonPlan + ' · ' + indicator}
            aria-haspopup="dialog"
          >
            <List size={18} />
            {indicator}
            <ChevronDown size={16} />
          </button>
          <button
            className="toolButton"
            onClick={() => openMenu('tools')}
            aria-label={tools}
            aria-haspopup="dialog"
          >
            <BookOpen size={18} />
            <span>{tools}</span>
          </button>
          <button
            className="locale"
            onClick={switchLanguage}
            aria-label={tr('Passer en français', 'Switch to English')}
            lang={english ? 'fr' : 'en'}
          >
            {tr('FR', 'EN')}
          </button>
        </div>
      </header>
      <div className="journeySheet">
        <div
          ref={stage}
          className="journeyStage"
          tabIndex={-1}
          aria-label={indicator + ' · ' + stepTitle(l, step)}
          role="region"
          data-mode={kind}
          data-single={oneColumn}
        >
          {kind === 'guide' ? (
            <FirstBits index={index} onReady={allow} />
          ) : kind === 'measure' ? (
            <Measures {...info} />
          ) : (
            <>
              {hasScene && (
                <div className="journeyScene sceneDock">
                  <Scene id={l.id} actions={api} onUpdate={report} saved={progress.assembled || 0} sample={data} />
                </div>
              )}
              {first && kind === 'example' && <Cafe />}
              {first && isProblem && <LightExercise index={index} key={'visual-' + active} />}
              <div
                key={active}
                className={'journeyCopy' + (kind === 'intro' || kind === 'experiment' ? '' : ' study-body')}
              >
                {kind !== 'experiment' && (
                  <span className="journeyKicker">
                    {kinds[kind]}
                    {isProblem ? ' ' + (index + 1) + ' / ' + l.quiz.length : ''}
                  </span>
                )}
                {kind === 'intro' && <Prediction lesson={l} choice={choice} choose={choose} />}
                {hasScene && kind !== 'experiment' && scene?.message && (
                  <p className="callout" role="status">
                    {scene.message}
                  </p>
                )}
                {kind === 'reading' && <Reading lesson={l} index={index} />}
                {kind === 'example' && <Reading lesson={l} index={l.sections.length} />}
                {kind === 'experiment' &&
                  (scene ? (
                    l.id === '2-1' ? (
                      <Assembly state={scene} actions={api} />
                    ) : (
                      <>
                        <Experiment state={scene} actions={api} />
                        {l.id === '2-3' && (
                          <div className="study-body matrixEdit">
                            <Matrix sample={progress.matrix} edit={(v) => api.current?.edit(v)} />
                          </div>
                        )}
                      </>
                    )
                  ) : (
                    <p role="status">{tr('Preparing the model…', 'Préparation du modèle…')}</p>
                  ))}
                {isProblem && (
                  <>
                    <Question {...info} i={index} />
                    <Working {...info} />
                  </>
                )}
                {isRecall && (
                  <>
                    <Recall {...info} />
                    <div role="status">
                      {passed ? (
                        <p className="study-success">
                          <Check size={17} />
                          {tr('Lesson complete. Next up', 'Leçon validée. À suivre')} ·{' '}
                          {following ? nameOf(following) : module.caseTitle}
                        </p>
                      ) : missing >= 0 ? (
                        <p>
                          {tr(
                            'Solve the remaining exercises to complete this lesson.',
                            'Réussis les exercices restants pour valider la leçon.',
                          )}
                        </p>
                      ) : (
                        <p className="study-small">
                          {tr(
                            'When you can explain it yourself, confirm below to review it tomorrow.',
                            'Quand tu sais l’expliquer, valide la leçon pour la revoir demain.',
                          )}
                        </p>
                      )}
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </div>
        <footer className="journeyFoot">
          <div className="stepLine" aria-hidden="true">
            {steps.map((s, i) => (
              <i key={stepKey(s)} data-state={i < at ? 'past' : i === at ? 'here' : 'future'} />
            ))}
          </div>
          {at > 0 && (
            <button className="journeyBack" onClick={() => jump(at - 1)}>
              {tr('Back', 'Retour')}
            </button>
          )}
          <button
            className="takeNote"
            onClick={() => {
              api.current?.pause()
              open('note')
            }}
            aria-label={tr('My note', 'Ma note')}
          >
            <StickyNote size={17} />
            <span>{tr('My note', 'Ma note')}</span>
          </button>
          <button
            className="journeyNext"
            disabled={waiting}
            type={check ? 'submit' : 'button'}
            form={check ? 'answer' : undefined}
            onClick={check ? undefined : advance}
          >
            {check ? tr('Check', 'Vérifier') : primary}
          </button>
        </footer>
      </div>
      {drawer && (
        <Drawer label={drawer === 'plan' ? lessonPlan : tools} close={() => show(null)}>
          {drawer === 'tools' ? (
            <Tools
              lesson={l}
              open={(k) => {
                show(null)
                open(k)
              }}
              go={go}
            />
          ) : (
            <>
              <div className="stepList">
                {steps.map((s, i) => (
                  <button key={stepKey(s)} aria-current={i === at ? 'step' : undefined} onClick={() => jump(i)}>
                    <span>{String(i + 1).padStart(2, '0')}</span>
                    {stepTitle(l, s)}
                    {((s.kind === 'problem' && progress['ok' + l.id + s.index]) ||
                      (s.kind === 'recall' && passed)) && <Check size={18} />}
                  </button>
                ))}
              </div>
              <button className="textBtn" onClick={() => go('parcours')}>
                <Map size={17} />
                {tr('All lessons', 'Toutes les leçons')}
              </button>
            </>
          )}
        </Drawer>
      )}
    </section>
  )
}
export function TensorLab({ go, lesson }: Pick<Props, 'go' | 'lesson'>) {
  const [state, setState] = useState<SceneState>()
  const api = useRef<Commands | null>(null)
  return (
    <section>
      <div className="workspaceHeader">
        <div>
          <button className="crumb" onClick={() => go('cours/' + lesson.id)}>
            {tr('Back to lesson', 'Retour à la leçon')}
          </button>
          <h1>{tr('Slice a 4D tensor', 'Découper un tenseur 4D')}</h1>
        </div>
        <button className="secondary" onClick={() => go('cours/4-5')}>
          {tr('Explore the KV cache', 'Explorer le cache KV')}
        </button>
      </div>
      <div className="lab">
        <Scene id="tensor4" actions={api} onUpdate={setState} />
        <div className="rail">
          <div className="pane">{state && <Experiment state={state} actions={api} />}</div>
        </div>
      </div>
      <div className="firstVisit">
        <div>
          <h3>{tr('The 288-byte challenge', 'Le défi des 288 octets')}</h3>
          <p>
            {tr(
              'Find the last cell of the first conversation, then choose “Next number”. Which index changes?',
              'Repère la dernière case de la première conversation, puis clique sur « Nombre suivant ». Quel indice change ?',
            )}
          </p>
          <details>
            <summary>{tr('Compare my reasoning', 'Comparer mon raisonnement')}</summary>
            <p>
              {tr(
                'Indices start at zero. K[0, 2, 3, 3] uses bytes 94 and 95. K[1, 0, 0, 0] starts at byte 96. Each conversation holds 48 two-byte values. Together they use 288 bytes.',
                'Les indices commencent à zéro. K[0, 2, 3, 3] occupe les octets 94 et 95. K[1, 0, 0, 0] commence à l’octet 96. Chaque conversation contient 48 valeurs de deux octets. Les trois occupent 288 octets.',
              )}
            </p>
          </details>
        </div>
      </div>
    </section>
  )
}

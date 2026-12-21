'use client'
import { poster, tr } from '@/lib/locale'

import { useRef, useState } from 'react'
import {
  Box,
  Check,
  BookOpen,
  SlidersHorizontal,
  PencilLine,
  Dices,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Images,
  List,
  CircleHelp,
  StickyNote,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react'
import { Assembly, Experiment, Scene, type Commands } from './Studio'
import { Study } from './Study'
import { FirstBits } from './FirstBits'
import { done, lessons, modules, nameOf, startingPoints } from '@/lib/curriculum'
import type { Lesson, Progress, SceneState, Tab } from '@/lib/types'

type Props = {
  lesson: Lesson
  progress: Progress
  update: (p: Progress) => void
  open: (k: string) => void
  go: (route: string) => void
}
const tabs = [
  { k: 'studio', label: tr('Lab', 'Atelier'), Icon: Box },
  { k: 'course', label: tr('Learn', 'Cours'), Icon: BookOpen },
  { k: 'measure', label: tr('Measure', 'Mesures'), Icon: SlidersHorizontal },
  { k: 'practice', label: tr('Practice', 'Exercices'), Icon: PencilLine },
] as const

export function Workspace({ lesson: l, progress, update, open, go }: Props) {
  const [tab, setTab] = useState<Tab>(tabs[progress['p' + l.id]]?.k || 'studio')
  const [guided, setGuided] = useState(l.id === '1-1' && (tab === 'studio' || tab === 'course'))
  const [state, setState] = useState<SceneState>()
  const [expanded, expand] = useState(false)
  const api = useRef<Commands | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const deck = useRef<HTMLDivElement>(null)
  const assembly = l.id === '2-1'
  const initial = useRef(assembly ? progress.assembled || 0 : 0)
  const startSample = useRef<number[] | undefined>(
    l.id === '1-1' && Number.isInteger(progress['v1-1-0'])
      ? [progress['v1-1-0']]
      : l.id === '2-3'
        ? progress.matrix
        : undefined,
  )
  const module = modules[l.i]
  const widen = tab !== 'studio' && expanded
  const activitySummary =
    tab === 'course'
      ? tr('Section', 'Section') + ' ' + ((progress['read' + l.id] ?? 0) + 1) + ' / ' + (l.sections.length + 1)
      : tab === 'measure'
        ? tr('Experiment', 'Expérience')
        : tr('Problems', 'Calculs') +
          ' · ' +
          l.quiz.filter((_, j) => progress['ok' + l.id + j]).length +
          ' / ' +
          l.quiz.length
  function show(k: Tab, fromAction = false) {
    setTab(k)
    if (k === 'studio') expand(false)
    update({ ['p' + l.id]: tabs.findIndex((t) => t.k === k) })
    requestAnimationFrame(() => {
      const pane = scroller.current
      if (!pane) return
      if (fromAction) pane.focus({ preventScroll: true })
      const rail = pane.parentElement
      if (!rail) return
      if (k === 'studio' && matchMedia('(max-width:810px)').matches)
        pane.closest('.lab')?.scrollIntoView({ block: 'start' })
      else if (rail.getBoundingClientRect().top < 0 || pane.getBoundingClientRect().top > innerHeight * 0.5)
        rail.scrollIntoView({ block: 'start' })
    })
  }
  function report(s: SceneState) {
    setState(s)
    if (s.sample?.length === 1 && progress['v1-1-0'] !== s.sample[0]) update({ 'v1-1-0': s.sample[0] })
    if (s.sample?.length === 9 && s.sample.join(',') !== progress.matrix?.join(',')) update({ matrix: s.sample })
    if (assembly && s.assembled !== initial.current) {
      initial.current = s.assembled
      update({ assembled: s.assembled })
    }
  }
  const following = module.lessons[l.j + 1]
  const next = () => go(following ? 'cours/' + following.id : 'cas/' + (l.i + 1))
  const slides = [...startingPoints, ...lessons.filter((v) => !startingPoints.includes(v))].filter(
    (v) => v.id !== l.id && v !== following,
  )
  const scroll = (sign: number) =>
    deck.current?.scrollBy({
      left: sign * deck.current.clientWidth * 0.8,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  const toggleView = () => {
    if (!widen) api.current?.pause()
    expand(!widen)
    requestAnimationFrame(() => scroller.current?.closest('.lab')?.scrollIntoView({ block: 'start' }))
  }
  if (guided) {
    return (
      <FirstBits
        onOpen={(activity) => {
          // Returning from the guide remounts the board with the learner's latest byte.
          if (Number.isInteger(progress['v1-1-0'])) startSample.current = [progress['v1-1-0']]
          setGuided(false)
          expand(false)
          show(activity)
          window.scrollTo(0, 0)
        }}
      />
    )
  }
  return (
    <section className={widen ? 'workspace readingWidth' : 'workspace'}>
      <div className="workspaceHeader">
        <div>
          <button className="crumb" onClick={() => open('lessons')}>
            {module.title}
            <span>/</span>
            {tr('Lesson', 'Leçon')} {l.j + 1} {tr('of', 'sur')} {module.lessons.length}
            <ChevronDown size={15} />
          </button>
          <h1>{nameOf(l)}</h1>
        </div>
        <div className="tools row">
          {['2-3', '4-5'].includes(l.id) && (
            <button
              className="secondary"
              title={tr('4D tensor', 'Tenseur 4D')}
              aria-label={tr('4D tensor', 'Tenseur 4D')}
              onClick={() => go('tenseur')}
            >
              <Box />
              {tr('4D tensor', 'Tenseur 4D')}
            </button>
          )}
          <button
            className="ghost"
            title={tr('How to use', 'Mode d’emploi')}
            aria-label={tr('How to use', 'Mode d’emploi')}
            onClick={() => open('guide')}
          >
            <CircleHelp />
            {tr('How to use', 'Mode d’emploi')}
          </button>
          <button
            className="secondary"
            title={tr('Photos', 'Photos')}
            aria-label={tr('Photos', 'Photos')}
            onClick={() => open('photos')}
          >
            <Images />
            {tr('Photos', 'Photos')}
          </button>
          <button
            className="secondary"
            title={tr('Video tour', 'Visite vidéo')}
            aria-label={tr('Video tour', 'Visite vidéo')}
            onClick={() => open('video')}
          >
            <Clapperboard />
            {tr('Video tour', 'Visite vidéo')}
          </button>
        </div>
      </div>
      {l.id === '1-1' && (
        <button
          className="fbReturn"
          onClick={() => {
            api.current?.pause()
            setGuided(true)
            window.scrollTo(0, 0)
          }}
        >
          <BookOpen size={18} />
          {tr('Guided lesson · Count with lights', 'Leçon guidée · Compter avec des lampes')}
        </button>
      )}
      <div className="lab">
        <Scene id={l.id} sample={startSample.current} saved={initial.current} onUpdate={report} actions={api} />
        <div className="rail">
          <div className="tabs" role="group" aria-label={tr('Activity', 'Activité')}>
            {tabs.map(({ k, label, Icon }) => (
              <button aria-pressed={tab === k} onClick={() => show(k)} key={k}>
                <Icon size={17} />
                {label}
              </button>
            ))}
          </div>
          {tab !== 'studio' && (
            <div className="readingBar">
              <span>{activitySummary}</span>
              <button className="textBtn" onClick={toggleView} aria-pressed={widen}>
                {widen ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
                {widen ? tr('Show scene', 'Voir la scène') : tr('Focus mode', 'Mode concentration')}
              </button>
            </div>
          )}
          <div
            className="pane"
            ref={scroller}
            key={tab}
            tabIndex={-1}
            role="region"
            aria-label={tabs.find((t) => t.k === tab)?.label}
          >
            {tab === 'studio' ? (
              state &&
              (assembly ? <Assembly state={state} actions={api} /> : <Experiment state={state} actions={api} />)
            ) : (
              <Study
                edit={(v) => api.current?.edit(v)}
                tab={tab}
                lesson={l}
                progress={progress}
                update={update}
                next={next}
                advance={() => show(tab === 'course' ? 'measure' : 'practice', true)}
                pauseScene={() => api.current?.pause()}
              />
            )}
          </div>
          <div className="railActions">
            {tab === 'studio' ? (
              <button className="readLesson" onClick={() => show('course', true)}>
                <BookOpen />
                {tr('Read lesson', 'Lire le cours')}
              </button>
            ) : (
              <button onClick={() => open('note')}>
                <StickyNote />
                {tr('My note', 'Ma note')}
              </button>
            )}
            <button onClick={() => open('challenge')}>
              <Dices />
              {tr('Quick challenge', 'Défi surprise')}
            </button>
          </div>
        </div>
      </div>
      <div className="reelHeader row between">
        <h2>{tr('Explore labs', 'Explorer les laboratoires')}</h2>
        <div className="row">
          <button className="all" onClick={() => go('parcours')}>
            <List size={17} />
            {tr('View all', 'Tout voir')}
          </button>
          <button className="turn" aria-label={tr('Scroll left', 'Défiler à gauche')} onClick={() => scroll(-1)}>
            <ChevronLeft />
          </button>
          <button className="turn" aria-label={tr('Scroll right', 'Défiler à droite')} onClick={() => scroll(1)}>
            <ChevronRight />
          </button>
        </div>
      </div>
      <div className="deck" ref={deck}>
        <button className="slide nextSlide" onClick={next}>
          <span className="thumb">
            <img src={poster(following?.id ?? module.lessons[0].id)} alt="" />
            <span>{following ? tr('Next lesson', 'Leçon suivante') : tr('Case study', 'Cas pratique')}</span>
          </span>
          <strong>{following ? nameOf(following) : module.caseTitle}</strong>
        </button>
        {[...slides.slice(0, 1), null, ...slides.slice(1)].map((v) =>
          !v ? (
            <button className="slide" key="tenseur" onClick={() => go('tenseur')}>
              <span className="thumb">
                <img src={poster('tensor4')} alt="" />
              </span>
              <strong>{tr('Slice a 4D tensor', 'Découper un tenseur 4D')}</strong>
            </button>
          ) : (
            <button className="slide" key={v.id} onClick={() => go('cours/' + v.id)}>
              <span className="thumb">
                <img loading="lazy" src={poster(v.id)} alt="" />
                {done(v, progress) && <Check size={20} />}
              </span>
              <strong>{nameOf(v)}</strong>
            </button>
          ),
        )}
      </div>
      {l.i === 10 && (
        <div className="firstVisit">
          <div>
            <h3>{tr('Put the loss to work', 'Observe la perte pendant l’entraînement')}</h3>
            <p>
              {tr(
                'Update real weights in your browser and test unseen examples.',
                'Modifie de vrais poids dans ton navigateur et teste des exemples inédits.',
              )}
            </p>
          </div>
          <button className="btn" onClick={() => go('trainer')}>
            {tr('Train a model', 'Entraîner un modèle')}
          </button>
        </div>
      )}
      <div className="firstVisit">
        <div>
          <h3>{tr('New to computing?', 'Tu pars de zéro ?')}</h3>
          <p>
            {tr(
              'Start with switches. Then trace a program through a CPU.',
              'Commence avec les interrupteurs, puis suis un programme dans le processeur.',
            )}
          </p>
        </div>
        <button className="btn" onClick={() => go('cours/1-1')}>
          {tr('Start here', 'Découvrir les bases')}
        </button>
      </div>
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

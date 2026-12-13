'use client'
import { poster, tr, english } from '@/lib/locale'
import { order } from '@/lib/curriculum'
import { Paths } from './Paths'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Check,
  Search,
  X,
  Maximize2,
  GraduationCap,
  Circle,
  BookOpen,
  Blocks,
  Play,
  CircleDot,
} from 'lucide-react'
import { modules, lessons, terms, norm, done, nameOf, topics } from '@/lib/curriculum'
import { mediaInfo, sources } from '@/lib/media'
import type { Lesson, Progress } from '@/lib/types'
import { Challenge } from './Challenge'

type Nav = { go: (to: string) => void; progress: Progress; lesson: Lesson }
type PanelProps = Nav & { kind: string; close: () => void; update: (p: Progress) => void }
const headings: Record<string, string> = {
  search: tr('Search', 'Rechercher'),
  lexique: tr('Glossary', 'Lexique'),
  guide: tr('Study at your own pace', 'Étudier à ton rythme'),
  lessons: tr('Switch lesson', 'Changer de leçon'),
  photos: tr('Real hardware', 'Matériel réel'),
  video: tr('From silicon to AI', 'Du silicium à l’IA'),
  challenge: tr('Quick challenge', 'Défi surprise'),
  note: tr('My note', 'Ma note'),
}

function Modal({
  title,
  wide,
  close,
  children,
}: {
  title: string
  wide: boolean
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dlg = ref.current!
    dlg.showModal()
    document.body.style.overflow = 'hidden'
    dlg.querySelector('input')?.focus()
    return () => {
      dlg.close()
      document.body.style.overflow = ''
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className={wide ? 'wide' : ''}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="modalTop row between">
        <h2>{title}</h2>
        <button onClick={close} aria-label={tr('Close', 'Fermer')}>
          <X size={22} />
        </button>
      </div>
      <div className="modalContent">{children}</div>
    </dialog>
  )
}
function Gallery({ lesson: l }: Pick<Nav, 'lesson'>) {
  const [i, setI] = useState(l.i === 7 ? 3 : l.i >= 5 ? 2 : l.i > 1 ? 1 : 0)
  const [zoom, setZoom] = useState(false)
  const [name, object, author, rights, detail] = mediaInfo[i]
  return (
    <>
      <div className="buttons">
        {[
          tr('GPU board', 'Carte GPU'),
          tr('Silicon', 'Silicium'),
          tr('Servers', 'Serveurs'),
          tr('Robots', 'Robots'),
        ].map((t, k) => (
          <button
            key={t}
            aria-pressed={i === k}
            onClick={() => {
              setZoom(false)
              setI(k)
            }}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="magnifier">
        <button
          className={zoom ? 'magnified' : ''}
          title={zoom ? tr('Zoom out', 'Réduire la photo') : tr('Zoom in', 'Agrandir la photo')}
          onClick={() => setZoom(!zoom)}
        >
          <img src={`/photos/${i}.jpg`} alt={object} />
          <Maximize2 size={17} />
        </button>
      </div>
      <h3>{name}</h3>
      <p>{detail}</p>
      <small>
        {object} · {author} ·{' '}
        <a href={sources[i]} target="_blank" rel="noreferrer">
          Wikimedia Commons
        </a>{' '}
        ·{' '}
        <a
          target="_blank"
          rel="noreferrer"
          href={
            'https://creativecommons.org/' +
            (rights === 'CC0 1.0' ? 'publicdomain/zero/1.0/' : 'licenses/by-sa/4.0/')
          }
        >
          {rights}
        </a>
      </small>
    </>
  )
}
function Reader({ kind, go, lesson: l, progress: p }: PanelProps) {
  const [q, setQ] = useState('')
  const [section, setSection] = useState(l.i)
  const text = norm(q)
  const lex = kind === 'lexique'
  const list = kind === 'lessons'
  const hits = lessons.filter((v) =>
    norm(
      [
        v.title,
        nameOf(v),
        v.lead,
        modules[v.i].title,
        topics[v.i],
        v.lab.title,
        ...v.sections.flat(),
        ...v.terms.flat(),
      ].join(' '),
    ).includes(text),
  )
  const defs = terms.filter((v) => norm(v.name + ' ' + v.body).includes(text))
  const showTerms = lex || (!list && !!text)
  return (
    <>
      {list && (
        <div className="buttons">
          {order.map((i) => (
            <button key={i} onClick={() => setSection(i)} aria-pressed={section === i}>
              {topics[i]}
            </button>
          ))}
        </div>
      )}
      {!list && (
        <label className="searchBox">
          <Search size={18} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={
              lex
                ? tr('Find a definition', 'Chercher une définition')
                : tr('A concept, experiment or lesson…', 'Un terme, une expérience, une leçon…')
            }
          />
        </label>
      )}
      {!lex && (
        <div className="results">
          {(!list || section === 3) &&
            tr('tensor 4d slice a tensor', 'tenseur 4d decouper un tenseur').includes(text) && (
              <button onClick={() => go('tenseur')}>
                <img src={poster('tensor4')} alt="" />
                <span>
                  <small>{tr('Extra lab', 'Atelier complémentaire')}</small>
                  {tr('Slice a 4D tensor', 'Découper un tenseur 4D')}
                </span>
              </button>
            )}
          {(list ? modules[section].lessons : hits).map((v) => (
            <button key={v.id} aria-pressed={v.id === l.id} onClick={() => go('cours/' + v.id)}>
              <img src={poster(v.id)} alt="" />
              <span>
                <small>{modules[v.i].title}</small>
                {nameOf(v)}
              </span>
              {done(v, p) && <Check size={17} />}
            </button>
          ))}
        </div>
      )}
      {showTerms &&
        defs.map(({ name, body, l: v }, i) => (
          <div className="definition" key={i}>
            <strong>{name}</strong>
            <p>{body}</p>
            <button className="textBtn" onClick={() => go('cours/' + v.id)}>
              <BookOpen size={16} />
              {nameOf(v)}
            </button>
          </div>
        ))}
      {(lex ||
        (!hits.length && !tr('tensor 4d slice a tensor', 'tenseur 4d decouper un tenseur').includes(text))) &&
        !defs.length && (
          <p>{tr('No results. Try “GPU” or “memory”.', 'Aucun résultat. Essaie « GPU » ou « mémoire ».')}</p>
        )}
    </>
  )
}
export function Guide(props: PanelProps) {
  const { kind: k, close, lesson: l, progress: p, update, go } = props
  return (
    <Modal title={headings[k]} wide={k === 'video' || k === 'photos'} close={close}>
      {['search', 'lexique', 'lessons'].includes(k) && <Reader {...props} />}
      {k === 'photos' && <Gallery lesson={l} />}
      {k === 'video' && (
        <>
          <video
            controls
            autoPlay
            muted
            playsInline
            src={english ? '/tour.mp4' : '/visite.mp4'}
            aria-label={tr('Animated lab tour with captions', 'Visite animée et sous-titrée du laboratoire')}
          />
          <div className="buttons">
            {['2-1', '2-3', '6-1'].map((id) => (
              <button key={id} onClick={() => go('cours/' + id)}>
                {nameOf(lessons.find((v) => v.id === id)!)}
              </button>
            ))}
          </div>
        </>
      )}
      {k === 'challenge' && <Challenge moduleNumber={l.i + 1} />}
      {k === 'note' && (
        <>
          <label>
            <strong>{nameOf(l)}</strong>
            <textarea
              rows={7}
              placeholder={tr('Describe what you just learned…', 'Décris ce que tu viens de comprendre…')}
              value={p['note' + l.id] || ''}
              onChange={(e) => update({ ['note' + l.id]: e.target.value })}
            />
          </label>
          <p>
            {tr(
              'Your notebook keeps this note in this browser.',
              'Cette note se retrouve dans ton carnet sur ce navigateur.',
            )}
          </p>
        </>
      )}
      {k === 'guide' && (
        <div className="instructions">
          <h3>{tr('Explore', 'Découvrir')}</h3>
          <p>
            {tr(
              'New to computing? Start with the switches. Rotate the model, try the controls, pause the animation and predict the next step.',
              'Si tu pars de zéro, commence par les interrupteurs. Dans l’atelier, tourne le modèle et essaie les commandes. Mets l’animation en pause et prédis la suite.',
            )}
          </p>
          <h3>{tr('Take your time', 'Prendre le temps')}</h3>
          <p>
            {tr(
              'Read the lesson. Work through the example on paper. Next time, open Measure. Write your prediction, change one setting and compare results.',
              'Ouvre le cours et refais l’exemple sur papier. À ta prochaine séance, passe à Mesures. Note ta prédiction, fais varier un seul paramètre et confronte les résultats.',
            )}
          </p>
          <h3>{tr('Reconstruct the reasoning', 'Retrouver le raisonnement')}</h3>
          <p>
            {tr(
              'The next day, open Practice. Solve the problems and explain the mechanism from memory. Complete the lesson to schedule reviews.',
              'Le lendemain, ouvre Exercices. Résous les calculs, puis explique le mécanisme de mémoire. Une fois la leçon validée, les rappels apparaissent dans Révisions.',
            )}
          </p>
          <p>
            {tr(
              'Use the notebook to export progress or import it from the offline version. Your data stays in your browser.',
              'Le carnet permet de sauvegarder ta progression ou de reprendre celle de la version hors ligne. Les données restent dans ton navigateur.',
            )}
          </p>
          <button className="btn" onClick={() => go('cours/1-1')}>
            {tr('Start with the basics', 'Commencer par les bases')}
          </button>
        </div>
      )}
    </Modal>
  )
}
export function hasStudyHistory(p: Progress) {
  // Older versions automatically opened the GPU demo, even before any user action.
  return Boolean(p.last) && (p.last !== '2-1' || Object.keys(p).length > 1)
}
export function Curriculum({ progress: p, go, lesson: l }: Nav) {
  const count = lessons.filter((v) => done(v, p)).length
  const fresh = !hasStudyHistory(p)
  const current = fresh ? lessons[0] : l
  const mod = modules[current.i]
  const activity = [
    tr('Lab', 'Atelier'),
    tr('Learn', 'Cours'),
    tr('Measure', 'Mesures'),
    tr('Practice', 'Exercices'),
  ][p['p' + current.id] ?? 0]
  const moduleLabel = (i: number) => 'Module ' + String(order.indexOf(i) + 1).padStart(2, '0')
  const title = nameOf(current)
  const action = fresh
    ? tr('Start', 'Commencer')
    : done(current, p)
      ? tr('Revisit', 'Revoir')
      : tr('Resume', 'Reprendre')
  return (
    <section className="curriculum">
      <div className="courseIntro">
        <div>
          <div className="eyebrow">{tr('From bits to data centers', 'Du bit au centre de données')}</div>
          <h1>{tr('Course', 'Parcours')}</h1>
        </div>
        <div className="row">
          <button className="secondary" onClick={() => go('tenseur')}>
            <Blocks />
            {tr('4D tensor', 'Tenseur 4D')}
          </button>
          <button className="secondary" onClick={() => go('projet')}>
            <GraduationCap />
            {tr('Capstone', 'Projet final')}
          </button>
        </div>
      </div>
      <section className="resumePanel" aria-label={action}>
        <img src={poster(current.id)} data-wide={current.id === '1-1' ? '' : undefined} alt="" />
        <div className="resumeInfo">
          <div className="eyebrow">
            {moduleLabel(current.i)} · {mod.title}
          </div>
          <h2>{title}</h2>
          <p>
            {tr('Lesson', 'Leçon')} {current.j + 1} {tr('of', 'sur')} {mod.lessons.length} <span>·</span>{' '}
            {activity}
          </p>
          <button className="btn" onClick={() => go('cours/' + current.id)}>
            <Play size={16} fill="currentColor" />
            {action}
          </button>
        </div>
      </section>
      <Paths go={go} />
      <div className="progressHeader">
        <div>
          <h2>{tr('All modules', 'Tous les modules')}</h2>
          <p>
            {tr(
              'Finish each module with a case study at your own pace.',
              'Termine chaque module par un cas pratique, à ton rythme.',
            )}
          </p>
        </div>
        <label>
          {count} / {lessons.length} {tr('lessons complete', 'leçons validées')}
          <progress value={count} max={lessons.length} />
        </label>
      </div>
      <div className="courseGrid">
        {order.map((i) => {
          const m = modules[i]
          return (
            <section key={m.title} className="module">
              <div className="moduleHead">
                <div>
                  <div className="eyebrow">{moduleLabel(i)}</div>
                  <h2>{m.title}</h2>
                  <p>{m.intro}</p>
                </div>
                <span>
                  {m.lessons.filter((v) => done(v, p)).length} / {m.lessons.length}
                </span>
              </div>
              <div className="results">
                {m.lessons.map((v) => (
                  <button
                    key={v.id}
                    title={v.title}
                    aria-current={current.id === v.id ? 'step' : undefined}
                    onClick={() => go('cours/' + v.id)}
                  >
                    <img alt="" loading="lazy" src={poster(v.id)} />
                    <span>{nameOf(v)}</span>
                    {done(v, p) ? (
                      <Check aria-label={tr('Complete', 'Validée')} size={20} />
                    ) : current.id === v.id ? (
                      <CircleDot size={18} />
                    ) : (
                      <Circle size={15} />
                    )}
                  </button>
                ))}
              </div>
              <button className="caseLink" onClick={() => go('cas/' + (i + 1))}>
                {p['case' + i] ? <Check size={19} /> : <Blocks size={19} />}
                <span>
                  <small>{tr('Case study', 'Cas pratique')}</small>
                  {m.caseTitle}
                </span>
              </button>
            </section>
          )
        })}
      </div>
    </section>
  )
}

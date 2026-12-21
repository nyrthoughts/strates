'use client'
import { validStep } from '@/lib/journey'
import { tr } from '@/lib/locale'
import { order } from '@/lib/curriculum'

import { useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  BookOpen,
  CalendarDays,
  Check,
  CircleCheck,
  CircleHelp,
  CircleX,
  Download,
  FolderOpen,
  Layers,
  NotebookPen,
  RefreshCw,
  Search,
  Shuffle,
  Upload,
} from 'lucide-react'
import { ProjectScene } from '@/components/Studio'
import type { Lesson, Module, Progress } from '@/lib/types'

type Props = {
  view: string
  modules: Module[]
  lessons: Lesson[]
  progress: Progress
  update: (patch: Progress) => void
  restore: (full: Progress) => void
  go: (view: string) => void
}
const pad = (n: number) => String(n).padStart(2, '0')
const code = (lesson: Lesson) => pad(order.indexOf(lesson.i) + 1) + '.' + pad(lesson.j + 1)
const completed = (s: Progress, l: Lesson) => !!s['done' + l.id] && l.quiz.every((_, i) => s['ok' + l.id + i])
const fmt = (n: number, places = 2) => n.toLocaleString(tr('en-US', 'fr-FR'), { maximumFractionDigits: places })
const rich = (text: string) => text.split('**').map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part))
const date = (t: number) => new Date(t).toLocaleDateString(tr('en-US', 'fr-FR'), { day: 'numeric', month: 'long' })
function Heading({ kicker, title, children }: { kicker: string; title: string; children: ReactNode }) {
  return (
    <header className="desk-head">
      <div className="desk-kicker">{kicker}</div>
      <h1>{title}</h1>
      <p>{children}</p>
    </header>
  )
}

function Field({
  name,
  title,
  progress,
  update,
  rows = 4,
  placeholder = tr('Your reasoning…', 'Ton raisonnement…'),
  invalidate,
}: {
  name: string
  title: string
  progress: Progress
  update: Props['update']
  rows?: number
  placeholder?: string
  invalidate?: string
}) {
  return (
    <label className="desk-field">
      {rich(title)}
      <textarea
        rows={rows}
        placeholder={placeholder}
        value={progress[name] ?? ''}
        onChange={(e) => update({ [name]: e.target.value, ...(invalidate ? { [invalidate]: false } : {}) })}
      />
    </label>
  )
}

function Revision({ lessons, modules, progress: s, update, go }: Props) {
  const [cards, setCards] = useState<Lesson[]>([])
  const [random, setRandom] = useState(false)
  const [shown, setShown] = useState(false)
  const [tried, setTried] = useState('')
  const [notice, setNotice] = useState('')
  const [clock, setClock] = useState(() => Date.now())
  const known = lessons.filter((l) => completed(s, l))
  const scheduled = known.filter((l) => s['due' + l.id] > 0).sort((a, b) => s['due' + a.id] - s['due' + b.id])
  const due = scheduled.filter((l) => s['due' + l.id] <= clock)
  const coming = scheduled.slice(due.length)
  const card = cards[0]
  const nextLesson = lessons.find((l) => !completed(s, l)) ?? lessons[0]
  function open(list: Lesson[], free: boolean, msg = '') {
    setShown(false)
    setRandom(free)
    setCards(list)
    setTried('')
    setNotice(msg)
  }
  function draw() {
    const pool = known.length ? known : lessons
    const options = pool.length > 1 ? pool.filter((l) => l !== card) : pool
    open([options[Math.floor(Math.random() * options.length)]], true)
  }
  function grade(success: boolean) {
    const level = success ? (s['level' + card.id] || 0) + 1 : 0
    const when = new Date()
    when.setDate(when.getDate() + ([1, 6, 14][level] ?? 0))
    when.setHours(0, 0, 0, 0)
    update({ ['level' + card.id]: level, ['due' + card.id]: level >= 3 ? 0 : when.getTime() })
    setClock(Date.now())
    open(
      cards.slice(1),
      false,
      level >= 3
        ? tr('Review complete for lesson ', 'Cycle terminé pour la leçon ') + code(card) + '.'
        : tr('Lesson ', 'Leçon ') + code(card) + tr(' due on ', ' à revoir le ') + date(when.getTime()) + '.',
    )
  }
  return (
    <>
      <Heading kicker={tr('Active recall', 'Rappel actif')} title={tr('Review', 'Révisions')}>
        {tr(
          'Explain each mechanism from memory. Then compare your reasoning with the solution.',
          'Explique chaque mécanisme de mémoire. Compare ensuite ton raisonnement au corrigé.',
        )}
      </Heading>
      <div className="desk-layout">
        <section className="desk-panel desk-revise">
          {card ? (
            <div key={card.id}>
              <div className="desk-inline desk-between">
                <div className="desk-kicker">
                  {code(card)} · {modules[card.i].title}
                </div>
                <span className="desk-minor">
                  {random ? tr('Open question', 'Question libre') : cards.length + tr(' due', ' à revoir')}
                </span>
              </div>
              <h2>{rich(card.recall[0])}</h2>
              <label className="desk-field">
                {tr('Your answer, if you prefer to write', 'Ton essai, si tu préfères écrire')}
                <textarea
                  rows={4}
                  placeholder={tr(
                    'Give an explanation and an example without looking at your notes…',
                    'Une explication et un exemple, sans regarder tes notes…',
                  )}
                  value={tried}
                  onChange={(e) => setTried(e.target.value)}
                />
              </label>
              {shown ? (
                <div>
                  <div className="desk-callout">
                    <b>{tr('Sample answer', 'Réponse de référence')}</b>
                    <p>{rich(card.recall[1])}</p>
                    <button className="desk-link" onClick={() => go('cours/' + card.id)}>
                      {tr('Revisit lesson', 'Relire la leçon')}
                    </button>
                  </div>
                  <div className="desk-inline">
                    {random ? (
                      <button className="desk-btn desk-primary" onClick={draw}>
                        <Shuffle />
                        {tr('Another question', 'Autre question')}
                      </button>
                    ) : (
                      <>
                        <button className="desk-btn" onClick={() => grade(false)}>
                          {tr('Review tomorrow', 'Revoir demain')}
                        </button>
                        <button className="desk-btn desk-primary" onClick={() => grade(true)}>
                          <Check />
                          {tr('I could explain it', 'Je savais l’expliquer')}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <button className="desk-btn desk-primary" onClick={() => setShown(true)}>
                  {tr('Compare my answer', 'Comparer ma réponse')}
                </button>
              )}
              <button className="desk-link desk-quit" onClick={() => open([], false)}>
                {tr('End session', 'Quitter la séance')}
              </button>
            </div>
          ) : (
            <>
              <div className="desk-inline">
                <BookOpen />
                <span className="desk-kicker">{tr('Today', 'Aujourd’hui')}</span>
              </div>
              <h2>
                {due.length
                  ? due.length +
                    (due.length === 1
                      ? tr(' question due', ' question à revoir')
                      : tr(' questions due', ' questions à revoir'))
                  : known.length
                    ? tr('All caught up', 'Tu es à jour')
                    : tr('Your first review', 'Ton premier rappel')}
              </h2>
              <p>
                {due.length
                  ? tr(
                      'Answer out loud or in writing. If you forget an answer, try again tomorrow.',
                      'Réponds à voix haute ou par écrit. Une question oubliée reviendra demain.',
                    )
                  : known.length
                    ? tr(
                        'Draw a question from a completed lesson or continue the course.',
                        'Pioche une question parmi les leçons validées ou poursuis le cours.',
                      )
                    : tr(
                        'Complete a lesson to schedule reviews. You can already try a question.',
                        'Valide une première leçon pour programmer ses rappels. Tu peux déjà essayer une question du cours.',
                      )}
              </p>
              <div className="desk-inline">
                {due.length ? (
                  <button className="desk-btn desk-primary" onClick={() => open(due, false)}>
                    {tr('Review now', 'Réviser maintenant')}
                  </button>
                ) : (
                  <button className="desk-btn desk-primary" onClick={() => go('cours/' + nextLesson.id)}>
                    {known.length
                      ? tr('Resume course', 'Reprendre le cours')
                      : tr('Study a lesson', 'Étudier une leçon')}
                  </button>
                )}
                <button className="desk-btn" onClick={draw}>
                  <Shuffle />
                  {tr('Open question', 'Question libre')}
                </button>
              </div>
            </>
          )}
          <p className="desk-status" role="status">
            {notice}
          </p>
        </section>
        <section className="desk-panel">
          <h2>
            <CalendarDays />
            {tr('Upcoming reviews', 'Prochains rappels')}
          </h2>
          <div className="desk-schedule">
            {[tr('Day 1', 'J + 1'), tr('Day 7', 'J + 7'), tr('Day 21', 'J + 21')].map((v, i) => (
              <span key={v}>
                {v}
                <small>
                  {[tr('Explain', 'Expliquer'), tr('Recall', 'Retrouver'), tr('Consolidate', 'Consolider')][i]}
                </small>
              </span>
            ))}
          </div>
          <p className="desk-muted">
            {tr(
              'Return the next day. After each success, wait six days, then fourteen more. If you forget, try again the next day.',
              'Après validation, reviens le lendemain, puis six jours et quatorze jours après chaque réussite. Les questions libres ne changent pas ces dates.',
            )}
          </p>
          {coming.length ? (
            coming.map((l) => (
              <button key={l.id} className="desk-row" onClick={() => go('cours/' + l.id)}>
                <span>{l.title}</span>
                <small>{date(s['due' + l.id])}</small>
              </button>
            ))
          ) : (
            <p className="desk-muted">{tr('No reviews scheduled.', 'Aucun rappel à venir.')}</p>
          )}
        </section>
      </div>
    </>
  )
}

export function reliable(data: unknown, modules: Module[], lessons: Lesson[]): Progress {
  const reject = () => {
    throw new Error(tr('Invalid progress file', 'Format de progression invalide'))
  }
  if (
    !data ||
    typeof data !== 'object' ||
    !('type' in data) ||
    data.type !== 'Strates-v1' ||
    !('progress' in data)
  )
    return reject()
  const saved = data.progress
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return reject()
  const tests = new Map<string, (v: unknown) => boolean>()
  const text = (v: unknown) => typeof v === 'string'
  const flag = (v: unknown) => typeof v === 'boolean'
  const range =
    (lo: number, hi: number, step = 1) =>
    (v: unknown) => {
      if (typeof v !== 'number' || !Number.isFinite(v) || v < lo || v > hi) return false
      const index = (v - lo) / step
      return Math.abs(index - Math.round(index)) < 1e-6
    }
  for (const key of ['free', 'journal', 'projA', 'projB', 'projC']) tests.set(key, text)
  tests.set('last', (v) => lessons.some((l) => l.id === v))
  tests.set('assembled', range(0, 3))
  tests.set(
    'matrix',
    (v) => Array.isArray(v) && v.length === 9 && v.slice(0, 8).every(range(-3, 4)) && range(0, 3)(v[8]),
  )
  tests.set('project', flag)
  tests.set('pf', (v) => v === 4 || v === 8 || v === 16)
  controls.forEach(([, min, max, step], i) => tests.set('pv' + i, range(min, max, step)))
  for (const l of lessons) {
    for (const key of ['note', 'prediction', 'obs', 'work', 'recall']) tests.set(key + l.id, text)
    for (const key of ['done', 'ref']) tests.set(key + l.id, flag)
    tests.set('p' + l.id, range(0, 3))
    tests.set('position' + l.id, validStep)
    tests.set('read' + l.id, range(0, 50))
    tests.set('level' + l.id, range(0, 3))
    tests.set('due' + l.id, range(0, 8640000000000000))
    l.quiz.forEach((_, i) => {
      tests.set('ok' + l.id + i, flag)
      tests.set('ans' + l.id + i, text)
    })
    l.lab.controls.forEach((_, i) => {
      for (const k of ['v', 'refVal'])
        tests.set(k + l.id + '-' + i, (v) => typeof v === 'number' && Number.isFinite(v))
    })
  }
  modules.forEach((m, i) => {
    tests.set('case' + i, flag)
    m.steps.forEach((_, j) => tests.set('caseNote' + i + j, text))
  })
  const clean: Progress = {}
  for (const [key, value] of Object.entries(saved)) {
    if (!tests.get(key)?.(value)) return reject()
    clean[key] = value
  }
  return clean
}

function Journal({ modules, lessons, progress: s, update, restore, go }: Props) {
  const ref = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState<Progress | null>(null)
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [showAll, setShowAll] = useState(false)
  const [pick, setPick] = useState('free')
  const pages = [
    {
      key: 'free',
      name: tr('Scratchpad', 'Feuille libre'),
      path: '',
      invalidate: '',
      fields: [['free', tr('What I want to remember or try again', 'Ce que je veux retenir ou refaire')]],
    },
    ...lessons.map((l) => ({
      key: l.id,
      name: code(l) + ' · ' + l.title,
      path: 'cours/' + l.id,
      invalidate: '',
      fields: [
        ['note', tr('My notes', 'Mes notes')],
        ['prediction', tr('My prediction', 'Ma prédiction')],
        ['obs', tr('My observations', 'Mes observations')],
        ['work', tr('My calculations', 'Mes calculs')],
        ['recall', tr('My explanation', 'Mon explication')],
      ].map(([k, v]) => [k + l.id, v]),
    })),
    ...modules.map((m, i) => ({
      key: 'case' + i,
      name: tr('Case · ', 'Cas · ') + m.caseTitle,
      path: 'cas/' + (i + 1),
      invalidate: 'case' + i,
      fields: m.steps.map(([q], j) => ['caseNote' + i + j, q]),
    })),
    {
      key: 'project',
      name: tr('Project · Your AI service', 'Projet · Ton service d’IA'),
      path: 'projet',
      invalidate: 'project',
      fields: [
        ['projA', tr('My forecast', 'Ma prévision')],
        ['projB', tr('My memory budget', 'Mon bilan mémoire')],
        ['projC', tr('My estimate', 'Mon estimation')],
        ['journal', tr('My recommendation', 'Ma recommandation')],
      ],
    },
  ]
  const normalize = (v: string) =>
    v
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
  const filled = (p: (typeof pages)[number]) => p.fields.some(([k]) => s[k]?.trim())
  const matches = pages.filter(
    (p) =>
      (p.key === 'free' || p.key === pick || showAll || !!search || filled(p)) &&
      normalize([p.name, ...p.fields.map(([k]) => s[k])].join(' ')).includes(normalize(search)),
  )
  const current = pages.find((p) => p.key === pick) ?? pages[0]
  const count = (state: Progress) => lessons.filter((l) => completed(state, l)).length
  function exportNow() {
    const a = document.createElement('a')
    const data = JSON.stringify({ type: 'Strates-v1', progress: s })
    a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
    a.download = tr('Strates-progress-', 'Strates-progression-') + new Date().toISOString().slice(0, 10) + '.json'
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 3000)
  }
  async function read(file?: File) {
    if (!file) return
    setDraft(null)
    setStatus('')
    if (file.size > 16 * 1024 * 1024) {
      setStatus(
        tr('This file exceeds the 16 MiB import limit.', 'Ce fichier dépasse la limite d’import de 16 Mio.'),
      )
      return
    }
    try {
      setDraft(reliable(JSON.parse(await file.text()), modules, lessons))
    } catch {
      setStatus(
        tr(
          'This file is not a Strates JSON backup. Your current data is safe.',
          'Ce fichier ne correspond pas à une sauvegarde JSON de Strates. Tes données actuelles sont conservées.',
        ),
      )
    }
  }
  return (
    <>
      <Heading kicker={tr('Your workspace', 'Ton espace de travail')} title={tr('Notebook', 'Carnet')}>
        {tr(
          'Find your predictions, calculations and explanations. Export a copy to continue in another browser.',
          'Retrouve tes hypothèses, tes calculs et tes explications. Exporte une copie pour reprendre ton parcours sur un autre appareil.',
        )}
      </Heading>
      <div className="desk-inline desk-between desk-toolbar">
        <div className="desk-minor">
          {count(s)} / {lessons.length} {tr('lessons complete ·', 'leçons validées ·')}{' '}
          {modules.filter((_, i) => s['case' + i]).length} / {modules.length}{' '}
          {tr('cases assessed', 'cas autoévalués')}
        </div>
        <div className="desk-inline">
          <button className="desk-btn desk-dark" onClick={exportNow}>
            <Download />
            {tr('Export progress', 'Exporter ma progression')}
          </button>
          <button className="desk-btn" onClick={() => ref.current?.click()}>
            <Upload />
            {tr('Import backup', 'Importer une sauvegarde')}
          </button>
          <input
            hidden
            type="file"
            ref={ref}
            accept=".json,application/json"
            aria-label={tr('Strates backup', 'Sauvegarde Strates')}
            onChange={(e) => {
              void read(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </div>
      </div>
      {draft && (
        <section
          role="region"
          aria-label={tr('Confirm restore', 'Confirmer la restauration')}
          className="desk-panel desk-confirm"
        >
          <h2>{tr('Load this backup?', 'Charger cette sauvegarde ?')}</h2>
          <p>
            {tr('It contains', 'Elle contient')} {count(draft)}{' '}
            {tr(
              'completed lessons and will replace your current notes and progress. You can export a copy first.',
              'leçons validées et remplacera toutes les notes et la progression actuelles. Tu peux d’abord exporter une copie.',
            )}
          </p>
          <div className="desk-inline">
            <button className="desk-btn" onClick={() => setDraft(null)}>
              {tr('Cancel', 'Annuler')}
            </button>
            <button
              className="desk-btn desk-dark"
              onClick={() => {
                restore(draft)
                setDraft(null)
                setPick('free')
                setSearch('')
                setStatus(tr('Backup restored.', 'Sauvegarde chargée.'))
              }}
            >
              {tr('Replace my progress', 'Remplacer ma progression')}
            </button>
          </div>
        </section>
      )}
      <p className="desk-status" role="status">
        {status}
      </p>
      <div className="desk-layout desk-notebook">
        <section className="desk-panel">
          <h2>
            <FolderOpen />
            {tr('My pages', 'Mes pages')}
          </h2>
          <label className="desk-search">
            <Search />
            <input
              type="search"
              value={search}
              aria-label={tr('Find a page', 'Rechercher une page')}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tr('Search notebook', 'Chercher dans le carnet')}
            />
          </label>
          <label className="desk-filter">
            <input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} />
            {tr('Include empty pages', 'Afficher aussi les pages vides')}
          </label>
          <div className="desk-list">
            {matches.map((p) => (
              <button
                key={p.key}
                className="desk-row"
                aria-pressed={pick === p.key}
                onClick={() => setPick(p.key)}
              >
                <span>{p.name}</span>
                {filled(p) && <NotebookPen size={16} aria-label={tr('Page with notes', 'Page remplie')} />}
              </button>
            ))}
            {!matches.length && <p>{tr('No pages found.', 'Aucune page trouvée.')}</p>}
          </div>
        </section>
        <section className="desk-panel" key={current.key}>
          <div className="desk-inline desk-between">
            <h2>{current.name}</h2>
            {current.path && (
              <button className="desk-link" onClick={() => go(current.path)}>
                {tr('Open', 'Ouvrir')}{' '}
                {current.key === 'project'
                  ? tr('project', 'le projet')
                  : current.key.startsWith('case')
                    ? tr('case', 'le cas')
                    : tr('lesson', 'la leçon')}
              </button>
            )}
          </div>
          {current.fields.map(([key, title]) => (
            <Field
              key={key}
              name={key}
              title={title}
              progress={s}
              update={update}
              invalidate={current.invalidate}
              rows={current.key === 'free' ? 12 : 3}
              placeholder={tr('Write here…', 'Écris ici…')}
            />
          ))}
        </section>
      </div>
    </>
  )
}
function Case({ view, modules, progress: s, update, go }: Props) {
  const i = Number(view.split('/')[1]) - 1
  const nextId = order[order.indexOf(i) + 1]
  const mod = modules[i],
    key = 'case' + i
  if (!mod)
    return (
      <button className="desk-btn" onClick={() => go('parcours')}>
        {tr('Curriculum', 'Programme')}
      </button>
    )
  const written = mod.steps.filter((_, j) => s['caseNote' + i + j]?.trim()).length
  return (
    <>
      <Heading
        kicker={tr('Module ', 'Module ') + pad(order.indexOf(i) + 1) + tr(' · Case study', ' · Cas pratique')}
        title={mod.caseTitle}
      >
        {rich(mod.brief)}
      </Heading>
      <div className="desk-layout desk-case">
        <aside className="desk-panel">
          <div className="desk-kicker">{tr('Resources', 'Pour t’aider')}</div>
          <h2>{mod.title}</h2>
          {mod.lessons.map((l) => (
            <button key={l.id} className="desk-row" onClick={() => go('cours/' + l.id)}>
              <span>{l.title}</span>
              {completed(s, l) ? <CircleCheck size={17} /> : <small>{code(l)}</small>}
            </button>
          ))}
          <button className="desk-link" onClick={() => go('parcours')}>
            {tr('Full course', 'Programme complet')}
          </button>
        </aside>
        <div className="desk-stack">
          <div className="desk-inline desk-between">
            <strong>
              {written} / {mod.steps.length} {tr('steps written', 'étapes rédigées')}
            </strong>
            <button className="desk-link" onClick={() => go('carnet')}>
              <NotebookPen size={17} />
              {tr('Notebook', 'Carnet')}
            </button>
          </div>
          {mod.steps.map(([q, h, a], j) => (
            <section className="desk-panel" key={j}>
              <div className="desk-kicker">
                {tr('Step', 'Étape')} {pad(j + 1)}
              </div>
              <h2>{rich(q)}</h2>
              <Field
                title={tr('Your diagnosis', 'Ton diagnostic')}
                placeholder={tr('Assumptions, calculation, conclusion…', 'Hypothèses, calcul, conclusion…')}
                name={'caseNote' + i + j}
                progress={s}
                update={update}
                invalidate={key}
              />
              <details className="desk-detail">
                <summary>{tr('Hint', 'Un indice')}</summary>
                <p>{rich(h)}</p>
              </details>
              <details className="desk-detail">
                <summary>{tr('Worked solution', 'Correction détaillée')}</summary>
                <p>{rich(a)}</p>
              </details>
            </section>
          ))}
          <div className="desk-panel">
            <h2>{tr('Check your reasoning', 'Vérifie ton raisonnement')}</h2>
            <p>
              {tr(
                'Compare units, assumptions and decisions with each solution. You can also explain your answer aloud.',
                'Compare les unités, tes hypothèses et la décision finale à chaque corrigé. Tu peux aussi expliquer ta réponse à voix haute. C’est toi qui évalues le diagnostic.',
              )}
            </p>
            <div className="desk-inline">
              <button className="desk-btn" aria-pressed={!!s[key]} onClick={() => update({ [key]: !s[key] })}>
                <Check />
                {s[key]
                  ? tr('Self-assessment complete', 'Cas autoévalué')
                  : tr('I checked my reasoning', 'J’ai vérifié mon diagnostic')}
              </button>
              {i === 10 && (
                <button className="desk-btn" onClick={() => go('trainer')}>
                  {tr('Train a model', 'Entraîner un modèle')}
                </button>
              )}
              {nextId !== undefined ? (
                <button
                  className="desk-btn desk-primary"
                  onClick={() => go('cours/' + modules[nextId].lessons[0].id)}
                >
                  {tr('Next module', 'Module suivant')}
                </button>
              ) : (
                <button className="desk-btn desk-primary" onClick={() => go('projet')}>
                  {tr('Capstone', 'Projet fil rouge')}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

const controls = [
  [tr('80 GB GPUs', 'Cartes de 80 Go'), 1, 4, 1, 1],
  [tr('Concurrent conversations', 'Conversations simultanées'), 8, 32, 4, 16],
  [tr('Tokens per conversation', 'Tokens par conversation'), 2048, 16384, 2048, 4096],
] as const
const prep = [
  [
    tr('Estimate weight storage', 'Estimer le volume des poids'),
    tr(
      'Separate bytes stored from bytes read. Split weights evenly. Reserve 8 GB per card for other work.',
      'Distingue les octets stockés des octets relus. Répartis les poids de manière égale. Chaque carte réserve 8 Go au reste du service.',
    ),
    'projA',
    tr('Which format might fit on one card?', 'Quel format pourrait tenir sur une seule carte ?'),
  ],
  [
    tr('Add the history', 'Ajouter l’historique'),
    tr(
      'The model has 80 layers, 8 KV heads per layer and 128 values per head. Each conversation stores keys and values at two bytes per number.',
      'Le modèle compte 80 couches, 8 têtes KV par couche et 128 valeurs par tête. Chaque conversation garde les clés et les valeurs à deux octets par nombre.',
    ),
    'projB',
    tr('How much cache do you need?', 'Quel volume de cache dois-tu ajouter ?'),
  ],
  [
    tr('Estimate service cost', 'Chiffrer le service'),
    tr(
      'Each card delivers 2,000 GB/s and costs $4 per hour. Each step reads weights and cache, then emits one token per conversation. Add 4 ms per extra card.',
      'Chaque carte fournit 2 000 Go/s utiles et coûte 4 dollars par heure. Un pas relit les poids et le cache, puis émet un token par conversation. Ajoute 4 ms par carte au-delà de la première.',
    ),
    'projC',
    tr('What throughput and cost do you get?', 'Quel débit obtiens-tu pour quel coût ?'),
  ],
]
function estimate(bits: number, g: number, b: number, t: number) {
  const weights = (70 * bits) / 8,
    cache = (b * t * 80 * 8 * 128 * 2 * 2) / 1e9
  const memory = (weights + cache) / g + 8,
    read = (weights + cache) / (2 * g),
    exchange = 4 * (g - 1)
  const ms = read + exchange,
    rate = (1000 * b) / ms,
    cost = (4 * g * 1e6) / (3600 * rate)
  const checks: [string, boolean, string][] = [
    [
      tr('Quality', 'Qualité'),
      bits >= 8,
      tr('The evaluation rules out INT4.', 'Le jeu d’évaluation exclut le format INT4.'),
    ],
    [
      tr('Conversations and history', 'Conversations et historique'),
      b >= 16 && t >= 4096,
      tr(
        'Meet the minimum workload before comparing performance.',
        'Reviens au minimum demandé avant de comparer les performances.',
      ),
    ],
    [
      tr('Capacity', 'Capacité'),
      memory <= 80,
      tr(
        'The model does not fit. Try a smaller format or split the data across more cards.',
        'Le modèle ne tient pas. Teste un format plus compact ou répartis les données sur plus de cartes.',
      ),
    ],
    [
      tr('Speed', 'Cadence'),
      ms <= 30,
      tr(
        'Compare the time saved on reads with the cost of communication between GPUs.',
        'Compare la baisse du temps de lecture au surcoût des échanges entre cartes.',
      ),
    ],
    [
      tr('Cost', 'Coût'),
      cost <= 4,
      tr(
        'Sharing cards across conversations can lower cost per token. Check cache size and latency.',
        'Augmenter le nombre de conversations peut amortir le prix des cartes. Vérifie le cache et le délai.',
      ),
    ],
  ]
  return { weights, cache, memory, read, exchange, ms, rate, cost, checks }
}

function Project({ progress: s, update, go }: Props) {
  const [report, setReport] = useState('')
  const [base, setBase] = useState<ReturnType<typeof estimate> | null>(null)
  const bits = s.pf ?? 16
  const values = controls.map((c, i) => s['pv' + i] ?? c[4])
  const [g, b, t] = values
  const run = estimate(bits, g, b, t)
  const valid = run.checks.every((check) => check[1])
  const fits = run.memory <= 80
  const changed = (patch: Progress) => {
    setReport('')
    update({ ...patch, project: false })
  }
  const parts: [string, number, string][] = [
    [tr('Weights', 'Poids'), run.weights / g, '#08736b'],
    [tr('KV cache', 'Cache KV'), run.cache / g, '#fa6535'],
    [tr('Reserve', 'Réserve'), 8, '#647993'],
  ]
  function verify() {
    if (!valid)
      return setReport(
        run.checks.find((check) => !check[1])?.[2] || tr('Review the constraints.', 'Revois les contraintes.'),
      )
    if (!s.journal?.trim())
      return setReport(
        tr(
          'The figures fit. Add your recommendation and a measurement that could change your mind.',
          'Les chiffres conviennent. Ajoute ta recommandation et une mesure qui pourrait la remettre en cause.',
        ),
      )
    update({ project: true })
    setReport('')
  }
  return (
    <>
      <Heading kicker={tr('Capstone', 'Projet fil rouge')} title={tr('Your AI service', 'Ton service d’IA')}>
        {tr(
          'The support team wants a reply assistant. Size the server, justify your choice and design a test that could change it.',
          'L’équipe support veut un assistant qui rédige des réponses. Dimensionne le serveur, justifie ta décision et propose un test qui pourrait te faire changer d’avis.',
        )}
      </Heading>
      <div className="desk-layout desk-brief">
        <section className="desk-scene">
          <ProjectScene />
        </section>
        <section className="desk-panel">
          <div className="desk-kicker">{tr('Requirements', 'Cahier des charges')}</div>
          <h2>
            {tr(
              'Serve a dense model with 70 billion parameters',
              'Servir un modèle dense de 70 milliards de paramètres',
            )}
          </h2>
          <div className="desk-targets">
            <div>
              <b>16</b>
              {tr('conversations or more', 'conversations au minimum')}
            </div>
            <div>
              <b>4 096</b>
              {tr('tokens per history or more', 'tokens au minimum par historique')}
            </div>
            <div>
              <b>30 ms</b>
              {tr('at most per token after the first', 'au plus par token après le premier')}
            </div>
            <div>
              <b>4 $</b>
              {tr('at most per million tokens', 'au plus par million de tokens')}
            </div>
          </div>
          <p>
            {tr(
              'Quality tests rule out INT4 weights. The scene shows FP8 at a fixed load. Use the controls below to explore other options.',
              'Les tests de qualité excluent les poids INT4. La scène explore le format FP8 à charge fixe. Le banc d’essai ci-dessous te laisse choisir tous les réglages.',
            )}
          </p>
        </section>
      </div>
      <section className="desk-panel desk-prep">
        <h2>{tr('Make a prediction', 'Fais une prévision')}</h2>
        {prep.map(([title, txt, key, prompt], i) => (
          <details key={key} className="desk-detail">
            <summary>
              {pad(i + 1)} · {title}
            </summary>
            <p>{txt}</p>
            <Field name={key} title={prompt} progress={s} update={changed} rows={3} />
          </details>
        ))}
      </section>
      <div className="desk-layout desk-bench">
        <section className="desk-panel">
          <h2>
            <Layers />
            {tr('Test bench', 'Banc d’essai')}
          </h2>
          <p className="desk-muted">
            {tr(
              'Prices and bandwidths are hypothetical. Compare two runs and change one variable at a time.',
              'Les débits et les prix sont fictifs. Compare deux essais en changeant une seule variable.',
            )}
          </p>
          <fieldset className="desk-choice">
            <legend>{tr('Weight format', 'Format des poids')}</legend>
            {([16, 8, 4] as const).map((x, i) => (
              <button key={x} aria-pressed={bits === x} onClick={() => changed({ pf: x })}>
                {['BF16', 'FP8', 'INT4'][i]}
              </button>
            ))}
          </fieldset>
          {controls.map(([name, min, max, step], i) => (
            <label key={name} className="desk-range">
              <span>
                {name}
                <output>{fmt(values[i])}</output>
              </span>
              <input
                type="range"
                aria-label={name}
                min={min}
                max={max}
                step={step}
                value={values[i]}
                onChange={(e) => changed({ ['pv' + i]: e.target.valueAsNumber })}
              />
              <small>
                {fmt(min)}
                <span>{fmt(max)}</span>
              </small>
            </label>
          ))}
          <div className="desk-inline">
            <button className="desk-btn desk-dark" onClick={() => setBase(base ? null : run)}>
              {base ? tr('Clear baseline', 'Retirer la référence') : tr('Keep this run', 'Garder cet essai')}
            </button>
            <button className="desk-link" onClick={() => changed({ pf: 16, pv0: 1, pv1: 16, pv2: 4096 })}>
              <RefreshCw size={16} />
              {tr('Reset', 'Réinitialiser')}
            </button>
          </div>
        </section>
        <section className="desk-panel">
          <div className="desk-inline desk-between">
            <h2>{tr('Memory per GPU', 'Mémoire par carte')}</h2>
            <strong className={fits ? 'desk-ok' : 'desk-fail'}>
              {fmt(run.memory)} {tr('/ 80 GB', '/ 80 Go')}
            </strong>
          </div>
          <div className="desk-meter" aria-hidden="true">
            {parts.map(([name, value, color]) => (
              <span
                key={name}
                style={{ width: (100 * value) / Math.max(run.memory, 80) + '%', backgroundColor: color }}
              />
            ))}
            {!fits && <i style={{ left: (80 / run.memory) * 100 + '%' }} />}
          </div>
          <div className="desk-key">
            {parts.map(([name, value, color]) => (
              <span key={name}>
                <i style={{ background: color }} />
                {name} {fmt(value)} {tr('GB', 'Go')}
              </span>
            ))}
          </div>
          <div className="desk-stats">
            {(['ms', 'rate', 'cost'] as const).map((k, i) => (
              <div key={k}>
                <strong>{fits ? fmt(run[k], i === 1 ? 0 : 2) : tr('N/A', 'N/D')}</strong>
                <span>{['ms / token', tr('tokens / s overall', 'tokens / s au total'), '$ / million'][i]}</span>
                {base && (
                  <small>
                    {tr('Base', 'Réf.')}{' '}
                    {base.memory <= 80 ? fmt(base[k], i === 1 ? 0 : 2) : tr('over capacity', 'hors capacité')}
                  </small>
                )}
              </div>
            ))}
          </div>
          {base && (
            <p className="desk-minor">
              {tr('Baseline memory ·', 'Mémoire de référence ·')} {fmt(base.memory)}{' '}
              {tr('GB per GPU', 'Go par carte')}
            </p>
          )}
          {!fits && (
            <p className="desk-fail">
              {tr('Over by', 'Dépassement de')} {fmt(run.memory - 80)}{' '}
              {tr('GB per GPU. The service cannot start.', 'Go par carte. Le service ne peut pas démarrer.')}
            </p>
          )}
          <div aria-live="polite">
            {run.checks.map(([title, passes, msg], i) => {
              const unknown = !fits && i >= 3
              return (
                <div key={title} className="desk-check">
                  <div className={unknown ? 'desk-muted' : passes ? 'desk-ok' : 'desk-fail'}>
                    {unknown ? <CircleHelp /> : passes ? <CircleCheck /> : <CircleX />}
                    <b>{title}</b>
                    <span>
                      {unknown
                        ? tr('Measure', 'À mesurer')
                        : passes
                          ? tr('Met', 'Atteint')
                          : tr('Review', 'À revoir')}
                    </span>
                  </div>
                  {!unknown && !passes && <p>{msg}</p>}
                </div>
              )
            })}
          </div>
          <details className="desk-detail">
            <summary>{tr('Reproduce the calculation', 'Refaire le calcul')}</summary>
            <p>
              {tr('Weights occupy 70 ×', 'Les poids prennent 70 ×')} {bits} ÷ 8 = {fmt(run.weights)}{' '}
              {tr('GB. Keys and values add 2 ×', 'Go. Les clés et valeurs ajoutent 2 ×')} {b} × {fmt(t)}{' '}
              {tr('× 80 × 8 × 128 × 2 bytes, or', '× 80 × 8 × 128 × 2 octets, soit')} {fmt(run.cache)}{' '}
              {tr('GB.', 'Go.')}
            </p>
            <p>
              {tr('With', 'Avec')} {g} {tr('GPU', 'carte')}
              {g > 1 ? 's' : ''}
              {tr(', reads take', ', la lecture prend')} {fmt(run.read)}{' '}
              {tr('ms and transfers add', 'ms et les échanges ajoutent')} {run.exchange}{' '}
              {tr('ms. For throughput, divide the', 'ms. Le débit divise les')} {b}{' '}
              {tr(
                'tokens in the batch by the step duration in seconds. For cost, multiply',
                'tokens du lot par la durée en secondes. Le million coûte',
              )}{' '}
              {4 * g}{' '}
              {tr(
                'USD per hour by the hours needed for one million tokens.',
                '$ par heure multipliés par les heures nécessaires pour générer un million de tokens.',
              )}
            </p>
            <p>
              {tr(
                'Assume continuous activity and perfect sharding. Omit prefill, writes, scale factors and compute time.',
                'On suppose une activité continue et un partage idéal. On ignore le premier passage, les écritures, les échelles et le temps de calcul.',
              )}
            </p>
          </details>
        </section>
      </div>
      <section className="desk-panel desk-prep">
        <h2>{tr('Defend your decision', 'Défends ta décision')}</h2>
        <Field
          name="journal"
          title={tr('Your recommendation', 'Ta recommandation')}
          placeholder={tr(
            'Configuration, main risk, measurement. What if context doubles?',
            'Configuration, risque principal, mesure à vérifier. Que se passe-t-il si le contexte double ?',
          )}
          progress={s}
          update={changed}
        />
        <div className="desk-inline">
          <button className="desk-btn desk-primary" onClick={verify}>
            <Check />
            {tr('Check configuration', 'Vérifier ma configuration')}
          </button>
          <button className="desk-link" onClick={() => go('carnet')}>
            {tr('Open notebook', 'Ouvrir le carnet')}
          </button>
        </div>
        <p role="status" className="desk-status">
          {s.project && valid
            ? tr(
                'This configuration passes the simulation. Compare your reasoning with the solution.',
                'Configuration validée dans cette simulation. Ton diagnostic reste à comparer au corrigé.',
              )
            : report}
        </p>
        <details className="desk-detail">
          <summary>{tr('Solution and its limits', 'Corrigé et limite de la solution')}</summary>
          <p>
            {tr(
              'With two FP8 GPUs, 16 conversations and 4,096 tokens per history, weights take 70 GB and cache takes 21.47 GB. Each card holds 53.74 GB including reserve.',
              'Avec deux GPU en FP8, 16 conversations et 4 096 tokens par historique, les poids occupent 70 Go et le cache 21,47 Go. Une carte garde 53,74 Go, réserve comprise.',
            )}
          </p>
          <p>
            {tr(
              'Reading 91.47 GB at 4,000 GB/s takes 22.87 ms. Add 4 ms for communication. Sixteen tokens every 26.87 ms gives about 595 tokens/s. At $8 per hour, that costs $3.73 per million tokens.',
              'La lecture de 91,47 Go à 4 000 Go/s dure 22,87 ms. Avec 4 ms d’échanges, le pas dure environ 26,87 ms. Les 16 tokens par pas donnent environ 595 tokens par seconde. À 8 $ par heure, le million revient à 3,73 $.',
            )}
          </p>
          <p>
            {tr(
              'Double the history. Memory still fits, yet latency reaches 32.24 ms and cost rises to $4.48 per million. Measure time to first token, the 95th percentile of later intervals, quality and cost per useful reply including idle time.',
              'Double l’historique. Le délai atteint 32,24 ms et le coût passe à 4,48 $ par million alors que la mémoire suffit encore. Sur des conversations réelles, mesure le délai avant le premier token, le 95ᵉ centile des intervalles suivants, la qualité et le coût par réponse utile, périodes creuses comprises.',
            )}
          </p>
        </details>
      </section>
    </>
  )
}

export function Desk(props: Props) {
  return (
    <div className="desk" key={props.view}>
      {props.view === 'revisions' ? (
        <Revision {...props} />
      ) : props.view === 'carnet' ? (
        <Journal {...props} />
      ) : props.view === 'projet' ? (
        <Project {...props} />
      ) : (
        <Case {...props} />
      )}
    </div>
  )
}

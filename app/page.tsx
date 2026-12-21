'use client'
import { tr, switchLanguage, english } from '@/lib/locale'
import { Trainer } from '@/components/Trainer'

import { useCallback, useEffect, useRef, useState } from 'react'
import { BookOpen, Box, CalendarClock, Map, NotebookPen, Search } from 'lucide-react'
import { Workspace, TensorLab } from '@/components/Workspace'
import { Guide, Curriculum, hasStudyHistory } from '@/components/Guide'
import { Desk, reliable } from '@/components/Desk'
import { byId, lessons, modules, done } from '@/lib/curriculum'
import type { Progress } from '@/lib/types'

const KEY = 'strates.cursus.fr.1'
const read = () =>
  reliable({ type: 'Strates-v1', progress: JSON.parse(localStorage.getItem(KEY) ?? '{}') }, modules, lessons)
const menu = [
  { route: 'parcours', label: tr('Course', 'Parcours'), Icon: Map },
  { route: 'cours', label: tr('My lesson', 'Ma leçon'), Icon: Box },
  { route: 'revisions', label: tr('Review', 'Révisions'), Icon: CalendarClock },
  { route: 'carnet', label: tr('Notebook', 'Carnet'), Icon: NotebookPen },
]

export default function App() {
  const [view, setView] = useState('cours/2-1')
  const [progress, setProgress] = useState<Progress>({})
  const state = useRef<Progress>({})
  const [modal, open] = useState('')
  const [ready, setReady] = useState(false)
  const [error, setError] = useState(false)
  const buffered = useRef(false)
  const restore = useCallback((value: Progress) => {
    state.current = value
    setProgress(value)
    try {
      localStorage.setItem(KEY, JSON.stringify(value))
      buffered.current = false
      setError(false)
    } catch {
      buffered.current = true
      setError(true)
    }
  }, [])
  const update = useCallback(
    (patch: Progress) => {
      if (!buffered.current) {
        try {
          restore({ ...read(), ...patch })
          return
        } catch {
          buffered.current = true
          setError(true)
        }
      }
      state.current = { ...state.current, ...patch }
      setProgress(state.current)
    },
    [restore],
  )
  const go = useCallback((to: string) => {
    open('')
    if (location.hash.slice(1) !== to) location.hash = to
    else window.scrollTo(0, 0)
  }, [])
  useEffect(() => {
    document.documentElement.lang = tr('en', 'fr')
    document.title = tr('Strates · AI systems lab', 'Strates · Laboratoire d’IA')
    function sync(e?: StorageEvent) {
      if (buffered.current || (e && e.key !== KEY)) return
      try {
        state.current = read()
        setProgress(state.current)
      } catch {
        buffered.current = true
        setError(true)
      }
    }
    sync()
    window.addEventListener('storage', sync)
    // Preserve lesson deep links. A first visit has no activity to resume.
    if (!location.hash)
      history.replaceState(null, '', hasStudyHistory(state.current) ? '#cours/' + state.current.last : '#parcours')
    function navigate() {
      const hash = location.hash.slice(1)
      const valid = /^(carnet|revisions|projet|tenseur|trainer|parcours|cas\/(?:[1-9]|1[0-2]))$/.test(hash)
      const id = byId(hash.startsWith('cours/') ? hash.split('/')[1] : state.current.last).id
      if (!valid && state.current.last !== id) update({ last: id })
      open('')
      setView(valid ? hash : 'cours/' + id)
      window.scrollTo(0, 0)
    }
    function key(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (!document.querySelector('.scene.large,dialog[open]')) open('search')
      }
    }
    navigate()
    setReady(true)
    window.addEventListener('hashchange', navigate)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('storage', sync)
      window.removeEventListener('hashchange', navigate)
      window.removeEventListener('keydown', key)
    }
  }, [update])
  if (!ready)
    return (
      <div className="opening" aria-busy="true">
        <img src="/favicon.svg" alt="Strates" />
      </div>
    )
  const atelier = view.startsWith('cours/')
  const l = byId(atelier ? view.split('/')[1] : hasStudyHistory(progress) ? progress.last : lessons[0].id)
  const due = lessons.filter(
    (v) => done(v, progress) && progress['due' + v.id] && progress['due' + v.id] <= Date.now(),
  ).length
  const current =
    atelier || view === 'tenseur'
      ? 'cours'
      : view.startsWith('cas/') || view === 'projet' || view === 'trainer'
        ? 'parcours'
        : view
  return (
    <>
      {!atelier && (
        <header className="topNav">
          <div className="shell">
            <button
              className="brand"
              onClick={() => go('parcours')}
              aria-label={tr('Strates, course', 'Strates, parcours')}
            >
              <img alt="" src="/favicon.svg" />
              Strates
            </button>
            <nav aria-label={tr('Main navigation', 'Navigation principale')}>
              {menu.map(({ route, label, Icon }) => (
                <button
                  key={route}
                  aria-current={route === current ? 'page' : undefined}
                  onClick={() => go(route === 'cours' ? 'cours/' + l.id : route)}
                >
                  <Icon />
                  {label}
                  {route === 'revisions' && !!due && <sup>{due}</sup>}
                </button>
              ))}
            </nav>
            <div className="rightNav">
              <button onClick={() => open('lexique')}>
                <BookOpen />
                {tr('Glossary', 'Lexique')}
              </button>
              <button
                className="locale"
                lang={english ? 'fr' : 'en'}
                onClick={switchLanguage}
                aria-label={tr('Passer en français', 'Switch to English')}
                title={tr('Français', 'English')}
              >
                {tr('FR', 'EN')}
              </button>
              <button
                className="find"
                onClick={() => open('search')}
                title={tr('Search', 'Rechercher')}
                aria-label={tr('Search', 'Rechercher')}
              >
                <Search />
                <span>{tr('Search', 'Rechercher')}</span>
                <kbd>⌘ K</kbd>
              </button>
            </div>
          </div>
        </header>
      )}
      <main className={atelier ? 'lessonPage' : 'shell'}>
        {error && (
          <p role="alert" className="callout">
            {tr(
              'Storage unavailable. Export your notebook before you close this page.',
              'Stockage indisponible. Exporte ton carnet avant de fermer cette page.',
            )}
          </p>
        )}
        {atelier ? (
          <Workspace key={view} progress={progress} go={go} update={update} open={open} lesson={l} />
        ) : view === 'trainer' ? (
          <Trainer go={go} />
        ) : view === 'tenseur' ? (
          <TensorLab go={go} lesson={l} />
        ) : view === 'parcours' ? (
          <Curriculum lesson={l} progress={progress} go={go} />
        ) : (
          <Desk
            key={view}
            view={view}
            modules={modules}
            lessons={lessons}
            go={go}
            progress={progress}
            update={update}
            restore={restore}
          />
        )}
      </main>
      {modal && (
        <Guide
          key={modal}
          kind={modal}
          close={() => open('')}
          lesson={l}
          go={go}
          progress={progress}
          update={update}
        />
      )}
    </>
  )
}

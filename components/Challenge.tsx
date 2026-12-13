'use client'
import { tr, english, normalizeNumber } from '@/lib/locale'
import { GET } from '@/app/api/defis/route'

import { useEffect, useRef, useState, type FormEvent } from 'react'

type Problem = {
  question: string
  unit: string
  answer: number
  hint: string
  solution: string
}

function parseAnswer(text: string) {
  const normalized = normalizeNumber(text).replace(/[\u00a0\u202f]/g, ' ')
  if (!/^(?:\d+|\d{1,3}(?: \d{3})+)(?:[.,]\d+)?$/.test(normalized)) return NaN
  return Number(normalized.replaceAll(' ', '').replace(',', '.'))
}

export function Challenge({ moduleNumber }: { moduleNumber: number }) {
  const [problem, setProblem] = useState<Problem | null>(null)
  const [attempt, setAttempt] = useState('')
  const [round, setRound] = useState(0)
  const [status, setStatus] = useState<
    'loading' | 'failed' | 'ready' | 'invalid' | 'hint' | 'solved' | 'revealed'
  >('loading')
  const previous = useRef('')

  useEffect(() => {
    const controller = new AbortController()
    let mounted = true
    const timer = window.setTimeout(() => controller.abort(), 9000)
    setStatus('loading')
    setProblem(null)
    setAttempt('')
    async function load() {
      const url = new URL('/api/defis', window.location.origin)
      url.searchParams.set('module', String(moduleNumber))
      url.searchParams.set('lang', english ? 'en' : 'fr')
      const response = GET(new Request(url, { signal: controller.signal }))
      if (!response.ok) throw new Error()
      const data: Problem = await response.json()
      if (!data.question || !Number.isFinite(data.answer) || !data.unit || !data.hint || !data.solution)
        throw new Error()
      return data
    }
    async function start() {
      try {
        let data = await load()
        if (mounted && previous.current === data.question) data = await load()
        if (!mounted) return
        previous.current = data.question
        setProblem(data)
        setStatus('ready')
      } catch {
        if (mounted) setStatus('failed')
      } finally {
        window.clearTimeout(timer)
      }
    }
    void start()
    return () => {
      mounted = false
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [moduleNumber, round])

  function check(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!problem) return
    const n = parseAnswer(attempt)
    setStatus(!Number.isFinite(n) ? 'invalid' : n === problem.answer ? 'solved' : 'hint')
  }

  const done = status === 'solved' || status === 'revealed'
  const next = () => setRound((value) => value + 1)
  return (
    <section style={{ display: 'grid', gap: 16, color: 'var(--ink, #142539)' }}>
      {status === 'loading' && <p role="status">{tr('Preparing your challenge…', 'Préparation du défi…')}</p>}
      {status === 'failed' && (
        <div className="callout" role="alert">
          <p>
            {tr(
              'Could not load this challenge. Check your connection and try again.',
              'Impossible de charger le défi. Vérifie ta connexion et réessaie.',
            )}
          </p>
          <button type="button" className="textBtn" onClick={next}>
            {tr('Try again', 'Réessayer')}
          </button>
        </div>
      )}
      {problem && (
        <>
          <p style={{ margin: 0, lineHeight: 1.55 }}>{problem.question}</p>
          {!done && (
            <form onSubmit={check} style={{ display: 'grid', gap: 14 }}>
              <label style={{ display: 'grid', gap: 6 }}>
                <span>
                  {tr('Your answer in', 'Ta réponse en')} {problem.unit}
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={attempt}
                  aria-invalid={status === 'invalid' || status === 'hint'}
                  onChange={(event) => {
                    setAttempt(event.target.value)
                    if (status === 'invalid') setStatus('ready')
                  }}
                  placeholder={tr('Number only, with a decimal point or comma', 'Nombre seul, virgule ou point')}
                  style={{
                    padding: '11px 12px',
                    font: 'inherit',
                    border: '1px solid #94a4b1',
                    borderRadius: 9,
                    width: '100%',
                  }}
                />
              </label>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <button className="btn" type="submit">
                  {tr('Check', 'Vérifier')}
                </button>
                <button className="textBtn" type="button" onClick={() => setStatus('revealed')}>
                  {tr('Show solution', 'Voir le corrigé')}
                </button>
              </div>
            </form>
          )}
          <div aria-live="polite">
            {status === 'invalid' && (
              <span style={{ color: '#bb3e17' }}>
                {tr('Enter a number, such as 12 or 2.5.', 'Entre un nombre seul, par exemple 12 ou 2,5.')}
              </span>
            )}
            {status === 'hint' && (
              <div className="callout">
                <strong>{tr('Try again.', 'Essaie encore.')} </strong>
                {problem.hint}
              </div>
            )}
            {done && (
              <div className="callout">
                <strong>
                  {status === 'solved' ? tr('Correct answer', 'Réponse correcte') : tr('Solution', 'Corrigé')} ·{' '}
                  {problem.answer.toLocaleString(tr('en-US', 'fr-FR'))} {problem.unit}
                </strong>
                <p>{problem.solution}</p>
              </div>
            )}
          </div>
          <button
            type="button"
            className={done ? 'btn' : 'textBtn'}
            onClick={next}
            style={{ justifySelf: 'start' }}
          >
            {tr('New challenge', 'Nouveau défi')}
          </button>
        </>
      )}
    </section>
  )
}

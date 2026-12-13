'use client'
import { tr, english, normalizeNumber } from '@/lib/locale'
import { Prediction } from './Paths'
import { GuidedReading } from './Readings'

import { useId, useRef, useState } from 'react'
import type { ReactNode, PointerEvent } from 'react'
import {
  BookOpen,
  Check,
  CircleCheck,
  ExternalLink,
  Lightbulb,
  NotebookPen,
  Pin,
  Plus,
  RotateCcw,
  Shuffle,
  X,
  EyeOff,
} from 'lucide-react'
import type { Lesson, Progress } from '@/lib/types'
import './strates-study.css'

type Save = { progress: Progress; update: (patch: Progress) => void }
type Data = Save & { lesson: Lesson; edit: (v: number[]) => void }
type Activity = Data & { advance: () => void }
type Props = Activity & { tab: 'course' | 'measure' | 'practice'; next: () => void; pauseScene: () => void }
type Control = Lesson['lab']['controls'][number]

function fmt(n: number, short = false) {
  const x = Math.abs(n)
  if (short)
    return n.toLocaleString(tr('en-US', 'fr-FR'), {
      notation: x >= 10000 ? 'compact' : 'standard',
      maximumSignificantDigits: 3,
    })
  return n.toLocaleString(
    tr('en-US', 'fr-FR'),
    x > 1e9 || (x > 0 && x < 1e-5)
      ? { notation: 'scientific', maximumSignificantDigits: 5 }
      : { maximumFractionDigits: x < 1 ? 6 : 3 },
  )
}

function parseNumber(s: string) {
  const v = normalizeNumber(s).replace(/\s/g, '').replace(',', '.').replace('−', '-')
  return /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(v) ? Number(v) : NaN
}

function Text({ value }: { value: string }) {
  if (value.startsWith('```'))
    return (
      <pre>
        {value
          .replace(/^```[^\n]*\n?/, '')
          .replace(/```$/, '')
          .trim()}
      </pre>
    )
  return (
    <span className="study-text">
      {value.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part))}
    </span>
  )
}

function Fold({ label, icon, children }: { label: string; icon?: ReactNode; children: ReactNode }) {
  return (
    <details className="study-fold">
      <summary>
        {icon}
        {label}
        <Plus className="study-plus" size={17} aria-hidden />
      </summary>
      <div>{children}</div>
    </details>
  )
}

function Note({
  name,
  label,
  placeholder,
  progress,
  update,
}: Save & { name: string; label: string; placeholder: string }) {
  return (
    <label className="study-note">
      {label}
      <textarea
        rows={3}
        placeholder={placeholder}
        value={progress[name] ?? ''}
        onChange={(e) => update({ [name]: e.currentTarget.value })}
      />
    </label>
  )
}

function Reading({ lesson: l, progress, update, advance }: Activity) {
  const addr = 'read' + l.id
  const steps = [...l.sections, l.example]
  const index = Number.isInteger(progress[addr]) && steps[progress[addr]] ? (progress[addr] as number) : 0
  const [title, ...body] = steps[index]
  const last = index === steps.length - 1
  const heading = useRef<HTMLHeadingElement>(null)
  function select(i: number) {
    update({ [addr]: i })
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true })
      heading.current?.scrollIntoView({ block: 'nearest' })
    })
  }
  return (
    <>
      <p className="study-prompt">
        <Text value={l.lead} />
      </p>
      <Prediction lesson={l} />
      <nav className="study-track" aria-label={tr('Lesson sections', 'Parties de la leçon')}>
        {steps.map(([name], i) => (
          <button
            key={i}
            type="button"
            aria-label={name}
            title={name}
            aria-current={i === index ? 'step' : undefined}
            onClick={() => select(i)}
          >
            {i === steps.length - 1 ? tr('Example', 'Exemple') : String(i + 1).padStart(2, '0')}
          </button>
        ))}
      </nav>
      <h3 ref={heading} tabIndex={-1}>
        {title}
      </h3>
      {body.map((p, i) => (
        <div className="study-para" key={i}>
          <Text value={p} />
        </div>
      ))}
      {last && (
        <aside className="study-warning">
          <strong>
            <Lightbulb size={17} aria-hidden /> {tr('Common mistake', 'Le piège à éviter')}
          </strong>
          <Text value={l.trap} />
        </aside>
      )}
      <div className="study-actions">
        {index > 0 && (
          <button className="study-quiet" onClick={() => select(index - 1)}>
            {tr('Back', 'Retour')}
          </button>
        )}
        {last ? (
          <button className="study-main" onClick={advance}>
            {tr('Go to Measure', 'Passer aux mesures')}
          </button>
        ) : (
          <button className="study-main" onClick={() => select(index + 1)}>
            {index === steps.length - 2 ? tr('See example', 'Voir l’exemple') : tr('Continue', 'Continuer')}
          </button>
        )}
      </div>
      <Fold label={tr('My notes', 'Mes notes')} icon={<NotebookPen size={17} />}>
        <Note
          label={tr('Key takeaway', 'À retenir')}
          name={'note' + l.id}
          placeholder={tr('In my own words…', 'Avec mes mots…')}
          progress={progress}
          update={update}
        />
      </Fold>
      <Fold label={tr('Lesson terms', 'Mots de la leçon')} icon={<BookOpen size={17} />}>
        <dl>
          {l.terms.map(([word, definition]) => (
            <div key={word}>
              <dt>{word}</dt>
              <dd>
                <Text value={definition} />
              </dd>
            </div>
          ))}
        </dl>
      </Fold>
      <GuidedReading lesson={l} />
      <Fold label={tr('Sources and reading', 'Sources et lectures')} icon={<ExternalLink size={16} />}>
        {l.refs.map(([name, url]) => (
          <a key={url} target="_blank" rel="noopener noreferrer" href={url}>
            {name}
          </a>
        ))}
      </Fold>
    </>
  )
}

function snap(control: Control, n: number) {
  const [, , min, max, step, initial] = control
  return Number.isFinite(n) && n >= min && n <= max
    ? Number((min + Math.round((n - min) / step) * step).toFixed(8))
    : initial
}

function Knob({ control, value, change }: { control: Control; value: number; change: (n: number) => void }) {
  const uid = useId()
  const [name, unit, min, max, step] = control
  const [draft, setDraft] = useState<string | null>(null)
  const [error, setError] = useState(false)
  function commit(s: string) {
    const n = parseNumber(s)
    const valid = Number.isFinite(n) && n >= min && n <= max && Math.abs(snap(control, n) - n) < 1e-7
    if (valid) change(snap(control, n))
    setError(!valid)
    setDraft(null)
  }
  return (
    <div className="study-knob">
      <div>
        <label htmlFor={uid}>{name}</label>
        <input
          type="text"
          aria-label={tr('Exact value of ', 'Valeur exacte de ') + name}
          inputMode="decimal"
          value={draft ?? String(value).replace('.', english ? '.' : ',')}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={(e) => {
            if (draft !== null) commit(e.target.value)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
            if (e.key === 'Escape') {
              setDraft(null)
              setError(false)
            }
          }}
        />
        {unit && <span>{unit}</span>}
      </div>
      <input
        id={uid}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={fmt(value) + ' ' + unit}
        onChange={(e) => {
          setError(false)
          setDraft(null)
          change(e.currentTarget.valueAsNumber)
        }}
      />
      {error && (
        <span className="study-error" role="alert">
          {tr('Between', 'Entre')} {fmt(min)} {tr('and', 'et')} {fmt(max)}
          {tr(', in steps of', ', par pas de')} {fmt(step)}.
        </span>
      )}
    </div>
  )
}

function Plot({
  lab,
  values,
  change,
}: {
  lab: Lesson['lab']
  values: number[]
  change: (j: number, n: number) => void
}) {
  const [axis, setAxis] = useState(0)
  const [metric, setMetric] = useState(0)
  const [name, unit, min, max, step] = lab.controls[axis]
  const [result, resultUnit] = lab.metrics[metric]
  const count = Math.round((max - min) / step)
  const series = Array.from({ length: count + 1 }, (_, i) => {
    const v = values.slice()
    v[axis] = Number((min + i * step).toFixed(8))
    return lab.calc(...v)[metric]
  })
  const bottom = Math.min(0, ...series)
  const top = Math.max(0, ...series) || (bottom === 0 ? 1 : 0)
  const x = (i: number) => 58 + (i / count) * 258
  const y = (v: number) => 136 - ((v - bottom) / (top - bottom)) * 121
  const at = Math.round((values[axis] - min) / step)
  const ticks = Math.min(3, count)
  function scrub(e: PointerEvent<SVGSVGElement>) {
    const board = e.currentTarget
    const bounds = board.getBoundingClientRect()
    const fraction = (((e.clientX - bounds.left) * 346) / bounds.width - 58) / 258
    change(axis, Number((min + Math.round(Math.max(0, Math.min(1, fraction)) * count) * step).toFixed(8)))
  }
  return (
    <figure className="study-plot">
      <select
        aria-label={tr('Displayed result', 'Résultat représenté')}
        value={metric}
        onChange={(e) => setMetric(+e.currentTarget.value)}
      >
        {lab.metrics.map(([m, u], j) => (
          <option key={j} value={j}>
            {m}
            {u ? ' (' + u + ')' : ''}
          </option>
        ))}
      </select>
      <svg
        viewBox="0 0 346 166"
        role="img"
        aria-label={
          result +
          tr(' by ', ' selon ') +
          name +
          '. ' +
          fmt(series[at]) +
          ' ' +
          resultUnit +
          tr(' for ', ' pour ') +
          fmt(values[axis]) +
          ' ' +
          unit
        }
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          scrub(e)
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) scrub(e)
        }}
      >
        {[bottom, (top + bottom) / 2, top].map((v, i) => (
          <g key={i}>
            <text x="51" y={y(v) + 4} textAnchor="end">
              {fmt(v, true)}
            </text>
            <path d={'M58 ' + y(v) + ' h258'} stroke="#cbd9df" strokeDasharray="3 4" />
          </g>
        ))}
        <path d={'M58 ' + y(0) + ' h258'} stroke="#a6b8c4" />
        {count <= 14 ? (
          series.map((n, j) => (
            <g key={j}>
              <path d={'M' + x(j) + ' ' + y(0) + ' V' + y(n)} stroke="#92c8c1" strokeWidth="7" />
              <circle cx={x(j)} cy={y(n)} r="3" fill="#08736b" />
            </g>
          ))
        ) : (
          <polyline
            points={series.map((n, i) => x(i) + ',' + y(n)).join(' ')}
            stroke="#08736b"
            strokeWidth="2.4"
            strokeLinejoin="round"
            fill="none"
          />
        )}
        <path d={'M' + x(at) + ' ' + y(series[at]) + ' V136'} stroke="#bb3e17" strokeDasharray="3 3" />
        <circle cx={x(at)} cy={y(series[at])} r="5.5" fill="#fa6535" stroke="white" strokeWidth="2" />
        {Array.from({ length: ticks + 1 }, (_, i) => {
          const j = Math.round((i * count) / ticks)
          return (
            <text key={j} x={x(j)} y="157" textAnchor="middle">
              {fmt(min + step * j, true)}
            </text>
          )
        })}
      </svg>
      <figcaption>
        {tr('By', 'Selon')}{' '}
        <select
          aria-label={tr('Horizontal axis parameter', 'Paramètre sur l’axe horizontal')}
          value={axis}
          onChange={(e) => setAxis(+e.currentTarget.value)}
        >
          {lab.controls.map(([c, u], j) => (
            <option key={j} value={j}>
              {c}
              {u ? ' (' + u + ')' : ''}
            </option>
          ))}
        </select>
      </figcaption>
      <span className="study-small">
        {tr('Drag on the chart to adjust this setting.', 'Glisse sur le graphique pour modifier ce réglage.')}
      </span>
    </figure>
  )
}

function Sample({ p }: { p: number }) {
  const [coins, setCoins] = useState<boolean[]>([])
  return (
    <div className="study-sample">
      <button
        className="study-quiet"
        onClick={() => setCoins(Array.from({ length: 20 }, () => Math.random() * 100 < p))}
      >
        <Shuffle size={16} /> {tr('Sample 20 tokens', 'Tirer 20 tokens')}
      </button>
      {coins.length > 0 && (
        <div aria-live="polite">
          <div>
            {coins.map((blue, i) => (
              <i key={i} style={{ background: blue ? '#3377bc' : '#a0a9b4' }} />
            ))}
          </div>
          {coins.filter(Boolean).length} {tr('blue tokens in 20 draws', 'bleus sur 20 tirages')}
        </div>
      )}
    </div>
  )
}

function Matrix({
  sample = [2, 1, 0, 3, 3, 1, 2, -1, 0],
  edit,
}: {
  sample?: number[]
  edit: (v: number[]) => void
}) {
  const cells = sample.slice(0, 8),
    selected = sample[8]
  const setSelected = (v: number) => edit([...cells, v])
  const pair = (i: number) => {
    const r = Math.floor(i / 2) * 2,
      c = 4 + (i % 2)
    return [cells[r], cells[c], cells[r + 1], cells[c + 2]]
  }
  const result = (i: number) => {
    const [a, b, c, d] = pair(i)
    return a * b + c * d
  }
  const [a, b, c, d] = pair(selected)
  return (
    <div className="study-matrix">
      <strong>{tr('A two-row example', 'Un exemple à deux lignes')}</strong>
      <p className="study-small">
        {tr(
          'Change X and W. Select a cell in Y to see its calculation.',
          'Change les valeurs dans X et W. Choisis une case de Y pour voir son calcul.',
        )}
      </p>
      <div>
        {['X', 'W', 'Y'].map((m, k) => (
          <div key={m}>
            <span>{m}</span>
            {[0, 1, 2, 3].map((i) => {
              const title =
                m +
                tr(', row ', ', ligne ') +
                (1 + Math.floor(i / 2)) +
                tr(', column ', ', colonne ') +
                (1 + (i % 2))
              const j = 4 * k + i
              return k === 2 ? (
                <button
                  key={i}
                  aria-label={title + ', ' + result(i)}
                  aria-pressed={selected === i}
                  onClick={() => setSelected(i)}
                >
                  {result(i)}
                </button>
              ) : (
                <select
                  key={i}
                  aria-label={title}
                  value={cells[j]}
                  className={
                    (k ? i % 2 === selected % 2 : Math.floor(i / 2) === Math.floor(selected / 2))
                      ? 'study-active'
                      : ''
                  }
                  onChange={(e) => {
                    const index = k ? selected - (selected % 2) + (i % 2) : i - (i % 2) + (selected % 2)
                    edit([...cells.map((v, n) => (j === n ? +e.target.value : v)), index])
                  }}
                >
                  {[-3, -2, -1, 0, 1, 2, 3, 4].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              )
            })}
          </div>
        ))}
      </div>
      <output>
        {a} × ({b}) + {c} × ({d}) = {result(selected)}
      </output>
    </div>
  )
}

function Measures({ lesson: { lab, id }, progress, update, edit, advance }: Activity) {
  const config = (prefix: string) => lab.controls.map((c, i) => snap(c, progress[prefix + id + '-' + i]))
  const values = config('v')
  const results = lab.calc(...values)
  const pinned = Boolean(progress['ref' + id])
  const old = config('refVal')
  const previous = lab.calc(...old)
  function change(j: number, n: number) {
    if (id === '1-1') edit([n])
    else update({ ['v' + id + '-' + j]: n })
  }
  function saveTrial(pin: boolean) {
    const patch: Progress = pin ? { ['ref' + id]: true } : {}
    lab.controls.forEach((c, j) => {
      patch[(pin ? 'refVal' : 'v') + id + '-' + j] = pin ? values[j] : c[5]
    })
    update(patch)
    if (!pin && id === '1-1') edit([lab.controls[0][5]])
  }
  return (
    <>
      {id === '2-3' && <Matrix sample={progress.matrix} edit={edit} />}
      <h3>{lab.title}</h3>
      <p>
        <Text value={lab.task} />
      </p>
      <Fold label={tr('My prediction', 'Ma prédiction')} icon={<NotebookPen size={17} />}>
        <Note
          label={tr('Before testing', 'Avant de tester')}
          name={'prediction' + id}
          placeholder={tr('I predict that… because…', 'Je prévois que… parce que…')}
          progress={progress}
          update={update}
        />
      </Fold>
      <div className="study-spread">
        <strong>{tr('Settings', 'Réglages')}</strong>
        <button className="study-link" onClick={() => saveTrial(false)}>
          <RotateCcw size={14} /> {tr('Reset', 'Réinitialiser')}
        </button>
      </div>
      {id === '1-1' && (
        <div className="study-bits">
          {[128, 64, 32, 16, 8, 4, 2, 1].map((b) => (
            <button
              key={b}
              aria-pressed={!!(values[0] & b)}
              aria-label={tr('Bit value ', 'Bit de valeur ') + b}
              onClick={() => change(0, values[0] ^ b)}
            >
              <small>{b}</small>
              {values[0] & b ? 1 : 0}
            </button>
          ))}
        </div>
      )}
      {lab.controls.map((c, i) => (
        <Knob key={i} control={c} value={values[i]} change={(v) => change(i, v)} />
      ))}
      {id === '1-4' && <Sample key={String(results[0])} p={results[0]} />}
      <div className="study-readings" aria-live="polite">
        {lab.metrics.map(([name, unit], i) => {
          const diff = results[i] - previous[i]
          return (
            <div key={name}>
              <span>{name}</span>
              <strong>
                {fmt(results[i])} <small>{unit}</small>
              </strong>
              {pinned && (
                <small>
                  {tr('Difference', 'Écart')} {diff > 0 ? '+' : ''}
                  {fmt(diff)} {unit === '%' ? tr('points', 'points') : unit}
                </small>
              )}
            </div>
          )
        })}
      </div>
      <Plot lab={lab} values={values} change={change} />
      <p>
        <Text value={lab.explain(...values)} />
      </p>
      {pinned && (
        <div className="study-reference">
          <strong>{tr('Baseline', 'Essai témoin')}</strong>
          <p>{lab.controls.map(([n, u], j) => n + ' ' + fmt(old[j]) + (u ? ' ' + u : '')).join(' · ')}</p>
          {lab.metrics.map(([n, u], j) => (
            <div key={j}>
              <span>{n}</span>
              <b>
                {fmt(previous[j])} {u}
              </b>
            </div>
          ))}
        </div>
      )}
      <div className="study-actions">
        <button className="study-quiet" onClick={() => saveTrial(true)}>
          <Pin size={15} />
          {pinned ? tr('Replace baseline', 'Remplacer le témoin') : tr('Keep this run', 'Garder cet essai')}
        </button>
        {pinned && (
          <button className="study-link" onClick={() => update({ ['ref' + id]: false })}>
            {tr('Remove', 'Retirer')}
          </button>
        )}
      </div>

      <Note
        label={tr('My observations', 'Mes observations')}
        name={'obs' + id}
        placeholder={tr('What changed and why…', 'Ce qui a changé et pourquoi…')}
        progress={progress}
        update={update}
      />
      <Fold label={tr('Compare with solution', 'Comparer avec le corrigé')} icon={<CircleCheck size={17} />}>
        <Text value={lab.answer} />
      </Fold>
      <div className="study-actions">
        <button className="study-main" onClick={advance}>
          {tr('Go to Practice', 'Passer aux exercices')}
        </button>
      </div>
    </>
  )
}

function Question({ lesson, i, progress, update }: Data & { i: number }) {
  const [prompt, expected, unit, hint, correction] = lesson.quiz[i]
  const ans = 'ans' + lesson.id + i,
    ok = 'ok' + lesson.id + i
  const answer: string = progress[ans] ?? ''
  const [message, setMessage] = useState('')
  const pass = !!progress[ok]
  function check() {
    const n = parseNumber(answer)
    const tolerance = Number.isInteger(expected) ? 0 : Math.abs(expected) * 0.01000001
    if (!Number.isFinite(n))
      setMessage(
        tr('Enter a number without its unit, such as 2.5.', 'Écris un nombre sans son unité, par exemple 2,5.'),
      )
    else if (Math.abs(n - expected) > tolerance)
      setMessage(
        n < expected
          ? tr('Your result is too low.', 'Ton résultat est trop bas.')
          : tr('Your result is too high.', 'Ton résultat est trop élevé.'),
      )
    else {
      setMessage('')
      update({ [ok]: true })
    }
  }
  return (
    <form
      className="study-task"
      onSubmit={(e) => {
        e.preventDefault()
        check()
      }}
    >
      <strong className="study-eyebrow">
        {tr('Problem', 'Problème')} {i + 1}
        {pass && <Check size={16} />}
      </strong>
      <p>
        <Text value={prompt} />
      </p>
      <div className="study-entry">
        <label>
          <input
            autoComplete="off"
            inputMode={expected < 0 ? 'text' : 'decimal'}
            placeholder={tr('Result', 'Résultat')}
            value={answer}
            aria-label={tr('Answer to problem ', 'Réponse au problème ') + (i + 1) + ' ' + unit}
            onChange={(e) => {
              setMessage('')
              update({ [ans]: e.currentTarget.value, [ok]: false })
            }}
          />
          {unit && <span>{unit}</span>}
        </label>
        <button type="submit" className="study-main">
          {tr('Check', 'Vérifier')}
        </button>
      </div>
      <div aria-live="polite">
        {pass ? (
          <p className="study-success">
            <strong>{tr('Correct.', 'Juste.')} </strong>
            <Text value={correction} />
          </p>
        ) : (
          message && (
            <p className="study-error">
              {message} <Text value={hint} />
            </p>
          )
        )}
      </div>
      {!pass && (
        <>
          <Fold label={tr('Hint', 'Un indice')}>
            <Text value={hint} />
          </Fold>
          <Fold label={tr('Show solution', 'Voir la correction')}>
            <strong>
              {fmt(expected)} {unit}
            </strong>
            <p>
              <Text value={correction} />
            </p>
          </Fold>
        </>
      )}
    </form>
  )
}

function Practice({
  lesson: l,
  progress,
  update,
  next,
  edit,
  pauseScene,
}: Data & Pick<Props, 'next' | 'pauseScene'>) {
  const recall = useRef<HTMLDialogElement>(null)
  const question = (
    <>
      <p>
        <Text value={l.recall[0]} />
      </p>
      <Note
        label={tr('My explanation', 'Mon explication')}
        name={'recall' + l.id}
        progress={progress}
        update={update}
        placeholder={tr('Answer here or aloud, then compare.', 'Réponds ici ou à voix haute, puis compare.')}
      />
      <Fold label={tr('Compare answers', 'Comparer avec la réponse')}>
        <Text value={l.recall[1]} />
      </Fold>
    </>
  )
  function recallAlone() {
    const dialog = recall.current
    if (!dialog) return
    pauseScene()
    dialog.querySelector('details')?.removeAttribute('open')
    dialog.showModal()
    dialog.scrollTop = 0
  }
  const correct = l.quiz.filter((_, j) => progress['ok' + l.id + j]).length
  const ready = correct === l.quiz.length
  const done = ready && progress['done' + l.id]
  function finish() {
    const due = new Date()
    due.setDate(due.getDate() + 1)
    due.setHours(0, 0, 0, 0)
    update({ ['done' + l.id]: true, ['due' + l.id]: due.getTime(), ['level' + l.id]: 0 })
  }
  return (
    <>
      <div className="study-spread">
        <h3>{tr('Your turn to calculate', 'À toi de calculer')}</h3>
        <strong>
          {correct} / {l.quiz.length}
        </strong>
      </div>
      <button className="study-quiet recallButton" onClick={recallAlone}>
        <EyeOff size={16} />
        {tr('Recall without hints', 'Expliquer sans aide')}
      </button>
      <dialog ref={recall} className="recallDialog" aria-label={tr('Recall without hints', 'Expliquer sans aide')}>
        <div className="modalTop row between">
          <h2>{tr('Explain from memory', 'Explique de mémoire')}</h2>
          <button onClick={() => recall.current?.close()} aria-label={tr('Close', 'Fermer')}>
            <X size={20} />
          </button>
        </div>
        <div className="modalContent">
          {question}
          <button className="study-main" onClick={() => recall.current?.close()}>
            {tr('Back to practice', 'Retour aux exercices')}
          </button>
        </div>
      </dialog>
      <p className="study-small">
        {tr(
          'Use exact integers. Other results allow a 1% difference.',
          'Donne les entiers exacts. Pour les autres résultats, 1 % d’écart est accepté.',
        )}
      </p>
      {l.quiz.map((_, i) => (
        <Question edit={edit} key={i} lesson={l} i={i} progress={progress} update={update} />
      ))}
      <Note
        label={tr('My calculations', 'Mes calculs')}
        name={'work' + l.id}
        progress={progress}
        update={update}
        placeholder={tr('My assumptions, units and calculation…', 'Mes hypothèses, mes unités et mon calcul…')}
      />
      <h3>{tr('Explain from memory', 'Explique de mémoire')}</h3>
      {question}
      {!ready ? (
        <p className="study-small">
          {tr('Solve every problem to complete this lesson.', 'Réussis tous les calculs pour valider la leçon.')}
        </p>
      ) : done ? (
        <p className="study-success" role="status">
          <CircleCheck size={18} />{' '}
          {tr(
            'Lesson complete. Find the question in Review.',
            'Leçon validée. Retrouve la question dans Révisions.',
          )}
        </p>
      ) : (
        <p>
          {tr(
            'If you can explain this unaided, mark the lesson complete and review it tomorrow.',
            'Si tu sais l’expliquer sans aide, valide la leçon pour la revoir demain.',
          )}
        </p>
      )}
      <div className="study-actions">
        {ready && !done && (
          <button className="study-main" onClick={finish}>
            {tr('I can explain it', 'Je sais l’expliquer')}
          </button>
        )}
        <button className={done ? 'study-main' : 'study-quiet'} onClick={next}>
          {tr('Continue course', 'Suite du parcours')}
        </button>
      </div>
    </>
  )
}

export function Study({ tab, lesson, progress, update, next, edit, advance, pauseScene }: Props) {
  const data = { lesson, progress, update, edit, advance }
  return (
    <section key={lesson.id + tab} className="study-body">
      {tab === 'course' ? (
        <Reading {...data} />
      ) : tab === 'measure' ? (
        <Measures {...data} />
      ) : (
        <Practice {...data} next={next} pauseScene={pauseScene} />
      )}
    </section>
  )
}

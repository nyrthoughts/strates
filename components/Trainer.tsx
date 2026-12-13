'use client'

import { useState, type KeyboardEvent } from 'react'
import { ArrowLeft, Dices, RotateCcw, StepForward } from 'lucide-react'
import { tr } from '@/lib/locale'
import { advance, boundary, initialize, sample } from '@/lib/bigram.js'
import './trainer.css'

type RecordLine = { words: number[]; copies: number }
type Draw = { id: number; probability: number }
const colors = ['#0b7168', '#bf4c22', '#7851ab']
const initialCopies = [3, 1, 1, 3]
const maxSteps = 3000

function format(x: number, digits = 3) {
  return x.toLocaleString(tr('en-US', 'fr-FR'), { maximumFractionDigits: digits })
}

function LossChart({ history, labels }: { history: number[][]; labels: string[] }) {
  const steps = history.length - 1
  const ceiling = Math.ceil(history.reduce((high, values) => Math.max(high, ...values), 1))
  const point = (k: number, i: number) => [
    36 + (547 * i) / Math.max(steps, 1),
    134 - (117 * history[i][k]) / ceiling,
  ]
  return (
    <div className="train-plot">
      <div>
        {labels.map((title, k) => (
          <div key={title}>
            <small>
              <i style={{ background: colors[k] }} />
              {title}
            </small>
            <strong style={{ color: colors[k] }}>{format(history[steps][k])}</strong>
          </div>
        ))}
      </div>
      <svg
        viewBox="0 0 608 166"
        role="img"
        aria-label={tr('Loss in nats by training step', 'Perte en nats par pas d’entraînement')}
      >
        {[0, 0.5, 1].map((v) => (
          <g key={v}>
            <path d={`M36 ${134 - 117 * v} h547`} stroke="#dfe6eb" />
            <text textAnchor="end" x="28" y={139 - 117 * v}>
              {format(ceiling * v)}
            </text>
          </g>
        ))}
        <text x="36" y="156">
          0
        </text>
        <text x="583" y="156" textAnchor="end">
          {tr('Step', 'Pas')} {steps}
        </text>
        {labels.map((title, k) => {
          const [x, y] = point(k, steps)
          return (
            <g key={title} fill={colors[k]}>
              <polyline
                fill="none"
                stroke={colors[k]}
                strokeWidth="2.65"
                strokeLinecap="round"
                points={history.map((_, i) => point(k, i).join(',')).join(' ')}
              />
              <circle cx={x} cy={y} r="4.5" />
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export function Trainer({ go }: { go: (route: string) => void }) {
  const [cityFirst, setCityFirst] = useState(true)
  const [copies, setCopies] = useState(initialCopies)
  const [model, setModel] = useState(() => initialize(true, initialCopies))
  const [rate, setRate] = useState(3)
  const [[row, col], select] = useState([4, 6])
  const [start, setStart] = useState(-1)
  const [draw, setDraw] = useState<Draw[]>([])
  const names = [
    'Lyon',
    'Lille',
    'Tours',
    'Brest',
    tr('rate', 'tarif'),
    tr('price', 'prix'),
    tr('eight', 'huit'),
    tr('six', 'six'),
    tr('end', 'fin'),
  ]
  const from = (i: number) => (i === boundary ? tr('start', 'début') : names[i])
  const phrase = (words: number[]) => words.map((i) => names[i]).join(' · ')
  const labels = [
    tr('Training', 'Entraînement'),
    tr('Validation', 'Validation'),
    tr('Held-out prices', 'Prix en validation'),
  ]
  const weight = model.weights[row][col],
    slope = model.gradient[row][col]
  const p = model.probabilities[row][col]
  const prefix = start < 0 ? [] : model.data.train[start].words.slice(0, 2)
  const done = model.steps === maxSteps
  function moveCell(event: KeyboardEvent<HTMLButtonElement>, i: number, j: number) {
    const moves: Record<string, number[]> = {
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
    }
    const delta = moves[event.key]
    if (!delta) return
    event.preventDefault()
    const r = i + delta[0],
      c = j + delta[1]
    const target = event.currentTarget.closest('tbody')?.rows[r]?.cells[c + 1]?.querySelector('button')
    if (target) {
      select([r, c])
      target.focus()
    }
  }

  function reset(order = cityFirst, counts = copies) {
    setCityFirst(order)
    setCopies(counts)
    setModel(initialize(order, counts))
    select([order ? 4 : 0, 6])
    setDraw([])
  }

  function train(n: number) {
    setModel((current) => advance(current, rate, Math.min(n, maxSteps - current.steps)))
    setDraw([])
  }

  return (
    <article className="trainer">
      <header>
        <button className="crumb" onClick={() => go('cours/11-1')}>
          <ArrowLeft size={16} /> {tr('Language models', 'Modèles de langage')}
        </button>
        <h1>{tr('Train a tiny language model', 'Entraîne un petit modèle de langage')}</h1>
        <p>
          {tr(
            'Can a model remember Lyon’s price when it only sees the previous word? Train it for 100 steps, then swap the first two words and repeat.',
            'Le modèle peut-il retenir le tarif de Lyon s’il ne voit que le mot précédent ? Fais 100 pas, inverse les deux premiers mots et recommence.',
          )}
        </p>
      </header>

      <div className="train-grid">
        <section className="train-map">
          <div className="train-row">
            <h2>{tr('Next-word probabilities', 'Probabilités du mot suivant')}</h2>
            <span>
              {tr('Step', 'Pas')} {model.steps}
            </span>
          </div>
          <p>
            {tr(
              'Each row sums to 100% before rounding. Select a cell to inspect the weight behind it.',
              'Chaque ligne vaut 100 % avant arrondi. Sélectionne une case pour examiner son poids.',
            )}
          </p>
          <div className="train-scroll">
            <table
              aria-label={tr(
                'Probability of each next word given the row word',
                'Probabilité de chaque mot suivant le mot de la ligne',
              )}
              aria-describedby="cellTips"
            >
              <thead>
                <tr>
                  <th scope="col">{tr('From', 'Depuis')} ↓</th>
                  {names.map((word) => (
                    <th key={word} scope="col">
                      {word}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {model.probabilities.map((values: number[], i: number) => (
                  <tr key={i}>
                    <th scope="row">{from(i)}</th>
                    {values.map((v, j) => (
                      <td key={j}>
                        <button
                          aria-pressed={row === i && col === j}
                          onClick={() => select([i, j])}
                          tabIndex={row === i && col === j ? 0 : -1}
                          onKeyDown={(e) => moveCell(e, i, j)}
                          aria-label={from(i) + ' → ' + names[j] + ' · ' + format(100 * v, 2) + '%'}
                          style={{
                            backgroundColor: `rgba(76,224,206,${v < 0.28 ? 0.04 + v * 1.1 : 0.59 + v * 0.38})`,
                            color: v >= 0.28 ? '#0b2131' : '#ffffff',
                          }}
                        >
                          {v < 0.005 ? '<1' : Math.round(v * 100)}
                          <small>%</small>
                        </button>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <small id="cellTips">
            {tr(
              'Use the arrow keys to explore the table.',
              'Utilise les flèches du clavier pour explorer le tableau.',
            )}
          </small>
          <div className="train-detail">
            <strong>
              {from(row)} → {names[col]}
            </strong>
            <span>{format(100 * p, 2)} %</span>
            <p>
              {tr('Observed transitions', 'Transitions observées')} · {model.train.table[row][col]} /{' '}
              {model.train.table[row].reduce((a: number, b: number) => a + b, 0)}
            </p>
            <p>{tr('Next weight = weight − rate × gradient', 'Prochain poids = poids − taux × gradient')}</p>
            <code>
              {format(weight, 5)} − {format(rate)} × ({format(slope, 5)}) ≈ {format(weight - rate * slope, 5)}
            </code>
          </div>
        </section>

        <section className="train-config">
          <span className="eyebrow">{tr('01 · Training data', '01 · Données d’entraînement')}</span>
          <h2>{tr('Four fictional rate cards', 'Quatre fiches fictives')}</h2>
          <div className="buttons">
            {[true, false].map((order) => (
              <button
                key={String(order)}
                aria-pressed={cityFirst === order}
                onClick={() => {
                  if (order !== cityFirst) reset(order)
                }}
              >
                {order
                  ? tr('City first', 'Ville en premier')
                  : tr('City before price', 'Ville juste avant le montant')}
              </button>
            ))}
          </div>
          <p>
            {tr(
              'Set the copies per record. Editing the data resets all 81 weights to zero.',
              'Règle les copies de chaque fiche. Modifier les données remet les 81 poids à zéro.',
            )}
          </p>
          {model.data.train.map(({ words, copies: n }: RecordLine, i: number) => (
            <label className="train-copy" key={i}>
              <span>{phrase(words)}</span>
              <input
                type="range"
                min={1}
                max={9}
                value={n}
                onChange={(e) =>
                  reset(
                    cityFirst,
                    copies.map((x, j) => (i === j ? Number(e.target.value) : x)),
                  )
                }
              />
              <b>× {n}</b>
            </label>
          ))}
          <details>
            <summary>{tr('View four held-out records', 'Voir les quatre fiches de validation')}</summary>
            {model.data.valid.map(({ words }: RecordLine) => (
              <p key={words[0] + '-' + words[1]}>{phrase(words)}</p>
            ))}
            <p>
              {tr(
                'Only the field name changes for each city. Validation never updates the weights.',
                'Seul le libellé change pour chaque ville. La validation ne modifie jamais les poids.',
              )}
            </p>
          </details>
          <label className="train-copy train-rate">
            <span>{tr('Learning rate', 'Taux d’apprentissage')}</span>
            <input
              type="range"
              min={0.5}
              max={8}
              step={0.5}
              value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
            />
            <b>{format(rate)}</b>
          </label>
          <div className="train-row">
            <button className="btn" disabled={done} onClick={() => train(1)}>
              <StepForward /> {tr('1 step', '1 pas')}
            </button>
            <button className="secondary" disabled={done} onClick={() => train(100)}>
              + {Math.min(100, maxSteps - model.steps)} {tr('steps', 'pas')}
            </button>
            <button className="ghost" onClick={() => reset()}>
              <RotateCcw /> {tr('Reset', 'Réinitialiser')}
            </button>
          </div>
          <div className="liveLoss" role="status" aria-atomic="true">
            <div>
              <strong>{tr('Validation loss', 'Perte en validation')}</strong>
              <small>
                {tr('Step', 'Pas')} {model.steps}
              </small>
            </div>
            <div>
              <strong>{format(model.loss[1])}</strong>
              <small>
                {tr('Initial', 'Départ')} {format(model.history[0][1])}
              </small>
            </div>
          </div>
          <p>
            {done
              ? tr('Step limit reached. Reset to run again.', 'Limite atteinte. Réinitialise pour recommencer.')
              : tr(
                  'One step uses every training record, including its repetitions.',
                  'Un pas utilise toutes les fiches d’entraînement, répétitions incluses.',
                )}
          </p>
        </section>

        <section>
          <span className="eyebrow">{tr('02 · Evaluate', '02 · Évaluer')}</span>
          <h2>{tr('Average loss per target', 'Perte moyenne par cible')}</h2>
          <LossChart history={model.history} labels={labels} />
          <p>
            {tr(
              'Lower is better. The first two curves score every next token, including the end. Purple scores only the amount in held-out records. Each score averages −ln(probability of the correct target), in nats.',
              'Plus la perte est basse, mieux le modèle prédit. Les deux premières courbes évaluent tous les tokens suivants, fin comprise. Le violet isole le montant en validation. Chaque mesure est la moyenne de −ln(probabilité de la cible correcte), en nats.',
            )}
          </p>
          <p>
            {tr(
              'After swapping the fields, compare the purple curve. The city now predicts the amount, even if the field name is unfamiliar for that city. Other transitions can still fail.',
              'Après inversion, compare la courbe violette. La ville permet maintenant de prédire le montant, même avec un libellé inédit pour elle. Les autres transitions peuvent encore échouer.',
            )}
          </p>
        </section>

        <section>
          <span className="eyebrow">{tr('03 · Generate', '03 · Générer')}</span>
          <h2>{tr('Sample from the model', 'Tirer une suite de mots')}</h2>
          <div className="train-row">
            <select
              aria-label={tr('Prompt', 'Début du texte')}
              value={start}
              onChange={(e) => {
                setStart(Number(e.target.value))
                setDraw([])
              }}
            >
              <option value={-1}>{tr('Empty prompt', 'Départ à vide')}</option>
              {model.data.train.map(({ words }: RecordLine, i: number) => (
                <option key={i} value={i}>
                  {phrase(words.slice(0, 2))}
                </option>
              ))}
            </select>
            <button className="btn" onClick={() => setDraw(sample(model.probabilities, prefix[1] ?? boundary))}>
              <Dices />
              {tr('Generate', 'Générer')}
            </button>
          </div>
          <div className="train-draw" aria-live="polite">
            {prefix.map((id: number) => (
              <span key={id}>
                {names[id]}
                <small>{tr('given', 'fourni')}</small>
              </span>
            ))}
            {draw.map(({ id, probability }, i) => (
              <span key={'draw' + i}>
                {names[id]}
                <small>{format(100 * probability, 1)} %</small>
              </span>
            ))}
            {!draw.length && <small>{tr('Ready to sample', 'Prêt à générer')}</small>}
          </div>
          <p>
            {tr(
              'Draws stop at the end marker or after eight tokens. Each percentage is conditional on the previous word. At step zero, all nine outcomes are equally likely.',
              'Le tirage s’arrête au marqueur de fin ou après huit tokens. Chaque pourcentage dépend du mot précédent. Au pas zéro, les neuf choix sont équiprobables.',
            )}
          </p>
          <details open>
            <summary>{tr('What the model can learn', 'Ce que le modèle peut apprendre')}</summary>
            <p>
              {tr(
                'This is a word bigram model. It applies softmax to a single row of nine weights. Two prefixes ending in the same word always produce the same distribution. There is no attention or longer memory. Four held-out records probe this limitation and cannot estimate real-world accuracy.',
                'Ce modèle de bigrammes applique un softmax à une seule ligne de neuf poids. Deux débuts de phrase terminés par le même mot donnent toujours la même distribution. Il ne possède ni attention ni mémoire plus longue. Les quatre fiches de validation testent cette limite sans estimer sa précision réelle.',
              )}
            </p>
          </details>
        </section>
      </div>
    </article>
  )
}

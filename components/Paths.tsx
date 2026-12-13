'use client'
import { useState } from 'react'
import { ArrowDownToLine, BookOpenCheck, Cpu, Network, ScanEye, Waves } from 'lucide-react'
import { tr } from '@/lib/locale'
import type { Lesson } from '@/lib/types'

type Navigate = { go: (view: string) => void }
const routes = [
  {
    icon: Cpu,
    view: 'cours/1-5',
    title: tr('Inside a computer', 'Dans un ordinateur'),
    goal: tr('Follow one instruction through the CPU.', 'Suis une instruction dans le processeur.'),
  },
  {
    icon: Waves,
    view: 'cours/9-1',
    title: tr('Electricity and heat', 'Électricité et chaleur'),
    goal: tr('Connect a voltage change to power.', 'Relie tension et puissance.'),
  },
  {
    icon: Network,
    view: 'cours/11-1',
    title: tr('Language models', 'Modèles de langage'),
    goal: tr('Trace a token from data to evaluation.', 'Suis un token du corpus à l’évaluation.'),
  },
  {
    icon: ScanEye,
    view: 'cours/12-1',
    title: tr('Vision and text', 'Vision et texte'),
    goal: tr('Fit an image into a context window.', 'Fais entrer une image dans le contexte.'),
  },
]
export function Paths({ go }: Navigate) {
  return (
    <>
      <div className="pathways">
        {routes.map(({ icon: Icon, view, title, goal }) => (
          <button key={view} onClick={() => go(view)}>
            <Icon size={21} />
            <strong>{title}</strong>
            <span>{goal}</span>
          </button>
        ))}
      </div>
      <div className="pathNote">
        <details>
          <summary>{tr('How to study and where to go next', 'Comment étudier et aller plus loin')}</summary>
          <p>
            {tr(
              'Use as many sessions as you need. Start by drawing the path from input to output. Pause the scene before the result. Change one value. Write what surprised you. Tomorrow, reproduce the example from memory with new numbers.',
              'Prends autant de séances que nécessaire. Dessine le trajet de l’entrée à la sortie. Arrête la scène avant le résultat. Change une valeur. Note ce qui t’a surpris. Demain, refais l’exemple de mémoire avec d’autres nombres.',
            )}
          </p>
          <p>
            {tr(
              'Move on when you can explain what changes, calculate by hand, and name a case where the simulation would fail. Compare with these independent courses.',
              'Avance quand tu sais expliquer ce qui change, le calculer à la main et citer un cas où la simulation se tromperait. Compare avec ces cours indépendants.',
            )}
          </p>
          <ul>
            {[
              [
                'MIT 6.004',
                'https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/',
                tr(
                  'Extend the CPU trace into logic design and processor construction.',
                  'Prolonge la trace du CPU en concevant des circuits et un processeur.',
                ),
              ],
              [
                'MIT 6.S191',
                'https://introtodeeplearning.com/',
                tr(
                  'Practice deep learning with code for vision and generative models.',
                  'Programme des réseaux de vision et des modèles génératifs.',
                ),
              ],
              [
                'Stanford CS336',
                'https://cs336.stanford.edu/',
                tr(
                  'Build a tokenizer and Transformer. Profile kernels and train across GPUs.',
                  'Implémente un tokenizer et un Transformer. Mesure les noyaux et entraîne sur plusieurs GPU.',
                ),
              ],
              [
                'Harvard CS50 AI',
                'https://cs50.harvard.edu/ai/',
                tr(
                  'Broaden the picture with search, probability and Python projects.',
                  'Élargis avec la recherche, les probabilités et les projets Python.',
                ),
              ],
              [
                'IES · Practice guide',
                'https://ies.ed.gov/ncee/wwc/PracticeGuide/1',
                tr(
                  'See why the course mixes examples, independent attempts and delayed recall.',
                  'Comprends l’alternance entre exemples, essais autonomes et rappel différé.',
                ),
              ],
            ].map(([name, url, detail]) => (
              <li key={url}>
                <a href={url} target="_blank" rel="noreferrer">
                  {name}
                </a>{' '}
                · {detail}
              </li>
            ))}
          </ul>
        </details>
        <button className="secondary" onClick={() => go('trainer')}>
          <BookOpenCheck />
          {tr('Train a tiny language model', 'Entraîner un petit modèle de langage')}
        </button>
      </div>
    </>
  )
}
export function Prediction({ lesson: l }: { lesson: Lesson }) {
  const [ready, setReady] = useState(false)
  return (
    <details className="study-fold">
      <summary>{tr('Predict before you look', 'Prédire avant de regarder')}</summary>
      <div>
        <p>{l.lab.task}</p>
        <p>
          {tr(
            'Choose one variable. Sketch what will happen to the first measurement as you increase it. Explain your prediction aloud.',
            'Choisis une variable. Dessine ce qui arrivera à la première mesure quand tu l’augmentes. Explique ta prédiction à voix haute.',
          )}
        </p>
        <button className="textBtn" aria-expanded={ready} onClick={() => setReady(!ready)}>
          <ArrowDownToLine size={16} />
          {ready
            ? tr('Hide checkpoint', 'Masquer la vérification')
            : tr('Check the starting point', 'Vérifier le point de départ')}
        </button>
        {ready && (
          <p>
            {l.lab.controls.map(([name, unit, , , , n]) => name + ' = ' + n + ' ' + unit).join(' · ')}
            <br />
            <strong>
              {l.lab.metrics[0][0]} ={' '}
              {Number(l.lab.calc(...l.lab.controls.map((c) => c[5]))[0].toPrecision(5)).toLocaleString(
                tr('en-US', 'fr-FR'),
                { maximumSignificantDigits: 5 },
              )}{' '}
              {l.lab.metrics[0][1]}
            </strong>
            <br />
            {tr(
              'Test in Measure. If you were wrong, find the first step where your reasoning diverged.',
              'Teste dans Mesures. En cas d’écart, retrouve la première étape où ton raisonnement a divergé.',
            )}
          </p>
        )}
      </div>
    </details>
  )
}

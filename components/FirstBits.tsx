'use client'

import { useEffect, useState } from 'react'
import {
  ArrowRight,
  ArrowRightLeft,
  Check,
  ChevronDown,
  CircleHelp,
  CircuitBoard,
  Lightbulb,
  LockKeyhole,
  RotateCcw,
} from 'lucide-react'
import { tr } from '@/lib/locale'
import { Lamp } from './Lamp'
import { BinaryTransform } from './BinaryTransform'
import './first-bits.css'

type Trial = {
  value: number
  seen: number[]
  choice?: number
  hint?: boolean
  padded?: boolean
  textMode?: boolean
}
type Session = { step: number; attempts: Record<number, Trial> }
const chapters = [
  {
    title: tr('One lamp, two choices', 'Une lampe, deux choix'),
    story: tr(
      'You run the lights at a theatre. A friend needs to recreate tonight’s lighting tomorrow. You agree to write 1 for a lamp that is on and 0 for a lamp that is off.',
      'Tu t’occupes de la lumière d’un théâtre. Demain, une amie doit refaire le même éclairage. Vous convenez de noter 1 pour une lampe allumée et 0 pour une lampe éteinte.',
    ),
    task: tr(
      'Turn off the lamp. Watch the number on the switch.',
      'Éteins la lampe. Regarde le chiffre sur l’interrupteur.',
    ),
  },
  {
    title: tr('Two switches, three lamps', 'Deux boutons, trois lampes'),
    story: tr(
      'The right switch still controls one lamp. A new switch on the left controls two lamps together. Write one digit per switch, in the same order.',
      'Le bouton de droite commande toujours une lampe. Celui de gauche allume deux lampes ensemble. Sur la fiche, tu notes un chiffre par bouton, dans le même ordre.',
    ),
    task: tr(
      'Try all four settings. Each one fills a line in the log.',
      'Essaie les quatre réglages. La fiche se remplit à chaque découverte.',
    ),
  },
  {
    title: tr('What comes after three?', 'Comment dépasser trois lampes ?'),
    story: tr(
      'The two switches on the right can light 0, 1, 2 or 3 lamps. Add a third switch. You want every total in order, with just one setting for each.',
      'Les deux boutons de droite permettent d’allumer 0, 1, 2 ou 3 lampes. Tu ajoutes un troisième bouton. Tu veux pouvoir faire chaque total, une seule fois.',
    ),
    task: tr(
      'Choose how many lamps to connect. Select any total to see which switches light up.',
      'Choisis combien de lampes y brancher. Touche un total pour voir quels boutons l’allument.',
    ),
  },
  {
    title: tr('Find the pattern', 'Trouve la suite'),
    story: tr(
      'Switches for 1, 2 and 4 lamps can light every total from 0 to 7. What is the first total you cannot make yet?',
      'Avec les groupes de 1, 2 et 4 lampes, tu peux faire tous les nombres de 0 à 7. Quel est le premier nombre que tu ne peux pas encore faire ?',
    ),
    task: tr(
      'Choose a size for the fourth group. Try the switches to check.',
      'Choisis la taille du quatrième groupe. Vérifie en jouant avec les boutons.',
    ),
  },
  {
    title: tr('Let’s light 13 lamps', 'Allumons 13 lampes'),
    story: tr(
      'A switch turns its whole group on or off. Start with the biggest group that fits. After each choice, count how many lamps you still need.',
      'Un bouton allume tout son groupe d’un coup. Prends le plus grand groupe qui ne dépasse pas ton objectif. Après chaque choix, regarde combien il te manque.',
    ),
    task: tr('Use the switches to reach exactly 13.', 'Utilise les boutons pour arriver à 13.'),
  },
  {
    title: tr('Your turn. Light 14 lamps', 'À toi d’en allumer 14'),
    story: tr(
      'For the next scene the director wants 14 lamps. Before touching the switches, try to picture the four digits you’ll send.',
      'Pour la scène suivante, la metteuse en scène demande 14 lampes. Avant de toucher aux boutons, essaie d’imaginer les quatre chiffres que tu vas envoyer.',
    ),
    task: tr(
      'Build 14 from scratch. Ask for a hint if you need one.',
      'Pars de zéro et allume exactement 14 lampes.',
    ),
  },
  {
    title: tr('Read your friend’s message', 'Lis le message de ton amie'),
    story: tr(
      'This time she sends you 1011. Each digit describes one switch. From right to left, the groups hold 1, 2, 4 and 8 lamps.',
      'Cette fois, c’est elle qui t’envoie 1011. Chaque chiffre décrit un bouton. En partant de la droite, les groupes valent 1, 2, 4 et 8 lampes.',
    ),
    task: tr('How many lamps should be on?', 'Combien de lampes seront allumées ?'),
  },
  {
    title: tr('How does a computer read a bit?', 'Comment la machine lit-elle un bit ?'),
    story: tr(
      'You can see whether a lamp is on. Inside a computer, a circuit can distinguish two levels of an electrical signal. In this circuit, low means 0 and high means 1.',
      'Toi, tu vois si la lampe est allumée. Dans un ordinateur, un circuit peut distinguer deux niveaux de signal électrique. Dans cet exemple, le niveau bas signifie 0 et le niveau haut signifie 1.',
    ),
    task: tr(
      'Flip the switch. Follow the signal to the chip.',
      'Bascule le bouton et suis le signal jusqu’à la puce.',
    ),
  },
  {
    title: tr('Give 13 a longer row', 'Écrire 13 dans huit cases'),
    story: tr(
      'Our four switches read 1101. Now we have space for eight switches. Keep the same lighting by leaving the four new groups off, on the left.',
      'Pour 13 lampes, ta fiche indique 1101. Tu reçois une fiche de huit cases. Pour garder le même éclairage, laisse les quatre nouveaux groupes éteints, à gauche.',
    ),
    task: tr('Add four zeros. Watch what happens to the total.', 'Ajoute quatre zéros. Observe le total.'),
  },
  {
    title: tr('How many numbers fit?', 'Combien de nombres différents ?'),
    story: tr(
      'Imagine a ticket machine with eight switches. It starts at ticket 0. Each switch can add the amount printed above it, once.',
      'Imagine un distributeur de tickets à huit boutons. Le premier ticket porte le numéro 0. Chaque bouton peut ajouter une seule fois le nombre écrit au-dessus.',
    ),
    task: tr(
      'Turn them all on to find the last ticket number.',
      'Allume tous les boutons pour trouver le numéro du dernier ticket.',
    ),
  },
  {
    title: tr('One byte, two readings', 'Un octet, deux lectures'),
    story: tr(
      'A seat display reads 01000001 as 64 + 1, or 65. A text display uses a rule called UTF-8. For this byte it shows the letter A. Only the reading rule changes.',
      'Un panneau de sièges lit 01000001 comme 64 + 1, soit 65. Un panneau de texte suit une règle appelée UTF-8. Pour cet octet, il affiche A. Seule la règle de lecture change.',
    ),
    task: tr(
      'Select “Text” to see the letter. Then change the switches to display B.',
      'Choisis « Texte » pour voir la lettre. Modifie ensuite les boutons pour afficher B.',
    ),
  },
  {
    title: tr('Send the number 19', 'Envoie le nombre 19'),
    story: tr(
      'Back at the theatre, you need to send seat number 19 to an electronic sign. The sign expects eight digits. Each can be 0 or 1.',
      'Retour au théâtre. Tu dois envoyer le numéro du siège 19 à un panneau électronique. Il attend huit chiffres. Chacun peut être 0 ou 1.',
    ),
    task: tr(
      'Set the switches from memory, then check your message.',
      'Règle les boutons de mémoire, puis vérifie ton message.',
    ),
  },
  {
    title: tr('Where does lamp 13 go?', 'Où va la treizième lampe ?'),
    story: tr(
      'We have already used 8 lamps and another 4. One is left. Where can we put it if each group must be entirely full or entirely empty?',
      'Tu as déjà rangé 8 lampes, puis 4. Il en reste une. Où peux-tu la placer si chaque groupe doit être entièrement rempli ou entièrement vide ?',
    ),
    task: tr(
      'Play or scrub the animation. Stop on the groups before revealing the digits.',
      'Lance l’animation ou déplace le curseur. Fais une pause sur les groupes avant de révéler les chiffres.',
    ),
  },
  {
    title: tr('From five switches to six', 'De cinq boutons à six'),
    story: tr(
      'The next sign has the same eight switches. Three are locked for now. All five on the right are on. Their largest seat number is 16 + 8 + 4 + 2 + 1 = 31.',
      'Le panneau suivant a les mêmes huit boutons. On en bloque trois à gauche. Les cinq à droite sont allumés. Leur plus grand numéro est 16 + 8 + 4 + 2 + 1 = 31.',
    ),
    task: tr(
      'We’ll turn off those five and use the sixth switch alone for the next seat. What value should it have?',
      'Pour le siège suivant, on va éteindre ces cinq boutons et allumer le sixième seul. Quelle valeur doit-il avoir ?',
    ),
  },
  {
    title: tr('A code for each scene', 'Un code pour chaque ambiance'),
    story: tr(
      'At the lighting desk, two switches now select a whole scene. Each setting gets its own name. Even 00 is a choice. It sets the stage for night.',
      'À la régie, deux boutons servent maintenant à choisir une ambiance. Chaque réglage porte un nom. Même 00 compte, c’est la nuit sur scène.',
    ),
    task: tr(
      'Light the stage for the concert. Set the left switch to 1 and the right switch to 0.',
      'Lance le concert. Mets le bouton de gauche sur 1 et celui de droite sur 0.',
    ),
  },
]

// Activity IDs stay stable when a new demonstration is inserted.
const sequence = [0, 1, 2, 3, 4, 12, 5, 6, 7, 8, 9, 10, 11, 13, 14]
export const firstSteps = sequence.map((id) => chapters[id].title)
export function firstResume() {
  return sequence.indexOf(resume().step)
}
const initial = [1, 0, 0, 0, 0, 0, 11, 0, 13, 0, 65, 0, 0, 31, 0]
const powers = [128, 64, 32, 16, 8, 4, 2, 1]
const sessionKey = 'strates.firstBits.pilot.1'
function startTrial(step: number): Trial {
  return { value: initial[step], seen: [initial[step]] }
}
function resume(): Session {
  try {
    const data = JSON.parse(sessionStorage.getItem(sessionKey) || 'null') as Session | null
    if (
      data &&
      Number.isInteger(data.step) &&
      chapters[data.step] &&
      data.attempts &&
      Object.entries(data.attempts).every(
        ([id, trial]) =>
          Number.isInteger(trial?.value) &&
          trial.value >= 0 &&
          trial.value <= 255 &&
          Array.isArray(trial.seen) &&
          (trial.choice === undefined ||
            (id === '11' ? trial.choice === trial.value : options[Number(id)]?.includes(trial.choice))),
      )
    ) {
      // Previous sessions displayed text by default when the learner had reached B.
      const decoder = data.attempts[10]
      if (decoder?.value === 66 && decoder.textMode === undefined) decoder.textMode = true
      return data
    }
  } catch {
    /* Storage is optional for this activity. */
  }
  return { step: 0, attempts: {} }
}
const code = (n: number, width: number) => n.toString(2).padStart(width, '0')
function addition(value: number) {
  return powers.filter((w) => value & w).join(' + ') || '0'
}

function Lamps({ count, on }: { count: number; on: boolean }) {
  return (
    <span className="fbLights" data-count={count} aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <Lamp key={i} on={on} />
      ))}
    </span>
  )
}
function Switch({ on }: { on: boolean }) {
  return (
    <span className="fbSwitch" aria-hidden>
      <span className="fbKnob">{Number(on)}</span>
    </span>
  )
}

function LightingDesk({ step, value, toggle }: { step: number; value: number; toggle: (w: number) => void }) {
  const groups = powers.slice(step === 0 ? -1 : step === 1 ? -2 : -4)
  return (
    <>
      <div className="fbBank" data-size={groups.length}>
        {groups.map((w) => {
          const on = !!(value & w)
          const lamps = w === 1 ? tr('1 lamp', '1 lampe') : tr(w + ' lamps', w + ' lampes')
          return (
            <button key={w} aria-label={lamps} aria-pressed={on} onClick={() => toggle(w)}>
              <span className="fbBulbSpace">
                <Lamps count={w} on={on} />
              </span>
              <span className="fbWire" />
              <span className="fbKey">
                <span className="fbWeight">
                  {step === 0 ? (on ? tr('On', 'Allumée') : tr('Off', 'Éteinte')) : lamps}
                </span>
                <Switch on={on} />
              </span>
            </button>
          )
        })}
      </div>
      <div className="fbReadout">
        <span>
          {tr('Message', 'Fiche')} <b>{code(value, groups.length)}</b>
        </span>
        {step > 0 && (
          <span>
            {tr('Lamps on', 'Lampes allumées')} <b>{value}</b>
          </span>
        )}
      </div>
    </>
  )
}

function RangeDemo({ step, trial, setValue }: { step: number; trial: Trial; setValue: (value: number) => void }) {
  const previous = step === 2 ? [2, 1] : [4, 2, 1]
  const span = 2 ** previous.length
  const { choice: size, value: mask } = trial
  // Distinct switch settings may give the same total when experimenting with a small group.
  const old = mask & (span - 1)
  const extra = mask & span ? (size ?? 0) : 0
  return (
    <div className="fbRange">
      <div className="fbRig">
        {[size, ...previous].map((n, i) => {
          const bit = i ? previous[i - 1] : span
          const on = !!(bit & mask)
          return (
            <button
              key={i}
              className={i === 0 ? 'fbNew' : ''}
              aria-label={i === 0 ? tr('New switch', 'Nouveau bouton') : tr('Group of ', 'Groupe de ') + n}
              disabled={!n}
              aria-pressed={on}
              onClick={() => setValue(mask ^ bit)}
            >
              <span className="fbCluster">
                {n ? <Lamps count={n} on={on} /> : <span className="fbUnknown">?</span>}
              </span>
              <b>{n ?? '?'}</b>
              <Switch on={on} />
            </button>
          )
        })}
      </div>
      <div className="fbEquation" role="status">
        {extra ? extra + ' + ' : ''}
        {addition(old)} <span>=</span> <b>{extra + old}</b>
      </div>
      {[false, true].map((on) => (
        <div className="fbSeries" key={String(on)}>
          <span>
            {on ? tr('New switch on', 'Nouveau bouton allumé') : tr('New switch off', 'Nouveau bouton éteint')}
          </span>
          <div>
            {Array.from({ length: span }, (_, i) => {
              const n = on ? (size === undefined ? undefined : size + i) : i
              const switches = on ? i + span : i
              return (
                <button
                  key={i}
                  disabled={n === undefined}
                  aria-pressed={mask === switches}
                  aria-label={
                    (on
                      ? tr('New switch on', 'Nouveau bouton allumé')
                      : tr('New switch off', 'Nouveau bouton éteint')) +
                    ' · ' +
                    (n ?? '?')
                  }
                  onClick={() => setValue(switches)}
                  data-clash={size !== undefined && n !== undefined && n >= size && n < span}
                >
                  {n ?? '·'}
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}

function NextSeat({ trial, setValue }: { trial: Trial; setValue: (n: number) => void }) {
  const active = trial.choice === 32
  const value = active ? trial.value : 31
  return (
    <div className="fbByte">
      <span>
        {active
          ? tr('Six switches available', 'Six boutons disponibles')
          : tr('Five switches available', 'Cinq boutons disponibles')}
      </span>
      <div className="fbDigits fbCarry">
        {powers.map((w) => {
          const locked = w > (active ? 32 : 16)
          return (
            <div key={w} data-lit={!!(value & w)} data-locked={locked} className={w === 32 ? 'fbSixth' : ''}>
              <span>{locked ? (w === 32 ? '?' : '·') : w}</span>
              <b>
                {locked ? <LockKeyhole size={18} aria-label={tr('Locked', 'Bloqué')} /> : Number(!!(value & w))}
              </b>
            </div>
          )
        })}
      </div>
      <div className="fbEquation" role="status">
        {addition(value)} <span>=</span> <b>{value}</b>
      </div>
      {active && (
        <div className="fbCompare">
          {[31, 32, 33].map((n) => (
            <button key={n} onClick={() => setValue(n)} aria-pressed={value === n}>
              {tr('Seat ', 'Siège ')}
              {n}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function LightingCues({ value, setValue }: { value: number; setValue: (n: number) => void }) {
  const names = [tr('Night', 'Nuit'), tr('Dawn', 'Aube'), 'Concert', tr('Day', 'Jour')]
  return (
    <div className="fbCues">
      <div className="fbStage" data-cue={value} aria-hidden>
        <i />
        <i />
        <i />
        <div className="fbScenery" />
        <div className="fbMic" />
      </div>
      <div className="fbEquation" role="status">
        {code(value, 2)} <ArrowRight /> <b>{names[value]}</b>
      </div>
      <div className="fbCueSwitches">
        {[2, 1].map((bit) => (
          <button key={bit} onClick={() => setValue(value ^ bit)} aria-pressed={!!(value & bit)}>
            {bit === 2 ? tr('Left', 'Gauche') : tr('Right', 'Droite')} <Switch on={!!(value & bit)} />
          </button>
        ))}
      </div>
      <div className="fbCompare fbCueNames">
        {names.map((name, n) => (
          <button key={n} onClick={() => setValue(n)} aria-pressed={n === value}>
            <b>{code(n, 2)}</b>
            {name}
          </button>
        ))}
      </div>
    </div>
  )
}

function Wire({ on, flip }: { on: boolean; flip: () => void }) {
  return (
    <div className="fbCircuit" data-on={on}>
      <div className="fbTrace">
        <button aria-pressed={on} onClick={flip} aria-label={tr('Electrical switch', 'Interrupteur électrique')}>
          <Switch on={on} />
          <span>{tr('Switch', 'Bouton')}</span>
        </button>
        <div className="fbSignal">
          <b>{on ? tr('High', 'Haut') : tr('Low', 'Bas')}</b>
          <div>
            <i key={Number(on)} />
          </div>
        </div>
        <div className="fbChip">
          <strong>{Number(on)}</strong>
          <span>{tr('Chip', 'Puce')}</span>
        </div>
      </div>
      <p>
        {on
          ? tr('High signal → the chip reads 1', 'Signal haut → la puce lit 1')
          : tr('Low signal → the chip reads 0', 'Signal bas → la puce lit 0')}
      </p>
    </div>
  )
}

function Digits({
  value,
  columns,
  labels,
  toggle,
}: {
  value: number
  columns: number
  labels: boolean
  toggle?: (w: number) => void
}) {
  return (
    <div className="fbDigits" data-width={columns}>
      {powers.slice(-columns).map((w) => {
        const active = !!(value & w)
        const cell = (
          <>
            <span>{labels ? w : '?'}</span>
            <b>{Number(active)}</b>
          </>
        )
        return toggle ? (
          <button key={w} aria-pressed={active} aria-label={String(w)} onClick={() => toggle(w)}>
            {cell}
          </button>
        ) : (
          <div key={w} data-lit={active}>
            {cell}
          </div>
        )
      })}
    </div>
  )
}

function ByteDesk({
  step,
  trial,
  toggle,
  solved,
  readAs,
}: {
  step: number
  trial: Trial
  toggle: (w: number) => void
  solved: boolean
  readAs: (textMode: boolean) => void
}) {
  const { value, padded, hint } = trial
  const readOnly = step === 6 || step === 8
  const hide = step === 6 && !solved
  const masking = step === 11 && !solved && !hint
  const width = step === 6 || (step === 8 && !padded) ? 4 : 8
  const letter =
    value > 127
      ? tr('Incomplete or invalid byte', 'Octet incomplet ou invalide')
      : value < 32 || value === 127
        ? tr('Control character', 'Caractère de contrôle')
        : value === 32
          ? tr('Space', 'Espace')
          : String.fromCharCode(value)
  return (
    <div className="fbByte">
      <span>
        {step === 6
          ? tr('Message received', 'Message reçu')
          : tr('Value of each position', 'Valeur de chaque case')}
      </span>
      <Digits value={value} columns={width} labels={!hide || !!hint} toggle={readOnly ? undefined : toggle} />
      {hide ? (
        <div className="fbEquation">
          1 0 1 1 <ArrowRight /> ?
        </div>
      ) : masking ? (
        <div className="fbEquation">
          {code(value, 8)} <ArrowRight /> ?
        </div>
      ) : (
        <div className="fbEquation">
          {addition(value)} <span>=</span> <b>{value}</b>
        </div>
      )}
      {step === 10 && (
        <>
          <div className="fbCompare" role="group" aria-label={tr('Reading rule', 'Règle de lecture')}>
            <button aria-pressed={!trial.textMode} onClick={() => readAs(false)}>
              {tr('Number', 'Nombre')}
            </button>
            <button aria-pressed={!!trial.textMode} onClick={() => readAs(true)}>
              {tr('Text', 'Texte')} · UTF-8
            </button>
          </div>
          <div className="fbLetter" role="status">
            <span>
              {trial.textMode ? tr('Text display', 'Panneau de texte') : tr('Seat display', 'Panneau de sièges')}
            </span>
            <strong data-long={trial.textMode && letter.length > 1}>{trial.textMode ? letter : value}</strong>
          </div>
          <div className="fbAlphabet">
            {[65, 66, 67, 68, 69].map((n) => (
              <span key={n} data-current={value === n}>
                {n} · {String.fromCharCode(n)}
              </span>
            ))}
          </div>
        </>
      )}
      {step === 8 && padded && (
        <p>
          1101 <ArrowRight />{' '}
          <span>
            <em>0000</em>1101
          </span>
        </p>
      )}
    </div>
  )
}

const options: Record<number, number[]> = {
  2: [3, 4, 5],
  3: [7, 8, 9],
  6: [3, 11, 13, 1011],
  9: [254, 255, 256],
  13: [31, 32, 33],
  14: [2, 3, 4],
}
const answers: Record<number, number> = { 2: 4, 3: 8, 6: 11, 9: 256, 13: 32, 14: 4 }
function passed(step: number, t: Trial) {
  switch (step) {
    case 0:
      return t.seen.includes(0)
    case 1:
      return t.seen.length === 4
    case 4:
      return t.value === 13
    case 5:
      return t.value === 14
    case 7:
      return t.seen.includes(1)
    case 8:
      return !!t.padded
    case 10:
      return t.value === 66 && t.textMode === true
    case 11:
      return t.value === 19 && t.choice === 19
    case 12:
      return t.seen.includes(1)
    case 14:
      return t.seen.includes(2) && t.choice === answers[14]
    default:
      return t.choice === answers[step]
  }
}

const conclusions = [
  tr(
    'You just used a bit. A bit holds one of two values, 0 or 1. You and your friend decided what those values mean.',
    'Tu viens d’utiliser un bit. Un bit peut valoir 0 ou 1. C’est vous qui avez décidé du sens de ces deux chiffres.',
  ),
  tr(
    '01 lights one lamp. 10 lights two. Both contain one 1. Its position tells you which group to turn on. In this system, 10 means two.',
    '01 allume une lampe. 10 en allume deux. Dans les deux cas, il y a un seul 1. Sa place indique quel groupe s’allume. Ici, 10 se lit « un, zéro » et vaut deux.',
  ),
  tr(
    'With the new button off, you have 0 to 3. Turn it on to add 4 to each total. That gives 4, 5, 6 and 7. Every number appears once.',
    'Bouton éteint, tu as 0 à 3. Bouton allumé, tu ajoutes 4 à chacun de ces nombres. Tu obtiens 4, 5, 6 et 7. Chaque nombre apparaît une seule fois.',
  ),
  tr(
    '8 starts just after 7. Now you can reach 0 through 15. Each new group doubles the previous size. This way of writing numbers with only 0 and 1 is called binary.',
    '8 vient juste après 7. Tu peux maintenant faire de 0 à 15. Chaque nouveau groupe vaut le double du précédent. Écrire ainsi des nombres avec 0 et 1, c’est compter en binaire.',
  ),
  tr(
    '1101 means yes to 8, yes to 4, no to 2, yes to 1. The zero holds the place of the group you skipped. That gives 8 + 4 + 1 = 13.',
    '1101 signifie oui pour 8, oui pour 4, non pour 2, oui pour 1. Le zéro garde la place du groupe que tu as laissé éteint. Tu as 8 + 4 + 1 = 13.',
  ),
  tr(
    '1110 means 8 + 4 + 2 = 14. Compare it with 1101. You traded a single lamp for a pair, gaining one lamp.',
    '1110 donne 8 + 4 + 2 = 14. Compare avec 1101. Tu as remplacé la lampe seule par une paire. Tu gagnes une lampe.',
  ),
  tr(
    'Reading from the right, take 1, take 2, skip 4 and take 8. Together they make 11. You can now read a message as well as write one.',
    'En partant de la droite, prends 1, prends 2, saute 4 et prends 8. Tu obtiens 11. Tu sais maintenant lire un message dans l’autre sens.',
  ),
  tr(
    'The chip distinguishes two signal levels. The digits are our way of describing them. The computer can copy this choice from one circuit to another.',
    'La puce distingue deux niveaux électriques. Les chiffres sont notre façon de les décrire. La machine peut transmettre ce choix d’un circuit à l’autre.',
  ),
  tr(
    'Eight bits together form a byte. The four extra zeros add nothing. The four switches on the right still give 8 + 4 + 1, so 00001101 is 13.',
    'Huit bits ensemble forment un octet. Les quatre zéros ajoutés à gauche ne comptent pour rien dans la somme. À droite, il reste 8 + 4 + 1. Donc 00001101 vaut 13.',
  ),
  tr(
    'Tickets 1 through 255 give 255 choices, plus ticket 0. There are 256 choices. We call this an unsigned byte when we use all eight bits for non-negative numbers.',
    'Du ticket 1 au ticket 255, tu as 255 tickets. Avec le ticket 0, ça fait 256. Ici, on utilise les huit bits pour écrire zéro et des nombres positifs. On parle d’un entier non signé.',
  ),
  tr(
    '64 + 2 = 66. The same bits, 01000010, can mean the number 66 or the letter B. A rule that links text to bits is called an encoding.',
    '64 + 2 = 66. Les mêmes bits, 01000010, peuvent désigner le nombre 66 ou la lettre B. Une règle qui associe du texte à des suites de bits s’appelle un encodage.',
  ),
  tr(
    '00010011 tells the sign to add 16, 2 and 1. Each 1 has a different job because of its position. The three larger groups stay off because even the smallest of them would exceed 19.',
    '00010011 demande au panneau d’ajouter 16, 2 et 1. Le rôle de chaque 1 dépend de sa place. Les trois plus grands groupes restent éteints, car même le plus petit dépasserait 19.',
  ),
  '', // The 3D demonstration has its own explanation.
  tr(
    'At 31, all five switches on the right are on. At 32, the sixth takes over. At 33, the rightmost switch adds 1.',
    'Pour 31, les cinq boutons de droite sont allumés. Pour 32, le sixième suffit. Pour 33, le bouton de droite ajoute 1.',
  ),
  tr(
    'Two switches give four codes, 00, 01, 10 and 11. Add a third switch and each code gets two versions. You can now choose eight scenes.',
    'Deux boutons donnent quatre codes, 00, 01, 10 et 11. Ajoute un troisième bouton et chaque code existe en deux versions. Tu peux choisir huit ambiances.',
  ),
]

const extra = [
  [
    tr('Why use two states?', 'Pourquoi deux états ?'),
    tr(
      'An on/off switch is enough to send a yes or no. To say more, put several of these choices side by side. A computer uses electrical signals for this.',
      'Un interrupteur suffit pour transmettre un oui ou un non. Pour en dire plus, on met plusieurs de ces choix côte à côte. Dans un ordinateur, ce sont des signaux électriques qui jouent ce rôle.',
    ),
  ],
  [tr('Show me a missing setting', 'Quel réglage me manque ?'), ''],
  [
    tr('What do the two rows show?', 'Comment lire les deux lignes ?'),
    tr(
      'Choose 4 lamps. Touch 2 above, then 6 below. The pair stays on. The new group adds four more lamps.',
      'Choisis 4 lampes. Touche le 2 en haut puis le 6 en dessous. La paire reste allumée. Le nouveau groupe ajoute quatre lampes.',
    ),
  ],
  [
    tr('Why double every time?', 'Pourquoi toujours doubler ?'),
    tr(
      'Each old setting now has two versions. Leave the extra switch off or turn it on. So four old settings become eight, then eight become sixteen. Each new group starts just after the previous maximum.',
      'Chaque ancien réglage existe désormais en deux versions. Le nouveau bouton peut être éteint ou allumé. Quatre réglages deviennent huit, puis huit deviennent seize. Le premier nombre disponible pour le nouveau groupe double lui aussi.',
    ),
  ],
  [
    tr('Why keep a zero?', 'Pourquoi garder le zéro ?'),
    tr(
      'If you drop the zero from 1101, you get 111. Reading from the right, those switches now mean 1 + 2 + 4 = 7. The positions changed.',
      'Si tu retires le zéro de 1101, tu écris 111. Depuis la droite, les boutons correspondent alors à 1 + 2 + 4 = 7. Les chiffres ont changé de place.',
    ),
  ],
  [
    tr('Give me one hint', 'Donne-moi un indice'),
    tr(
      'Start with 8. You have 6 left. Can you make 6 from 4, 2 and 1?',
      'Prends 8. Il reste 6 à trouver. Quels groupes parmi 4, 2 et 1 donnent 6 ?',
    ),
  ],
  [
    tr('Show the group sizes', 'Afficher la valeur des groupes'),
    tr(
      'Keep the numbers above a 1. Ignore the one above the 0.',
      'Garde les nombres au-dessus d’un 1. Ignore celui qui est au-dessus du 0.',
    ),
  ],
  [
    tr('What does “high” mean?', 'Que veut dire « haut » ?'),
    tr(
      'Voltage is a difference in electric potential between two points. We measure it in volts. Imagine a circuit that reads near 0 volts as low and near 3 volts as high. Real thresholds depend on the circuit.',
      'On compare deux points du circuit. Leur différence de niveau électrique, appelée tension, se mesure en volts. Imagine un circuit où une tension proche de 0 volt est basse et une tension proche de 3 volts est haute. Les seuils dépendent du circuit.',
    ),
  ],
  [
    tr('What if the zeros go on the right?', 'Et si on les mettait à droite ?'),
    tr(
      '1101 becomes 11010 with one extra zero on the right. Each 1 moves to a group twice as large, giving 16 + 8 + 2 = 26.',
      'Avec un zéro à droite, 1101 devient 11010. Chaque 1 passe dans un groupe deux fois plus grand. On obtient 16 + 8 + 2 = 26.',
    ),
  ],
  [
    tr('How can I check by doubling?', 'Comment vérifier en doublant ?'),
    tr(
      'Each new switch doubles the number of settings. With one through eight switches you get 2, 4, 8, 16, 32, 64, 128 and finally 256 settings.',
      'Chaque bouton en plus double le nombre de réglages. Avec un bouton, tu as 2 choix. Avec deux, tu en as 4. Puis tu obtiens 8, 16, 32, 64, 128 et enfin 256 réglages pour huit boutons.',
    ),
  ],
  [
    tr('Can one byte hold any letter?', 'Un octet suffit pour chaque lettre ?'),
    tr(
      'A and B each use one byte in UTF-8. The letter é, stored as a single character, uses two. So “café” written this way needs 1 + 1 + 1 + 2 = 5 bytes.',
      'A et B utilisent chacun un octet en UTF-8. La lettre é écrite en un seul caractère en utilise deux. Pour « café » écrit ainsi, il faut 1 + 1 + 1 + 2 = 5 octets.',
    ),
  ],
  [
    tr('Show a first step', 'Montre-moi le premier pas'),
    tr(
      '32 is too large. Start with 16, then make the missing 3 with the smaller groups.',
      '32 dépasse la cible. Essaie 16, puis cherche comment faire les 3 qui manquent avec les petits groupes.',
    ),
  ],
  [],
  [
    tr('Why turn the five off?', 'Pourquoi éteindre les cinq ?'),
    tr(
      'The sixth switch already provides the full amount. Leaving the five on would add another 31.',
      'Le sixième bouton suffit à lui seul. Si tu laisses les cinq autres allumés, tu ajoutes encore 31.',
    ),
  ],
  [
    tr('How do I count the codes?', 'Comment compter les codes ?'),
    tr(
      'Start with the left switch off. Try each position of the right one. Turn on the left switch and repeat.',
      'Éteins le bouton de gauche. Essaie chaque position du bouton de droite. Allume le bouton de gauche et recommence.',
    ),
  ],
]

function feedback(step: number, t: Trial) {
  const { value, choice } = t
  if (step === 12)
    return passed(step, t)
      ? tr(
          'The first two groups hold 12 lamps. The last lamp belongs on its own. Read across the four switches to get 1, 1, 0, 1.',
          'Les deux premiers groupes réunissent 12 lampes. La dernière va seule, tout à droite. En lisant les quatre boutons, tu obtiens 1, 1, 0, 1.',
        )
      : ''
  if (passed(step, t)) return conclusions[step]
  switch (step) {
    case 1:
      return [
        tr(
          '00 means both off. No lamps are lit.',
          '00 veut dire que les deux boutons sont éteints. Aucune lampe ne brille.',
        ),
        tr(
          '01 means only the right switch is on. One lamp is lit.',
          '01 indique que seul le bouton de droite est allumé. Une lampe brille.',
        ),
        tr(
          '10 means only the left switch is on. Two lamps are lit.',
          '10 indique que seul le bouton de gauche est allumé. Deux lampes brillent.',
        ),
        tr(
          '11 means both switches are on. Two plus one gives three.',
          '11 indique que les deux boutons sont allumés. Deux lampes plus une donnent trois.',
        ),
      ][value]
    case 2:
    case 3: {
      const next = step === 2 ? 4 : 8
      if (choice == null) return ''
      return choice < next
        ? tr(
            `${choice} appears twice. The old switches already make ${choice}. The new switch alone would make it again. Try the next size.`,
            `Tu obtiens deux fois ${choice}. Les anciens boutons suffisent déjà pour faire ${choice}. Le nouveau bouton seul ferait la même chose. Essaie plus grand.`,
          )
        : tr(
            `The first row stops at ${next - 1}. The second starts at ${choice}. You cannot light exactly ${next} lamps. Try a smaller group.`,
            `La première ligne s’arrête à ${next - 1}. La seconde commence à ${choice}. Impossible de faire ${next}. Essaie plus petit.`,
          )
    }
    case 4:
      if (value & 2)
        return tr(
          'You have ' +
            value +
            '. We need both 8 and 4. Keeping the pair would give at least 14. Turn off the pair.',
          'Tu as ' +
            value +
            '. Il nous faut 8 et 4. Avec la paire en plus, on aurait au moins 14. Éteins la paire.',
        )
      if (!(value & 8))
        return tr(
          'Start with 8. The other three groups together only make 4 + 2 + 1 = 7.',
          'Prends le groupe de 8. Les trois autres ensemble ne donnent que 4 + 2 + 1 = 7.',
        )
      if (!(value & 4))
        return value === 8
          ? tr(
              '13 − 8 = 5. The group of 4 fits. Turn it on.',
              '13 − 8 = 5. Le groupe de 4 tient dans ces 5. Allume-le.',
            )
          : tr('You have 9. The group of 4 fills the gap.', 'Tu as 9. Il manque exactement le groupe de 4.')
      return tr(
        '13 − 12 = 1. Skip the pair. Keep its 0 and turn on the single lamp.',
        '13 − 12 = 1. Saute la paire. Laisse son 0 et allume la lampe seule.',
      )
    case 5:
      if (value === 0) return ''
      return value > 14
        ? tr(
            'One lamp too many. Which switch removes just one?',
            'Une lampe de trop. Quel bouton en enlève une seule ?',
          )
        : tr(
            `${value} lit. You need ${14 - value} more. You can trade one group for another.`,
            `Tu as ${value}. Il manque ${14 - value}. Tu peux aussi échanger un groupe contre un autre.`,
          )
    case 6:
      if (choice === 3)
        return tr(
          'You counted the switches that are on. They control groups of different sizes. Add the sizes instead.',
          'Tu as compté les boutons allumés. Ils commandent des groupes différents. Additionne leurs tailles.',
        )
      if (choice === 1011)
        return tr(
          'Here 1011 is a record of four switches. Start with the rightmost digit, worth 1.',
          'Ici, 1011 décrit quatre boutons. Pars du chiffre de droite, qui vaut 1.',
        )
      if (choice === 13)
        return tr(
          '13 would be 1101. Look at where the zero sits in 1011. Which group is off?',
          '13 s’écrirait 1101. Repère la place du zéro dans 1011. Quel groupe reste éteint ?',
        )
      return ''
    case 9:
      if (choice === 255)
        return tr(
          '255 is the last number. Try a shorter line. Tickets 0, 1, 2 and 3 give four tickets even though the last one is 3.',
          '255 est le dernier numéro. Regarde une file plus courte. Les tickets 0, 1, 2 et 3 font quatre tickets, même si le dernier porte le numéro 3.',
        )
      if (choice === 254)
        return tr(
          'From 1 to 255 there are already 255 tickets. Which ticket came before 1?',
          'De 1 à 255 il y a déjà 255 tickets. Lequel venait avant le 1 ?',
        )
      return ''
    case 10:
      if (!t.textMode)
        return tr(
          'Switch to Text. Watch the display while the eight bits stay still.',
          'Passe en mode Texte. Observe le panneau pendant que les huit bits restent identiques.',
        )
      return value === 65
        ? tr(
            'You have A. Keep the 64 and change the small groups on the right.',
            'Tu as A. Garde le 64 et change les petits groupes à droite.',
          )
        : tr(
            'B needs 64 + 2. Leave only those two switches on.',
            'Pour B, il faut 64 + 2. Garde uniquement ces deux boutons allumés.',
          )
    case 13:
      if (choice === 31)
        return tr(
          'The five switches already give 31. The sixth would repeat it.',
          'Les cinq boutons donnent déjà 31. Le sixième ferait doublon.',
        )
      if (choice === 33)
        return tr(
          'Going straight from 31 to 33 would skip a seat.',
          'Passer directement de 31 à 33 laisserait un siège sans numéro.',
        )
      return ''
    case 14:
      if (choice === 2)
        return tr(
          'There are two switches. Each has two positions. Count the different pairs of positions.',
          'Tu as deux boutons. Chacun a deux positions. Compte les paires de positions possibles.',
        )
      if (choice === 3)
        return tr(
          'Remember the night scene. Both switches off is a valid code.',
          'Pense à la nuit. Les deux boutons éteints forment aussi un code.',
        )
      return ''
    case 11:
      if (choice == null) return ''
      return tr(
        `You sent ${addition(value)} = ${value}. The sign needs ${Math.abs(value - 19)} ${value > 19 ? 'less' : 'more'}. Adjust the switches and check again.`,
        `Tu as envoyé ${addition(value)} = ${value}. Il faut ${Math.abs(value - 19)} de ${value > 19 ? 'moins' : 'plus'}. Change le réglage et vérifie à nouveau.`,
      )
    default:
      return ''
  }
}

function helpText(step: number, trial: Trial) {
  if (step === 12) return ''
  if (step === 1) {
    const missing = [0, 1, 2, 3].find((v) => !trial.seen.includes(v))
    if (missing === undefined)
      return tr(
        'If both switches controlled just one lamp, 01 and 10 would each give one lamp. Giving the left switch two lamps lets you tell those two totals apart.',
        'Si chacun des deux boutons commandait une seule lampe, 01 et 10 donneraient tous les deux une lampe. Avec deux lampes à gauche, ces deux réglages donnent des nombres différents.',
      )
    return [
      tr('Switch both groups off.', 'Éteins les deux groupes.'),
      tr('Turn on just the right switch.', 'Allume uniquement le bouton de droite.'),
      tr('Turn on just the left switch.', 'Allume uniquement le bouton de gauche.'),
      tr('Turn both groups on.', 'Allume les deux groupes.'),
    ][missing]
  }
  if (step === 11 && passed(step, trial)) return ''
  return extra[step][1]
}

export function FirstBits({ index, onReady }: { index: number; onReady: (ready: boolean) => void }) {
  const [attempts, save] = useState(() => resume().attempts)
  const step = sequence[index]
  const trial = attempts[step] ?? startTrial(step)
  const { value, seen, choice, hint } = trial
  const solved = passed(step, trial)
  useEffect(() => {
    onReady(solved)
  }, [onReady, solved, index])
  const chapter =
    step === 13 && solved
      ? {
          title: chapters[step].title,
          story: tr(
            'The sixth switch is now available. The two on the far left remain locked. Select a seat and watch which switches the sign uses.',
            'Le sixième bouton est disponible. Les deux à gauche restent bloqués. Choisis un siège et observe les boutons utilisés par le panneau.',
          ),
          task: tr('Compare seats 31, 32 and 33.', 'Compare les sièges 31, 32 et 33.'),
        }
      : chapters[step]
  const explain = feedback(step, trial)
  const help = helpText(step, trial)
  const guessing = step === 2 || step === 3
  const fullByte = step === 9 && seen.includes(255)
  const foundConcert = step === 14 && seen.includes(2)
  const instruction = foundConcert
    ? tr(
        'How many different scenes can you select with just those two switches?',
        'Combien d’ambiances différentes peux-tu choisir avec ces deux boutons ?',
      )
    : fullByte
      ? tr(
          'The last ticket is 255. How many tickets are there, including 0?',
          'Le dernier ticket est le 255. Combien de tickets as-tu en comptant le 0 ?',
        )
      : chapter.task
  const [resetKey, refresh] = useState(0)
  useEffect(() => {
    try {
      sessionStorage.setItem(sessionKey, JSON.stringify({ step, attempts }))
    } catch {
      /* The exercise still works without storage. */
    }
  }, [step, attempts])
  function change(patch: Partial<Trial>) {
    save({ ...attempts, [step]: { ...trial, ...patch } })
  }
  function setValue(n: number) {
    change({
      value: n,
      seen: seen.includes(n) ? seen : [...seen, n],
      ...(step === 1 ? { hint: false } : {}),
      ...(step === 11 ? { choice: undefined, hint: solved ? false : hint } : {}),
    })
  }
  function choose(n: number) {
    if (guessing) change({ choice: n, value: value | answers[step] })
    else if (step === 13) change({ choice: n, value: n === 32 ? 32 : 31 })
    else change({ choice: n })
  }
  const toggle = (w: number) => setValue(value ^ w)
  const panelName =
    step <= 5 || step === 14
      ? tr('Lighting desk', 'Régie lumière')
      : step === 6
        ? tr('Cue sheet', 'Fiche de réglage')
        : step === 7
          ? tr('Electrical signal', 'Signal électrique')
          : step === 10
            ? tr('Text decoder', 'Lecture du texte')
            : step === 11 || step === 13
              ? tr('Seat number', 'Numéro de siège')
              : tr('Number display', 'Afficheur')
  const PanelIcon = step <= 5 || step === 14 ? Lightbulb : CircuitBoard
  return (
    <>
      <div
        key={step}
        className="journeyScene fbBoard"
        data-stage={step}
        role="group"
        aria-label={step === 12 ? tr('3D · From lamps to digits', '3D · Des lampes aux chiffres') : panelName}
      >
        <div className="fbBar">
          <span>
            <PanelIcon size={17} />
            {step === 12 ? tr('3D · From lamps to digits', '3D · Des lampes aux chiffres') : panelName}
          </span>
          <button
            aria-label={tr('Reset this step', 'Réinitialiser cette étape')}
            title={tr('Reset this step', 'Réinitialiser cette étape')}
            onClick={() => {
              refresh(resetKey + 1)
              save({ ...attempts, [step]: startTrial(step) })
            }}
          >
            <RotateCcw size={17} />
          </button>
        </div>
        {step === 12 ? (
          <BinaryTransform key={resetKey} initialFrame={solved ? 1 : 0} done={() => setValue(1)} />
        ) : guessing ? (
          <RangeDemo step={step} trial={trial} setValue={setValue} />
        ) : step === 13 ? (
          <NextSeat trial={trial} setValue={setValue} />
        ) : step === 14 ? (
          <LightingCues value={value} setValue={setValue} />
        ) : step <= 5 ? (
          <LightingDesk step={step} value={value} toggle={toggle} />
        ) : step === 7 ? (
          <Wire on={!!value} flip={() => toggle(1)} />
        ) : (
          <ByteDesk
            step={step}
            trial={trial}
            toggle={toggle}
            solved={solved}
            readAs={(textMode) => change({ textMode })}
          />
        )}
      </div>
      <div className="journeyCopy fbResponse">
        <h2>{chapter.title}</h2>
        <p>{chapter.story}</p>
        <p className="fbTask">{instruction}</p>
        {step === 1 && (
          <div className="fbLog" aria-label={tr('Your lighting log', 'Ta fiche de réglages')}>
            {[0, 1, 2, 3].map((n) => (
              <span key={n} data-found={seen.includes(n)} data-active={n === value}>
                {seen.includes(n) ? (
                  <>
                    <b>{code(n, 2)}</b>
                    <ArrowRight size={14} />
                    {n}
                  </>
                ) : (
                  '?'
                )}
              </span>
            ))}
          </div>
        )}
        {!(step === 13 && solved) &&
          options[step] &&
          (step !== 9 || fullByte) &&
          (step !== 14 || foundConcert) && (
            <div className="fbChoices">
              {options[step].map((n) => (
                <button
                  key={n}
                  aria-pressed={choice === n}
                  data-ok={choice === n && solved}
                  onClick={() => choose(n)}
                >
                  {n}
                  {guessing ? tr(' lamps', ' lampes') : ''}
                </button>
              ))}
            </div>
          )}
        {step === 8 && (
          <button
            className="fbAction"
            aria-pressed={!!trial.padded}
            onClick={() => change({ padded: !trial.padded })}
          >
            <ArrowRightLeft size={17} />
            {trial.padded
              ? tr('Compare with four bits', 'Revoir les quatre bits')
              : tr('Add four zeros on the left', 'Ajouter quatre zéros à gauche')}
          </button>
        )}
        {step === 9 && !fullByte && (
          <button className="fbAction" onClick={() => setValue(255)}>
            {tr('Turn all eight on', 'Tout allumer')}
          </button>
        )}
        {step === 11 && !solved && (
          <button className="fbAction" onClick={() => change({ choice: value, hint: false })}>
            {tr('Check my message', 'Vérifier mon message')}
          </button>
        )}
        <div role="status" aria-atomic="true" className="fbStatus">
          {explain && (
            <div className="fbFeedback" data-ok={solved}>
              {solved ? <Check size={19} strokeWidth={2.6} /> : <Lightbulb size={19} />}
              <p>{explain}</p>
            </div>
          )}
        </div>
        {help && (
          <div className="fbHelp">
            <button aria-expanded={!!hint} onClick={() => change({ hint: !hint })}>
              <CircleHelp size={17} />
              {step === 1 && solved
                ? tr('Why put two lamps on the left?', 'Pourquoi deux lampes à gauche ?')
                : extra[step][0]}
              <ChevronDown size={15} />
            </button>
            {hint && <p>{help}</p>}
          </div>
        )}
      </div>
    </>
  )
}

// Attention: "il" gathers information from Léo and Inès. Scores 1 and 0, values 10 and 2, output 7.85.
export default function scene(kit) {
  const { t, n, colors: c, mix, stagger, bump } = kit
  const X = [-3.45, -1.15, 1.25, 3.55]
  const K = (i) => X[i] - 0.52
  const V = (i) => X[i] + 0.52
  const values = [10, 2]
  const pct = (v) => n(v * 100, 1) + t('%', ' %')
  // The learner can change Léo's score, or raise both scores.
  const leo = kit.smooth(1)
  const shift = kit.smooth(0)

  // Everything stands on one panel: words on top, vectors below them, the calculation at the bottom.
  const panel = kit.wall({ w: 10.4, h: 6.9, at: [0, 0.1] })
  const words = [t('Leo', 'Léo'), t('Ines', 'Inès'), t('he', 'il'), t('is', 'est')].map((text, i) =>
    kit.block({ at: [X[i], 2.95, 0.25], size: [1.96, 0.62, 0.5], face: 'front', text }),
  )
  const rows = X.map((x) =>
    kit.cells({ at: [x, 2.3, 0.2], cols: 4, rows: 1, size: [0.42, 0.5, 0.4], gap: 0.09, color: c.value }),
  )
  const chip = (x, color, text) =>
    kit.block({ at: [x, 1.1, 0.3], size: [0.94, 0.94, 0.6], color, face: 'front', text, textSize: 0.42 })
  const query = chip(X[2], c.compute, 'Q')
  const keys = [0, 1, 3].map((i) => chip(K(i), c.memory, 'K'))
  const vals = [0, 1, 3].map((i, j) => chip(V(i), c.value, j < 2 ? `V\n${values[j]}` : 'V'))
  const probe = kit.block({ at: [X[2], 1.1, 0.95], size: [0.8, 0.8, 0.24], color: c.compute, face: 'front', text: 'Q' })
  // Learned matrices press a row of numbers into a vector.
  const stamp = (x, text) => kit.block({ at: [x, 1.1, 1.5], size: [1.02, 1.02, 0.4], color: c.weight, face: 'front', text, textSize: 0.38 })
  const wq = stamp(X[2], 'Wq')
  const wk = [0, 1].map((i) => stamp(K(i), 'Wk'))
  const wv = [0, 1].map((i) => stamp(V(i), 'Wv'))
  const score = (i, value) => t('score ', 'score ') + n(value, 1)
  const scores = [0, 1].map((i) => kit.token({ at: [K(i), 0.3, 0.6], text: score(i, 1 - i), color: c.compute }))
  const shutter = kit.block({ at: [X[3], 1.1, 0.8], size: [2.2, 1.3, 0.16], color: c.alert, face: 'front', text: t('mask', 'masque') })

  // RoPE: one dial under Q, one under Léo's key.
  const dial = (x, color, text) => {
    const group = kit.group({ at: [x, -1.15, 0.15] })
    kit.block({ parent: group, size: [1.9, 0.16, 1.9], round: true, color: c.deep, turn: [Math.PI / 2, 0, 0] })
    const hand = kit.group({ parent: group, at: [0, 0, 0.2] })
    kit.path([[0, 0, 0], [0, 0.72, 0]], { parent: hand, color, width: 0.06, arrow: true })
    kit.label({ parent: group, at: [0, -1.05, 0], text, color, anchor: 'top', size: 's' })
    return { group, hand }
  }
  const dials = [dial(K(0), c.memory, t('angle of K', 'angle de K')), dial(X[2], c.compute, t('angle of Q', 'angle de Q'))]
  const same = kit.label({ at: [-1.35, -1.15, 0.4], text: [t('same gap, ', 'même écart, '), [t('same score', 'même score'), c.compute]] })

  // One bar per source. Its height first shows exp(score), then its share of the total.
  const base = -2.95
  const tall = 1.85
  const bars = [0, 1].map((i) =>
    kit.block({ at: [V(i), base + tall / 2, 0.3], size: [0.94, tall, 0.6], color: c.compute }),
  )
  const barLabels = [0, 1].map((i) => kit.label({ at: [V(i), base + tall + 0.1, 0.6], anchor: 'bottom', text: 'exp(1)\n2,718' }))
  // The two products stay under their sum, so the whole calculation can be read at the end.
  const out = X[2] + 1.15
  const output = kit.block({ at: [out, -1.3, 0.35], size: [2.6, 1.1, 0.7], color: c.value, face: 'front', text: '7,85', textSize: 0.66 })
  const outputLabel = kit.label({ at: [out, -0.6, 0.7], anchor: 'bottom', size: 's', text: t('what “he” retrieves', 'ce que « il » récupère') })
  const slots = [out - 1.15, out + 1.15]
  const parts = slots.map((x) => kit.token({ at: [x, -2.5, 0.8], text: '10 × 73,1 %' }))

  const top = { on: [words, keys], yaw: -14, pitch: 10 }
  const vectors = { on: [words, keys], yaw: -8, pitch: 7 }
  const compare = { on: [words, keys, vals, query, scores], yaw: 8, pitch: 8 }
  const angles = { on: [keys[0], query, dials.map((d) => d.group)], yaw: 0, pitch: 5 }
  const all = { on: [panel], yaw: -9, pitch: 7, pad: 0.03 }

  return {
    steps: [
      {
        title: t('Three vectors per word', 'Trois vecteurs par mot'),
        beats: [
          {
            shot: top,
            say: t(
              'The word **he** needs to know who it refers to. Each word is already a row of numbers.',
              'Le mot **il** doit trouver de qui on parle. Chaque mot est déjà une ligne de nombres.',
            ),
          },
          {
            shot: vectors,
            say: t(
              'A learned matrix turns the row of **he** into a query **Q**: what this word is looking for.',
              'Une matrice apprise transforme la ligne de **il** en requête **Q** : ce que ce mot cherche.',
            ),
          },
          {
            say: t(
              'Two other matrices give each source a key **K**, its label, and a value **V**, the content it passes on.',
              'Deux autres matrices donnent à chaque source une clé **K**, son étiquette, et une valeur **V**, le contenu à transmettre.',
            ),
          },
        ],
      },
      {
        title: t('Scores, in reading order', 'Des scores dans l’ordre de lecture'),
        beats: [
          {
            shot: compare,
            say: t(
              'Compare Q with each key. Their dot product divided by √d gives a **score**: 1 for Leo, 0 for Ines.',
              'On compare Q à chaque clé. Leur produit scalaire divisé par √d donne un **score** : 1 pour Léo, 0 pour Inès.',
            ),
          },
          {
            say: t(
              'The next word lies in the future. The **causal mask** removes it before any share is computed.',
              'Le mot suivant est dans le futur. Le **masque causal** l’écarte avant le calcul des parts.',
            ),
          },
          {
            shot: angles,
            say: t(
              '**RoPE** rotates Q and K by an angle set by their position. Rotate both equally and their score stays the same.',
              '**RoPE** fait tourner Q et K d’un angle fixé par leur position. Tourne les deux autant : leur score ne change pas.',
            ),
          },
        ],
      },
      {
        title: t('From scores to a mix', 'Des scores au mélange'),
        beats: [
          {
            shot: all,
            say: t(
              '**Softmax** first applies exp. The score 1 becomes 2.718 and the score 0 becomes 1.',
              '**Softmax** applique d’abord exp. Le score 1 devient 2,718 et le score 0 devient 1.',
            ),
          },
          {
            say: t(
              'Divide each number by their sum, 3.718. The shares are **73.1%** and **26.9%**: 100% in total.',
              'On divise chaque nombre par leur somme, 3,718. Les parts valent **73,1 %** et **26,9 %** : 100 % au total.',
            ),
          },
          {
            say: t(
              'Each value counts for its share. 10 × 73.1% + 2 × 26.9% = **7.85**, close to Leo’s value.',
              'Chaque valeur compte selon sa part. 10 × 73,1 % + 2 × 26,9 % = **7,85**, proche de la valeur de Léo.',
            ),
          },
        ],
      },
    ],
    explore: [2, 2, 1],
    hint: t(
      'Change Leo’s score, then add 3 to both scores. Which change leaves the shares alone?',
      'Change le score de Léo, puis ajoute 3 aux deux scores. Quel changement laisse les parts identiques ?',
    ),
    buttons: [
      ...[
        [0, t('Equal scores, equal shares. The output is the average, 6.', 'Scores égaux, parts égales. La sortie est la moyenne, 6.')],
        [1, t('Leo gets 73.1%. The output moves toward 10.', 'Léo reçoit 73,1 %. La sortie se rapproche de 10.')],
        [3, t('Leo gets 95.3%. The output almost equals his value.', 'Léo reçoit 95,3 %. La sortie égale presque sa valeur.')],
      ].map(([value, message]) => ({
        label: t('Leo’s score: ', 'Score de Léo : ') + value,
        on: () => leo.target === value,
        run() {
          leo.to(value)
          kit.say(message)
        },
      })),
      {
        label: t('Add 3 to both scores', 'Ajouter 3 aux deux scores'),
        on: () => shift.target === 3,
        run() {
          shift.to(shift.target ? 0 : 3)
          kit.say(
            t(
              'Both exp values are multiplied by the same number, so their shares do not move.',
              'Les deux exp sont multipliées par le même nombre : les parts ne bougent pas.',
            ),
          )
        },
      },
    ],
    reset() {
      leo.set(1)
      shift.set(0)
    },
    update(k) {
      const s = [leo.value + shift.value, shift.value]
      const e = s.map(Math.exp)
      const share = e.map((v) => v / (e[0] + e[1]))

      // Step 1. Each word becomes numbers, then the matrices press those numbers into Q, K and V.
      const wake = k(0, 0, 0.3, 0.85)
      rows.forEach((row, i) => {
        for (let j = 0; j < 4; j++)
          row.set(j, { stretch: 0.06 + 0.94 * stagger(wake, i, 4) * [1, 0.45, 0.8, 0.3][(i * 3 + j) % 4] })
      })
      words[2].tone(c.compute, k(0, 0, 0.02, 0.2)).glow(bump(k.raw(0, 0), 0.2))
      const press = (tool, made, beat, from, to) => {
        const hit = mix(from, to, 0.45)
        const down = k(0, beat, from, hit)
        const away = k(0, beat, hit, to)
        tool.move(0, mix(1.1, 0, down), mix(0.9, -0.35, down) + 1.3 * away).fade(k(0, beat, from, from + 0.06) * (1 - away))
        made.fade(k(0, beat, hit - 0.01, hit + 0.01))
      }
      press(wq, query, 1, 0.2, 0.8)
      ;[0, 1].forEach((i) => {
        press(wk[i], keys[i], 2, 0.08, 0.5)
        press(wv[i], vals[i], 2, 0.42, 0.88)
      })

      // Step 2. The query visits each key and leaves a score.
      const stops = [X[2], K(0), K(1), X[2]]
      const legs = [k(1, 0, 0.18, 0.36), k(1, 0, 0.5, 0.66), k(1, 0, 0.76, 0.88)]
      const x = legs.reduce((at, leg, i) => mix(at, stops[i + 1], leg), stops[0])
      probe.place(x, 1.1, 0.95 + 0.6 * legs.reduce((sum, v) => sum + 4 * v * (1 - v), 0))
      probe.fade(k(1, 0, 0.12, 0.18) * (1 - k(1, 0, 0.87, 0.92)))
      const found = [k(1, 0, 0.36, 0.44), k(1, 0, 0.66, 0.74)]
      const softmax = k(2, 0, 0, 0.12)
      scores.forEach((label, i) => label.write(score(i, s[i])).fade(found[i]))
      const shut = k(1, 1, 0.3, 0.6)
      const future = k(1, 1, 0.02, 0.16)
      keys[2].fade(future * (1 - 0.9 * shut))
      vals[2].fade(future * (1 - 0.9 * shut))
      words[3].dim(shut)
      rows[3].dim(shut)
      shutter.move(0, mix(2.4, 0, shut)).fade(k(1, 1, 0.24, 0.34))
      if (k.on(1, 1)) kit.focus(0.75 * bump(k.raw(1, 1), 0.12), panel, shutter, words[3], rows[3], keys[2], vals[2])

      // RoPE. Both hands turn by the same angle, so the gap between them stays.
      const show = k(1, 2, 0.12, 0.26) * (1 - softmax)
      const turn = 1.4 * k(1, 2, 0.42, 0.82)
      dials.forEach((d, i) => {
        d.group.fade(show)
        d.hand.turn(0, 0, (i ? 0 : 0.65) - turn)
      })
      same.fade(k(1, 2, 0.8, 0.9) * (1 - softmax))
      if (k.on(1, 2)) kit.focus(0.75 * show, panel, dials.map((d) => d.group), scores[0], keys[0], query, same)

      // Step 3. exp(score), then shares, then the weighted sum.
      const divide = k(2, 1, 0.25, 0.65)
      const largest = Math.max(Math.E, ...e)
      bars.forEach((bar, i) => {
        const grown = k(2, 0, i ? 0.5 : 0.2, i ? 0.8 : 0.5)
        const height = grown * mix(e[i] / largest, share[i], divide)
        bar.stretch(height).fade(k(2, 0, i ? 0.46 : 0.16, i ? 0.52 : 0.22))
        barLabels[i]
          .write(divide < 0.5 ? `exp(${n(s[i], 1)})\n${n(e[i], 3)}` : pct(share[i]))
          .place(V(i), base + tall * height + 0.1, 0.6)
          .fade(grown)
        // V meets its share at the bar, then the product joins the sum.
        const drop = k(2, 2, i ? 0.34 : 0.08, i ? 0.46 : 0.22)
        const slide = k(2, 2, i ? 0.52 : 0.28, i ? 0.68 : 0.44)
        parts[i]
          .write(`${i && slide > 0.5 ? '+ ' : ''}${values[i]} × ${pct(share[i])}`)
          .place(mix(V(i), slots[i], slide), mix(mix(1.1, base + 0.2, drop), -2.5, slide), 0.9)
          .fade(k(2, 2, i ? 0.3 : 0.04, i ? 0.36 : 0.1))
      })
      const poured = [k(2, 2, 0.44, 0.52), k(2, 2, 0.7, 0.8)]
      const total = poured[0] * share[0] * values[0] + poured[1] * share[1] * values[1]
      output.write(poured[0] ? n(total, 2) : '').fade(k(2, 2, 0, 0.1)).glow(bump(k.raw(2, 2, 0.44, 0.95), 0.2))
      outputLabel.fade(k(2, 2, 0.8, 0.9))
      if (k.step === 2) kit.focus(0.6 * softmax, panel, words.slice(0, 2), vals.slice(0, 2), scores, bars, barLabels, parts, output, outputLabel)
    },
  }
}

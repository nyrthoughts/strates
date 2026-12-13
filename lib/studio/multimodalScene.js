export function multimodalScene(api, id, en) {
  const { root, box, group, tag, pickable, line, seek, feedback } = api
  const t = (a, b) => (en ? a : b),
    mint = '#4cecb8',
    blue = '#62cafa',
    orange = '#ff9953',
    paper = '#e3f3ff',
    dark = '#284259'
  const clamp = (x) => Math.max(0, Math.min(1, x)),
    ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
  const camera = [1, 6, 16]
  const format = (x) => x.toLocaleString(en ? 'en-US' : 'fr-FR', { maximumFractionDigits: 2 })
  // A small raster of a mountain reflected in a lake.
  function pixel(x, y) {
    if ((x - 11) ** 2 + (y - 3) ** 2 < 5) return '#ffb055'
    if (y >= 11) return (x + y * 3) % 8 < 3 ? '#43bfd2' : '#137b9c'
    const hill = Math.min(Math.abs(x - 4) + 3, Math.abs(x - 11) + 6)
    if (y >= hill) return y <= 5 ? paper : x <= 4 || x >= 11 ? '#267470' : '#43bb92'
    return y < 5 ? '#367aac' : '#63bdeb'
  }
  if (id === '12-1') {
    const groups = Array.from({ length: 16 }, (_, i) => {
      const g = pickable(group(root), i)
      for (let y = 0; y < 4; y++)
        for (let x = 0; x < 4; x++)
          box(
            g,
            (x - 1.5) * 0.305,
            (1.5 - y) * 0.305,
            0,
            0.29,
            0.29,
            0.18,
            pixel((i % 4) * 4 + x, Math.floor(i / 4) * 4 + y),
            0,
          )
      return g
    })
    const out = Array.from({ length: 16 }, (_, i) => {
      const g = pickable(group(root, 3.1, 2.25 - i * 0.3, 0), i)
      for (let j = 0; j < 6; j++)
        box(
          g,
          (j - 2.5) * 0.49,
          0,
          0,
          0.45,
          0.235,
          0.11 + 0.47 * Math.abs(Math.sin((i + 1) * (j + 1))),
          j % 3 ? blue : mint,
          0,
        )
      return g
    })
    tag(root, -3, 3.19, 0, '16 × 16 px', paper)
    tag(root, 3.1, 3.19, 0, '16 × 6', mint)
    let selected = 5
    function pick(i) {
      selected = Number(i)
      seek(2.64)
      feedback(
        t('Patch ', 'Carré ') +
          (selected + 1) +
          t(
            ' maps 4 × 4 × 3 inputs to six illustrative features.',
            ' transforme 4 × 4 × 3 valeurs en six composantes illustratives.',
          ),
      )
    }
    return {
      camera: [0.5, 3, 15],
      steps: [
        [
          t('Read a grid', 'Lire la grille'),
          t(
            'The mountain has 16 rows and 16 columns. Each pixel has three color channels.',
            'La montagne a 16 lignes et 16 colonnes. Chaque pixel contient trois canaux de couleur.',
          ),
        ],
        [
          t('Separate squares', 'Séparer les carrés'),
          t(
            'Cut squares of side four. The image has four per side, sixteen in total.',
            'Découpe des côtés de quatre pixels. L’image contient quatre carrés par côté, seize en tout.',
          ),
        ],
        [
          t('Project a row', 'Projeter une ligne'),
          t(
            'Select a patch. Its 48 values become six features here. The bars illustrate the output shape.',
            'Choisis un carré. Ses 48 valeurs deviennent six composantes ici. Les barres illustrent la forme de sortie.',
          ),
        ],
        [
          t('Keep the index', 'Garder l’indice'),
          t(
            'Amber marks a patch and its matching row. A position vector can encode its original location.',
            'La couleur orange lie un carré à sa ligne. Un vecteur de position peut indiquer son emplacement initial.',
          ),
        ],
      ],
      update(time) {
        groups.forEach((g, i) => {
          let gap = 1.22 + 0.19 * ease(time - 0.5)
          g.position.set(
            -2.56 + ((i % 4) - 1.5) * gap,
            (1.5 - Math.floor(i / 4)) * gap,
            i === selected ? 0.84 * ease(time - 1) : 0,
          )
          const r = out[i]
          r.scale.x = 0.1 + 0.9 * ease(time * 1.4 - 0.06 * i)
          r.children.forEach((m, j) => m.material.color.set(i === selected ? orange : j % 3 ? blue : mint))
        })
      },
      hint: t(
        'Select the sun or a feature row. Which patch contains the reflection?',
        'Touche le soleil ou une ligne de valeurs. Quel carré contient le reflet ?',
      ),
      pick,
      buttons: [
        [t('Next patch', 'Carré suivant'), () => pick((selected + 1) % 16)],
        [t('Reassemble', 'Réunir'), () => seek(0)],
      ],
      reset() {
        selected = 5
      },
    }
  }
  if (id === '12-2') {
    const center = group(root, -2.7, -1.52, 0)
    for (let j = 0; j <= 5; j++)
      for (const side of [0, 1])
        line(
          center,
          side
            ? [
                [j * 0.84, 0, 0],
                [j * 0.84, 4.2, 0],
              ]
            : [
                [0, j * 0.84, 0],
                [4.2, j * 0.84, 0],
              ],
          dark,
          0.012,
        )
    line(
      center,
      [
        [0, 0, 0.04],
        [4.24, 0, 0.04],
      ],
      blue,
      0.065,
    )
    line(
      center,
      [
        [0, 0, 0.04],
        [0, 4.24, 0.04],
      ],
      mint,
      0.065,
    )
    tag(center, 4.3, -0.42, 0, 'A', blue)
    tag(center, -0.4, 4.12, 0, 'B', mint)
    const ray = group(center, 0, 0, 0.19)
    box(ray, 0.5, 0, 0, 1, 0.092, 0.1, orange, 0)
    const end = pickable(box(center, 0, 0, 0.21, 0.33, 0.33, 0.34, orange), 2)
    const bars = [0, 1].map((i) => {
      tag(root, 2.98 + i * 1.35, -2.04, 0, i ? 'B' : 'A', paper)
      return pickable(box(root, 3 + i * 1.35, 0, 0, 0.91, 1, 0.98, i ? mint : blue), i)
    })
    let x = 3,
      y = 4
    function pick(i) {
      if (+i === 2) [x, y] = [y, x]
      else if (+i === 0) x = (x % 5) + 1
      else y = (y % 5) + 1
      seek(3.35)
      feedback(
        '[' +
          x +
          ', ' +
          y +
          ']   ·   A = ' +
          format(x / Math.hypot(x, y)) +
          '   ·   B = ' +
          format(y / Math.hypot(x, y)),
      )
    }
    return {
      camera,
      steps: [
        [
          t('Set two directions', 'Deux directions'),
          t(
            'A and B are two normalized caption vectors. The image vector is orange.',
            'A et B sont deux vecteurs de légendes normalisés. Le vecteur image est orange.',
          ),
        ],
        [
          t('Measure length', 'Mesurer la longueur'),
          t(
            'Square x and y, add, then take the square root. At [3,4] the length is five.',
            'Élève x et y au carré, additionne et prends la racine. En [3,4], la longueur vaut cinq.',
          ),
        ],
        [
          t('Normalize', 'Normaliser'),
          t(
            'Watch the ray shrink to one grid interval. Its direction remains fixed.',
            'Le rayon se réduit à une unité. Sa direction reste fixe.',
          ),
        ],
        [
          t('Compare scores', 'Comparer les scores'),
          t(
            'Bar heights give cosines with the two axes. Swap coordinates to reverse their rank.',
            'La hauteur donne le cosinus avec chaque axe. Échange les coordonnées pour inverser le classement.',
          ),
        ],
      ],
      hint: t(
        'Try a tie by changing x or y. Tap the orange tip to swap the coordinates.',
        'Cherche une égalité avec x ou y. Touche la pointe orange pour échanger les coordonnées.',
      ),
      update(time) {
        const len = Math.hypot(x, y),
          k = 0.84 * (1 + ease(time - 1.75) * (1 / len - 1))
        ray.scale.x = len * k
        ray.rotation.z = Math.atan2(y, x)
        end.position.set(x * k, y * k, 0.21)
        bars.forEach((b, i) => {
          b.scale.y = (4 * [x, y][i]) / len
          b.position.y = -1.59 + b.scale.y / 2
        })
      },
      pick,
      buttons: [
        ['x + 1', () => pick(0)],
        ['y + 1', () => pick(1)],
        [t('Swap', 'Échanger'), () => pick(2)],
      ],
      reset() {
        x = 3
        y = 4
      },
    }
  }
  if (id === '12-3') {
    let n = 2,
      compress = false
    const blocks = Array.from({ length: 32 }, (_, i) =>
      pickable(
        box(root, ((i % 8) - 3.5) * 1.16, 0.05, (Math.floor(i / 8) - 1.5) * 1.17, 1.03, 0.6, 1.02, dark, 0.07),
        i,
      ),
    )
    const chip = box(root, 0, 0.28, -3, 4.2, 1, 0.94, '#183246')
    tag(root, 0, 1.13, -3, t('Visual projector', 'Projecteur visuel'), paper, 0.46)
    const legends = [t('Image', 'Image'), t('Text', 'Texte'), t('Free', 'Libre')]
    legends.forEach((l, i) => tag(root, (i - 1) * 3.1, -0.04, 3.07, l, [mint, orange, blue][i]))
    const space = () => n * (compress ? 3 : 6)
    const report = () => {
      seek(3.5)
      feedback(
        space() + ' + 8 = ' + (space() + 8) + ' / 32  ·  ' + (24 - space()) + t(' slots left.', ' places libres.'),
      )
    }
    return {
      camera: [1, 11, 13],
      steps: [
        [
          t('Encode images', 'Encoder les images'),
          t(
            'The small model has 32 slots. Each image produces six rows. Count the teal blocks.',
            'Le petit modèle a 32 places. Chaque image produit six lignes. Compte les blocs verts.',
          ),
        ],
        [
          t('Match widths', 'Adapter la largeur'),
          t(
            'The projector changes the width of each row so the decoder can read it.',
            'Le projecteur règle la largeur de chaque ligne pour le décodeur.',
          ),
        ],
        [
          t('Include the question', 'Intégrer la question'),
          t(
            'The eight orange slots contain the question. The remaining slots can hold the answer.',
            'Les huit places orange contiennent la question. Les places restantes peuvent accueillir la réponse.',
          ),
        ],
        [
          t('Compress or remove', 'Comprimer ou retirer'),
          t(
            'Try four images. Compressing pairs of rows creates room for an answer and may remove detail.',
            'Essaie quatre images. Réunir les lignes par paires libère de la place et peut effacer un détail.',
          ),
        ],
      ],
      hint: t(
        'Fit four frames while leaving room for the answer.',
        'Fais tenir quatre images en laissant de la place à la réponse.',
      ),
      update(time) {
        chip.material.emissive.set(time >= 1 && time < 2 ? '#175461' : '#000000')
        blocks.forEach((b, i) => {
          const vision = i < space(),
            text = i < space() + 8
          b.material.color.set(vision ? mint : text ? orange : dark)
          b.position.y = (!text ? -0.24 : 0.08) + (vision ? 0.85 : 0) * Math.sin(Math.PI * clamp(time - 0.044 * i))
        })
      },
      pick: (i) =>
        feedback(legends[+i < space() ? 0 : +i < space() + 8 ? 1 : 2] + ' · ' + (Number(i) + 1) + ' / 32'),
      buttons: [
        [
          t('Add image', 'Ajouter une image'),
          () => {
            n = Math.min(4, n + 1)
            report()
          },
        ],
        [
          t('Remove image', 'Retirer une image'),
          () => {
            n = Math.max(1, n - 1)
            report()
          },
        ],
        [
          t('6 or 3 rows', '6 ou 3 lignes'),
          () => {
            compress = !compress
            report()
          },
        ],
      ],
      reset() {
        n = 2
        compress = false
      },
    }
  }
  let seed = 1
  const dots = Array.from({ length: 256 }, (_, i) => {
    const x = i % 16,
      y = Math.floor(i / 16),
      p = pickable(box(root, (x - 7.5) * 0.39, (7.5 - y) * 0.39, 0, 0.375, 0.375, 0.38, dark, 0), i)
    return { p, color: pixel(x, y) }
  })
  const noise = (i) => Math.sin((i + seed) * 45.184) * 0.5 + 0.5
  return {
    camera: [3, 2, 15],
    steps: [
      [
        t('Inspect noise', 'Inspecter le bruit'),
        t(
          'Independent colored cells hide a known landscape. Change the sample.',
          'Des cellules colorées masquent un paysage connu. Change de tirage.',
        ),
      ],
      [
        t('Estimate structure', 'Estimer la structure'),
        t(
          'A denoiser uses the full noisy grid and a time signal. Here the clean image supplies an illustrative target.',
          'Un débruiteur utilise la grille bruitée et le temps. Ici l’image propre fournit une cible illustrative.',
        ),
      ],
      [
        t('Update in parallel', 'Actualiser en parallèle'),
        t(
          'All cells can change together in one step. The next step consumes the new grid.',
          'Toutes les cellules peuvent évoluer ensemble. L’étape suivante utilise la nouvelle grille.',
        ),
      ],
      [
        t('Check the result', 'Vérifier le résultat'),
        t(
          'A real sampler uses learned estimates. This visualization blends a reference with synthetic noise to show the schedule.',
          'Un vrai échantillonneur utilise des estimations apprises. Cette illustration mélange une référence avec un bruit synthétique.',
        ),
      ],
    ],
    hint: t(
      'Pause at different noise levels. When can you identify the mountain?',
      'Arrête-toi à plusieurs niveaux de bruit. Quand reconnais-tu la montagne ?',
    ),
    update(time) {
      const s = 1 - ease(time / 3.65)
      dots.forEach(({ p, color }, i) => {
        p.position.z = 2.65 * s * (noise(i) - 0.5)
        p.material.color
          .set(color)
          .lerp(new api.T.Color().setRGB(noise(i * 3), noise(i * 3 + 1), noise(i * 3 + 2)), s)
      })
    },
    pick: (i) =>
      feedback(
        t('Pixel at row ', 'Pixel ligne ') +
          (1 + Math.floor(i / 16)) +
          t(', column ', ', colonne ') +
          (1 + (i % 16)),
      ),
    buttons: [
      [
        t('New noise', 'Autre bruit'),
        () => {
          seed += 193
          seek(0.1)
        },
      ],
      [t('Halfway', 'À mi-chemin'), () => seek(1.82)],
      [t('Clean grid', 'Grille propre'), () => seek(3.8)],
    ],
    reset() {
      seed = 1
    },
  }
}

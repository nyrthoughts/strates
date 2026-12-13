import { tr } from '@/lib/locale'
export function systemsScene(api, id) {
  const { T, root, box: B, cyl: C, group: G, tag: L, pickable: hit, feedback: say, seek } = api
  const navy = '#112034',
    graphite = '#253b50',
    steel = '#69889f',
    metal = '#bfd2d6',
    ivory = '#ede8d6',
    pcb = '#086f6a',
    orange = '#ff883d',
    cyan = '#4bd9ff',
    lime = '#61e5aa',
    red = '#ff5656',
    violet = '#b4a2ff',
    gold = '#ffce60'
  const palette = [cyan, orange, lime, violet],
    V = (x, y, z) => new T.Vector3(x, y, z)
  const sat = (x) => Math.min(1, Math.max(0, x)),
    smooth = (x) => {
      x = sat(x)
      return x * x * (3 - 2 * x)
    }
  const mix = (x, y, t) => x + (y - x) * t,
    span = (t, a, b) => smooth((t - a) / (b - a))
  function mesh(p, g, c, x = 0, y = 0, z = 0, emit = 0) {
    const m = new T.Mesh(
      g,
      new T.MeshStandardMaterial({
        color: c,
        metalness: 0.24,
        roughness: 0.43,
        emissive: c,
        emissiveIntensity: emit,
      }),
    )
    p.add(m)
    m.position.set(x, y, z)
    return m
  }
  function lit(p, x, y, z, w, h, d, c) {
    return mesh(p, new T.BoxGeometry(w, h, d), c, x, y, z, 0.68)
  }
  function lamp(p, x, y, z, r, c) {
    return mesh(p, new T.SphereGeometry(r, 12, 8), c, x, y, z, 0.88)
  }
  function lead(p, pts, c, w = 0.047) {
    const curve = new T.CatmullRomCurve3(pts.map((q) => V(...q)))
    const tube =
      api.webgl === false
        ? api.line(
            p,
            curve.getPoints(6).map((v) => v.toArray()),
            c,
            w,
          )
        : mesh(p, new T.TubeGeometry(curve, 36, w, 7, false), c, 0, 0, 0, 0.21)
    return { curve, tube }
  }
  function packet(p, path, color, r = 0.128) {
    const bead = lamp(p, 0, 0, 0, r, color)
    const rim = new T.Mesh(
      new T.SphereGeometry(r * 1.62, 12, 8),
      new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.2, depthWrite: false }),
    )
    if (api.webgl !== false) bead.add(rim)
    return (u, show = true) => {
      bead.visible = show && u >= 0 && u <= 1
      if (bead.visible) path.curve.getPointAt(sat(u), bead.position)
    }
  }
  function deck() {
    B(root, 0, -2.39, 0, 10.55, 0.32, 6.86, navy, 0.14)
    B(root, 0, -2.2, 0, 10.26, 0.08, 6.55, graphite, 0.035)
    for (let i = -4; i <= 4; i++) B(root, i, -2.152, 0, 0.014, 0.01, 6.45, steel, 0)
    for (let i = -3; i <= 3; i++) B(root, 0, -2.152, i, 10.2, 0.01, 0.014, steel, 0)
    for (const s of [-1, 1]) {
      lit(root, s * 4.29, -2.36, 3.433, 1.23, 0.04, 0.02, orange)
      for (const z of [-2.8, 2.8]) C(root, s * 4.71, -2.59, z, 0.23, 0.15, graphite)
    }
  }
  deck()
  // Compact chassis with an open accelerator tray, DIMM banks and illuminated ports.
  function rack(x, z, key, name, c, i = 0) {
    const p = G(root, x, -2.14, z)
    if (key) hit(p, key)
    B(p, 0, 1.75, 0, 1.62, 3.5, 1.42, navy, 0.06)
    B(p, 0, 3.49, 0, 1.66, 0.08, 1.46, steel, 0.02)
    for (const side of [-1, 1]) {
      B(p, 0.775 * side, 1.74, 0.75, 0.085, 3.46, 0.14, metal, 0.01)
      B(p, 0.82 * side, 1.75, -0.4, 0.05, 3.22, 0.18, steel, 0)
      B(p, 0.82 * side, 1.75, 0.3, 0.05, 3.22, 0.18, steel, 0)
    }
    const top = lit(p, 0, 3.29, 0.728, 1.3, 0.08, 0.046, c)
    for (let k = 0; k < 4; k++) {
      const y = 0.25 + 0.316 * k
      B(p, 0, y, 0.77, 1.375, 0.266, 0.16, graphite, 0.015)
      B(p, -0.15, y, 0.858, 0.91, 0.11, 0.03, navy, 0)
      lit(p, 0.545, y, 0.858, 0.128, 0.065, 0.03, k === 3 ? orange : c)
    }
    B(p, 0, 2.876, 0.77, 1.36, 0.47, 0.145, steel, 0.02)
    for (let k = 0; k < 7; k++) B(p, -0.497 + k * 0.164, 2.875, 0.854, 0.092, 0.23, 0.035, navy, 0)
    const drawer = G(p, 0, 1.505, 0.8)
    B(drawer, 0, 0, 0.45, 1.44, 0.09, 1.49, steel, 0.03)
    B(drawer, 0, 0.08, 0.45, 1.34, 0.08, 1.38, pcb, 0.02)
    B(drawer, 0, 0.175, 0.46, 0.75, 0.105, 0.7, navy, 0.015)
    const die = lit(drawer, 0, 0.249, 0.46, 0.52, 0.06, 0.49, c)
    for (const side of [-1, 1])
      for (let j = 0; j < 3; j++) B(drawer, 0.51 * side, 0.169, 0.16 + 0.3 * j, 0.18, 0.123, 0.224, graphite, 0)
    for (let j = 0; j < 8; j++) B(drawer, -0.48 + 0.137 * j, 0.12, 1.125, 0.064, 0.025, 0.11, gold, 0)
    const title = L(p, 0, 3.94, 0, name, c, 0.37)
    return {
      p,
      top,
      drawer,
      die,
      title,
      x,
      z,
      c,
      set: (u) => {
        drawer.position.z = 0.28 + 0.65 * sat(u)
        die.material.emissiveIntensity = 0.28 + sat(u)
        top.material.emissiveIntensity = 0.2 + sat(u)
      },
    }
  }
  function token(parent, c, size = 0.35) {
    const p = G(parent)
    B(p, 0, 0, 0, size, size * 0.7, size, c, 0.05)
    lit(p, 0, 0.36 * size, 0, size * 0.62, 0.024, size * 0.5, ivory)
    return p
  }
  function belt(x, z, len) {
    B(root, x, -1.915, z, len, 0.39, 0.94, navy, 0.045)
    for (let i = 0; i < Math.floor(len * 3); i++) {
      const wheel = C(root, x - len * 0.5 + 0.19 + i / 3, -1.695, z, 0.105, 0.84, i % 3 ? steel : metal)
      wheel.rotation.x = Math.PI / 2
    }
    for (const side of [-1, 1]) B(root, x, -1.7, z + side * 0.48, len, 0.115, 0.061, orange, 0.012)
  }
  if (id[0] === '8') return robot()
  if (id === '7-2') return pages()
  if (id[0] === '7') return service()
  return cluster()

  function cluster() {
    root.scale.setScalar(0.944)
    root.position.y = 0.16
    const project = id === 'project',
      ring = id === '6-1',
      split = id === '6-2',
      over = id === '6-3',
      moe = id === '6-4',
      fault = id === '6-5'
    const names = ring
      ? ['A · 1', 'B · 2', 'C · 3', 'D · 4']
      : moe
        ? ['Expert 1', 'Expert 2', 'Expert 3', 'Expert 4']
        : over
          ? ['Source A', tr('Target A', 'Cible A'), 'Source B', tr('Target B', 'Cible B')]
          : ['GPU 1', 'GPU 2', 'GPU 3', 'GPU 4']
    const racks = names.map((name, i) =>
      rack((i - 1.5) * 2.41, i === 0 || i === 3 ? -0.95 : -1.42, 'rack' + i, name, palette[i], i),
    )
    const sw = G(root, 0, -1.64, 2.33)
    hit(sw, 'switch')
    B(sw, 0, 0, 0, 7.78, 0.92, 1.02, navy, 0.06)
    B(sw, 0, 0.47, 0, 7.62, 0.05, 0.89, steel, 0.01)
    for (let i = 0; i < 16; i++) {
      B(sw, (i - 7.5) * 0.45, 0.02, 0.533, 0.33, 0.3, 0.08, graphite, 0.01)
      lit(sw, (i - 7.5) * 0.45, 0.03, 0.586, 0.183, 0.092, 0.04, palette[Math.floor(i / 4)])
    }
    L(
      sw,
      0,
      -0.13,
      1.06,
      moe
        ? tr('Router', 'Routeur')
        : fault
          ? tr('Checkpoint', 'Sauvegarde')
          : project
            ? tr('16 conversations', '16 conversations')
            : ring
              ? tr('Distributed sum', 'Somme distribuée')
              : tr('Switch', 'Commutateur'),
      ivory,
      0.33,
    )
    const paths = racks.map((r, i) => {
      const x = r.x * 0.747
      const wire = lead(
        root,
        [
          [x, -1.15, 2.33],
          [x, -0.52, 2.12],
          [r.x - 0.35, 0.27, 1.52],
          [r.x - 0.31, 0.73, 0.62],
          [r.x - 0.31, 0.72, r.z + 0.87],
        ],
        r.c,
        0.063,
      )
      return Array.from({ length: 6 }, (_, j) => packet(root, wire, j % 2 ? r.c : ivory, 0.111))
    })
    const loops = racks.map((r, i) => {
      const next = racks[(i + 1) % 4],
        h = i === 3 ? 3 : 2.28
      const path = lead(
        root,
        [
          [r.x + 0.34, 1.37, r.z],
          [r.x + 0.34, h, r.z - 1.15],
          [(r.x + next.x) / 2, h + 0.12, -2.94],
          [next.x - 0.34, h, next.z - 1.15],
          [next.x - 0.34, 1.37, next.z],
        ],
        r.c,
        0.052,
      )
      return Array.from({ length: 3 }, (_, j) => packet(root, path, j ? ivory : r.c))
    })
    const stacks = racks.map((r, i) =>
      Array.from({ length: 8 }, (_, j) => {
        const o = lit(root, r.x + 0.14, -1.78 + j * 0.142, 1.08, 1.08, 0.106, 0.52, palette[(j >> 1) % 4])
        return o
      }),
    )
    const sums = ring ? racks.map((r) => L(root, r.x, 0.23, 1.29, '10', ivory, 0.52)) : []
    const fail = fault ? L(root, racks[2].x, 0.75, 1.22, tr('Offline', 'Hors ligne'), red, 0.39) : null
    const verdict = project
      ? [1, 2, 3, 4].map((n) => {
          const vol = 91.47483648 / n + 8,
            dt = 91.47483648 / (2 * n) + 4 * (n - 1)
          const label =
            vol.toFixed(2).replace('.', tr('.', ',')) +
            tr(' GB · ', ' Go · ') +
            (vol > 80 ? tr('too large', 'trop grand') : dt.toFixed(2).replace('.', tr('.', ',')) + ' ms')
          return L(root, 0, 0.6, 1.53, label, ivory, 0.41)
        })
      : []
    let mode = 0,
      focus = 0
    const steps = ring
      ? [
          [
            tr('Split the arrays', 'Couper les tableaux'),
            tr(
              'Each GPU holds a local array. Divide each array into four chunks so work can progress around the ring.',
              'Quatre GPU possèdent chacun un tableau. Suis une colonne dont les valeurs sont 1, 2, 3 et 4. Les couleurs distinguent les fragments.',
            ),
          ],
          [
            tr('Pass the chunks', 'Faire circuler les fragments'),
            tr(
              'Each card sends a chunk to its neighbor and adds incoming contributions to local values.',
              'Dans cet anneau, chaque carte envoie au voisin et additionne le fragment reçu. Trois échanges suffisent à distribuer les sommes partielles finales.',
            ),
          ],
          [
            tr('Keep one share', 'Garder sa part'),
            tr(
              'After reduce-scatter, each GPU holds the final sum for one chunk. Together they hold the entire result.',
              'Après le Reduce-Scatter, chaque carte détient une partie du résultat. La carte responsable de notre colonne possède 1 + 2 + 3 + 4 = 10.',
            ),
          ],
          [
            tr('Rebuild the sum', 'Reconstruire la somme'),
            tr(
              'During all-gather, reduced chunks circulate until every GPU has the full result.',
              'Pendant l’All-Gather, les fragments réduits circulent sans nouvelle addition. Les quatre GPU finissent avec la même colonne de valeur 10.',
            ),
          ],
        ]
      : split
        ? [
            [
              tr('Distribute inputs', 'Distribuer les entrées'),
              tr(
                'The batch has four groups. Each device processes its own examples. Inspect the state it needs to do this.',
                'Un lot contient quatre groupes de données. En parallélisme de données, chaque GPU traite des exemples différents.',
              ),
            ],
            [
              tr('Count copies', 'Compter les copies'),
              tr(
                'Each pile shows persistent training state on one GPU. Look for repeated data across devices.',
                'Chaque pile représente les états du modèle. En mode répliqué, chaque carte doit les contenir en entier.',
              ),
            ],
            [
              tr('Choose a split', 'Choisir le partage'),
              tr(
                'Try full sharding. Each GPU keeps only part of the parameters, gradients and optimizer state.',
                'Essaie le partage complet. Chaque GPU conserve un quart des états. Les couleurs identifient les fragments.',
              ),
            ],
            [
              tr('Gather on demand', 'Rassembler au bon moment'),
              tr(
                'Upper links carry shards for the current layer. Reconstructing a layer also needs temporary memory.',
                'Les liens supérieurs transportent les fragments pour le calcul d’une couche. Il faut aussi de la mémoire temporaire pendant la reconstruction.',
              ),
            ],
          ]
        : over
          ? [
              [
                tr('Read the two pairs', 'Lire les deux paires'),
                tr(
                  'The left cards compute and then transfer. On the right the first part of the result can leave early.',
                  'Les deux cartes de gauche font un calcul puis un transfert. À droite, la première partie du résultat peut partir plus tôt.',
                ),
              ],
              [
                tr('Start compute', 'Démarrer le calcul'),
                tr(
                  'A rising pile shows progress. Each source takes 8 ms to compute.',
                  'Une pile qui monte représente la progression du travail. Le calcul de chaque source dure 8 ms dans cet exemple.',
                ),
              ],
              [
                tr('Trigger transfers', 'Déclencher les envois'),
                tr(
                  'On the left the 6 ms transfer waits for compute. On the right you can start at 4 ms.',
                  'À gauche, le transfert de 6 ms attend la fin du calcul. À droite, tu peux le lancer dès la quatrième milliseconde.',
                ),
              ],
              [
                tr('Compare finish times', 'Comparer les arrivées'),
                tr(
                  'Compute and communication can overlap when resources allow. Compare the last transfer with the end of computation.',
                  'Le calcul et les transferts peuvent avancer ensemble sur les ressources disponibles. Compare la fin du dernier transfert à celle du calcul.',
                ),
              ],
            ]
          : moe
            ? [
                [
                  tr('Receive twelve tasks', 'Recevoir douze tâches'),
                  tr(
                    'The router receives twelve assignments of equal cost. Colors identify the four destinations.',
                    'Le routeur reçoit douze affectations de même coût. Les couleurs indiquent les quatre destinations.',
                  ),
                ],
                [
                  tr('Send vectors', 'Envoyer les vecteurs'),
                  tr(
                    'Six assignments go to the first expert and two to each of the others. Bright links show traffic.',
                    'Pour cette requête, six affectations partent vers le premier expert et deux vers chacun des autres. Les connexions brillantes matérialisent les échanges.',
                  ),
                ],
                [
                  tr('Wait for the last expert', 'Attendre le dernier expert'),
                  tr(
                    'Each expert handles one assignment per interval. The longest queue sets the finish time.',
                    'Chaque expert traite une affectation par intervalle. La pile la plus longue fixe la fin de cette étape.',
                  ),
                ],
                [
                  tr('Return the results', 'Renvoyer les résultats'),
                  tr(
                    'Vectors return to their origins to combine outputs. Balance the load and compare finish times.',
                    'Les vecteurs repartent vers leurs points de départ pour recombiner les sorties. Essaie une charge équilibrée et compare la fin du calcul.',
                  ),
                ],
              ]
            : fault
              ? [
                  [
                    tr('Advance together', 'Avancer ensemble'),
                    tr(
                      'Four GPUs produce shards of one training state. Piles show accumulated steps.',
                      'Les quatre GPU produisent les fragments d’un même état. Les piles représentent les étapes de travail accumulées.',
                    ),
                  ],
                  [
                    tr('Keep a consistent checkpoint', 'Garder un point cohérent'),
                    tr(
                      'Each participant sends a copy of its state to storage. The checkpoint becomes usable when the last shard arrives.',
                      'Chaque participant envoie une copie de son état vers le stockage. Le dernier fragment rend le point de reprise utilisable.',
                    ),
                  ],
                  [
                    tr('Lose one card', 'Perdre une carte'),
                    tr(
                      'The third card stops responding. Work stalls when the others need its contribution.',
                      'La troisième carte cesse de répondre. La progression s’arrête quand les autres ont besoin de sa contribution.',
                    ),
                  ],
                  [
                    tr('Resume from the last checkpoint', 'Repartir du dernier point'),
                    tr(
                      'The replacement recovers the saved shards. Without a durable checkpoint, the entire group starts over.',
                      'Le remplacement récupère les fragments sauvegardés. Sans point durable, tout le groupe doit repartir de zéro.',
                    ),
                  ],
                ]
              : [
                  [
                    tr('Read the brief', 'Lire le dossier'),
                    tr(
                      'This dense model has 70 billion parameters. In FP8 each weight takes one byte. Start with their total size.',
                      'Le modèle de 70 milliards de paramètres est en FP8. Les poids occupent 70 Go. Chaque carte réserve aussi 8 Go au fonctionnement du service.',
                    ),
                  ],
                  [
                    tr('Add conversations', 'Ajouter les conversations'),
                    tr(
                      'Sixteen histories of 4,096 tokens also need KV storage. Include the reserve before you decide what fits.',
                      'Les 16 historiques de 4 096 tokens ajoutent ensemble 21,47 Go de cache. La pile mélange ces besoins dans un volume total par carte.',
                    ),
                  ],
                  [
                    tr('Split memory', 'Partager la mémoire'),
                    tr(
                      'Change the GPU count. This model assumes even sharding. Inspect the capacity on each card.',
                      'Change le nombre de GPU. Dans cette version simplifiée, le cache et les poids se répartissent idéalement. Les cartes éteintes restent hors du calcul.',
                    ),
                  ],
                  [
                    tr('Compare latency', 'Comparer les délais'),
                    tr(
                      'Each additional GPU contributes bandwidth and adds a communication penalty. Find the trade-off.',
                      'Chaque carte supplémentaire ajoute 4 ms de communication. Un pas doit durer au plus 30 ms. Vérifie ensuite le coût et la qualité sur le banc d’essai.',
                    ),
                  ],
                ]
    const action = ring
      ? tr('Stop after reduction', 'Arrêter après la somme')
      : split
        ? tr('Shard state', 'Partager les états')
        : over
          ? tr('Overlap transfer', 'Recouvrir le transfert')
          : moe
            ? tr('Balance experts', 'Équilibrer les experts')
            : fault
              ? tr('Skip checkpoint', 'Omettre la sauvegarde')
              : ''
    const message = ring
      ? tr(
          'The sum of 10 stays on one card. The other cards still need it for the full result.',
          'La somme 10 reste sur une seule carte. Les autres n’ont reçu que leur propre fragment.',
        )
      : split
        ? tr(
            'Each persistent pile drops to one quarter. Reconstructing a layer still needs space.',
            'Chaque pile persistante tombe à un quart. Les chemins du haut transportent les poids de la couche utile.',
          )
        : over
          ? tr(
              'The right transfer starts at 4 ms. It ends at 10 ms instead of 14 ms.',
              'À droite, le transfert part à 4 ms et finit à 10 ms. À gauche, il finit à 14 ms.',
            )
          : moe
            ? tr(
                'Three assignments per expert cut the longest queue in half.',
                'Trois affectations par expert. Le calcul du plus chargé passe de six à trois intervalles, hors échanges.',
              )
            : tr(
                'Without a durable checkpoint the group loses all progress.',
                'Sans sauvegarde durable, le groupe recommence son travail initial.',
              )
    function count(n) {
      mode = n - 1
      const vol = 91.47483648 / n + 8,
        dt = 91.47483648 / (2 * n) + 4 * (n - 1),
        cost = (4 * n * 1e6 * dt) / (3600 * 16000)
      say(
        n +
          tr(' GPU. ', ' GPU. ') +
          (vol > 80
            ? tr('Memory exceeds 80 GB per GPU.', 'La mémoire dépasse 80 Go par carte.')
            : dt.toFixed(2).replace('.', tr('.', ',')) +
              tr(' ms per token and ', ' ms par token et ') +
              cost.toFixed(2).replace('.', tr('.', ',')) +
              tr(' USD per million under these assumptions.', ' $ par million, sous les hypothèses du projet.')),
      )
      seek(3.68)
    }
    function toggle() {
      mode = 1 - mode
      say(mode ? message : tr('Initial scenario restored.', 'Scénario initial rétabli.'))
      seek(ring ? 3.91 : split ? 2.78 : over ? 2.89 : moe ? 2.17 : 3.58)
    }
    return {
      steps,
      camera: [4.1, 6.2, 13.5],
      buttons: project ? [1, 2, 3, 4].map((n) => [n + ' GPU', () => count(n)]) : [[action, toggle]],
      hint: tr('Select a rack to follow its work.', 'Sélectionne une baie pour suivre son rôle.'),
      pick: (key) => {
        if (key === 'switch')
          return say(
            moe
              ? tr(
                  'The router chooses which experts receive each input.',
                  'Le routeur choisit les destinataires de chaque vecteur.',
                )
              : fault
                ? tr(
                    'Recovery needs a consistent copy of every shard.',
                    'La reprise exige une copie complète de chaque fragment.',
                  )
                : tr(
                    'The front lights show the service workload.',
                    'Les voyants du premier plan représentent les ports de transfert.',
                  ),
          )
        focus = Number(key.slice(-1))
        if (project) return count(focus + 1)
        say(
          names[focus] +
            '. ' +
            (ring
              ? tr(
                  'Inspect the shard before and after the sum.',
                  'Observe son fragment avant et après les échanges.',
                )
              : moe
                ? (mode ? 3 : focus === 0 ? 6 : 2) +
                  tr(' assignments for this expert.', ' affectations pour cet expert.')
                : split
                  ? mode
                    ? tr('One quarter of persistent state stays here.', 'Un quart des états reste ici.')
                    : tr('This card holds all the state.', 'Tous les états sont présents ici.')
                  : fault
                    ? focus === 2
                      ? tr(
                          'This card fails during the simulation.',
                          'Cette carte tombe en panne à la troisième étape.',
                        )
                      : tr(
                          'This card waits for the missing contribution.',
                          'Cette carte doit attendre la troisième carte.',
                        )
                    : focus % 2
                      ? tr('This GPU waits for the transfer.', 'Ce GPU attend le résultat de son voisin.')
                      : tr('This GPU prepares data for transfer.', 'Ce GPU prépare les données à transférer.')),
        )
      },
      reset() {
        mode = focus = 0
      },
      update(t) {
        racks.forEach((r, i) => {
          const enabled = !project || i <= mode,
            down = fault && i === 2 && t >= 2.18 && t < 3.28
          r.p.position.y = -2.14 - (enabled ? 0 : 0.12)
          r.set(!enabled || down ? 0 : 0.47 + 0.25 * Math.sin(8 * t + i) + (focus === i ? 0.27 : 0))
          r.top.material.color.set(down ? red : enabled ? r.c : navy)
          r.top.material.emissive.set(down ? red : enabled ? r.c : navy)
          r.die.visible = enabled && !down
          const load = moe ? (mode ? 3 : i === 0 ? 6 : 2) : 6
          paths[i].forEach((move, j) => {
            let u = t - j * 0.11,
              show = enabled
            if (moe) {
              u = t < 2 ? (t - 0.75 - j * 0.108) * 1.6 : 1 - (t - 3 - j * 0.067) * 1.7
              show = j < load
            } else if (fault) {
              u = t < 3 ? 1 - (t - 1 - j * 0.088) * 2 : (t - 3 - j * 0.058) * 2
              show = !mode
            } else if (over) show = false
            else if (project) {
              u = t < 2 ? t - 0.7 - j * 0.093 : 1 - (t - 2.86 - j * 0.092) * 1.6
            } else if (split) {
              u = t < 1 ? t * 1.8 - j * 0.13 : 1 - (t - 3 - j * 0.07) * 1.5
            } else u = t * 1.75 - j * 0.145
            move(u, show)
          })
          loops[i].forEach((move, j) => {
            if (over) {
              const d = i === 2 && mode ? 4 : 8
              move(((t - 1) * 5 - d) / 6 - j * 0.048, i === 0 || i === 2)
            } else if (ring)
              move(t < 3 ? (t - 1) * 3 - j : (t - 3) * 3 - j, (t >= 1 && t < 2) || (t >= 3 && !mode))
            else
              move(
                (t - 2) * 1.47 - j * 0.24,
                !moe && !fault && enabled && (!project || mode === 3) && (!split || mode === 1),
              )
          })
          stacks[i].forEach((a, j) => {
            a.position.set(r.x + 0.14, -1.405 + j * 0.127, 1.497)
            let n = 0,
              color = r.c
            if (moe)
              n = t < 2 ? Math.floor(load * span(t, 0.9, 1.95)) : Math.max(0, load - Math.floor((t - 2) * 6))
            else if (over)
              n = i % 2 ? 8 * sat(((t - 1) * 5 - (i === 3 && mode ? 4 : 8)) / 6) : 8 * sat(((t - 1) * 5) / 8)
            else if (fault)
              n =
                t < 2.18
                  ? Math.min(8, Math.floor(t * 4))
                  : t < 3.25
                    ? down
                      ? 0
                      : 8
                    : (mode ? 0 : 4) + Math.floor((t - 3.25) * 4)
            else if (split) {
              n = 8 - (mode ? 6 : 0) * span(t, 1.6, 2.48)
              color = mode && t > 2.25 ? r.c : palette[j >> 1]
            } else if (ring) {
              n = 8 - 6 * span(t, 0.98, 2) + (mode ? 0 : 6) * span(t, 3, 4)
              color = palette[(i + (j >> 1)) % 4]
            } else {
              n = (8 + (70 + 21.47483648 * span(t, 0.9, 1.75)) / (mode + 1)) / 10
              color = j === 0 ? metal : j < 1 + 7 / (mode + 1) ? cyan : orange
            }
            a.visible = enabled && j < n
            a.scale.y = sat(n - j) || 0.01
            a.material.color.set(color)
            a.material.emissive.set(color)
            if (project && mode === 0 && j === 7 && n > 8) {
              a.material.color.set(red)
              a.material.emissive.set(red)
              a.scale.y = 1 + (n - 8) * 2
            }
          })
          if (ring) sums[i].visible = t >= 2 && (i === 0 || (!mode && t >= 3 + i * 0.29))
        })
        verdict.forEach((v, i) => (v.visible = i === mode && t > 1.75))
        if (fail) fail.visible = t >= 2.18 && t < 3.28
      },
    }
  }
  function service() {
    const queue = id === '7-1',
      draft = id === '7-3',
      money = id === '7-4',
      rl = id === '7-5'
    const titles = queue
      ? [tr('Queue', 'File d’attente'), tr('Active batch', 'Lot actif'), tr('Replies', 'Réponses')]
      : draft
        ? [tr('Draft', 'Brouillon'), tr('Verification', 'Vérification'), tr('Output', 'Sortie')]
        : money
          ? [tr('Inputs', 'Entrées'), tr('Inference', 'Inférence'), tr('Useful answers', 'Réponses utiles')]
          : [tr('Generation', 'Génération'), tr('Verification', 'Vérification'), tr('Training', 'Apprentissage')]
    const stations = titles.map((s, i) => rack((i - 1) * 3.6, -1.52, 'node' + i, s, palette[i]))
    const pipes = []
    for (let i = 0; i < 3; i++) {
      const a = stations[i],
        b = stations[(i + 1) % 3]
      const path = lead(
        root,
        [
          [a.x + 0.39, 1.39, a.z],
          [a.x + 0.39, 1.97, a.z - 0.46],
          [(a.x + b.x) * 0.5, i === 2 ? 3 : 2.47, i === 2 ? -2.22 : -1.86],
          [b.x - 0.39, 1.97, b.z - 0.46],
          [b.x - 0.39, 1.39, b.z],
        ],
        a.c,
        0.07,
      )
      path.tube.visible = i < 2 || rl
      pipes.push(Array.from({ length: 5 }, (_, j) => packet(root, path, j % 2 ? ivory : a.c, 0.14)))
      lead(
        root,
        [
          [a.x - 0.48, 0.72, -0.68],
          [a.x - 1.07, 0.27, 0.01],
          [a.x - 0.77, -1.2, 0.57],
          [a.x, -1.8, 0.64],
        ],
        a.c,
        0.064,
      )
    }
    belt(0, 1.76, 9.55)
    const carriers = Array.from({ length: 5 }, (_, i) => {
      const p = G(root)
      B(p, 0, 0, 0, 0.78, 0.105, 0.76, metal, 0.04)
      const parts = Array.from({ length: 4 }, (_, j) => {
        const a = token(p, j === 0 ? cyan : gold, 0.59)
        a.position.y = 0.27 + j * 0.462
        return a
      })
      const led = lit(p, 0, 0.07, 0.382, 0.58, 0.066, 0.05, cyan)
      hit(p, 'unit' + i)
      return { p, parts, led }
    })
    const notes = (
      queue
        ? [tr('Waiting', 'En attente'), tr('1 free slot', '1 place libre'), tr('Full batch', 'Lot complet')]
        : draft
          ? [
              tr('4 proposals', '4 propositions'),
              tr('Reject token 3', 'Rejet au mot 3'),
              tr('4 accepted + 1', '4 validés + 1'),
            ]
          : money
            ? [
                tr('Single attempt', 'Essai unique'),
                tr('Cost × 3', 'Coût × 3'),
                tr('1 answer selected', '1 réponse retenue'),
              ]
            : [tr('4 answers', '4 réponses'), '1   0   1   0', tr('Weights updated', 'Poids mis à jour')]
    ).map((s, i) => L(root, (i - 1) * 3.5, 0.44, 1.8, s, palette[i], 0.35))
    const steps = queue
      ? [
          [
            tr('Watch arrivals', 'Observer les arrivées'),
            tr(
              'Two requests enter together. A third waits. Each occupied slot carries one conversation.',
              'Deux demandes entrent ensemble. La troisième attend sur le convoyeur. Le temps passé ici compte dans le délai avant la première réponse.',
            ),
          ],
          [
            tr('Handle different lengths', 'Traiter des longueurs différentes'),
            tr(
              'One reply finishes early. Watch what happens to its slot while the other keeps growing.',
              'Une réponse se termine vite. La seconde demande quatre étapes. Les blocs jaunes figurent ses tokens supplémentaires.',
            ),
          ],
          [
            tr('Reuse the slot', 'Récupérer la place'),
            tr(
              'A fixed batch leaves the slot idle. Continuous batching can admit a waiting request between steps.',
              'Avec un lot fixe, la place libérée reste vide jusqu’à la fin du lot. Active le lot continu pour admettre la troisième requête plus tôt.',
            ),
          ],
          [
            tr('Compare departures', 'Comparer les sorties'),
            tr(
              'The short request leaves first. Compare when the last request can finish in the two scenarios.',
              'La requête courte repart, puis la longue. Le lot continu peut réduire l’attente de la suivante si la mémoire et le budget de calcul le permettent.',
            ),
          ],
        ]
      : draft
        ? [
            [
              tr('Draft a continuation', 'Proposer une suite'),
              tr(
                'A small model proposes four tokens sequentially. The target model still has to check them.',
                'Un petit modèle produit quatre tokens candidats dans l’ordre. Ils circulent vers le modèle cible.',
              ),
            ],
            [
              tr('Verify positions', 'Vérifier les positions'),
              tr(
                'The larger model processes the proposal in parallel. Each position sees only its prefix.',
                'Le grand modèle reçoit toute la proposition. Il évalue chaque position avec son préfixe. Ici, on garde le token le plus probable.',
              ),
            ],
            [
              tr('Stop at the first rejection', 'Couper au premier désaccord'),
              tr(
                'If the third token fails the check, keep the first two. Later proposals depended on the rejected token.',
                'Si le troisième token est rejeté, le quatrième a été calculé sur une mauvaise suite. Observe les deux blocs qui quittent le tapis.',
              ),
            ],
            [
              tr('Emit the valid prefix', 'Émettre le préfixe valide'),
              tr(
                'Green shows a correction. If the whole draft passes, the target can add a fifth token. Compare both cases.',
                'Le bloc vert est la correction de la cible. Si tout le brouillon passe, la cible peut ajouter un cinquième token. Compare les deux cas.',
              ),
            ],
          ]
        : money
          ? [
              [
                tr('Choose a unit of work', 'Choisir une unité de travail'),
                tr(
                  'One request arrives. Decide whether you care about cost per attempt or per useful answer.',
                  'Une demande arrive sur le tapis. On compare le coût de plusieurs essais sur cette même demande.',
                ),
              ],
              [
                tr('Pay for generations', 'Payer les générations'),
                tr(
                  'Each stack represents a candidate. Generating three attempts can cost three times as much as one.',
                  'Chaque pile représente une réponse de même longueur. Le serveur lit les poids et produit tous les tokens de chaque candidat.',
                ),
              ],
              [
                tr('Evaluate the result', 'Évaluer le résultat'),
                tr(
                  'A verifier selects an answer. Count outcomes that meet the requirement, even when you generated multiple candidates.',
                  'Le vérificateur retient une réponse correcte dans le délai, si elle existe. Les autres candidats coûtent aussi du calcul.',
                ),
              ],
              [
                tr('Count useful results', 'Compter les résultats utiles'),
                tr(
                  'The first attempt already succeeds here. Three attempts triple generation spending for the same useful result.',
                  'Dans cet exemple le premier essai réussit déjà. Multiplier les essais triple la dépense de génération pour un seul résultat utile.',
                ),
              ],
            ]
          : [
              [
                tr('Sample a group', 'Échantillonner un groupe'),
                tr(
                  'One prompt produces four responses. Training compares their scores within the group.',
                  'La même consigne produit quatre réponses indépendantes. Les liens au-dessus des cartes transportent les trajectoires.',
                ),
              ],
              [
                tr('Score the answers', 'Noter les réponses'),
                tr(
                  'A verifier assigns each answer a score. Follow the feedback to training.',
                  'Le vérificateur attribue un point aux réponses correctes et zéro aux autres. Les voyants verts marquent les réussites.',
                ),
              ],
              [
                tr('Compare with the group', 'Comparer au groupe'),
                tr(
                  'Scores 1, 0, 1, 0 give an average of 0.5. Which responses score above it?',
                  'Les scores 1, 0, 1, 0 donnent une moyenne de 0,5. Les réponses au-dessus de cette moyenne reçoivent un signal relatif positif.',
                ),
              ],
              [
                tr('Update the policy', 'Actualiser la politique'),
                tr(
                  'Different scores supply a contrast for learning. New weights return to the generator along the upper link.',
                  'Quand les scores diffèrent, l’entraînement peut exploiter le contraste. Les nouveaux poids retournent au générateur par le lien supérieur.',
                ),
              ],
            ]
    let mode = false
    const action = queue
      ? tr('Enable continuous batching', 'Activer le lot continu')
      : draft
        ? tr('Accept all four', 'Accepter les quatre')
        : money
          ? tr('Try three answers', 'Essayer trois réponses')
          : tr('Set all scores to 1', 'Mettre tous les scores à 1')
    function change() {
      mode = !mode
      say(
        !mode
          ? tr('Initial scenario restored.', 'Scénario de départ rétabli.')
          : queue
            ? tr(
                'The third request can enter as soon as a slot opens.',
                'Le troisième dossier peut entrer avant la fin de la deuxième réponse.',
              )
            : draft
              ? tr(
                  'All four positions pass. The target adds a fifth token.',
                  'Les quatre positions passent. Le cinquième token vient du modèle cible.',
                )
              : money
                ? tr(
                    'Three answers cost three times as much to generate here.',
                    'Trois réponses demandent trois fois les tokens générés. Ici, une seule est livrée.',
                  )
                : tr(
                    'All four answers tie. Their relative reward signal disappears.',
                    'Les quatre réponses sont justes. Leur différence à la moyenne est nulle, donc ce groupe ne fournit pas de signal relatif.',
                  ),
      )
      seek(queue ? 2.65 : draft ? 3.55 : money ? 1.95 : 2.51)
    }
    return {
      steps,
      camera: [3.65, 5.58, 13.55],
      buttons: [[action, change]],
      hint: tr(
        'Select a rack to identify its role.',
        'Clique sur une baie pour identifier son rôle. Un clic sur un bloc change le scénario.',
      ),
      pick: (k) => (k.startsWith('node') ? say(titles[+k.slice(-1)] + '. ' + steps[+k.slice(-1)][1]) : change()),
      reset() {
        mode = false
      },
      update(t) {
        stations.forEach((a, i) => a.set(0.29 + 0.7 * span(t, i, i + 0.45) * (1 - span(t, i + 1.2, i + 1.95))))
        pipes.forEach((moves, i) =>
          moves.forEach((move, j) =>
            move((t - (i === 2 ? 3 : i + 0.27) - j * 0.077) * 1.4, i !== 2 || (rl && !mode)),
          ),
        )
        carriers.forEach(({ p, parts, led }, i) => {
          let n = 1,
            x = -3.96 + i * 0.78,
            y = -1.49,
            z = 1.76,
            c = cyan
          if (queue) {
            const start = [0.23, 0.09, mode ? 1.96 : 3.25][i] ?? 10
            const end = [1.5, 3.04, mode ? 3.6 : 4.75][i] ?? 12
            p.visible = i < 3
            x = mix(-2.29 - i * 0.92, [0.25, 1.19, 0.25][i] || 0, span(t, start, start + 0.55))
            x = mix(x, [4.24, 3.26, 2.28][i] || 0, span(t, end, end + 0.38))
            n =
              i === 1
                ? 1 + Math.floor(3 * span(t, 0.85, 2.94))
                : i === 2
                  ? 1 + Math.floor(2 * span(t, start + 0.6, end))
                  : 1
            c = t >= end ? lime : palette[i % 4]
            if (i === 0) {
              z -= 0.85 * (span(t, 1.49, 1.61) - span(t, 1.8, 1.91))
              y += 0.46 * (span(t, 1.49, 1.61) - span(t, 1.8, 1.91))
            }
          } else if (draft) {
            const bad = !mode && i >= 2 && i < 4,
              extra = i === 4
            p.visible = (i < 4 && t >= i * 0.19 && (!bad || t < 2.85)) || (extra && t >= 2.72)
            x = mix(-4.35 + i * 0.86, -1.36 + i * 0.86, span(t, 0.84, 1.56))
            if (extra) x = mode ? 2.08 : 0.36
            if (bad) {
              z += 1.1 * span(t, 2.2, 2.65)
              y -= 0.87 * span(t, 2.53, 2.85)
              p.scale.setScalar(1 - span(t, 2.6, 2.85))
            }
            if (!bad)
              x = mix(x, 4.18 - (mode ? 4 : 2) * 0.86 + (extra ? (mode ? 4 : 2) : i) * 0.86, span(t, 3.02, 3.78))
            c = extra ? lime : bad && t >= 2.09 ? red : t >= 1.87 ? cyan : orange
          } else if (money) {
            p.visible = i === 0 || (mode && i < 3 && t >= 0.56 && t < 2.85)
            x = mix(-3.9, -0.89 + i * 0.92, span(t, 0.53, 1.43))
            n = 1 + Math.floor(3 * span(t, 0.94, 1.85))
            if (i === 0) x = mix(x, 3.77, span(t, 2.49, 3.67))
            else {
              z += 1.12 * span(t, 2.18, 2.61)
              p.scale.setScalar(1 - span(t, 2.6, 2.85))
            }
            c = t < 2.17 ? cyan : i === 0 ? lime : red
          } else {
            p.visible = i < 4
            x = mix(-4.32 + i * 0.86, -1.32 + i * 0.86, span(t, 0.56, 1.31))
            x = mix(x, 1.67 + i * 0.86, span(t, 2.15, 2.92))
            c = t < 1.26 ? cyan : mode || i % 2 === 0 ? lime : red
            y += 0.26 * (mode || i % 2 === 0 ? 1 : 0) * span(t, 1.4, 1.9)
          }
          p.position.set(x, y, z)
          led.material.color.set(c)
          led.material.emissive.set(c)
          parts.forEach((part, j) => {
            part.visible = j < n
            if (j === 0) part.children[0].material.color.set(c)
          })
        })
        notes[0].visible = t < 1
        notes[1].visible = queue
          ? t > 1.83 && t < (mode ? 2.05 : 3.21)
          : draft
            ? t > 2 && !mode && t < 2.76
            : money
              ? mode && t > 1.02 && t < 2.5
              : !mode && t > 1.37 && t < 2.5
        notes[2].visible = queue
          ? t > 2.56 && mode && t < 3.04
          : draft
            ? mode && t > 3.15
            : money
              ? t > 3.46
              : !mode && t > 3.52
      },
    }
  }
  function pages() {
    let shared = false
    const base = G(root, 0, -1.59, 0)
    B(base, 0, 0, 0, 8.97, 0.32, 5.46, pcb, 0.1)
    for (const s of [-1, 1]) {
      B(base, s * 3.62, 0.29, 0, 1.24, 0.32, 4.89, navy, 0.06)
      for (let i = 0; i < 6; i++) B(base, s * 3.62, 0.5, (i - 2.5) * 0.76, 0.94, 0.21, 0.57, graphite, 0.03)
      L(base, s * 3.56, 1.58, -1.45, s < 0 ? 'A · 11 tokens' : 'B · 14 tokens', s < 0 ? cyan : orange, 0.38)
    }
    for (let i = 0; i < 34; i++) B(base, (i - 16.5) * 0.221, 0.17, 2.54, 0.134, 0.04, 0.32, gold, 0)
    const cells = Array.from({ length: 8 }, (_, i) => {
      const x = ((i % 4) - 1.5) * 1.35,
        z = i < 4 ? -1.12 : 1.12,
        p = G(base, x, 0.28, z)
      B(p, 0, 0, 0, 1.21, 0.19, 1.65, navy, 0.035)
      for (let k = 0; k < 4; k++) B(p, (k - 1.5) * 0.24, 0.12, 0.0, 0.16, 0.05, 1.29, steel, 0.01)
      const holds = Array.from({ length: 4 }, (_, j) =>
        lit(p, 0, 0.38, (j - 1.5) * 0.355, 0.92, 0.33, 0.297, i < 3 ? cyan : orange),
      )
      hit(p, 'block' + i)
      return { p, holds }
    })
    const links = []
    for (let i = 0; i < 7; i++) {
      const source = i < 3 ? -1 : 1,
        c = source === -1 ? cyan : orange
      function connect(dst, dual = false) {
        const [x, z] = [cells[dst].p.position.x, cells[dst].p.position.z]
        const start = (i < 3 ? i - 1 : i - 4.5) * 0.75
        const path = lead(
          base,
          [
            [3.62 * source, 0.61, start],
            [3.04 * source, 1.53, start],
            [(x + 3 * source) * 0.5, 2.38 + i * 0.12, z],
            [x, 0.89, z],
          ],
          c,
          0.035,
        )
        links.push({ i, dual, path, move: packet(base, path, c, 0.107) })
      }
      connect(i)
      if (i === 3 || i === 4) connect(i - 3, true)
    }
    const steps = [
      [
        tr('Allocate on demand', 'Réserver à la demande'),
        tr(
          'The central chips represent physical cache blocks. A occupies eleven positions across three four-token blocks.',
          'Les puces centrales représentent des blocs de quatre emplacements. La séquence A demande onze positions. Trois blocs suffisent.',
        ),
      ],
      [
        tr('Add a second sequence', 'Ajouter une deuxième séquence'),
        tr(
          'B fills fourteen positions. Without sharing it needs four additional blocks.',
          'La séquence B occupe quatorze positions dans quatre blocs. Les couleurs distinguent les données des deux conversations.',
        ),
      ],
      [
        tr('Recognize a shared prefix', 'Reconnaître un préfixe'),
        tr(
          'The first eight tokens have identical context. Under matching model and position settings they can share two full blocks.',
          'Les huit premiers tokens ont le même historique. Active le partage pour que B réutilise les deux blocs de A.',
        ),
      ],
      [
        tr('Count free blocks', 'Compter les blocs libres'),
        tr(
          'Look for exposed contacts on unused blocks. The last block of each sequence stays partly empty. The savings come from the common prefix.',
          'Observe les contacts métalliques des blocs libres. Le dernier bloc de chaque séquence reste incomplet. La mémoire gagnée provient du préfixe commun.',
        ),
      ],
    ]
    function change() {
      shared = !shared
      say(
        shared
          ? tr(
              'Five physical blocks instead of seven. A and B both read the first two green blocks.',
              'Cinq blocs physiques au lieu de sept. Les deux premiers blocs verts sont lus par A et B.',
            )
          : tr(
              'Seven physical blocks. Each sequence owns a copy.',
              'Sept blocs physiques. Chacune des deux séquences garde sa copie du préfixe.',
            ),
      )
      seek(3.38)
    }
    return {
      steps,
      camera: [4.2, 9.7, 10],
      buttons: [[tr('Share prefix', 'Partager le préfixe'), change]],
      hint: tr('Select a block to check its occupancy.', 'Clique sur un bloc pour connaître son contenu.'),
      reset() {
        shared = false
      },
      pick: (key) => {
        const a = cells[+key.slice(-1)],
          n = a.holds.filter((h) => h.visible).length
        say(
          n
            ? n + tr(' positions used out of 4 in this block.', ' positions occupées sur 4 dans ce bloc.')
            : tr(
                'This block is available for another sequence.',
                'Ce bloc est disponible pour une nouvelle allocation.',
              ),
        )
      },
      update(t) {
        const use = shared && t >= 2.21
        cells.forEach(({ p, holds }, i) => {
          const free = i === 7 || (use && (i === 3 || i === 4))
          const start = i < 3 ? i * 0.237 : 1 + (i - 3) * 0.18
          const color = use && i < 2 ? lime : i < 3 ? cyan : orange
          holds.forEach((h, j) => {
            const u = span(t, start + j * 0.055, start + 0.18 + j * 0.055)
            h.visible = !free && u > 0 && j < (i === 2 ? 3 : i === 6 ? 2 : 4)
            h.position.y = 0.38 + 1.54 * (1 - u)
            h.material.color.set(color)
            h.material.emissive.set(color)
          })
        })
        links.forEach(({ i, dual, path, move }) => {
          const active = i === 3 || i === 4 ? dual === use : !dual
          path.tube.visible = active && (i < 3 || t >= 0.91)
          move((t * 1.92 + i * 0.213) % 1, path.tube.visible)
        })
      },
    }
  }
  function robot() {
    const timing = id === '8-1',
      demo = id === '8-2',
      slide = id === '8-3',
      heat = id === '8-4'
    let option = false,
      flipped = false
    B(root, 0, -1.92, 0, 9.86, 0.39, 5.9, steel, 0.06)
    B(root, 0, -1.685, 0, 9.75, 0.08, 5.8, graphite, 0.025)
    // Workcell, status strip and the three sorting pads.
    for (let i = -6; i <= 6; i++) B(root, i * 0.71, -1.64, 0.16, 0.017, 0.006, 5.2, steel, 0)
    for (let i = -3; i <= 3; i++) B(root, 0, -1.64, i * 0.75, 9.5, 0.006, 0.017, steel, 0)
    const x0 = -2.4,
      x1 = -0.54,
      x2 = 2.67,
      z0 = 1.4
    if (timing) B(root, -3.81, -1.605, z0, 1.27, 0.078, 1.58, navy, 0.05)
    for (const x of [x0, x1, x2]) {
      B(root, x, -1.605, z0, 1.56, 0.078, 1.58, navy, 0.05)
      for (let j = 0; j < 4; j++) {
        const g = G(root, x, -1.55, z0)
        g.rotation.y = (j * Math.PI) / 2
        B(g, 0, 0, 0.731, 1.42, 0.061, 0.05, x === x2 ? lime : metal, 0.012)
      }
    }
    const cubes = [cyan, orange].map((c, i) => {
      const g = G(root)
      hit(g, 'cube' + i)
      B(g, 0, 0, 0, 0.74, 0.74, 0.74, c, 0.056)
      for (const s of [-1, 1]) B(g, 0, 0.372, s * 0.19, 0.39, 0.014, 0.023, ivory, 0)
      return g
    })
    L(root, x2, -1.43, 2.68, tr('Target', 'Cible'), lime, 0.38)
    L(root, -2.17, -1.43, 2.68, tr('Unsorted', 'À trier'), ivory, 0.38)
    // A hinged, two-link vertical arm. Inverse kinematics preserves the link lengths.
    const base = G(root, 0, -1.64, -1.49)
    C(base, 0, 0.122, 0, 0.97, 0.24, navy)
    C(base, 0, 0.307, 0, 0.81, 0.14, metal)
    C(base, 0, 0.432, 0, 0.754, 0.126, orange)
    C(base, 0, 0.546, 0, 0.64, 0.111, navy)
    for (let i = 0; i < 8; i++)
      C(base, 0.865 * Math.cos(i * 0.7854), 0.25, 0.865 * Math.sin(i * 0.7854), 0.054, 0.07, metal)
    const pivot = G(base, 0, 0.642, 0)
    B(pivot, 0, 0.31, 0, 0.77, 0.85, 0.81, ivory, 0.1)
    hit(pivot, 'arm')
    const shoulder = V(0, -0.361, -1.49),
      sizeA = 2.52,
      sizeB = 2.65
    function hinge(radius) {
      const p = G(root)
      hit(p, 'arm')
      for (const [dx, r, w, c] of [
        [0, radius, 0.75, graphite],
        [-0.39, radius * 0.82, 0.09, orange],
        [0.39, radius * 0.82, 0.09, orange],
        [0.458, radius * 0.5, 0.06, metal],
        [-0.458, radius * 0.5, 0.06, metal],
        [0.5, radius * 0.31, 0.046, navy],
        [-0.5, radius * 0.31, 0.046, navy],
      ]) {
        C(p, dx, 0, 0, r, w, c).rotation.z = Math.PI / 2
      }
      return p
    }
    const joints = [hinge(0.48), hinge(0.398), hinge(0.282)]
    function link(len, width) {
      const g = G(root)
      B(g, 0, len * 0.5, 0, width, len - 0.32, width * 0.84, ivory, 0.089)
      B(g, 0, len * 0.53, 0, width + 0.022, len * 0.44, width * 0.87, orange, 0.058)
      B(g, 0, len * 0.53, width * 0.43, width * 0.47, len * 0.264, 0.088, graphite, 0.028)
      for (let i = -2; i <= 2; i++)
        B(g, 0, len * 0.53 + i * 0.099, width * 0.479, width * 0.33, 0.028, 0.046, metal, 0)
      for (const s of [-1, 1]) {
        C(g, s * width * 0.54, len * 0.5, 0, 0.048, len * 0.76, steel)
        C(g, s * width * 0.54, len * 0.66, 0, 0.071, len * 0.391, navy)
      }
      lead(
        g,
        [
          [0, 0.1, -0.15],
          [0, len * 0.27, -0.48],
          [0, len * 0.63, -0.49],
          [0, len - 0.05, -0.22],
        ],
        graphite,
        0.065,
      )
      return hit(g, 'arm')
    }
    const links = [link(sizeA, 0.68), link(sizeB, 0.519)]
    const gripper = G(root)
    hit(gripper, 'hand')
    C(gripper, 0, -0.194, 0, 0.215, 0.276, graphite)
    B(gripper, 0, -0.327, 0, 1.43, 0.166, 0.356, metal, 0.035)
    const jaws = [-1, 1].map((s) => {
      const jaw = G(gripper)
      B(jaw, 0, -0.604, 0, 0.136, 0.561, 0.309, navy, 0.028)
      B(jaw, -s * 0.079, -0.76, 0, 0.047, 0.202, 0.288, orange, 0.015)
      B(jaw, 0, -0.397, 0, 0.22, 0.21, 0.389, graphite, 0.025)
      return jaw
    })
    const up = V(0, 1, 0),
      right = V(1, 0, 0)
    function pose(w) {
      const d = w.clone().sub(shoulder),
        len = d.length(),
        u = d.normalize()
      const a = (sizeA * sizeA - sizeB * sizeB + len * len) / (2 * len),
        h = Math.sqrt(Math.max(0, sizeA * sizeA - a * a))
      const normal = up.clone().addScaledVector(u, -u.y).normalize()
      const elbow = shoulder.clone().addScaledVector(u, a).addScaledVector(normal, h)
      const points = [shoulder, elbow, w]
      const yaw = Math.atan2(w.x, w.z - shoulder.z)
      pivot.rotation.y = yaw
      joints.forEach((j, i) => {
        j.rotation.y = yaw
        j.position.copy(points[i])
      })
      links.forEach((g, i) => {
        g.position.copy(points[i])
        const axis = points[i + 1].clone().sub(points[i]).normalize()
        const side = right.clone().applyAxisAngle(up, yaw)
        g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(side, axis, side.clone().cross(axis)))
      })
      gripper.position.copy(w)
    }
    const eye = G(root, -4.01, -1.64, -1.78)
    hit(eye, 'eye')
    B(eye, 0, 0.11, 0, 0.81, 0.19, 0.87, navy)
    C(eye, 0, 1.85, 0, 0.107, 3.64, metal)
    B(eye, 0.41, 3.62, 0, 1.03, 0.201, 0.259, orange)
    const cam = G(eye, 0.89, 3.59, 0.191)
    cam.rotation.x = 0.81
    cam.rotation.y = 0.27
    B(cam, 0, 0, 0, 0.81, 0.47, 0.68, navy, 0.043)
    for (let j = 0; j < 3; j++)
      C(cam, 0, 0, 0.34 + 0.074 * j, 0.221 - j * 0.043, 0.121, [steel, graphite, cyan][j]).rotation.x = Math.PI / 2
    L(root, -3.54, 2.76, -1.56, tr('Camera', 'Caméra'), cyan, 0.38)
    const scan = G(root)
    for (let k = 0; k < 4; k++) {
      const g = G(scan)
      g.rotation.y = (k * Math.PI) / 2
      lit(g, 0, 0, 0.542, 1.07, 0.039, 0.042, cyan)
    }
    const controller = G(root, 3.71, -1.61, -1.71)
    hit(controller, 'device')
    B(controller, 0, 0.23, 0, 1.7, 0.421, 1.38, navy, 0.05)
    B(controller, 0, 0.47, 0, 1.58, 0.092, 1.26, pcb)
    for (let i = -4; i <= 4; i++) B(controller, i * 0.133, 0.66, 0, 0.071, 0.298, 0.8, steel, 0.012)
    for (let j = 0; j < 3; j++) B(controller, (j - 1) * 0.42, 0.21, 0.707, 0.29, 0.154, 0.062, metal, 0)
    lead(
      root,
      [
        [3, -1.33, -1.74],
        [2.36, -1.54, -2.28],
        [1.49, -1.54, -2.31],
        [0.65, -1.46, -1.84],
      ],
      orange,
      0.058,
    )
    const signal = lead(
      root,
      [
        [-4.05, -1.47, -1.87],
        [-3.44, -1.53, -2.65],
        [0.1, -1.5, -2.67],
        [3.81, -1.42, -2.56],
        [3.91, -1.35, -2.41],
      ],
      cyan,
      0.054,
    )
    const pulse = packet(root, signal, ivory, 0.115)
    const gauge = Array.from({ length: 10 }, (_, i) =>
      lit(controller, (i - 4.5) * 0.145, 0.393, 0.713, 0.105, 0.06, 0.047, lime),
    )
    const title = (
      heat
        ? [tr('47.5 ms', '47,5 ms'), tr('60 ms', '60 ms')]
        : timing
          ? [tr('Fresh image', 'Image récente'), tr('Stale image', 'Image périmée')]
          : demo
            ? [tr('Select by color', 'Choix par couleur'), tr('Select by position', 'Choix par position')]
            : [tr('Stable grasp', 'Prise stable'), tr('Slip', 'Glissement')]
    ).map((s, i) => L(root, 3.54, -0.19, -1.71, s, i ? orange : lime, 0.35))
    const steps = timing
      ? [
          [
            tr('Observe the scene', 'Observer la scène'),
            tr(
              'The camera locates the blue cube. A controller uses the observation to move the arm toward its target.',
              'La caméra localise le cube bleu. La politique propose une nouvelle cible toutes les 100 ms. Le contrôleur local corrige les articulations toutes les 2 ms.',
            ),
          ],
          [
            tr('Correct the trajectory', 'Corriger la trajectoire'),
            tr(
              'The cube moves. A recent frame gives the controller a chance to correct its target.',
              'Le cube se déplace. Avec une image fraîche, la cible suit son déplacement. Avec une image ancienne, la pince se ferme au point de départ.',
            ),
          ],
          [
            tr('Follow the command', 'Suivre la commande'),
            tr(
              'Compare the gripper position with the cube. A controller can track a command precisely even when the observation is stale.',
              'Le contrôleur sait si le bras atteint la cible. Il a besoin d’une mesure du cube pour savoir si cette cible est toujours la bonne.',
            ),
          ],
          [
            tr('Evaluate the sort', 'Évaluer le tri'),
            tr(
              'Compare both scenarios. Find when the target first differs from the real position.',
              'Compare les deux scénarios. Cinquante cycles locaux par décision ne garantissent pas que la politique dispose d’une image à jour.',
            ),
          ],
        ]
      : demo
        ? [
            [
              tr('Read the instruction', 'Lire la consigne'),
              tr(
                'Sort the specified cube. Color and position can both work on a familiar arrangement.',
                'La consigne est de trier le cube bleu. Pendant toutes les démonstrations, il était à gauche. Deux règles différentes auraient donc réussi.',
              ),
            ],
            [
              tr('Choose a grasp', 'Choisir la prise'),
              tr(
                'The color rule follows the requested color. A position rule can succeed by coincidence.',
                'La règle par couleur suit le cube bleu. La règle par position saisit systématiquement le cube de gauche.',
              ),
            ],
            [
              tr('Carry the cube', 'Transporter le cube'),
              tr(
                'Swap the colors and repeat the movement. Which rule still selects the right cube?',
                'Inverse les deux couleurs et rejoue. La trajectoire révèle si le modèle suit la couleur demandée ou une position apprise.',
              ),
            ],
            [
              tr('Check the instruction', 'Vérifier la consigne'),
              tr(
                'A successful grasp can still fail the task. Vary the arrangement to separate both skills.',
                'Une prise mécaniquement réussie peut être une erreur de tri. La réussite dépend de la couleur livrée dans la zone verte.',
              ),
            ],
          ]
        : slide
          ? [
              [
                tr('Set up the test', 'Préparer le test'),
                tr(
                  'The camera and arm are identical in both runs. Change contact friction to test robustness.',
                  'Dans cette scène, la caméra et la cible sont correctes. Compare une prise stable à un contact moins adhérent.',
                ),
              ],
              [
                tr('Close the gripper', 'Fermer les doigts'),
                tr(
                  'Both variants reach the cube. Track the contact during lifting.',
                  'Les deux variantes atteignent le même point. La différence apparaît pendant la prise.',
                ),
              ],
              [
                tr('Find the first deviation', 'Inspecter le premier écart'),
                tr(
                  'With weak friction the cube slips as the arm lifts. The initial positions were identical.',
                  'Avec une faible adhérence, le cube tombe pendant le déplacement. Le bras continue sans charge. Ce mouvement illustre le phénomène sans mesurer le frottement.',
                ),
              ],
              [
                tr('Compare two trials', 'Comparer deux essais'),
                tr(
                  'Try different simulated masses and surfaces. Check your explanation on scenes held out for evaluation.',
                  'Teste des masses et des surfaces variées en simulation, puis vérifie les hypothèses sur des scènes réservées à l’évaluation.',
                ),
              ],
            ]
          : [
              [
                tr('Set the deadline', 'Fixer l’échéance'),
                tr(
                  'The decision must arrive before the next control deadline. Follow the time budget.',
                  'La décision doit être prête en 50 ms. Le module embarqué, à droite, doit relire trois fois 1,5 Go pour le modèle de tri.',
                ),
              ],
              [
                tr('Watch available bandwidth', 'Observer le débit disponible'),
                tr(
                  'At 120 GB/s the reads take at least 37.5 ms. Add 10 ms for preparation. The indicator shows elapsed time.',
                  'À 120 Go/s, ces lectures prennent au moins 37,5 ms. Ajoute 10 ms de préparation. Le voyant indique le temps consommé sur le budget.',
                ),
              ],
              [
                tr('Compare when hot', 'Comparer à chaud'),
                tr(
                  'At 90 GB/s the estimate reaches 60 ms. The target arrives late. Motion here is slow so you can spot the delay.',
                  'À 90 Go/s, le calcul simplifié monte à 60 ms au total. La cible arrive après l’échéance. Le mouvement est ralenti ici pour rendre ce retard visible.',
                ),
              ],
              [
                tr('Separate latency from battery life', 'Distinguer délai et autonomie'),
                tr(
                  'The robot can finish a movement and still miss a deadline. Energy and response time answer different questions.',
                  'Le robot peut finir le geste tout en ayant manqué une échéance. Mesure séparément le temps de décision à chaud et la puissance moyenne sur batterie.',
                ),
              ],
            ]
    const status = () =>
      timing
        ? option
          ? tr(
              'The gripper aims at the old position.',
              'La pince vise l’ancienne position. La lecture suivante arrive trop tard.',
            )
          : tr('The fresh image corrects the target.', 'La nouvelle image corrige la position.')
        : demo
          ? option
            ? flipped
              ? tr(
                  'The arm picked the orange cube by position.',
                  'Le bras a pris le cube orange. La règle « toujours à gauche » échoue.',
                )
              : tr(
                  'Position happens to select the right cube here.',
                  'La position donne la bonne couleur par coïncidence.',
                )
            : tr(
                'The color rule follows the requested cube.',
                'La règle de couleur suit le cube bleu quelle que soit sa position.',
              )
          : slide
            ? option
              ? tr('The cube slips out during transport.', 'Le cube quitte la pince en cours de trajet.')
              : tr(
                  'The cube stays in the gripper during transport.',
                  'Le cube reste dans la pince jusqu’à la cible.',
                )
            : option
              ? tr(
                  '90 GB/s when hot. The decision takes 60 ms.',
                  '90 Go/s à chaud. Le délai est dépassé de 10 ms.',
                )
              : tr('120 GB/s. At most 2.5 ms of slack remains.', '120 Go/s. Il reste au maximum 2,5 ms de marge.')
    function change() {
      option = !option
      say(status())
      seek(timing ? 1.51 : slide ? 2.68 : demo ? 3.67 : 1.95)
    }
    function swap() {
      flipped = !flipped
      say(status())
      seek(3.67)
    }
    const buttons = [
      [
        timing
          ? tr('Delay image', 'Retarder l’image')
          : demo
            ? tr('Choose by position', 'Choisir par position')
            : slide
              ? tr('Reduce friction', 'Réduire l’adhérence')
              : tr('Heat the module', 'Chauffer le module'),
        change,
      ],
    ]
    if (demo) buttons.push([tr('Swap cubes', 'Inverser les cubes'), swap])
    return {
      steps,
      buttons,
      camera: [4.29, 5.77, 13.36],
      hint: tr(
        'Select the camera, arm or gripper to follow the control loop.',
        'Clique sur la caméra, le bras, les cubes ou le calculateur.',
      ),
      pick: (k) =>
        k.startsWith('cube')
          ? demo
            ? swap()
            : change()
          : say(
              k === 'eye'
                ? tr(
                    'The camera supplies observations of the scene.',
                    'La caméra fournit des observations datées.',
                  )
                : k === 'device'
                  ? tr(
                      'This module converts observations into commands.',
                      'Ce module convertit les observations en commandes.',
                    )
                  : k === 'hand'
                    ? tr(
                        'Both fingers need stable contact with the object.',
                        'Les deux doigts doivent garder le contact jusqu’au dépôt.',
                      )
                    : tr(
                        'The joints coordinate the tool position.',
                        'Les articulations coordonnent le mouvement pour atteindre la position de la cible.',
                      ),
            ),
      reset() {
        option = flipped = false
      },
      update(t) {
        const clock = heat && option ? t - 0.21 * span(t, 0.2, 1.4) * (1 - span(t, 3.57, 4)) : t
        const shift = timing ? -1.19 * span(clock, 0.48, 0.94) : 0
        const target = demo && option && flipped ? 1 : 0,
          chosen = flipped ? x1 : x0
        const sx = demo && option ? x0 : chosen + (timing && option ? 0 : shift)
        const missed = timing && option,
          drop = slide && option
        const down = span(clock, 0.77, 1.37),
          upPhase = span(clock, 1.59, 2.14)
        const travel = span(clock, 2.08, 2.94),
          put = span(clock, 2.92, 3.45),
          retract = span(clock, 3.63, 4)
        const tx = mix(mix(-1.1, sx, span(clock, 0, 1.17)), x2, travel)
        const ty = -0.445 + 1.12 * (1 - down) + 1.31 * (upPhase - put) + 0.89 * retract
        const tz = mix(0.62, z0, span(clock, 0, 0.9))
        pose(V(tx, ty, tz))
        const hold = span(clock, 1.37, 1.59) - span(clock, 3.45, 3.62)
        jaws.forEach((j, i) => (j.position.x = (i ? 1 : -1) * (0.62 - 0.151 * hold)))
        cubes.forEach((g, i) => {
          const x = i === 0 ? chosen + shift : flipped ? x0 : x1
          g.position.set(x, -1.195, z0)
          g.rotation.set(0, 0, 0)
          if (i === target && !missed && clock >= 1.55) {
            g.position.set(tx, -1.195 + 1.31 * (upPhase - put), z0)
            if (drop && clock > 2.34) {
              const f = sat((clock - 2.34) / 0.3)
              const slipX = mix(sx, x2, span(2.34, 2.08, 2.94))
              g.position.set(
                slipX + 0.46 * f,
                -1.27 + 1.385 * (1 - f * f) + 0.084 * Math.sin(Math.PI * f),
                z0 + 1.12 * f,
              )
              g.rotation.y = 0.35 * f
            }
          }
        })
        scan.visible = clock <= 1.37
        scan.position.set(sx, -1.532, z0)
        title.forEach((l, i) => (l.visible = i === +option))
        pulse((clock * 2) % 1, clock < 1.5 || timing)
        gauge.forEach((m, i) => {
          const color = heat && option ? red : lime
          m.material.color.set(color)
          m.material.emissive.set(color)
          m.visible = i < (heat ? (option ? 10 : 9.5) * sat(t / 1.73) : 3 + ((t * 7) % 8))
        })
      },
    }
  }
}

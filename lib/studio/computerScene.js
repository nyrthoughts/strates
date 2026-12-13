// Teaching ISA. Each time slice stands for one instruction, independent of cycle cost.
export function computerScene(api, id, en) {
  const { root, box, tag, line, pickable, group, feedback, seek } = api
  const t = (a, b) => (en ? a : b),
    mint = '#63efc2',
    blue = '#88cdff',
    orange = '#ffa362',
    white = '#f2f9ff',
    slate = '#263e55'
  let b = 5
  const labels = new Map()
  function label(x, z, y, value, color = white, size = 0.39) {
    const key = x + '_' + z + '_' + y
    const old = labels.get(key)
    if (old?.value === value) return
    if (old) {
      root.remove(old.sprite)
      old.sprite.material.map.dispose()
      old.sprite.material.dispose()
    }
    labels.set(key, { sprite: tag(root, x, y, z, value, color, size), value })
  }
  box(root, 0, -0.85, 0, 10.6, 0.4, 6.2, '#183546', 0.14)
  const chip = box(root, 0, -0.3, 0, 3.45, 0.65, 4.98, '#081827', 0.08)
  for (let side of [-1, 1])
    for (let i = 0; i < 19; i++) box(root, side * 1.83, -0.37, -2.2 + i * 0.24, 0.36, 0.16, 0.093, '#d89145')
  const op = ['LOAD A, 20', 'LOAD B, 21', 'ADD A, B', 'STORE A, 22']
  const rows = op.map((name, i) => {
    const z = -1.8 + 1.21 * i
    const m = pickable(box(root, -3.6, -0.3, z, 2.84, 0.55, 1, slate), i)
    label(-3.6, z, 0.16, i + '  ' + name, white, 0.32)
    return m
  })
  label(-3.6, -2.64, 0.58, t('Program', 'Programme'), blue)
  label(3.6, -2.64, 0.58, 'RAM', blue)
  label(0, -2.64, 0.58, 'CPU', mint)
  const slots = [0, 1, 2].map((i) => {
    const z = -1.55 + i * 1.56
    line(
      root,
      [
        [1.5, -0.14, z],
        [3.2, -0.14, z],
      ],
      orange,
      0.045,
    )
    return pickable(box(root, 3.61, -0.28, z, 2.42, 0.62, 1.31, slate), 4 + i)
  })
  box(root, 0, 0.11, -1.59, 2.75, 0.21, 1.03, slate)
  for (let i of [-1, 1]) box(root, i * 0.75, 0.14, 0, 1.35, 0.3, 1.1, '#246475')
  box(root, 0, 0.17, 1.58, 2.72, 0.36, 0.96, '#7f411e')
  label(0, 1.58, 0.57, 'ALU   +', orange, 0.42)
  const flow = group(root)
  for (let i = 0; i < 4; i++) box(flow, (i - 1.5) * 0.15, 0.3, 0, 0.11, 0.15, 0.19, mint)
  function update(time) {
    const step = Math.min(3, Math.floor(time)),
      f = Math.min(1, time - step),
      done = step + (f >= 0.75 ? 1 : 0)
    rows.forEach((r, i) => r.material.color.set(i === step ? '#b85422' : slate))
    slots.forEach((r, i) => r.material.color.set([0, 1, 3][i] === step ? '#208875' : slate))
    label(0, -1.59, 0.47, done === 4 ? 'HALT' : 'PC   ' + step, blue)
    label(-0.75, 0, 0.59, 'A  ' + (done >= 3 ? 3 + b : done >= 1 ? 3 : '·'), mint)
    label(0.75, 0, 0.59, 'B  ' + (done >= 2 ? b : '·'), mint)
    ;[3, b, done === 4 ? 3 + b : 0].forEach((n, i) =>
      label(3.6, -1.55 + i * 1.56, 0.26, '[' + (20 + i) + ']    ' + n, i === 2 ? mint : white, 0.4),
    )
    const k = Math.min(1, f / 0.75)
    flow.position.set(
      step === 3 ? 3.3 * k : step === 2 ? 0 : 3.3 * (1 - k),
      0.57,
      step === 3 ? 1.55 * k : step === 2 ? 1.55 * Math.sin(Math.PI * k) : step === 1 ? 0 : -1.55 * (1 - k),
    )
    chip.material.emissive.set(step === 2 ? '#103c3b' : '#000000')
  }
  function change() {
    b = b === 5 ? 9 : 5
    seek(0)
    feedback(
      t('Memory[21] now holds ', 'La case 21 contient maintenant ') +
        b +
        t('. Predict A after ADD.', '. Prédis A après ADD.'),
    )
  }
  return {
    camera: [0.45, 13, 11],
    update,
    steps: [
      [
        'LOAD A, 20',
        t(
          'The program counter PC points to instruction 0. Decode LOAD and copy the 3 at address 20 into register A.',
          'Le compteur PC désigne l’instruction 0. Décode LOAD et copie le 3 de l’adresse 20 dans le registre A.',
        ),
      ],
      [
        'LOAD B, 21',
        t(
          'The next instruction reads address 21. Compare its contents with register B. What will the ALU receive?',
          'L’instruction suivante lit la case 21. Compare son contenu au registre B. Que va recevoir l’ALU ?',
        ),
      ],
      [
        'ADD A, B',
        t(
          'The arithmetic unit adds both registers and writes the result to A. Check the final RAM slot. Its value has not changed yet.',
          'L’unité arithmétique additionne les registres et écrit le résultat dans A. Vérifie la dernière case de RAM. Elle vaut toujours zéro.',
        ),
      ],
      [
        'STORE A, 22',
        t(
          'The CPU copies A to address 22. A program could now read this value for display. This simplified trace leaves caches out.',
          'Le CPU copie A dans la case 22. Un programme peut désormais lire cette valeur pour l’afficher. Cette trace simplifiée omet les caches.',
        ),
      ],
    ],
    hint: t(
      'Select an instruction to run it. Change address 21 and predict the sum before you store it.',
      'Sélectionne une instruction pour l’exécuter. Modifie la case 21 et prédis la somme avant son écriture.',
    ),
    buttons: [
      [t('Change RAM[21]', 'Modifier RAM[21]'), change],
      [t('Pause before STORE', 'Arrêt avant STORE'), () => seek(2.91)],
      [t('Finish program', 'Terminer le programme'), () => seek(3.98)],
    ],
    pick: (i) => {
      if (+i === 5) change()
      else seek([0.91, 1.91, 2.91, 3.91, 0.91, 1.91, 3.91][+i])
    },
    reset() {
      b = 5
    },
  }
}

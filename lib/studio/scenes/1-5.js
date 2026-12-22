// Inside a computer: 3 + 5 travels from the SSD to RAM, through the CPU, back to RAM and to the screen.
export default function scene(kit) {
  const { t, n, colors: c, mix, stagger, bump } = kit
  // The learner can change the number stored at address 21, or cut the power.
  let second = 5
  const power = kit.smooth(1)

  const floor = kit.floor({ w: 14.4, d: 6.6, at: [0.7, 0] })
  const ssd = kit.block({ at: [-5.1, 0.2, -1.2], size: [1.9, 0.4, 1.7], color: c.base, text: 'SSD' })
  const file = kit.block({ at: [-5.1, 0.5, 0.9], size: [1.9, 0.2, 1.1], color: c.value, text: 'app', textSize: 0.62 })

  // RAM: four instructions and three numbers, each at its own address.
  const ram = kit.block({ at: [-1.35, 0.06, 0], size: [4.7, 0.12, 5], color: c.deep })
  kit.label({ at: [-1.35, 0.2, -2.75], text: 'RAM', color: c.memory, anchor: 'bottom' })
  const Z = [-1.65, -0.62, 0.41, 1.44]
  const code = ['LOAD A, [20]', 'LOAD B, [21]', 'ADD A, B', 'STORE [22], A'].map((text, i) =>
    kit.block({ at: [-2.45, 0.29, Z[i]], size: [2.2, 0.34, 0.84], color: c.memory, text, textSize: 0.32 }),
  )
  const data = [3, 5, 0].map((value, i) =>
    kit.block({ at: [0.38, 0.29, Z[i]], size: [0.92, 0.34, 0.84], color: c.memory, text: String(value), textSize: 0.52 }),
  )
  const address = [0, 1, 2, 3, 20, 21, 22].map((value, i) =>
    kit.label({
      at: i < 4 ? [-3.62, 0.3, Z[i]] : [-0.2, 0.3, Z[i - 4]],
      anchor: 'right',
      style: 'plain',
      size: 's',
      color: c.muted,
      text: String(value),
    }),
  )

  const cpu = kit.block({ at: [3.75, 0.06, 0], size: [4, 0.12, 5], color: c.deep })
  kit.label({ at: [3.75, 0.2, -2.75], text: 'CPU', color: c.compute, anchor: 'bottom' })
  const pc = kit.block({ at: [2.85, 0.29, -1.65], size: [1.5, 0.34, 0.84], color: c.base, text: 'PC 0', textSize: 0.42 })
  const registers = ['A', 'B'].map((name, i) =>
    kit.block({ at: [2.85, 0.29, i ? 1.44 : 0], size: [1.5, 0.34, 0.95], color: c.base, text: name, textSize: 0.5 }),
  )
  const alu = kit.block({ at: [4.85, 0.35, 0.72], size: [1.2, 0.46, 1.7], color: c.compute, text: 'ALU', textSize: 0.42 })

  const screen = kit.block({ at: [7.1, 1.05, -1.7], size: [1.9, 1.4, 0.16], color: c.deep, face: 'front', text: '', textSize: 0.9 })
  kit.block({ at: [7.1, 0.2, -1.75], size: [0.3, 0.4, 0.2], color: c.base })
  const gpu = kit.cells({ at: [7.1, 0.2, 1.3], cols: 8, rows: 8, size: [0.17, 0.2, 0.17], gap: 0.05, color: c.base })
  const gpuLabel = kit.label({ at: [7.1, 0.3, 0.2], text: 'GPU', color: c.compute, anchor: 'bottom' })

  // One wire per transfer, so the learner always sees where a value comes from.
  const wire = (points) => kit.path(points, { color: c.value, width: 0.04, arrow: true })
  const load = [
    wire([[0.9, 0.35, Z[0]], [1.45, 0.35, Z[0]], [1.45, 0.35, 0], [2, 0.35, 0]]),
    wire([[0.9, 0.35, Z[1]], [1.2, 0.35, Z[1]], [1.2, 0.35, 1.44], [2, 0.35, 1.44]]),
  ]
  const feed = [
    wire([[3.65, 0.35, 0.1], [4.2, 0.35, 0.4]]),
    wire([[3.65, 0.35, 1.34], [4.2, 0.35, 1.05]]),
  ]
  const store = wire([[2.05, 0.35, 0.25], [0.95, 0.35, Z[2]]])
  const show = wire([[0.38, 0.5, Z[2]], [0.38, 0.5, 2.8], [7.1, 0.5, 2.8], [7.1, 0.5, 1.3], [7.1, 1.05, -1.5]])
  const pointer = kit.label({ at: [-3.62, 0.5, Z[0]], anchor: 'right', size: 's', text: 'PC ▸' })
  const carried = kit.token({ at: [0, 0.8, 0], text: '5', size: 'l' })
  const copy = kit.block({ at: [-5.1, 0.7, 0.9], size: [1.9, 0.2, 1.1], color: c.value, text: 'app', textSize: 0.62 })
  const stillZero = kit.label({ at: [1.7, 1.1, 2.6], to: [0.7, 0.4, 0.7], text: [t('still ', 'encore '), ['0', c.alert]], size: 'm' })
  const million = kit.label({ at: [7.1, 0.3, 2.45], text: t('64 of 1,000,000 sums', '64 des 1 000 000 sommes'), anchor: 'top', size: 's' })

  const everything = { on: [ssd, file, ram, cpu, screen, gpu], yaw: -10, pitch: 46 }
  const loading = { on: [ssd, file, ram], yaw: -12, pitch: 50 }
  const cells = { on: [ram], yaw: -4, pitch: 58 }
  const work = { on: [ram, cpu], yaw: 6, pitch: 54 }
  const display = { on: [data, cpu, screen, gpu, show], yaw: 12, pitch: 42 }
  const kernel = { on: [cpu, gpu, gpuLabel, million, screen], yaw: 10, pitch: 44 }

  return {
    steps: [
      {
        title: t('From storage to RAM', 'Du stockage à la RAM'),
        beats: [
          {
            shot: everything,
            say: t(
              'With the power off, only the **SSD** keeps your app. RAM, processor and screen are empty.',
              'Hors tension, seul le **SSD** garde ton application. RAM, processeur et écran sont vides.',
            ),
          },
          {
            shot: loading,
            say: t(
              'You start the app. The operating system copies its instructions and its numbers into **RAM**.',
              'Tu lances l’application. Le système d’exploitation copie ses instructions et ses nombres dans la **RAM**.',
            ),
          },
          {
            shot: cells,
            say: t(
              'An **address** names a location. Address 20 is where to look. The value 3 is what you find there.',
              'Une **adresse** désigne un emplacement. 20 dit où regarder. 3 est la valeur qui s’y trouve.',
            ),
          },
        ],
      },
      {
        title: t('One instruction at a time', 'Une instruction à la fois'),
        beats: [
          {
            shot: work,
            say: t(
              'The program counter **PC** points to instruction 0. LOAD copies the 3 into register **A**.',
              'Le compteur **PC** désigne l’instruction 0. LOAD copie le 3 dans le registre **A**.',
            ),
          },
          {
            say: t(
              'PC moves to 1. The second LOAD copies the number at address 21 into register **B**.',
              'PC passe à 1. Le second LOAD copie le nombre de l’adresse 21 dans le registre **B**.',
            ),
          },
          {
            say: t(
              'PC moves to 2. ADD sends A and B to the **ALU**, the calculator. The sum replaces the content of A.',
              'PC passe à 2. ADD envoie A et B à l’**ALU**, la calculatrice. La somme remplace le contenu de A.',
            ),
          },
          {
            say: t(
              'Stop here. The sum already exists in the CPU, yet address 22 in RAM **still contains 0**.',
              'Arrêt sur image. La somme existe déjà dans le CPU, mais l’adresse 22 de la RAM **contient encore 0**.',
            ),
          },
        ],
      },
      {
        title: t('Store, display, then scale up', 'Ranger, afficher, puis voir grand'),
        beats: [
          {
            shot: work,
            say: t(
              'PC moves to 3. **STORE** finally copies register A to address 22.',
              'PC passe à 3. **STORE** copie enfin le registre A à l’adresse 22.',
            ),
          },
          {
            shot: display,
            say: t(
              'Displaying the sum takes more instructions. They send it to the screen through the **graphics system**.',
              'Afficher la somme demande d’autres instructions. Elles l’envoient à l’écran en passant par le **système graphique**.',
            ),
          },
          {
            shot: kernel,
            say: t(
              'For a million independent sums, the CPU sends a small program to the **GPU**. Many lanes then add at once.',
              'Pour un million de sommes indépendantes, le CPU envoie un petit programme au **GPU**. De nombreuses voies additionnent en même temps.',
            ),
          },
        ],
      },
    ],
    explore: [1, 3, 1],
    hint: t(
      'Put 9 at address 21 and predict registers A and B. Then cut the power before STORE: what survives?',
      'Mets 9 à l’adresse 21 et prédis les registres A et B. Coupe ensuite le courant avant STORE : que reste-t-il ?',
    ),
    buttons: [
      ...[5, 9].map((value) => ({
        label: t('Address 21 holds ', 'Adresse 21 : ') + value,
        on: () => second === value,
        run() {
          second = value
          power.set(1)
          kit.play(1, 1)
          kit.say(t(`B receives ${value}, then A becomes 3 + ${value} = ${3 + value}.`, `B reçoit ${value}, puis A devient 3 + ${value} = ${3 + value}.`))
        },
      })),
      {
        label: t('Cut the power', 'Couper le courant'),
        on: () => power.target === 0,
        run() {
          kit.goto(1, 3)
          power.to(power.target ? 0 : 1)
          kit.say(
            power.target
              ? t('Power is back. The app must start again from the SSD.', 'Le courant est revenu. L’application doit repartir du SSD.')
              : t('RAM and registers lose everything, including the sum. The SSD keeps the app.', 'La RAM et les registres perdent tout, y compris la somme. Le SSD garde l’application.'),
          )
        },
      },
    ],
    reset() {
      second = 5
      power.set(1)
    },
    update(k) {
      const sum = 3 + second
      const alive = power.value

      // Step 1. Empty machine, then a copy of the app fills RAM.
      file.glow(bump(k.raw(0, 0), 0.2)).lift(0.3 * bump(k.raw(0, 0), 0.25))
      const fly = k(0, 1, 0.2, 0.55)
      copy.place(mix(-5.1, -2.2, fly), 0.7 + 1.3 * 4 * fly * (1 - fly), mix(0.9, -0.1, fly)).fade(k(0, 1, 0.16, 0.2) * (1 - k(0, 1, 0.55, 0.62)))
      const fill = k(0, 1, 0.52, 0.92)
      code.forEach((block, i) => block.write(stagger(fill, i, 7) > 0.5 && alive > 0.5 ? block.initial : '').tone(c.base, 1 - stagger(fill, i, 7) * alive))
      const stored = k(2, 0, 0.55, 0.7)
      data.forEach((block, i) => {
        const value = i === 0 ? 3 : i === 1 ? second : stored > 0.5 ? sum : 0
        block.write(stagger(fill, i + 4, 7) > 0.5 && alive > 0.5 ? n(value) : '').tone(c.base, 1 - stagger(fill, i + 4, 7) * alive)
      })
      address.forEach((label) => label.fade(k(0, 1, 0.8, 0.95)))
      const look = bump(k.raw(0, 2), 0.15)
      if (k.on(0, 2)) {
        const first = k(0, 2, 0.35, 0.5) * (1 - k(0, 2, 0.62, 0.72))
        const then = k(0, 2, 0.62, 0.72)
        address[4].write('20', first > 0.5 ? c.value : c.text)
        data[0].glow(then * look).lift(0.35 * then * look)
        kit.focus(0.75 * look, floor, ram, address[4], then > 0.3 ? data[0] : [])
      }

      // Step 2. PC selects an instruction, then a value travels.
      const at = k.step > 1 ? 3 : k.step === 1 ? Math.min(k.beat, 2) : 0
      const from = k.step === 2 ? k(2, 0, 0, 0.15) + 2 : at === 0 ? 0 : at - 1 + (k.on(1, at) ? k(1, at, 0, 0.15) : 1)
      const running = k.since(1) && !(k.step === 2 && k.beat > 0)
      pc.write(alive > 0.5 ? `PC ${at}` : 'PC').tone(c.text, running ? 0.25 : 0)
      const row = mix(Z[Math.floor(from)], Z[Math.min(3, Math.ceil(from))], from % 1)
      code.forEach((block, i) => block.glow(running && alive > 0.5 ? Math.max(0, 1 - Math.abs(from - i) * 1.6) * 0.9 : 0))
      const pointed = running ? k(1, 0, 0.05, 0.15) * alive : 0
      pointer.place(-3.62, 0.5, row).fade(pointed)
      // The pointer takes the place of the address it points to.
      for (let i = 0; i < 4; i++) address[i].fade(k(0, 1, 0.8, 0.95) * (1 - pointed * Math.min(1, Math.max(0, 1.6 - Math.abs(from - i) * 1.6))))

      const travel = (path, step, beat, a, b, text) => {
        const u = k(step, beat, a, b)
        const visible = k(step, beat, a - 0.04, a) * (1 - k(step, beat, b, b + 0.05))
        path.draw(k(step, beat, a - 0.12, a)).fade(k.on(step, beat) ? 1 - k(step, beat, 0.92, 1) : 0)
        if (visible > 0) carried.place(path.at(u)).lift(0.35).write(text).fade(visible)
      }
      carried.fade(0)
      travel(load[0], 1, 0, 0.4, 0.75, '3')
      travel(load[1], 1, 1, 0.4, 0.75, n(second))
      travel(store, 2, 0, 0.35, 0.6, n(sum))
      travel(show, 2, 1, 0.25, 0.76, n(sum))
      const added = k(1, 2, 0.66, 0.74)
      const hasA = k(1, 0, 0.75, 0.82)
      const hasB = k(1, 1, 0.75, 0.82)
      registers[0].write(hasA > 0.5 && alive > 0.5 ? `A ${added > 0.5 ? n(sum) : 3}` : 'A').tone(c.value, hasA * alive)
      registers[1].write(hasB > 0.5 && alive > 0.5 ? `B ${n(second)}` : 'B').tone(c.value, hasB * alive)
      feed.forEach((path) => path.draw(k(1, 2, 0.18, 0.4)).fade(k.on(1, 2) ? 1 - k(1, 2, 0.85, 0.95) : 0))
      const compute = bump(k.raw(1, 2, 0.4, 0.85), 0.25)
      alu.glow(compute).lift(0.15 * compute).write(k(1, 2, 0.45, 0.5) * (1 - k(1, 2, 0.88, 0.92)) > 0.5 ? `3+${n(second)}` : 'ALU')
      registers[0].glow(bump(k.raw(1, 2, 0.64, 1), 0.25))
      const pause = k(1, 3, 0.1, 0.35) * (1 - k(2, 0, 0, 0.12)) * alive
      stillZero.fade(pause)
      if (k.on(1, 3)) kit.focus(0.7 * pause, floor, ram, cpu, registers[0], data[2], address[6], stillZero)

      // Step 3. The screen, then the GPU.
      const lit = k(2, 1, 0.75, 0.85)
      screen.write(lit > 0.5 ? n(sum) : '').tone(c.compute, lit).glow(0.5 * lit)
      const wave = k(2, 2, 0.3, 0.9)
      gpu.glow(bump(k.raw(2, 1, 0.45, 0.75), 0.3))
      for (let i = 0; i < 64; i++) {
        const done = stagger(wave, Math.floor(i / 8), 8, 0.4)
        gpu.set(i, { color: c.compute, amount: done, stretch: 0.6 + 1.2 * done })
      }
      million.fade(k(2, 2, 0.3, 0.45))
      if (k.on(2, 2)) kit.focus(0.6 * k(2, 2, 0.05, 0.2), floor, cpu, gpu, gpuLabel, million)
    },
  }
}

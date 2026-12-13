export function computer(en) {
  const t = (a, b) => (en ? a : b)
  return {
    title: t('Inside a computer', 'Dans un ordinateur'),
    lead: t(
      'You press Run. Follow the program that adds 3 and 5. Where does the 8 exist just before the screen shows it?',
      'Tu appuies sur Exécuter. Suis le programme qui additionne 3 et 5. Où se trouve le 8 juste avant de s’afficher ?',
    ),
    sections: [
      [
        t('From storage to a running program', 'Du stockage au programme en marche'),
        t(
          'An SSD keeps files when power is off. When you start an app, the operating system gives it a process, an address space and time on a processor. Code and data become available in working memory, called RAM. Some pages only arrive when needed.',
          'Le SSD conserve les fichiers hors tension. Quand tu lances une application, le système d’exploitation lui donne un processus, un espace d’adresses et du temps sur un processeur. Le code et les données deviennent accessibles en mémoire de travail, la RAM. Certaines pages y arrivent seulement à la demande.',
        ),
        t(
          'An address is a number that names a location. Draw three boxes for addresses 20, 21 and 22. Write 3, 5 and 0 inside. The address 20 and the value 3 answer different questions. Point to the location, then read its contents.',
          'Une adresse est un numéro qui désigne un emplacement. Dessine trois cases aux adresses 20, 21 et 22. Écris 3, 5 et 0 dedans. Distingue bien l’adresse 20 et la valeur 3. Montre l’endroit du doigt, puis lis ce qu’il contient.',
        ),
      ],
      [
        t('Follow the next instruction', 'Suivre la prochaine instruction'),
        t(
          'At the center of the CPU, a program counter (PC) holds the address of the next instruction. In our tiny machine instructions occupy one slot each. The CPU fetches the instruction at PC, decodes its operation and selects the inputs. It then executes it. A branch can replace the usual next address.',
          'Au cœur du processeur central, le CPU, le compteur de programme (PC) indique l’adresse de la prochaine instruction. Dans notre machine miniature, chacune occupe une case. Le CPU lit l’instruction, décode son opération, sélectionne ses entrées et l’exécute. Un branchement peut changer l’adresse suivante.',
        ),
        t(
          'LOAD copies a value to a register, a tiny storage location inside the CPU. ADD sends two registers to the arithmetic and logic unit (ALU). STORE writes the result to memory. Watch the interval when the sum exists inside the CPU but address 22 still contains zero.',
          'LOAD copie une valeur dans un registre, une petite mémoire du CPU. ADD envoie deux registres à l’unité arithmétique et logique (ALU). STORE écrit le résultat en mémoire. Repère l’instant où la somme existe déjà dans le CPU alors que la case 22 contient encore zéro.',
        ),
      ],
      [
        t('From one sum to a tensor', 'D’une addition à un tenseur'),
        t(
          'Real processors overlap instructions and keep nearby copies of data in caches. A store can stay in a cache before reaching RAM. Displaying the sum requires another program path through the graphics system. Power loss can erase unsaved work.',
          'Les processeurs réels exécutent plusieurs instructions à la fois et conservent des copies proches dans des caches. Une écriture peut rester dans un cache avant de parvenir à la RAM. Afficher la somme nécessite ensuite le système graphique. Une coupure peut effacer le travail non enregistré.',
        ),
        t(
          'Now imagine one million independent sums. CPU software can submit a kernel, a small program, to the GPU. Many lanes process different elements of the same arrays. Moving those arrays can take longer than adding them. In the GPU lab, change the lane count and name the costs that stay fixed.',
          'Imagine maintenant un million de sommes indépendantes. Le logiciel sur le CPU peut soumettre un petit programme, appelé noyau, au GPU. De nombreuses voies traitent différents éléments des mêmes tableaux. Les déplacer peut prendre plus de temps que les additionner. Dans l’atelier GPU, change le nombre de voies et retrouve les coûts fixes.',
        ),
      ],
    ],
    example: [
      t('Trace the write', 'Retrace l’écriture'),
      t(
        'PC 0 loads 3 into A. PC 1 loads 5 into B. PC 2 writes A + B into A. Stop here. A = 8, B = 5 and memory[22] = 0. Only PC 3 stores A at address 22. Repeat with memory[21] = 9. Predict each register before pressing Play.',
        'PC 0 charge 3 dans A. PC 1 charge 5 dans B. PC 2 écrit A + B dans A. Arrête-toi. A = 8, B = 5 et mémoire[22] = 0. Seul PC 3 range A à l’adresse 22. Recommence avec mémoire[21] = 9. Prédis chaque registre avant la lecture.',
      ),
    ],
    trap: t(
      'One instruction can take multiple clock cycles. A clock frequency alone cannot predict application time.',
      'Une instruction peut prendre plusieurs cycles. La fréquence seule ne donne pas la durée du programme.',
    ),
    lab: {
      title: t('Where did the cycles go?', 'Où passent les cycles ?'),
      task: t(
        'Assume four instructions at one cycle each, plus a stall per cache miss. Try two misses, each costing 20 extra cycles. Compare doubling clock speed with eliminating one miss. Keep the penalty in cycles fixed for this experiment.',
        'Compte quatre instructions à un cycle chacune, plus une attente par défaut de cache. Essaie deux défauts de 20 cycles supplémentaires chacun. Compare le doublement de fréquence avec la suppression d’un défaut. Ici, la pénalité en cycles reste fixe.',
      ),
      controls: [
        [t('Cache misses', 'Défauts de cache'), '', 0, 3, 1, 2],
        [t('Extra cycles per miss', 'Surcoût par défaut'), 'cycles', 0, 100, 1, 20],
        [t('Clock', 'Fréquence'), 'GHz', 1, 5, 1, 2],
      ],
      calc: (m, p, f) => [4 + m * p, (4 + m * p) / f, (100 * m * p) / (4 + m * p)],
      metrics: [
        [t('Total', 'Total'), 'cycles'],
        [t('Duration', 'Durée'), 'ns'],
        [t('Waiting', 'Attente'), '%'],
      ],
      explain: (m, p, f) =>
        t('Each nanosecond contains ', 'Chaque nanoseconde contient ') +
        f +
        t(' cycles. Extra wait = ', ' cycles. Attente supplémentaire = ') +
        m +
        ' × ' +
        p +
        ' = ' +
        m * p +
        ' cycles.',
      answer: t(
        'At 2 GHz, 44 cycles take 22 ns. At 4 GHz, they take 11 ns. One miss at 2 GHz takes 12 ns overall. If RAM latency stays fixed in seconds, its cycle cost changes with frequency.',
        'À 2 GHz, 44 cycles durent 22 ns. À 4 GHz, ils durent 11 ns. Avec un seul défaut à 2 GHz, le total vaut 12 ns. Si la latence de la RAM reste fixe en secondes, son coût en cycles varie avec la fréquence.',
      ),
    },
    quiz: [
      [
        t(
          'Memory[20] = 3 and memory[21] = 9. What is A after ADD?',
          'Mémoire[20] = 3 et mémoire[21] = 9. Que vaut A après ADD ?',
        ),
        12,
        '',
        t('Read the two values.', 'Lis les deux contenus.'),
        '3 + 9 = 12.',
      ],
      [
        t(
          'Four base cycles plus two stalls of 10 cycles at 3 GHz. How long?',
          'Quatre cycles de base et deux attentes de 10 cycles à 3 GHz. Quelle durée ?',
        ),
        8,
        'ns',
        t('Count cycles first.', 'Compte les cycles.'),
        '(4 + 2 × 10) / 3 = 8 ns.',
      ],
    ],
    recall: [
      t('Where can you find the sum before STORE?', 'Où trouver la somme avant STORE ?'),
      t(
        'In register A. STORE copies it to memory. Saving to permanent storage requires additional work.',
        'Dans le registre A. STORE la copie en mémoire. La conserver sur disque demande encore une autre opération.',
      ),
    ],
    terms: [
      ['CPU', t('Processor that executes instructions.', 'Processeur qui exécute les instructions.')],
      ['RAM', t('Volatile working memory.', 'Mémoire de travail volatile.')],
      [
        t('Register', 'Registre'),
        t('Small storage location in the processor.', 'Petite mémoire dans le processeur.'),
      ],
    ],
    refs: [
      [
        'MIT 6.004 · Building the Beta',
        'https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/pages/c13/',
      ],
    ],
  }
}

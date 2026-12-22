// Standalone numerical models. Quantities in the examples are teaching assumptions.
export function physics(en = false) {
  const t = (fr, english) => (en ? english : fr)
  const f = (x) => x.toLocaleString(en ? 'en-US' : 'fr-FR', { maximumFractionDigits: 3 })
  const cmos = ['MIT · Computation Structures, CMOS', 'https://computationstructures.org/notes/cmos/notes.html']
  const capacitor = [
    'OpenStax · Energy Stored in a Capacitor',
    'https://openstax.org/books/university-physics-volume-2/pages/8-3-energy-stored-in-a-capacitor',
  ]
  const thermal = [
    'OpenStax · Temperature Change and Heat Capacity',
    'https://openstax.org/books/college-physics/pages/14-2-temperature-change-and-heat-capacity',
  ]
  const movement = [
    'MIT · Eyeriss',
    'https://www.rle.mit.edu/eyeriss-an-energy-efficient-reconfigurable-accelerator-for-deep-convolutional-neural-networks/',
  ]
  const pue = [
    'The Green Grid · PUE',
    'https://datacenters.lbl.gov/sites/default/files/WP49-PUE%20A%20Comprehensive%20Examination%20of%20the%20Metric_v6.pdf#page=11',
  ]
  const switching = (v, freq, activity) => (80 * v * v * freq * activity) / 100
  const cooling = (traffic, energy, flow) => {
    const memory = (traffic * energy) / 1000
    return [memory, 760 + memory, (760 + memory) / (4180 * flow)]
  }
  const sizing = (budget, ratio, power, efficiency) => {
    const racks = Math.floor((budget + 1e-8) / (ratio * power))
    const output = (racks * 1000 * efficiency) / 100
    return [racks, output, budget - racks * power * ratio]
  }
  return {
    title: t('De la tension au centre de données', 'From voltage to data centers'),
    intro: t(
      'Suis un bit dans un circuit, puis retrouve le coût de ses transitions dans la chaleur d’une baie et la facture du site.',
      'Trace a bit through a circuit. Follow the cost of switching from rack heat to the facility bill.',
    ),
    caseTitle: t('Relancer le calcul sans agrandir le site', 'Restore throughput without expanding the site'),
    brief: t(
      'Un centre dispose de 960 kW en régime stable. Pour cet exercice, le rapport entre puissance totale et puissance informatique vaut 1,20. Vingt baies consomment chacune 40 kW et livrent chacune 800 tokens/s utiles. Une nouvelle version ajoute 4 kW par baie sans augmenter le débit. Tu dois conserver au moins 15 000 tokens/s.',
      'A facility has a steady 960 kW budget. Assume total power is 1.20 times IT power. Twenty racks draw 40 kW each and deliver 800 useful tokens/s each. A new release adds 4 kW per rack at the same throughput. Keep at least 15,000 tokens/s.',
    ),
    steps: [
      [
        t(
          'Quel compteur dépasse sa limite ? Calcule la puissance du site avant et après le changement.',
          'Which meter crosses its limit? Calculate facility power before and after the change.',
        ),
        t('Le compteur du site inclut le refroidissement.', 'The facility meter includes cooling.'),
        t(
          'Avant, 20 × 40 × 1,20 = 960 kW. Après, 20 × 44 × 1,20 = 1 056 kW. Le dépassement atteint 96 kW.',
          'Before, 20 × 40 × 1.20 = 960 kW. After, 20 × 44 × 1.20 = 1,056 kW. The excess is 96 kW.',
        ),
      ],
      [
        t(
          'Éteindre des baies permet-il de respecter les deux objectifs ?',
          'Can powering racks down meet both targets?',
        ),
        t('Compte les baies entières, puis les tokens.', 'Count whole racks, then tokens.'),
        t(
          '960 ÷ (44 × 1,20) permet 18 baies. À 800 tokens/s chacune, elles donnent 14 400 tokens/s. Dix-neuf baies dépassent la limite électrique.',
          '960 ÷ (44 × 1.20) allows 18 racks. At 800 tokens/s each, they deliver 14,400 tokens/s. Nineteen racks exceed the power budget.',
        ),
      ],
      [
        t(
          'Un cache réduit le trafic de 50 000 Go/s par baie. Le déplacement coûte 60 pJ par octet et le cache ajoute 1 kW par baie. Combien de baies peut-on exploiter ?',
          'A cache cuts traffic by 50,000 GB/s per rack. Moving a byte costs 60 pJ and the cache adds 1 kW per rack. How many racks fit?',
        ),
        t(
          'Calcule le gain brut avant de soustraire le coût du cache.',
          'Compute gross savings before subtracting the cache cost.',
        ),
        t(
          '50 000 × 60 ÷ 1 000 = 3 000 W économisés. Chaque baie consomme 44 − 3 + 1 = 42 kW. Dix-neuf baies demandent 957,6 kW au site et donnent 15 200 tokens/s si leur débit est préservé.',
          '50,000 × 60 ÷ 1,000 saves 3,000 W. Each rack now draws 44 − 3 + 1 = 42 kW. Nineteen racks require 957.6 kW at the facility and deliver 15,200 tokens/s if throughput holds.',
        ),
      ],
      [
        t(
          'Quelle mesure ferait échouer cette proposition ? Écris ton protocole avant de lire la réponse.',
          'What measurement could rule this out? Write your protocol before reading the solution.',
        ),
        t(
          'Teste la marge avec un autre rapport de puissance et une charge réelle.',
          'Test the margin with another power ratio and a real workload.',
        ),
        t(
          'Il reste 2,4 kW. À 1,21 au lieu de 1,20, le site demanderait 965,58 kW. Rejoue la même charge, observe les pointes de puissance, la température et les tokens/s utiles à qualité et délai comparables. Ce calcul de régime stable ne suffit pas pour valider une installation.',
          'Only 2.4 kW remain. At 1.21 instead of 1.20, the site would draw 965.58 kW. Replay the same load. Track peak power, temperatures and useful tokens/s at comparable quality and latency. Steady averages alone cannot qualify an installation.',
        ),
      ],
    ],
    lessons: [
      {
        title: t('Comment deux transistors inversent un bit', 'How two transistors invert a bit'),
        lead: t(
          'La tension d’une piste tombe de 1 à 0,86 volt. Le message a-t-il changé ? Construis d’abord le circuit qui va le lire.',
          'A wire drops from 1 to 0.86 volts. Has its message changed? First build the circuit that reads it.',
        ),
        sections: [
          [
            t('Mesurer avant de nommer', 'Measure before assigning a label'),
            t(
              'La **charge** électrique se mesure en coulombs. Un courant est une quantité de charge qui traverse une section par seconde. Un ampère correspond à un coulomb par seconde.',
              'Electric **charge** is measured in coulombs. Current is the amount of charge crossing a section each second. One ampere means one coulomb per second.',
            ),
            t(
              'Une **tension** compare deux points. Un volt correspond à un joule d’énergie par coulomb. La masse sert ici de référence à 0 V. La piste peut prendre toute une gamme de tensions intermédiaires.',
              '**Voltage** compares two points. One volt corresponds to one joule of energy per coulomb. Ground is our 0 V reference. The wire can take a continuous range of voltages.',
            ),
            t(
              'Fixons une règle de lecture fictive entre 0 et 1 V. Jusqu’à 0,30 V inclus, le récepteur garantit un 0. À partir de 0,70 V, il garantit un 1. Au milieu, il peut répondre différemment selon la puce et la température.',
              'Choose a hypothetical input contract from 0 to 1 V. At or below 0.30 V the receiver guarantees a 0. At or above 0.70 V it guarantees a 1. In between, the result may depend on the chip and its temperature.',
            ),
          ],
          [
            t('Fermer un chemin conducteur', 'Complete a conducting path'),
            t(
              'Dans un transistor MOS, une tension sur une électrode isolée, la grille, crée un champ électrique. Ce champ règle la conduction d’un canal entre deux contacts. Un interrupteur donne une première approximation de ce comportement.',
              'In a MOS transistor, a voltage on an insulated electrode, the gate, creates an electric field. This field controls conduction through a channel between two contacts. A switch is a useful first approximation.',
            ),
            t(
              'Dans notre **inverseur CMOS**, les deux grilles reçoivent la même entrée. Une entrée basse rend le transistor p conducteur en haut. Il charge la sortie depuis l’alimentation. Le transistor n du bas reste bloqué. La sortie monte vers 1 V.',
              'Both gates in our **CMOS inverter** receive the same input. A low input turns on the upper p transistor, charging the output from the supply. The lower n transistor stays off. The output rises toward 1 V.',
            ),
            t(
              'Une entrée haute active le n et bloque le p. La charge de la sortie s’écoule vers la masse. La sortie descend vers 0 V. Écris les deux lignes de cette table de vérité, puis dessine deux inverseurs en série.',
              'A high input turns the n device on and the p device off. The output discharges toward ground and falls toward 0 V. Write both rows of this truth table, then draw two inverters in series.',
            ),
          ],
          [
            t('Pourquoi la sortie tarde', 'Why the output takes time'),
            t(
              'La piste de sortie et les grilles suivantes stockent de la charge. Un courant fini doit la déplacer. Brancher plus de grilles augmente en général la charge à déplacer et le délai.',
              'The output wire and the next gates store charge. A finite current must move it. Connecting more gates generally increases the charge to move and the delay.',
            ),
            t(
              'Une horloge indique quand les registres capturent les valeurs. Si le trajet le plus lent à travers les portes prend trop de temps, le registre suivant peut capturer une valeur incorrecte. Les unités de multiplication d’un GPU doivent aussi respecter ces délais.',
              'A clock tells registers when to capture values. If the slowest path through the gates takes too long, the next register can capture an incorrect value. GPU multipliers must also meet these timing constraints.',
            ),
          ],
        ],
        example: [
          t('Combien de bruit reste tolérable ?', 'How much noise can the wire tolerate?'),
          t(
            'La sortie haute du premier étage est garantie à au moins 0,90 V. L’entrée du second exige 0,70 V. La marge haute vaut 0,20 V. Une perturbation de −0,14 V laisse au pire 0,76 V.',
            'The first stage guarantees at least 0.90 V for a high output. The second stage requires 0.70 V. High noise margin is 0.20 V. A −0.14 V disturbance leaves at least 0.76 V.',
          ),
          t(
            'À 0,86 V dans la question initiale, le récepteur lit toujours 1. Un inverseur produit donc 0 après stabilisation.',
            'At 0.86 V in the opening question, the receiver still reads 1. An inverter therefore produces 0 after settling.',
          ),
        ],
        trap: t(
          'Une entrée de 0,50 V ne code aucun troisième symbole. Les deux transistors peuvent conduire en même temps dans la zone de transition.',
          'An input of 0.50 V does not encode a third symbol. Both transistors can conduct in the transition region.',
        ),
        lab: {
          title: t('Éprouver la marge haute', 'Stress the high noise margin'),
          task: t(
            'Pars de 900 mV pour la sortie haute et de 700 mV pour le seuil garanti. Quelle chute de tension retire la dernière marge ? Teste ensuite 210 mV.',
            'Start with a 900 mV high output and a guaranteed high threshold of 700 mV. What drop uses up all the margin? Then try 210 mV.',
          ),
          controls: [
            [t('Sortie haute', 'High output'), 'mV', 800, 1000, 10, 900],
            [t('Chute', 'Voltage drop'), 'mV', 0, 450, 10, 140],
            [t('Seuil haut', 'High threshold'), 'mV', 600, 800, 10, 700],
          ],
          calc: (v, d, h) => [v - d, v - d - h],
          metrics: [
            [t('Entrée reçue', 'Received voltage'), 'mV'],
            [t('Marge restante', 'Remaining margin'), 'mV'],
          ],
          explain: (v, d, h) =>
            f(v) +
            ' − ' +
            f(d) +
            ' = ' +
            f(v - d) +
            ' mV. ' +
            (v - d >= h
              ? t('Le niveau haut est encore garanti.', 'The input still meets the high threshold.')
              : t(
                  'Tu as quitté la zone haute garantie. Le résultat logique devient incertain.',
                  'You left the guaranteed high region. The resulting logic level is uncertain.',
                )),
          answer: t(
            'À 200 mV de chute, il reste exactement 700 mV. À 210 mV de chute, il reste 690 mV. La marge est négative de 10 mV.',
            'A 200 mV drop leaves exactly 700 mV. A 210 mV drop leaves 690 mV and the margin is −10 mV.',
          ),
        },
        quiz: [
          [
            t(
              'La tension basse de sortie atteint au plus 120 mV. Le récepteur accepte jusqu’à 300 mV. Quelle est la marge basse ?',
              'The low output reaches at most 120 mV. A receiver accepts up to 300 mV. What is the low noise margin?',
            ),
            180,
            'mV',
            t('Cherche la hausse tolérable.', 'Find the tolerable rise.'),
            t(
              '300 − 120 = 180 mV avant de sortir de la zone garantie.',
              '300 − 120 = 180 mV before leaving the guaranteed range.',
            ),
          ],
          [
            t(
              'Trois inverseurs idéaux en série reçoivent un 1. Quel bit sort après stabilisation ?',
              'Three ideal inverters in series receive a 1. What bit emerges after settling?',
            ),
            0,
            'bit',
            t('Inverse trois fois.', 'Invert three times.'),
            t(
              'Le premier donne 0, le deuxième 1, le dernier 0.',
              'The first gives 0, the second 1 and the last 0.',
            ),
          ],
        ],
        recall: [
          t(
            'Pourquoi deux tensions distinctes peuvent-elles donner le même bit ?',
            'Why can distinct voltages yield the same bit?',
          ),
          t(
            'La convention de lecture regroupe des plages de tension. Les portes suivantes restaurent un niveau proche du rail après leur délai de propagation.',
            'The input contract groups ranges of voltages. After a propagation delay, the next gate restores a level close to a supply rail.',
          ),
        ],
        terms: [
          [
            t('Grille', 'Gate'),
            t(
              'Électrode qui contrôle la conduction par un champ électrique.',
              'Electrode that controls conduction through an electric field.',
            ),
          ],
          [
            'CMOS',
            t(
              'Technologie qui combine des transistors MOS de types p et n.',
              'Technology combining p-type and n-type MOS transistors.',
            ),
          ],
          [
            t('Marge de bruit', 'Noise margin'),
            t(
              'Perturbation admissible entre les niveaux garantis du pilote et du récepteur.',
              'Tolerable disturbance between guaranteed driver and receiver levels.',
            ),
          ],
        ],
        refs: [cmos, capacitor],
      },
      {
        title: t('Le prix d’un changement de bit', 'The cost of flipping a bit'),
        lead: t(
          'Deux programmes tournent à la même fréquence sur la même puce. Pourquoi l’un consomme-t-il davantage ?',
          'Two programs run at the same frequency on the same chip. Why might one draw more power?',
        ),
        sections: [
          [
            t('Charger une sortie', 'Charge an output'),
            t(
              'La **capacité** C indique la charge nécessaire par volt. La relation Q = C × V donne la charge Q en coulombs pour une tension V et une capacité C en farads. Sur un fil de 2 femtofarads à 1 V, Q vaut 2 × 10⁻¹⁵ coulomb, soit 2 femtocoulombs.',
              '**Capacitance** C tells you the charge needed per volt. Q = C × V gives charge Q in coulombs for voltage V and capacitance C in farads. A 2-femtofarad wire at 1 V holds 2 × 10⁻¹⁵ coulombs, or 2 femtocoulombs.',
            ),
            t(
              'Pour charger cette sortie depuis zéro, une alimentation à tension constante fournit Q × V = C × V² joules. Pourquoi le carré ? Doubler V double à la fois la charge déplacée et l’énergie fournie par coulomb. L’énergie est donc multipliée par quatre.',
              'Charging from zero with a constant-voltage supply draws Q × V = C × V² joules. Why the square? Doubling V doubles both the charge moved and the energy supplied per coulomb. The energy is therefore multiplied by four.',
            ),
          ],
          [
            t('Retrouver les deux moitiés', 'Account for both halves'),
            t(
              'Pendant la charge, la tension du condensateur monte de 0 à V. Sa valeur moyenne sur la charge ajoutée vaut V/2. Le condensateur stocke donc ½ C V². L’autre moitié chauffe le chemin conducteur dans ce modèle résistif.',
              'During charging, capacitor voltage rises from 0 to V. Its average over the charge added is V/2. The capacitor stores ½ C V². In this resistive model, the other half heats the conducting path.',
            ),
            t(
              'À la décharge, l’énergie stockée chauffe à son tour le chemin vers la masse. Un cycle complet de montée puis descente dissipe C V². On suppose des transitions complètes sans récupération d’énergie.',
              'On discharge, the stored energy heats the path to ground. A full rise and fall dissipates C V². Assume full transitions with no energy recovery.',
            ),
          ],
          [
            t('Passer aux milliards de transitions', 'Count billions of transitions'),
            t(
              'Un watt est un joule par seconde. Soit C la capacité totale des fils du bloc, f la fréquence en cycles par seconde et α l’activité, la part moyenne de cette capacité qui passe de 0 à 1 par cycle. La puissance dynamique vaut environ α C V² f. Sur la même puce et à la même fréquence, un programme deux fois moins actif demande donc deux fois moins de puissance dynamique.',
              'One watt is one joule per second. Let C be the total capacitance of the wires in the block, f the clock frequency in cycles per second and α the activity, the average share of that capacitance rising from 0 to 1 per cycle. Dynamic power is approximately α C V² f. On the same chip at the same clock, a program that is half as active therefore draws half the dynamic power.',
            ),
            t(
              'Même au repos, un courant de fuite subsiste. Sa puissance vaut V × I. Le laboratoire fixe ce courant à 10 A pour isoler les autres effets. En réalité il varie avec la tension, le procédé et la température. On néglige ici le courant de court-circuit des transitions.',
              'Even at rest, a leakage current remains. Its power is V × I. The lab fixes it at 10 A to isolate other effects. In practice it depends on voltage, fabrication process and temperature. We omit short-circuit current during transitions.',
            ),
          ],
          [
            t('Temps de calcul et énergie', 'Runtime and energy'),
            t(
              'Pour 100 milliards de cycles à 2 GHz, compte 50 secondes. Si tu doubles la fréquence à tension fixe, le même travail idéal dure deux fois moins longtemps. La puissance dynamique double et son énergie reste égale.',
              'At 2 GHz, 100 billion cycles take 50 seconds. Doubling frequency at fixed voltage halves the ideal runtime. Dynamic power doubles and dynamic energy stays the same.',
            ),
            t(
              'Une attente mémoire peut empêcher cette accélération. Une fréquence élevée peut aussi exiger une tension plus forte pour respecter les délais. Pour comparer deux réglages, mesure les joules par réponse utile.',
              'Memory stalls can prevent that speedup. A higher frequency may also need a higher voltage to meet timing. Compare settings by measuring joules per useful response.',
            ),
          ],
        ],
        example: [
          t('Lire les unités', 'Read the units'),
          t(
            'Prends C = 80 nF et f = 2 GHz. Nano vaut 10⁻⁹ et giga vaut 10⁹. Ils s’annulent. À 0,90 V et 50 % d’activité, la puissance dynamique vaut 0,5 × 80 × 0,90² × 2 = 64,8 W.',
            'Take C = 80 nF and f = 2 GHz. Nano means 10⁻⁹ and giga means 10⁹. They cancel out. At 0.90 V and 50% activity, dynamic power is 0.5 × 80 × 0.90² × 2 = 64.8 W.',
          ),
          t(
            'Ajoute 0,90 × 10 = 9 W de fuite. En dix secondes à 73,8 W, ce bloc consomme 738 J.',
            'Add 0.90 × 10 = 9 W of leakage. At 73.8 W for ten seconds, the block uses 738 J.',
          ),
        ],
        trap: t(
          'Ici α compte les montées. Si tu comptes aussi les descentes d’un signal périodique, tu comptes deux fois chaque cycle complet.',
          'Here α counts rising transitions. Counting both rising and falling edges of a periodic signal would count each full cycle twice.',
        ),
        lab: {
          title: t('Comparer les réglages d’un bloc', 'Compare settings for one block'),
          task: t(
            'Fixe la fréquence à 2 GHz et l’activité à 50 %. Passe de 1 à 0,8 V. Prédis la baisse de puissance dynamique, puis cherche le réglage le moins énergivore pour 100 milliards de cycles à tension fixe.',
            'Set 2 GHz and 50% activity. Move from 1 to 0.8 V. Predict the dynamic power reduction, then find the lowest energy setting for 100 billion cycles at fixed voltage.',
          ),
          controls: [
            [t('Tension', 'Voltage'), 'V', 0.6, 1.2, 0.05, 0.9],
            [t('Fréquence', 'Frequency'), 'GHz', 1, 4, 0.25, 2],
            [t('Activité', 'Activity'), '%', 0, 100, 5, 50],
          ],
          calc: (v, h, a) => [
            switching(v, h, a),
            switching(v, h, a) + 10 * v,
            ((switching(v, h, a) + 10 * v) * 100) / h,
          ],
          metrics: [
            [t('Commutation', 'Switching'), 'W'],
            [t('Puissance totale', 'Total power'), 'W'],
            [t('Énergie du travail', 'Job energy'), 'J'],
          ],
          explain: (v, h, a) =>
            f(switching(v, h, a)) +
            ' W + ' +
            f(10 * v) +
            ' W. ' +
            t('Durée idéale de ', 'Ideal runtime of ') +
            f(100 / h) +
            ' s. ' +
            t(
              'On suppose ce couple tension et fréquence réalisable.',
              'Assume this voltage and frequency pair is feasible.',
            ),
          answer: t(
            'La commutation passe de 80 à 51,2 W, soit 36 % de moins. À activité et tension fixes, 4 GHz minimise ici l’énergie de fuite en réduisant la durée. Ce modèle ignore la limite thermique.',
            'Switching falls from 80 to 51.2 W, a 36% drop. At fixed activity and voltage, 4 GHz minimizes leakage energy here by reducing runtime. The model ignores thermal limits.',
          ),
        },
        quiz: [
          [
            t(
              'Une sortie de 4 fF effectue une montée et une descente à 0,5 V. Quelle énergie est dissipée ?',
              'A 4 fF output rises and falls at 0.5 V. How much energy is dissipated?',
            ),
            1,
            'fJ',
            t('Compte un cycle complet.', 'Count one full cycle.'),
            t('4 × 0,5² = 1 femtojoule.', '4 × 0.5² = 1 femtojoule.'),
          ],
          [
            t(
              'À tension et activité fixes, un bloc dissipe 60 W de commutation et 8 W de fuite. Il double sa fréquence. Quelle puissance totale atteint-il ?',
              'At fixed voltage and activity, a block dissipates 60 W switching and 8 W from leakage. Frequency doubles. What is total power now?',
            ),
            128,
            'W',
            t(
              'Seul le premier terme dépend de f dans ce modèle.',
              'Only the first term depends on f in this model.',
            ),
            t('2 × 60 + 8 = 128 W.', '2 × 60 + 8 = 128 W.'),
          ],
        ],
        recall: [
          t(
            'Pourquoi deux programmes à la même fréquence peuvent-ils consommer des puissances différentes ?',
            'Why can two programs at the same clock frequency draw different power?',
          ),
          t(
            'Les données et les unités sollicitées modifient l’activité de commutation. Le trafic mémoire et la température peuvent aussi varier.',
            'Data and active units change switching activity. Memory traffic and temperature may also differ.',
          ),
        ],
        terms: [
          [
            t('Capacité électrique', 'Capacitance'),
            t('Charge stockée par volt, en farads.', 'Stored charge per volt, in farads.'),
          ],
          [
            t('Fuite', 'Leakage'),
            t(
              'Courant résiduel même quand un circuit ne commute pas.',
              'Residual current even when a circuit does not switch.',
            ),
          ],
          [
            t('Fréquence', 'Frequency'),
            t('Nombre de cycles par seconde, en hertz.', 'Cycles per second, in hertz.'),
          ],
        ],
        refs: [capacitor, cmos],
      },
      {
        title: t('Du trafic mémoire à la chaleur', 'From memory traffic to heat'),
        lead: t(
          'Le modèle produit le même texte avec deux fois moins de lectures. Où le voit-on sur le compteur et le thermomètre ?',
          'The model produces the same text with half as many reads. Where does that show up on a meter and a thermometer?',
        ),
        sections: [
          [
            t('Suivre un octet', 'Trace a byte'),
            t(
              'Un poids peut quitter une pile de mémoire, traverser des interconnexions, passer dans un cache puis rejoindre un registre près du calcul. Chaque étape sollicite des circuits et déplace de la charge.',
              'A weight may leave a memory stack, cross interconnects, enter a cache and reach a register near the arithmetic unit. Each step activates circuits and moves charge.',
            ),
            t(
              'Choisis une frontière, par exemple la sortie de la mémoire externe. Mesure les octets traversant cette frontière par seconde. Multiplie ce débit par une énergie moyenne par octet pour estimer la contribution du transfert à la puissance.',
              'Choose a boundary, such as the output of external memory. Measure bytes crossing it each second. Multiply that rate by average energy per byte to estimate the power contribution from transfers.',
            ),
            t(
              'À 1 000 Go/s, 10¹² octets traversent le lien chaque seconde. Un picojoule vaut 10⁻¹² joule. Si un octet coûte 40 picojoules, on obtient 10¹² × 40 × 10⁻¹² = 40 W, soit 40 joules par seconde. Les coûts par octet de ce cours sont fictifs.',
              'At 1,000 GB/s, 10¹² bytes cross the link each second. A picojoule is 10⁻¹² joule. At 40 picojoules per byte, that gives 10¹² × 40 × 10⁻¹² = 40 W, or 40 joules each second. Energy costs per byte here are hypothetical.',
            ),
          ],
          [
            t('Réutiliser au bon endroit', 'Reuse data in the right place'),
            t(
              'Si quatre multiplications réutilisent le même poids chargé une fois au lieu de quatre, trois transferts externes disparaissent. Les lectures locales et les multiplications consomment encore de l’énergie. Sur notre carte, les autres circuits absorbent 760 W : diviser le trafic par deux la fait passer de 800 à 780 W.',
              'If four multiplications reuse a weight loaded once instead of four times, three external transfers disappear. Local reads and multiplications still consume energy. On our card, the other circuits draw 760 W, so halving the traffic takes it from 800 to 780 W.',
            ),
            t(
              'Pour séparer l’effet du cache de celui de la vitesse, conserve le même nombre de requêtes et la même qualité. Relève les octets par requête, la puissance moyenne et la durée. Leur produit, puissance fois durée, donne l’énergie totale.',
              'To separate cache effects from speed, hold request count and quality fixed. Record bytes per request, average power and runtime. Multiply power by runtime to obtain total energy.',
            ),
          ],
          [
            t('Évacuer la chaleur', 'Remove heat'),
            t(
              'À l’équilibre, presque toute la puissance électrique absorbée finit en chaleur. Supposons que l’eau d’une plaque froide emporte toute cette chaleur. Un kilogramme d’eau liquide absorbe environ 4 180 joules pour se réchauffer de 1 °C.',
              'At steady state, nearly all electrical input power becomes heat. Assume water in a cold plate carries all of it away. A kilogram of liquid water absorbs about 4,180 joules to warm by 1°C.',
            ),
            t(
              'Si le débit massique vaut m kilogrammes par seconde, la hausse de température de l’eau est ΔT = P ÷ (4 180 × m). À 800 W et 0,04 kg/s, l’eau gagne 4,78 °C. Deux fois plus d’eau chaque seconde divise cette hausse par deux à puissance constante, soit 2,39 °C.',
              'At mass flow m kilograms per second, the water temperature rise is ΔT = P ÷ (4,180 × m). At 800 W and 0.04 kg/s, the water warms by 4.78°C. Twice the mass per second halves that rise at constant power, to 2.39°C.',
            ),
            t(
              'Pour estimer la température du silicium, il faudrait encore connaître la température d’entrée et la résistance thermique entre la puce et le fluide. Une puissance excessive peut déclencher une réduction de fréquence.',
              'Estimating silicon temperature also requires inlet temperature and thermal resistance between the chip and fluid. Excess power may trigger clock throttling.',
            ),
          ],
        ],
        example: [
          t('Repérer le mauvais dénominateur', 'Watch the denominator'),
          t(
            'Une carte absorbe 800 W et livre 400 tokens/s. Cela revient à 2 J par token. Un nouveau réglage donne 720 W mais seulement 240 tokens/s. Chaque token coûte maintenant 3 J.',
            'A card draws 800 W and delivers 400 tokens/s. That is 2 J per token. A different setting gives 720 W but only 240 tokens/s. Each token now costs 3 J.',
          ),
          t(
            'Pour une même quantité de texte, le réglage à plus faible puissance dépense ici 50 % d’énergie en plus.',
            'For the same amount of text, the lower power setting uses 50% more energy in this example.',
          ),
        ],
        trap: t(
          'Un écart entrée-sortie de 5 °C décrit le fluide. La jonction électronique peut être bien plus chaude. Une pompe plus rapide consomme aussi de l’énergie.',
          'A 5°C inlet-to-outlet rise describes the fluid. The chip junction can be much hotter. Faster pumping also costs energy.',
        ),
        lab: {
          title: t('Mesurer la chaleur transportée', 'Measure transported heat'),
          task: t(
            'À 40 pJ par octet et 0,04 kg/s, compare 1 000 et 500 Go/s. Reviens au premier débit mémoire puis double le débit d’eau. Quel changement économise de la puissance informatique ?',
            'At 40 pJ per byte and 0.04 kg/s, compare 1,000 and 500 GB/s. Restore the first memory rate, then double water flow. Which change saves IT power?',
          ),
          controls: [
            [t('Trafic externe', 'External traffic'), t('Go/s', 'GB/s'), 0, 4000, 100, 1000],
            [t('Énergie par octet', 'Energy per byte'), t('pJ/o', 'pJ/B'), 10, 100, 5, 40],
            [t('Débit d’eau', 'Water mass flow'), 'kg/s', 0.02, 0.2, 0.01, 0.04],
          ],
          calc: cooling,
          metrics: [
            [t('Transferts', 'Transfers'), 'W'],
            [t('Carte entière', 'Whole card'), 'W'],
            [t('Échauffement de l’eau', 'Water temperature rise'), '°C'],
          ],
          explain: (b, e, m) =>
            t('Les autres circuits absorbent 760 W. ', 'Other circuits draw 760 W. ') +
            f(cooling(b, e, m)[1]) +
            ' W ÷ (4 180 × ' +
            f(m) +
            ') ≈ ' +
            f(cooling(b, e, m)[2]) +
            ' °C.',
          answer: t(
            'Moitié moins de trafic retire 20 W et fait passer la hausse de 4,78 à 4,67 °C. Doubler le débit d’eau ramène la hausse à 2,39 °C, toujours à 800 W hors pompe.',
            'Halving traffic removes 20 W and reduces the rise from 4.78 to 4.67°C. Doubling water flow brings the rise down to 2.39°C, still at 800 W excluding the pump.',
          ),
        },
        quiz: [
          [
            t(
              'Un lien transfère 2 000 Go/s pour 25 pJ par octet. Quelle puissance cela représente-t-il ?',
              'A link transfers 2,000 GB/s at 25 pJ per byte. How much power does that use?',
            ),
            50,
            'W',
            t('Giga fois pico donne un millième.', 'Giga times pico is one thousandth.'),
            t('2 000 × 25 ÷ 1 000 = 50 W.', '2,000 × 25 ÷ 1,000 = 50 W.'),
          ],
          [
            t(
              'À 0,10 kg/s et 4 180 J/(kg·°C), quelle puissance l’eau transporte-t-elle pour une hausse de 2 °C ?',
              'At 0.10 kg/s and 4,180 J/(kg·°C), how much heat per second does water carry for a 2°C rise?',
            ),
            836,
            'W',
            t(
              'Multiplie le débit, la capacité thermique massique et la hausse.',
              'Multiply flow, specific heat and temperature rise.',
            ),
            t('0,10 × 4 180 × 2 = 836 W.', '0.10 × 4,180 × 2 = 836 W.'),
          ],
        ],
        recall: [
          t('Quelle mesure relie énergie et service utile ?', 'What measure connects energy to useful service?'),
          t(
            'Divise les joules par les résultats utiles à qualité comparable. En régime stable, watts divisés par résultats par seconde donne le même rapport.',
            'Divide joules by useful results at comparable quality. At steady state, watts divided by results per second gives the same ratio.',
          ),
        ],
        terms: [
          [
            t('Plaque froide', 'Cold plate'),
            t(
              'Pièce qui transfère vers un fluide la chaleur d’un composant.',
              'Part that transfers component heat into a fluid.',
            ),
          ],
          [
            t('Débit massique', 'Mass flow'),
            t('Masse traversant une section par unité de temps.', 'Mass crossing a section per unit time.'),
          ],
          [
            t('Résistance thermique', 'Thermal resistance'),
            t(
              'Écart de température par watt transféré entre deux points, à l’équilibre.',
              'Steady-state temperature difference per watt transferred between two points.',
            ),
          ],
        ],
        refs: [thermal, movement],
      },
      {
        title: t('Combien de baies le site peut-il alimenter ?', 'How many racks can the site power?'),
        lead: t(
          'Un bâtiment de 960 kW semble pouvoir accueillir vingt-quatre baies de 40 kW. Retrouve les quatre baies qui manquent.',
          'A 960 kW building seems to fit twenty-four 40 kW racks. Account for the four missing racks.',
        ),
        sections: [
          [
            t('Choisir le bon compteur', 'Choose the right meter'),
            t(
              'Une baie rassemble des serveurs et des commutateurs réseau. Notre budget informatique inclut tous ces équipements. Les pompes, les ventilateurs du bâtiment et les pertes de distribution utilisent aussi de l’électricité. Le compteur du site additionne les deux parts. Ici, une baie de 40 kW en demande 48 au compteur.',
              'A rack holds servers and network switches. Our IT budget includes all of that equipment. Pumps, building fans and power distribution losses also use electricity. The facility meter counts both parts. Here, a 40 kW rack takes 48 kW at the meter.',
            ),
            t(
              'Le PUE est le rapport de l’énergie totale du site à l’énergie des équipements informatiques, pour une même période et un même périmètre. Un mégawattheure (MWh) est l’énergie d’une puissance de 1 000 kW pendant une heure. Si le site consomme 12 MWh dont 10 MWh pour l’informatique, son PUE vaut 1,20.',
              'Power usage effectiveness (PUE) divides total facility energy by IT equipment energy over the same period and boundary. A megawatt-hour (MWh) is the energy of 1,000 kW drawn for one hour. A facility using 12 MWh with 10 MWh going to IT has a PUE of 1.20.',
            ),
            t(
              'Les 2 MWh restants représentent 20 % de l’énergie informatique ou environ 16,7 % du total. Un PUE bas décrit les frais énergétiques du bâtiment. Un calcul inutile peut tourner sur un site très efficace.',
              'The remaining 2 MWh are 20% of IT energy or about 16.7% of the total. A low PUE indicates low facility overhead. A highly efficient facility can still run useless workloads.',
            ),
          ],
          [
            t('Passer des moyennes aux baies entières', 'Turn averages into whole racks'),
            t(
              'Pour un premier scénario, supposons le rapport des puissances stable et égal à 1,20. Avec 960 kW au compteur, le budget informatique vaut 960 ÷ 1,20 = 800 kW. La différence de 160 kW couvre le reste.',
              'For a first estimate, assume the power ratio stays at 1.20. With 960 kW at the meter, the IT budget is 960 ÷ 1.20 = 800 kW. The 160 kW difference covers overhead.',
            ),
            t(
              'À 40 kW par baie complète, vingt entrent dans le budget. À 42 kW, le quotient vaut 19,0476. On retient dix-neuf baies : elles tirent 957,6 kW au compteur et laissent 2,4 kW de marge. Arrondir au plus proche donnerait parfois une baie de trop.',
              'At 40 kW per full rack, twenty fit the budget. At 42 kW the quotient is 19.0476. Keep nineteen racks: they draw 957.6 kW at the meter and leave 2.4 kW. Rounding to the nearest integer can overcommit power.',
            ),
            t(
              'Un PUE annuel ne prédit pas la demande de pointe. La météo, le taux de charge et les démarrages changent les puissances. Un jour de chaleur où le rapport monte à 1,30, le même site n’alimente plus que dix-sept baies de 42 kW. Vérifie les limites locales de distribution et de refroidissement, la redondance et la marge de sécurité avant de retenir un dimensionnement.',
              'Annual PUE cannot predict peak demand. Weather, load and startup events change power. On a hot day when the ratio rises to 1.30, the same site feeds only seventeen 42 kW racks. Check local power and cooling limits, redundancy and safety margins before committing to a design.',
            ),
          ],
          [
            t('Compter le travail qui arrive à temps', 'Count work delivered on time'),
            t(
              'Fixe le modèle, le mélange de requêtes et les critères de qualité et de délai. Si une baie produit 1 000 tokens/s et que seuls 80 % comptent dans des réponses acceptées à temps, elle fournit 800 tokens/s utiles.',
              'Fix the model, request mix, quality criteria and deadline. If one rack produces 1,000 tokens/s and only 80% belong to acceptable responses delivered on time, it yields 800 useful tokens/s.',
            ),
            t(
              'Vingt baies identiques et indépendantes livrent alors 16 000 tokens/s. Si elles partagent une file saturée, un stockage ou un réseau, le débit ne suit plus nécessairement le nombre de baies. Mesure-le à plusieurs tailles.',
              'Twenty identical independent racks then deliver 16,000 tokens/s. If they share a saturated queue, storage or network, throughput may stop scaling with rack count. Measure it at several sizes.',
            ),
          ],
        ],
        example: [
          t('Le coût d’un token à la prise', 'Energy per token at the meter'),
          t(
            '960 kW correspondent à 960 000 joules chaque seconde. À 16 000 tokens/s utiles, le site dépense 60 J par token utile. Les équipements informatiques seuls en dépensent 50.',
            '960 kW means 960,000 joules each second. At 16,000 useful tokens/s the facility spends 60 J per useful token. IT equipment alone spends 50.',
          ),
          t(
            'À puissance constante, passer de 80 % à 90 % de tokens utiles donne 18 000 tokens/s et environ 53,3 J par token utile.',
            'At constant power, going from 80% to 90% useful tokens gives 18,000 useful tokens/s and about 53.3 J per useful token.',
          ),
        ],
        trap: t(
          'Utiliser 960 × 0,80 pour retirer les frais confond les deux dénominateurs. Divise par le rapport total sur informatique.',
          'Using 960 × 0.80 to remove overhead mixes up the denominators. Divide by the total-to-IT ratio.',
        ),
        lab: {
          title: t('Tester la dernière baie', 'Test the last rack'),
          task: t(
            'Fixe le budget à 960 kW et la baie à 42 kW. Passe le rapport de 1,20 à 1,21. Quel pourcentage entier de tokens utiles permet encore de servir 15 000 tokens/s ?',
            'Set a 960 kW budget and 42 kW per rack. Raise the ratio from 1.20 to 1.21. What whole percentage of useful tokens still allows 15,000 tokens/s?',
          ),
          controls: [
            [t('Budget du site', 'Site budget'), 'kW', 480, 1920, 40, 960],
            [t('Rapport de puissance', 'Power ratio'), '×', 1, 1.6, 0.01, 1.2],
            [t('Puissance par baie', 'Power per rack'), 'kW', 20, 80, 1, 40],
            [t('Tokens utiles', 'Useful tokens'), '%', 50, 100, 1, 80],
          ],
          calc: sizing,
          metrics: [
            [t('Baies entières', 'Whole racks'), ''],
            [t('Débit utile', 'Useful rate'), 'tokens/s'],
            [t('Marge du site', 'Site headroom'), 'kW'],
          ],
          explain: (budget, ratio, power, efficiency) =>
            f(budget) +
            ' ÷ (' +
            f(power) +
            ' × ' +
            f(ratio) +
            ') ≈ ' +
            f(budget / (power * ratio)) +
            t(' baies. Chaque baie active livre ', ' racks. Each active rack delivers ') +
            f(10 * efficiency) +
            ' tokens/s.',
          answer: t(
            'On passe de 19 à 18 baies. Il faut au moins 15 000 ÷ 18 000 ≈ 83,33 %, soit 84 % par pas entier. On obtient alors 15 120 tokens/s utiles.',
            'Capacity falls from 19 to 18 racks. You need at least 15,000 ÷ 18,000 ≈ 83.33%, or 84% in whole steps. That yields 15,120 useful tokens/s.',
          ),
        },
        quiz: [
          [
            t(
              'Pour 600 kW au site, un rapport stable de 1,25 et 32 kW par baie, combien de baies entières peut-on alimenter ?',
              'At 600 kW facility power, a steady 1.25 ratio and 32 kW per rack, how many full racks fit?',
            ),
            15,
            t('baies', 'racks'),
            t('Commence par le budget informatique.', 'Start with the IT budget.'),
            t('600 ÷ 1,25 = 480 kW, puis 480 ÷ 32 = 15.', '600 ÷ 1.25 = 480 kW, then 480 ÷ 32 = 15.'),
          ],
          [
            t(
              'Le site consomme 600 kW et délivre 12 000 tokens utiles par seconde. Combien de joules par token utile ?',
              'The site draws 600 kW and delivers 12,000 useful tokens each second. How many joules per useful token?',
            ),
            50,
            'J',
            t('Convertis les kilowatts en watts.', 'Convert kilowatts to watts.'),
            t('600 000 ÷ 12 000 = 50 J.', '600,000 ÷ 12,000 = 50 J.'),
          ],
        ],
        recall: [
          t(
            'Pourquoi une installation avec un excellent PUE peut-elle dépenser beaucoup par réponse ?',
            'Why can a site with excellent PUE still use a lot of energy per response?',
          ),
          t(
            'Le PUE compare deux compteurs électriques. Il ne compte ni les réponses utiles ni l’énergie dépensée par les serveurs pour en produire une.',
            'PUE compares two energy meters. It counts neither useful responses nor the energy servers spend producing one.',
          ),
        ],
        terms: [
          [
            t('Baie', 'Rack'),
            t('Armoire de serveurs et d’équipements réseau.', 'Cabinet for servers and network equipment.'),
          ],
          [
            'PUE',
            t(
              'Énergie du site divisée par l’énergie informatique sur une même période.',
              'Facility energy divided by IT energy over the same period.',
            ),
          ],
          [
            t('Marge', 'Headroom'),
            t(
              'Puissance encore disponible sous la limite choisie.',
              'Power still available below the selected limit.',
            ),
          ],
        ],
        refs: [pue, thermal],
      },
    ],
  }
}

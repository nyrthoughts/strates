export const edge = [
  {
    title: 'La robotique embarquée',
    intro:
      'Applique les mêmes raisonnements à un robot qui trie des cubes. Relie la qualité des démonstrations, la fréquence des décisions, les transferts mémoire et la batterie.',
    caseTitle: 'Trois tokens pour trier un cube',
    brief:
      'Un robot virtuel doit choisir une action à 20 Hz. Son modèle vision-langage-action fictif utilise 3 milliards de poids denses. Chaque action demande trois tokens successifs. Chaque token impose une lecture des poids, y compris le premier. Prévois 10 ms fixes pour le reste du cycle, sans chevauchement. Au mode de puissance retenu, suppose 120 Go/s disponibles pour les poids. Toutes ces valeurs sont des hypothèses pédagogiques.',
    steps: [
      [
        'Quel volume de poids peut traverser la mémoire à chaque cycle ? Quel est le format le plus précis parmi BF16, INT8 et INT4 qui laisse passer au moins un token ?',
        'Calcule d’abord la période en secondes, puis retire les 10 ms fixes. Les préfixes sont décimaux.',
        'La période vaut 1 ÷ 20 = 0,05 s. Il reste 0,04 s pour les poids, donc 120 × 0,04 = 4,8 Go. BF16 demande 6 Go, INT8 en demande 3 et INT4 en demande 1,5. Parmi ces formats, INT8 conserve le plus de bits tout en laissant passer un token.',
      ],
      [
        'Le robot a besoin des trois tokens avant la fin du cycle. Quel format reste candidat ? Quelle marge théorique reste-t-il ?',
        'Compte seulement les lectures complètes. Le premier token est déjà inclus dans les trois lectures.',
        'Le plafond est de 0 token en BF16, 1 en INT8 et 3 en INT4. En INT4, trois lectures coûtent 4,5 Go, soit 37,5 ms à 120 Go/s. Le cycle atteint au moins 47,5 ms. Il reste au mieux 2,5 ms pour les coûts oubliés. Une seule passe qui produirait plusieurs commandes changerait ce calcul.',
      ],
      [
        'Après échauffement, la bande passante utile tombe à 90 Go/s. La batterie délivre 80 Wh utiles. Le module consomme 25 W en moyenne et le reste 15 W. Peut-on annoncer deux heures à 20 Hz ?',
        'Calcule séparément l’autonomie moyenne et le respect du délai à chaud.',
        '80 Wh ÷ 40 W = 2 h d’autonomie estimée à cette charge. À chaud, seules deux lectures INT4 tiennent dans 3,6 Go. Les trois lectures demandent 50 ms, puis il faut encore 10 ms. L’objectif de cadence échoue malgré l’autonomie estimée.',
      ],
      [
        'Propose une modification et la mesure qui la validerait sur un appareil de type Jetson.',
        'Sépare la réduction du trafic, le comportement du modèle et la fréquence du contrôle local.',
        'À 90 Go/s, trois lectures doivent peser au plus 1,2 Go chacune. Avec quatre bits par poids, cela limite le modèle à 2,4 milliards de paramètres avant surcoûts. On peut aussi étudier une sortie continue groupée. Compare le taux de tri correct, les délais depuis l’image, les échéances manquées et la puissance à chaud sur les mêmes épisodes. Vérifie la prise en charge du format, les échelles, les tampons et le cache.',
      ],
    ],
    lessons: [
      {
        title: 'Deux horloges pour un même geste',
        lead: 'Un cube glisse sur la table pendant que le modèle prépare son prochain mouvement. Quand le robot peut-il prendre en compte cette nouvelle information ?',
        sections: [
          [
            'Fermer la boucle',
            'Observe le tri d’un cube dans une scène virtuelle. La caméra donne une image et les capteurs de position indiquent où se trouve la pince. La **perception** transforme ces mesures en informations utilisables. Une **politique** associe une action aux observations et à la consigne. Elle peut par exemple demander de déplacer la pince vers le cube bleu.',
            'Le robot exécute le mouvement et modifie ainsi sa prochaine observation. On parle de **boucle fermée** lorsque les nouvelles mesures servent à corriger l’action. Dans une séquence exécutée sans relire les capteurs, un écart initial peut persister jusqu’à la fin : la pince se ferme là où le cube se trouvait sur la dernière image.',
          ],
          [
            'Distinguer la décision du contrôle local',
            'Le modèle peut choisir une cible à une cadence relativement lente. Un contrôleur local compare plus souvent la position mesurée à la cible et corrige la commande. Si quelqu’un pousse la pince, les capteurs des articulations le mesurent et ce contrôleur réagit avant la prochaine image. Si le cube change de place, les articulations n’en savent rien : il faut une observation qui rende ce changement visible.',
            'Une fréquence f en hertz, ou Hz, compte les cycles par seconde. Pour une cadence régulière, la période en millisecondes vaut **1 000 ÷ f**. Dans notre exemple, la politique travaille à 10 Hz et le contrôle local à 500 Hz. Ces valeurs illustrent une architecture possible. La fréquence utile dépend des capteurs, de la tâche et du matériel.',
          ],
          [
            'Préparer plusieurs actions ensemble',
            'Une politique peut proposer un bloc de commandes futures en une seule fois. Cette technique, appelée **action chunking**, permet de planifier un mouvement cohérent. Si le bloc contient huit commandes espacées de 20 ms, il couvre huit intervalles, soit 160 ms.',
            'On peut exécuter les huit commandes ou ne garder que les premières et recalculer la suite avec une nouvelle image. Le premier choix espace les décisions. Le second réagit plus vite aux changements si le calcul finit à temps. Une commande du bloc peut elle-même servir de cible au contrôleur local pendant plusieurs cycles.',
          ],
        ],
        example: [
          'Suivre une image sur une frise',
          'Une image est prise à 0 ms et la politique livre une cible à 35 ms. Si le contrôleur lit les cibles à 0, 2, 4 ms et ainsi de suite, la première lecture possible a lieu à 36 ms. La cible repose alors sur une image vieille de 36 ms.',
          'Si la caméra prend une image toutes les 100 ms et que le cube bouge à 40 ms, le changement devient visible à 100 ms au plus tôt. Avec le même calcul, le contrôleur peut lire la nouvelle cible à 136 ms, soit 96 ms après le mouvement du cube.',
        ],
        trap: 'Une politique qui publie 20 décisions par seconde peut utiliser des images anciennes en cas de file d’attente. Mesure aussi le temps écoulé entre la capture et la première commande issue de cette image.',
        lab: {
          title: 'Suivre les deux horloges',
          task: 'Garde le contrôleur à 500 Hz. Passe la politique de 10 à 20 Hz avec un calcul de 35 ms. Prédis la marge à chaque fois, puis monte le calcul à 60 ms. Suppose des cycles sans chevauchement.',
          controls: [
            ['Politique', 'Hz', 5, 50, 5, 10],
            ['Contrôle local', 'Hz', 100, 1000, 100, 500],
            ['Temps de calcul', 'ms', 5, 100, 5, 35],
          ],
          calc: (f, c, t) => [1000 / f - t, 1000 / f, 1000 / c, c / f],
          metrics: [
            ['Marge par décision', 'ms'],
            ['Période de décision', 'ms'],
            ['Période locale', 'ms'],
            ['Cycles locaux moyens', ''],
          ],
          explain: (f, c, t) =>
            'La politique dispose de ' +
            (1000 / f).toLocaleString('fr-FR') +
            ' ms. Le contrôleur lit sa cible toutes les ' +
            (1000 / c).toLocaleString('fr-FR') +
            ' ms. ' +
            (t > 1000 / f
              ? 'Le calcul seul dépasse le délai.'
              : 'La marge restante doit encore couvrir la capture, les transferts et les variations de durée.'),
          answer:
            'À 10 Hz, il reste 65 ms et le contrôle local effectue 50 cycles par décision. À 20 Hz, il reste 15 ms pour 25 cycles locaux exécutés en parallèle. À 60 ms de calcul, la politique dépasse son délai de 10 ms.',
        },
        quiz: [
          [
            'Une politique reçoit une nouvelle image toutes les 40 ms. Quelle est sa fréquence maximale avec une image différente par décision ?',
            25,
            'Hz',
            'Une seconde contient 1 000 ms.',
            '1 000 ÷ 40 = 25 Hz.',
          ],
          [
            'Un bloc contient 12 commandes. Chaque commande occupe un intervalle à 50 Hz. Combien de millisecondes couvre le bloc entier ?',
            240,
            'ms',
            'Calcule la durée d’un intervalle avant de multiplier.',
            'Chaque intervalle dure 20 ms. Les 12 intervalles couvrent 240 ms.',
          ],
        ],
        recall: [
          'Quels changements une boucle locale rapide peut-elle corriger sans nouvelle image ?',
          'Elle peut réagir aux erreurs visibles dans ses propres capteurs, comme un écart de position. Pour déplacer la cible après le glissement du cube, il faut une mesure de ce glissement.',
        ],
        terms: [
          ['Politique', 'Règle ou modèle qui choisit des actions à partir des observations et de la consigne.'],
          ['Boucle fermée', 'Système qui utilise les nouvelles mesures pour corriger ses commandes.'],
          ['Action chunking', 'Prédiction groupée de plusieurs commandes futures.'],
          ['Période', 'Durée entre deux cycles successifs à fréquence régulière.'],
        ],
        refs: [
          [
            'ROS 2 Control · Lecture, calcul et écriture des commandes',
            'https://control.ros.org/rolling/doc/ros2_control/controller_manager/doc/userdoc.html',
          ],
          ['Zhao et al. · ACT et séquences d’actions', 'https://tonyzhaozh.github.io/aloha/'],
        ],
      },
      {
        title: 'Apprendre à trier par démonstration',
        lead: 'Le robot réussit avec le cube bleu à gauche. Quand tu inverses les couleurs, il prend encore le cube de gauche. Comment découvrir ce qu’il a réellement appris ?',
        sections: [
          [
            'Relier une consigne à une action',
            'Un modèle **VLA**, pour vision, langage et action, combine des observations visuelles et une consigne pour proposer des commandes. L’encodeur visuel transforme les régions de l’image en vecteurs. Une projection les rend compatibles avec les vecteurs du texte. Le modèle peut aussi recevoir l’état du robot selon son architecture.',
            'Dans OpenVLA, la sortie prend la forme de tokens qui représentent des composantes discrétisées du mouvement. Une valeur continue, comme un déplacement, est associée à une plage de valeurs, une **case** : 3,7 cm vers la gauche tombe par exemple dans la case −4 cm. Le système reconvertit ensuite le token prédit en une commande numérique, ici 4 cm vers la gauche. La scène ne montre que cinq cases ; un vrai modèle en utilise bien davantage.',
          ],
          [
            'Comprendre deux façons de produire le geste',
            'Le modèle π₀ utilise une approche appelée **flow matching**. Pendant l’apprentissage, il apprend à transformer progressivement du bruit en une suite d’actions continues compatible avec la scène. Pendant la prédiction, plusieurs étapes numériques réalisent cette transformation. Le coût dépend donc aussi du nombre de ces étapes.',
            '**LeRobot** est une bibliothèque qui aide à enregistrer des démonstrations, manipuler des jeux de données et entraîner ou comparer des politiques. Tu peux y examiner les images, les mesures et les commandes associées à un même instant. Pour comparer deux politiques, conserve la même tâche, les mêmes conditions et le même critère de réussite.',
          ],
          [
            'Créer une démonstration exploitable',
            'En **téléopération**, une personne guide le robot. Un épisode rassemble la consigne et la série horodatée des observations, des états et des commandes jusqu’à la fin d’un essai. En apprentissage par imitation, le modèle tente de reproduire l’action montrée au vu de ce qu’il pouvait observer.',
            'Un décalage entre caméra et commandes peut lui faire associer le mauvais geste à l’image : la commande « fermer » tombe par exemple sur une photo où la pince est encore en l’air. Examine les transitions, comme le moment où la pince se ferme. Vérifie aussi que chaque consigne apparaît avec plusieurs dispositions. Sinon, une position fixe peut suffire à réussir sans tenir compte des mots.',
          ],
          [
            'Tester une situation vraiment nouvelle',
            'Réserve des épisodes entiers pour l’évaluation. Deux images consécutives du même geste se ressemblent tellement qu’une séparation aléatoire image par image peut donner une fausse impression de généralisation. Prépare aussi des essais où une seule propriété change, puis des combinaisons nouvelles.',
          ],
        ],
        example: [
          'Démasquer le raccourci « toujours à gauche »',
          'Sur 100 essais, le cube demandé apparaît 95 fois à gauche. Une politique qui choisit toujours la gauche réussit 95 % des essais. Dès que tu présentes 50 cubes cibles à gauche et 50 à droite, sa réussite tombe à 50 %.',
          'Pour isoler le rôle des mots, garde exactement la même scène et demande alternativement le cube rouge et le cube bleu. Une politique qui reproduit toujours le même geste ignore une information essentielle.',
        ],
        trap: 'Mille images presque identiques peuvent représenter un seul geste. Mesure la diversité des scènes, des consignes et des reprises après erreur. Une politique peut rencontrer ses propres erreurs dès son premier essai autonome.',
        lab: {
          title: 'Détecter un score trompeur',
          task: 'La politique réussit 100 % des cas à gauche et 0 % à droite. Compare un test avec 90 % de cibles à gauche à un test équilibré. Relève ensuite la réussite à droite à 80 %.',
          controls: [
            ['Cibles à gauche', '%', 0, 100, 5, 90],
            ['Réussite à gauche', '%', 0, 100, 5, 100],
            ['Réussite à droite', '%', 0, 100, 5, 0],
          ],
          calc: (p, l, r) => [(p * l + (100 - p) * r) / 100, (l + r) / 2, Math.abs(l - r)],
          metrics: [
            ['Réussite globale', '%'],
            ['Test équilibré', '%'],
            ['Écart entre côtés', 'points'],
          ],
          explain: (p, l, r) =>
            'Sur 100 essais, ' +
            p +
            ' visent la gauche et ' +
            (100 - p) +
            ' la droite. La moyenne pondérée vaut (' +
            p +
            ' × ' +
            l +
            ' + ' +
            (100 - p) +
            ' × ' +
            r +
            ') ÷ 100. Le test équilibré donne le même poids aux deux côtés.',
          answer:
            'La première politique passe de 90 % à 50 % dès que les deux côtés ont le même poids. Avec 80 % à droite et 100 % à gauche, elle atteint 90 % sur le test équilibré. Vérifie ensuite les couleurs et les consignes inédites.',
        },
        quiz: [
          [
            'Un enregistrement à cadence régulière de 25 images par seconde dure 12 secondes. Combien d’images contient-il, sans image finale supplémentaire ?',
            300,
            'images',
            'Multiplie la fréquence par la durée.',
            '25 × 12 = 300 images pour un seul épisode.',
          ],
          [
            'Une politique réussit 36 essais sur 40 avec des cubes connus et 12 sur 20 avec de nouveaux cubes. Quel est l’écart de réussite en points de pourcentage ?',
            30,
            'points',
            'Calcule deux taux séparés.',
            '36 ÷ 40 = 90 %. 12 ÷ 20 = 60 %. Leur écart vaut 30 points.',
          ],
        ],
        recall: [
          'Comment tester si une politique utilise vraiment la consigne de couleur ?',
          'Garde la scène fixe et change seulement la consigne. Inverse ensuite la position des objets. Évalue chaque combinaison sur des épisodes distincts de l’entraînement.',
        ],
        terms: [
          ['VLA', 'Modèle qui associe vision et langage pour produire des actions.'],
          ['Téléopération', 'Pilotage du robot à distance par une personne.'],
          ['Épisode', 'Suite complète d’observations et d’actions pour une tentative.'],
          ['Généralisation', 'Capacité à réussir dans des situations nouvelles.'],
        ],
        refs: [
          ['OpenVLA · Architecture et actions discrètes', 'https://openvla.github.io/'],
          ['Physical Intelligence · π₀ et actions continues', 'https://www.pi.website/blog/pi0'],
          ['Hugging Face · Bibliothèque LeRobot', 'https://huggingface.co/docs/lerobot/en/index'],
        ],
      },
      {
        title: 'Du simulateur à la table réelle',
        lead: 'Le tri fonctionne parfaitement dans le simulateur. Sur une vraie table, la pince arrive au bon endroit mais le cube glisse. Quelle partie de la simulation faut-il examiner en premier ?',
        sections: [
          [
            'Reconstruire une expérience',
            'Un simulateur conserve un **état** du monde, par exemple la position et la vitesse du cube. À chaque petit intervalle, appelé **pas de temps**, le moteur physique estime comment cet état change sous l’effet des forces, des contacts et des commandes. Un modèle de capteur convertit ensuite cet état en observations, comme une image.',
            'MuJoCo propose notamment des outils pour modéliser les articulations, les contacts et les contraintes mécaniques. Isaac Sim permet de construire des scènes, de simuler la physique et les capteurs et de produire des données synthétiques. Le choix dépend de la question étudiée et de la fidélité nécessaire.',
          ],
          [
            'Localiser le premier désaccord',
            'Le **sim-to-real gap** est l’écart entre ce qui se passe en simulation et ce qui arrive dans le monde réel. Compare les deux essais étape par étape. Si le modèle localise mal le cube avant même le geste, examine l’image, la lumière et la position de la caméra.',
            'Si la pince atteint le bon endroit puis que le cube glisse, compare les contacts, le frottement et la masse. Si le geste semble en retard, regarde les horodatages et les délais de commande. Plusieurs causes peuvent donner la même erreur finale. La première divergence aide à choisir le test suivant.',
          ],
          [
            'Varier ce qui pourrait changer',
            'La **randomisation de domaine** consiste à tirer des variantes du monde simulé pendant l’entraînement. On peut modifier les textures, l’éclairage, la position de la caméra, puis tester séparément des propriétés physiques comme le frottement. Le modèle rencontre ainsi plusieurs façons de réussir la même tâche. Face à des cubes glissants, il peut par exemple apprendre à serrer plus fort.',
            'Choisis des plages plausibles à partir d’observations. Si les variantes sont trop proches, le modèle reste fragile. Si elles rendent les indices utiles invisibles ou l’action impossible, ses échecs deviennent difficiles à interpréter. Conserve un ensemble de conditions inédites pour le test final.',
          ],
          [
            'Vérifier le transfert',
            'Compare une politique de référence et une politique entraînée avec variation. Donne-leur les mêmes conditions initiales. Note le nombre d’essais, les réussites, la première étape ratée et le temps de tri. Répète l’expérience sur plusieurs séries. Un petit écart sur quelques essais peut venir du hasard.',
          ],
        ],
        example: [
          'Lire deux écarts ensemble',
          'La politique A est entraînée dans un seul monde simulé, la politique B sur des variantes. Sur 100 essais dans chaque environnement, A réussit 98 tris simulés et 64 réels. B en réussit 90 simulés et 81 réels. L’écart passe de 34 à 9 points. Dans le monde réel, B gagne 17 points.',
          'Une politique C qui réussit 50 tris de chaque côté présente un écart nul. Elle reste moins utile que B. Il faut donc suivre à la fois le score réel et l’écart entre environnements.',
        ],
        trap: 'Ajuster le simulateur après chaque résultat du test final transforme ce test en outil de réglage. Réserve une dernière série de scènes et d’objets que tu n’as jamais utilisés pour choisir les paramètres.',
        lab: {
          title: 'Diagnostiquer une politique de tri',
          task: 'Sur 100 essais simulés et 100 réels, fixe la réussite simulée à 95 %. Dans le monde réel, compte 10 erreurs de localisation et 25 glissements. Supprime ensuite 20 glissements. Quel poste explique la progression ?',
          controls: [
            ['Glissements', 'essais', 0, 50, 1, 25],
            ['Erreurs de localisation', 'essais', 0, 50, 1, 10],
            ['Réussite simulée', '%', 0, 100, 1, 95],
          ],
          calc: (g, l, s) => [100 - g - l, s - (100 - g - l), g + l],
          metrics: [
            ['Réussite réelle', '%'],
            ['Simulation moins réel', 'points'],
            ['Échecs réels', 'essais'],
          ],
          explain: (g, l, s) =>
            'Chaque essai raté appartient à une seule catégorie, celle de sa première erreur. On retire ' +
            g +
            ' glissements et ' +
            l +
            ' erreurs de localisation aux 100 essais. Le score simulé de ' +
            s +
            ' % sert de référence. Ces compteurs illustrent un diagnostic, sans simuler la physique.',
          answer:
            'La réussite réelle passe de 65 % à 85 %. L’écart passe de 30 à 10 points. La baisse des glissements explique ces 20 points dans les données saisies. Pour savoir si la variation du frottement en est la cause, réalise une comparaison contrôlée.',
        },
        quiz: [
          [
            'Une simulation avance par intervalles de 2 ms. Combien d’intervalles faut-il pour représenter une décision toutes les 50 ms ?',
            25,
            'intervalles',
            'Divise la période de la décision par le pas simulé.',
            '50 ÷ 2 = 25 intervalles de simulation.',
          ],
          [
            'Sur 50 essais par environnement, on compte 45 succès simulés et 36 réels. Combien de points de réussite séparent les deux scores ?',
            18,
            'points',
            'Convertis la différence de comptes en proportion.',
            '(45 − 36) ÷ 50 × 100 = 18 points.',
          ],
        ],
        recall: [
          'Pourquoi un faible écart entre simulation et réalité peut-il masquer une mauvaise politique ?',
          'Les deux scores peuvent être faibles. Il faut évaluer le résultat réel, le nombre d’essais et les causes d’échec en plus de l’écart.',
        ],
        terms: [
          ['Sim-to-real', 'Passage d’une politique développée en simulation à un environnement réel.'],
          [
            'Randomisation de domaine',
            'Variation des propriétés du simulateur pour exposer le modèle à des conditions diverses.',
          ],
          [
            'Donnée synthétique',
            'Observation ou exemple produit artificiellement, par exemple par un simulateur.',
          ],
        ],
        refs: [
          ['Tobin et al. · Variation des scènes simulées', 'https://arxiv.org/abs/1703.06907'],
          ['MuJoCo · Dynamique et contacts', 'https://mujoco.readthedocs.io/en/stable/computation/index.html'],
          ['NVIDIA · Isaac Sim', 'https://docs.isaacsim.omniverse.nvidia.com/latest/index.html'],
        ],
      },
      {
        title: 'Tenir le délai avec une batterie',
        lead: 'Le modèle tient en mémoire et le premier essai finit à temps. Après plusieurs minutes, les commandes arrivent trop tard. Comment distinguer un problème de trafic mémoire, de chaleur ou d’énergie ?',
        sections: [
          [
            'Établir un budget de bout en bout',
            'Le calcul embarqué, ou **edge**, s’exécute à proximité des capteurs. Dans un système de type Jetson, plusieurs composants utilisent la même mémoire. La caméra, le processeur et le GPU peuvent donc se partager une bande passante limitée. Le débit maximal de la fiche technique est une première borne.',
            'À 20 Hz, une décision doit arriver toutes les 50 ms. Dans un cycle strictement séquentiel, retire le temps de capture, la préparation des images et la transmission des commandes. Le reste sert au modèle. Si certaines étapes se chevauchent, trace leur chronologie et mesure l’âge des observations lors de la commande.',
          ],
          [
            'Limiter les lectures',
            'Pour un modèle dense de N poids codés sur b bits, compte N × b ÷ 8 octets pour une lecture complète. Si chaque token impose une nouvelle lecture et que le débit utile vaut D octets par seconde, une lecture demande au moins **N × b ÷ (8 × D) secondes** dans ce scénario.',
            'Divise le budget disponible par cette durée et garde la partie entière pour obtenir un plafond de tokens. Ce raisonnement suppose que les poids doivent retraverser la mémoire pour chaque token. Un cache efficace, une prédiction groupée ou des sorties continues changent le modèle de calcul. Les conversions, les activations et le calcul lui-même peuvent aussi réduire le débit.',
          ],
          [
            'Séparer puissance et énergie',
            'Le watt mesure une puissance, soit un joule par seconde. Le wattheure mesure une énergie. Un système consommant 20 W pendant trois heures absorbe 60 Wh. L’autonomie estimée en heures vaut l’énergie utile en Wh divisée par la puissance moyenne totale en W. Compte aussi les capteurs et les moteurs.',
            'Le **TDP** est un repère pour dimensionner la dissipation thermique selon les conventions du fabricant. Le mode de puissance configure les ressources accessibles au module. Pour connaître la consommation moyenne de la machine entière, mesure-la à l’alimentation sur des cycles représentatifs.',
          ],
          [
            'Mesurer après échauffement',
            'Quand le module chauffe, ses fréquences peuvent baisser. Compare les délais à froid puis en régime stable. Enregistre la température, les fréquences, la bande passante et la puissance pendant les mêmes épisodes. Rapporte aussi le délai dépassé par les 1 % de cycles les plus lents et la fraction des commandes reçues après leur échéance.',
          ],
        ],
        example: [
          'Une borne favorable peut être insuffisante',
          'Un milliard de poids à huit bits représente 1 Go. À 80 Go/s utiles, une lecture demande 12,5 ms. À 20 Hz, si l’image prend 15 ms et l’envoi de la commande 5 ms, il reste 30 ms au modèle. Deux lectures complètes peuvent tenir, avec une commande à 45 ms. Trois lectures demanderaient déjà 37,5 ms.',
          'Si la batterie fournit 90 Wh utiles et que la consommation moyenne de l’ensemble, moteurs et capteurs compris, vaut 45 W, on estime une autonomie de deux heures. Compter seulement les 20 W du calculateur ferait promettre 4,5 heures à tort. Ce calcul ne permet pas de conclure que les délais sont tenus. Si le débit utile tombe à 50 Go/s une fois le module chaud, deux lectures prennent 40 ms et la commande arrive à 60 ms, trop tard.',
        ],
        trap: 'Un débit de calcul annoncé pour un format précis ne dit rien du temps de lecture des poids. Avant de choisir une précision réduite, vérifie la disponibilité des opérations adaptées et mesure la qualité du tri avec ce format.',
        lab: {
          title: 'Chercher la cadence soutenable',
          task: 'Un modèle de 2 milliards de poids à 8 bits doit relire les poids deux fois par décision, avec 10 ms fixes. Garde 20 Hz et passe de 80 à 120 Go/s. Trouve le seuil théorique pour tenir le délai.',
          controls: [
            ['Débit disponible', 'Go/s', 40, 200, 5, 80],
            ['Fréquence', 'Hz', 5, 40, 5, 20],
            ['Bits par poids', 'bits', 4, 16, 4, 8],
            ['Lectures par décision', '', 1, 6, 1, 2],
          ],
          calc: (d, f, b, k) => [
            10 + (1000 * 2 * b * k) / (8 * d),
            1000 / f - 10 - (1000 * 2 * b * k) / (8 * d),
            Math.floor(((1000 / f - 10) * d * 8) / (2000 * b) + 1e-9),
          ],
          metrics: [
            ['Durée minimale', 'ms'],
            ['Marge maximale', 'ms'],
            ['Lectures possibles', ''],
          ],
          explain: (d, f, b, k) =>
            'Les ' +
            k +
            ' lectures déplacent ' +
            ((2 * b * k) / 8).toLocaleString('fr-FR') +
            ' Go à ' +
            d +
            ' Go/s. La période vaut ' +
            (1000 / f).toLocaleString('fr-FR') +
            ' ms. Les formats sont idéalisés, sans coût de conversion ni métadonnées. Ce calcul ignore aussi les autres accès mémoire.',
          answer:
            'À 80 Go/s, le cycle demande au moins 60 ms. À 120 Go/s, il demande au moins 43,33 ms. Pour déplacer 4 Go en 40 ms, il faut 100 Go/s. À ce seuil, le moindre surcoût fait dépasser la période.',
        },
        quiz: [
          [
            'Une batterie fournit 72 Wh utiles. Le module consomme 18 W en moyenne et les autres composants 12 W. Quelle autonomie estimes-tu en heures ?',
            2.4,
            'h',
            'Additionne les puissances avant de diviser.',
            '72 ÷ (18 + 12) = 2,4 h, soit 2 h 24 min.',
          ],
          [
            'Un modèle de 4 milliards de paramètres à 4 bits relit tous ses poids à 100 Go/s. Combien de millisecondes prend la lecture seule, hors métadonnées ?',
            20,
            'ms',
            'Convertis les bits en octets, puis les secondes en millisecondes.',
            'Les poids occupent 2 Go. À 100 Go/s, il faut 0,02 s, soit 20 ms.',
          ],
        ],
        recall: [
          'Quelles mesures faut-il réunir pour annoncer une cadence sur batterie ?',
          'Mesure le délai entre observation et commande, les dépassements en régime chaud, la puissance totale moyenne et l’énergie utile. Vérifie aussi la qualité des actions au format retenu.',
        ],
        terms: [
          ['Edge', 'Calcul réalisé localement près des capteurs ou de l’utilisateur.'],
          ['TDP', 'Repère de puissance thermique utilisé pour dimensionner le refroidissement.'],
          ['Wattheure', 'Énergie consommée par une puissance de 1 W maintenue pendant une heure.'],
          ['Échéance', 'Instant limite auquel un résultat doit être disponible.'],
        ],
        refs: [
          [
            'NVIDIA · Gamme Jetson Orin et modes de puissance',
            'https://www.nvidia.com/en-us/autonomous-machines/embedded-systems/jetson-orin/',
          ],
          ['JAX Scaling Book · Trafic mémoire en génération', 'https://jax-ml.github.io/scaling-book/inference/'],
        ],
      },
    ],
  },
]

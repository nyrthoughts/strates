export const base = [
  {
    title: 'Les fondations',
    intro: 'Passe du signal électrique au premier mot prédit par une machine.',
    caseTitle: 'Construire un prédicteur sur papier',
    brief:
      'Tu veux proposer la suite de « Le ciel est » sur un téléphone. Pour notre prototype, il n’y a que deux suites, « bleu » et « gris ». Tu vas construire la chaîne de calcul entière.',
    steps: [
      [
        'Dessine la chaîne. Représente chaque mot par un identifiant de 0 à 255. Quel volume brut faut-il pour les trois identifiants d’entrée ? Où intervient le dictionnaire ?',
        'Sépare les caractères saisis des numéros manipulés par le modèle.',
        'Le découpeur reconnaît trois mots dans ce prototype. Le dictionnaire associe chacun à un numéro. Huit bits distinguent 256 valeurs, donc trois octets suffisent, hors dictionnaire et longueur. Les vrais découpeurs peuvent garder les espaces et couper dans un mot.',
      ],
      [
        'On résume le contexte par [2, 1]. Les poids de « bleu » sont [1, −1], ceux de « gris » [0, 2]. Calcule les scores. Quel choix maximise le score ?',
        'Multiplie chaque coordonnée par le poids situé à la même place, puis additionne.',
        'Bleu donne 2 × 1 + 1 × (−1) = 1. Gris donne 2 × 0 + 1 × 2 = 2. Un choix du maximum retient « gris ». On a posé les poids à la main. L’entraînement apprendra de tels nombres.',
      ],
      [
        'Une mesure montre 2 ms de calcul et 8 ms d’attente mémoire, sans chevauchement. Tu peux doubler la vitesse d’une seule partie. Laquelle ? Que se passe-t-il si le contexte devient [4, 1] ?',
        'Refais la somme après chaque changement. Sépare la vitesse et la qualité.',
        'Accélérer le calcul donne 1 + 8 = 9 ms. Accélérer la mémoire donne 2 + 4 = 6 ms. Les scores ne changent pas. Changer le contexte produit 3 contre 2 et inverse le choix. Un système peut répondre plus vite et produire exactement la même erreur.',
      ],
      [
        'Demain, sans rouvrir le corrigé, explique comment une suite de bits peut devenir une proposition en français. Qu’as-tu supposé ?',
        'Relie encodage, dictionnaire, vecteur, score et décodage.',
        'Les bits ont un sens grâce à une convention. Le découpeur produit des identifiants, le modèle les transforme en nombres utiles, puis compare des suites. Le choix donne un identifiant, retraduit en texte. Ici le résumé du contexte est fourni. Le Transformer apprendra à le construire.',
      ],
    ],
    lessons: [
      {
        title: 'Comment écrire avec deux chiffres ?',
        lead: 'Tu commandes les lumières d’un théâtre. Comment indiquer à la personne qui te remplace quels interrupteurs allumer ?',
        sections: [
          [
            'Pourquoi 01 et 10 éclairent différemment',
            'L’interrupteur de droite commande une lampe. Celui de gauche en commande deux autres ensemble. Dessine une case sous chacun. Écris **0 pour éteint** et **1 pour allumé**. Chaque case contient un **bit**, un chiffre qui vaut 0 ou 1.',
            'Avec **01**, seul l’interrupteur de droite est allumé. Tu vois une lampe. Avec **10**, seul celui de gauche est allumé. Tu vois deux lampes. Le 1 indique quel groupe allumer. Sa place indique combien de lampes compte ce groupe.',
            '```\nGauche   Droite   Lampes\n   0       0        0\n   0       1        1\n   1       0        2\n   1       1        3\n```',
            'On vient d’écrire les nombres de 0 à 3 avec deux chiffres seulement. C’est l’écriture **binaire**. Ici, 10 se lit « un, zéro » et vaut deux.',
          ],
          [
            'Pourquoi ajouter 4 lampes, puis 8 ?',
            'Tu veux un seul réglage pour chaque total, sans sauter de nombre. Tu peux déjà allumer 0, 1, 2 ou 3 lampes. Quelle taille ajouter à gauche ? Avec un groupe de 3, tu aurais deux façons de faire 3. Avec 5, tu ne pourrais jamais faire 4.',
            'Choisis **4**. Groupe éteint, tu gardes 0 à 3. Groupe allumé, tu ajoutes 4 à chaque résultat et obtiens 4 à 7. Le premier nombre qui manque est **8**. Voilà pourquoi la taille des groupes double.',
            '```\nGroupe      8  4  2  1\n13 lampes   1  1  0  1\n14 lampes   1  1  1  0\n```',
            'Pour **13**, allume 8 et 4. Tu en as 12. Le groupe de 2 ferait dépasser 13. Laisse-le éteint et ajoute la lampe seule. Tu obtiens 8 + 4 + 1, soit **1101** en binaire.',
            'Pour **14**, garde les 12, éteins la lampe seule et allume le groupe de 2. Le zéro de **1110** garde la place de la lampe éteinte. Si tu le retires, 111 vaut 4 + 2 + 1, donc 7.',
          ],
          [
            'Des interrupteurs à la lettre A',
            'Dans un ordinateur, un circuit peut distinguer un signal électrique bas d’un signal haut. On peut appeler le premier 0 et le second 1. On retrouve les deux choix de l’interrupteur.',
            'Un **octet** regroupe huit bits. En partant de la droite, double la taille des groupes comme au théâtre. Après 1, 2, 4 et 8 viennent 16, 32, 64 et 128.',
            'Pour écrire 13 avec huit cases, ajoute quatre zéros à gauche. **00001101** vaut toujours 13 car les quatre nouveaux groupes restent éteints.',
            '```\n128 64 32 16  8  4  2  1\n  0  0  0  0  1  1  0  1\n  0  1  0  0  0  0  0  1\n```',
            'Essaie **01000001**. Le 1 de droite vaut 1. L’autre est sous 64. Tu obtiens **65**. Pour lire du texte, le logiciel suit une règle qui associe des suites d’octets à des caractères. Cette règle s’appelle un **encodage**. Avec l’encodage **UTF-8**, cet octet donne la lettre **A**.',
          ],
        ],
        example: [
          'Quelle place prend « café » en mémoire ?',
          'En UTF-8, chaque lettre de « cafe » sans accent prend un octet, comme A. Cela fait quatre octets.',
          'Remplace le e par la lettre é. Ici, UTF-8 utilise deux octets pour é. Pour « café », compte 1 + 1 + 1 + 2 = **5 octets**. Avec huit bits par octet, cela fait **40 bits** pour quatre lettres.',
        ],
        trap: 'Deux interrupteurs donnent quatre réglages, de 0 à 3. Le zéro compte aussi. Chaque interrupteur ajouté double le nombre de réglages, car tu peux le laisser éteint ou l’allumer. Avec huit bits, tu as donc 256 réglages, de 0 à 255. Ces nombres entiers sont dits non signés parce qu’on ne réserve aucun code aux nombres négatifs.',
        lab: {
          title: 'Fabrique un octet',
          task: 'Dessine huit cases. Où placer les 1 pour faire 65 ? Vérifie avec le curseur. Recommence avec 90. Que se passe-t-il si tu allumes la case de droite en partant de 90 ?',
          controls: [['Valeur de l’octet', '', 0, 255, 1, 13]],
          calc: (n) => [n, n.toString(2).split('1').length - 1],
          metrics: [
            ['Entier non signé', ''],
            ['Bits à 1', 'sur 8'],
          ],
          explain: (n) =>
            (Array.from({ length: 8 }, (_, i) => 128 >> i)
              .filter((x) => n & x)
              .join(' + ') || '0') +
            ' = ' +
            n +
            '. ' +
            (n >= 32 && n < 127
              ? 'En UTF-8, cela donne ' + (n === 32 ? 'un espace.' : '« ' + String.fromCharCode(n) + ' ».')
              : n > 127
                ? 'Cet octet seul ne suffit pas à écrire un caractère en UTF-8.'
                : 'En UTF-8, cet octet correspond à un caractère de contrôle. Le code 10, par exemple, indique un saut de ligne.'),
          answer:
            '65 = 64 + 1, soit 01000001, la lettre A. Pour 90, prends 64. Il manque 26, donc 32 serait trop grand. Ajoute 16, puis 8, puis 2. Tu obtiens 01011010, la lettre Z. Allumer la case de droite ajoute 1 et donne 91.',
        },
        quiz: [
          [
            'Ta régie doit choisir parmi 17 ambiances, de la nuit au plein jour. Chaque réglage des boutons sélectionne une ambiance. Quel est le plus petit nombre de boutons nécessaire, avec un bit par bouton ?',
            5,
            'bits',
            'Deux boutons donnent quatre codes, même quand les deux sont éteints. Chaque nouveau bouton double le nombre de codes. Arrête-toi dès que tu as au moins 17 codes.',
            'Avec quatre bits, tu as 16 codes. Il en manque un. Avec cinq bits, tu as 32 codes. Tu en utilises 17 et gardes 15 codes en réserve.',
          ],
          [
            'Retour aux groupes de lampes. Le bouton de droite commande une lampe. Chaque groupe vers la gauche est deux fois plus grand. Tu reçois 10110000. Combien de lampes sont allumées ?',
            176,
            '',
            'Écris 128, 64, 32, 16, 8, 4, 2, 1 au-dessus des huit chiffres. Garde les groupes marqués 1.',
            'Le 0 après le premier 1 laisse le groupe de 64 éteint. Les quatre derniers groupes restent aussi éteints. Tu allumes 128 + 32 + 16 = 176 lampes.',
          ],
        ],
        recall: [
          'Le même octet 01000001 arrive sur deux panneaux. Pourquoi celui des sièges indique-t-il 65 et celui du texte affiche-t-il A ?',
          'Chaque panneau suit sa règle de lecture. Celui des sièges additionne 64 et 1, soit 65. Celui du texte utilise UTF-8, qui associe cet octet à A.',
        ],
        terms: [
          ['Bit', 'Chiffre qui indique un choix entre deux états, 0 ou 1.'],
          ['Octet', 'Groupe de huit bits. En anglais, byte, noté B.'],
          ['Encodage', 'Règle pour représenter une information par des symboles, par exemple des 0 et des 1.'],
          [
            'UTF-8',
            'Règle pour écrire du texte avec des octets. Elle utilise un octet pour A et deux pour la lettre é.',
          ],
        ],
        refs: [
          ['Harvard CS50 · Représenter l’information', 'https://cs50.harvard.edu/x/2025/notes/0/'],
          ['Unicode · Les encodages UTF', 'https://www.unicode.org/faq/utf_bom.html'],
        ],
      },
      {
        title: 'Stocker, déplacer, attendre',
        lead: 'Un fichier de 2 Go tient dans une mémoire de 8 Go. Peux-tu déjà dire combien de temps prendra sa lecture ?',
        sections: [
          [
            'Comparer des quantités de même nature',
            'La **capacité** est le volume que la mémoire peut contenir. La **bande passante** est un débit de données, le volume que le lien peut transporter par seconde. La **latence** est une durée. On doit préciser de quel événement à quel autre on la mesure.',
            'Écris 2 Go sur une feuille et 8 Go sur une autre. Tu peux conclure que le fichier tient si ces 8 Go sont libres. Pour savoir quand tu pourras l’utiliser, il manque le débit et un éventuel délai de départ.',
          ],
          [
            'Lire les unités sans deviner',
            'Ici, 1 ko vaut mille octets, 1 Mo un million, 1 Go un milliard et 1 To mille milliards. Passer à l’unité suivante divise le nombre affiché par mille. Donc 3 350 Go/s et 3,35 To/s désignent le même débit. Un Gio est une autre unité, égale à 2³⁰ octets, soit environ 1,074 Go.',
            'Les fiches en anglais utilisent B pour byte. Un lien à 80 Gb/s transporte au mieux 10 GB/s, soit 10 Go/s, car il y a huit bits par octet. Le petit b et le grand B changent ton diagnostic.',
            'Côté temps, une seconde contient mille millisecondes (ms). Une milliseconde contient mille microsecondes (µs). Si ton résultat est 0,025 seconde, multiplie par mille pour le lire en millisecondes.',
          ],
          [
            'Retrouver la formule par les unités',
            'À 4 Go par seconde, transmettre 8 Go demande deux secondes. On a divisé le volume par le débit. Vérifie les unités. Les Go se simplifient et il reste des secondes. C’est la durée idéale du transfert.',
            'Ajoute le temps de démarrage si aucun transfert utile ne peut débuter avant. Compte-le une fois par requête, c’est-à-dire par demande de lecture indépendante. Un gros transfert peut ainsi finir plus tôt qu’une foule de petits transferts successifs.',
            'Si la lecture et un calcul peuvent avancer en parallèle, dessine deux lignes de temps. Leur durée totale sera au moins celle de la plus longue. S’ils doivent se suivre, additionne-les. Nous réutiliserons ces deux dessins pour le GPU.',
          ],
        ],
        example: [
          'Une panne de débit qui vient de la latence',
          'Tu lis 100 Mo à 10 Go/s. La copie utile prend 100 ÷ 10 000 s = 10 ms. Avec 2 ms de démarrage, le total est 12 ms.',
          'Découpe les mêmes données en 100 requêtes de 1 Mo, traitées l’une après l’autre. Tu paies toujours 10 ms de copie utile et maintenant 200 ms de démarrage. Le total atteint 210 ms.',
        ],
        trap: 'Le débit affiché sur une fiche est un plafond sous conditions. Pour connaître le débit utile, divise le volume de données utiles par le temps réellement écoulé.',
        lab: {
          title: 'Un gros transfert ou plusieurs petits ?',
          task: 'Transfère 120 Mo à 6 Go/s, avec 2 ms de démarrage. Compare 1 et 20 envois en série. Essaie de compenser le découpage en augmentant le débit.',
          controls: [
            ['Envois successifs', '', 1, 100, 1, 5],
            ['Volume total', 'Mo', 10, 1000, 10, 120],
            ['Bande passante', 'Go/s', 1, 50, 1, 6],
            ['Démarrage par envoi', 'ms', 0, 10, 0.5, 2],
          ],
          calc: (k, v, b, t) => [k * t + v / b, v / b, k * t],
          metrics: [
            ['Temps total', 'ms'],
            ['Copie utile', 'ms'],
            ['Démarrages', 'ms'],
          ],
          explain: (k, v, b, t) =>
            k +
            ' × ' +
            t +
            ' ms de délai et ' +
            v +
            ' Mo ÷ ' +
            b +
            ' Go/s de transfert. ' +
            (k * t > v / b
              ? 'Les délais dominent. Regroupe les envois.'
              : 'Le transfert utile prend au moins la moitié du temps.'),
          answer:
            '1 envoi prend 2 + 20 = 22 ms. Pour 20 envois, 40 + 20 = 60 ms. Un lien infiniment rapide laisserait encore 40 ms de délais. Pour revenir à 22 ms, attaque ces délais.',
        },
        quiz: [
          [
            'Un lien de 200 Gbit/s transfère combien de Go/s avant surcoûts ?',
            25,
            'Go/s',
            'Un octet occupe huit bits.',
            '200 ÷ 8 = 25 Go/s.',
          ],
          [
            'Tu lis 3 Go à 150 Go/s puis calcules pendant 6 ms. Quel total sans chevauchement ?',
            26,
            'ms',
            'Convertis les secondes en ms avant l’addition.',
            '3 ÷ 150 = 0,02 s = 20 ms. Avec le calcul, 26 ms.',
          ],
        ],
        recall: [
          'Quelle différence entre capacité, bande passante et latence ?',
          'Ce qui tient en octets, ce qui passe en octets par seconde, et le délai entre deux événements en secondes.',
        ],
        terms: [
          ['Capacité', 'Volume maximal stockable.'],
          ['Bande passante', 'Volume de données transférable par unité de temps.'],
          ['Latence', 'Durée entre deux événements choisis, par exemple requête et premier octet reçu.'],
          ['Gio', 'Gibioctet, 1 073 741 824 octets. Un Go vaut exactement un milliard d’octets.'],
        ],
        refs: [
          ['NIST · Préfixes binaires et décimaux', 'https://physics.nist.gov/cuu/Units/binary.html'],
          ['JAX Scaling Book · Calcul et transferts', 'https://jax-ml.github.io/scaling-book/roofline/'],
        ],
      },
      {
        title: 'Comment calculer un score ?',
        lead: 'Pour proposer une suite, la machine doit comparer des possibilités. Construis son outil de base avec deux multiplications et une addition.',
        sections: [
          [
            'Commencer par un problème de tri',
            'Tu veux trier les demandes d’assistance. Tu comptes deux indices dans chaque message, le nombre de fois où le client écrit « bloqué » puis le nombre de fois où il écrit « urgent ». La liste [2, 1] dit que le premier apparaît deux fois et le second une fois.',
            'Une liste ordonnée de nombres s’appelle ici un **vecteur**. Chaque nombre est une coordonnée. Sa dimension est le nombre de coordonnées. Deux vecteurs ne sont comparables dans ce calcul que si les mêmes positions désignent les mêmes indices.',
          ],
          [
            'Donner un poids aux indices',
            'Ce message relève-t-il du service dépannage ? Pour le mesurer, décide que chaque « bloqué » ajoute 3 points et chaque « urgent » 1 point. Rassemble ces règles dans le vecteur de poids [3, 1]. Pour [2, 1], tu obtiens 2 × 3 + 1 × 1 = 7. C’est le **produit scalaire**. Il transforme deux listes de même longueur en un seul nombre.',
            'Pourquoi multiplier ? Deux occurrences apportent deux fois la contribution d’une seule. Pourquoi additionner ? Dans ce modèle on suppose que les contributions s’accumulent. Un poids nul ignore un indice. Un poids négatif retire des points.',
            'Sur une feuille, trace deux lignes. Inscris le message en haut et les poids en bas. Multiplie verticalement. Additionne horizontalement les résultats. Cette lecture restera valable avec des milliers de colonnes.',
          ],
          [
            'Fabriquer plusieurs scores',
            'Un second service traite les demandes prioritaires. Donne-lui sa propre ligne de poids, [1, 4]. Pour le même message elle donne 2 × 1 + 1 × 4 = 6. Le dépannage l’emporte, 7 contre 6. Rassembler les deux lignes de poids dans un tableau rectangulaire forme une **matrice**. Elle permet de calculer les deux scores à partir de la même entrée.',
            'Un modèle entraîné ajuste des nombres comme ces poids à partir d’exemples. On appelle **paramètre** un nombre ajustable du modèle. L’entrée change à chaque message, les paramètres restent normalement fixes quand tu utilises le modèle.',
            'Notre score de 7 peut être utile pour classer. Il n’indique aucune probabilité à lui seul. À la prochaine étape tu verras comment transformer une liste de scores en chances de choisir chaque suite.',
          ],
        ],
        example: [
          'Quand le classement s’inverse',
          'Un autre message contient un « bloqué » et deux « urgent ». Sa liste est [1, 2]. Les poids du dépannage, [3, 1], produisent 3 + 2 = 5. Ceux de la priorité, [1, 4], produisent 1 + 8 = 9. Le poids de « urgent » fait basculer le résultat.',
          'Un message « ce n’est plus urgent » contient aussi le mot urgent. Le comptage a jeté l’ordre et la négation. Augmenter la précision numérique des poids ne peut pas restaurer une information perdue à l’entrée.',
        ],
        trap: 'Un produit scalaire de grande valeur peut venir de grands nombres. Pour interpréter une proximité de direction, il faut aussi tenir compte de la longueur des vecteurs.',
        lab: {
          title: 'Construis ta règle de tri',
          task: 'Garde l’entrée [2, 1]. Trouve deux paires de poids différentes donnant un score nul. Change ensuite la seconde coordonnée en 2. Les deux paires restent-elles équivalentes ?',
          controls: [
            ['Poids du premier indice', '', -5, 5, 1, 3],
            ['Poids du second indice', '', -5, 5, 1, 1],
            ['Premier indice', '', 0, 6, 1, 2],
            ['Second indice', '', 0, 6, 1, 1],
          ],
          calc: (a, b, x, y) => [x * a + y * b, x * a, y * b],
          metrics: [
            ['Score', 'points'],
            ['Indice 1', 'points'],
            ['Indice 2', 'points'],
          ],
          explain: (a, b, x, y) =>
            x +
            ' × (' +
            a +
            ') + ' +
            y +
            ' × (' +
            b +
            ') = ' +
            (x * a + y * b) +
            '. Si tu ajoutes 1 au premier indice, le score varie de ' +
            a +
            ' point(s).',
          answer:
            '[1, −2] et [2, −4] donnent 0 sur [2, 1]. Sur [2, 2], on obtient −2 et −4. Un seul exemple ne suffit pas à identifier les poids.',
        },
        quiz: [
          [
            'Calcule le produit scalaire de [2, 0, 3] et [−1, 8, 4].',
            10,
            'points',
            'Un indice nul ne contribue pas.',
            '−2 + 0 + 12 = 10.',
          ],
          [
            'Avec les poids [3, −2], de combien varie le score si la deuxième entrée augmente de 4 et que la première reste fixe ?',
            -8,
            'points',
            'On demande la variation signée.',
            '4 × (−2) = −8. La contribution du premier indice est inchangée.',
          ],
        ],
        recall: [
          'Pourquoi un score égal sur un message ne prouve-t-il pas que deux modèles sont identiques ?',
          'Des contributions opposées peuvent s’annuler pour cette entrée. Change une seule coordonnée pour isoler son influence.',
        ],
        terms: [
          ['Vecteur', 'Liste ordonnée de nombres.'],
          ['Produit scalaire', 'Somme des produits de coordonnées correspondantes de deux vecteurs.'],
          ['Paramètre', 'Nombre que l’entraînement peut ajuster, par exemple un poids.'],
          ['Matrice', 'Tableau rectangulaire de nombres.'],
          ['Scalaire', 'Nombre seul, par opposition à une liste.'],
        ],
        refs: [
          [
            'Dive into Deep Learning · Vecteurs, matrices et produit scalaire',
            'https://d2l.ai/chapter_preliminaries/linear-algebra.html',
          ],
        ],
      },
      {
        title: 'Du texte au prochain token',
        lead: 'Après « Le ciel est », deux suites sont possibles dans notre petit modèle. Pourquoi peut-il écrire « gris » deux fois de suite, puis « bleu » ?',
        sections: [
          [
            'Découper avant de prédire',
            'Un **modèle de langage** apprend à attribuer des probabilités à des suites de texte. Ici, on étudie celui qui prolonge un début en ajoutant une unité à la fois. On appelle cette unité un **token**. Selon le découpeur, cela peut être un mot, une ponctuation, un morceau de mot ou même une partie des octets d’un caractère.',
            'Dans notre dictionnaire fictif, « Le » porte le numéro 7, « ciel » avec son espace initial le 12 et « est » avec son espace le 4. Le texte devient [7, 12, 4]. Ces numéros servent d’adresses. Ils ne disent rien de la proximité des mots.',
            'Pour chaque numéro, le modèle récupère une ligne de nombres dans un tableau appris. C’est le vecteur de départ de ce token. Il combine ensuite les informations des tokens déjà lus. Pour l’instant, imagine que ce traitement a donné le résumé [2, 1].',
          ],
          [
            'Des scores aux probabilités',
            'Prends pour « bleu » les poids [1, 0] et pour « gris » [0, 1]. Les produits scalaires donnent 2 et 1. Pour convertir ces scores en probabilités, on applique la fonction **softmax**. Elle transforme chaque score en un nombre positif, puis divise ce nombre par la somme de tous les nombres obtenus.',
            'La transformation positive est l’exponentielle, écrite exp. Retiens deux repères pour commencer. exp(0) vaut 1 et exp(1) vaut environ 2,718. Ajouter la même constante à tous les scores multiplie toutes les exponentielles par le même facteur, qui disparaît dans la division.',
            'Retire 1 aux deux scores. Il reste 1 et 0. Pour bleu, on obtient 2,718 divisé par 3,718, donc environ 73 %. Gris reçoit le reste. On mesure ce que le modèle favorise dans ce contexte. Il n’a regardé aucune météo.',
          ],
          [
            'Choisir et recommencer',
            'Un choix glouton garde le score le plus élevé. Un tirage aléatoire pondéré, appelé échantillonnage, laisse parfois passer l’autre suite. C’est une roue de loterie dont « bleu » occupe 73 %. Chaque tirage repart des mêmes chances, donc « gris » peut sortir deux fois de suite. La température divise les scores avant softmax. Une température positive plus basse accentue un écart. En cas d’égalité, elle conserve l’égalité.',
            'Le système ajoute l’identifiant choisi au contexte et recommence pour le suivant. C’est une génération **autorégressive**. Elle se termine lorsqu’une condition d’arrêt est atteinte, par exemple un token de fin ou une limite de longueur.',
            'Les paramètres restent fixes pendant cette utilisation, qu’on appelle **inférence**. Tout au long du cours, tu vas chercher où se trouve le temps d’attente entre tes mots et la réponse.',
          ],
        ],
        example: [
          'Un écart plus grand, un choix plus net',
          'Reprends les scores 2 et 1. À température 1, l’écart vaut 1 et « bleu » a environ 73 % de chances. À température 0,5, les scores divisés deviennent 4 et 2. Retire 2 aux deux : il reste 2 et 0. exp(2) vaut environ 7,39 et exp(0) vaut 1. La chance de « bleu » passe à 7,39 ÷ 8,39, soit 88 %.',
          'Cette expérience réduit le vocabulaire à deux choix. Dans un modèle complet, les scores de toutes les autres suites participent aussi au dénominateur avant un éventuel filtrage.',
        ],
        trap: 'La probabilité d’un token indique une préférence locale. Elle ne mesure ni la vérité d’une phrase ni la probabilité que toute la réponse soit correcte.',
        lab: {
          title: 'Fais varier la suite d’une phrase',
          task: 'Égalise les scores et change la température. Crée ensuite un point d’écart. Estime le nombre de « bleu » sur 20 tirages à température 1, puis lance plusieurs séries.',
          controls: [
            ['Score de « bleu »', '', -3, 5, 0.5, 2],
            ['Score de « gris »', '', -3, 5, 0.5, 1],
            ['Température', '', 0.25, 3, 0.25, 1],
          ],
          calc: (a, b, t) => {
            const p = 100 / (1 + Math.exp((b - a) / t))
            return [p, 100 - p]
          },
          metrics: [
            ['Bleu', '%'],
            ['Gris', '%'],
          ],
          explain: (a, b, t) =>
            'Écart après division par la température : ' +
            ((a - b) / t).toLocaleString('fr-FR') +
            '. ' +
            (a === b
              ? 'Aucun des deux choix n’est favorisé.'
              : (a > b ? 'Bleu' : 'Gris') + ' est favorisé. La fréquence observée peut varier entre les séries.'),
          answer:
            'À égalité, la probabilité vaut toujours 50 %. Avec un point d’avance pour bleu à température 1, on attend 20 × 0,731 ≈ 14,6 bleus en moyenne sur de nombreuses séries. Une série contient un nombre entier de bleus, parfois loin de 15.',
        },
        quiz: [
          [
            'Un vocabulaire de quatre tokens a quatre scores égaux. Quelle probabilité reçoit chacun ?',
            25,
            '%',
            'La somme doit faire 100 %.',
            '100 ÷ 4 = 25 %. La température positive ne change rien.',
          ],
          [
            'Un modèle génère un seul token par étape. Il reçoit 60 tokens et en génère 12, sans troncature. Combien de tokens contient la séquence finale ?',
            72,
            'tokens',
            'Le début fait aussi partie de la séquence.',
            '60 + 12 = 72. Le dernier token généré peut ne pas avoir encore été traité comme entrée.',
          ],
        ],
        recall: [
          'À quoi servent le numéro du token, le vecteur et la probabilité ?',
          'Le numéro identifie une entrée du dictionnaire. Le vecteur est une représentation calculable. La probabilité pondère une suite possible.',
        ],
        terms: [
          ['Token', 'Unité du découpeur de texte, associée à un identifiant.'],
          ['Inférence', 'Utilisation du modèle pour produire une prédiction.'],
          ['Softmax', 'Transforme des scores en proportions positives qui totalisent 1.'],
          [
            'Température',
            'Diviseur positif des scores avant softmax qui règle la concentration des probabilités.',
          ],
          ['Contexte', 'Suite d’éléments déjà accessibles au modèle pour sa prochaine prédiction.'],
        ],
        refs: [
          ['Hugging Face · Tokenizers', 'https://huggingface.co/learn/llm-course/en/chapter2/4'],
          [
            'Dive into Deep Learning · Softmax',
            'https://d2l.ai/chapter_linear-classification/softmax-regression.html',
          ],
        ],
      },
    ],
  },
]

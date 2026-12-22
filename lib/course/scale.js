export const scale = [
  {
    title: 'Le calcul distribué',
    intro: 'Découpe le modèle, suis les octets entre GPU et trouve ce qui retarde le dernier calcul.',
    caseTitle: 'Un modèle de 400 milliards sur huit GPU',
    brief:
      'Tu dois servir un mélange d’experts de 400 milliards de paramètres, dont 35 milliards actifs par token. Tu as huit H100 de 80 Go reliés par NVLink. Les poids partagés représentent 16 milliards de paramètres inclus dans les 400. Réserve 18 Go par GPU au cache et aux espaces de travail. Ignore d’abord les métadonnées. Toutes les tailles sont décimales.',
    steps: [
      [
        'Le modèle tient-il en BF16 puis en FP8 si tu répartis tous les poids à parts égales ?',
        'Compte les paramètres qui résident en mémoire, puis ajoute la réserve par GPU.',
        'Les cartes offrent 640 Go au total. En BF16, 400 × 2 = 800 Go de poids, soit 100 Go par carte avant la réserve. En FP8, 400 × 1 = 400 Go, soit 50 + 18 = 68 Go par carte. Il reste 12 Go par carte pour les surcoûts éventuels. La qualité en FP8 et le pic réel restent à vérifier.',
      ],
      [
        'Compare TP = 8 à EP = 8 en FP8. Dans la variante EP, réplique les poids partagés et découpe parfaitement les experts. La réserve tient-elle ?',
        'Isole la part de 16 Go avant de diviser par huit.',
        'Avec le parallélisme de tenseur (TP), la répartition idéale laisse 12 Go libres. Avec le parallélisme d’experts (EP), chaque carte porte 16 + (400 − 16) / 8 = 64 Go. Avec les 18 Go réservés, elle atteint 82 Go. Cette variante dépasse la capacité de 2 Go. Je testerais TP ou un découpage hybride des poids partagés avant de réduire la capacité du service.',
      ],
      [
        'Dans une version hybride qui tient, une étape passe de 11 à 19 ms. Les huit GPU reçoivent respectivement 48, 16, 16, 16, 8, 8, 8 et 8 affectations. Quel test isole le problème ?',
        'Compare la charge maximale à la moyenne, puis cherche où commence l’attente.',
        '128 affectations donnent une moyenne de 16 et une pointe à 48, soit trois fois la moyenne. À coût égal par affectation, le calcul de la carte la plus chargée fixe le temps d’attente du groupe. Rejoue les mêmes entrées en répliquant l’expert chargé si la mémoire le permet. Compare le temps du dernier expert et les échanges séparément. Le déséquilibre seul ne prouve pas la cause des 8 ms.',
      ],
    ],
    lessons: [
      {
        title: 'Comment les GPU se parlent',
        lead: 'Deux GPU ont chacun calculé la moitié d’une somme. Comment donner le résultat complet aux deux sans faire repasser toutes les données par le processeur central ?',
        sections: [
          [
            'Dessine deux cercles autour des cartes',
            'Un **nœud** est une machine du groupe de calcul, appelé cluster. Dans le premier cercle, des GPU échangent fréquemment de gros tableaux sur des liens rapides comme NVLink. Des commutateurs NVSwitch relient plusieurs cartes. Étendre ce domaine étroitement connecté s’appelle le **scale-up**. Il peut dépasser une machine. Le GB200 NVL72 de NVIDIA rassemble 72 GPU dans un même domaine NVLink.',
            'Le second cercle relie ces domaines par un réseau. C’est le **scale-out**. InfiniBand est une famille de réseaux dédiés. RoCEv2 transporte des accès directs à la mémoire distante (RDMA) sur Ethernet avec des paquets routables. Une fois le transfert configuré, les cartes réseau peuvent déplacer les données sans demander au processeur central de recopier chaque octet.',
          ],
          [
            'Fais l’addition sur papier',
            'Une opération **collective** coordonne tous les participants d’un groupe. A possède [2, 5] et B possède [3, 7]. Les deux veulent [5, 12]. C’est un All-Reduce par somme. B transmet son 3 à A et A transmet son 5 à B. A additionne la première colonne et conserve 5. B additionne la seconde et conserve 12. Ce partage des résultats réduits est le **Reduce-Scatter**.',
            'A et B échangent alors leurs morceaux. Les deux reconstruisent [5, 12]. C’est l’**All-Gather**. Si l’étape suivante n’utilise que son morceau local, on peut parfois différer cette seconde opération.',
          ],
          [
            'Distingue le départ du trajet',
            'On peut relier les GPU en anneau logique. Avec p participants, chaque phase fait p − 1 tours élémentaires. À chaque tour, un GPU envoie un morceau de taille S / p, où S est la taille du tableau initial par GPU. Les deux phases font donc envoyer **2 × (p − 1) × S / p** par GPU. La réception simultanée ne double pas le temps si les deux sens sont indépendants.',
            'Chaque tour a aussi un coût de démarrage. De nombreux petits messages peuvent perdre face à un seul gros message de même volume total. Pour estimer le trajet, utilise le débit utile dans un sens de l’échange, pas le débit cumulé de toute une baie.',
          ],
        ],
        example: [
          'Suivre un tableau de 128 Mo',
          'Avec huit GPU, chacun envoie 14 morceaux de 16 Mo, soit 224 Mo. Un débit utile de 40 Go/s équivaut à 40 Mo/ms. Le transfert prend 5,6 ms. Avec 5 µs de démarrage par tour, ajoute 14 × 5 µs = 0,07 ms. Total estimé, 5,67 ms.',
        ],
        trap: 'Un port de 400 Gbit/s plafonne à 50 Go/s avant les surcoûts. Le diviseur huit vient des bits par octet. Les débits utiles du laboratoire sont des hypothèses.',
        lab: {
          title: 'Quand ajouter des GPU ralentit la somme',
          task: 'Prédis le coût du passage de 2 à 16 GPU pour 1 Mo puis 256 Mo. Garde 40 Go/s et 5 µs. Quelle part du délai explose sur le petit tableau ?',
          controls: [
            ['Participants', 'GPU', 2, 32, 1, 8],
            ['Tableau local', 'Mo', 1, 256, 1, 128],
            ['Débit utile', 'Go/s', 10, 200, 5, 40],
            ['Démarrage par tour', 'µs', 0, 20, 1, 5],
          ],
          calc: (p, s, b, a) => [2 * (p - 1) * (s / p / b + a / 1000), (2 * (p - 1) * s) / p, 2 * (p - 1) * a],
          metrics: [
            ['Durée estimée', 'ms'],
            ['Émis par GPU', 'Mo'],
            ['Démarrages cumulés', 'µs'],
          ],
          explain: (p, s, b, a) =>
            'Chaque GPU lance ' +
            2 * (p - 1) +
            ' envois de ' +
            (s / p).toLocaleString('fr-FR') +
            ' Mo. Les démarrages représentent ' +
            Math.round((100 * a) / (a + (1000 * s) / p / b)) +
            ' % du délai, sans congestion ni recouvrement.',
          answer:
            'Pour 1 Mo, on passe de 0,035 à environ 0,197 ms. Le démarrage cumulé passe de 10 à 150 µs. Pour 256 Mo, on passe de 6,41 à 12,15 ms. Le volume transféré domine alors.',
        },
        quiz: [
          [
            'Sur un anneau de 4 GPU, combien de Mo chaque GPU envoie-t-il pour un All-Reduce de 80 Mo ?',
            120,
            'Mo',
            'Compte les deux phases et la taille de chaque morceau.',
            'Deux phases de 3 tours, avec 80 / 4 = 20 Mo par tour. On envoie 6 × 20 = 120 Mo.',
          ],
          [
            'Un transfert unique de 90 Mo utilise pleinement un lien à 240 Gbit/s. Quelle durée minimale hors démarrage ?',
            3,
            'ms',
            'Convertis les bits en octets.',
            '240 / 8 = 30 Go/s, soit 30 Mo/ms. Il faut 90 / 30 = 3 ms.',
          ],
        ],
        recall: [
          'Quand peut-on se passer de l’All-Gather après la somme ?',
          'Quand l’opération suivante peut travailler sur le seul fragment de résultat déjà présent sur chaque GPU.',
        ],
        terms: [
          [
            'All-Reduce',
            'Opération qui combine les contributions et remet le résultat entier à chaque participant.',
          ],
          ['NVLink', 'Interconnexion rapide entre accélérateurs NVIDIA.'],
          ['RDMA', 'Accès direct à la mémoire distante, assuré par le matériel réseau.'],
          ['Scale-out', 'Extension de la capacité en reliant plusieurs nœuds ou domaines par réseau.'],
        ],
        refs: [
          [
            'NVIDIA NCCL · Opérations collectives',
            'https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/usage/collectives.html',
          ],
          ['NVIDIA · Architecture GB200 NVL72', 'https://www.nvidia.com/en-us/data-center/gb200-nvl72/'],
          [
            'NVIDIA · RoCE sur Ethernet, p. 174',
            'https://docs.nvidia.com/networking/display/nvidia-mlnx-ofed-documentation-v24-10-2-1-8-0-lts-2024-lts-u2.pdf#page=174',
          ],
        ],
      },
      {
        title: 'Que faut-il répartir ?',
        lead: 'Quatre cartes de 80 Go sont libres. Un entraînement demande 112 Go pour ses états : les poids, les gradients et les données de l’optimiseur. Pourquoi le simple fait de lancer quatre copies échoue-t-il ?',
        sections: [
          [
            'Diviser les exemples',
            'Avec le **parallélisme de données** (DP, Data Parallelism), chaque GPU possède une copie des poids et traite des exemples distincts. Chacun calcule un gradient local. Si les groupes ont la même taille et la même pondération, on additionne leurs gradients moyens puis on divise par le nombre de groupes. Tous appliquent alors la même mise à jour.',
            'Le DP simple augmente la quantité de travail en parallèle. Chaque GPU doit toujours héberger la totalité des états. Si une seule copie déborde, regarde quelle famille de données sature la mémoire.',
          ],
          [
            'Découper les états persistants',
            'Prenons une configuration AdamW à 16 octets par paramètre. On réserve 2 octets aux poids, 2 aux gradients et 12 à la copie maîtresse et aux deux moments de l’optimiseur. La méthode **ZeRO** retire progressivement les copies redondantes. Au niveau 1, on répartit les 12 octets. Au niveau 2, on répartit aussi les gradients. Au niveau 3, on ajoute les poids.',
            'Le mode de partitionnement complet de **FSDP** (Fully Sharded Data Parallel) suit cette dernière idée. Chaque GPU rassemble les poids nécessaires au calcul d’une couche, puis peut les libérer. Il faut prévoir la mémoire temporaire de cet assemblage et du préchargement de la couche suivante.',
          ],
          [
            'Découper le calcul lui-même',
            'Le **parallélisme de tenseur** (TP) découpe une matrice, par exemple ses colonnes. Chaque GPU produit alors des composantes différentes du résultat. Si la matrice suivante est coupée sur les lignes correspondantes, chaque GPU produit une somme partielle qu’il faut combiner. Ces échanges fréquents favorisent un domaine rapide.',
            'Le **parallélisme en pipeline** (PP) distribue des étages de couches successives. Les activations passent d’un étage à l’autre. Des petits lots successifs occupent plusieurs étages à la fois. Au démarrage et à la fin, certains attendent. Ces trous dans le calendrier sont les bulles du pipeline.',
            'Le **parallélisme de contexte** (CP) partage les positions d’une longue séquence. Une requête d’attention locale peut dépendre de clés et de valeurs distantes. Les GPU doivent donc échanger ces informations. Ce choix vise les séquences qui font grossir les activations.',
          ],
        ],
        example: [
          'Le cas des 112 Go',
          'Pour 7 milliards de paramètres et quatre GPU, le DP pur exige 7 × 16 = 112 Go par carte. ZeRO 1 ramène ce poste à 7 × (4 + 12 / 4) = 49 Go. ZeRO 3 descend à 7 × 16 / 4 = 28 Go. Si la première option tient déjà, mesure son débit avant de payer les échanges du niveau 3.',
        ],
        trap: 'Les 28 Go donnent la taille persistante idéale par GPU. Pour décider si le calcul tient, mesure le pic avec les activations et les rassemblements de poids.',
        lab: {
          title: 'Choisir le premier niveau suffisant',
          task: 'Pour 12 milliards de paramètres sur 4 GPU, réserve 15 Go de chaque carte de 80 Go pour le reste. Prédis le premier niveau qui laisse cette marge. Teste les niveaux de 0 à 3.',
          controls: [
            ['Niveau ZeRO', '', 0, 3, 1, 1],
            ['Paramètres', 'milliards', 1, 70, 1, 12],
            ['Participants', 'GPU', 1, 32, 1, 4],
          ],
          calc: (z, n, p) => [
            n * [16, 4 + 12 / p, 2 + 14 / p, 16 / p][z],
            n * (z < 3 ? 2 : 2 / p),
            n * (z < 2 ? 2 : 2 / p),
            n * (z < 1 ? 12 : 12 / p),
          ],
          metrics: [
            ['États par GPU', 'Go'],
            ['Poids', 'Go'],
            ['Gradients', 'Go'],
            ['Optimiseur et copie', 'Go'],
          ],
          explain: (z, n, p) =>
            'Au niveau ' +
            z +
            ', ' +
            [
              'aucun état n’est réparti',
              'les états de l’optimiseur sont répartis',
              'les gradients et l’optimiseur sont répartis',
              'tous les états sont répartis',
            ][z] +
            '. Avec 15 Go supplémentaires, le total théorique ' +
            (n * [16, 4 + 12 / p, 2 + 14 / p, 16 / p][z] + 15 <= 80 ? 'tient dans' : 'dépasse') +
            ' 80 Go par carte.',
          answer:
            'Les états occupent successivement 192, 84, 66 et 48 Go. Avec 65 Go disponibles, seul le niveau 3 convient. Il reste 17 Go après la réserve.',
        },
        quiz: [
          [
            'Avec 8 milliards de paramètres, ZeRO 2 et 8 GPU, quelle mémoire persistante par carte selon cette convention ?',
            30,
            'Go',
            'Les poids seuls restent copiés intégralement.',
            '8 × (2 + 14 / 8) = 30 Go.',
          ],
          [
            'Sur 4 étages de même durée, 6 petits lots avancent sans pause. Combien de créneaux pour finir le dernier passage avant ?',
            9,
            'créneaux',
            'Le premier lot sort après quatre créneaux.',
            'Les cinq suivants sortent à un créneau d’écart. Il faut 4 + 5 = 9 créneaux, hors retour des gradients.',
          ],
        ],
        recall: [
          'Pourquoi ne pas commencer systématiquement par le partitionnement complet ?',
          'Il réduit les copies persistantes, mais ajoute des rassemblements de poids. Si les autres méthodes tiennent, compare le débit et le pic mémoire.',
        ],
        terms: [
          ['DP', 'Parallélisme sur les exemples d’un lot.'],
          ['ZeRO', 'Répartition progressive des états d’entraînement pour supprimer les copies redondantes.'],
          ['TP', 'Répartition des opérations sur un même tenseur.'],
          ['PP', 'Répartition de couches successives en étages.'],
          ['CP', 'Répartition des positions d’une séquence.'],
        ],
        refs: [
          ['JAX Scaling Book · Parallelism for training', 'https://jax-ml.github.io/scaling-book/training/'],
          ['Rajbhandari et al. · ZeRO', 'https://arxiv.org/abs/1910.02054'],
          ['NVIDIA · Context Parallelism', 'https://docs.nvidia.com/megatron/parallelism-guide/context-parallel'],
        ],
      },
      {
        title: 'Trouver le temps perdu',
        lead: 'La trace montre 8 ms de calcul et 6 ms de communication. Comment une étape complète peut-elle durer 10 ms ?',
        sections: [
          [
            'Trace deux lignes de temps',
            'Sur le papier, place le calcul de 0 à 8 ms. Dès 4 ms, un morceau du résultat est prêt. Le transfert commence alors et finit à 10 ms. De 4 à 8 ms, deux opérations avancent simultanément. On parle de **recouvrement** ou overlap. Le temps visible à la fin du calcul vaut 2 ms.',
            'Le **chemin critique** est la suite de dépendances qui détermine la fin de l’étape. Accélérer une opération déjà terminée bien avant sa première utilisation peut ne rien changer à cette fin. Cherche le moment où une opération attend effectivement sa donnée.',
          ],
          [
            'Agir sur la bonne attente',
            'Chaque couche livre son gradient à un moment différent. Un seul gros envoi attend la dernière. Des groupes plus petits partent plus tôt, pendant que les couches suivantes calculent encore, mais chaque départ a un coût fixe. Sur GPU, NVSHMEM permet notamment d’initier un transfert depuis le calcul lui-même. DeepEP spécialise les échanges pour les experts du prochain chapitre.',
            'Un autre vide apparaît quand le processeur central, le CPU, lance une longue série de petits programmes GPU, appelés noyaux. Un **CUDA Graph** enregistre des opérations et leurs dépendances puis permet de rejouer l’ensemble en un lancement. Il faut pouvoir réutiliser le graphe, ou le mettre à jour. Si la mémoire est déjà saturée pendant un seul gros calcul, ce mécanisme cible une autre cause.',
          ],
          [
            'Mesurer la part de calcul utile',
            'La **MFU** (Model FLOPs Utilization) rapporte les opérations utiles du modèle au maximum théorique pendant la durée écoulée. Additionne les pics des GPU au format réellement utilisé. Multiplie par la durée. Divise le travail utile par ce budget et exprime le résultat en pourcentage.',
            'Pour un entraînement dense, on peut approcher le numérateur par 6 × paramètres × tokens en précisant les opérations omises. Si on refait une activation pour économiser de la mémoire, ce calcul supplémentaire consomme du temps sans augmenter le travail utile défini ici. Deux rapports de MFU sont comparables seulement s’ils comptent la même chose.',
          ],
        ],
        example: [
          'Calculer une MFU à la main',
          'Deux cartes fictives offrent ensemble 200 000 milliards d’opérations par seconde, soit 200 TFLOP/s. En 10 ms, elles pourraient en exécuter 2 000 milliards. Si le modèle en demande 800 milliards utiles, la MFU vaut 800 / 2 000 = 40 %. Un compteur GPU occupé à 100 % peut inclure de l’attente mémoire et des copies.',
        ],
        trap: 'Recouvrir 6 ms de transfert avec 4 ms de calcul ne peut en masquer que 4. Les deux opérations peuvent aussi se ralentir si elles sollicitent la même mémoire.',
        lab: {
          title: 'Décaler un transfert sur la trace',
          task: 'Garde 8 ms de calcul et 6 ms d’échange. Avance le lancement de 8 à 4 puis 0 ms. À partir de quel instant avancer encore ne rapporte-t-il plus rien ?',
          controls: [
            ['Départ du transfert', 'ms', 0, 16, 1, 8],
            ['Calcul', 'ms', 4, 16, 1, 8],
            ['Transfert', 'ms', 1, 12, 1, 6],
          ],
          calc: (d, c, t) => [Math.max(c, d + t), Math.max(0, Math.min(t, c - d)), Math.max(0, d + t - c)],
          metrics: [
            ['Fin de l’étape', 'ms'],
            ['Temps superposé', 'ms'],
            ['Après le calcul', 'ms'],
          ],
          explain: (d, c, t) =>
            'Le calcul finit à ' +
            c +
            ' ms et le transfert à ' +
            (d + t) +
            ' ms. ' +
            (d > c
              ? 'Une pause précède le transfert.'
              : d + t > c
                ? 'Le transfert retarde la fin.'
                : 'Le calcul détermine la fin.') +
            ' On suppose les données prêtes au départ choisi et les ressources indépendantes.',
          answer:
            'La fin passe de 14 à 10 puis 8 ms. Un départ à 2 ms suffit pour finir à 8 ms. Avancer encore le transfert ne raccourcit plus l’étape.',
        },
        quiz: [
          [
            'Quatre cartes de 100 téraFLOP/s chacune exécutent 3 téraFLOP utiles en 15 ms. Quelle MFU ?',
            50,
            '%',
            'Convertis les millisecondes en secondes.',
            'Le budget est 4 × 100 × 0,015 = 6 téraFLOP. La moitié est utile.',
          ],
          [
            'Une trace de 17 ms contient uniquement 12 ms de calcul et 9 ms de copie, sans pause. Combien de temps se superpose ?',
            4,
            'ms',
            'Additionner les durées compte le recouvrement deux fois.',
            '12 + 9 − 17 = 4 ms.',
          ],
        ],
        recall: [
          'Quelle trace justifie d’essayer CUDA Graphs ?',
          'Des noyaux courts et répétitifs séparés par des délais de lancement côté processeur. Compare ensuite le temps de bout en bout.',
        ],
        terms: [
          ['MFU', 'Part de la capacité théorique consacrée aux opérations utiles du modèle.'],
          ['Chemin critique', 'Chaîne de dépendances qui fixe la durée minimale observée.'],
          ['CUDA Graph', 'Ensemble réutilisable d’opérations GPU et de leurs dépendances.'],
        ],
        refs: [
          ['Chowdhery et al. · PaLM et MFU', 'https://arxiv.org/abs/2204.02311'],
          ['NVIDIA · CUDA Graphs', 'https://developer.nvidia.com/blog/cuda-graphs/'],
          ['NVIDIA · NVSHMEM', 'https://developer.nvidia.com/nvshmem'],
        ],
      },
      {
        title: 'Des experts pour chaque token',
        lead: 'Un modèle peut stocker des centaines de milliards de paramètres et n’en utiliser qu’une fraction par token. Quel nombre faut-il retenir pour le calcul, la mémoire et le réseau ?',
        sections: [
          [
            'Suivre le choix du routeur',
            'Dans un **mélange d’experts** (MoE, Mixture of Experts), certaines couches disposent de plusieurs réseaux de transformation, les experts. Un petit calcul appris, le routeur, donne un score à chacun en fonction du vecteur du token. Le système retient par exemple les deux meilleurs. Il combine leurs sorties avec des poids issus du routage.',
            'Imagine quatre experts. Pour un token, le routeur attribue 0,7 au premier et 0,3 au troisième après sélection et normalisation. Sur une coordonnée, les experts proposent 10 et 20. La sortie vaut 0,7 × 10 + 0,3 × 20 = 13. Un expert est un ensemble de poids. Rien ne garantit qu’il corresponde à une matière scolaire identifiable.',
          ],
          [
            'Séparer capacité et travail',
            'Avec 4 milliards de paramètres communs et huit experts de 2 milliards chacun, on stocke 4 + 8 × 2 = 20 milliards de paramètres. Si deux experts s’activent par token, on utilise 4 + 2 × 2 = 8 milliards par token, en négligeant le routeur.',
            'L’approximation de calcul des projections utilise les paramètres actifs. La capacité mémoire dépend de l’ensemble des poids résidents. Dans un grand lot, les tokens peuvent collectivement solliciter tous les experts. Le volume réellement lu dans la mémoire dépend donc aussi de la répartition des choix et de la réutilisation des poids.',
          ],
          [
            'Suivre le vecteur entre cartes',
            'En **parallélisme d’experts** (EP), des GPU différents hébergent des experts différents. Chaque carte trie les vecteurs par destination, envoie les groupes concernés et reçoit ceux des autres cartes. Cet échange de morceaux distincts s’appelle **All-to-All**. Un second échange renvoie les résultats aux cartes d’origine pour les combiner.',
            'Si un expert reçoit 12 tokens et les sept autres 4 chacun, ceux-ci finissent tôt puis attendent le plus chargé. Mesure la charge par expert et par carte. Si la charge est équilibrée mais le réseau lent, teste un placement qui rapproche les échanges fréquents. Si un expert concentre les demandes, le répliquer peut répartir son calcul en dépensant de la mémoire.',
          ],
        ],
        example: [
          'Évaluer un envoi sans mesurer le débit',
          'Pour 16 tokens envoyés à quatre experts distants chacun, avec 4 096 composantes à 2 octets, compte 16 × 4 × 4 096 × 2 = 524 288 octets à l’aller. Si le retour a la même taille, le total vaut 1 048 576 octets. On suppose un envoi indépendant par expert, sans regroupement par destination ni compression.',
        ],
        trap: 'Le nombre d’affectations est le nombre de tokens multiplié par le nombre d’experts retenus par token. Multiplier une seconde fois par ce nombre surestime les échanges.',
        lab: {
          title: 'Mesurer le retard du dernier expert',
          task: 'Quatre experts identiques tournent en parallèle. Passe de 25 à 50 % des affectations sur le premier. Prédis le temps total et la part de capacité utilisée si le reste se répartit également.',
          controls: [
            ['Part du premier', '%', 25, 100, 5, 25],
            ['Affectations', '', 600, 6000, 600, 1200],
            ['Vitesse par expert', 'aff./ms', 50, 300, 10, 100],
          ],
          calc: (p, n, v) => [(p * n) / (100 * v), (p * n) / 100, ((100 - p) * n) / 300, 2500 / p],
          metrics: [
            ['Fin du calcul', 'ms'],
            ['Premier expert', 'aff.'],
            ['Chacun des autres', 'aff.'],
            ['Capacité utilisée', '%'],
          ],
          explain: (p, n, v) =>
            'Le premier traite ' +
            (p * n) / 100 +
            ' affectations à ' +
            v +
            ' par ms. Les quatre pourraient en traiter ' +
            (4 * p * n) / 100 +
            ' pendant cette durée. On ignore les échanges et la variation du débit selon la taille du lot.',
          answer:
            'Pour 1 200 affectations à 100 par ms, la durée double de 3 à 6 ms. Les trois autres terminent à 2 ms. Les quatre utilisent ensemble 1 200 / (4 × 600) = 50 % de leur capacité.',
        },
        quiz: [
          [
            'Un modèle a 6 milliards de poids communs et 16 experts de 3 milliards. Il en sélectionne deux. Combien de milliards de poids actifs par token ?',
            12,
            'milliards',
            'Additionne la partie commune et les experts retenus.',
            '6 + 2 × 3 = 12 milliards. Les 54 milliards au total comptent pour le stockage.',
          ],
          [
            'Un routeur envoie 320 tokens à trois experts chacun. Un quart des affectations reste local. Combien d’affectations demandent un transfert ?',
            720,
            'affectations',
            'Commence par compter les affectations totales.',
            '320 × 3 = 960 affectations. Les trois quarts voyagent, soit 720.',
          ],
        ],
        recall: [
          'Pourquoi le nombre de paramètres actifs ne suffit-il pas à prévoir les lectures de poids d’un lot ?',
          'Les tokens ne sélectionnent pas forcément les mêmes experts. Il faut connaître les experts distincts sollicités et la réutilisation de leurs poids.',
        ],
        terms: [
          ['MoE', 'Modèle dont un routeur sélectionne un sous-ensemble d’experts pour chaque token.'],
          ['EP', 'Répartition des experts sur plusieurs GPU.'],
          [
            'All-to-All',
            'Échange collectif où chaque participant peut envoyer un morceau différent à chaque destinataire.',
          ],
        ],
        refs: [
          ['DeepSeek · Rapport technique V3', 'https://arxiv.org/abs/2412.19437'],
          ['DeepSeek · Bibliothèque DeepEP', 'https://github.com/deepseek-ai/DeepEP'],
          ['JAX Scaling Book · All-to-All', 'https://jax-ml.github.io/scaling-book/sharding/'],
        ],
      },
      {
        title: 'Tenir quand une carte ralentit ou casse',
        lead: 'Un incident rare sur une carte peut interrompre plusieurs fois par jour un très grand entraînement. Quelle quantité de travail accepterais-tu de refaire ?',
        sections: [
          [
            'Additionner les fréquences de panne',
            'Le **MTBF** (Mean Time Between Failures) est le temps moyen entre pannes. Prends une hypothèse fictive de 100 000 heures par carte, soit environ 11 ans. Chaque heure, cela représente en moyenne 1 / 100 000 incident par carte. Pour 10 000 cartes, la fréquence totale vaut 10 000 / 100 000 = 0,1 incident par heure.',
            'Si les pannes sont indépendantes, de taux constant, et que chacune interrompt le groupe, l’intervalle moyen vaut 1 / 0,1 = 10 heures. Ce n’est pas un rendez-vous. Deux pannes peuvent se suivre. Des causes communes comme une alimentation partagée, ou la capacité de remplacer une carte sans arrêter le travail, changent le modèle.',
          ],
          [
            'Repérer trois symptômes',
            'Un arrêt franc interrompt le calcul. Un **straggler** termine sa part plus tard que ses voisins. À chaque synchronisation, tout le groupe peut attendre. Sépare les délais de lecture, les durées de calcul et les échanges par carte. Une carte qui attend longtemps la somme collective peut avoir fini sa propre part très tôt.',
            'Une **corruption silencieuse** produit un résultat erroné sans alarme immédiate. Si la perte dévie, compare une reprise sur un autre matériel avec les mêmes données et versions. Contrôle les sommes de vérification des fichiers et compare les calculs dans les tolérances numériques attendues. Une mauvaise donnée ou un changement logiciel peut aussi expliquer la déviation.',
          ],
          [
            'Sauvegarder un état réutilisable',
            'Un point de reprise durable contient les poids, l’état de l’optimiseur, le pas courant, la position dans les données et les états aléatoires nécessaires. Il se distingue du recalcul d’activations à l’intérieur d’une étape. Teste une restauration et vérifie que l’entraînement repart au bon endroit.',
            'Une sauvegarde asynchrone fige une copie cohérente puis l’écrit pendant que le calcul continue. Elle réduit le temps bloqué, mais sollicite la mémoire et le réseau. Le point devient utilisable lorsque tous les fragments nécessaires sont réellement disponibles.',
          ],
        ],
        example: [
          'Comparer deux pertes de temps',
          'Note I l’intervalle entre sauvegardes, C le temps bloqué par sauvegarde et M le MTBF du groupe, en minutes. La part du temps consacrée à sauvegarder vaut environ C / I. Si une panne arrive uniformément dans l’intervalle, on refait en moyenne I / 2 minutes. La fraction perdue est donc proche de **C / I + I / (2M)** quand les pannes restent rares à l’échelle d’un intervalle.',
          'Avec I = 60, C = 2 et M = 600, on obtient 3,33 % + 5 % = 8,33 %. Sur 600 minutes, cela fait 10 pauses de 2 minutes et 30 minutes à refaire, donc 50 minutes perdues. Ce calcul ignore le redémarrage et suppose un point immédiatement disponible à la fin de la sauvegarde.',
        ],
        trap: 'Une sauvegarde annoncée comme lancée peut encore être incomplète. Une reprise doit choisir le dernier point cohérent et durable.',
        lab: {
          title: 'Choisir un intervalle de sauvegarde',
          task: 'Avec 10 000 cartes et 2 minutes bloquées, compare 15, 50 et 120 minutes. Recommence avec une seule minute bloquée. Dans quel sens déplacer le minimum ?',
          controls: [
            ['Intervalle', 'min', 10, 120, 5, 60],
            ['Cartes', 'GPU', 1000, 10000, 1000, 10000],
            ['Blocage', 'min', 1, 4, 1, 2],
          ],
          calc: (i, g, c) => [
            100 * (c / i + (i * g) / 12000000),
            100000 / g,
            (100 * c) / i,
            (100 * i * g) / 12000000,
          ],
          metrics: [
            ['Perte estimée', '%'],
            ['MTBF du groupe', 'h'],
            ['Sauvegarde', '%'],
            ['Travail à refaire', '%'],
          ],
          explain: (i, g, c) =>
            'Sur la base fictive de 100 000 h par carte, une panne fait refaire environ ' +
            (i / 2).toLocaleString('fr-FR') +
            ' min. Le compromis du modèle se situe vers ' +
            Math.round(Math.sqrt((2 * c * 6000000) / g)) +
            ' min, parfois hors de la plage du curseur.',
          answer:
            'Avec 2 minutes bloquées, on perd environ 14,58 %, 8,17 % puis 11,67 %. La durée qui équilibre les deux postes est proche de 49 min. Avec 1 minute bloquée, elle descend à 35 min. Sauvegarder plus souvent devient avantageux.',
        },
        quiz: [
          [
            'Dans le même modèle, 3 000 cartes ont chacune un MTBF de 60 000 heures. Quel est le MTBF du groupe ?',
            20,
            'h',
            'Additionne les taux de panne, puis prends l’inverse.',
            '60 000 / 3 000 = 20 heures.',
          ],
          [
            'Une sauvegarde bloque 45 secondes toutes les 25 minutes. Quelle part du temps coûte ce seul blocage ?',
            3,
            '%',
            'Mets les deux durées en secondes.',
            '45 / (25 × 60) = 0,03, soit 3 %.',
          ],
        ],
        recall: [
          'Le GPU qui passe le plus de temps dans une opération collective est-il forcément le plus lent ?',
          'Il peut être arrivé le premier et attendre les autres. Compare les heures d’arrivée et les durées des opérations précédentes.',
        ],
        terms: [
          ['MTBF', 'Intervalle moyen entre pannes dans les conditions observées.'],
          ['Straggler', 'Participant qui retarde un groupe en terminant sa tâche plus tard.'],
          ['Point de reprise', 'État enregistré permettant de restaurer un entraînement interrompu.'],
        ],
        refs: [
          ['Meta · Incidents et entraînement de Llama 3, § 3.3', 'https://arxiv.org/abs/2407.21783'],
          [
            'PyTorch · Sauvegardes distribuées',
            'https://pytorch.org/blog/distributed-checkpoint-efficient-checkpointing-in-large-scale-jobs/',
          ],
        ],
      },
    ],
  },
  {
    title: 'Le service d’inférence',
    intro:
      'Suis une requête de son arrivée au dernier token. Mesure l’attente, la mémoire et le coût, puis réutilise le service pour entraîner le modèle.',
    caseTitle: 'Faut-il héberger le modèle de 400 milliards ?',
    brief:
      'Le modèle du module précédent tient sur huit H100 SXM en FP8, avec 35 milliards de paramètres actifs par token. Pour cet exercice, le pic dense FP8 retenu est de 1 979 téraFLOP/s par GPU. Le serveur entier coûte 36 $ par heure. Sur une charge fictive, il livre 2 000 tokens de sortie par seconde, entrées et périodes creuses incluses dans la mesure. Il y a deux tokens d’entrée pour un de sortie. Une API de qualité équivalente facture 1 $ par million en entrée et 4,50 $ en sortie. Tous les tarifs sont fictifs.',
    steps: [
      [
        'Un collègue promet une MFU de 40 %. En comptant les projections pour les tokens générés à 2 FLOP par paramètre actif et par token, quel débit son hypothèse implique-t-elle ? Combien coûterait le million de tokens à ce débit ?',
        'Convertis les téraFLOP en FLOP. Divise le budget utile des huit cartes par 70 milliards d’opérations.',
        '8 × 1 979 × 10¹² × 0,40 / (70 × 10⁹) ≈ 90 469 tokens/s. Au tarif horaire donné, cela ferait 36 × 10⁶ / (3 600 × 90 469) ≈ 0,11 $ par million. Ce calcul suppose que tout le travail utile se résume aux projections des tokens générés. Il ignore notamment les entrées et l’attention. Une MFU d’entraînement ne permet pas de promettre ce débit de service. Le pic dense retenu correspond à la moitié du pic FP8 de 3 958 téraFLOP/s annoncé avec accélération par sparsité structurée, qui exige un motif particulier de poids nuls.',
      ],
      [
        'Compare maintenant le coût observé dans le scénario au prix API, sur un million de tokens de sortie avec les entrées associées. À quel débit moyen les deux tarifs s’équilibrent-ils ?',
        'Le débit moyen de sortie inclut déjà le temps consacré aux entrées. L’API les facture séparément.',
        'Le serveur coûte 36 × 10⁶ / (3 600 × 2 000) = 5 $. L’API coûte 2 × 1 + 4,50 = 6,50 $. L’équilibre se situe à 36 × 10⁶ / (3 600 × 6,50) ≈ 1 538 tokens de sortie par seconde. L’avantage de 1,50 $ disparaît si l’exploitation supplémentaire coûte davantage par million. Vérifie aussi les délais et la disponibilité.',
      ],
      [
        'Les réponses passent de 101 à 1 001 tokens, avec 400 ms avant le premier et 25 ms entre tokens. Le délai maximal est de 20 s. Un serveur séparé pour le prefill suffit-il ?',
        'Il y a un intervalle de moins que de tokens. Teste même un premier token instantané.',
        'On passe de 0,4 + 100 × 0,025 = 2,9 s à 0,4 + 1 000 × 0,025 = 25,4 s. Même sans attente initiale, le décodage seul dure 25 s. Il faut ramener l’intervalle moyen à 19,6 ms ou moins si le délai initial reste identique, ou réduire les sorties. Mesure le coût du transfert de cache si tu sépares les phases.',
      ],
      [
        'Défends une décision devant une équipe produit. Quel essai manque avant de choisir ?',
        'Les longueurs de sortie ont changé. Le ratio entrée/sortie et la capacité mesurée peuvent changer aussi.',
        'Je retiens l’hébergement comme candidat pour le trafic initial. Je rejoue ensuite les entrées et sorties longues sur les deux solutions, avec les mêmes arrivées et le même critère de qualité. Je compte le coût par réponse correcte livrée dans le délai, en intégrant les périodes creuses et les échecs. Une moyenne de 2 000 tokens/s sur l’ancien trafic ne valide pas la nouvelle charge.',
      ],
    ],
    lessons: [
      {
        title: 'Du clic au dernier token',
        lead: 'Deux services terminent en trois secondes. L’un commence tout de suite et écrit lentement. L’autre reste muet puis répond d’un coup. Que faut-il mesurer ?',
        sections: [
          [
            'Reconstituer le trajet',
            'Quand tu envoies une consigne, le serveur découpe le texte en tokens. Si toutes les places sont prises, la requête attend. Pendant le **prefill**, le modèle traite l’entrée, prépare son cache de clés et valeurs et produit les scores du premier token de réponse. Le serveur choisit ce token et le renvoie. Le décodage utilise ensuite les tokens déjà produits pour continuer.',
            'Le **TTFT** (Time To First Token) mesure le délai entre l’envoi de la requête et la réception du premier token. Mesuré côté client, il comprend les trajets réseau, l’attente et le travail initial. Pour découvrir pourquoi il monte, enregistre aussi les heures d’arrivée au serveur et de démarrage du calcul.',
          ],
          [
            'Écouter la cadence',
            'Le **TPOT** (Time Per Output Token) désigne ici le temps moyen entre les tokens de sortie après le premier. Si le texte arrive token par token, soustrais le TTFT du temps total puis divise par le nombre de tokens de sortie moins un. Avec un seul token, la cadence ne peut pas se mesurer. Des paquets de texte regroupés par le serveur peuvent masquer la cadence réelle.',
            'Sur plusieurs requêtes, trie les temps. Dans ce cours, le **p95** est la valeur au rang 95 % de l’effectif, arrondi au supérieur. Sur 20 observations, prends la 19ᵉ. Calcule le p95 du temps total sur les totaux observés. La pire attente et la pire cadence ne concernent pas forcément la même personne.',
          ],
          [
            'Rendre une place dès qu’elle se libère',
            'Dans un lot fixe, une réponse de 3 tokens peut immobiliser sa place jusqu’à la fin d’une réponse de 100 tokens. Avec le **lot continu** (continuous batching), le planificateur réexamine le lot à chaque itération. Une nouvelle demande peut remplacer celle qui vient de finir.',
            'Admettre beaucoup de requêtes améliore parfois le débit global en partageant les lectures des poids. Mais intégrer une longue entrée peut retarder les sorties en cours. Découper son prefill en morceaux permet d’intercaler les étapes de décodage. Mesure la cadence et l’attente en même temps.',
          ],
        ],
        example: [
          'Lire un journal d’événements',
          'Une requête part à 0 ms. Le premier token arrive à 300 ms. Le 21ᵉ arrive à 1 100 ms. Les 20 intervalles prennent 800 ms, donc 40 ms chacun en moyenne. Cela donne 1 000 / 40 = 25 tokens/s pendant la suite. Le débit de toute la requête vaut 21 / 1,1 ≈ 19,1 tokens/s.',
        ],
        trap: 'Le débit de tout le serveur additionne les sorties de plusieurs utilisateurs. Il peut augmenter alors que chaque personne attend davantage.',
        lab: {
          title: 'Choisir entre attente et cadence',
          task: 'Tu peux enlever 200 ms de file ou 5 ms par intervalle. Avec 11 puis 101 tokens, prédis quelle option gagne. Repars de 300 ms de file et 25 ms par intervalle à chaque essai.',
          controls: [
            ['Sortie', 'tokens', 2, 501, 1, 11],
            ['File', 'ms', 0, 1000, 25, 300],
            ['Initial hors file', 'ms', 50, 1000, 25, 200],
            ['Intervalle', 'ms', 5, 100, 5, 25],
          ],
          calc: (n, q, f, t) => [q + f + (n - 1) * t, q + f, (n - 1) * t, 1000 / t],
          metrics: [
            ['Durée totale', 'ms'],
            ['TTFT', 'ms'],
            ['Après le premier', 'ms'],
            ['Cadence', 'tokens/s'],
          ],
          explain: (n, q, f, t) =>
            'Durée = ' +
            (q + f) +
            ' ms avant le premier token + ' +
            (n - 1) +
            ' intervalles de ' +
            t +
            ' ms. ' +
            ((n - 1) * t > q + f
              ? 'La suite de la réponse prend la majorité du temps.'
              : 'Le premier token absorbe au moins la moitié du délai.'),
          answer:
            'Avec 11 tokens, la cadence fait gagner 10 × 5 = 50 ms contre 200 ms sur la file. Avec 101 tokens, elle économise 500 ms. À 41 tokens, les deux actions gagnent 200 ms.',
        },
        quiz: [
          [
            'Un premier token arrive à 250 ms et le 31ᵉ à 1 150 ms. Quel TPOT ?',
            30,
            'ms',
            'Combien y a-t-il d’intervalles ?',
            '(1 150 − 250) / (31 − 1) = 30 ms.',
          ],
          [
            'Sur 40 requêtes, 37 attendent 100 ms, deux attendent 600 ms et une attend 2 000 ms. Quel p95 selon la convention du cours ?',
            600,
            'ms',
            'Repère la valeur au rang 0,95 × 40.',
            'Le rang 38 se trouve dans le groupe à 600 ms. La valeur la plus forte est au rang 40.',
          ],
        ],
        recall: [
          'Le TTFT double et le TPOT reste stable. Que mesures-tu ensuite ?',
          'Sépare le réseau, le temps de file et le prefill. Compare aussi les longueurs d’entrée sur une charge équivalente.',
        ],
        terms: [
          ['TTFT', 'Temps entre la demande et le premier token reçu.'],
          ['TPOT', 'Durée moyenne d’un intervalle de sortie après le premier token.'],
          ['p95', 'Valeur au-dessous de laquelle ou à laquelle se situent au moins 95 % des mesures triées.'],
          ['Lot continu', 'Lot dont la composition peut changer entre deux itérations.'],
        ],
        refs: [
          [
            'NVIDIA AIPerf · Mesures de latence',
            'https://docs.nvidia.com/aiperf/dev/reference/ai-perf-metrics-reference',
          ],
          [
            'Yu et al. · Orca et ordonnancement par itération',
            'https://www.usenix.org/conference/osdi22/presentation/yu',
          ],
          ['JAX Scaling Book · Inference', 'https://jax-ml.github.io/scaling-book/inference/'],
        ],
      },
      {
        title: 'Partager le cache sans gaspiller',
        lead: 'Tu réserves 1 000 places pour une réponse qui s’arrête à 60 tokens. Comment rendre la mémoire disponible aux requêtes qui attendent ?',
        sections: [
          [
            'Repérer deux sortes de perte',
            'Pour chaque séquence en cours, le serveur conserve les clés et valeurs des positions passées. Ce **cache KV** grandit au fil du décodage. La durée de la réponse est incertaine. Réserver d’avance un espace continu pour la longueur maximale peut donc laisser une grande partie de cet espace inutilisée.',
            'Après plusieurs départs, il peut rester trois espaces libres de quatre places chacun. Une requête qui veut huit places contiguës ne tient dans aucun, bien que douze soient libres. Cette dispersion des trous s’appelle la **fragmentation externe**.',
          ],
          [
            'Séparer l’ordre des tokens de leur adresse',
            'La méthode **PagedAttention**, décrite avec le moteur d’inférence vLLM, divise le cache en blocs de taille fixe. Imagine que les tokens 1 à 4 occupent le bloc physique 7 et les tokens 5 à 8 le bloc 2. La table de la séquence indique [7, 2]. Le calcul d’attention consulte cette correspondance pour retrouver les bonnes positions.',
            'Au neuvième token, on attribue un troisième bloc libre. Trois places restent inutilisées à la fin. C’est la **fragmentation interne**. Des blocs plus petits réduisent ce reste, mais demandent davantage d’entrées dans la table et peuvent rendre l’accès plus coûteux.',
          ],
          [
            'Réutiliser le début d’une conversation',
            'Deux requêtes commencent par la même consigne, puis posent des questions différentes. Avec une attention causale, la suite ne modifie pas les clés et valeurs du début. À modèle, réglages pertinents, positions et tokens identiques, le moteur peut réutiliser les blocs du préfixe si le partage est autorisé.',
            'SGLang utilise notamment une structure en arbre, RadixAttention, pour retrouver les débuts communs. Si les entrées divergent au milieu puis redeviennent identiques, la suite a déjà vu des contextes différents. Partager les mêmes mots de fin serait alors incorrect. Le partage du début évite du prefill, mais les prochains tokens doivent toujours consulter ce contexte.',
          ],
        ],
        example: [
          'Dessiner une table sur papier',
          'Deux séquences de 11 et 14 tokens partagent les 8 premiers tokens. Avec des blocs de 4, elles utilisent séparément 3 + 4 = 7 blocs. Si elles partagent les deux premiers, on peut écrire [7, 2, 9] et [7, 2, 1, 3]. Cinq blocs physiques suffisent. Les blocs partagés restent occupés tant que l’une des séquences en a besoin.',
        ],
        trap: 'Deux requêtes de même longueur ne partagent pas nécessairement le moindre bloc. Le calcul du laboratoire suppose explicitement des préfixes identiques et un partage limité aux blocs complets.',
        lab: {
          title: 'Voir une allocation par paliers',
          task: 'Compare 31, 32 et 33 tokens pour quatre séquences de même longueur, avec des blocs de 16 et un préfixe commun de 16 tokens. Combien de blocs le dernier token supplémentaire impose-t-il au groupe ?',
          controls: [
            ['Longueur par séquence', 'tokens', 1, 256, 1, 31],
            ['Bloc', 'places', 4, 32, 4, 16],
            ['Séquences', '', 1, 16, 1, 4],
            ['Préfixe commun maximal', 'tokens', 0, 128, 1, 16],
          ],
          calc: (n, b, r, p) => {
            const shared = Math.floor(Math.min(n, p) / b),
              blocks = Math.ceil(n / b)
            return [blocks * r - shared * (r - 1), r * (blocks * b - n), shared * (r - 1)]
          },
          metrics: [
            ['Blocs physiques', ''],
            ['Places perdues', ''],
            ['Blocs économisés', ''],
          ],
          explain: (n, b, r, p) =>
            'Chaque séquence adresse ' +
            Math.ceil(n / b) +
            ' blocs. Le préfixe est limité à ' +
            Math.min(p, n) +
            ' tokens, soit ' +
            Math.floor(Math.min(n, p) / b) +
            ' blocs complets communs. Chacun évite ' +
            (r - 1) +
            ' copies.',
          answer:
            'À 31 puis 32 tokens, il faut un bloc partagé et quatre blocs privés, soit cinq blocs. À 33, chaque séquence requiert un bloc de plus. Neuf blocs sont occupés et 4 × 15 = 60 places restent inutilisées.',
        },
        quiz: [
          [
            'Une séquence de 70 tokens occupe des blocs de 16. Combien de places sont perdues dans son dernier bloc ?',
            10,
            'places',
            'Arrondis le nombre de blocs vers le haut.',
            'Cinq blocs offrent 80 places. Il en reste 10.',
          ],
          [
            'Six requêtes partagent un préfixe de 50 tokens. Seuls les blocs entiers de 8 tokens sont partageables. Combien de blocs physiques économise-t-on ?',
            30,
            'blocs',
            'Un bloc commun remplace six copies par une seule.',
            'Les 48 premiers tokens forment six blocs complets. Chacun économise cinq copies, soit 30 blocs.',
          ],
        ],
        recall: [
          'Pourquoi une fin de texte identique peut-elle avoir des valeurs KV différentes ?',
          'Les tokens antérieurs modifient les représentations à travers les couches. Le même suffixe après deux débuts différents n’a donc pas nécessairement le même état.',
        ],
        terms: [
          ['PagedAttention', 'Calcul d’attention qui retrouve le cache KV par une table de blocs.'],
          ['Fragmentation interne', 'Espace alloué mais inutilisé à l’intérieur d’un bloc.'],
          ['Préfixe', 'Début commun de plusieurs séquences de tokens.'],
          ['RadixAttention', 'Méthode de SGLang pour retrouver et partager des états KV de préfixes.'],
        ],
        refs: [
          ['Kwon et al. · PagedAttention et vLLM', 'https://arxiv.org/abs/2309.06180'],
          ['Zheng et al. · SGLang et RadixAttention', 'https://arxiv.org/abs/2312.07104'],
        ],
      },
      {
        title: 'Proposer plusieurs tokens à la fois',
        lead: 'Le modèle choisit les tokens l’un après l’autre. Comment peut-il pourtant vérifier quatre propositions dans un seul passage ?',
        sections: [
          [
            'Changer la question posée au grand modèle',
            'Le modèle cible doit connaître le début d’une phrase pour donner les probabilités du token suivant. S’il doit lui-même choisir ce début, chaque token dépend du choix précédent. Dans le **décodage spéculatif**, un petit modèle propose rapidement une suite provisoire. Comme cette suite existe déjà, le grand modèle peut évaluer les différentes positions ensemble avec un masque causal.',
            'Imagine un décodage qui choisit toujours le token le plus probable. Le brouillon propose [le, chat, dort]. La cible confirme « le » puis « chat », mais préfère « joue » en troisième position. On émet [le, chat, joue]. Les calculs qui dépendent du mot rejeté ne sont plus valables. Si toutes les propositions sont acceptées, la cible peut même donner un token supplémentaire.',
          ],
          [
            'Préserver les probabilités',
            'Si le service tire les tokens au hasard selon leurs probabilités, comparer uniquement les favoris fausserait les résultats. Prenons un token proposé avec une probabilité q par le brouillon et p par la cible. On l’accepte avec une probabilité égale au plus petit nombre entre 1 et p / q. Si q = 0,6 et p = 0,3, on l’accepte une fois sur deux en moyenne.',
            'Au premier rejet, on tire un remplacement parmi les tokens que le brouillon sous-représente. Pour chacun, on garde la partie positive de p − q puis on normalise ces poids pour obtenir une somme de 1. Cette correction permet à l’algorithme exact de conserver la distribution cible. Elle ne garantit pas le même texte pour deux tirages.',
          ],
          [
            'Distinguer les deux causes de retard',
            'La spéculation vise surtout la cadence de sortie. Elle gagne si le brouillon, la vérification et la gestion du cache coûtent ensemble moins que les passages évités. Un lot qui occupe déjà pleinement le calcul laisse parfois peu de marge pour vérifier des tokens supplémentaires.',
            'Si une longue entrée bloque les sorties en cours, la **désagrégation** consiste à confier prefill et décodage à deux groupes de GPU. Chacun peut alors être dimensionné séparément. Il faut transférer le cache KV entre eux. À 40 Go/s utiles, un cache de 2 Go réclame au moins 50 ms. Compare ce délai supplémentaire à la diminution d’attente observée.',
          ],
        ],
        example: [
          'Compter les positions acceptées',
          'Suppose une probabilité conditionnelle d’acceptation constante de 0,8 à chaque position. Pour deux propositions, la première passe avec probabilité 0,8 et les deux passent avec probabilité 0,8 × 0,8 = 0,64. On émet toujours un token corrigé ou supplémentaire, hors fin de séquence. La moyenne vaut donc 1 + 0,8 + 0,64 = 2,44 tokens par tour. Si la cible prend 10 ms par passage et le brouillon 1,5 ms par proposition, le tour dure 2 × 1,5 + 10 = 13 ms. La cible seule mettrait 24,4 ms pour ces 2,44 tokens.',
        ],
        trap: 'Quatre propositions acceptées en moyenne à 80 % ne signifient pas 3,2 tokens de brouillon conservés. Il faut que toutes les positions précédentes aient aussi été acceptées.',
        lab: {
          title: 'Chercher le seuil de rentabilité',
          task: 'Le modèle seul prend 10 ms par token. Un tour complet avec quatre propositions prend 16 ms. Compare 80 %, 40 % et 30 % d’acceptation. Quand le brouillon devient-il pénalisant ?',
          controls: [
            ['Acceptation', '%', 0, 100, 5, 80],
            ['Propositions', 'tokens', 1, 8, 1, 4],
            ['Tour complet', 'ms', 5, 50, 1, 16],
            ['Cible seule', 'ms/token', 2, 30, 1, 10],
          ],
          calc: (a, k, t, d) => {
            const e = Array.from({ length: k + 1 }, (_, i) => (a / 100) ** i).reduce((x, y) => x + y, 0)
            return [(e * d) / t, e, t / e]
          },
          metrics: [
            ['Vitesse relative', '×'],
            ['Sortie moyenne', 'tokens/tour'],
            ['Durée moyenne', 'ms/token'],
          ],
          explain: (a, k, t, d) =>
            'Il faut dépasser ' +
            (t / d).toLocaleString('fr-FR') +
            ' tokens par tour pour gagner. Ici, chaque proposition a ' +
            a +
            ' % de chances de passer après les précédentes. Si tu changes la longueur du brouillon, adapte aussi la durée du tour selon tes mesures.',
          answer:
            'On obtient environ 2,10 fois la vitesse de base à 80 %, 1,03 fois à 40 % et 0,89 fois à 30 %. Le gain disparaît entre 30 et 40 % pour ces durées.',
        },
        quiz: [
          [
            'Combien de millisecondes faut-il au minimum pour transférer 3 Go de cache à 25 Go/s utiles ?',
            120,
            'ms',
            'Divise le volume par le débit avant de convertir en ms.',
            '3 / 25 = 0,12 seconde, soit 120 ms.',
          ],
          [
            'Avec deux propositions et 50 % de chances conditionnelles d’accepter chacune, combien de tokens sont émis en moyenne par tour, hors fin de séquence ?',
            1.75,
            'tokens',
            'Inclus le token de correction ou le token supplémentaire.',
            '1 + 0,5 + 0,5² = 1,75 token par tour.',
          ],
        ],
        recall: [
          'Quel critère décide si le décodage spéculatif gagne ?',
          'Divise la durée totale des tours par les tokens réellement émis. Compare avec la cible seule, sur les mêmes requêtes et à la même charge.',
        ],
        terms: [
          ['Décodage spéculatif', 'Vérification par le modèle cible de plusieurs tokens d’un brouillon.'],
          ['Modèle cible', 'Modèle dont on veut reproduire la distribution de sortie.'],
          ['Désagrégation', 'Exécution du prefill et du décodage sur des groupes de calcul distincts.'],
        ],
        refs: [
          ['Leviathan et al. · Speculative Decoding', 'https://arxiv.org/abs/2211.17192'],
          ['Zhong et al. · DistServe', 'https://arxiv.org/abs/2401.09670'],
        ],
      },
      {
        title: 'Combien coûte une bonne réponse ?',
        lead: 'Le coût par million de tokens baisse de moitié, mais les réponses deviennent trois fois plus longues. Quel chiffre présenterais-tu à la personne qui paie le service ?',
        sections: [
          [
            'Choisir le bon dénominateur',
            'Fixe d’abord une période et le travail rendu. Si un serveur coûte C dollars par heure et livre en moyenne D tokens de sortie par seconde sur toute la période payée, il livre 3 600 × D tokens par heure. Le coût du million de tokens de sortie vaut **C × 1 000 000 / (3 600 × D)**. À 18 $ par heure et 2 500 tokens par seconde, le serveur livre 9 millions de tokens en une heure : 2 $ le million. S’il ne travaille que 20 minutes, la facture reste à 18 $ pour 3 millions de tokens : 6 $ le million. Les heures sans trafic comptent dans la facture.',
            'Avec un débit global mesuré sur la charge réelle, le temps consacré aux entrées est déjà inclus dans le coût du serveur. Ajoute les postes absents du tarif, comme une machine de secours ou le stockage. Le prix d’une interface distante, ou API, dépend de son contrat. Pour comparer, applique son prix d’entrée et son prix de sortie au même ensemble de requêtes.',
          ],
          [
            'Distinguer le coût de la valeur rendue',
            'Si le produit doit extraire un montant d’une facture, le client veut un montant exact dans le temps imparti. Compte toutes les dépenses, y compris les nouvelles tentatives et la vérification. Divise par les réponses correctes livrées à temps. Ce coût unitaire pénalise aussi les erreurs et les réponses trop tardives.',
            'Deux modèles peuvent découper la même phrase en nombres de tokens différents. Pour comparer des modèles, rejoue les mêmes documents. Compte les tokens avec le découpage propre à chaque service et évalue les résultats avec la même règle.',
          ],
          [
            'Investir du calcul au moment de répondre',
            'Le **test-time compute** désigne le calcul consacré au problème pendant l’inférence. On peut autoriser un raisonnement plus long, générer plusieurs candidats, puis utiliser un vérificateur pour les départager. Cela peut améliorer les réponses difficiles. Si les candidats répètent la même erreur ou si le vérificateur la manque, le surcoût reste entier.',
            'Sur un lot de questions dont tu connais la réponse, compare plusieurs budgets en séparant cas simples et difficiles. Pour chaque budget, relève la proportion de bonnes réponses, le p95 du délai et les dépenses. Il devient alors possible de réserver les essais supplémentaires aux cas qui en tirent réellement parti.',
          ],
        ],
        example: [
          'Comparer deux budgets',
          'Un modèle lit 100 factures pour 2 $. Il se trompe sur 12 montants et rend 8 réponses trop tard. Il reste 80 réponses utiles, à 2 / 80 = 0,025 $ chacune. Une seconde méthode essaie plusieurs réponses par facture. Elle coûte 3 $ et donne 90 réponses utiles, à environ 0,033 $ chacune. Les dix réussites supplémentaires coûtent ensemble 1 $, soit 0,10 $ chacune. C’est ce dernier chiffre qui aide à décider si le gain vaut son prix.',
        ],
        trap: 'Un débit de pointe mesuré pendant une démonstration ignore les périodes où les GPU restent loués sans demande. Si ton débit moyen inclut déjà ces périodes, ne le réduis pas une seconde fois.',
        lab: {
          title: 'Faire payer les périodes creuses',
          task: 'Garde 18 $ par heure, 2 000 tokens/s en période active et 500 tokens par réponse. Compare 100 % puis 25 % du temps sous charge. Ensuite, double la longueur de réponse sans changer le débit.',
          controls: [
            ['Temps sous charge', '%', 5, 100, 5, 100],
            ['Serveur', '$/h', 1, 100, 1, 18],
            ['Débit actif', 'tokens/s', 100, 5000, 100, 2000],
            ['Sortie moyenne', 'tokens', 100, 4000, 100, 500],
          ],
          calc: (u, c, d, n) => [(c * 1e6) / (36 * u * d), (d * u) / 100, (c * 1000 * n) / (36 * u * d)],
          metrics: [
            ['Million de tokens', '$'],
            ['Débit moyen', 'tokens/s'],
            ['1 000 réponses', '$'],
          ],
          explain: (u, c, d, n) =>
            'Le serveur livre ' +
            (36 * d * u).toLocaleString('fr-FR') +
            ' tokens par heure payée. Mille réponses demandent ' +
            (1000 * n).toLocaleString('fr-FR') +
            ' tokens. Le calcul tient le débit actif constant et suppose toutes les réponses utilisables.',
          answer:
            'Le million passe de 2,50 $ à 10 $. Pour 1 000 réponses de 500 tokens, le coût passe de 1,25 $ à 5 $. À 25 % et 1 000 tokens par réponse, le million reste à 10 $, mais les 1 000 réponses coûtent désormais 10 $.',
        },
        quiz: [
          [
            'Une API facture 2 $ par million de tokens d’entrée et 8 $ par million en sortie. Quel prix pour 3 millions en entrée et 500 000 en sortie ?',
            10,
            '$',
            'Calcule les deux postes séparément.',
            '3 × 2 + 0,5 × 8 = 10 $.',
          ],
          [
            'Un service coûte 24 $ pour 1 000 tentatives. 800 réponses sont correctes et 600 de ces réponses arrivent à temps. Quel est le coût par succès dans le délai ?',
            0.04,
            '$',
            'Garde toutes les dépenses au numérateur.',
            '24 / 600 = 0,04 $ par réponse correcte et ponctuelle.',
          ],
        ],
        recall: [
          'Pourquoi le million de tokens peut-il être moins cher alors que la facture produit monte ?',
          'Une réponse peut mobiliser davantage de tokens, de candidats ou de reprises. Compare le coût par tâche réussie à qualité et délai définis.',
        ],
        terms: [
          ['Test-time compute', 'Calcul consacré à une requête au moment de l’inférence.'],
          ['Débit moyen', 'Volume livré divisé par toute la durée observée, pauses comprises.'],
          [
            'Coût par succès',
            'Dépense totale divisée par le nombre de résultats qui satisfont le critère choisi.',
          ],
        ],
        refs: [
          ['Snell et al. · Scaling LLM Test-Time Compute', 'https://arxiv.org/abs/2408.03314'],
          ['JAX Scaling Book · Coût de l’inférence', 'https://jax-ml.github.io/scaling-book/inference/'],
          [
            'NVIDIA · H100 SXM, pics avec sparsité à distinguer du dense',
            'https://www.nvidia.com/en-us/data-center/h100/',
          ],
        ],
      },
      {
        title: 'Entraîner à partir des réponses',
        lead: 'Pour apprendre au modèle à résoudre une équation, tu peux lui montrer une solution ou lui faire proposer plusieurs réponses et vérifier les résultats. Comment cette seconde méthode transforme-t-elle l’infrastructure ?',
        sections: [
          [
            'Du texte attendu à une récompense',
            'Après le préentraînement, un ajustement supervisé apprend au modèle à reproduire des exemples de réponses. En **apprentissage par renforcement** (RL, Reinforcement Learning), le modèle génère ses propres réponses et reçoit un score appelé récompense. Sa politique est la règle probabiliste qui choisit chaque token selon le contexte.',
            'Une réponse générée avec ses choix successifs constitue une trajectoire, ou **rollout**. Dans le RL à récompenses vérifiables (RLVR), un programme peut noter le résultat. Par exemple, il remplace x dans 3x + 1 = 10 par la valeur proposée. Une valeur de 3 reçoit 1, une valeur de 2 reçoit 0. Si la règle ne vérifie que le résultat, elle ne juge pas la qualité de la démonstration.',
          ],
          [
            'Comparer les réponses à la même question',
            'Dans la version de **GRPO** (Group Relative Policy Optimization) à récompense finale, on échantillonne plusieurs réponses à la même question. On compare leur score à la moyenne du groupe. La différence, généralement ramenée à l’échelle de la dispersion des scores, donne un signal appelé avantage. On obtient ainsi une référence sans entraîner un modèle séparé chargé d’estimer la valeur attendue.',
            'La mise à jour favorise les choix des réponses à avantage positif et décourage ceux à avantage négatif. Elle limite aussi la taille des changements de probabilité. Si toutes les réponses reçoivent le même score, il manque un contraste. Une implémentation doit traiter explicitement la dispersion nulle. Générer encore plus de copies identiques n’ajoute aucun signal relatif.',
          ],
          [
            'Construire une boucle qui ne s’engorge pas',
            'Les GPU de génération produisent des trajectoires. Les vérificateurs les notent. Les GPU d’entraînement recalculent les probabilités, propagent les gradients et actualisent les poids. Ces poids doivent ensuite revenir aux générateurs. Les longues réponses multiplient les étapes de décodage. Un vérificateur lent ou un entraînement coûteux peut aussi limiter la boucle.',
            'Suppose que générer un groupe prend 4 s, le noter 2 s et l’utiliser pour l’entraînement 8 s. L’un après l’autre, il faut 14 s par groupe. En mode asynchrone, on génère déjà le groupe suivant pendant l’entraînement du précédent. Un groupe finit alors toutes les 8 s, au rythme de l’étape la plus lente. Mais une trajectoire peut provenir d’une ancienne version de la politique. Enregistre la version des poids et les probabilités d’origine. Surveille l’écart de versions et borne la file. Un gain de débit accompagné d’une baisse de qualité sur des problèmes inédits ne suffit pas.',
          ],
        ],
        example: [
          'Calculer le signal relatif',
          'Quatre réponses reçoivent [1, 0, 1, 0]. La moyenne est 0,5. Après soustraction, on obtient [0,5, −0,5, 0,5, −0,5]. En prenant l’écart-type de population, soit 0,5 ici, on obtient les avantages [+1, −1, +1, −1]. Ces nombres indiquent une direction pour l’apprentissage. Ils ne donnent pas directement la nouvelle probabilité d’une réponse.',
        ],
        trap: 'Un score élevé sur le vérificateur d’entraînement peut récompenser une faiblesse du test. Évalue le modèle sur des questions distinctes avec un contrôle indépendant.',
        lab: {
          title: 'Trouver l’étape qui limite la boucle',
          task: 'Chaque groupe contient 32 questions et quatre réponses par question. Compare 250 puis 1 000 tokens par réponse à 4 000 tokens/s. La notation dure 2 s par groupe et la mise à jour 12 s. Quel poste accélérer en premier ?',
          controls: [
            ['Longueur moyenne', 'tokens', 50, 2000, 50, 250],
            ['Réponses par question', '', 2, 12, 1, 4],
            ['Génération', 'tokens/s', 1000, 16000, 500, 4000],
            ['Mise à jour', 's', 1, 60, 1, 12],
          ],
          calc: (n, r, d, t) => [
            Math.max((32 * n * r) / d, 2, t),
            (32 * n * r) / d,
            (32 * n * r) / d + 2 + t,
            32 * n * r,
          ],
          metrics: [
            ['Intervalle idéal', 's/groupe'],
            ['Génération', 's'],
            ['Durée en série', 's'],
            ['Tokens générés', ''],
          ],
          explain: (n, r, d, t) => {
            const g = (32 * n * r) / d,
              longest = Math.max(g, 2, t)
            const limit = [
              g === longest ? 'la génération' : '',
              2 === longest ? 'la notation' : '',
              t === longest ? 'la mise à jour' : '',
            ]
              .filter(Boolean)
              .join(' et ')
            return (
              'La cadence dépend de ' +
              limit +
              '. L’intervalle idéal suppose trois ressources dédiées, une boucle déjà remplie et des transferts négligeables. Le premier groupe traverse les trois étapes.'
            )
          },
          answer:
            'À 250 tokens, générer prend 8 s et la mise à jour limite la cadence à un groupe toutes les 12 s. À 1 000 tokens, la génération prend 32 s et devient prioritaire. La boucle en série prend respectivement 22 et 46 s.',
        },
        quiz: [
          [
            'Pour des scores [1, 1, 1, 0], quel est l’avantage d’une réponse réussie avant division par l’écart-type ?',
            0.25,
            '',
            'Soustrais la moyenne au score de cette réponse.',
            'La moyenne vaut 3 / 4. Le score centré d’une réussite vaut 1 − 0,75 = 0,25.',
          ],
          [
            'Un groupe comprend 20 questions, 6 réponses par question et 500 tokens par réponse. Combien de secondes de génération à 3 000 tokens/s agrégés ?',
            20,
            's',
            'Compte toutes les réponses, puis les tokens.',
            '20 × 6 × 500 = 60 000 tokens. À 3 000 tokens/s, cela prend 20 s.',
          ],
        ],
        recall: [
          'Pourquoi plafonner la file de trajectoires si les générateurs sont rapides ?',
          'En attendant, les trajectoires vieillissent par rapport aux poids actuels. Une file bornée aide à limiter cet écart et le travail devenu inutilisable.',
        ],
        terms: [
          ['Rollout', 'Trajectoire produite en échantillonnant les actions d’une politique.'],
          ['RLVR', 'Apprentissage par renforcement fondé sur des récompenses vérifiables.'],
          ['GRPO', 'Méthode qui calcule un signal relatif à partir de plusieurs réponses à une même consigne.'],
          ['Politique', 'Distribution de probabilité sur les prochains choix selon le contexte.'],
        ],
        refs: [
          ['Shao et al. · DeepSeekMath et GRPO', 'https://arxiv.org/abs/2402.03300'],
          ['DeepSeek · R1 et récompenses vérifiables', 'https://arxiv.org/abs/2501.12948'],
          ['Fu et al. · AReaL et apprentissage asynchrone', 'https://arxiv.org/abs/2505.24298'],
        ],
      },
    ],
  },
]

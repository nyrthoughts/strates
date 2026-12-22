export const gpu = [
  {
    title: 'La machine',
    intro:
      'Suis un nombre depuis la mémoire jusqu’au circuit de calcul. Apprends à compter le travail et à repérer les circuits qui attendent.',
    caseTitle: 'Un seul token occupe-t-il tout le GPU ?',
    brief:
      'Une équipe envoie les vecteurs de 32 utilisateurs à une couche de son modèle. Chaque vecteur comporte 4 096 valeurs. La couche produit 4 096 nouvelles valeurs par utilisateur. Les nombres occupent deux octets. Tu dois expliquer au responsable du service ce que change le regroupement des requêtes.',
    steps: [
      [
        'Dessine les deux tableaux d’entrée et la sortie. Combien de calculs pour tout le groupe ?',
        'Le tableau de poids est commun aux utilisateurs. Compte deux opérations par multiplication suivie d’une addition.',
        'Les 32 vecteurs forment une matrice de 32 × 4 096. Les poids forment un carré de 4 096 × 4 096. Leur produit contient 32 × 4 096 résultats. Chacun consomme 4 096 multiplications-accumulations. Au total, 2 × 32 × 4 096 × 4 096 = 1 073 741 824 FLOP. Traiter les utilisateurs séparément demande le même travail arithmétique utile.',
      ],
      [
        'Estime les octets transférés si les poids sont lus une fois pour tout le groupe, puis une fois par utilisateur. Ignore les caches entre utilisateurs.',
        'Sépare les poids des entrées et des sorties. Exprime le résultat en Mio, avec 1 Mio = 1 048 576 octets.',
        'Les poids occupent 4 096² × 2 = 32 Mio. Les entrées et les sorties ajoutent chacune 32 × 4 096 × 2 = 0,25 Mio. Le lot complet demande au mieux 32,5 Mio. En séparant les appels et en relisant tout, on obtient 32 × 32 + 0,5 = 1 024,5 Mio. Si les poids restent dans le cache L2, cet écart de trafic vers la mémoire principale peut se réduire.',
      ],
      [
        'Un bloc calcule une tuile de sortie de 64 lignes sur 128 colonnes. Combien de blocs peuvent travailler ? Sur un H100 SXM à 132 SM, cela suffit-il pour leur donner à tous du travail ?',
        'Arrondis chaque dimension de la grille au supérieur avant de multiplier.',
        'Une bande de 64 lignes suffit pour les 32 utilisateurs. Il faut 4 096 ÷ 128 = 32 bandes dans l’autre sens. Cela donne 32 blocs. Dans ce découpage, au plus 32 SM sur 132 travaillent au même instant et la moitié de chaque tuile est hors de la sortie.',
      ],
      [
        'Propose un autre découpage. Nomme les deux mesures qui te feraient garder ton changement.',
        'Essaie 16 lignes sur 32 colonnes. Pense à la vitesse globale et à la personne qui attend.',
        'Avec une tuile de 16 lignes sur 32 colonnes, on obtient 32 ÷ 16 = 2 bandes de lignes et 4 096 ÷ 32 = 128 bandes de colonnes. Cela donne 256 blocs sans bord perdu. Le GPU dispose de davantage de travail indépendant. Des tuiles plus petites risquent de relire les mêmes poids et de multiplier les frais de gestion. Compare les tokens produits par seconde et le délai entre tokens pour un même trafic. Vérifie aussi les octets réellement lus en mémoire avant d’attribuer un gain à la réutilisation.',
      ],
    ],
    lessons: [
      {
        title: 'Dans un GPU, qui fait le calcul ?',
        lead: 'Une machine peut comparer des milliers de scores en parallèle. Pourtant, elle doit attendre le prochain token avant de le relire. Apprends à séparer ces deux situations.',
        sections: [
          [
            'Cherche les dépendances',
            'Prends une feuille. Inscris 3, 8 et 5. Double chaque nombre : 6, 16 et 10. Tu peux confier chaque case à une personne différente, et tout finit en un tour. Remplace maintenant la règle par « double le résultat précédent, puis ajoute le nombre de la case ». La première personne garde 3. La deuxième calcule 2 × 3 + 8 = 14, mais elle a besoin du résultat de la première. La troisième attend ce 14 pour trouver 33. Le lien entre deux calculs s’appelle une **dépendance**.',
            'Le processeur central, ou **CPU**, consacre beaucoup de circuits à faire avancer rapidement quelques suites d’instructions, même quand elles comportent des choix. Un processeur graphique, ou **GPU**, excelle lorsque de nombreuses données indépendantes suivent la même recette. Les deux savent travailler en parallèle. Leur conception privilégie des formes de travail différentes.',
          ],
          [
            'Du programme au silicium',
            'Une instruction commande des circuits constitués de transistors, des composants qui contrôlent le passage du courant. Reliés en portes logiques, ils permettent par exemple d’additionner deux nombres binaires. Sur un GPU NVIDIA, ces circuits de calcul sont regroupés en unités appelées **SM** pour Streaming Multiprocessors. Un H100 SXM en a 132 sur sa puce. Les nombres à traiter attendent à côté, dans des piles de mémoire HBM. Une plaque de fils très fins, l’**interposeur**, relie les deux.',
            'Imagine que le CPU demande au GPU de doubler un million de valeurs. Avec CUDA, la plateforme de programmation de NVIDIA, il peut lancer une fonction appelée **kernel**. Chaque exécution logique de cette fonction, un **thread**, reçoit un numéro. Le thread numéro 42 peut doubler la valeur numéro 42. S’il y lit 7, il range 14.',
          ],
          [
            'Des groupes de 32',
            'Les threads forment des blocs. Chaque bloc est confié à un SM. À l’intérieur du bloc, des groupes de 32 threads, les **warps**, progressent par instructions communes. Les circuits qui calculent côte à côte s’appellent des **voies**. Leur nombre dépend de la puce et de l’instruction. Notre maquette en a 8 : un warp y demande 32 ÷ 8 = 4 tours. Quand certains threads prennent une autre branche du programme, une partie des voies peut rester inactive pendant que les autres avancent. C’est la divergence.',
            'Un SM peut garder plusieurs warps prêts et en faire avancer un autre pendant une attente de données. Il dispose aussi de circuits spécialisés, les **Tensor Cores**, pour multiplier et additionner des tableaux de nombres. Le H100 de génération Hopper et le B200 de génération Blackwell en disposent. Les formats de nombres pris en charge et les débits diffèrent.',
          ],
        ],
        example: [
          'Une projection, puis une décision',
          'Pour prédire la suite de « La capitale de la France est », le modèle calcule des scores pour de nombreux tokens candidats. Une fois les données nécessaires réunies, plusieurs scores peuvent être calculés en même temps. Si chaque score tenait en une seule tâche, les 8 voies de la maquette en finiraient 32 en 4 tours. Une seule voie en demanderait 32.',
          'Si le modèle choisit « Paris », cette décision modifie le contexte de l’étape suivante. Dans une génération classique, on doit connaître ce choix pour calculer la suite exacte. Le GPU peut alors travailler sur plusieurs conversations indépendantes à la fois.',
        ],
        trap: 'Un warp de 32 threads ne représente ni 32 SM ni 32 processeurs réservés. Le thread est une unité de travail logique. Le SM est un ensemble physique de circuits qui se partagent ce travail.',
        lab: {
          title: 'Remplir un warp',
          task: 'Avant de bouger le curseur, estime ce qui se passe en passant de 64 à 65 threads dans un bloc. Compare ensuite avec 96 threads.',
          controls: [['Threads par bloc', 'threads', 1, 256, 1, 64]],
          calc: (t) => [(100 * t) / (32 * Math.ceil(t / 32)), Math.ceil(t / 32), 32 * Math.ceil(t / 32) - t],
          metrics: [
            ['Voies occupées', '%'],
            ['Warps nécessaires', 'warps'],
            ['Places vides', 'voies'],
          ],
          explain: (t) =>
            `Le bloc occupe ${Math.ceil(t / 32)} groupe(s) de 32. On divise ${t} par ${32 * Math.ceil(t / 32)} places. ${t % 32 ? 'Le dernier groupe reste incomplet.' : 'Tous les groupes sont pleins.'} Ce calcul suppose que chaque thread exécute la même instruction. Il ne mesure pas l’utilisation de toute la puce.`,
          answer:
            'À 64, deux warps sont pleins. À 65, il en faut trois pour le même bloc. Les 65 threads occupent 65 ÷ 96 ≈ 67,7 % des voies. À 96, les trois warps sont pleins. Une seule donnée de plus peut changer le découpage du travail.',
        },
        quiz: [
          [
            'Chaque bloc contient 100 threads. Combien de warps faut-il au total pour 10 blocs ?',
            40,
            'warps',
            'Le dernier warp d’un bloc ne peut pas accueillir les threads d’un autre bloc.',
            '100 ÷ 32 = 3,125. Arrondis à 4 par bloc, puis multiplie par 10.',
          ],
          [
            'Un warp entier arrive à un choix. Huit threads seulement exécutent la première branche. Quel pourcentage des voies reste inactif pendant cette branche ?',
            75,
            '%',
            'Compte les threads qui attendent, puis divise par 32.',
            '24 threads sur 32 attendent. Cela donne 75 % pendant cette instruction, sans préjuger du reste du programme.',
          ],
        ],
        recall: [
          'Explique comment un GPU peut calculer beaucoup de scores à la fois et rester contraint par la génération token par token.',
          'Les scores partagent une entrée déjà connue. Le prochain tour, lui, dépend du token choisi. On augmente le parallélisme en regroupant des conversations indépendantes.',
        ],
        terms: [
          ['CPU', 'Processeur central qui pilote le programme et exécute les instructions générales.'],
          ['GPU', 'Processeur conçu pour faire avancer beaucoup de calculs en parallèle.'],
          ['SM', 'Groupe physique de circuits de calcul et de mémoires sur un GPU NVIDIA.'],
          ['Kernel', 'Fonction lancée sur le GPU pour appliquer une opération à des données.'],
          ['Thread', 'Exécution logique d’une suite d’instructions.'],
          ['Warp', 'Groupe de 32 threads sur les GPU NVIDIA étudiés.'],
          ['Tensor Core', 'Circuit spécialisé dans les opérations sur de petits blocs de matrices.'],
        ],
        refs: [
          [
            'NVIDIA · Le modèle de programmation CUDA',
            'https://docs.nvidia.com/cuda/cuda-programming-guide/01-introduction/programming-model.html',
          ],
          ['JAX Scaling Book · Anatomie des GPU', 'https://jax-ml.github.io/scaling-book/gpus/'],
        ],
      },
      {
        title: 'Le trajet d’un poids en mémoire',
        lead: 'Ton modèle tient dans la mémoire du GPU. Ses circuits attendent pourtant des données. Suis le trajet d’un seul poids pour comprendre pourquoi.',
        sections: [
          [
            'Partir de la mémoire principale',
            'Un **poids** est une valeur apprise, par exemple 0,8, qui règle l’influence d’une entrée sur le résultat : une entrée de 5 y compte pour 0,8 × 5 = 4. Une fois le modèle chargé, les poids résident souvent dans la mémoire du GPU, appelée **VRAM**. Sur un H100 SXM, elle utilise la technologie HBM, pour High Bandwidth Memory. Des piles de mémoire très proches des circuits de calcul fournissent de nombreuses voies de transfert.',
            'La fiche du H100 SXM annonce 80 Go de capacité et 3,35 To/s de bande passante mémoire. La **capacité** détermine ce qu’on peut garder en même temps : un modèle de 60 Go y tient et laisse 20 Go libres. La **bande passante** limite ce qu’on peut lire ou écrire par seconde. Dans nos calculs décimaux, 3,35 To/s correspondent à 3 350 Go/s.',
          ],
          [
            'Se rapprocher du calcul',
            'Un **cache** garde une copie de données susceptibles de resservir. Plusieurs SM partagent le cache L2, environ 50 Mo sur le H100. Un accès servi par le L2 peut éviter une nouvelle lecture en HBM. Prends un bloc de 4 Mo utilisé trois fois. Si sa copie reste dans le L2, la HBM fournit 4 Mo. Sans copie, elle en fournit 4 + 4 + 4 = 12. Plus près du calcul, chaque SM possède notamment un cache L1 et une mémoire partagée.',
            'La mémoire partagée est une petite zone rapide que le programme peut organiser pour les threads d’un bloc. Sur H100, un SM peut y consacrer jusqu’à 228 Kio. Les caches proches et la mémoire partagée utilisent de la **SRAM**, une technologie rapide qui prend beaucoup de surface par bit. Le cache privilégie la gestion automatique. Dans la mémoire partagée, le programme décide quelles valeurs conserver.',
            'Enfin, les **registres** gardent notamment les résultats intermédiaires d’un thread. Un résultat peut y rester pendant plusieurs opérations avant d’être écrit en mémoire. C’est une carte des rôles. Chaque chargement ne traverse pas obligatoirement tous ces espaces.',
          ],
          [
            'Changer de GPU change le trajet',
            'PCI Express relie notamment un GPU aux autres composants du serveur. NVLink permet des échanges rapides entre GPU compatibles. Pour communiquer entre serveurs, on peut utiliser un réseau comme InfiniBand. Ces chemins ont leurs propres débits et délais de départ.',
            'Pour comparer deux fiches, vérifie le sens du trafic. Les 900 Go/s de NVLink annoncés par H100 SXM cumulent les deux sens. On retiendra environ 450 Go/s dans un seul sens si tous les liens concernés sont disponibles. Imagine des lignes de 50 Go/s chacune : la HBM en a 67, NVLink 9 dans un sens, et un lien réseau à 50 Go/s une seule.',
          ],
        ],
        example: [
          'Le coût du premier octet',
          'Sur un lien fictif à 50 Go/s, le transfert seul d’un bloc de 100 Mo demande 0,1 ÷ 50 = 0,002 s, soit 2 ms ou 2 000 microsecondes. Si le démarrage en prend 5, on arrive à 2 005 microsecondes, soit 2,005 ms.',
          'Pour 1 ko, le transfert demande seulement 0,02 microseconde. Avec le même démarrage, il en faut 5,02. Regrouper les petits messages peut alors aider davantage que doubler le débit du lien.',
        ],
        trap: 'Les 50 Mo de L2 représentent une capacité. Ils ne donnent ni le débit du cache ni la garantie qu’une donnée y restera. Pour savoir combien de fois elle a franchi la frontière HBM, mesure le trafic de cette frontière.',
        lab: {
          title: 'Identifier le lien qui ralentit',
          task: 'Prédis le temps de transfert de 900 Mo à 450 Go/s. Passe ensuite à 3 350 Go/s, puis à 50 Go/s. Garde le délai initial à zéro.',
          controls: [
            ['Bande passante', 'Go/s', 50, 3500, 50, 450],
            ['Bloc', 'Mo', 50, 3000, 50, 900],
            ['Démarrage', 'µs', 0, 500, 5, 0],
          ],
          calc: (d, v, t) => [v / d + t / 1000, v / d, (100 * (t / 1000)) / (v / d + t / 1000)],
          metrics: [
            ['Temps total', 'ms'],
            ['Transfert seul', 'ms'],
            ['Part du démarrage', '%'],
          ],
          explain: (d, v, t) =>
            `${v.toLocaleString('fr-FR')} Mo ÷ ${d.toLocaleString('fr-FR')} Go/s donne directement des millisecondes. Ajoute ${t} µs divisées par 1 000. ${t / 1000 > v / d ? 'Le démarrage domine.' : 'Le déplacement des données prend au moins autant de temps que le démarrage.'} Le lien est supposé disponible à son débit nominal.`,
          answer:
            '900 ÷ 450 = 2 ms. La même quantité lue à 3 350 Go/s prend environ 0,269 ms. À 50 Go/s, elle prend 18 ms. Ces chemins sont alternatifs dans la simulation. Pour un vrai transfert, identifie le chemin emprunté et les étapes qui peuvent se chevaucher.',
        },
        quiz: [
          [
            'Un calcul réutilise 12 fois un bloc de 2 Mo. Si la première lecture remplit le cache et que toutes les suivantes y trouvent le bloc, combien de Mo de lectures HBM évite-t-on ?',
            22,
            'Mo',
            'Compare douze lectures à une seule.',
            'Sans réutilisation, il faut 24 Mo. La première lecture de 2 Mo reste obligatoire. Gain du cache, 22 Mo.',
          ],
          [
            'Un lien symétrique affiche 800 Go/s, deux sens cumulés. Combien de millisecondes faut-il au minimum pour envoyer 2 Go dans un seul sens ?',
            5,
            'ms',
            'Divise d’abord le débit annoncé par deux.',
            'Le sens choisi offre 400 Go/s. On obtient 2 ÷ 400 = 0,005 seconde, soit 5 ms.',
          ],
        ],
        recall: [
          'Un GPU a assez de mémoire. Pourquoi lire une valeur une seule fois peut-il tout de même accélérer le calcul ?',
          'La capacité dit combien on garde. Le débit détermine combien on déplace par seconde. Réutiliser une copie proche des circuits peut supprimer des transferts HBM.',
        ],
        terms: [
          ['VRAM', 'Mémoire dédiée au GPU, disponible notamment pour les poids et les données de travail.'],
          ['HBM', 'Mémoire à haut débit placée à proximité du processeur qui la sollicite.'],
          ['SRAM', 'Mémoire statique rapide, notamment utilisée pour les caches sur puce.'],
          [
            'Cache L2',
            'Mémoire qui peut servir plusieurs SM et éviter des transferts vers la mémoire principale.',
          ],
          ['Registre', 'Emplacement très proche des circuits de calcul où peut rester un résultat intermédiaire.'],
          ['NVLink', 'Interconnexion NVIDIA destinée aux échanges à haut débit entre composants compatibles.'],
        ],
        refs: [
          ['NVIDIA · H100 SXM et H100 NVL', 'https://www.nvidia.com/en-us/data-center/h100/'],
          [
            'NVIDIA · Limites de la mémoire partagée sur Hopper',
            'https://docs.nvidia.com/cuda/hopper-tuning-guide/index.html',
          ],
          ['JAX Scaling Book · Mémoires et interconnexions', 'https://jax-ml.github.io/scaling-book/gpus/'],
        ],
      },
      {
        title: 'Multiplier deux matrices à la main',
        lead: 'Deux messages passent dans la même couche du modèle. En calculant quatre petits scores, tu vas retrouver la formule utilisée pour estimer le travail de milliards de poids.',
        sections: [
          [
            'Une ligne décrit une entrée',
            'Une **matrice** est un tableau rectangulaire. Dans notre matrice X, chaque ligne décrit un message avec deux nombres fictifs. Le premier compte les mots urgents. Le second compte les dates mentionnées. Le message A donne [2, 1]. Le message B donne [0, 3].',
            'Une couche transforme chaque entrée en une nouvelle liste de nombres. Elle utilise ici une matrice de poids W. Lis-la par colonnes. La première colonne [3, 2] produit un score de priorité. La deuxième [1, −1] produit un autre score qui oppose urgence et dates. Ces noms servent à lire l’exemple. Les dimensions d’un vrai modèle n’ont pas nécessairement de sens isolé.',
          ],
          [
            'Ligne contre colonne',
            'Pour la première case de Y = X × W, prends la ligne A et la colonne priorité. Multiplie les nombres de même rang et additionne les produits. Ce **produit scalaire** donne 2 × 3 + 1 × 2 = 8. Reste sur la même ligne et change de colonne. Tu trouves 2 × 1 + 1 × (−1) = 1.',
            'Fais la deuxième ligne sans regarder la suite. La priorité vaut 0 × 3 + 3 × 2 = 6. L’autre score vaut 0 × 1 + 3 × (−1) = −3. Les lignes de sortie sont [8, 1] et [6, −3]. Chaque case peut être calculée indépendamment des autres.',
          ],
          [
            'Passer du dessin à une facture de calcul',
            'Appelle M le nombre de lignes d’entrée, K leur longueur et N le nombre de colonnes de poids. Pour associer chaque valeur d’une ligne à un poids, W doit avoir K lignes. On peut prédire la forme de sortie avant tout calcul. **(M × K) multiplié par (K × N) donne (M × N)**.',
            'Un **GEMM** est une opération générale de multiplication de matrices. On étudie le cas simple Y = X × W. Pour chaque case, le GPU peut partir de zéro et faire K fois « total ← total + entrée × poids ». Cette multiplication-accumulation fusionnée, ou FMA, compte comme deux opérations sur des nombres à virgule flottante, soit deux FLOP.',
            'On obtient **2 × M × N × K FLOP**. C’est le volume d’une boîte : M × N cases au sol, une pile de K cubes sur chacune, deux opérations par cube. Si tu additions à la main K produits déjà calculés, tu ferais K − 1 additions. La convention matérielle compte aussi la première accumulation sur zéro.',
          ],
        ],
        example: [
          'Pourquoi doubler la largeur coûte cher',
          'Traite 16 lignes de longueur 128 pour produire 256 scores par ligne. Les 4 096 cases demandent 128 FMA chacune, soit 1 048 576 FLOP.',
          'Si l’on double K et N, chaque case coûte deux fois plus et il y a deux fois plus de cases. Le travail quadruple. Doubler uniquement M double le travail et laisse les poids identiques.',
        ],
        trap: 'Le nombre de poids est K × N. Le nombre de calculs dépend aussi du nombre de lignes qui les emploient. Et un total de FLOP ne donne une durée qu’une fois rapporté à un débit en FLOP/s.',
        lab: {
          title: 'Changer la forme d’une couche',
          task: 'Pars de M = 4, K = 8 et N = 4. Prédis ce que change un doublement de K sur le nombre de résultats, de calculs et de poids. Double ensuite M.',
          controls: [
            ['Lignes M', 'lignes', 1, 64, 1, 4],
            ['Longueur K', 'valeurs', 1, 64, 1, 8],
            ['Colonnes N', 'colonnes', 1, 64, 1, 4],
          ],
          calc: (m, k, n) => [2 * m * k * n, m * n, k * n],
          metrics: [
            ['Travail', 'FLOP'],
            ['Cases de sortie', 'valeurs'],
            ['Poids', 'valeurs'],
          ],
          explain: (m, k, n) =>
            `(${m} × ${k}) multiplié par (${k} × ${n}) donne ${m * n} cases. Chacune utilise ${k} FMA. Les ${k * n} poids sont communs aux ${m} lignes. On suppose un produit dense, qui parcourt toutes les cases.`,
          answer:
            'Au départ, 256 FLOP, 16 résultats, 32 poids. Passer à K = 16 donne 512 FLOP et 64 poids pour les mêmes 16 résultats. Avec M = 8 en plus, il faut 1 024 FLOP pour 32 résultats, avec toujours 64 poids.',
        },
        quiz: [
          [
            'La ligne [2, 0, 3] rencontre la colonne [4, 9, 2]. Quelle est la valeur de la case ?',
            14,
            'points',
            'Multiplie les valeurs de même rang avant de les additionner.',
            '2 × 4 + 0 × 9 + 3 × 2 = 8 + 0 + 6 = 14.',
          ],
          [
            'X a 6 lignes de 10 valeurs. W contient 10 lignes et 5 colonnes. Combien de FLOP pour X × W selon la convention FMA ?',
            600,
            'FLOP',
            'Trouve d’abord les dimensions de la sortie.',
            '6 × 5 = 30 cases, 10 FMA par case et 2 FLOP par FMA. Le produit demande 600 FLOP.',
          ],
          [
            'Une couche passe de K = N = 100 à K = N = 300. À nombre de lignes constant, par quel facteur le travail est-il multiplié ?',
            9,
            'fois',
            'Le facteur dépend de deux dimensions.',
            'Il y a trois fois plus de colonnes et chaque colonne est trois fois plus longue. Le facteur vaut 3 × 3 = 9.',
          ],
        ],
        recall: [
          'D’où vient le facteur deux de 2MNK ?',
          'M × N cases de sortie demandent chacune K multiplications-accumulations. Chaque accumulation fusionnée représente une multiplication et une addition dans la convention de performance.',
        ],
        terms: [
          ['Matrice', 'Tableau de nombres organisé en lignes et en colonnes.'],
          ['GEMM', 'General Matrix Multiplication. Opération qui généralise le produit de deux matrices.'],
          ['FMA', 'Fused multiply-add. Multiplication et addition fusionnées avec un seul arrondi du résultat.'],
          ['FLOP', 'Une opération arithmétique en virgule flottante. FLOP/s désigne un débit.'],
        ],
        refs: [
          [
            'NVIDIA · Calcul et dimensions d’un GEMM',
            'https://docs.nvidia.com/deeplearning/performance/dl-performance-matrix-multiplication/index.html',
          ],
        ],
      },
      {
        title: 'Découper pour lire moins souvent',
        lead: 'La même multiplication peut demander des quantités de données très différentes. Un carré de papier de quatre cases suffit à découvrir comment économiser des lectures.',
        sections: [
          [
            'Partager un petit rectangle',
            'Dessine une sortie de deux lignes et deux colonnes. Pour remplir une case, il faut une ligne de X et une colonne de W. Chacune contient quatre valeurs. Si chaque case charge ses données séparément, elle lit huit valeurs. Les quatre cases totalisent 32 lectures.',
            'Regarde maintenant les deux cases du haut. Elles utilisent la même ligne de X. Les deux cases de gauche utilisent la même colonne de W. Pour les quatre cases, il suffit de charger deux lignes et deux colonnes, soit 16 valeurs. Les multiplications restent identiques.',
          ],
          [
            'Garder les sommes près des circuits',
            'Le découpage en **tuiles**, ou tiling, donne à un bloc de threads un rectangle de la sortie. Pour une grande longueur K, les lignes et colonnes entières ne tiennent pas toujours dans la mémoire proche. Le bloc avance donc par morceaux.',
            'Il charge dans la mémoire partagée une tranche de lignes et une tranche de colonnes. Les threads coopèrent pour que chaque donnée soit disponible avant son utilisation. Ils multiplient les tranches, ajoutent leur contribution aux sommes partielles, puis recommencent avec la tranche suivante. Une fois K parcouru, ils écrivent les résultats.',
            'Une tuile plus grande offre plus de réutilisation. Elle consomme aussi plus de mémoire partagée et de registres. Moins de blocs pourront parfois cohabiter sur le même SM. Il faut mesurer ce compromis pour la forme exacte du problème.',
          ],
          [
            'Quand quelques cases changent tout',
            'Suppose que le programme traite toujours 64 colonnes par tuile. Une sortie de 128 colonnes occupe deux tuiles en largeur. Pour 129 colonnes, il en faut trois. Le dernier bloc peut masquer les calculs inutiles ou employer une stratégie spéciale. Une forme presque identique peut donc coûter davantage.',
            'L’**alignement** est un autre phénomène. Si les adresses et les longueurs conviennent aux instructions de transfert, plusieurs valeurs voisines peuvent être chargées efficacement. Le bon multiple dépend du format, des instructions et de la bibliothèque.',
            'Enfin, un petit produit peut manquer de tuiles pour alimenter les SM. Si une seule tuile reste après une vague complète de blocs, beaucoup de SM attendent la fin. Cet effet existe même quand chaque tuile est pleine.',
          ],
        ],
        example: [
          'Un bilan sur 8 × 8 cases',
          'Avec K = 16, remplir chaque case séparément demande 64 × 32 = 2 048 lectures de valeurs. Deux tableaux de 8 × 16 et 16 × 8 contiennent en tout 256 valeurs.',
          'Si une seule tuile charge chaque entrée une fois et réutilise les données, le nombre de lectures demandées à la mémoire plus éloignée est divisé par huit. Les 64 écritures de sortie restent. Les caches peuvent déjà absorber une partie des lectures répétées dans la première version.',
        ],
        trap: 'Le pourcentage de cases utiles d’une tuile ne prédit pas directement le temps perdu. Les programmes peuvent changer de découpage ou sauter certaines instructions. Le calcul sert à choisir quelles dimensions comparer au chronomètre.',
        lab: {
          title: 'Faire apparaître une tuile presque vide',
          task: 'Garde 128 lignes de sortie et des tuiles de 64 × 64. Compare 128, 129 puis 192 colonnes. Prédis à quel moment le remplissage chute.',
          controls: [
            ['Colonnes de sortie', 'colonnes', 1, 384, 1, 128],
            ['Lignes de sortie', 'lignes', 1, 384, 1, 128],
            ['Côté de la tuile', 'cases', 16, 128, 16, 64],
          ],
          calc: (n, m, t) => {
            const blocks = Math.ceil(m / t) * Math.ceil(n / t)
            return [(100 * m * n) / (blocks * t * t), blocks, blocks * t * t - m * n]
          },
          metrics: [
            ['Cases utiles', '%'],
            ['Tuiles', 'blocs'],
            ['Hors sortie', 'cases'],
          ],
          explain: (n, m, t) =>
            `Il faut ${Math.ceil(m / t)} bandes de lignes et ${Math.ceil(n / t)} bandes de colonnes. Chaque bloc réserve un carré de ${t * t} places. ${m % t || n % t ? 'Le bord est partiellement vide.' : 'Le découpage tombe juste.'} Le dessin mathématique suppose une tuile fixe par bloc.`,
          answer:
            'À 128 colonnes, 4 blocs couvrent exactement la sortie. À 129, on passe à 6 blocs. Le remplissage descend à 129 ÷ 192 ≈ 67,2 %. À 192, on conserve les 6 blocs, désormais pleins.',
        },
        quiz: [
          [
            'Une sortie de 90 lignes et 200 colonnes utilise des tuiles de 32 lignes sur 64 colonnes. Combien de blocs faut-il ?',
            12,
            'blocs',
            'Arrondis chaque dimension au supérieur séparément.',
            '3 bandes de lignes et 4 de colonnes donnent 12 blocs. Diviser seulement les surfaces oublierait les deux bords.',
          ],
          [
            'Pour une tuile de 4 lignes sur 8 colonnes, K vaut 10. Combien de valeurs d’entrée faut-il lire si chaque valeur utile est chargée une seule fois ?',
            120,
            'valeurs',
            'Les lignes et les colonnes sont réutilisées à l’intérieur de la tuile.',
            '4 lignes de 10 et 8 colonnes de 10 donnent 40 + 80 = 120 valeurs. Les écritures ne sont pas demandées.',
          ],
        ],
        recall: [
          'Explique pourquoi agrandir une tuile peut accélérer un grand produit et ralentir un petit produit.',
          'Le partage local réduit les lectures répétées. Mais une grande tuile occupe plus de ressources et peut laisser trop peu de blocs indépendants ou beaucoup de cases vides.',
        ],
        terms: [
          ['Tuile', 'Petit rectangle de données qu’un groupe de threads traite ensemble.'],
          [
            'Alignement',
            'Compatibilité des adresses ou des dimensions avec les groupes de données traités efficacement par une instruction.',
          ],
          [
            'Somme partielle',
            'Résultat intermédiaire conservé avant de parcourir toutes les contributions à un produit scalaire.',
          ],
        ],
        refs: [
          [
            'NVIDIA · Tuiles, alignement et effets de bord',
            'https://docs.nvidia.com/deeplearning/performance/dl-performance-matrix-multiplication/index.html',
          ],
          [
            'NVIDIA · Réutilisation en mémoire partagée',
            'https://docs.nvidia.com/cuda/cuda-c-best-practices-guide/index.html',
          ],
        ],
      },
    ],
  },
  {
    title: 'Les limites du GPU',
    intro:
      'Calcule ce qui limite la vitesse d’une IA. Distingue la place nécessaire, le trafic mémoire et les opérations utiles avant de choisir un GPU.',
    caseTitle: 'Un modèle de 70 milliards de paramètres sur un H100',
    brief:
      'Une équipe veut faire tourner un modèle dense de 70 milliards de paramètres sur un H100 SXM. Elle promet 80 tokens par seconde pour une seule conversation. Utilise un budget simplifié de 80 Go décimaux, 3 350 Go/s en HBM et 990 TFLOP/s en BF16 dense. Les réserves et pourcentages qui suivent sont des hypothèses de travail.',
    steps: [
      [
        'Réserve 10 Go pour le contexte et les autres besoins du moteur. Compare les poids bruts en BF16, FP8 et INT4. Quelle option tester en premier pour la capacité ?',
        'Convertis les bits en octets. Une réserve de 10 Go laisse au plus 70 Go pour la représentation complète des poids.',
        'BF16 occupe 140 Go, ce qui dépasse le budget. FP8 occupe 70 Go sans les échelles, soit exactement le budget disponible. La moindre dépense supplémentaire pose problème. INT4 occupe 35 Go avant échelles. Teste cette représentation et vérifie sa qualité sur des requêtes représentatives.',
      ],
      [
        'Pour INT4, ajoute une échelle de 2 octets par groupe de 128 poids. Combien de Go restent libres après la réserve ?',
        'Divise le nombre de paramètres par 128 avant de multiplier par 2. Suppose des groupes complets et aucun autre surcoût de stockage.',
        '70 ÷ 128 × 2 = 1,09375 Go pour les échelles. Les poids équipés de leurs échelles occupent 36,09375 Go. Après la réserve, il reste 80 − 36,09375 − 10 ≈ 33,91 Go. Il s’agit d’un budget théorique. Un moteur concret peut réorganiser les données et réserver davantage.',
      ],
      [
        'L’équipe annonce 95 tokens/s en INT4. Retrouve son calcul, puis refais-le avec 80 % de la bande passante et 8 Go de trafic supplémentaire par token hors poids et échelles.',
        'Dans la seconde estimation, parcours les 36,09375 Go complets et ajoute 8 Go de trafic. Les 10 Go réservés décrivent une capacité.',
        'Le calcul initial donne 3 350 ÷ 35 ≈ 95,7 tokens/s. Avec les échelles, le trafic supplémentaire et 2 680 Go/s utilisables, le plafond descend à 2 680 ÷ 44,09375 ≈ 60,8 tokens/s. La promesse de 80 est incompatible avec ces hypothèses. Pour viser 80, il faudrait limiter le trafic total à 33,5 Go par token à débit inchangé, moins que les poids seuls.',
      ],
      [
        'Une autre équipe propose un lot de 296 conversations. Vérifie le seuil de calcul sur une couche carrée de largeur 4 096 en BF16, puis juge si cela résout la demande.',
        'Utilise I = B ÷ (1 + 2B/d) pour la couche BF16 avec ses entrées et sorties. Compare au seuil de 990 ÷ 3,35. Reviens ensuite à la métrique promise.',
        'Pour B = 296 et d = 4 096, I ≈ 258,6 FLOP/o, sous le seuil de 295,5. Le premier lot entier au-dessus du seuil est 346 dans ce modèle. Le cas réel utilise en plus des poids INT4. Il faut revoir le trafic et le débit de calcul du kernel choisi. Un lot augmente le nombre total de tokens produits par étape. Il ne garantit aucune accélération d’une conversation isolée. Mesure les intervalles entre ses tokens, à longueur de contexte fixée.',
      ],
    ],
    lessons: [
      {
        title: 'Roofline, deux plafonds de vitesse',
        lead: 'Ton programme utilise à peine un dixième de la puissance de calcul annoncée. Avant de soupçonner un défaut, estime combien de calculs chaque octet lui permet de faire.',
        sections: [
          [
            'Chronométrer deux obligations',
            'Suppose qu’un calcul exige 600 milliards d’opérations et déplace 12 Go entre la HBM et le processeur. Le GPU peut effectuer 300 000 milliards d’opérations par seconde, soit 300 TFLOP/s. Il peut aussi transférer 2 000 Go par seconde. Pour les calculs seuls, compte 600 ÷ 300 000 s = 2 ms. Pour les données seules, compte 12 ÷ 2 000 s = 6 ms.',
            'Si le GPU traite une partie du tableau pendant qu’il reçoit la suivante, les deux activités se chevauchent. Au mieux, la durée totale atteint la plus longue des deux, ici 6 ms. Sans chevauchement, elles prennent ensemble 8 ms. Le démarrage et les attentes peuvent encore allonger ce délai.',
          ],
          [
            'Compter le travail par octet',
            'L’**intensité arithmétique** I divise le travail utile par le trafic. Unité, FLOP par octet, abrégée FLOP/o. Notre opération atteint 600 milliards ÷ 12 milliards = 50 FLOP/o. Compte les lectures et les écritures réelles à la frontière que tu étudies. Dix lectures du même octet en HBM comptent dix fois.',
            'Chaque seconde, les 2 000 milliards d’octets fournis permettent au mieux 50 × 2 000 milliards de FLOP, soit 100 TFLOP/s. Même avec 300 TFLOP/s de calcul disponible, la mémoire limite ici le débit utile. On dit **memory-bound**.',
          ],
          [
            'Lire le coude de la courbe',
            'Le modèle **Roofline** trace le plus petit des deux plafonds. Débit maximal = minimum entre le pic de calcul et la bande passante multipliée par I. La pente représente la mémoire. Le plateau représente le calcul. Leur point de rencontre est le coude, ou **ridge point**.',
            'Tu le trouves en divisant le pic de calcul par la bande passante. Pour le H100 SXM, prenons 990 TFLOP/s arrondis en BF16 dense, un format de calcul sur 16 bits, et 3,35 To/s. Le seuil vaut 990 ÷ 3,35 ≈ 295,5 FLOP/o. Au-dessus, le calcul impose le plafond théorique le plus bas. On dit **compute-bound**.',
            'Une observation loin sous les deux plafonds demande un autre diagnostic. Cherche par exemple des tuiles trop peu nombreuses, des pauses entre les lancements ou un mauvais choix de format.',
          ],
        ],
        example: [
          'Lire l’astérisque de la fiche technique',
          'NVIDIA indique 1 979 TFLOP/s en BF16 sur le H100 SXM avec une condition de sparsité. Dans le cas structuré dit 2 sur 4, deux poids sur quatre sont nuls selon un motif précis, ce qui permet de sauter une partie du travail.',
          'Avec une matrice dense ordinaire, on retient environ la moitié du chiffre annoncé, soit 990. Avec 1 979, le coude passerait de 295,5 à 590,7 FLOP/o, deux fois trop loin. Un calcul à 400 FLOP/o semblerait alors limité par la mémoire, alors que le calcul fixe sa limite.',
        ],
        trap: 'Un programme peut déplacer peu de données en HBM mais attendre longtemps de petits messages réseau. La courbe HBM ignore ce trajet. Pour analyser le réseau, construis une seconde limite avec les octets échangés sur le réseau.',
        lab: {
          title: 'Faire glisser le coude du Roofline',
          task: 'À 100 FLOP/o, prédis le gain si tu doubles le pic de calcul de 990 à 1 980 TFLOP/s en gardant 3,35 To/s. Essaie aussi à 600 FLOP/o.',
          controls: [
            ['Intensité', 'FLOP/o', 0, 800, 5, 100],
            ['Pic de calcul', 'TFLOP/s', 90, 2250, 10, 990],
            ['Bande passante', 'Go/s', 500, 8000, 50, 3350],
          ],
          calc: (i, p, w) => [
            Math.min(p, (i * w) / 1000),
            (1000 * p) / w,
            100 * Math.min(1, (i * w) / (1000 * p)),
          ],
          metrics: [
            ['Plafond utile', 'TFLOP/s'],
            ['Coude', 'FLOP/o'],
            ['Part du pic', '%'],
          ],
          explain: (i, p, w) =>
            `Le trafic autorise ${i} × ${(w / 1000).toLocaleString('fr-FR')} = ${((i * w) / 1000).toLocaleString('fr-FR')} TFLOP/s. Le calcul plafonne à ${p.toLocaleString('fr-FR')}. ${i * w === 1000 * p ? 'Les deux limites coïncident.' : i * w < 1000 * p ? 'La mémoire fixe la limite.' : 'Le calcul fixe la limite.'} Ce sont des plafonds idéaux.`,
          answer:
            'À 100 FLOP/o, la mémoire plafonne à 335 TFLOP/s dans les deux cas. À 600 FLOP/o, elle permet 2 010 TFLOP/s. Le plafond utile passe donc de 990 à 1 980 TFLOP/s. Cette expérience isole un paramètre sur une machine fictive.',
        },
        quiz: [
          [
            'Une machine fournit 720 TFLOP/s et 3 To/s. À quelle intensité se rejoignent les plafonds ?',
            240,
            'FLOP/o',
            'Les préfixes téra du numérateur et du dénominateur se simplifient.',
            '720 ÷ 3 = 240 FLOP par octet.',
          ],
          [
            'Une opération demande 4 TFLOP et déplace 10 Go. La machine fournit 500 TFLOP/s et 2 000 Go/s. Quelle durée minimale avec chevauchement idéal ?',
            8,
            'ms',
            'Calcule séparément les deux durées, puis retiens la plus longue.',
            'Calcul, 4 ÷ 500 s = 8 ms. Mémoire, 10 ÷ 2 000 s = 5 ms. Il faut au moins 8 ms.',
          ],
          [
            'Sur le H100 SXM du cours, quel débit maximal un calcul à 40 FLOP/o peut-il atteindre en BF16 dense ?',
            134,
            'TFLOP/s',
            'Multiplie l’intensité par 3,35 To/s et compare à 990.',
            '40 × 3,35 = 134 TFLOP/s. La bande passante impose le plafond le plus bas.',
          ],
        ],
        recall: [
          'Reconstitue la forme du Roofline sans mémoriser son dessin.',
          'La mémoire fournit un certain nombre d’octets chaque seconde. Multiplier ce débit par le travail de chaque octet donne une droite croissante. Dès que le pic de calcul est atteint, le plafond devient horizontal.',
        ],
        terms: [
          ['Intensité arithmétique', 'Nombre d’opérations utiles par octet transféré à une frontière donnée.'],
          ['Roofline', 'Modèle qui compare les plafonds théoriques de calcul et de transfert de données.'],
          ['Ridge point', 'Intensité où le plafond lié à la mémoire atteint le pic de calcul.'],
          [
            'Sparsité structurée',
            'Disposition régulière de poids nuls qui permet à certains circuits de sauter des opérations.',
          ],
        ],
        refs: [
          ['JAX Scaling Book · Déduire les limites de débit', 'https://jax-ml.github.io/scaling-book/roofline/'],
          ['NVIDIA · Fiche H100 et condition de sparsité', 'https://www.nvidia.com/en-us/data-center/h100/'],
          ['JAX Scaling Book · Débits de calcul denses', 'https://jax-ml.github.io/scaling-book/gpus/'],
        ],
      },
      {
        title: 'Le seuil du batch dépend de la couche',
        lead: 'On te dit qu’à 300 conversations le GPU devient limité par le calcul. Remonte aux hypothèses de ce chiffre et trouve un cas où il échoue.',
        sections: [
          [
            'Partager le même poids',
            'À chaque tour de génération, une conversation fournit une ligne de nombres à une couche. Regroupe B conversations indépendantes dans un **batch**, un lot. Pour cette multiplication, tu disposes de B lignes. La couche applique les mêmes poids à chacune.',
            'Si la machine ne lit chaque poids qu’une fois en HBM pour tout le lot, une multiplication et une addition par ligne donnent 2B FLOP par poids. Appelle s le nombre d’octets par poids. En ignorant les autres transferts, l’intensité vaut **2B ÷ s**. En BF16, s vaut 2. L’intensité estimée vaut alors B FLOP/o.',
          ],
          [
            'Retrouver la règle approchée',
            'Pour franchir le coude R du Roofline, il faut 2B ÷ s au moins égal à R. En isolant B, on trouve une taille critique approchée **B_crit ≈ R × s ÷ 2**. Avec R ≈ 295,5 FLOP/o et deux octets par poids, cela donne environ 296 lignes sur notre H100 SXM.',
            'C’est un seuil de régime pour un produit matriciel. Pendant la lecture initiale d’un texte, plusieurs positions d’une seule conversation peuvent fournir plusieurs lignes. Dans cette phase, le nombre de lignes diffère du nombre de conversations.',
          ],
          [
            'Réintégrer les entrées et sorties',
            'Prends une couche carrée de largeur d. Les poids occupent d² valeurs. Les entrées et sorties, qu’on appelle ici **activations**, en occupent ensemble 2Bd. Suppose que toutes les valeurs sont en BF16, qu’on lit les entrées et les poids une fois et qu’on écrit la sortie une fois.',
            'Divise les 2Bd² FLOP par les 2(d² + 2Bd) octets. En simplifiant par 2d², on obtient **I = B ÷ (1 + 2B/d)**. Quand B est petit devant d, le dénominateur est proche de 1. Quand B grandit, les activations comptent davantage. Pense à un immeuble : les poids forment le sol, chaque ligne ajoute un étage, et les activations sont les fenêtres de deux façades.',
            'Pour retrouver le seuil exact de ce modèle, on cherche B tel que 1/I = 1/B + 2/d atteigne 1/R. Il faut donc B = 1 ÷ (1/R − 2/d), à condition que le dénominateur soit positif. Si d vaut au plus 2R, aucun lot fini ne franchit le coude dans ce modèle.',
          ],
        ],
        example: [
          'Une couche qui ne franchit jamais le coude',
          'Avec d = 512 et B = 256, les activations pèsent autant que les poids. Le trafic double et on obtient 256 ÷ (1 + 1) = 128 FLOP/o. Avec B = 1 024, elles pèsent quatre fois plus que les poids. On atteint seulement 1 024 ÷ (1 + 4) = 204,8 FLOP/o.',
          'À très grand B, le terme 2B/d domine le 1 du dénominateur. L’intensité tend vers d ÷ 2, donc 256 FLOP/o. Même un lot immense reste sous les 295,5 FLOP/o du H100 SXM dans ce bilan de trafic.',
        ],
        trap: 'Un lot plus grand peut augmenter le débit total tout en allongeant l’attente d’une personne. Les poids quantifiés, les relectures, les caches et les opérations voisines changent aussi le seuil. Le batch critique des études sur l’apprentissage désigne encore une autre notion.',
        lab: {
          title: 'Trouver le premier lot au-dessus du coude',
          task: 'Avec une largeur de 4 096, compare B = 296 puis B = 346. Cherche ensuite à dépasser le coude avec une largeur de 512.',
          controls: [
            ['Taille du lot', 'lignes', 1, 1024, 1, 296],
            ['Largeur de couche', 'valeurs', 512, 8192, 512, 4096],
          ],
          calc: (b, d) => [b / (1 + (2 * b) / d), b, 990 / 3.35, (100 * (2 * b)) / (d + 2 * b)],
          metrics: [
            ['Avec activations', 'FLOP/o'],
            ['Poids seuls', 'FLOP/o'],
            ['Coude H100', 'FLOP/o'],
            ['Trafic des activations', '%'],
          ],
          explain: (b, d) => {
            const r = 990 / 3.35
            return `Les ${b} lignes donnent ${(b / (1 + (2 * b) / d)).toLocaleString('fr-FR')} FLOP/o en BF16. ${d <= 2 * r ? 'Même à très grand lot, le plafond de ' + d / 2 + ' FLOP/o reste sous le coude.' : 'Le premier lot entier qui atteint le coude contient ' + Math.ceil(1 / (1 / r - 2 / d)) + ' lignes.'} On compte une seule lecture des poids depuis la HBM et aucune réutilisation des activations entre couches.`
          },
          answer:
            'À 296 lignes et d = 4 096, l’intensité atteint 258,6 FLOP/o. À 346 lignes, elle vaut environ 296,0, juste au-dessus du coude. À d = 512, l’intensité reste inférieure à 256 FLOP/o pour tout lot fini.',
        },
        quiz: [
          [
            'Une couche emploie des poids de 1 octet sur une machine dont le coude vaut 400 FLOP/o dans ce format. Quel lot atteint le coude si seuls les poids comptent ?',
            200,
            'lignes',
            'Chaque poids fournit deux FLOP par ligne.',
            '2B ÷ 1 = 400 donne B = 200. On suppose que les poids ne traversent la frontière mémoire qu’une fois.',
          ],
          [
            'Pour une couche BF16 carrée de largeur 1 024 et un lot de 512, calcule l’intensité avec entrées et sorties.',
            256,
            'FLOP/o',
            'Utilise B ÷ (1 + 2B/d).',
            '512 ÷ (1 + 1 024/1 024) = 512 ÷ 2 = 256.',
          ],
          [
            'Un lot de 32 conversations produit un token chacune toutes les 20 ms. Quel débit total observe-t-on ?',
            1600,
            'tokens/s',
            'Combien de tours de 20 ms tiennent dans une seconde ?',
            '50 tours par seconde × 32 tokens par tour = 1 600 tokens/s. Chaque conversation reçoit 50 tokens/s.',
          ],
        ],
        recall: [
          'Pourquoi le nombre 296 ne suffit-il pas à configurer un serveur de génération ?',
          'Ce seuil suppose un produit BF16 sur un H100 SXM et un trafic dominé par les poids lus une seule fois. La forme des couches, les activations, le contexte et la latence voulue changent le choix du lot.',
        ],
        terms: [
          [
            'Batch',
            'Lot de données traitées ensemble. Sa taille dépend de la phase et de l’opération considérées.',
          ],
          [
            'B_crit',
            'Dans ce modèle de performance, taille de lot où une multiplication atteint le coude du Roofline.',
          ],
          ['Activation', 'Valeur intermédiaire produite ou consommée par une couche pour une entrée précise.'],
        ],
        refs: [
          ['JAX Scaling Book · Taille du lot et inférence', 'https://jax-ml.github.io/scaling-book/inference/'],
          [
            'NVIDIA · Intensité selon la forme du produit',
            'https://docs.nvidia.com/deeplearning/performance/dl-performance-matrix-multiplication/index.html',
          ],
        ],
      },
      {
        title: 'Compresser un poids sans perdre le sens',
        lead: 'Comment écrire 0,37 avec quatre bits ? Choisis une échelle, mesure l’erreur et découvre pourquoi deux modèles de même taille peuvent donner des résultats différents.',
        sections: [
          [
            'Choisir les valeurs que l’on sait écrire',
            'Quatre bits permettent 16 codes. Pour représenter des nombres réels, choisis une règle qui associe un nombre à chaque code. La **quantification** remplace ensuite chaque valeur par une approximation disponible. Il faut décider quelles valeurs sont importantes pour ton modèle.',
            'En INT4 signé, les codes représentent en général les entiers de −8 à 7. Pour une version symétrique simple, gardons seulement −7 à 7. Avec un pas de 0,1, aussi appelé échelle, le code 4 représente 4 × 0,1 = 0,4. Pour encoder 0,37, on calcule 0,37 ÷ 0,1 = 3,7 et on arrondit à 4. En relisant 0,4, on commet une erreur absolue de 0,03.',
          ],
          [
            'Arbitrer entre finesse et étendue',
            'Avec ce pas, le plus grand nombre représentable est 0,7. Une valeur de 3 serait ramenée à 0,7. Cette erreur de **saturation** peut être beaucoup plus grande que l’erreur d’arrondi. Augmenter le pas à 0,5 permet de représenter 3 exactement, mais 0,37 est alors arrondi à 0,5. Un poids de 0,58 finit lui aussi à 0,5. Plus rien ne distingue les deux.',
            'Une valeur extrême peut ainsi imposer un pas trop grand aux autres. Une solution consiste à diviser le tableau de poids en groupes et à mémoriser une échelle par groupe. Les petits poids gardent 0,1 et le groupe du 3 prend 0,5. On gagne en fidélité locale et on paie quelques octets de plus.',
          ],
          [
            'Distinguer entiers et flottants',
            'Un nombre à virgule flottante répartit ses bits entre signe, exposant et fraction. L’exposant règle l’ordre de grandeur. La fraction affine la valeur à cette échelle. Les espacements augmentent avec la grandeur du nombre. Le format BF16 utilise 16 bits, dont 8 pour l’exposant, 7 pour la fraction et 1 pour le signe.',
            'FP8 utilise 8 bits. Dans la variante E4M3, on alloue 4 bits à l’exposant et 3 à la fraction. E5M2 échange un bit de fraction contre davantage d’étendue. Une échelle peut être commune à tout un tableau. Le format MXFP8 en assigne une par bloc de 32 valeurs.',
            'Sur Blackwell, le format NVFP4 utilise des flottants E2M1 sur 4 bits. À partir de zéro, leurs huit crans valent 0 ; 0,5 ; 1 ; 1,5 ; 2 ; 3 ; 4 et 6, à multiplier par l’échelle. À l’échelle 0,1, un petit poids de 0,04 devient 0,05 au lieu de 0 en INT4. Mais 0,7 devient 0,6. Dans sa version par groupes de 16 valeurs, NVFP4 ajoute une échelle FP8 par groupe et une échelle globale sur 32 bits. Deux formats codés sur quatre bits peuvent donc avoir des erreurs et des coûts de lecture différents.',
          ],
        ],
        example: [
          'Décoder une étiquette W4A16',
          'W désigne les poids et A les activations. W4A16 stocke les poids sur 4 bits et utilise des activations sur 16 bits. Dans certaines implémentations, le GPU reconstruit les poids en plus haute précision juste avant le calcul. Avec le code 4 et l’échelle 0,1, il relit 0,4. Il multiplie ce poids par une activation de 2 et obtient 0,8. Le poids d’origine, 0,37, aurait donné 0,74. W8A8 place les deux sur 8 bits.',
          'Évalue le gain en mesurant séparément la mémoire, le temps par token et la qualité. Garde un jeu de demandes identique, y compris des cas rares avec nombres et noms propres, puis compare par exemple la proportion de réponses exactes.',
        ],
        trap: 'Une erreur faible sur un seul poids ne garantit aucune qualité finale. Les erreurs peuvent s’ajouter ou se compenser dans une somme. Une petite perturbation de deux scores proches peut inverser le choix du token.',
        lab: {
          title: 'Régler un quantificateur INT4',
          task: 'Pour une valeur de 37 centièmes, compare des pas de 10, 5 puis 1 centième. Prédis pourquoi le pas le plus fin peut produire la plus grande erreur.',
          controls: [
            ['Valeur en centièmes', 'centièmes', 0, 120, 1, 37],
            ['Pas en centièmes', 'centièmes', 1, 30, 1, 10],
          ],
          calc: (x, s) => {
            const q = Math.min(7, Math.round(x / s))
            return [(q * s) / 100, x / 100, q, Math.abs(q * s - x) / 100]
          },
          metrics: [
            ['Valeur reconstruite', ''],
            ['Valeur initiale', ''],
            ['Code entier', ''],
            ['Erreur absolue', ''],
          ],
          explain: (x, s) =>
            `On divise ${x} par ${s}, on arrondit au plus proche, vers le haut en cas d’égalité, puis on limite le code à 7. Le maximum vaut ${((7 * s) / 100).toLocaleString('fr-FR')}. ${x > 7 * s ? 'La valeur dépasse cette limite.' : x % s === 0 ? 'Ce nombre tombe exactement sur une graduation.' : 'La valeur se trouve entre deux graduations.'} Le curseur explore le côté positif de la grille symétrique.`,
          answer:
            'Avec un pas de 0,10, on retrouve 0,40. Avec 0,05, le code 7 donne 0,35. Avec 0,01, le code reste bloqué à 7 et donne 0,07. L’erreur atteint alors 0,30. Le pas fin a trop réduit l’étendue accessible.',
        },
        quiz: [
          [
            'Avec le code maximal 7 et un pas de 0,25, quelle valeur maximale peut-on reconstruire ?',
            1.75,
            'unité',
            'Multiplie le code maximal par le pas.',
            '7 × 0,25 = 1,75. Au-delà, le codage sature.',
          ],
          [
            'Un groupe contient 64 poids de 4 bits chacun et une échelle de 16 bits. Combien d’octets occupe-t-il hors alignement ?',
            34,
            'octets',
            'Additionne d’abord les bits des poids et de l’échelle.',
            '(64 × 4 + 16) ÷ 8 = 34 octets. Les poids seuls en prendraient 32.',
          ],
          [
            'En NVFP4, compte 4 bits par poids et 8 bits d’échelle locale par groupe de 16. Quel nombre moyen de bits par poids obtiens-tu en ignorant l’échelle globale ?',
            4.5,
            'bits',
            'Répartis les 8 bits de l’échelle sur les 16 poids.',
            '4 + 8 ÷ 16 = 4,5 bits par poids.',
          ],
        ],
        recall: [
          'Pourquoi une échelle par groupe peut-elle améliorer une quantification ?',
          'Une valeur très grande n’oblige alors que son groupe à couvrir cette étendue. Les autres groupes peuvent mieux représenter les petites valeurs, en échange du stockage et de la lecture des échelles.',
        ],
        terms: [
          ['Quantification', 'Approximation de nombres par un ensemble plus restreint de valeurs représentables.'],
          ['INT4', 'Entier sur quatre bits, souvent accompagné d’une échelle pour représenter des poids.'],
          ['BF16', 'Flottant sur seize bits avec un bit de signe, huit bits d’exposant et sept bits de fraction.'],
          [
            'FP8',
            'Famille de formats flottants sur huit bits. Le partage entre étendue et précision varie selon la variante.',
          ],
          [
            'NVFP4',
            'Format de nombres flottants sur quatre bits avec des échelles locales et une échelle globale.',
          ],
          [
            'W4A16',
            'Poids sur quatre bits et activations sur seize bits. La précision effective des calculs dépend de la mise en œuvre.',
          ],
        ],
        refs: [
          [
            'NVIDIA · FP8, MXFP8 et FP4 dans Transformer Engine',
            'https://docs.nvidia.com/deeplearning/transformer-engine-releases/release-2.16/user-guide/examples/fp8_primer.html',
          ],
          [
            'NVIDIA · Échelles locales et globales en NVFP4',
            'https://docs.nvidia.com/deeplearning/transformer-engine/features/low_precision_training/nvfp4/nvfp4.html',
          ],
          [
            'NVIDIA · Quantification INT4 dans TensorRT',
            'https://docs.nvidia.com/deeplearning/tensorrt/latest/inference-library/quantized-types-schemes.html',
          ],
        ],
      },
      {
        title: 'Combien de tokens par seconde ?',
        lead: 'Une fiche promet des milliers de milliards de calculs chaque seconde. Estime le rythme de lecture d’une réponse en partant des octets réellement déplacés.',
        sections: [
          [
            'Faire deux bilans distincts',
            'Faire fonctionner un modèle déjà entraîné s’appelle l’**inférence**. Le modèle traite d’abord la demande, puis génère la suite. Appelons **décodage** la phase où il produit les tokens successifs. On étudie ici un modèle dense qui utilise pratiquement tous ses poids à chaque étape, pour une seule conversation.',
            'Le premier bilan compte des **octets présents en même temps**. Pour P paramètres stockés sur q bits, les poids bruts occupent P × q ÷ 8 octets. Ajoute les échelles, les données gardées du contexte, les espaces de travail et la mémoire réservée par le logiciel. Un dépassement peut imposer de changer de format ou de répartir le modèle.',
            'Le second bilan compte des **octets transférés par étape**. Un espace réservé peut rester intact. Une donnée de petite taille peut au contraire être relue plusieurs fois. Les deux bilans peuvent donc donner des résultats très différents. Un modèle de 35 Go relu pour chaque token a déplacé 70 Go après deux tokens, alors que la mémoire en contient toujours 35.',
          ],
          [
            'Dériver un plafond de décodage',
            'Imagine que les poids dépassent largement les caches du GPU. À chaque nouveau token, le modèle les relit une fois depuis la HBM. Ajoute le trafic des échelles, du contexte et des résultats intermédiaires. Divise la bande passante disponible en Go/s par les Go transférés par token. Les Go se simplifient. Il reste des tokens/s.',
            'Ce raisonnement suppose que la mémoire fixe la cadence. Vérifie le calcul en parallèle. Un modèle dense de P poids demande grossièrement 2P FLOP par token pour les produits de matrices, car chaque poids intervient dans une multiplication-accumulation. Pour 70 milliards de poids, cela fait 140 milliards d’opérations. Un H100 à 990 TFLOP/s les effectue en 0,14 ms environ, alors que lire 35 Go lui prend 10,45 ms, soit 74 fois plus. D’autres opérations s’ajoutent, surtout sur un contexte long.',
            'Si plusieurs conversations partagent un même passage sur les poids, divise le trafic du lot par sa durée pour contrôler la bande passante. Pour le débit agrégé, divise le nombre de tokens produits dans le lot par cette durée. Une personne ne reçoit en général qu’un des tokens du lot à chaque étape.',
          ],
          [
            'Confronter le modèle à une mesure',
            'Fixe le modèle, le format, le contexte et le nombre de conversations. Écarte le démarrage à froid pour mesurer un régime stable. Chronomètre les intervalles entre tokens. Observe aussi les octets HBM par étape et le temps entre deux kernels.',
            'Si les octets dépassent ton estimation, cherche les relectures, le contexte et les conversions. Si le trafic correspond mais que le débit est bas, examine les temps morts et l’utilisation des circuits. Supposons un token toutes les 14 ms, soit 71,4 tokens/s. La lecture des poids en explique 10,45 ms, 5 Go de contexte et d’échelles en ajoutent 1,49 ms, et il reste 2,06 ms d’attente. Une mesure supérieure au plafond invite à vérifier le nombre de conversations et la quantité de poids réellement lue.',
          ],
        ],
        example: [
          'Retrouver le chiffre de 95,7 tokens/s',
          'L’étiquette 70B signifie ici 70 milliards de paramètres. Avec des poids INT4, cela donne 70 × 4 ÷ 8 = 35 Go bruts. À 3 350 Go/s, une lecture de 35 Go exige au moins 35 ÷ 3 350 s, soit environ 10,45 ms.',
          'Si cette lecture unique représente tout le trafic d’un token et que rien d’autre ne ralentit le calcul, le plafond atteint 3 350 ÷ 35 ≈ 95,7 tokens/s. Les échelles et le contexte suffisent à le réduire.',
        ],
        trap: 'Une estimation de vitesse peut décrire une configuration impossible à charger. Vérifie d’abord la capacité. Puis distingue la vitesse d’une conversation, le débit de toutes les conversations et le délai avant l’apparition du premier token.',
        lab: {
          title: 'Faire varier le trafic par token',
          task: 'Garde le modèle à 70 milliards de poids INT4. Passe de 0 à 10 Go de trafic supplémentaire, puis ramène la bande passante disponible de 100 % à 75 %. Estime le débit avant chaque changement.',
          controls: [
            ['Trafic hors poids', 'Go/token', 0, 40, 1, 0],
            ['Part de bande passante', '%', 10, 100, 5, 100],
            ['Paramètres', 'milliards', 2, 100, 2, 70],
          ],
          calc: (x, f, p) => [
            (3350 * f) / 100 / (p / 2 + x),
            (1000 * (p / 2 + x)) / ((3350 * f) / 100),
            p / 2,
            p / 2 + x,
          ],
          metrics: [
            ['Plafond mémoire', 'tokens/s'],
            ['Temps minimal', 'ms/token'],
            ['Poids bruts', 'Go'],
            ['Trafic total', 'Go/token'],
          ],
          explain: (x, f, p) =>
            `Les poids INT4 bruts occupent ${p / 2} Go. Le modèle les relit entièrement et déplace ${x} Go supplémentaires par étape, échelles comprises. On divise ${((3350 * f) / 100).toLocaleString('fr-FR')} Go/s par ${p / 2 + x} Go/token pour une conversation. Le curseur de trafic ne décrit pas la capacité réservée.`,
          answer:
            'Avec 35 Go par token, le plafond vaut 95,7 tokens/s. À 45 Go par token, il tombe à 74,4. Avec seulement 75 % du débit nominal, il reste 2 512,5 ÷ 45 ≈ 55,8 tokens/s.',
        },
        quiz: [
          [
            'Un modèle dense comporte 13 milliards de poids BF16. Combien de Go occupent ses poids seuls en unités décimales ?',
            26,
            'Go',
            'Chaque poids occupe deux octets.',
            '13 milliards × 2 octets = 26 milliards d’octets, soit 26 Go.',
          ],
          [
            'Une conversation déplace 24 Go de poids et 6 Go supplémentaires par token à un débit disponible de 1 800 Go/s. Quel est le plafond du décodage ?',
            60,
            'tokens/s',
            'Additionne les deux volumes avant de diviser.',
            '1 800 ÷ (24 + 6) = 60 tokens/s, sous ces seules hypothèses.',
          ],
          [
            'Après le premier token, 120 intervalles de génération durent ensemble 3 secondes. Quel est le débit moyen de cette conversation pendant ces intervalles ?',
            40,
            'tokens/s',
            'Chaque intervalle se termine par l’arrivée d’un nouveau token.',
            '120 nouveaux tokens en 3 secondes donnent 40 tokens/s, soit un intervalle moyen de 25 ms.',
          ],
        ],
        recall: [
          'Pourquoi deux modèles qui occupent la même VRAM peuvent-ils générer à des vitesses différentes ?',
          'Le trafic par token, les formats de calcul et le nombre de lectures peuvent différer. Le contexte et le regroupement des requêtes changent aussi le travail à chaque étape.',
        ],
        terms: [
          ['Inférence', 'Utilisation d’un modèle entraîné pour produire un résultat à partir d’une entrée.'],
          [
            'Décodage',
            'Phase où un modèle de langage produit les tokens de la suite, généralement un par étape et par conversation.',
          ],
          ['Modèle dense', 'Modèle qui emploie la quasi-totalité de ses poids de calcul pour chaque token.'],
          ['Débit agrégé', 'Nombre total de tokens produits par unité de temps, toutes conversations confondues.'],
        ],
        refs: [
          ['JAX Scaling Book · Préparation et décodage', 'https://jax-ml.github.io/scaling-book/inference/'],
          ['NVIDIA · Bande passante HBM du H100 SXM', 'https://www.nvidia.com/en-us/data-center/h100/'],
        ],
      },
    ],
  },
]

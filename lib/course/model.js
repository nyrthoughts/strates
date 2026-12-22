export const model = [
  {
    title: 'Le Transformer',
    intro:
      'Suis une phrase à travers les couches du modèle. Calcule ce qu’il doit lire, ce qu’il peut garder et ce que coûte un mot de plus.',
    caseTitle: 'Le cache peut-il peser plus que le modèle ?',
    brief:
      'Un modèle fictif a exactement 70 milliards de paramètres FP8, 80 couches et 8 têtes de clés et valeurs par couche. Chaque tête contient 128 nombres pour la clé et autant pour la valeur, en BF16. Tu sers 32 conversations indépendantes de même longueur. Compte en Go décimaux et ignore les métadonnées.',
    steps: [
      [
        'Un token supplémentaire arrive dans chaque conversation. De combien d’octets le cache grandit-il pour le lot entier ?',
        'Distingue les deux objets, clé et valeur, des deux octets de chaque nombre BF16.',
        'Une couche ajoute 2 × 8 × 128 × 2 = 4 096 octets par conversation. Les 80 couches en ajoutent 327 680. Pour 32 conversations, le lot gagne 10 485 760 octets. Les utilisateurs partagent les poids. Ici, chacun a son propre cache.',
      ],
      [
        'Trouve le premier nombre entier de tokens par conversation pour lequel le cache dépasse les poids. Peut-on attendre ce seuil sur un GPU de 80 Go ?',
        'Le seuil théorique compare le cache seul aux poids seuls. La capacité physique doit contenir les deux à la fois.',
        'Les poids occupent 70 000 000 000 octets. La division par 10 485 760 donne 6 675,72. À 6 675 tokens le cache occupe 69,992448 Go. À 6 676, il atteint 70,00293376 Go. Un GPU de 80 Go ne laisse que 10 Go pour le reste, soit au mieux 953 tokens par conversation. Les tampons réduisent encore cette limite.',
      ],
      [
        'Une autre architecture conserve un vecteur compressé de 512 nombres et une clé de position de 64 nombres par couche et par token, en BF16. Estime son cache à 6 676 tokens.',
        'Les 512 nombres codent ensemble clés et valeurs. Les 64 autres portent la position.',
        '32 × 6 676 × 80 × (512 + 64) × 2 = 19 688 325 120 octets, soit 19,69 Go. Même avec 70 Go de poids, il faudrait environ 89,69 Go avant les tampons. Ce scénario illustre MLA. Changer l’architecture demande aussi des poids adaptés.',
      ],
      [
        'Une équipe propose FlashAttention pour faire tenir le premier modèle à 6 676 tokens sur 80 Go. Quelle mesure manque à sa démonstration ?',
        'Sépare le stockage persistant du pic de mémoire de travail. Reviens à cette question après le laboratoire FlashAttention du module suivant.',
        'La mémoire des poids et du cache classique dépasse déjà 140 Go. FlashAttention réduit le trafic et les tableaux temporaires d’attention, sans effacer les clés et valeurs à réutiliser. Mesure le pic en distinguant poids, cache, réserves et tampons. Réduis le lot, limite le contexte, compresse le cache ou répartis les données.',
      ],
    ],
    lessons: [
      {
        title: 'Du token au vecteur de contexte',
        lead: '« Il dépose un chèque à la banque. » « Elle travaille dans une banque de graines. » Si le découpage donne le même token pour « banque », à quel moment son sens peut-il changer ?',
        sections: [
          [
            'Un numéro permet de retrouver une ligne',
            'Le logiciel de découpage attribue à chaque token un identifiant. Imaginons que « banque » porte le numéro 17. Le modèle consulte la ligne 17 d’une table de nombres appris. Cette ligne, appelée **embedding**, donne le vecteur de départ. Le numéro 18 pourrait désigner une virgule. La proximité des numéros ne dit rien du sens.',
            'Si le vocabulaire contient V entrées et que chaque ligne possède d coordonnées, la table contient V × d nombres. Pour un texte de T tokens, on rassemble T lignes dans un tableau de forme T × d. Quand un identifiant revient, on lit la même ligne. Les deux occurrences disposent ensuite de deux emplacements distincts.',
          ],
          [
            'Une couche transforme chaque ligne',
            'Le Transformer que tu vas suivre est un décodeur causal. Il devine la suite à partir des tokens déjà disponibles. Chaque couche comprend deux opérations. L’attention apporte à une position des informations sur les positions autorisées. Un petit réseau applique ensuite la même transformation à chaque ligne, indépendamment de ses voisines.',
            'À la position de « banque », le premier texte donne déjà accès à « chèque ». Dans le second, « graines » se trouve encore dans le futur. Le modèle pourra associer les deux mots à la position de « graines ». Cette distinction compte quand tu cherches dans quelle ligne se trouve une information.',
          ],
          [
            'Garder une trace de l’entrée',
            'Dans une architecture de type LLaMA, chaque opération reçoit une version normalisée de la ligne. **RMSNorm** divise chaque coordonnée par la racine de la moyenne des carrés, avec une petite constante sous la racine pour éviter la division par zéro. Un coefficient appris par coordonnée ajuste ensuite le résultat. Cela aide à stabiliser l’échelle des valeurs reçues par les calculs.',
            'La sortie de l’opération s’ajoute à la ligne d’origine. Cette addition est la **connexion résiduelle**. Écris y = x + attention(norm(x)), puis z = y + réseau(norm(y)). Le chemin direct laisse passer x, même si la correction vaut zéro. La largeur de sortie doit donc correspondre à celle de l’entrée.',
          ],
          [
            'Revenir au vocabulaire',
            'Après la dernière couche et une normalisation finale, la dernière ligne sert à calculer un score par token possible. On appelle ces scores des **logits**. Une fonction appelée softmax transforme les scores en probabilités. Le logiciel choisit alors un token, par exemple par tirage selon ces probabilités.',
          ],
        ],
        example: [
          'Suivre une ligne sur du papier',
          'Pars de x = [3, 4]. Ignore la petite constante et fixe les coefficients à 1. La moyenne des carrés vaut (9 + 16) ÷ 2 = 12,5. Sa racine vaut environ 3,536. La branche de calcul reçoit donc environ 0,849 pour la première coordonnée et 1,131 pour la seconde.',
          'Supposons que cette branche renvoie la correction [−1, 2]. L’addition résiduelle donne [3 − 1, 4 + 2] = [2, 6]. Le modèle garde ici la ligne d’origine pour l’addition.',
        ],
        trap: 'Les nombres de la table sont des paramètres partagés. Les lignes intermédiaires calculées pour ton texte sont des activations. Deux textes de longueur différente changent le volume des activations même si le modèle garde exactement les mêmes paramètres.',
        lab: {
          title: 'Peser la table et le texte',
          task: 'Prévois quelle mémoire doublera si tu passes de 512 à 1 024 tokens, puis si tu doubles le vocabulaire de 32 à 64 milliers d’entrées. Garde 1 024 coordonnées par ligne.',
          controls: [
            ['Longueur', 'tokens', 128, 4096, 128, 512],
            ['Vocabulaire', 'milliers', 8, 128, 8, 32],
            ['Largeur', 'coord.', 256, 4096, 256, 1024],
          ],
          calc: (t, v, d) => [(t * d * 2) / 1e6, (v * 1000 * d * 2) / 1e6, t * d],
          metrics: [
            ['Lignes du texte', 'Mo'],
            ['Table entière', 'Mo'],
            ['Valeurs du texte', 'nombres'],
          ],
          explain: (t, v, d) =>
            'Le texte rassemble ' +
            t +
            ' lignes de ' +
            d +
            ' nombres BF16. La table garde ses ' +
            (v * 1000).toLocaleString('fr-FR') +
            ' lignes. Chaque nombre occupe deux octets. On compte une seule copie des lignes du texte, avant les autres couches.',
          answer:
            'Le texte passe de 1,048576 à 2,097152 Mo. La table reste à 65,536 Mo tant que le vocabulaire reste fixe. À 64 000 entrées, elle passe à 131,072 Mo sans changer le coût des 1 024 positions.',
        },
        quiz: [
          [
            'Une table contient 12 000 entrées de 256 nombres FP8. Quelle est sa taille en Mo décimaux, hors métadonnées ?',
            3.072,
            'Mo',
            'Un nombre FP8 occupe un octet.',
            '12 000 × 256 × 1 ÷ 1 000 000 = 3,072 Mo.',
          ],
          [
            'Une ligne vaut [5, 7]. L’attention ajoute [−2, 4], puis le réseau ajoute [1, −3]. Que vaut la seconde coordonnée finale ?',
            8,
            '',
            'L’addition agit coordonnée par coordonnée.',
            'La seconde coordonnée passe de 7 à 11, puis de 11 à 8.',
          ],
        ],
        recall: [
          'Pourquoi un même token peut-il finir avec deux vecteurs différents ?',
          'La table donne la même ligne de départ. Les positions et les contextes accessibles changent les corrections que les couches lui ajoutent.',
        ],
        terms: [
          ['Embedding', 'Vecteur appris que le modèle retrouve à partir de l’identifiant d’un token.'],
          ['Activation', 'Valeur intermédiaire calculée pour une entrée précise.'],
          ['Connexion résiduelle', 'Addition de l’entrée d’une branche à sa sortie.'],
          ['RMSNorm', 'Normalisation fondée sur la racine de la moyenne des carrés.'],
          ['Logit', 'Score produit avant la conversion en probabilité.'],
        ],
        refs: [
          ['Touvron et al. · Architecture de LLaMA', 'https://arxiv.org/abs/2302.13971'],
          ['Zhang et Sennrich · RMSNorm', 'https://arxiv.org/abs/1910.07467'],
        ],
      },
      {
        title: 'Comment l’attention choisit ses sources',
        lead: 'Dans « Léo appelle Inès car il… », combien d’information une position peut-elle récupérer auprès de « Léo » ? Reproduis le calcul d’une tête d’attention avec deux réponses possibles.',
        sections: [
          [
            'Fabriquer trois vecteurs à partir de chaque ligne',
            'Une **tête** est une branche de calcul qui combine les positions du texte. Chaque ligne entre dans trois multiplications par des matrices apprises. La première produit une requête Q, ce que la position cherche. La seconde produit une clé K, ce que les autres positions comparent à leur requête. La troisième produit une valeur V, le contenu transmis.',
            'Imagine une recherche dans deux fiches. La requête se compare aux titres des fiches pour décider de leur poids. Le texte des fiches sert ensuite au mélange. Dans le modèle, ces titres et ces textes sont des vecteurs. Plusieurs têtes peuvent tirer des informations différentes du même passage.',
          ],
          [
            'Calculer les scores et respecter l’ordre',
            'Pour une position i et une source j, calcule le produit scalaire de Qᵢ et Kⱼ. Divise par √d, où d est leur nombre de coordonnées. Cette échelle limite la dispersion des scores quand les vecteurs sont larges. Le **masque causal** exclut j si j est supérieur à i. Une position peut généralement consulter sa propre clé.',
            'Avec **RoPE**, le modèle fait tourner des paires de coordonnées dans Q et K avant leur comparaison. Pour une paire donnée, leur angle de rotation dépend de leur position. Si tu tournes les deux vecteurs du même angle, leur produit scalaire reste identique. C’est donc l’écart entre les rotations qui porte la position relative. Le masque décide toujours quelles positions restent accessibles.',
          ],
          [
            'Convertir les scores en parts',
            'Pour chaque score s autorisé, calcule exp(s), un nombre positif qui vaut 1 pour s = 0 et environ 2,718 pour s = 1. Divise chaque résultat par la somme des résultats. Cette fonction, **softmax**, donne des parts dont la somme vaut 1. Un écart constant ajouté à tous les scores laisse les parts identiques.',
            'Chaque tête multiplie chaque valeur V par sa part, puis additionne les résultats. Le modèle place les sorties des têtes côte à côte. La projection de sortie O, une autre matrice apprise, les mélange pour revenir à la largeur de la ligne avant l’addition résiduelle.',
          ],
        ],
        example: [
          'Deux sources, une coordonnée',
          'Pour « il », suppose que Léo obtient le score 1 et Inès le score 0 après division. Les parts valent 2,718 ÷ (2,718 + 1) et 1 ÷ (2,718 + 1), soit environ 73,1 % et 26,9 %.',
          'Si la valeur de Léo vaut 10 et celle d’Inès 2, la sortie vaut environ 0,731 × 10 + 0,269 × 2 = 7,85. Le mot suivant est futur : le masque l’exclut avant le calcul des parts. Si le masque cachait aussi Léo, la sortie vaudrait 2.',
        ],
        trap: 'Une grande part d’attention ne prouve pas qu’un mot explique la réponse finale. Il faut aussi considérer la valeur qu’il transmet, la projection de sortie, les autres têtes et toutes les couches suivantes.',
        lab: {
          title: 'Mélanger deux souvenirs',
          task: 'Les valeurs valent 2 et 10. Prédis la sortie pour deux scores égaux. Monte le second à 2, puis ajoute 3 aux deux scores. Qu’est-ce qui reste invariant ?',
          controls: [
            ['Score B', '', -5, 5, 0.5, 0],
            ['Score A', '', -5, 5, 0.5, 0],
            ['Valeur B', '', 0, 20, 1, 10],
          ],
          calc: (b, a, v) => {
            const p = 1 / (1 + Math.exp(a - b))
            return [2 * (1 - p) + v * p, 100 * p, 100 * (1 - p)]
          },
          metrics: [
            ['Mélange', ''],
            ['Part B', '%'],
            ['Part A', '%'],
          ],
          explain: (b, a, v) =>
            'B reçoit ' +
            (100 / (1 + Math.exp(a - b))).toLocaleString('fr-FR', { maximumFractionDigits: 2 }) +
            ' % de la somme. Multiplie cette part par ' +
            v +
            ' et la part complémentaire par 2. L’écart de score B − A vaut ' +
            (b - a).toLocaleString('fr-FR') +
            '.',
          answer:
            'Scores égaux, parts égales, sortie 6. Avec A = 0 et B = 2, la sortie atteint environ 9,046. A = 3 et B = 5 donnent le même résultat. Le facteur exp(3) se simplifie dans la division.',
        },
        quiz: [
          [
            'Une requête et une clé ont 16 coordonnées. Leur produit scalaire vaut 20. Quel est le score après mise à l’échelle ?',
            5,
            '',
            'Divise par la racine de 16.',
            'La racine de 16 vaut 4. Le score est 20 ÷ 4 = 5.',
          ],
          [
            'Trois positions ont le même score. Le masque interdit la dernière. Les valeurs sont 4, 12 et 90. Quelle est la sortie de la tête ?',
            8,
            '',
            'Normalise uniquement sur les positions accessibles.',
            'Les deux premières ont une part de 50 % chacune. Leur moyenne vaut 8.',
          ],
        ],
        recall: [
          'Quel est le rôle de K et celui de V ?',
          'K sert à calculer la part d’une source en fonction de Q. V est le contenu que cette part pondère.',
        ],
        terms: [
          ['Tête d’attention', 'Branche qui pondère les informations des positions accessibles.'],
          ['Q, K, V', 'Requête, clé et valeur. Q et K règlent le poids de chaque V.'],
          ['Softmax', 'Fonction qui convertit les scores en parts positives de somme 1.'],
          ['RoPE', 'Encodage de la position par rotation de coordonnées des requêtes et clés.'],
          ['Masque causal', 'Règle qui empêche chaque position de lire les suivantes.'],
        ],
        refs: [
          ['Vaswani et al. · Attention et masque causal', 'https://arxiv.org/abs/1706.03762'],
          ['Su et al. · RoFormer et RoPE', 'https://arxiv.org/abs/2104.09864'],
        ],
      },
      {
        title: 'Compter les opérations d’une couche',
        lead: 'Le même modèle lit deux textes, l’un deux fois plus long que l’autre. Une partie des calculs double. Une autre partie est presque multipliée par quatre. Où se cache la différence ?',
        sections: [
          [
            'Transformer une ligne avec une porte',
            'Après l’attention vient un réseau appliqué séparément à chaque position. Une version courante appelée **SwiGLU** envoie la même ligne de largeur d vers deux matrices de forme d × f. Elles produisent chacune f nombres. Une branche propose du contenu, l’autre règle ce qui passe. Pour les calculs suivants, df veut dire d × f et LdT veut dire L × d × T.',
            'Sur la branche de contrôle, chaque nombre x passe dans SiLU(x) = x ÷ (1 + exp(−x)). Cette fonction courbe la relation entre entrée et sortie. Le modèle multiplie les deux branches coordonnée par coordonnée. Une troisième matrice de forme f × d ramène le résultat à la largeur initiale. Les trois matrices totalisent donc 3df paramètres, hors biais.',
          ],
          [
            'Retrouver le facteur deux',
            'Pour une ligne, l’application d’une matrice de poids utilise chaque poids dans une multiplication suivie d’une accumulation. Selon notre convention, cela représente deux opérations flottantes, ou FLOP. Pour N poids de matrices denses effectivement utilisés, compte **environ 2N FLOP par token**. Les projections de l’attention Q, K, V et O figurent déjà dans N.',
            'Cette approximation ignore les fonctions comme SiLU, la normalisation et les biais. Une table consultée par indice ne multiplie pas toute sa capacité. Un modèle à experts peut aussi sélectionner une fraction des matrices. Demande toujours quels poids interviennent réellement dans chaque calcul.',
          ],
          [
            'Compter les paires sans compter deux fois les projections',
            'La comparaison de Q et K utilise deux vecteurs calculés pour le texte. Elle ne sollicite aucun nouveau poids appris. Pour une tête de largeur h, un couple de positions coûte environ 2h FLOP pour le score et 2h pour pondérer et accumuler V. Si la largeur cumulée des têtes de requêtes vaut d, cela fait environ 4d FLOP par couple et par couche.',
            'Sur T positions, le masque causal garde 1 + 2 + … + T = T(T + 1) ÷ 2 couples. Pour L couches identiques, leur coût utile atteint environ **2LdT(T + 1)**. Une implémentation qui calcule aussi le triangle interdit peut dépenser davantage. Ces chiffres excluent le softmax.',
          ],
        ],
        example: [
          'Une couche que tu peux dessiner',
          'Prends d = 8 et f = 16. Les trois matrices SwiGLU contiennent 384 poids. Ajoute quatre projections carrées de 8 × 8, soit 256 poids. La couche simplifiée emploie 640 poids. Pour T = 10, ses matrices coûtent environ 12 800 FLOP.',
          'Le triangle contient 55 couples. Les comparaisons et les mélanges ajoutent 4 × 8 × 55 = 1 760 FLOP. Pour T = 20, le coût des matrices double : 25 600 FLOP. Les dix nouveaux tokens ajoutent 100 couples avec les dix premiers et 55 entre eux. On passe à 210 couples et à 6 720 FLOP, presque quatre fois plus.',
        ],
        trap: 'Le coût quadratique décrit la lecture d’une séquence entière. Si tu ajoutes une seule position et conserves les anciennes clés et valeurs, tu ajoutes une ligne au triangle. Son coût de comparaison croît avec la longueur déjà lue.',
        lab: {
          title: 'Chercher le croisement des coûts',
          task: 'Pour 7 milliards de poids, 32 couches et une largeur de 4 096, prédis la part dominante à 4 096 puis à 65 536 tokens. Trouve le premier cran où les couples coûtent plus que les matrices.',
          controls: [
            ['Longueur', 'tokens', 1024, 131072, 1024, 4096],
            ['Poids actifs', 'milliards', 1, 16, 1, 7],
          ],
          calc: (t, n) => [
            (100 * 32 * 4096 * (t + 1)) / (n * 1e9 + 32 * 4096 * (t + 1)),
            (2 * 32 * 4096 * t * (t + 1)) / 1e12,
            (2 * n * t) / 1000,
          ],
          metrics: [
            ['Part des couples', '%'],
            ['Couples', 'TFLOP'],
            ['Matrices', 'TFLOP'],
          ],
          explain: (t, n) =>
            'Pour ' +
            t.toLocaleString('fr-FR') +
            ' positions, le triangle compte ' +
            ((t * (t + 1)) / 2).toLocaleString('fr-FR') +
            ' couples par couche. Compare 32 × 4 096 × (T + 1) à ' +
            n +
            ' milliards après avoir divisé les deux coûts par 2T. Un TFLOP représente mille milliards d’opérations.',
          answer:
            'Les couples pèsent environ 7,1 % à 4 096 tokens et 55,1 % à 65 536. Ils dominent quand T + 1 dépasse 7 000 000 000 ÷ (32 × 4 096), soit environ 53 406. Le premier cran supérieur est 54 272 tokens.',
        },
        quiz: [
          [
            'Une branche SwiGLU a une largeur d’entrée de 32 et une largeur interne de 64. Combien de poids dans les trois matrices ?',
            6144,
            'poids',
            'Compte deux projections vers 64 puis une vers 32.',
            '3 × 32 × 64 = 6 144.',
          ],
          [
            'Combien de couples utiles pour une attention causale sur 100 tokens, en comptant la diagonale, par tête et par couche ?',
            5050,
            'couples',
            'Additionne de 1 à 100.',
            '100 × 101 ÷ 2 = 5 050.',
          ],
          [
            'Un modèle applique 3 milliards de poids denses à 500 tokens. Combien de TFLOP pour les matrices seules ?',
            3,
            'TFLOP',
            'Divise les FLOP par mille milliards.',
            '2 × 3 milliards × 500 = 3 000 milliards de FLOP.',
          ],
        ],
        recall: [
          'Pourquoi 2N sous-estime-t-il le coût d’un long texte ?',
          'Il couvre surtout les produits avec les poids. Les produits entre requêtes, clés et valeurs dépendent aussi du nombre de couples de positions.',
        ],
        terms: [
          ['SwiGLU', 'Réseau où une branche passée dans SiLU module une autre branche par multiplication.'],
          ['Paramètre actif', 'Poids que le calcul mobilise pour le token considéré.'],
          ['Coût quadratique', 'Coût dont le terme dominant varie comme le carré de la longueur.'],
        ],
        refs: [
          ['Shazeer · Variantes de GLU', 'https://arxiv.org/abs/2002.05202'],
          [
            'JAX Scaling Book · Comptabilité du Transformer',
            'https://jax-ml.github.io/scaling-book/transformers/',
          ],
        ],
      },
      {
        title: 'Lire la demande, puis écrire la réponse',
        lead: 'Tu colles un rapport et demandes une réponse de trois mots. Pourquoi le serveur attend-il avant d’afficher le début, puis écrit-il par petites étapes ?',
        sections: [
          [
            'La première passe utilise le texte déjà disponible',
            'Le **prefill** traite les tokens de la demande. Dans une couche, les positions connues peuvent fournir ensemble leurs requêtes, clés et valeurs. Le masque impose à chaque position de respecter l’ordre du texte. Le GPU peut donc calculer beaucoup de positions en parallèle tout en respectant la causalité.',
            'La dernière position fournit les scores qui permettent de choisir le premier token de réponse. Si celui-ci vaut « Oui », le modèle le reçoit ensuite comme nouvelle entrée pour prédire la suite. Ce calcul successif est le **decode**. Le prochain token dépend du choix précédent, même si les opérations internes utilisent des milliers de voies parallèles.',
          ],
          [
            'Conserver les résultats qui restent valides',
            'Reprends le triangle causal. Ajouter « Oui » ajoute une ligne. Les anciennes lignes ne peuvent pas voir « Oui » et leurs résultats restent identiques pour le même préfixe. On conserve donc les clés et les valeurs de chaque couche dans le **cache KV**. La nouvelle requête consulte ces clés et mélange les valeurs associées.',
            'Les anciennes requêtes ont déjà servi à produire les anciennes lignes. Les futures positions fabriquent chacune leur requête. Le cache économise ainsi le recalcul des projections passées. Il faut toujours lire les clés et les valeurs utiles pour chaque nouvelle position.',
          ],
          [
            'Compter les octets vivants',
            'Note B le nombre de conversations, T leur longueur commune en tokens stockés, L le nombre de couches, H le nombre de têtes de clés et valeurs, d leur largeur et s les octets par nombre. Pour des têtes de clé et valeur de même largeur, le cache classique occupe **2 × B × T × L × H × d × s octets**. Le 2 compte séparément K et V.',
            'Avec des longueurs différentes, remplace B × T par la somme des longueurs réellement conservées. Ce calcul suppose des séquences indépendantes, une attention complète et un stockage compact. Il faut ajouter les espaces réservés et les métadonnées pour retrouver l’allocation réelle.',
          ],
          [
            'Relier le calcul au GPU',
            'Le prefill lit les poids une fois et les réutilise pour beaucoup de positions, ce qui peut saturer le calcul. En decode, une conversation ne calcule qu’une position par étape, mais le GPU relit tous les poids. Le temps de lecture des poids et du cache peut dominer. Pour trancher, mesure séparément le délai initial et le temps entre deux tokens, puis varie la longueur et le nombre de conversations.',
          ],
        ],
        example: [
          'Trois tokens en entrée et deux en sortie',
          'La demande « Un café ? » compte trois tokens. Le prefill les traite ensemble et propose le quatrième, « Oui ». Le cache contient alors trois positions. La première étape de decode traite « Oui » et propose le cinquième, « merci ». Il y a maintenant quatre positions en cache. Si la génération s’arrête là, la position de « merci » n’a pas besoin d’être calculée.',
          'Un petit modèle à 2 couches, 4 têtes KV de largeur 8 en BF16, stocke 2 × 2 × 4 × 8 × 2 = 256 octets par position. Pour quatre positions, cela donne 1 024 octets.',
        ],
        trap: 'Ne compte pas le premier token généré deux fois. Le prefill fournit déjà les scores pour le choisir. Un serveur peut néanmoins réserver des emplacements à l’avance et certains protocoles maintiennent le cache à jour après la génération.',
        lab: {
          title: 'Dimensionner un cache de conversation',
          task: 'Avec 80 couches, 8 têtes KV de largeur 128 et un cache BF16, estime la mémoire pour une conversation de 4 096 tokens. Passe ensuite à 32 conversations. Ajoute les 70 Go de poids et compare à 80 Go.',
          controls: [
            ['Historique', 'tokens', 256, 32768, 256, 4096],
            ['Conversations', '', 1, 64, 1, 1],
            ['Octets par nombre', 'o', 1, 2, 1, 2],
          ],
          calc: (t, b, s) => [
            (2 * b * t * 80 * 8 * 128 * s) / 1e9,
            70 + (2 * b * t * 80 * 8 * 128 * s) / 1e9,
            (2 * b * 80 * 8 * 128 * s) / 1e6,
          ],
          metrics: [
            ['Cache KV', 'Go'],
            ['Cache et poids', 'Go'],
            ['Ajout par pas', 'Mo'],
          ],
          explain: (t, b, s) =>
            'Chaque token stocké ajoute ' +
            (2 * 80 * 8 * 128 * s).toLocaleString('fr-FR') +
            ' octets dans sa conversation. Ici, ' +
            (t * b).toLocaleString('fr-FR') +
            ' positions sont en mémoire. ' +
            (2 * b * t * 80 * 8 * 128 * s > 10e9
              ? 'Le cache seul dépasse les 10 Go disponibles.'
              : 'Le cache brut respecte les 10 Go disponibles. Il reste à vérifier les allocations temporaires.'),
          answer:
            'Une séquence demande 1,342 Go. À 32, le cache atteint 42,950 Go, soit environ 112,95 Go avec les poids. Sur 80 Go, les poids seuls ne permettent donc pas de conclure.',
        },
        quiz: [
          [
            'Une demande de 120 tokens produit 8 tokens par génération standard, sans étape finale de mise à jour. Combien de passes de decode après le prefill ?',
            7,
            'passes',
            'Une des huit prédictions est déjà disponible.',
            'Le prefill fournit le premier token, puis sept passes fournissent les sept autres.',
          ],
          [
            'Un modèle à 10 couches utilise 2 têtes KV de largeur 50 en BF16. Deux conversations de 300 et 700 positions partagent les poids. Taille totale du cache compact en Mo décimaux ?',
            4,
            'Mo',
            'Additionne les longueurs. Compte les clés et les valeurs.',
            '2 × (300 + 700) × 10 × 2 × 50 × 2 = 4 000 000 octets.',
          ],
        ],
        recall: [
          'Pourquoi le cache conserve-t-il K et V et laisse-t-il tomber Q ?',
          'La future position apporte sa propre requête. Elle compare cette requête aux clés passées, puis lit les valeurs passées. Les anciennes requêtes ont fini leur travail.',
        ],
        terms: [
          ['Prefill', 'Traitement du texte connu qui produit le cache initial et permet la première prédiction.'],
          ['Decode', 'Étapes successives de génération à partir des tokens déjà choisis.'],
          ['Cache KV', 'Clés et valeurs conservées dans chaque couche pour les futures positions.'],
        ],
        refs: [
          ['JAX Scaling Book · Génération et cache KV', 'https://jax-ml.github.io/scaling-book/inference/'],
          ['Vaswani et al. · Décodeur causal', 'https://arxiv.org/abs/1706.03762'],
        ],
      },
      {
        title: 'Réduire le cache sans perdre le fil',
        lead: 'Le serveur manque de mémoire quand les conversations s’allongent. Peux-tu conserver les mêmes requêtes d’attention tout en réduisant le nombre de clés et de valeurs stockées ?',
        sections: [
          [
            'Partager des têtes',
            'Avec l’attention multi-tête classique, **MHA**, chaque tête de requête possède sa propre paire de projections K et V. Un modèle à 32 têtes de requête utilise donc 32 têtes KV. En attention par groupes, **GQA**, plusieurs têtes de requête partagent une même tête KV. Si 4 requêtes se partagent chaque paire, 8 têtes KV suffisent.',
            'Avec **MQA**, toutes les requêtes utilisent une unique tête KV. Les scores peuvent rester différents entre requêtes, puisque chacune possède son propre Q. Les têtes partagent en revanche les mêmes sources de contenu. Cette contrainte peut changer la qualité. Le partage doit être prévu par les poids ou appris lors d’une adaptation.',
          ],
          [
            'Compresser ensemble les clés et les valeurs',
            'L’attention latente multi-tête, **MLA**, utilise un vecteur plus court qui contient des informations communes à K et V. Une transformation apprise permet de les exploiter pour les différentes têtes. Une implémentation peut réorganiser les multiplications pour éviter de matérialiser toutes les clés et valeurs en mémoire.',
            'Dans la formulation de DeepSeek-V2, une partie dédiée à la position reste également en cache. Si le vecteur commun a r coordonnées et la clé de position p coordonnées, compte (r + p) × s octets par couche et par position. Avec r = 512, p = 64 et 2 octets par nombre, cela fait 1 152 octets. Le vecteur commun contient déjà les informations des deux branches.',
          ],
          [
            'Réduire les bits par valeur',
            'La quantification du cache représente les activations K et V avec moins de bits. Une difficulté vient des **valeurs extrêmes**. Si une composante atteint 100 et les autres restent entre 0 et 1, un codage uniforme sur 16 niveaux entre 0 et 100 espace les niveaux de 6,67. Les petites différences disparaissent : les nombres 0,2 ; 0,4 et 0,8 deviennent tous 0.',
            'Une solution consiste à utiliser des échelles séparées pour des groupes de valeurs. Entre 0 et 1, les 16 niveaux ne sont plus espacés que de 0,067. KIVI propose des groupes organisés par coordonnée pour les clés et par token pour les valeurs. Les échelles, les zones gardées à haute précision et le coût de conversion comptent dans le bilan. Évalue aussi les réponses sur de longs textes.',
          ],
          [
            'Changer la manière de mémoriser',
            'Certaines attentions linéaires remplacent le softmax standard par une autre règle qui permet de mettre à jour une somme de caractéristiques. Un modèle à espace d’états, ou **SSM**, actualise un état interne à chaque token. Dans les variantes à état de taille fixe, la mémoire récurrente ne grandit plus avec l’historique. Il faut tester ce que ce résumé permet de retrouver.',
          ],
        ],
        example: [
          'Séparer les deux leviers',
          'Pour une couche et un token, 32 têtes KV de largeur 128 en BF16 occupent 2 × 32 × 128 × 2 = 16 384 octets. Passer à 8 têtes KV ramène le total à 4 096 octets.',
          'Avec 8 têtes et un octet par nombre, il reste 2 048 octets bruts. Le volume est divisé par huit. Le gain de temps dépend aussi du coût des lectures et des conversions.',
        ],
        trap: 'Un modèle FP8 pour les poids peut garder son cache en BF16. Vérifie séparément la précision des paramètres et celle des activations du cache.',
        lab: {
          title: 'Comparer les stratégies de partage',
          task: 'Pour 32 têtes de requête, compare les groupes de 1, 4 et 32 requêtes par tête KV. Compare ensuite le groupe de 4 en 8 bits au groupe de 8 en 16 bits. Les caches bruts sont-ils différents ?',
          controls: [
            ['Exposant g du groupe 2ᵍ', '', 0, 5, 1, 0],
            ['Bits par nombre', 'bits', 8, 16, 8, 16],
          ],
          calc: (g, s) => [(2 * (32 / 2 ** g) * 128 * s) / 8, 32 / 2 ** g, (2 ** g * 16) / s],
          metrics: [
            ['Cache par couche et token', 'o'],
            ['Têtes KV', ''],
            ['Réduction face à MHA BF16', '×'],
          ],
          explain: (g, s) =>
            'Un groupe de 2 puissance ' +
            g +
            ' contient ' +
            2 ** g +
            ' requête(s). Les ' +
            32 / 2 ** g +
            ' têtes KV de largeur 128 utilisent ' +
            s +
            ' bits par nombre. Le calcul exclut les échelles de quantification.',
          answer:
            'Choisis g = 0, 2 puis 5 pour obtenir 16 384, 4 096 puis 512 octets en 16 bits. Avec g = 2 en 8 bits ou g = 3 en 16 bits, on obtient 2 048 octets. Le premier choix garde deux fois plus de têtes avec une précision réduite.',
        },
        quiz: [
          [
            '48 têtes de requête partagent 6 têtes KV. Combien de requêtes par groupe uniforme ?',
            8,
            'requêtes',
            'Divise les têtes Q par les têtes KV.',
            '48 ÷ 6 = 8.',
          ],
          [
            'Une variante MLA stocke un vecteur commun de 256 nombres et une clé positionnelle de 32 nombres en BF16. Combien d’octets par token pour 20 couches ?',
            11520,
            'octets',
            'Compte une fois chaque vecteur.',
            '(256 + 32) × 2 × 20 = 11 520 octets.',
          ],
        ],
        recall: [
          'Quelle dimension du cache modifient GQA, MLA et la quantification ?',
          'GQA réduit le nombre de têtes KV. MLA change la représentation stockée. La quantification réduit les bits par valeur et ajoute souvent des paramètres de conversion.',
        ],
        terms: [
          ['GQA', 'Attention par groupes de requêtes qui partagent une même tête de clés et valeurs.'],
          ['MQA', 'Attention dont toutes les requêtes partagent une seule tête KV.'],
          ['MLA', 'Attention qui conserve une représentation compacte commune aux clés et valeurs.'],
          ['SSM', 'Modèle à espace d’états qui met à jour une mémoire interne au fil des entrées.'],
        ],
        refs: [
          ['Ainslie et al. · GQA', 'https://arxiv.org/abs/2305.13245'],
          ['DeepSeek-V2 · Attention latente', 'https://arxiv.org/abs/2405.04434'],
          ['Liu et al. · Quantification KIVI', 'https://arxiv.org/abs/2402.02750'],
        ],
      },
    ],
  },
  {
    title: 'L’entraînement',
    intro:
      'Fais apprendre un poids à la main, puis chiffre les calculs et la mémoire d’un entraînement. Explore comment un GPU peut gagner du temps en refaisant du travail.',
    caseTitle: 'Débloquer un entraînement qui sature',
    brief:
      'Ton modèle dense de 3 milliards de paramètres doit lire 60 milliards de tokens. Tu disposes de 80 Go décimaux sur un GPU fictif. Le système garde poids et gradients en 16 bits, copie principale et deux historiques AdamW en 32 bits. Au pic, compte aussi 35 Go d’activations et 4 Go d’autres allocations.',
    steps: [
      [
        'Trouve le dépassement de mémoire. Quelle réduction minimale d’activations faut-il viser sans changer les autres postes ?',
        'Fais cinq colonnes pour les états associés aux paramètres. Ajoute ensuite les activations et les autres allocations.',
        'Les états coûtent (2 + 2 + 4 + 4 + 4) × 3 milliards = 48 Go. Le pic atteint 48 + 35 + 4 = 87 Go. Il manque 7 Go, soit 20 % des activations. Cette réduction minimale laisserait zéro marge.',
      ],
      [
        'Le recalcul ramène les activations au pic à 18 Go. Si tu refais l’équivalent d’une passe avant, combien de calcul supplémentaire prévois-tu sur tout le corpus ?',
        'Compare 6ND et 8ND, en ignorant l’attention quadratique et le coût de mise à jour.',
        'Le nouveau pic vaut 48 + 18 + 4 = 70 Go. Les calculs passent de 1,08 × 10²¹ à 1,44 × 10²¹ FLOP. La différence est de 3,6 × 10²⁰ FLOP, soit un tiers de plus. Le temps dépend aussi des transferts.',
      ],
      [
        'Une deuxième équipe propose de remplacer l’attention classique par FlashAttention. Définis un test qui tranche entre cette option, le recalcul et leur combinaison.',
        'Quel poste mémoire peut changer ? Quelles mesures de qualité, de mémoire et de vitesse faut-il comparer ?',
        'Garde les mêmes poids initiaux, données, précision, matériel, taille de lot et longueur. Compare les quatre configurations avec et sans chaque optimisation. Vérifie les sorties et gradients à une tolérance adaptée à la précision. Après échauffement, mesure les pics de mémoire et les tokens traités par seconde sur plusieurs pas synchronisés. Le gain sur les tableaux d’attention peut recouper celui du recalcul. Mesure leur effet conjoint.',
      ],
    ],
    lessons: [
      {
        title: 'Comment un poids apprend',
        lead: 'Un modèle attribue 10 % de probabilité au token réellement observé. Comment remonter de cette erreur à une modification précise des poids ?',
        sections: [
          [
            'Construire une cible',
            'Prends la suite « le chat dort », découpée ici en trois tokens. La ligne de « le » doit prédire « chat », celle de « chat » doit prédire « dort ». Les cibles sont décalées d’une position. Le masque causal permet de calculer les deux prédictions ensemble sans montrer à une ligne sa propre réponse.',
            'Pour chaque cible, on mesure la **perte**, un nombre qui augmente quand la prédiction se dégrade. En modélisation du langage, on utilise souvent la valeur −ln(p), où p est la probabilité donnée au token observé et ln le logarithme naturel. Cette fonction vérifie ln(exp(x)) = x. Quand p vaut 1, la perte vaut 0. Quand p passe de 0,1 à 0,01, elle passe de 2,30 à 4,61. On moyenne les pertes sur les cibles valides.',
          ],
          [
            'Chercher une direction de correction',
            'Pour comprendre la mécanique, remplace provisoirement la prédiction de mots par un seul nombre. Un poids w multiplie une entrée x et donne la prédiction y = wx. On vise une cible c. On mesure l’écart y − c, puis on choisit une perte simple E = (y − c)² ÷ 2. Calcule E pour tous les poids possibles : tu dessines une vallée. Au fond, la prédiction atteint la cible et la perte vaut zéro.',
            'La **dérivée** mesure la pente de la vallée à l’endroit où tu te trouves. Si elle vaut 3, augmenter le poids de 0,001 augmente la perte d’environ 0,003. Si elle est négative, la perte diminue quand le poids augmente : il faut donc augmenter le poids. L’ensemble des pentes pour tous les poids s’appelle le **gradient**.',
          ],
          [
            'Revenir le long du calcul',
            'La passe avant, ou forward, calcule y puis E. Pour la passe arrière, ou backward, pars de E. Sa pente par rapport à y vaut y − c. La pente de y par rapport à w vaut x. Multiplie les deux sensibilités pour obtenir (y − c) × x. Cette règle de chaîne permet de traverser les couches en sens inverse.',
            'La rétropropagation applique cette règle dans tout le réseau. Si un poids influence plusieurs sorties, on additionne les contributions. Un algorithme appelé **optimiseur** décide ensuite de la mise à jour. Le plus simple soustrait au poids la pente multipliée par un petit nombre positif, le taux d’apprentissage.',
          ],
        ],
        example: [
          'Effectuer une mise à jour',
          'Prends x = 2, c = 6 et w = 1. La prédiction vaut 2. L’écart vaut −4, la perte vaut 8 et la pente vaut −4 × 2 = −8.',
          'Avec un taux de 0,1, le nouveau poids vaut 1 − 0,1 × (−8) = 1,8. La prédiction passe à 3,6 et la perte à 2,88. Une deuxième passe utiliserait cette nouvelle valeur du poids.',
        ],
        trap: 'La perte sur les exemples déjà vus peut baisser alors que les prédictions sur de nouveaux textes se dégradent. Réserve des données de validation, séparées de l’entraînement, et mesure les deux courbes.',
        lab: {
          title: 'Faire un pas trop grand',
          task: 'Avec x = 2, c = 6 et w = 1, prédis le taux qui atteint exactement la cible en un pas. Essaie ensuite 0,5 puis 0,75. Qu’arrive-t-il à la perte ?',
          controls: [
            ['Taux', '', 0, 1, 0.025, 0.1],
            ['Poids initial', '', 0, 5, 0.25, 1],
          ],
          calc: (a, w) => {
            const g = (2 * w - 6) * 2
            const n = w - a * g
            return [(2 * n - 6) ** 2 / 2, (2 * w - 6) ** 2 / 2, g, n]
          },
          metrics: [
            ['Perte après', ''],
            ['Perte avant', ''],
            ['Gradient', ''],
            ['Nouveau poids', ''],
          ],
          explain: (a, w) =>
            'La pente vaut (2 × ' +
            w.toLocaleString('fr-FR') +
            ' − 6) × 2 = ' +
            ((2 * w - 6) * 2).toLocaleString('fr-FR') +
            '. Le poids varie de ' +
            (-a * (2 * w - 6) * 2).toLocaleString('fr-FR') +
            '. La cible est atteinte pour w = 3.',
          answer:
            'À 0,25, le poids passe de 1 à 3 et la perte tombe à zéro. À 0,5, il passe à 5 et la perte reste à 8. À 0,75, il passe à 7 et la perte grimpe à 32. Le gradient donnait la bonne direction locale.',
        },
        quiz: [
          [
            'Pour y = wx, x = 3, w = 2 et c = 4, quelle est la pente de (y − c)² ÷ 2 par rapport à w ?',
            6,
            '',
            'Commence par calculer y.',
            'y = 6. La pente vaut (6 − 4) × 3 = 6.',
          ],
          [
            'Le poids vaut 5, son gradient vaut −4 et le taux vaut 0,05. Quel est le nouveau poids par descente de gradient simple ?',
            5.2,
            '',
            'Soustrais le taux multiplié par le gradient.',
            '5 − 0,05 × (−4) = 5,2.',
          ],
        ],
        recall: [
          'Qui calcule le gradient, et qui change les poids ?',
          'La rétropropagation calcule les gradients à partir de la perte. L’optimiseur utilise ces gradients et parfois leur historique pour modifier les poids.',
        ],
        terms: [
          ['Perte', 'Mesure de l’erreur que l’entraînement cherche à réduire.'],
          ['Gradient', 'Liste des dérivées de la perte par rapport aux paramètres.'],
          ['Rétropropagation', 'Calcul des gradients en remontant les opérations du réseau.'],
          ['Taux d’apprentissage', 'Coefficient qui règle l’amplitude d’une mise à jour.'],
        ],
        refs: [
          [
            'PyTorch · Différentiation automatique',
            'https://docs.pytorch.org/tutorials/beginner/basics/autogradqs_tutorial.html',
          ],
          [
            'JAX Scaling Book · Passe avant et passe arrière',
            'https://jax-ml.github.io/scaling-book/transformers/',
          ],
        ],
      },
      {
        title: 'Choisir entre plus de poids et de texte',
        lead: 'Avec un budget de calcul fixe, peux-tu doubler le nombre de paramètres et conserver le même volume de données ? Reconstruis le coût d’une passe arrière avant de choisir.',
        sections: [
          [
            'Une multiplication dans un sens, deux dans l’autre',
            'Reprends y = wx, avec x = 2 et w = 3. À l’aller, un seul produit suffit : 3 × 2 = 6. Au retour, la sortie reçoit une pente g, par exemple 4. La pente du poids vaut gx = 4 × 2 = 8 et sert à modifier la couche actuelle. La pente de l’entrée vaut gw = 4 × 3 = 12 et transmet le signal à la couche précédente. Avec des matrices, on obtient aussi un grand produit à l’aller et deux au retour.',
            'Suppose X de forme T × d, W de forme d × f et Y = XW. La pente reçue G a la forme de Y. La pente des poids vaut XᵀG. Celle des entrées vaut GWᵀ. Le symbole ᵀ en exposant échange lignes et colonnes. On appelle cette opération la transposition. Chaque produit coûte environ 2Tdf FLOP. Ensemble, le forward et les deux produits du backward coûtent 6Tdf.',
          ],
          [
            'Passer du poids au corpus',
            'Pour N poids de matrices denses utilisés à chaque position, cela donne environ **6N FLOP par token d’entraînement**. Pour D tokens traités, le budget devient **6ND**. Si tu relis deux fois le même corpus, tu doubles le travail sans doubler le nombre de textes distincts.',
            'Cette approximation laisse de côté les couples de positions dans l’attention, les coûts de l’optimiseur et les calculs répétés pour économiser la mémoire. Elle convient à une première comparaison entre architectures denses proches. Pour un contexte très long, reprends le comptage par couche.',
          ],
          [
            'Allouer un budget à la lumière des mesures',
            'Une **loi d’échelle** est une relation ajustée sur des expériences entre les ressources et une mesure de qualité, par exemple la perte de validation. L’étude Chinchilla a trouvé que la taille du modèle et le nombre de tokens devaient croître à peu près dans les mêmes proportions quand le budget augmentait dans son cadre expérimental.',
            'Si tu doubles N et D ensemble, le budget de calcul quadruple. À budget constant, doubler N oblige à diviser D par deux. Le calcul seul ne dit pas quelle option apprend le mieux. Entraîne de petites variantes sur des échantillons comparables et confronte les prédictions aux résultats.',
          ],
          [
            'Intégrer l’usage futur',
            'Si tu prévois de traiter beaucoup de requêtes, un modèle plus petit entraîné sur plus de texte peut être intéressant. Pour U tokens traités ensuite, ajoute environ 2NU FLOP de matrices au budget initial. Vérifie la qualité requise et le coût réel du service, sensible aussi au trafic mémoire.',
          ],
        ],
        example: [
          'Deux modèles pour le même budget',
          'Un modèle de 7 milliards de poids lisant 140 milliards de tokens coûte environ 6 × 7 × 140 × 10¹⁸ = 5,88 × 10²¹ FLOP. Le nombre 10²¹ s’écrit avec un 1 suivi de 21 zéros. Un modèle de 14 milliards lisant 70 milliards de tokens a le même budget.',
          'Les utilisateurs envoient ensuite 70 milliards de tokens. Le premier modèle demande 2 × 7 × 70 × 10¹⁸ = 0,98 × 10²¹ FLOP de plus, le second 2 × 14 × 70 × 10¹⁸ = 1,96 × 10²¹, soit le double. Il faut encore vérifier que les deux modèles rendent le service attendu.',
        ],
        trap: 'Un rapport de tokens par paramètre issu d’une expérience ne fixe pas une cible universelle. La qualité des données, les répétitions, le budget d’inférence et la métrique changent le meilleur compromis.',
        lab: {
          title: 'Distribuer un budget fixe',
          task: 'Avec 6 × 10²¹ FLOP disponibles, passe de 5 à 10 milliards de poids. Prédis le volume de texte possible, puis le coût total si le service traite ensuite 300 milliards de tokens.',
          controls: [
            ['Poids actifs', 'milliards', 1, 32, 1, 5],
            ['Calcul initial', '10²¹ FLOP', 1, 24, 1, 6],
            ['Usage futur', 'Md tokens', 0, 1000, 25, 300],
          ],
          calc: (n, c, u) => [(1000 * c) / (6 * n), (2 * n * u) / 1000, c + (2 * n * u) / 1000],
          metrics: [
            ['Texte possible', 'Md tokens'],
            ['Inférence', '10²¹ FLOP'],
            ['Total', '10²¹ FLOP'],
          ],
          explain: (n, c, u) =>
            'Un milliard de tokens d’entraînement demande ' +
            (6 * n).toLocaleString('fr-FR') +
            ' × 10¹⁸ FLOP. Divise ' +
            (1000 * c).toLocaleString('fr-FR') +
            ' par ce coefficient pour trouver les milliards de tokens. Le service ajoute 2 × ' +
            n +
            ' × ' +
            u +
            ' × 10¹⁸ FLOP.',
          answer:
            'Avec 5 milliards de poids, on peut traiter 200 milliards de tokens d’entraînement et dépenser au total 9 × 10²¹ FLOP. Avec 10 milliards de poids, on tombe à 100 milliards de tokens et le total atteint 12 × 10²¹ FLOP.',
        },
        quiz: [
          [
            'Un modèle dense de 4 milliards de poids traite 50 milliards de tokens. Quel est le coefficient du coût devant 10²¹ FLOP ?',
            1.2,
            '× 10²¹ FLOP',
            'Un milliard multiplié par un milliard vaut 10¹⁸.',
            '6 × 4 × 50 = 1 200. Il faut diviser par 1 000 pour passer de 10¹⁸ à 10²¹.',
          ],
          [
            'Un nouveau plan triple les paramètres et double le nombre de tokens traités. Par quel facteur varie le coût 6ND ?',
            6,
            '×',
            'Les deux changements se multiplient.',
            'Le nouveau coût vaut 6 × 3N × 2D, soit six fois le coût initial.',
          ],
        ],
        recall: [
          'Pourquoi le backward d’une matrice coûte-t-il souvent deux fois son forward ?',
          'Le backward calcule deux grands produits, un pour les gradients des poids et un pour transmettre les gradients à la couche précédente.',
        ],
        terms: [
          ['6ND', 'Approximation du travail des matrices denses pour entraîner N poids sur D tokens.'],
          ['Loi d’échelle', 'Relation empirique entre ressources et résultat mesuré.'],
          ['Validation', 'Évaluation sur des exemples tenus hors de l’entraînement.'],
        ],
        refs: [
          ['Hoffmann et al. · Étude Chinchilla', 'https://arxiv.org/abs/2203.15556'],
          ['Sardana et al. · Prendre en compte la demande future', 'https://arxiv.org/abs/2401.00448'],
          [
            'JAX Scaling Book · Coût des produits de matrices',
            'https://jax-ml.github.io/scaling-book/transformers/',
          ],
        ],
      },
      {
        title: 'D’où viennent les 16 octets par poids ?',
        lead: 'Les poids d’un modèle de 7 milliards de paramètres tiennent dans 14 Go en BF16. Un GPU de 80 Go pourrait pourtant manquer de mémoire avant même d’avoir fini une mise à jour.',
        sections: [
          [
            'Lire l’historique des pentes',
            'Une descente de gradient simple utilise la pente du pas courant. **AdamW** conserve en plus deux moyennes mobiles par poids. La première suit le gradient signé pour lisser sa direction. La seconde suit son carré pour estimer l’amplitude des variations. Chaque nouvelle observation actualise les moyennes en donnant progressivement moins de poids aux anciennes. Souvent, la première garde 90 % de son ancienne valeur et prend 10 % du nouveau gradient.',
            'AdamW corrige le biais de démarrage de ces moyennes. Il divise la première moyenne corrigée par la racine de la seconde, avec une petite constante pour stabiliser la division. Il applique aussi une réduction des poids séparée de cette correction adaptative. Ces deux moyennes doivent rester disponibles entre deux pas.',
          ],
          [
            'Faire l’inventaire au même instant',
            'Considère une implémentation en précision mixte. Elle garde les poids de calcul en BF16, soit 2 octets, et stocke leurs gradients en BF16, soit 2 de plus. Elle conserve une copie principale des poids en FP32 pour accumuler de petites mises à jour, soit 4 octets. En BF16, 1 + 0,001 s’arrondit à 1 : la correction serait perdue. Les deux moyennes en FP32 en ajoutent 8.',
            'En présence de toutes ces données, on obtient **2 + 2 + 4 + 8 = 16 octets par paramètre**. Certaines configurations évitent la copie principale, gardent des gradients FP32 ou répartissent les états entre plusieurs GPU. Pour connaître le pic réel, il faut aussi savoir quand chaque tableau existe.',
          ],
          [
            'Échanger de la mémoire contre des calculs',
            'Le backward d’un produit a besoin de son entrée pour calculer la pente des poids. Si tu conserves toutes les activations intermédiaires, la mémoire augmente avec la longueur, le nombre d’exemples simultanés et les couches. Le **checkpointing d’activations** garde certaines entrées seulement et refait les opérations intermédiaires juste avant le backward.',
            'Si le recalcul équivaut à une passe avant complète, on passe de 6N à environ **8N FLOP par token** pour les matrices denses. Une stratégie sélective peut coûter moins. Pour retrouver les mêmes activations quand certaines opérations utilisent du hasard, il faut aussi reproduire les tirages de la passe initiale.',
          ],
        ],
        example: [
          'Vérifier si le recalcul aide',
          'Pour 7 milliards de paramètres, le scénario à 16 octets coûte 112 Go avant les activations. Sur un seul GPU de 80 Go, même une suppression totale des activations laisserait un dépassement de 32 Go.',
          'Avec 4 milliards de paramètres, cette base tombe à 64 Go. Si les activations passent de 24 à 10 Go, le total passe de 88 à 74 Go. Il reste 6 Go à confronter aux autres allocations, notamment les tampons temporaires.',
        ],
        trap: 'Une sauvegarde sur disque aide à reprendre après une interruption. Un point de contrôle d’activations sert à reconstruire des résultats pendant le backward du pas actuel. Les deux mécanismes portent souvent le même nom anglais.',
        lab: {
          title: 'Trouver la limite du recalcul',
          task: 'Commence avec 4 milliards de poids, 24 Go d’activations et 4 Go de tampons. Quel pourcentage maximal des activations peux-tu garder sur 80 Go ? Vérifie ensuite le cas de 7 milliards de poids.',
          controls: [
            ['Activations gardées', '%', 0, 100, 5, 100],
            ['Paramètres', 'milliards', 1, 12, 1, 4],
            ['Activations initiales', 'Go', 4, 64, 4, 24],
          ],
          calc: (p, n, a) => [16 * n + 4 + (p * a) / 100, 16 * n, (p * a) / 100, 80 - 16 * n - 4 - (p * a) / 100],
          metrics: [
            ['Total estimé', 'Go'],
            ['États et gradients', 'Go'],
            ['Activations', 'Go'],
            ['Marge sur 80 Go', 'Go'],
          ],
          explain: (p, n, a) =>
            'Les états et les tampons consomment déjà ' +
            (16 * n + 4) +
            ' Go. Ajoute ' +
            p +
            ' % de ' +
            a +
            ' Go. ' +
            (16 * n + 4 > 80
              ? 'Même la borne idéale sans activations dépasse la capacité.'
              : 'La marge doit aussi absorber le travail temporaire du recalcul. Le curseur à zéro illustre une borne idéale.'),
          answer:
            'Avec 4 milliards, il reste 80 − 64 − 4 = 12 Go pour les activations, soit 50 % au maximum. Avec 7 milliards, la base de 116 Go impose de réduire ou répartir les états.',
        },
        quiz: [
          [
            'Les gradients passent de 16 à 32 bits dans la configuration à 16 octets. Quel devient le coût des états et gradients par poids ?',
            18,
            'octets',
            'Retire les 2 octets de l’ancien gradient et ajoute les 4 du nouveau.',
            '16 − 2 + 4 = 18 octets.',
          ],
          [
            'Un passage de 6N à 8N représente quelle hausse en pourcentage du nombre de FLOP ?',
            33.333333333,
            '%',
            'Rapporte la différence au coût initial.',
            '(8 − 6) ÷ 6 × 100 = 33,33 %. Le temps mesuré peut varier autrement.',
          ],
        ],
        recall: [
          'Le checkpointing d’activations peut-il sauver une configuration dont les états seuls dépassent la capacité ?',
          'Non. Il réduit les activations que l’on garde pour le backward. Il faut aussi diminuer les états, les répartir ou les déplacer.',
        ],
        terms: [
          [
            'AdamW',
            'Optimiseur qui suit deux moyennes de gradients et applique séparément une réduction des poids.',
          ],
          ['Précision mixte', 'Combinaison de plusieurs formats numériques dans un même calcul.'],
          [
            'Checkpointing d’activations',
            'Conservation de certaines entrées pour recalculer les valeurs manquantes au backward.',
          ],
        ],
        refs: [
          ['Loshchilov et Hutter · AdamW', 'https://arxiv.org/abs/1711.05101'],
          ['Rajbhandari et al. · Comptabilité des états ZeRO', 'https://arxiv.org/abs/1910.02054'],
          ['Chen et al. · Recalcul des activations', 'https://arxiv.org/abs/1604.06174'],
        ],
      },
      {
        title: 'FlashAttention, calculer par blocs',
        lead: 'Une tête d’attention doit lire tous ses scores pour les normaliser. Comment obtenir la même sortie quand sa mémoire rapide ne peut contenir qu’un petit bloc à la fois ?',
        sections: [
          [
            'Repérer le déplacement coûteux',
            'Une implémentation directe écrit un grand tableau de scores en mémoire principale du GPU, la HBM. Elle le relit pour calculer les probabilités, les écrit, puis les relit pour mélanger les valeurs. Pour T positions, stocker un tableau carré complet en BF16 coûte 2T² octets par tête. À 8 192 positions, cela représente 128 Mio pour ce seul tableau.',
            '**FlashAttention** découpe les lignes de requêtes et les colonnes de clés et valeurs en blocs qui tiennent dans la mémoire rapide sur la puce. Le GPU calcule les scores d’un bloc, met à jour un résumé, puis réutilise cet espace. Avec des blocs de 1 024 requêtes sur 1 024 clés, notre tableau en compte 64. Pour une lecture complète, le nombre de couples reste quadratique.',
          ],
          [
            'Réviser une somme sans garder le passé',
            'Le softmax conserve les mêmes parts si on soustrait un maximum commun aux scores. Les exponentielles restent alors au plus égales à 1. Pour une requête, garde trois objets. Le maximum m déjà vu, la somme z des exponentielles décalées et le vecteur u des valeurs pondérées par ces exponentielles.',
            'Si le prochain bloc impose un nouveau maximum r, chaque terme précédent exp(s − m) doit devenir exp(s − r). Il suffit de multiplier les deux sommes précédentes par exp(m − r). On peut donc modifier tout le passé avec un seul facteur et terminer par u ÷ z.',
          ],
          [
            'Lire le calcul ligne par ligne',
            'Le pseudo-code suit une seule requête q. Chaque bloc contient uniquement les positions autorisées et d est la largeur de la tête. Le produit q · K signifie ici un produit scalaire par clé. La somme des valeurs s’effectue coordonnée par coordonnée.',
            '```\nm = −∞\nz = 0\nu = vecteur de zéros\npour chaque bloc K, V non vide\n    s = (q · K) / √d\n    r = max(m, maximum(s))\n    a = exp(m − r)\n    p = exp(s − r)\n    z = a × z + somme(p)\n    u = a × u + somme(p × V)\n    m = r\nretourner u / z\n```',
            'Le premier bloc donne a = 0. Les lignes qui actualisent z et u changent d’abord l’échelle du passé puis incorporent les nouvelles contributions. La division attend la fin pour garder le bon poids relatif de chaque bloc.',
          ],
          [
            'Accepter plus de calcul pour réduire les lectures',
            'Pour le backward, l’algorithme peut recomposer des blocs de probabilités à partir de Q, K et de statistiques conservées, au lieu de relire tout un tableau. Si les transferts évités coûtent davantage que ces opérations, la durée diminue. Le résultat mathématique est celui de l’attention exacte, avec de petits écarts possibles dus aux arrondis.',
          ],
        ],
        example: [
          'Des scores qui feraient déborder exp',
          'Prends un premier score de 1 000 et une valeur de 2. Le premier résumé vaut m = 1 000, z = 1, u = 2. Un second score de 1 001 arrive avec une valeur de 10.',
          'Le maximum monte de 1. Le passé est multiplié par exp(−1) ≈ 0,368. La sortie vaut (2 × 0,368 + 10) ÷ (0,368 + 1) ≈ 7,848. Ce sont les mêmes parts que pour les scores 0 et 1.',
        ],
        trap: 'Économiser un tableau temporaire d’attention ne supprime pas les clés et valeurs conservées entre deux étapes de génération. Regarde séparément les tableaux temporaires, le cache KV et les poids.',
        lab: {
          title: 'Réviser le poids du premier bloc',
          task: 'Le premier bloc vaut 2 et le second 10. Essaie un écart de score de −2, 0 puis +2. Monte ensuite le score de départ de 0 à 1 000. Prédis les changements de sortie et du facteur de correction.',
          controls: [
            ['Écart du second score', '', -6, 6, 0.5, 1],
            ['Score initial', '', 0, 1000, 50, 0],
          ],
          calc: (delta, x) => {
            const r = Math.max(x, x + delta),
              a = Math.exp(x - r),
              p = Math.exp(x + delta - r)
            return [(2 * a + 10 * p) / (a + p), a, a + p, r]
          },
          metrics: [
            ['Sortie', ''],
            ['Correction du passé', '×'],
            ['Somme z', ''],
            ['Maximum', ''],
          ],
          explain: (delta, x) =>
            'Le second score vaut ' +
            (x + delta).toLocaleString('fr-FR') +
            '. ' +
            (delta > 0
              ? 'Le maximum augmente. Multiplie les sommes passées par exp(−' +
                delta.toLocaleString('fr-FR') +
                ').'
              : 'Le maximum reste identique. Le premier bloc conserve son échelle.') +
            ' La sortie dépend uniquement de l’écart.',
          answer:
            'Pour les écarts −2, 0 et +2, la sortie vaut environ 2,954 puis 6 puis 9,046. Le facteur du passé vaut 1 puis 1 puis environ 0,135. Ajouter 1 000 aux deux scores déplace le maximum en conservant ces résultats.',
        },
        quiz: [
          [
            'Une tête stocke un tableau carré entier de 4 096 × 4 096 scores BF16. Combien de Mio cela demande-t-il ?',
            32,
            'Mio',
            'Un Mio vaut 1 048 576 octets.',
            '4 096 × 4 096 × 2 ÷ 1 048 576 = 32 Mio.',
          ],
          [
            'Un bloc a z = 3 et u = 12. Un nouveau maximum impose a = 0,5. Le nouveau bloc apporte 1 à z et 9 à u. Quelle est la sortie finale ?',
            6,
            '',
            'Applique le même facteur aux deux anciennes sommes avant de faire les additions.',
            'z devient 3 × 0,5 + 1 = 2,5. u devient 12 × 0,5 + 9 = 15. La sortie vaut 15 ÷ 2,5 = 6.',
          ],
        ],
        recall: [
          'Pourquoi FlashAttention peut-il accélérer le backward tout en ajoutant des FLOP ?',
          'Recalculer de petits blocs sur la puce peut coûter moins de temps que transférer un grand tableau depuis la HBM. Le gain dépend du matériel et des tailles.',
        ],
        terms: [
          [
            'FlashAttention',
            'Calcul exact de l’attention par blocs qui limite les échanges avec la mémoire principale.',
          ],
          [
            'Softmax en ligne',
            'Normalisation progressive qui actualise maximum et sommes quand des scores arrivent.',
          ],
          ['Tuile', 'Petit bloc de données traité dans la mémoire rapide du GPU.'],
        ],
        refs: [
          ['Dao et al. · Algorithme FlashAttention', 'https://arxiv.org/abs/2205.14135'],
          ['JAX Scaling Book · Annexe FlashAttention', 'https://jax-ml.github.io/scaling-book/transformers/'],
        ],
      },
    ],
  },
]

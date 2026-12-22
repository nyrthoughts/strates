// Keep the experiments identical in both languages, including thresholds and tie rules.
export function neural(en = false) {
  const t = (english, french) => (en ? english : french)
  const f = (n) => n.toLocaleString(en ? 'en-US' : 'fr-FR', { maximumFractionDigits: 6 })
  const books = 'https://d2l.ai/'
  const mlp = [
    'Dive into Deep Learning · Multilayer Perceptrons',
    books + 'chapter_multilayer-perceptrons/mlp.html',
  ]
  const harvard = ['Harvard CS50 AI · Neural Networks', 'https://cs50.harvard.edu/ai/notes/5/']
  const relu = (x) => Math.max(0, x)
  function forward(x, y, a) {
    return relu(x - y) + a * relu(y - x)
  }
  function train(w, v, step) {
    const h = relu(2 * w),
      prediction = h * v,
      error = prediction - 6
    const dw = error * v * (w > 0 ? 2 : 0),
      dv = error * h
    const nextW = w - step * dw,
      nextV = v - step * dv
    const next = relu(2 * nextW) * nextV
    return { prediction, error, dw, dv, nextW, nextV, next, loss: error ** 2 / 2, after: (next - 6) ** 2 / 2 }
  }
  return {
    title: t('Neural networks and other models', 'Réseaux de neurones et autres modèles'),
    intro: t(
      'Build a classifier, teach it from examples and test what it learned on a different machine.',
      'Construis un classifieur, entraîne-le sur des exemples et teste ce qu’il a appris sur une autre machine.',
    ),
    caseTitle: t('Two sensors on a sorting line', 'Deux capteurs sur une ligne de tri'),
    brief: t(
      'Two optical sensors watch a box pass a gate. Flag a mismatch when exactly one sensor sees the box. Sensor noise creates short false alarms. Your new system will run on machines in a second warehouse.',
      'Deux capteurs optiques observent une boîte au passage d’un portique. Signale un désaccord quand un seul la voit. Le bruit des capteurs provoque de courtes fausses alertes. Le nouveau système devra fonctionner dans un second entrepôt.',
    ),
    steps: [
      [
        t(
          'Write the four input pairs and outputs. Should you train a model for this rule alone?',
          'Écris les quatre entrées et sorties. Faut-il entraîner un modèle pour cette seule règle ?',
        ),
        t('A test for inequality takes two bits.', 'Un test d’inégalité suffit pour comparer deux bits.'),
        t(
          '00 and 11 give 0, while 01 and 10 give 1. The exact rule fits in one XOR operation. Keep it as a baseline. A single threshold on a weighted sum cannot draw this boundary.',
          '00 et 11 donnent 0, tandis que 01 et 10 donnent 1. La règle exacte tient dans une opération XOR. Garde-la comme référence. Un seuil unique sur une somme pondérée ne peut pas tracer cette frontière.',
        ),
      ],
      [
        t(
          'Flag only mismatches lasting three consecutive readings. Trace 00, 10, 01, 10, 11. Which alert fires?',
          'Exige trois désaccords consécutifs. Trace 00, 10, 01, 10, 11. Quand sonne l’alerte ?',
        ),
        t('Compute the flags before looking for a run.', 'Calcule les indicateurs avant de chercher une suite.'),
        t(
          'Flags are 0, 1, 1, 1, 0. A sliding sum over three flags gives 2, 3, 2. Trigger on 3 at reading four. A recurrent counter that resets on 0 also works. A single sensor need not cause every mismatch.',
          'Les indicateurs valent 0, 1, 1, 1, 0. La somme glissante sur trois vaut 2, 3, 2. Le seuil de 3 déclenche l’alerte à la quatrième lecture. Un compteur récurrent remis à zéro après un accord convient aussi. Le même capteur ne cause pas forcément chaque désaccord.',
        ),
      ],
      [
        t(
          'Now the sensors return analog intensities. How would you compare a learned filter with the rule?',
          'Les capteurs renvoient maintenant des intensités analogiques. Comment comparer un filtre appris à la règle ?',
        ),
        t(
          'Prevent overlapping windows from straddling data sets.',
          'Évite de partager deux fenêtres qui se chevauchent entre des jeux distincts.',
        ),
        t(
          'Label whole events independently. Reserve the second warehouse for the final test. Split the first by machine and date before creating windows. Tune both methods on validation data. Report missed events, false alarms per hour and time to detection at comparable operating points.',
          'Annote des événements entiers de façon indépendante. Réserve le second entrepôt au test final. Sépare le premier par machine et par date avant de former les fenêtres. Règle les deux méthodes en validation. Compare événements manqués, fausses alertes par heure et délai de détection à des seuils comparables.',
        ),
      ],
      [
        t(
          'You test 100 real anomalies and 9,900 normal events. The model misses 20 anomalies and raises 80 false alarms. Would accuracy alone justify deployment?',
          'Le test compte 100 anomalies réelles et 9 900 événements normaux. Le modèle manque 20 anomalies et émet 80 fausses alertes. Le taux de bonnes réponses suffit-il ?',
        ),
        t('Compare a system that always predicts normal.', 'Compare à un système qui répond toujours « normal ».'),
        t(
          'Both score 99% accuracy. The model detects 80 out of 100 anomalies. Only 80 of its 160 alerts are real. Review these costs with operators, then measure the delay on the target machine. Changing the policy after seeing this result requires a fresh final test.',
          'Les deux obtiennent 99 % de bonnes réponses. Le modèle détecte 80 anomalies sur 100. Seules 80 de ses 160 alertes sont réelles. Discute du coût de ces erreurs avec les opérateurs, puis mesure le délai sur la machine cible. Après toute adaptation à ce résultat, il faudra un nouveau test final.',
        ),
      ],
    ],
    lessons: [
      {
        title: t('Build a neuron from a decision rule', 'Construire un neurone à partir d’une règle'),
        lead: t(
          'Two sensors count defects. A scratch counts twice as much as a stain. Which boxes should you recheck?',
          'Deux capteurs comptent les défauts. Une rayure compte double par rapport à une tache. Quelles boîtes faut-il contrôler ?',
        ),
        sections: [
          [
            t('Turn observations into coordinates', 'Donner des coordonnées aux observations'),
            t(
              'Put scratches in the first column x and stains in the second y. Each box becomes a point (x, y). A **feature** is a measurement provided to a model. The desired decision is the **label**. A label of 1 means recheck.',
              'Inscris les rayures dans la première colonne x et les taches dans la seconde y. Chaque boîte devient un point (x, y). Une **caractéristique** est une mesure fournie au modèle. La décision souhaitée est l’**étiquette**. L’étiquette 1 signifie « à contrôler ».',
            ),
            t(
              'Start with score z = 2x + y − 3. Adding one scratch raises z by 2. Adding a stain raises it by 1. These multipliers are **weights**. The constant −3 is a **bias**. It sets the threshold at 3 and lets you move it without touching the multipliers.',
              'Pars du score z = 2x + y − 3. Une rayure augmente z de 2 et une tache de 1. Ces multiplicateurs sont les **poids**. La constante −3 est le **biais**. Elle fixe le seuil à 3 et permet de le déplacer sans modifier les multiplicateurs.',
            ),
          ],
          [
            t('Trace the boundary', 'Tracer la frontière'),
            t(
              'A **perceptron** here returns 1 when z ≥ 0 and 0 otherwise. Set z to zero and solve for y. The line y = 3 − 2x separates the two decisions. Points exactly on it count as 1 by convention.',
              'Notre **perceptron** renvoie 1 quand z ≥ 0 et 0 sinon. Pose z égal à zéro et isole y. La droite y = 3 − 2x sépare les deux décisions. On classe les points sur la droite dans la catégorie 1 par convention.',
            ),
            t(
              'Change −3 to −4. For any fixed x, you now need one extra stain to reach the line. The slope stays at −2. In contrast, changing the scratch weight rotates the line around its intercept on the y axis.',
              'Remplace −3 par −4. Pour chaque valeur de x, il faut maintenant une tache supplémentaire pour atteindre la droite. La pente reste à −2. Modifier le poids des rayures fait pivoter la droite autour de son intersection avec l’axe y.',
            ),
          ],
          [
            t('Learn from one mistake', 'Apprendre à partir d’une erreur'),
            t(
              'A person labels (1, 0) as 1. The score is −1, so the model predicts 0. The error is label − prediction, here 1. The classic perceptron update adds rate × error × input to each weight. Update the bias as if its input were always 1.',
              'Une personne donne l’étiquette 1 à (1, 0). Le score vaut −1 et le modèle prédit 0. L’erreur est la différence étiquette − prédiction, ici 1. La règle classique du perceptron ajoute à chaque poids le produit taux × erreur × entrée. Pour le biais, l’entrée vaut toujours 1.',
            ),
            t(
              'Use a rate of 1. The weights become 3 and 1. The bias becomes −2. The new score for that point is 1. Check every other box again. The box (0, 2) goes from −1 to 0, so two stains now trigger a recheck too. Correcting one example can move others across the boundary.',
              'Avec un taux de 1, les poids deviennent 3 et 1. Le biais passe à −2. Le nouveau score de cette boîte vaut 1. Vérifie les autres boîtes. La boîte (0, 2) passe de −1 à 0 : deux taches déclenchent maintenant un contrôle, elles aussi. Corriger un exemple peut en faire basculer d’autres.',
            ),
          ],
        ],
        example: [
          t('From one box to a batch', 'D’une boîte à un lot'),
          t(
            'Stack the boxes (0, 2), (1, 1), (2, 0) into a 3 × 2 matrix, one row per box. Multiply by the 2 × 1 weight column [2, 1] and add −3 to every row. The scores are −1, 0, 1. With the corrected column [3, 1] and bias −2, they become 0, 2, 4.',
            'Empile les boîtes (0, 2), (1, 1), (2, 0) dans une matrice de 3 × 2, une ligne par boîte. Multiplie par la colonne de poids [2, 1] de 2 × 1 et ajoute −3 à chaque ligne. Les scores valent −1, 0, 1. Avec la colonne corrigée [3, 1] et le biais −2, ils passent à 0, 2, 4.',
          ),
          t(
            'The two columns act like two neurons reading the same boxes. Ten neurons use ten weight columns at once and give a 3 × 10 table of scores. This is why a dense layer turns into a matrix multiplication on the GPU.',
            'Les deux colonnes se comportent comme deux neurones qui lisent les mêmes boîtes. Dix neurones utilisent dix colonnes de poids en même temps et donnent une table de 3 × 10 scores. Voilà pourquoi une couche dense se traduit par un produit matriciel sur le GPU.',
          ),
        ],
        trap: t(
          'A score of 2 has no direct probability interpretation. Multiplying every weight and bias by 5 leaves every hard decision unchanged.',
          'Un score de 2 n’indique aucune probabilité précise. Multiplier tous les poids et le biais par 5 conserve toutes les décisions binaires.',
        ),
        lab: {
          title: t('Shift the boundary', 'Déplacer la frontière'),
          task: t(
            'Start with one scratch and one stain. Raise the required score from 3 to 4. Recover the original decision by changing only the scratch weight.',
            'Pars d’une rayure et d’une tache. Monte le seuil de 3 à 4. Retrouve la décision initiale en modifiant seulement le poids des rayures.',
          ),
          controls: [
            [t('Scratches', 'Rayures'), '', 0, 4, 1, 1],
            [t('Stains', 'Taches'), '', 0, 4, 1, 1],
            [t('Scratch weight', 'Poids des rayures'), '', 1, 4, 1, 2],
            [t('Required score', 'Seuil'), '', 1, 8, 1, 3],
          ],
          calc: (x, y, w, k) => [w * x + y - k, Number(w * x + y >= k)],
          metrics: [
            [t('Score with bias', 'Score avec biais'), ''],
            [t('Recheck', 'À contrôler'), ''],
          ],
          explain: (x, y, w, k) =>
            w +
            ' × ' +
            x +
            ' + ' +
            y +
            ' − ' +
            k +
            ' = ' +
            (w * x + y - k) +
            '. ' +
            t('The threshold includes zero.', 'Le seuil inclut le zéro.'),
          answer: t(
            'At 3 the margin is zero. At 4 it becomes −1. Raising the scratch weight to 3 brings the margin back to zero.',
            'Avec 3, la marge est nulle. Avec 4, elle passe à −1. Un poids de 3 pour les rayures ramène la marge à zéro.',
          ),
        },
        quiz: [
          [
            t('What is 2x + y − 3 for (0, 1)?', 'Que vaut 2x + y − 3 pour (0, 1) ?'),
            -2,
            '',
            t('Set x to zero.', 'Pose x égal à zéro.'),
            t('0 + 1 − 3 = −2. The decision is 0.', '0 + 1 − 3 = −2. La décision vaut 0.'),
          ],
          [
            t(
              'A dense layer has 4 inputs and 7 outputs, one bias per output. How many parameters?',
              'Une couche dense a 4 entrées et 7 sorties, un biais par sortie. Combien de paramètres ?',
            ),
            35,
            '',
            t('Count the inputs plus a constant per neuron.', 'Compte les entrées et une constante par neurone.'),
            t('4 × 7 weights plus 7 biases gives 35.', '4 × 7 poids et 7 biais donnent 35.'),
          ],
        ],
        recall: [
          t(
            'Why can the bias change a prediction without changing any weight?',
            'Pourquoi le biais peut-il modifier une prédiction sans toucher aux poids ?',
          ),
          t(
            'It adds the same offset to every score. A point near zero can cross the decision boundary.',
            'Il ajoute un même décalage à tous les scores. Un point proche de zéro peut franchir la frontière.',
          ),
        ],
        terms: [
          [
            'Perceptron',
            t(
              'A weighted sum with a binary threshold in this example.',
              'Ici, somme pondérée suivie d’un seuil binaire.',
            ),
          ],
          [
            t('Bias', 'Biais'),
            t('A trainable constant added to a score.', 'Constante ajustable ajoutée au score.'),
          ],
        ],
        refs: [harvard, mlp],
      },
      {
        title: t('Why a hidden layer changes the answer', 'Ce que change une couche cachée'),
        lead: t(
          'A camera and a scale vote independently. Send a box to inspection when exactly one votes yes. Can one neuron implement the rule?',
          'Une caméra et une balance votent séparément. Contrôle la boîte si un seul appareil vote oui. Un neurone suffit-il ?',
        ),
        sections: [
          [
            t('Try separating four points', 'Séparer quatre points'),
            t(
              'Call the votes x and y. Mark 00 and 11 in blue. Mark 01 and 10 in orange. This rule is exclusive OR, or **XOR**. The like-colored pairs sit on opposite diagonals. Try drawing a single straight boundary.',
              'Appelle les votes x et y. Marque 00 et 11 en bleu, 01 et 10 en orange. Cette règle s’appelle le « ou exclusif », ou **XOR**. Les paires de même couleur occupent des diagonales opposées. Essaie de les séparer par une droite.',
            ),
            t(
              'Picture the score z = ax + by + c as the height of a flat sheet, with a cutoff at zero. To reject 00 and 11, c and a+b+c must both be negative. Their sum a+b+2c is negative. To accept 10 and 01, a+c and b+c must both be at least zero. Their sum is the same number: twice the height at the center of the sheet. A contradiction!',
              'Représente le score z = ax + by + c par la hauteur d’une feuille plate, avec un seuil à zéro. Pour rejeter 00 et 11, c et a+b+c doivent être négatifs. Leur somme a+b+2c est négative. Pour accepter 10 et 01, a+c et b+c doivent être positifs ou nuls. Leur somme est pourtant le même nombre : deux fois la hauteur au centre de la feuille. Impossible !',
            ),
          ],
          [
            t('Build two detectors', 'Construire deux détecteurs'),
            t(
              'Use an activation called **ReLU**. It keeps any positive input and replaces every negative input with zero, which folds the flat sheet. Compute h₁ = ReLU(x − y) and h₂ = ReLU(y − x). Each detector captures one direction of disagreement.',
              'Utilise une activation appelée **ReLU**. Elle garde les nombres positifs et remplace les négatifs par zéro, ce qui plie la feuille plate. Calcule h₁ = ReLU(x − y) et h₂ = ReLU(y − x). Chaque détecteur repère un sens de désaccord.',
            ),
            t(
              'For 10, only h₁ is 1. For 01, only h₂ is 1. When the votes agree, both are zero. Add the detectors and accept scores of at least 0.5. For real-valued inputs the sum is the absolute difference |x − y|.',
              'Pour 10, seul h₁ vaut 1. Pour 01, seul h₂ vaut 1. Quand les votes concordent, les deux valent zéro. Additionne les sorties et accepte dès 0,5. Pour des entrées réelles, la somme est la différence absolue |x − y|.',
            ),
          ],
          [
            t('Remove the activation', 'Retirer l’activation'),
            t(
              'Bypass both ReLUs. Adding (x − y) and (y − x) always gives zero. More generally, two affine layers give A(Bx + b) + a = (AB)x + (Ab + a). You could replace both with a single matrix and bias.',
              'Contourne les deux ReLU. La somme de (x − y) et (y − x) vaut toujours zéro. Plus généralement, deux couches affines donnent A(Bx + b) + a = (AB)x + (Ab + a). Une matrice et un biais suffiraient.',
            ),
            t(
              'A **multilayer perceptron**, or MLP, alternates learned transformations with nonlinear operations. In a Transformer, the feed-forward block applies such transformations to each token vector. Attention also allows different tokens to exchange information.',
              'Un **perceptron multicouche**, ou MLP, alterne transformations apprises et opérations non linéaires. Dans un Transformer, le bloc de traitement individuel applique de telles transformations à chaque vecteur de token. L’attention permet aussi aux tokens d’échanger de l’information.',
            ),
          ],
        ],
        example: [
          t('A controlled failure', 'Provoquer une panne'),
          t(
            'Keep the first detector and disconnect the second. Evaluate inputs in the order 00, 01, 10, 11. You get 0, 0, 1, 0. Only 01 fails, an accuracy of 75% if all four occur equally often.',
            'Garde le premier détecteur et coupe le second. Pour 00, 01, 10, 11, tu obtiens 0, 0, 1, 0. Seul 01 échoue. Avec des fréquences égales, cela donne 75 % de bonnes réponses.',
          ),
          t(
            'If 01 is rare, total accuracy can hide a systematic failure. Keep a result for each type of disagreement.',
            'Si 01 est rare, le taux global peut cacher une panne systématique. Garde un résultat par type de désaccord.',
          ),
        ],
        trap: t(
          'We chose the weights by hand. A network can represent a function even when a particular training run fails to find it.',
          'Nous avons choisi les poids à la main. Un réseau peut représenter une fonction même si un entraînement donné ne parvient pas à la retrouver.',
        ),
        lab: {
          title: t('Disconnect one detector', 'Débrancher un détecteur'),
          task: t(
            'In s = h₁ + a h₂, vary a for 01. Find the lowest value that still passes at threshold 0.5. Repeat for 10.',
            'Dans s = h₁ + a h₂, fais varier a pour 01. Trouve la plus petite valeur qui passe encore au seuil de 0,5. Recommence pour 10.',
          ),
          controls: [
            ['x', '', 0, 1, 1, 0],
            ['y', '', 0, 1, 1, 1],
            [t('Second weight', 'Second poids') + ' a', '', -1, 2, 0.25, 1],
          ],
          calc: (x, y, a) => [relu(x - y), relu(y - x), forward(x, y, a), Number(forward(x, y, a) >= 0.5)],
          metrics: [
            ['h₁', ''],
            ['h₂', ''],
            [t('Score', 'Score'), ''],
            [t('Decision', 'Décision'), ''],
          ],
          explain: (x, y, a) =>
            relu(x - y) +
            ' + ' +
            f(a) +
            ' × ' +
            relu(y - x) +
            ' = ' +
            f(forward(x, y, a)) +
            '. ' +
            t('Only 01 activates the second branch.', 'Seule l’entrée 01 active la seconde branche.'),
          answer: t(
            'For 01 the score equals a, so 0.5 suffices. For 10 the score stays 1 for every a.',
            'Pour 01 le score vaut a, donc 0,5 suffit. Pour 10 le score reste à 1 quel que soit a.',
          ),
        },
        quiz: [
          [
            t('With x = 2 and y = 5, what is h₁ + h₂?', 'Avec x = 2 et y = 5, que vaut h₁ + h₂ ?'),
            3,
            '',
            t('Clip each difference separately.', 'Applique la ReLU à chaque différence.'),
            'max(0, −3) + max(0, 3) = 3.',
          ],
          [
            t(
              'With threshold 0.5 and a = 0, how many of the four binary input pairs are classified correctly?',
              'Avec un seuil de 0,5 et a = 0, combien des quatre paires binaires sont bien classées ?',
            ),
            3,
            '',
            t('Check the two directions of disagreement separately.', 'Vérifie séparément les deux désaccords.'),
            t(
              '00, 10 and 11 still pass their tests. Only 01 fails.',
              '00, 10 et 11 donnent encore le résultat attendu. Seule 01 échoue.',
            ),
          ],
        ],
        recall: [
          t(
            'Why does stacking affine layers fail on XOR?',
            'Pourquoi empiler des couches affines ne suffit-il pas pour XOR ?',
          ),
          t(
            'They collapse into another affine transformation. A single final threshold still gives one straight line. ReLU lets each branch specialize.',
            'Elles se ramènent à une transformation affine. Le seuil final produit encore une seule droite. La ReLU laisse chaque branche se spécialiser.',
          ),
        ],
        terms: [
          ['ReLU', t('The function max(0, x).', 'La fonction max(0, x).')],
          [
            'MLP',
            t(
              'A feed-forward network of dense layers with nonlinear activations.',
              'Réseau de couches denses avec activations non linéaires, sans boucle.',
            ),
          ],
          ['XOR', t('True when exactly one of two bits is set.', 'Vrai si un seul des deux bits vaut 1.')],
        ],
        refs: [
          mlp,
          ['Deep Learning · Deep Feedforward Networks', 'https://www.deeplearningbook.org/contents/mlp.html'],
        ],
      },
      {
        title: t('Trace a gradient through two weights', 'Suivre un gradient à travers deux poids'),
        lead: t(
          'A sensor reports 2. Your network predicts 4. The correct reading is 6. Both weights contributed. How much should each one change?',
          'Un capteur indique 2. Ton réseau prédit 4. La vraie mesure vaut 6. Deux poids ont contribué. De combien modifier chacun ?',
        ),
        sections: [
          [
            t('Keep an arithmetic trace', 'Garder une trace des calculs'),
            t(
              'Start with x = 2, w = 1 and v = 2. The hidden value h = ReLU(wx) is 2. The prediction p = vh is 4. Write these intermediate results down. Training needs them again on the way back.',
              'Pars de x = 2, w = 1 et v = 2. La valeur cachée h = ReLU(wx) vaut 2. La prédiction p = vh vaut 4. Note ces résultats intermédiaires. L’entraînement en aura besoin sur le chemin du retour.',
            ),
            t(
              'The error e = p − 6 is −2. Choose the **loss** L = e²/2, half the square of the error. It penalizes errors in either direction. The factor 1/2 makes the slope easy to read. Here L = 2.',
              'L’erreur e = p − 6 vaut −2. Choisis la **perte** L = e²/2, la moitié du carré de l’erreur. Elle pénalise les erreurs dans les deux sens. Le facteur 1/2 simplifie la pente. Ici L = 2.',
            ),
          ],
          [
            t('Multiply local slopes', 'Multiplier les pentes locales'),
            t(
              'A derivative measures the change in an output per tiny change in one input. Increase p by δ. The loss changes by eδ + δ²/2. Divide by δ and shrink δ toward zero. The slope approaches e, here −2.',
              'Une dérivée mesure la variation de sortie par unité de petite variation d’entrée. Augmente p de δ. La perte varie de eδ + δ²/2. Divise par δ puis rapproche δ de zéro. La pente tend vers e, ici −2.',
            ),
            t(
              'Hold h fixed. Increasing v by δ raises p by hδ. The slope of L with respect to v is therefore e × h = −4. For w, pass through one more link. The ReLU is active, so h changes at rate x. The **chain rule** gives e × v × x = −8.',
              'Garde h fixe. Augmenter v de δ fait monter p de hδ. La pente de L par rapport à v vaut donc e × h = −4. Pour w, remonte un lien de plus. La ReLU est active et h varie au taux x. La **règle de la chaîne** donne e × v × x = −8.',
            ),
            t(
              'Backpropagation reuses the slope at each intermediate value. If one value feeds several paths to the loss, add their contributions. The collection of slopes for all trainable parameters is the gradient.',
              'La rétropropagation réutilise la pente obtenue à chaque intermédiaire. Quand une valeur alimente plusieurs chemins vers la perte, additionne leurs contributions. L’ensemble des pentes pour les paramètres à apprendre forme le gradient.',
            ),
          ],
          [
            t('Apply a simultaneous update', 'Modifier les poids ensemble'),
            t(
              'Gradient descent subtracts rate × slope from each old weight. With rate 0.05, w becomes 1.4 and v becomes 2.2. Compute both slopes using the original weights. A new forward pass gives 2 × 1.4 × 2.2 = 6.16. The loss is 0.0128.',
              'La descente de gradient soustrait taux × pente à chaque ancien poids. Au taux de 0,05, w passe à 1,4 et v à 2,2. Calcule les deux pentes avec les poids de départ. Un nouveau passage donne 2 × 1,4 × 2,2 = 6,16. La perte vaut 0,0128.',
            ),
            t(
              'On a large GPU, keeping every activation may fill memory. Checkpointing keeps selected values and recomputes the missing ones during backpropagation. That trades extra arithmetic for a smaller memory footprint.',
              'Sur un gros GPU, conserver toutes les activations peut remplir la mémoire. La technique de checkpointing garde certains résultats et recalcule les autres pendant la rétropropagation. Elle échange du calcul contre de la mémoire.',
            ),
          ],
        ],
        example: [
          t('Check your derivative numerically', 'Vérifier une dérivée par le calcul'),
          t(
            'Keep v = 2. With w = 1.01, p = 4.04 and L = 1.9208. With w = 0.99, p = 3.96 and L = 2.0808.',
            'Garde v = 2. Avec w = 1,01, p = 4,04 et L = 1,9208. Avec w = 0,99, p = 3,96 et L = 2,0808.',
          ),
          t(
            'Divide the loss difference by 0.02. You recover −8. In general this central difference is an approximation. Avoid testing at a kink such as the origin of ReLU.',
            'Divise la différence des pertes par 0,02. Tu retrouves −8. Cette différence centrée est en général une approximation. Évite un point anguleux comme l’origine de ReLU.',
          ),
        ],
        trap: t(
          'At w < 0 the ReLU blocks this example. Its local derivative is zero. Here both weight gradients vanish despite a large error. At w = 0 we use a derivative of zero by convention.',
          'Avec w < 0, la ReLU bloque cet exemple. Sa dérivée locale vaut zéro. Les deux gradients s’annulent ici malgré une grande erreur. En w = 0, on choisit une dérivée nulle par convention.',
        ),
        lab: {
          title: t('How far should the weights move?', 'Jusqu’où déplacer les poids ?'),
          task: t(
            'Try rates 0.05 and 0.2 with w = 1 and v = 2. Then make w negative. Which failure does lowering the rate fix?',
            'Essaie les taux 0,05 et 0,2 pour w = 1 et v = 2. Rends ensuite w négatif. Quel échec peux-tu corriger en réduisant le taux ?',
          ),
          controls: [
            ['w', '', -1, 2, 0.25, 1],
            ['v', '', 0.5, 3, 0.25, 2],
            [t('Learning rate', 'Taux d’apprentissage'), '', 0, 0.25, 0.01, 0.05],
          ],
          calc: (w, v, r) => {
            const a = train(w, v, r)
            return [a.dw, a.dv, a.loss, a.after]
          },
          metrics: [
            ['∂L/∂w', ''],
            ['∂L/∂v', ''],
            [t('Initial loss', 'Perte initiale'), ''],
            [t('New loss', 'Nouvelle perte'), ''],
          ],
          explain: (w, v, r) => {
            const a = train(w, v, r)
            return (
              'w′ = ' +
              f(a.nextW) +
              ', v′ = ' +
              f(a.nextV) +
              ', p′ = ' +
              f(a.next) +
              '. ' +
              (w <= 0
                ? t('Both slopes are zero.', 'Les deux pentes sont nulles.')
                : t('Apply both changes together.', 'Applique les deux changements ensemble.'))
            )
          },
          answer: t(
            'At 0.05 the loss drops to 0.0128. At 0.2 the prediction jumps to 14.56 and the loss reaches 36.6368. A smaller step can fix overshooting. With a blocked ReLU and zero gradients, changing only the rate has no effect.',
            'À 0,05 la perte tombe à 0,0128. À 0,2 la prédiction atteint 14,56 et la perte 36,6368. Un pas plus petit peut corriger le dépassement. Avec une ReLU bloquée et des gradients nuls, modifier le taux ne change rien.',
          ),
        },
        quiz: [
          [
            t(
              'For x = 2, w = 1, v = 2 and target 6, what is ∂L/∂v?',
              'Pour x = 2, w = 1, v = 2 et une cible de 6, que vaut ∂L/∂v ?',
            ),
            -4,
            '',
            t('Multiply the error by h.', 'Multiplie l’erreur par h.'),
            '(4 − 6) × 2 = −4.',
          ],
          [
            t(
              'If w starts at 1 and ∂L/∂w = −8, what is w after one step of 0.1?',
              'Si w démarre à 1 et ∂L/∂w = −8, que vaut w après un pas de 0,1 ?',
            ),
            1.8,
            '',
            t('Subtract the scaled derivative.', 'Soustrais la dérivée multipliée par le taux.'),
            t('1 − 0.1 × (−8) = 1.8.', '1 − 0,1 × (−8) = 1,8.'),
          ],
        ],
        recall: [
          t('Why save h for the backward pass?', 'Pourquoi garder h pour le retour ?'),
          t(
            'The derivative with respect to v uses the earlier h. Store h or recompute it from the same inputs and old weights.',
            'La dérivée par rapport à v utilise la valeur précédente de h. Conserve-la ou recalcule-la avec les mêmes entrées et anciens poids.',
          ),
        ],
        terms: [
          [t('Gradient', 'Gradient'), t('Vector of partial derivatives.', 'Vecteur des dérivées partielles.')],
          [
            t('Backpropagation', 'Rétropropagation'),
            t(
              'Compute derivatives by walking backward through a computation graph.',
              'Calculer les dérivées en remontant le graphe des opérations.',
            ),
          ],
        ],
        refs: [
          ['Dive into Deep Learning · Backpropagation', books + 'chapter_multilayer-perceptrons/backprop.html'],
          mlp,
        ],
      },
      {
        title: t('Recognize overfitting', 'Reconnaître le surapprentissage'),
        lead: t(
          'Make a curve hit every training point. Then check its predictions between those points.',
          'Fais passer une courbe par tous les points d’entraînement. Vérifie ensuite ses prédictions entre ces points.',
        ),
        sections: [
          [
            t('Three sets, three decisions', 'Trois jeux pour trois décisions'),
            t(
              'Suppose you predict a temperature from a sensor voltage. Split the examples before fitting anything. The **training set** determines the weights. The **validation set** helps choose a model, its learning rate and when to stop.',
              'Tu prédis une température à partir de la tension d’un capteur. Sépare les exemples avant tout ajustement. Les données d’**entraînement** déterminent les poids. La **validation** sert à choisir le modèle, le taux et le moment où arrêter.',
            ),
            t(
              'Freeze those choices before opening the **test set**. It estimates performance on unseen cases from the population it represents. Choosing another model after inspecting this score turns the test into another validation set.',
              'Fige ces choix avant d’ouvrir le **test**. Il estime les performances sur de nouveaux cas de la population qu’il représente. Choisir un autre modèle après avoir regardé ce score transforme le test en nouvelle validation.',
            ),
          ],
          [
            t('Fit one bad reading', 'Ajuster une mauvaise mesure'),
            t(
              'We secretly generated the true readings with 2 + x. At x = −1, 0, 1 we recorded 1, 4, 3. The middle reading contains an error of 2. Fit the family p(x) = 2 + x + a(1 − x²). The knob a bends the curve while leaving both endpoints fixed.',
              'On a généré les vraies valeurs avec 2 + x. En x = −1, 0 et 1 on a enregistré 1, 4 et 3. La mesure du milieu contient une erreur de 2. Ajuste p(x) = 2 + x + a(1 − x²). Le bouton a courbe la ligne en gardant les deux extrémités fixes.',
            ),
            t(
              'Square each prediction error and take the mean. This **mean squared error** penalizes large misses. Only the middle training point contributes here. For a = 0 the score is 4/3. For a = 2 it is zero.',
              'Élève chaque erreur de prédiction au carré puis prends la moyenne. Cette **erreur quadratique moyenne** pénalise les grands écarts. Seul le point central contribue ici. Pour a = 0, elle vaut 4/3. Pour a = 2, elle vaut zéro.',
            ),
          ],
          [
            t('Check what transfers', 'Vérifier ce qui se généralise'),
            t(
              'Two clean validation readings at x = ±0.5 depart from the bent curve by 0.75a each in magnitude. Increasing a toward 2 improves the fit to training data while validation gets worse. That divergence is a sign of **overfitting**.',
              'Deux mesures de validation propres en x = ±0,5 s’écartent chacune de la courbe de 0,75a en valeur absolue. En augmentant a de 0 vers 2, l’erreur baisse à l’entraînement et monte en validation. Cette divergence signale un **surapprentissage**.',
            ),
            t(
              'That diagnosis uses knowledge of the clean signal. In practice, a new sensor might follow a different curve. Collect independent examples, inspect residuals by machine and compare against a simple baseline before buying more compute.',
              'Ce diagnostic utilise le signal propre connu. En pratique, un nouveau capteur pourrait suivre une autre courbe. Collecte des exemples indépendants, examine les écarts par machine et compare à une référence simple avant d’acheter plus de calcul.',
            ),
          ],
        ],
        example: [
          t('A test that looks too easy', 'Un test trop facile'),
          t(
            'Your line records 20 frames of each box. A random split by frame lets the model recognize the exact same scratches in training and test. Group frames by box before splitting.',
            'Ta ligne prend 20 photos par boîte. Une séparation aléatoire par photo laisse le modèle reconnaître les mêmes rayures à l’entraînement et au test. Regroupe les photos par boîte avant de séparer les données.',
          ),
          t(
            'For deployment on a new line, hold out an entire line. For next month’s traffic, hold out later dates. Fit normalization statistics on training data alone, then reuse them elsewhere.',
            'Pour un déploiement sur une autre ligne, réserve une ligne entière. Pour le trafic du mois prochain, réserve les dates ultérieures. Estime la normalisation sur l’entraînement seul puis applique-la partout.',
          ),
        ],
        trap: t(
          'A tiny validation set gives a noisy ranking. Repeat the comparison on multiple suitable splits if data permits. Keep the final test separate.',
          'Un petit jeu de validation rend le classement incertain. Si possible, répète la comparaison sur plusieurs découpages adaptés. Garde le test final à part.',
        ),
        lab: {
          title: t('Chase a noisy point', 'Suivre un point bruité'),
          task: t(
            'Set the middle measurement error n to 2. Try a = 0, 1 and 2. Choose by validation error. Now remove the noise and repeat.',
            'Règle l’erreur n du point central sur 2. Essaie a = 0, 1 et 2. Choisis selon l’erreur de validation. Retire le bruit et recommence.',
          ),
          controls: [
            [t('Bend a', 'Courbure a'), '', 0, 3, 0.25, 1],
            [t('Noise n', 'Bruit n'), '', 0, 3, 0.25, 2],
          ],
          calc: (a, n) => [(n - a) ** 2 / 3, (0.75 * a) ** 2],
          metrics: [
            [t('Training MSE', 'Erreur quadratique moyenne en entraînement'), ''],
            [t('Validation MSE', 'Erreur quadratique moyenne en validation'), ''],
          ],
          explain: (a, n) =>
            t('Middle prediction ', 'Prédiction centrale ') +
            f(2 + a) +
            t(' versus reading ', ' pour une mesure de ') +
            f(2 + n) +
            t('. Validation residual at either point is ', '. L’écart sur chaque point de validation vaut ') +
            f(0.75 * a) +
            '.',
          answer: t(
            'Validation picks a = 0. At a = 2, the training error is zero and validation error is 2.25. With clean data, both errors are smallest at zero bend.',
            'La validation choisit a = 0. À a = 2, l’erreur d’entraînement vaut zéro et celle de validation 2,25. Sans bruit, les deux erreurs sont minimales sans courbure.',
          ),
        },
        quiz: [
          [
            t(
              'Predictions are 1 and 5. Targets are 2 and 3. What is the mean squared error?',
              'Prédictions 1 et 5, cibles 2 et 3. Quelle est l’erreur quadratique moyenne ?',
            ),
            2.5,
            '',
            t('Square before averaging.', 'Prends les carrés avant la moyenne.'),
            t('(1 + 4) / 2 = 2.5.', '(1 + 4) / 2 = 2,5.'),
          ],
          [
            t(
              'How many model choices should rely on the final test score?',
              'Combien de choix du modèle doivent dépendre du score de test final ?',
            ),
            0,
            '',
            t('Reserve the test for evaluation.', 'Réserve le test à l’évaluation.'),
            t('Use validation to select a model.', 'Utilise la validation pour sélectionner un modèle.'),
          ],
        ],
        recall: [
          t('Why might scaling up the model hurt?', 'Pourquoi agrandir le modèle peut-il nuire ?'),
          t(
            'Additional capacity can fit irrelevant details. Compare validation curves on representative independent data.',
            'La capacité supplémentaire peut servir à retenir des détails inutiles. Compare les courbes de validation sur des données indépendantes et représentatives.',
          ),
        ],
        terms: [
          [
            t('Generalization', 'Généralisation'),
            t('Performance on new examples.', 'Performance sur de nouveaux exemples.'),
          ],
          [
            t('Leakage', 'Fuite de données'),
            t(
              'Information unavailable at prediction time influences training or evaluation.',
              'Une information indisponible au moment de prédire influence l’entraînement ou l’évaluation.',
            ),
          ],
        ],
        refs: [
          ['scikit-learn · Cross-validation', 'https://scikit-learn.org/stable/modules/cross_validation.html'],
          [
            'Google ML Crash Course · Overfitting',
            'https://developers.google.com/machine-learning/crash-course/overfitting/overfitting',
          ],
        ],
      },
      {
        title: t('A filter, a memory or a tree?', 'Un filtre, une mémoire ou un arbre ?'),
        lead: t(
          'One line of five pixels can be a signal, a sequence or a table row. See what each design assumes.',
          'Une rangée de cinq pixels peut être un signal, une séquence ou une ligne de tableau. Observe les hypothèses de chaque architecture.',
        ),
        sections: [
          [
            t('Look for an edge anywhere', 'Chercher un bord partout'),
            t(
              'Scan 0 0 1 1 0, where 1 is a dark pixel, with two weights [−1, +1]. At every position subtract the left pixel from the right. Moving one step at a time yields [0, 1, 0, −1]. A positive value marks a rising edge, the start of a dark stripe. Use the largest value to detect one anywhere on this line.',
              'Balaie 0 0 1 1 0, où 1 est un pixel foncé, avec les poids [−1, +1]. À chaque position, soustrais le pixel gauche du pixel droit. En avançant d’un cran, tu obtiens [0, 1, 0, −1]. Une valeur positive marque une montée, le début d’une bande foncée. Le maximum détecte une montée où qu’elle soit sur la rangée.',
            ),
            t(
              'A **convolutional layer** reuses one filter across locations. Libraries usually compute cross-correlation, keeping weights in the order above. Training can learn those weights. This design favors local patterns that repeat, an **inductive bias**.',
              'Une **couche convolutive** réutilise un filtre à plusieurs endroits. Les bibliothèques calculent généralement une corrélation croisée et gardent l’ordre des poids ci-dessus. L’entraînement peut apprendre ces poids. Cette architecture privilégie les motifs locaux répétés. On parle de **biais inductif**.',
            ),
          ],
          [
            t('Remember previous samples', 'Retenir les mesures précédentes'),
            t(
              'Read the same bits in time order. Start with state h = 0. At every sample replace h with 0.5h + x. The successive states are 0, 0, 1, 1.5 and 0.75. A 1 from two steps ago contributes only 0.25 now.',
              'Lis les mêmes bits dans le temps. Pars de l’état h = 0. À chaque mesure, remplace h par 0,5h + x. Les états successifs valent 0, 0, 1, 1,5 et 0,75. Un 1 reçu deux pas plus tôt contribue maintenant pour 0,25.',
            ),
            t(
              'This simple linear recurrence compresses the past into one value. A **recurrent neural network** can learn vector updates with nonlinearities. The ordinary step-by-step computation needs the previous state. Independent sequences can still run in parallel.',
              'Cette récurrence linéaire résume le passé en une valeur. Un **réseau de neurones récurrent** peut apprendre des mises à jour non linéaires de vecteurs. Le calcul pas à pas classique exige l’état précédent. On peut traiter plusieurs séquences indépendantes en parallèle.',
            ),
          ],
          [
            t('Ask a sequence of questions', 'Poser une suite de questions'),
            t(
              'A **decision tree** splits rows by simple tests. If pixel 2 is 1, return 0. Otherwise return pixel 3. This particular tree detects a rise only from position 2 to 3. Moving the edge changes its answer.',
              'Un **arbre de décision** sépare les lignes par des tests simples. Si le pixel 2 vaut 1, renvoie 0. Sinon, renvoie le pixel 3. Cet arbre détecte une montée seulement de la position 2 à 3. Déplacer le bord modifie sa réponse.',
            ),
            t(
              'A tree can learn splits on named features such as voltage or age. It can test several positions with more branches. Compare models on a held-out set that includes likely shifts. Measure latency on the actual device too.',
              'Un arbre peut apprendre des seuils sur des variables comme la tension ou l’âge. Avec plus de branches il peut tester plusieurs positions. Compare les modèles sur un jeu réservé incluant les décalages probables. Mesure aussi la latence sur l’appareil cible.',
            ),
          ],
        ],
        example: [
          t('Move the edge one step left', 'Déplacer le bord d’un cran à gauche'),
          t(
            'For 0 1 1 0 0 the filter gives [1, 0, −1, 0]. Its maximum stays at 1. The tree now returns 0. The final recurrent state drops to 0.375 because the last 1 arrived earlier.',
            'Pour 0 1 1 0 0, le filtre donne [1, 0, −1, 0]. Son maximum reste à 1. L’arbre renvoie maintenant 0. L’état final tombe à 0,375 car le dernier 1 arrive plus tôt.',
          ),
          t(
            'If the task needs the exact location, keeping only the maximum loses information. Attention offers another choice. It can mix positions with weights computed from their content. In language models, that flexibility has a memory cost.',
            'Si la tâche exige la position exacte, garder seulement le maximum perd de l’information. L’attention offre un autre choix. Elle peut mélanger les positions selon leur contenu. Dans les modèles de langage, cette souplesse a un coût mémoire.',
          ),
        ],
        trap: t(
          'Fewer parameters do not guarantee lower latency. The same filter still runs at every position. Memory traffic and hardware utilization matter.',
          'Réduire le nombre de paramètres ne garantit aucune baisse de latence. Le filtre sert à chaque position. Les transferts mémoire et l’utilisation du matériel comptent.',
        ),
        lab: {
          title: t('Count reused weights', 'Compter les poids réutilisés'),
          task: t(
            'Compare one shared filter with a dense layer of equal output width. Use one channel, one bias per filter or dense output, stride one and no padding. Double the signal length.',
            'Compare un filtre partagé à une couche dense de même largeur de sortie. Prends un canal, un biais par filtre ou sortie dense, un pas de un et aucune bordure ajoutée. Double la longueur du signal.',
          ),
          controls: [
            [t('Length L', 'Longueur L'), '', 5, 100, 1, 5],
            [t('Filter width k', 'Largeur du filtre k'), '', 1, 5, 1, 2],
          ],
          calc: (l, k) => [l - k + 1, k + 1, (l + 1) * (l - k + 1), k * (l - k + 1)],
          metrics: [
            [t('Outputs', 'Sorties'), ''],
            [t('Filter parameters', 'Paramètres du filtre'), ''],
            [t('Dense parameters', 'Paramètres denses'), ''],
            [t('Filter products', 'Produits du filtre'), ''],
          ],
          explain: (l, k) =>
            l +
            ' − ' +
            k +
            ' + 1 = ' +
            (l - k + 1) +
            t(' valid windows. Each uses the same ', ' fenêtres valides. Chacune utilise les mêmes ') +
            k +
            t(' weights.', ' poids.'),
          answer: t(
            'For k = 2 and L = 5, the filter has 3 parameters and the dense layer has 24. At L = 10, the counts are 3 and 99. Filter products rise from 8 to 18.',
            'Pour k = 2 et L = 5, le filtre a 3 paramètres et la couche dense en a 24. À L = 10, les comptes passent à 3 et 99. Les produits du filtre passent de 8 à 18.',
          ),
        },
        quiz: [
          [
            t(
              'How many valid windows of width 3 fit a length of 9 at stride 1?',
              'Combien de fenêtres de largeur 3 tiennent sur une longueur de 9 au pas de 1 ?',
            ),
            7,
            '',
            t('Count starting positions.', 'Compte les positions de départ.'),
            '9 − 3 + 1 = 7.',
          ],
          [
            t(
              'Start at zero. Read 1, 0, 0 with h ← h/2 + x. Final h?',
              'Pars de zéro. Lis 1, 0, 0 avec h ← h/2 + x. Valeur finale de h ?',
            ),
            0.25,
            '',
            t('Apply three updates.', 'Applique trois mises à jour.'),
            t('1 → 0.5 → 0.25.', '1 → 0,5 → 0,25.'),
          ],
        ],
        recall: [
          t(
            'How can you test whether the position of a feature matters?',
            'Comment tester si la position d’un motif compte ?',
          ),
          t(
            'Move the same pattern to other valid positions. Compare predictions with the labels the task requires.',
            'Déplace le même motif vers d’autres positions valides. Compare les prédictions aux étiquettes attendues.',
          ),
        ],
        terms: [
          [
            t('Kernel', 'Noyau'),
            t('Weights applied to one local window.', 'Poids appliqués à une fenêtre locale.'),
          ],
          [
            t('Hidden state', 'État caché'),
            t('Summary passed to the next step.', 'Résumé transmis au pas suivant.'),
          ],
        ],
        refs: [
          [
            'Dive into Deep Learning · Convolutions',
            books + 'chapter_convolutional-neural-networks/conv-layer.html',
          ],
          [
            'Dive into Deep Learning · Recurrent Neural Networks',
            books + 'chapter_recurrent-neural-networks/rnn.html',
          ],
          ['scikit-learn · Decision Trees', 'https://scikit-learn.org/stable/modules/tree.html'],
        ],
      },
    ],
  }
}

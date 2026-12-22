export function multimodal(en) {
  const t = (a, b) => (en ? a : b)
  const patches = (s, p) => Math.floor(s / p) ** 2
  const cosine = (x, y) => x / Math.hypot(x, y)
  const arxiv = (id) => 'https://arxiv.org/abs/' + id
  const vit = ['Dosovitskiy et al. · An Image is Worth 16x16 Words', arxiv('2010.11929')]
  const clip = ['Radford et al. · CLIP', arxiv('2103.00020')]
  const llava = ['Liu et al. · Visual Instruction Tuning', arxiv('2304.08485')]
  const ddpm = ['Ho et al. · Denoising Diffusion Probabilistic Models', arxiv('2006.11239')]
  const f = (x) => x.toLocaleString(en ? 'en-US' : 'fr-FR', { maximumFractionDigits: 3 })
  return {
    title: t('Vision and multimodal models', 'Vision et modèles multimodaux'),
    intro: t(
      'Turn pixels into vectors, connect images with text and reconstruct a signal step by step.',
      'Transforme les pixels en vecteurs, relie image et texte et reconstruis un signal par étapes.',
    ),
    caseTitle: t('Read a gauge from a photo', 'Lire un cadran en photo'),
    brief: t(
      'A field technician asks about a red needle. Two cameras show the same dial. You have 512 context slots, including 100 for the question and answer. Each 224 × 224 image uses 16 × 16 patches. Assume one visual token per patch.',
      'Un technicien veut connaître la position d’une aiguille rouge. Deux caméras filment le cadran. Tu as 512 places de contexte, dont 100 pour la question et la réponse. Chaque image de 224 × 224 pixels utilise des carrés de 16 × 16. Compte un token visuel par carré.',
    ),
    steps: [
      [
        t(
          'Can both images fit? Repeat with 8-pixel patches.',
          'Les deux images tiennent-elles ? Recommence avec un côté de 8 pixels.',
        ),
        t('Divide along each side.', 'Divise sur chaque axe.'),
        t(
          'Two images use 392 slots. Total 492 leaves 20 free. Smaller patches raise this to 2 × 784 + 100 = 1,668.',
          'Les images occupent 392 places. Le total de 492 en laisse 20. Avec les petits carrés, il faut 2 × 784 + 100 = 1 668 places.',
        ),
      ],
      [
        t(
          'A caption matches the dial but reverses the needle. How could a matching score miss this?',
          'La légende reconnaît le cadran mais inverse l’aiguille. Pourquoi un bon score peut-il laisser passer cela ?',
        ),
        t('Keep the object and vary a single relation.', 'Garde l’objet et change une relation.'),
        t(
          'Global image similarity can track the object and miss its orientation. Compare caption pairs that differ only by left and right, with balanced positions.',
          'La similarité globale peut suivre l’objet et manquer son orientation. Compare des paires de légendes où seuls gauche et droite changent, en équilibrant les positions.',
        ),
      ],
      [
        t(
          'Design a cheaper test before adding more GPUs.',
          'Propose un essai moins coûteux avant d’ajouter des GPU.',
        ),
        t('Keep the answer budget and compare crops.', 'Fixe la place des réponses et compare les recadrages.'),
        t(
          'Compare a full image plus close crop with two views at fixed token count. On unseen dials measure reading error, abstentions and latency. Check for lost scale markings.',
          'Compare une vue entière et un gros plan à deux vues entières pour le même nombre de tokens. Sur des cadrans inédits, mesure erreur de lecture, abstentions et latence. Vérifie les graduations perdues.',
        ),
      ],
    ],
    lessons: [
      {
        title: t('Turn pixels into tokens', 'Des pixels aux tokens'),
        lead: t(
          'A camera produces numbers on a grid. How does a Transformer read that grid without losing the location of the needle?',
          'La caméra produit une grille de nombres. Comment un Transformer lit-il cette grille sans perdre la position de l’aiguille ?',
        ),
        sections: [
          [
            t('Name the axes', 'Nommer les axes'),
            t(
              'An RGB image has height, width and three color channels. At each location, three numbers describe red, green and blue. A batch adds a fourth axis. Trace one pixel to its three values before flattening anything.',
              'Une image RVB possède une hauteur, une largeur et trois canaux. À chaque position, trois nombres décrivent rouge, vert et bleu. Un lot ajoute un quatrième axe. Suis un pixel jusqu’à ses trois valeurs avant de tout aplatir.',
            ),
            t(
              'A convolution slides a small filter over the grid. Sharing the same weights helps find a local pattern in different places. A basic Vision Transformer starts by dividing the image into non-overlapping squares called patches.',
              'Une convolution déplace un petit filtre sur la grille. Réutiliser les mêmes poids permet de détecter un motif local à plusieurs endroits. Un Vision Transformer classique commence par découper des carrés sans recouvrement, les patches.',
            ),
          ],
          [
            t('Make one vector per patch', 'Former un vecteur par patch'),
            t(
              'Flatten a 16 × 16 patch: lay all its values in one row. Three channels of 256 values give 768 numbers. Multiply that row by a learned 768 × D matrix and add a bias. The result has D coordinates, just like a word embedding of width D. Every patch uses the same matrix.',
              'Aplatis un carré de 16 × 16 pixels : range toutes ses valeurs sur une seule ligne. Trois canaux de 256 valeurs donnent 768 nombres. Multiplie la ligne par une matrice apprise de 768 × D, puis ajoute un biais. Le résultat a D coordonnées, comme un vecteur de mot de largeur D. Chaque carré emploie la même matrice.',
            ),
            t(
              'This linear projection is also a convolution with kernel size and stride equal to the patch side. The Transformer can then exchange information across distant locations.',
              'Cette projection linéaire équivaut aussi à une convolution dont le noyau et le pas ont le côté du carré. Le Transformer peut ensuite échanger des informations entre endroits éloignés.',
            ),
          ],
          [
            t('Preserve position', 'Conserver la position'),
            t(
              'Shuffle the patches: their vectors do not change. Without position information, self-attention alone cannot tell where a patch belonged. So each vector receives a learned position vector, one per place. A classification token can collect information from the whole sequence. We omit it in our counts.',
              'Mélange les carrés : leurs vecteurs ne changent pas. Sans indication de position, l’attention seule ne retrouve pas la place d’origine. On ajoute donc à chaque vecteur un vecteur de position appris, un par emplacement. Un token de classification peut rassembler l’information de toute la suite. On l’omet dans nos calculs.',
            ),
          ],
        ],
        example: [
          t('Pay for detail', 'Payer le détail'),
          t(
            '224 / 16 = 14 patches on a side. Squaring gives 196. Halve the patch side and the count becomes 784. A dense score matrix grows from 38,416 to 614,656 entries per head.',
            '224 / 16 = 14 carrés sur un côté. Au carré, 196. Divise le côté du patch par deux et tu obtiens 784. Une matrice dense de scores passe de 38 416 à 614 656 entrées par tête.',
          ),
        ],
        trap: t(
          'Sixteen times more score entries does not imply sixteen times longer end-to-end latency. Projections, memory and kernel efficiency also matter.',
          'Seize fois plus de scores ne multiplie pas nécessairement la latence totale par seize. Les projections, la mémoire et l’efficacité des noyaux comptent aussi.',
        ),
        lab: {
          title: t('Count the comparisons', 'Compter les comparaisons'),
          task: t(
            'Hold image size fixed. Halve patch width. Predict which two quantities grow and which shrinks. Ignore incomplete borders.',
            'Fixe la taille de l’image. Divise par deux le côté du patch. Prédis ce qui grandit et ce qui diminue. Ignore les bords incomplets.',
          ),
          controls: [
            [t('Image side', 'Côté image'), 'px', 128, 512, 32, 224],
            [t('Patch side', 'Côté patch'), 'px', 8, 32, 8, 16],
          ],
          calc: (s, p) => [patches(s, p), 3 * p * p, patches(s, p) ** 2],
          metrics: [
            [t('Patches', 'Carrés'), ''],
            [t('Inputs per patch', 'Entrées par patch'), ''],
            [t('Scores per head', 'Scores par tête'), ''],
          ],
          explain: (s, p) =>
            t('Whole patches per side = ', 'Carrés entiers par côté = ') +
            Math.floor(s / p) +
            t('. Unused pixels per side = ', '. Pixels non utilisés par côté = ') +
            (s % p) +
            '.',
          answer: t(
            'At 224 px, switching from 16 to 8 multiplies patch count by four and dense score count by sixteen. Each patch has one quarter as many inputs.',
            'À 224 px, passer de 16 à 8 multiplie les patches par quatre et les scores denses par seize. Chaque patch reçoit quatre fois moins de valeurs.',
          ),
        },
        quiz: [
          [
            t(
              'How many 16 × 16 patches cover a 256 × 256 image?',
              'Combien de patches de 16 × 16 dans 256 × 256 ?',
            ),
            256,
            '',
            t('Count one side first.', 'Commence par un côté.'),
            '(256 / 16)² = 256.',
          ],
          [
            t('How many RGB values in an 8 × 8 patch?', 'Combien de valeurs RVB dans 8 × 8 pixels ?'),
            192,
            '',
            t('Three channels.', 'Trois canaux.'),
            '8 × 8 × 3 = 192.',
          ],
        ],
        recall: [
          t('Why add positions?', 'Pourquoi ajouter les positions ?'),
          t(
            'Patch content alone can describe an edge. Position tells us where that edge lies.',
            'Le contenu peut décrire un bord. La position indique où il se trouve.',
          ),
        ],
        terms: [
          ['Patch', t('Local group of pixels.', 'Bloc local de pixels.')],
          ['ViT', 'Vision Transformer'],
        ],
        refs: [vit],
      },
      {
        title: t('Match images and captions', 'Relier images et légendes'),
        lead: t(
          'How can a photo and a sentence be close when their inputs have different units?',
          'Comment rapprocher une photo et une phrase quand leurs entrées ont des unités différentes ?',
        ),
        sections: [
          [
            t('Give each input its own encoder', 'Un encodeur par type de donnée'),
            t(
              'An image encoder converts a photo into a vector. A text encoder does the same for a description. Two unrelated models can produce vectors of the same width without agreeing on the meaning of any direction. Learned projections place both outputs in a shared space, where one direction has one meaning.',
              'Un encodeur transforme la photo en vecteur. Un autre transforme sa description. Deux modèles indépendants peuvent produire des vecteurs de même largeur et donner un sens différent à chaque direction. Des projections apprises placent leurs sorties dans un espace commun, où une direction a un seul sens.',
            ),
          ],
          [
            t('Compare directions', 'Comparer les directions'),
            t(
              'Divide each vector by its length. A vector [3,4] has length √(9 + 16) = 5, so it becomes [0.6,0.8]. The dot product of two normalized vectors is their cosine similarity: the shadow of one arrow, measured along the other. It ranges from −1, opposite directions, to 1, the same direction. The zero vector has no direction.',
              'Divise chaque vecteur par sa longueur. [3 ; 4] mesure √(9 + 16) = 5 et devient [0,6 ; 0,8]. Le produit scalaire de deux vecteurs normalisés est leur similarité cosinus : l’ombre d’une flèche, mesurée le long de l’autre. Elle va de −1, directions opposées, à 1, même direction. Le vecteur nul n’a pas de direction.',
            ),
            t(
              'A larger vector cannot win just by being longer. In the lab, double both coordinates and see what stays fixed.',
              'Un vecteur ne gagne plus grâce à sa seule longueur. Double ses deux coordonnées dans le labo et observe ce qui reste fixe.',
            ),
          ],
          [
            t('Learn from competing pairs', 'Apprendre par contraste'),
            t(
              'For N paired photos and captions, compare every image with every caption. The correct pairs lie on the diagonal. CLIP scales the scores, then uses a classification loss across each row and column. Gradients update both encoders.',
              'Pour N couples photo et légende, compare chaque image à chaque légende. Les bonnes paires occupent la diagonale. CLIP change l’échelle des scores puis applique une perte de classification par ligne et par colonne. Les gradients ajustent les deux encodeurs.',
            ),
            t(
              'A second photo can also match the same description. Treating it as a negative creates a conflicting training signal. Try writing two accurate captions for a single scene.',
              'Une deuxième photo peut aussi correspondre à la même phrase. La traiter comme un contre-exemple crée un signal contradictoire. Essaie d’écrire deux légendes exactes pour la même scène.',
            ),
          ],
        ],
        example: [
          t('Two captions', 'Deux légendes'),
          t(
            'A photo gives [3,4]. Caption A, “a train”, gives [1,0]. Caption B, “a dog”, gives [0,1]. The photo has length 5, so it becomes [0.6,0.8]. Its cosine scores are 0.6 with A and 0.8 with B. B wins. These scores are not probabilities: their sum is 1.4.',
            'Une photo donne [3 ; 4]. La légende A, « un train », donne [1 ; 0]. La légende B, « un chien », donne [0 ; 1]. La photo a une longueur de 5 et devient [0,6 ; 0,8]. Ses cosinus valent 0,6 avec A et 0,8 avec B. B gagne. Ces scores ne sont pas des probabilités : leur somme fait 1,4.',
          ),
        ],
        trap: t(
          'Selecting a caption from candidates and writing one word by word require different operations.',
          'Sélectionner une légende parmi des candidates et la rédiger mot par mot demandent des opérations différentes.',
        ),
        lab: {
          title: t('Rotate a representation', 'Faire pivoter une représentation'),
          task: t(
            'Find two different vectors that tie A and B. Next make B win by changing only x.',
            'Trouve deux vecteurs différents qui donnent une égalité. Puis fais gagner B en changeant seulement x.',
          ),
          controls: [
            ['x', '', 1, 10, 1, 3],
            ['y', '', 1, 10, 1, 4],
          ],
          calc: (x, y) => [Math.hypot(x, y), cosine(x, y), cosine(y, x)],
          metrics: [
            [t('Length', 'Longueur'), ''],
            ['cos A', ''],
            ['cos B', ''],
          ],
          explain: (x, y) =>
            t('Score difference A − B = ', 'Écart des scores A − B = ') + f(cosine(x, y) - cosine(y, x)),
          answer: t(
            'Both [2,2] and [4,4] tie. From [4,4], lower x to 3. B wins because its projection is larger.',
            '[2,2] et [4,4] donnent une égalité. Depuis [4,4], passe x à 3. B gagne car sa projection est plus grande.',
          ),
        },
        quiz: [
          [
            t(
              'How many off-diagonal pairs for 8 matched examples?',
              'Combien de paires hors diagonale pour 8 exemples ?',
            ),
            56,
            '',
            t('Remove the matches.', 'Soustrais les bonnes paires.'),
            '8² − 8 = 56.',
          ],
          [
            t('Cosine of [3,4] with [1,0]?', 'Cosinus entre [3,4] et [1,0] ?'),
            0.6,
            '',
            t('Normalize first.', 'Normalise.'),
            '3 / 5 = 0.6.',
          ],
        ],
        recall: [
          t(
            'Why can two correct descriptions compete?',
            'Pourquoi deux bonnes descriptions peuvent-elles se concurrencer ?',
          ),
          t(
            'A diagonal target assigns one partner per example. Other valid descriptions can appear off that diagonal.',
            'Une cible diagonale impose un seul partenaire. Des descriptions valides peuvent être hors diagonale.',
          ),
        ],
        terms: [
          [
            t('Cosine similarity', 'Similarité cosinus'),
            t('Dot product after unit normalization.', 'Produit scalaire après normalisation à longueur un.'),
          ],
        ],
        refs: [clip],
      },
      {
        title: t('Give a language model eyes', 'Donner des yeux au modèle de langage'),
        lead: t(
          'What happens between a camera frame and the first word of a reply?',
          'Que se passe-t-il entre une image et le premier mot de la réponse ?',
        ),
        sections: [
          [
            t('Build a bridge', 'Construire le lien'),
            t(
              'LLaVA is a model that answers questions about images. In its original design, a vision encoder turns each square of the image into a row of numbers. A learned linear projection, the projector, converts each row to the width that the language model expects. Later designs can use deeper adapters or compress the sequence.',
              'LLaVA est un modèle qui répond à des questions sur des images. Dans sa première version, un encodeur visuel transforme chaque carré de l’image en une ligne de nombres. Une projection linéaire apprise, le projecteur, convertit chaque ligne à la largeur attendue par le modèle de langage. D’autres versions utilisent un adaptateur plus profond ou compriment la séquence.',
            ),
            t(
              'With 196 rows of width 1,024, multiplying by a 1,024 × 4,096 matrix gives 196 rows of width 4,096. This changes the width. The number of rows stays fixed.',
              'Pour 196 lignes de largeur 1 024, multiplie par une matrice 1 024 × 4 096. Tu obtiens 196 lignes de largeur 4 096. Seule la largeur change.',
            ),
          ],
          [
            t('Teach a shared representation', 'Entraîner la projection'),
            t(
              'Matching dimensions only makes the multiplication possible. Training on photos with their captions makes the rows useful. In this first stage, the language model is frozen: its weights do not change. The gradient, the signal that says how to reduce the error, still passes through it and corrects the projector. Then, during instruction tuning, the original LLaVA also updates the language model.',
              'Des dimensions compatibles rendent seulement le calcul possible. C’est l’entraînement sur des photos légendées qui rend les lignes utiles. À cette première étape, le modèle de langage est gelé : ses poids ne changent pas. Le gradient, le signal qui indique comment réduire l’erreur, le traverse quand même et corrige le projecteur. Ensuite, pendant l’apprentissage des consignes, le premier LLaVA ajuste aussi le modèle de langage.',
            ),
          ],
          [
            t('Spend context carefully', 'Répartir le contexte'),
            t(
              'Place the visual rows before the question. Each row takes one place in the context window, just like a text token. Causal attention lets each answer token consult every earlier row. Each retained position also occupies KV cache. A longer visual prefix can increase time to first token and reduce the remaining answer budget.',
              'Place les lignes visuelles avant la question. Chaque ligne prend une place dans la fenêtre de contexte, comme un token de texte. L’attention causale permet à chaque token de réponse de consulter toutes les lignes précédentes. Chaque position conservée occupe aussi le cache KV. Un préfixe visuel plus long peut retarder le premier token et réduire la place disponible pour répondre.',
            ),
            t(
              'Audio can follow a similar path. A waveform becomes time windows and frequency features, an encoder reduces the sequence, then an adapter maps it to language vectors. Check how many audio rows survive per second before sizing the cache.',
              'Le son peut suivre une voie proche. On découpe le signal en fenêtres temporelles, on extrait des fréquences, un encodeur réduit la séquence puis un adaptateur produit des vecteurs de langage. Vérifie le nombre de lignes par seconde avant de dimensionner le cache.',
            ),
          ],
        ],
        example: [
          t('A video clip', 'Un extrait vidéo'),
          t(
            'Eight frames of 196 rows each need 1,568 places. Add 200 for text. Out of 2,048 places, 280 remain. Merge the squares four by four: each frame keeps 49 rows, all eight take 392 places and 1,456 remain. Test whether a brief event, such as a lamp turning on, still survives.',
            'Huit images de 196 lignes demandent 1 568 places. Ajoute 200 pour le texte. Sur 2 048 places, il en reste 280. Réunis les carrés par quatre : chaque image garde 49 lignes, les huit prennent 392 places et il en reste 1 456. Vérifie si un événement bref, comme un voyant qui s’allume, reste visible.',
          ),
        ],
        trap: t(
          'Some architectures use cross-attention to separate image memory. This budget applies to concatenated visual tokens.',
          'Certaines architectures emploient une attention croisée vers une mémoire visuelle séparée. Ce budget vise les tokens visuels concaténés.',
        ),
        lab: {
          title: t('Budget 2,048 slots', 'Répartir 2 048 places'),
          task: t(
            'Fit 12 frames and 200 text tokens. Keep as many rows per frame as possible. Here each position costs 128 KiB of KV storage.',
            'Fais tenir 12 images et 200 tokens de texte. Conserve le plus de lignes possible par image. Ici chaque position coûte 128 Kio de cache KV.',
          ),
          controls: [
            [t('Frames', 'Images'), '', 1, 16, 1, 8],
            [t('Rows per frame', 'Lignes par image'), '', 49, 196, 49, 196],
            [t('Text', 'Texte'), '', 0, 512, 8, 200],
          ],
          calc: (n, r, q) => [n * r + q, 2048 - n * r - q, (n * r + q) / 8],
          metrics: [
            [t('Prefix', 'Préfixe'), ''],
            [t('Slots left', 'Places restantes'), ''],
            ['KV', t('MiB', 'Mio')],
          ],
          explain: (n, r, q) =>
            n * r + q > 2048
              ? t(
                  'Negative space means the prefix already exceeds the window.',
                  'Un solde négatif signifie que le préfixe dépasse déjà la fenêtre.',
                )
              : t(
                  'Each new generated token uses another slot.',
                  'Chaque token généré utilise une place supplémentaire.',
                ),
          answer: t(
            'With 147 rows, 12 × 147 + 200 = 1,964. That leaves 84 slots. At 196 rows the prefix overflows.',
            'Avec 147 lignes, 12 × 147 + 200 = 1 964. Il reste 84 places. Avec 196 lignes le préfixe déborde.',
          ),
        },
        quiz: [
          [
            t(
              'Weight count of a 512 × 2,048 projection without bias?',
              'Poids d’une projection 512 × 2 048 sans biais ?',
            ),
            1048576,
            '',
            t('Multiply dimensions.', 'Multiplie.'),
            '512 × 2,048 = 1,048,576.',
          ],
          [
            t(
              'Free slots after 3 × 196 image rows and 100 text tokens in a 1,024 window?',
              'Places restantes après 3 × 196 lignes et 100 tokens sur 1 024 ?',
            ),
            336,
            '',
            t('Count inputs too.', 'Compte aussi les entrées.'),
            '1024 − 588 − 100 = 336.',
          ],
        ],
        recall: [
          t(
            'Does freezing a model stop the adapter from learning?',
            'Geler un modèle empêche-t-il l’adaptateur d’apprendre ?',
          ),
          t(
            'No. Gradients with respect to inputs can still flow through fixed operations.',
            'Non. Les gradients par rapport aux entrées peuvent traverser des opérations fixes.',
          ),
        ],
        terms: [
          [
            t('Projector', 'Projecteur'),
            t('Learned map between feature spaces.', 'Transformation apprise entre espaces de caractéristiques.'),
          ],
        ],
        refs: [llava, vit],
      },
      {
        title: t('Denoise an image', 'Débruiter une image'),
        lead: t(
          'A language decoder extends a sequence. A diffusion sampler can refine the entire grid at each step. Which work can run in parallel?',
          'Un décodeur de langage prolonge une suite. Un échantillonneur de diffusion peut affiner toute une grille à chaque étape. Quel travail peut se faire en parallèle ?',
        ),
        sections: [
          [
            t('Create training examples', 'Fabriquer des exemples'),
            t(
              'Take a clean signal x, here a photo, and independent standard Gaussian noise ε: one random number per pixel. Choose a time: it sets a, the fraction of signal power that we keep. Form y = √a × x + √(1 − a) × ε. With a = 0.64, this gives y = 0.8 × x + 0.6 × ε, because 0.8 × 0.8 = 0.64 and 0.6 × 0.6 = 0.36. As a falls, the signal becomes harder to distinguish.',
              'Prends un signal propre x, ici une photo, et un bruit gaussien standard indépendant ε : un nombre au hasard par pixel. Choisis un instant : il fixe a, la fraction de puissance du signal que l’on conserve. Forme y = √a × x + √(1 − a) × ε. Avec a = 0,64, cela donne y = 0,8 × x + 0,6 × ε, car 0,8 × 0,8 = 0,64 et 0,6 × 0,6 = 0,36. Quand a diminue, le signal devient difficile à distinguer.',
            ),
          ],
          [
            t('Predict noise', 'Prédire le bruit'),
            t(
              'A common training objective asks a network to predict ε from y and the time. We know the right answer because we drew the noise ourselves. Compare the two, pixel by pixel, then adjust the network to reduce the mean squared error: the average of the squared errors, over many photos, times and noise draws. A conditional model can also use features of a text, such as a description of the picture.',
              'Un objectif courant demande au réseau de prédire ε à partir de y et de l’instant. On connaît la bonne réponse, car on a tiré le bruit soi-même. Compare les deux, pixel par pixel, puis ajuste le réseau pour réduire l’erreur quadratique moyenne : la moyenne des erreurs au carré, sur beaucoup de photos, d’instants et de tirages. Un modèle conditionnel peut aussi utiliser les caractéristiques d’un texte, comme une description de l’image.',
            ),
          ],
          [
            t('Run a sampler', 'Générer par étapes'),
            t(
              'To generate, there is no photo at the start, only random noise. Each prediction is used to compute a less noisy state, according to a schedule that says how much noise remains after each step. Some samplers add fresh noise. Each step depends on the previous one, so the steps run one after the other. Within a step, many pixels or latent features are processed together.',
              'Pour générer, il n’y a pas de photo au départ, seulement un bruit aléatoire. Chaque prédiction sert à calculer un état moins bruité, selon un calendrier qui dit combien de bruit reste après chaque étape. Certains échantillonneurs ajoutent du bruit frais. Une étape dépend de la précédente : les étapes se font donc l’une après l’autre. Dans une étape, de nombreux pixels ou caractéristiques latentes se traitent ensemble.',
            ),
            t(
              'A latent diffusion model first learns a smaller representation. Running the sampler there saves work, then a decoder reconstructs pixels. Fine lettering can suffer from that compression.',
              'Un modèle de diffusion latente apprend une représentation réduite. Il y effectue les étapes pour économiser du calcul puis un décodeur reconstruit les pixels. Les petites lettres peuvent souffrir de cette compression.',
            ),
          ],
        ],
        example: [
          t('Recover one coordinate', 'Retrouver une coordonnée'),
          t(
            'Let x = 1, a = 0.64 and ε = −1. Then y = 0.8 − 0.6 = 0.2. Suppose the network predicts −0.5. Its share in y is 0.6 × (−0.5) = −0.3. Remove it, then divide by 0.8: the clean estimate is (0.2 + 0.3) / 0.8 = 0.625 instead of 1. Inspect the error as the signal fades.',
            'Pose x = 1, a = 0,64 et ε = −1. Alors y = 0,8 − 0,6 = 0,2. Suppose que le réseau prédit −0,5. Sa part dans y vaut 0,6 × (−0,5) = −0,3. Retire-la, puis divise par 0,8 : la reconstruction vaut (0,2 + 0,3) / 0,8 = 0,625 au lieu de 1. Observe l’erreur quand le signal faiblit.',
          ),
        ],
        trap: t(
          'Our animation reveals a known image with synthetic noise. A trained generator has no original to consult. The scalar calculation illustrates one estimate, outside the full sampling loop.',
          'L’animation révèle une image connue avec un bruit synthétique. Un générateur entraîné ne dispose pas d’un original. Le calcul scalaire illustre une estimation isolée.',
        ),
        lab: {
          title: t('Amplify an error', 'Amplifier une erreur'),
          task: t(
            'Hold noise at −1 and x at 1. Keep the same prediction error. Compare 64% and 4% signal power.',
            'Fixe le bruit à −1 et x à 1. Garde la même erreur de prédiction. Compare 64 % et 4 % de signal.',
          ),
          controls: [
            [t('Signal power', 'Puissance du signal'), '%', 1, 99, 1, 64],
            [t('Predicted noise', 'Bruit prédit'), '', -2, 2, 0.1, -0.5],
          ],
          calc: (p, e) => {
            const u = Math.sqrt(p / 100),
              v = Math.sqrt(1 - p / 100),
              y = u - v,
              x = (y - v * e) / u
            return [y, x, Math.abs(1 - x)]
          },
          metrics: [
            [t('Observation', 'Observation'), ''],
            [t('Estimate', 'Estimation'), ''],
            [t('Absolute error', 'Erreur absolue'), ''],
          ],
          explain: (p) => t('Error multiplier = ', 'Multiplicateur d’erreur = ') + f(Math.sqrt((100 - p) / p)),
          answer: t(
            'For a noise error of 0.5, reconstruction error rises from 0.375 to about 2.45. Dividing by a small signal coefficient amplifies error.',
            'Pour une erreur de bruit de 0,5, l’erreur de reconstruction passe de 0,375 à environ 2,45. Diviser par un petit coefficient amplifie l’erreur.',
          ),
        },
        quiz: [
          [
            t('Signal coefficient √a when a = 0.36?', 'Coefficient √a pour a = 0,36 ?'),
            0.6,
            '',
            t('Find a number whose square is 0.36.', 'Cherche le nombre positif dont le carré vaut 0,36.'),
            '0.6 × 0.6 = 0.36.',
          ],
          [
            t(
              'Twenty sequential steps at 12 ms each, excluding other work?',
              'Vingt étapes en série à 12 ms, hors autres coûts ?',
            ),
            240,
            'ms',
            t('Add all durations.', 'Additionne les durées.'),
            '20 × 12 = 240 ms.',
          ],
        ],
        recall: [
          t('Where is the parallelism?', 'Où est le parallélisme ?'),
          t(
            'Many spatial positions within one step can run together. The next step uses the new state.',
            'Les positions spatiales d’une étape peuvent avancer ensemble. L’étape suivante utilise le nouvel état.',
          ),
        ],
        terms: [
          [
            t('Denoising', 'Débruitage'),
            t(
              'Estimating a cleaner signal from a noisy observation.',
              'Estimer un signal plus propre à partir d’une observation bruitée.',
            ),
          ],
        ],
        refs: [ddpm],
      },
    ],
  }
}

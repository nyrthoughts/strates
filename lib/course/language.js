// One running example, a fictional bike rental service called Lilo.
// Both languages share every numerical assumption and every scored answer.
export function language(en = false) {
  const t = (fr, english) => (en ? english : fr)
  const f = (n) => n.toLocaleString(en ? 'en-US' : 'fr-FR', { maximumFractionDigits: 3 })
  const bits = (p) => -Math.log2(p / 100)
  function distribution(temp, mass) {
    const w = [6, 3, 1].map((x) => x ** (1 / temp))
    const sum = w.reduce((a, b) => a + b)
    let selected = 1,
      total = w[0]
    while (selected < 3 && total / sum + 1e-12 < mass / 100) total += w[selected++]
    return [(100 * w[0]) / total, selected, (100 * total) / sum]
  }
  function preference(delta, beta) {
    const margin = delta * beta
    return [100 / (1 + Math.exp(-margin)), Math.log1p(Math.exp(-margin)), Math.exp(delta)]
  }
  return {
    title: t('Construire un modèle de langage', 'Building a language model'),
    intro: t(
      'Entraîne un petit décodeur sur papier, puis teste ses réponses pour Lilo, un service fictif de location de vélos.',
      'Train a tiny decoder on paper, then test its answers for Lilo, a fictional bike rental service.',
    ),
    caseTitle: t('Autoriser les réponses sur les tarifs', 'Decide when the assistant can quote prices'),
    brief: t(
      'Lilo passe de 6 à 8 euros par jour à Lyon le 1er mai. À Lille, le prix reste à 6 euros. Le modèle de base date de mars. Tu dois choisir comment répondre en juin. Chaque réponse doit donner la ville, la date et une source ou demander la précision manquante.',
      'On May 1, Lilo raises its daily price in Lyon from €6 to €8. Lille stays at €6. The base model dates from March. Design a June rollout. Every answer must include city, date and source, or ask for the missing detail.',
    ),
    steps: [
      [
        t(
          'Le test contient 120 conversations. Vingt sont des copies du corpus d’entraînement. Le modèle réussit les 20 copies et 74 autres. Calcule les deux scores. Comment reconstruire le test ?',
          'Of 120 test conversations, 20 are copies of training examples. The model gets all 20 copies and 74 others right. Compute both scores. How should you rebuild the test?',
        ),
        t(
          'Retire les copies du numérateur et du dénominateur.',
          'Remove copies from both numerator and denominator.',
        ),
        t(
          'Le score apparent est 94 ÷ 120 ≈ 78,3 %. Il reste 74 ÷ 100 = 74 %. Regroupe chaque dossier et ses variantes dans un seul jeu. Réserve des cas récents, avec les deux villes et des dates avant et après le changement.',
          'The apparent score is 94 ÷ 120 ≈ 78.3%. The clean score is 74 ÷ 100 = 74%. Keep each case and all of its variants in one split. Reserve fresh examples covering both cities and dates before and after the change.',
        ),
      ],
      [
        t(
          'Le modèle double de taille et sa perte de validation baisse. Il donne encore 6 euros à Lyon en juin. Quelle expérience départage un défaut de connaissance et un défaut de lecture ?',
          'A model twice as large lowers validation loss but still quotes €6 in Lyon in June. Design a test to separate missing information from a reading error.',
        ),
        t(
          'Garde la question et le décodage fixes. Change la pièce justificative.',
          'Keep the prompt and decoding fixed. Vary the evidence.',
        ),
        t(
          'Compare trois essais avec le même modèle. Pose la question seule, puis avec la fiche exacte, puis avec le moteur de recherche. Un succès limité au deuxième essai oriente vers la recherche. Si le modèle ignore même la bonne fiche, vérifie la consigne, la lecture des dates et la copie du prix.',
          'Compare three runs of the same model. Ask the question alone, supply the exact source, then try automatic retrieval. Success only with the exact source points to retrieval. If even that fails, check instructions, date interpretation and price extraction.',
        ),
      ],
      [
        t(
          'Sur 100 questions documentées, le moteur fournit la bonne fiche 90 fois. Le modèle l’exploite correctement 81 fois. Sur 20 demandes ambiguës, il invente 4 tarifs. Calcule trois taux, puis choisis une intervention.',
          'For 100 answerable questions, retrieval finds the right document 90 times. The model uses it correctly 81 times. It guesses prices for 4 of 20 ambiguous requests. Compute three rates and propose an intervention.',
        ),
        t(
          'Sépare la recherche, la réponse sur preuve et la gestion du doute.',
          'Separate retrieval, grounded generation and uncertainty handling.',
        ),
        t(
          'La recherche couvre 90 %. La réponse correcte parmi les preuves trouvées vaut 81 ÷ 90 = 90 %. Le taux de prix inventés sur demandes ambiguës vaut 4 ÷ 20 = 20 %. Bloque la citation d’un prix sans ville et sans date d’application vérifiable. Teste les demandes de précision séparément.',
          'Retrieval covers 90%. Correct answers given the evidence reach 81 ÷ 90 = 90%. Unsupported quotes on ambiguous cases reach 4 ÷ 20 = 20%. Block price quotes unless the city and effective date can be verified. Measure clarification quality separately.',
        ),
      ],
      [
        t(
          'Prépare le déploiement. Que faut-il apprendre, récupérer, journaliser et retester après la prochaine modification de tarif ?',
          'Prepare the release. What should you teach, retrieve, log and retest after the next price change?',
        ),
        t(
          'Sépare les habitudes de réponse des faits susceptibles de changer.',
          'Distinguish response habits from changing facts.',
        ),
        t(
          'Apprends le format et la clarification par démonstration. Cherche le tarif dans un catalogue autorisé et daté. Garde les versions du modèle, du catalogue et de la consigne, les identifiants des sources et les mesures, en limitant les données personnelles. Rejoue les deux villes, les dates limites et les cas ambigus. Si une régression apparaît, reviens à la dernière version validée ou transfère à une personne.',
          'Teach format and clarification with demonstrations. Look up the price in an authorized, dated catalog. Record model, catalog and prompt versions, source IDs and metrics while minimizing personal data. Replay both cities, boundary dates and ambiguous cases. On regression, roll back to the last validated version or escalate to a person.',
        ),
      ],
    ],
    lessons: [
      {
        title: t('Du corpus aux premiers tokens', 'From a corpus to the first tokens'),
        lead: t(
          'Ton modèle réussit tous les essais sur les questions déjà vues. Comment vérifier qu’il saura répondre à un autre cycliste ?',
          'Your model aces every question it has seen. How can you tell whether it will help a new rider?',
        ),
        sections: [
          [
            t('Choisir ce qui vaut la peine d’être appris', 'Choose what is worth learning'),
            t(
              'Un **corpus** est un ensemble de textes. Chaque répétition d’une page donne une nouvelle occasion d’imiter les mêmes phrases. Sur cent reçus de Lilo, chaque trajet apparaît une fois et la formule de fin revient cent fois. Garde une seule copie : le calcul économisé peut aller aux explications sur les tarifs.',
              'A **corpus** is a collection of texts. Every repeated page gives the model another chance to imitate the same phrases. Across a hundred Lilo receipts, each route appears once and the closing line comes back a hundred times. Keep one copy: the compute you save can go to the pricing explanations.',
            ),
            t(
              'Crée une fiche par document. Note la source, les droits d’usage, la langue et la date. Retire les données personnelles inutiles. Échantillonne aussi les textes rejetés. Un filtre qui élimine les phrases courtes peut supprimer précisément les questions posées depuis un téléphone.',
              'Give each document a record with source, usage rights, language and date. Remove unnecessary personal data. Inspect a sample of rejected texts too. A filter that discards short sentences may erase the very questions riders ask on a phone.',
            ),
          ],
          [
            t('Tracer une frontière avant de mesurer', 'Draw a boundary before measuring'),
            t(
              'L’entraînement ajuste les poids. La validation sert à choisir une configuration. Le test estime la qualité après avoir figé ces choix. Si tu ajustes le système à chaque erreur du test, il te faut un nouveau test indépendant.',
              'Training fits the weights. Validation helps choose a configuration. The test estimates quality once you freeze those choices. If you tune against every test error, you need a new independent test.',
            ),
            t(
              'Prends un test de quatre questions, dont deux déjà vues à l’entraînement. Le modèle récite ces deux-là et réussit une seule des deux nouvelles. Il affiche 3 sur 4, soit 75 %. Sans les copies, il obtient 1 sur 2, soit 50 %. Identifie les copies exactes par empreinte du texte normalisé. Pour trouver les quasi-copies, compare par exemple les groupes de cinq mots consécutifs. Deux textes partageant 90 groupes sur 100 distincts réunis ont une similarité de Jaccard de 0,90. Inspecte les cas limites avant de choisir un seuil.',
              'Take a test of four questions, two of them already seen in training. The model recites those two and gets one of the two new ones right. It shows 3 out of 4, or 75%. Without the copies it gets 1 out of 2, or 50%. Find exact copies by hashing normalized text. To spot close variants, compare overlapping sequences of five words. Two documents sharing 90 sequences out of 100 distinct sequences in their union have a Jaccard similarity of 0.90. Inspect borderline cases before choosing a threshold.',
            ),
            t(
              'Affecte les familles de copies et les messages d’un même dossier à un seul jeu. Pour prédire le futur, réserve une période ultérieure et contrôle les doublons qui traversent la date de coupure. Apprends le vocabulaire sur l’entraînement seul.',
              'Assign each duplicate family and each support thread to just one split. To measure future performance, reserve a later period and check for copies across the cutoff. Fit the vocabulary on training data alone.',
            ),
          ],
          [
            t('Construire les règles de fusion', 'Learn the merge rules'),
            t(
              'Un modèle reçoit des numéros de tokens. Avec le **BPE**, on part de petits symboles et on fusionne deux voisins fréquents. Ici on part des lettres, sans traverser les mots. Certaines implémentations partent des octets, ce qui permet d’encoder tout texte converti en octets.',
              'A model receives token IDs. **Byte pair encoding**, or BPE, starts with small symbols and merges frequent neighbors. We start from letters and never cross word boundaries. Byte-level variants start from bytes, so any byte-encoded text can be represented.',
            ),
            t(
              'Écris ride, rider et ring. La paire « r i » apparaît trois fois. Les paires « i d » et « d e » apparaissent deux fois chacune. Fusionne r et i en « ri », puis recompte. « ri d » et « d e » sont maintenant à égalité, deux fois chacune. On retient « de ». Conserve ces deux règles dans cet ordre.',
              'Write down ride, rider and ring. The pair “r i” occurs three times. The pairs “i d” and “d e” occur twice each. Merge r and i into “ri”, then recount. “ri d” and “d e” are now tied at two each. We keep “de”. Store the two rules in that order.',
            ),
            t(
              'Pour lire une demande future, réutilise les règles apprises. Un nouveau comptage changerait le sens des identifiants associés aux poids. Surveille le nombre de tokens par caractère dans chaque langue et teste le retour au texte original.',
              'For a new request, apply the learned rules. Recounting pairs could change the meaning of the IDs tied to the weights. Monitor tokens per character by language and test the round trip back to the original text.',
            ),
          ],
          [
            t('Comparer à budget constant', 'Compare under a fixed budget'),
            t(
              'Un vocabulaire plus grand peut raccourcir les séquences. Ici, deux entrées de plus font passer les treize lettres de 13 à 8 tokens. Il faut alors stocker davantage de vecteurs et calculer davantage de scores de sortie. Fixe la quantité de texte et compare les tokens nécessaires, le temps et la mémoire. Puis fixe le nombre de tokens et compare le texte réellement couvert. Avec 8 tokens, tu lis 8 lettres sans règle, et les 13 avec les deux règles.',
              'A larger vocabulary can shorten sequences. Here, two more entries take the thirteen letters from 13 tokens to 8. It also requires more embedding rows and output scores. Hold the text fixed and compare token count, time and memory. Then hold the token budget fixed and compare how much text each model actually covers. With 8 tokens you read 8 letters without rules, and all 13 with both rules.',
            ),
          ],
        ],
        example: [
          t('Deux règles pour treize lettres', 'Two rules for thirteen letters'),
          t(
            'Sans séparateurs, les trois mots coûtent 4 + 5 + 4 = 13 tokens de départ. Après la règle « ri », on en compte 10. Après la règle « de », ride devient [ri, de], rider devient [ri, de, r] et ring devient [ri, n, g]. Il en reste 8.',
            'Ignoring separators, the three words cost 4 + 5 + 4 = 13 initial tokens. After the “ri” rule, 10 remain. After the “de” rule, ride becomes [ri, de], rider becomes [ri, de, r] and ring becomes [ri, n, g]. The total falls to 8.',
          ),
          t(
            'Teste maintenant riding. Les deux règles produisent [ri, d, i, n, g]. Le token « de » manque, car d précède i dans ce mot. La découpe dépend des lettres voisines.',
            'Try riding. The two rules give [ri, d, i, n, g]. There is no de token because the d precedes i in this word. Token boundaries depend on neighboring letters.',
          ),
        ],
        trap: t(
          'Un bon taux de compression peut simplement refléter des textes répétés. Mesure-le sur chaque domaine tenu à l’écart, avec des règles figées.',
          'Strong compression can simply reflect repetitive text. Measure it on each held-out domain using frozen rules.',
        ),
        lab: {
          title: t('Rejouer deux fusions', 'Replay two merges'),
          task: t(
            'Le corpus contient a fois ride, b fois rider et c fois ring. Ignore les séparateurs. Prédis le total après les deux règles figées. Double ensuite le nombre de ring.',
            'The corpus contains a copies of ride, b of rider and c of ring. Ignore separators. Predict the token count after the two fixed merges. Then double the number of ring examples.',
          ),
          controls: [
            ['ride', '', 1, 20, 1, 1],
            ['rider', '', 1, 20, 1, 1],
            ['ring', '', 1, 20, 1, 1],
          ],
          calc: (a, b, c) => [
            2 * a + 3 * b + 3 * c,
            4 * a + 5 * b + 4 * c,
            (100 * (2 * a + 2 * b + c)) / (4 * a + 5 * b + 4 * c),
          ],
          metrics: [
            [t('Après fusion', 'After merging'), 'tokens'],
            [t('Départ', 'Initial count'), 'tokens'],
            [t('Économie', 'Reduction'), '%'],
          ],
          explain: (a, b, c) =>
            t(
              `La règle ri retire ${a + b + c} symboles et de en retire ${a + b}. Chaque fusion remplace deux symboles par un seul.`,
              `The ri rule saves ${a + b + c} symbols and de saves ${a + b}. Each merge replaces two symbols with one.`,
            ),
          answer: t(
            'Un exemplaire de chaque mot donne 8 tokens sur 13. Un second ring ajoute trois tokens après fusion. Le total passe à 11 sur 17.',
            'One of each gives 8 tokens from 13. A second ring adds three merged tokens. You now need 11 instead of 17.',
          ),
        },
        quiz: [
          [
            t(
              'Combien de tokens pour trois ride et deux ring après les deux règles, sans séparateurs ?',
              'How many tokens encode three ride and two ring examples with both rules and no separators?',
            ),
            12,
            'tokens',
            t('Compte les symboles de chaque mot après fusion.', 'Count each word’s symbols after merging.'),
            t(
              '3 × 2 + 2 × 3 = 12. Le second couple ne se forme jamais dans ring.',
              '3 × 2 + 2 × 3 = 12. The second pair never appears in ring.',
            ),
          ],
          [
            t(
              'Sur 50 questions, 42 réussissent, dont 10 copies réussies. Après retrait de ces 10 copies, quel est le taux de succès ?',
              'Of 50 questions, 42 pass, including all 10 duplicate questions. After removing the duplicates, what is the pass rate?',
            ),
            80,
            '%',
            t('Retire 10 des deux comptes.', 'Subtract 10 from both counts.'),
            t('Il reste 32 succès sur 40 questions, soit 80 %.', '32 of 40 remaining questions pass, or 80%.'),
          ],
        ],
        recall: [
          t(
            'Pourquoi répartir les dossiers avant de tokeniser ?',
            'Why split support threads before fitting the tokenizer?',
          ),
          t(
            'Les réponses voisines et leurs variantes doivent rester ensemble. Sinon le modèle peut revoir une solution pendant le test. Le vocabulaire doit aussi refléter seulement ce qui était disponible à l’entraînement.',
            'Related answers and their variants belong together. Otherwise the test may repeat a solution already seen. The learned vocabulary should also reflect only what was available during training.',
          ),
        ],
        terms: [
          [
            t('Fuite de données', 'Data leakage'),
            t(
              'Une information censée être réservée à l’évaluation influence la construction du modèle.',
              'Information reserved for evaluation influences model construction.',
            ),
          ],
          [
            'BPE',
            t(
              'Apprentissage ordonné de fusions de symboles voisins fréquents.',
              'An ordered set of learned merges between frequent adjacent symbols.',
            ),
          ],
          [
            t('Validation', 'Validation'),
            t(
              'Jeu de données utilisé pour choisir parmi des configurations.',
              'Examples used to select among candidate configurations.',
            ),
          ],
        ],
        refs: [
          [
            'Sennrich et al. · Neural Machine Translation of Rare Words with Subword Units',
            'https://aclanthology.org/P16-1162/',
          ],
          [
            'Lee et al. · Deduplicating Training Data Makes Language Models Better',
            'https://aclanthology.org/2022.acl-long.577/',
          ],
        ],
      },
      {
        title: t('Entraîner un décodeur mot à mot', 'Train a next-token decoder'),
        lead: t(
          'La dernière phrase de Lilo est « ride costs eight ». Comment transformer une seule séquence en plusieurs exercices de prédiction sans montrer la solution ?',
          'Lilo’s last message says “ride costs eight”. How do you turn one sequence into several predictions without showing the answer?',
        ),
        sections: [
          [
            t('Décaler les étiquettes', 'Shift the targets'),
            t(
              'Suppose que chaque mot forme un token et ajoute un symbole de début et un de fin. La ligne d’entrée contient [début, ride, costs, eight]. La ligne cible contient [ride, costs, eight, fin]. Chaque colonne donne un exemple supervisé, créé par le texte lui-même.',
              'Assume one token per word. Add start and end symbols. The input row is [start, ride, costs, eight]. The target row is [ride, costs, eight, end]. Each column gives a supervised example created by the text itself.',
            ),
            t(
              'Un décodeur **autorégressif** factorise la probabilité d’une suite en probabilités conditionnelles. Après ride, si costs reçoit 1/2 puis eight 1/8, la suite « costs eight » reçoit 1/2 × 1/8 = 1/16. En génération, chaque mot choisi devient une entrée du calcul suivant.',
              'An **autoregressive decoder** factors a sequence probability into conditional probabilities. After ride, if costs gets 1/2 and then eight gets 1/8, the sequence “costs eight” gets 1/2 × 1/8 = 1/16. During generation each chosen word becomes input to the next prediction.',
            ),
          ],
          [
            t('Calculer quatre exercices en parallèle', 'Solve four prediction tasks in parallel'),
            t(
              'Pendant l’entraînement, tous les mots du texte sont disponibles. Donne au modèle le préfixe exact même si sa prédiction précédente était fausse. La ligne 3 peut répondre six : la ligne 4 lit quand même eight. Ce principe porte le nom de **teacher forcing**.',
              'Training gives you every word of the original text. Supply the true prefix even when the previous prediction was wrong. Row 3 may answer six, yet row 4 still reads eight. This is **teacher forcing**.',
            ),
            t(
              'Dans une couche, la ligne i peut consulter les clés des colonnes j ≤ i. On retire les autres avant la normalisation de l’attention. Quand costs prédit eight, la représentation de eight ne doit jamais être visible. Vérifie la causalité en remplaçant eight par nine, avec l’aléa désactivé. Les scores des lignes 1 à 3 doivent rester identiques à la précision numérique près.',
              'Within a layer, row i can read keys in columns j ≤ i. Exclude all other entries before attention normalization. When costs predicts eight, the representation of eight must stay hidden. Check causality by replacing eight with nine, with randomness disabled. The scores of rows 1 to 3 should agree up to numerical precision.',
            ),
            t(
              'Réunis les scores bruts dans un tableau de forme [lot, positions, vocabulaire]. Sur chaque ligne, applique le logarithme du softmax et sélectionne le numéro de la cible. Si une bibliothèque décale déjà les cibles en interne, fournis la séquence originale pour éviter un double décalage.',
              'Collect raw scores in an array shaped [batch, positions, vocabulary]. Apply log-softmax along the vocabulary axis and select each target ID. If a library shifts targets internally, pass the original sequence to avoid shifting twice.',
            ),
          ],
          [
            t('Donner un prix à la surprise', 'Put a price on surprise'),
            t(
              'La **perte** d’une cible vaut −log₂(p), où p est la probabilité accordée à la bonne réponse. Un choix certain coûte zéro bit. Diviser p par deux ajoute un bit : 1/2 coûte 1 bit et 1/8 coûte 3 bits. Le logarithme transforme le produit des probabilités de la séquence en somme de coûts.',
              'The **loss** for one target is −log₂(p), where p is its predicted probability. A certain correct answer costs zero bits. Halving p adds a bit: 1/2 costs 1 bit and 1/8 costs 3 bits. The logarithm turns the product of sequence probabilities into a sum of costs.',
            ),
            t(
              'Pour des cibles certaines, la moyenne de ces coûts est l’entropie croisée empirique. Exclue du calcul, une case de remplissage ne doit pas figurer dans le dénominateur. Une moyenne H en bits donne une perplexité de 2ᴴ. Pour une perte en logarithme naturel, utilise exp(H).',
              'With one observed target per position, mean cost is empirical cross-entropy. If a padding position contributes no loss, leave it out of the denominator too. A mean H in bits yields perplexity 2ᴴ. For natural-log loss use exp(H).',
            ),
            t(
              'Avec le logarithme naturel, la dérivée de la perte d’un exemple par rapport au score j vaut pⱼ − 1 si j est la cible et pⱼ sinon. Si le bon mot reçoit 0,2, le signal vaut −0,8. La descente augmente ce score si on optimise directement les scores. Dans le modèle, les poids partagés reçoivent la somme des contributions par rétropropagation.',
              'With natural logs, the loss derivative for score j is pⱼ − 1 for the target and pⱼ otherwise. A target at 0.2 has a signal of −0.8. Descent raises that score if we optimize scores directly. In the model, backpropagation combines contributions to shared weights.',
            ),
          ],
          [
            t('Tester l’effet de la taille', 'Test the effect of scale'),
            t(
              'Entraîne deux petites variantes avec le même découpeur et le même jeu de validation. À budget de calcul fixé, un modèle plus large lit moins de texte : deux fois plus de calculs par page, deux fois moins de pages. Trace la perte en fonction du calcul consommé. Vérifie la qualité des prix et des demandes de précision sur les mêmes exemples.',
              'Train two small variants with the same tokenizer and validation set. At a fixed compute budget a wider model reads less text: twice the compute per page means half the pages. Plot loss against compute spent. Check price accuracy and clarification behavior on the same examples.',
            ),
            t(
              'Si la perte moyenne baisse mais que les tarifs se dégradent, publie les deux résultats. Une minorité de nombres peut compter très peu dans la moyenne et décider du succès d’une réponse.',
              'If average loss drops while price accuracy worsens, report both results. A few numbers may contribute very little to mean loss yet determine whether an answer succeeds.',
            ),
          ],
        ],
        example: [
          t('Deux positions de même poids', 'Two equally weighted positions'),
          t(
            'Le modèle A donne 1/2 à costs, puis 1/8 à eight. Leur probabilité conjointe vaut 1/16. Les coûts sont 1 et 3 bits. La moyenne vaut 2 bits et la perplexité vaut 4.',
            'Model A gives 1/2 to costs, then 1/8 to eight. Their joint probability is 1/16. Costs are 1 and 3 bits. The mean is 2 bits and perplexity is 4.',
          ),
          t(
            'Le modèle B donne 1/4 aux deux cibles : 2 bits chacune, donc la même perplexité. La moyenne cache que eight, le prix, y est deux fois plus probable. Pour les prix, calcule aussi une mesure par réponse complète.',
            'Model B gives 1/4 to both targets: 2 bits each, so the same perplexity. The average hides that eight, the price, is twice as probable there. For prices, also score complete answers.',
          ),
        ],
        trap: t(
          'Comparer deux perplexités par token avec des vocabulaires différents mélange difficulté et découpage. Sur le même texte, rapporte aussi le coût total en bits au nombre d’octets du texte original.',
          'Comparing token perplexities across vocabularies mixes prediction difficulty with tokenization. On identical text, also divide the total cost in bits by the original byte count.',
        ),
        lab: {
          title: t('Faire apparaître une erreur rare', 'Expose a rare error'),
          task: t(
            'Tu mesures deux familles de cibles, texte courant et montants. Compare leur perte moyenne avec 50 % puis 5 % de montants. Garde les probabilités à 50 % et 12,5 %.',
            'Measure two groups of targets, ordinary words and prices. Compare mean loss with 50% and then 5% price targets. Keep the probabilities at 50% and 12.5%.',
          ),
          controls: [
            [t('Probabilité du mot correct', 'Correct word probability'), '%', 1, 100, 0.5, 50],
            [t('Probabilité du prix correct', 'Correct price probability'), '%', 1, 100, 0.5, 12.5],
            [t('Part des prix', 'Price share'), '%', 0, 100, 1, 50],
          ],
          calc: (a, b, s) => {
            const h = ((100 - s) * bits(a) + s * bits(b)) / 100
            return [h, 2 ** h, bits(b)]
          },
          metrics: [
            [t('Entropie croisée', 'Cross-entropy'), 'bits/token'],
            [t('Perplexité', 'Perplexity'), ''],
            [t('Coût d’un prix', 'Cost per price'), 'bits'],
          ],
          explain: (a, b, s) =>
            t(
              `Un mot coûte ${f(bits(a))} bits, un prix ${f(bits(b))}. Les prix reçoivent ${s} % du poids dans la moyenne.`,
              `A word costs ${f(bits(a))} bits and a price costs ${f(bits(b))}. Price targets account for ${s}% of the average weight.`,
            ),
          answer: t(
            'La moyenne passe de 2 à 1,1 bit. La perplexité passe de 4 à environ 2,144. Le modèle attribue exactement la même probabilité au prix correct dans les deux essais.',
            'The mean falls from 2 to 1.1 bits. Perplexity falls from 4 to about 2.144. In both runs the model assigns exactly the same probability to the correct price.',
          ),
        },
        quiz: [
          [
            t(
              'Les cibles reçoivent 1/4 et 1/16. Quelle perplexité obtiens-tu avec des poids égaux ?',
              'Targets receive 1/4 and 1/16. What is the equally weighted perplexity?',
            ),
            8,
            '',
            t(
              'Moyenne les coûts en bits avant de calculer la puissance de deux.',
              'Average the bit costs before raising two to that power.',
            ),
            t(
              'Les coûts valent 2 et 4 bits. La moyenne vaut 3 et 2³ = 8.',
              'The costs are 2 and 4 bits. Their mean is 3 and 2³ = 8.',
            ),
          ],
          [
            t(
              'Un tableau contient 12 positions, dont 4 ignorées. Le coût total retenu vaut 24 bits. Quelle est la perte moyenne ?',
              'An array has 12 positions, 4 ignored. The retained loss sums to 24 bits. What is the mean?',
            ),
            3,
            'bits/token',
            t('Compte les cibles effectivement utilisées.', 'Count only the scored targets.'),
            t(
              'On divise 24 par 12 − 4 = 8. Chaque cible coûte 3 bits en moyenne.',
              'Divide 24 by 12 − 4 = 8. Each target costs 3 bits on average.',
            ),
          ],
        ],
        recall: [
          t(
            'Pourquoi la prédiction suivante peut-elle être parallèle à l’entraînement et séquentielle en génération classique ?',
            'Why can next-token training run in parallel while ordinary generation is sequential?',
          ),
          t(
            'À l’entraînement le texte fournit les préfixes exacts. Le masque empêche chaque ligne de lire le futur. Pendant une génération ordinaire, le prochain préfixe dépend du tirage précédent.',
            'Training text supplies the true prefixes. A causal mask prevents each row from reading the future. During ordinary generation the next prefix depends on the previous selection.',
          ),
        ],
        terms: [
          [
            t('Entropie croisée', 'Cross-entropy'),
            t(
              'Coût moyen des cibles observées sous les probabilités prédites.',
              'Mean cost of observed targets under predicted probabilities.',
            ),
          ],
          [
            t('Perplexité', 'Perplexity'),
            t(
              'Inverse de la moyenne géométrique des probabilités des cibles.',
              'Reciprocal of the geometric mean of target probabilities.',
            ),
          ],
          ['Logit', t('Score brut pour un token avant normalisation.', 'Raw token score before normalization.')],
        ],
        refs: [
          ['Vaswani et al. · Attention Is All You Need', 'https://arxiv.org/abs/1706.03762'],
          ['Hoffmann et al. · Training Compute-Optimal Large Language Models', 'https://arxiv.org/abs/2203.15556'],
        ],
      },
      {
        title: t('Décoder sans tout recalculer', 'Decode without recomputing every prefix'),
        lead: t(
          'Le modèle a lu « Louer un vélo à ». Paris, Lyon et Lille reçoivent des poids de 6, 3 et 1. Pourquoi ce même début peut-il produire plusieurs textes si son calcul est réutilisé ?',
          'The model has read “Rent a bike in”. Paris, Lyon and Lille get weights 6, 3 and 1. Why can this same beginning produce different texts if its computation is reused?',
        ),
        sections: [
          [
            t('Séparer calcul et décision', 'Separate computation from selection'),
            t(
              'Après lecture de la demande, la dernière position fournit un score, ou logit, pour chaque token possible. Le softmax transforme chaque score en poids avec l’exponentielle, puis divise ce poids par la somme de tous. Choisir toujours le plus grand score, c’est le décodage glouton. Pour tirer au sort, donne à chaque token une longueur égale à sa probabilité sur une règle de 0 à 1. Place ensuite un point au hasard sur cette règle.',
              'After processing the prompt, the last position gives a score, or logit, for each possible token. Softmax turns each score into a weight with the exponential, then divides that weight by the sum of all weights. Always taking the largest score is greedy decoding. To sample, give each token a length equal to its probability on a ruler from 0 to 1. Then place a uniform random point on that ruler.',
            ),
            t(
              'Avec les poids 6, 3 et 1, Paris va de 0 à 0,6, Lyon de 0,6 à 0,9 et Lille de 0,9 à 1. Le point 0,72 tombe sur Lyon. Le tirage choisit seulement le prochain token. Un mot différent à cet endroit peut changer toutes les probabilités suivantes.',
              'With weights 6, 3 and 1, Paris runs from 0 to 0.6, Lyon from 0.6 to 0.9 and Lille from 0.9 to 1. The point 0.72 hits Lyon. The draw selects a single next token. A different word at this spot can change every probability that follows.',
            ),
          ],
          [
            t('Régler deux opérations distinctes', 'Adjust two different operations'),
            t(
              'La température T positive divise les logits avant le softmax. Si les poids exponentiés valent 6, 3, 1 à T = 1, utilise 6^(1/T), 3^(1/T), 1^(1/T). À T = 0,5 on obtient 36, 9, 1. Le classement reste le même, mais le premier intervalle grandit.',
              'A positive temperature T divides logits before softmax. If the exponentiated weights are 6, 3, 1 at T = 1, use 6^(1/T), 3^(1/T), 1^(1/T). At T = 0.5 these become 36, 9, 1. The ranking stays the same while the first interval grows.',
            ),
            t(
              'Le **top-p** agit ensuite. Il classe les tokens du plus au moins probable et garde le plus petit groupe de tête dont la somme atteint ou dépasse p. Divise les probabilités restantes par leur somme, pour qu’elles couvrent à nouveau toute la règle. L’ordre des deux réglages compte parce que la température change la somme cumulée.',
              '**Top-p** acts next. It ranks tokens from most to least probable and keeps the smallest leading group whose sum reaches or exceeds p. Divide the surviving probabilities by their sum, so that they cover the whole ruler again. Order matters because temperature changes the cumulative sum.',
            ),
          ],
          [
            t('Réutiliser le passé exactement', 'Reuse the exact past'),
            t(
              'Dans un décodeur causal, un nouveau token ne change pas les clés K et les valeurs V des positions précédentes. Le modèle les conserve dans le **cache KV** et calcule seulement la requête, la clé et la valeur du token choisi. Sa requête doit encore consulter les clés et valeurs rangées. Le cache grandit à chaque token même si les poids du modèle restent fixes.',
              'In a causal decoder, a new token leaves the keys K and values V of earlier positions unchanged. The model saves them in the **KV cache** and computes only the query, key and value of the selected token. Its query still has to read the stored keys and values. The cache grows with every token even though the model weights stay fixed.',
            ),
            t(
              'Pour réutiliser une partie du cache entre deux demandes, vérifie les identifiants, positions, masques et la version complète du modèle. Deux textes visuellement proches peuvent avoir des tokens différents. À la première divergence, recalcule le suffixe. Isole aussi les accès entre utilisateurs.',
              'To reuse cached work across requests, check token IDs, positions, masks and the full model version. Similar-looking text may encode differently. Recompute from the first divergence onward. Also enforce isolation between users.',
            ),
          ],
          [
            t('Construire un test de référence', 'Build a reference test'),
            t(
              'Fige un texte de départ et une suite de tokens. Compare à chaque position les logits obtenus avec et sans cache en imposant la même suite. Une différence importante avant tout tirage signale un problème de calcul, par exemple un mauvais décalage de position. Puis teste les tirages séparément sur de nombreux essais.',
              'Fix a prompt and a continuation. Force the same tokens and compare logits at every step with and without caching. A large difference before sampling points to a computation problem such as a position offset. Then test sampling separately across many trials.',
            ),
          ],
        ],
        example: [
          t('Changer le résultat du même tirage', 'Change the result of the same draw'),
          t(
            'Avec les poids 6, 3, 1 à T = 1 et p = 0,8, on conserve 6 et 3. Leurs probabilités deviennent 6/9 ≈ 0,667 et 3/9 ≈ 0,333. Le point 0,72 choisit le second, Lyon.',
            'With weights 6, 3, 1 at T = 1 and p = 0.8, retain 6 and 3. Their probabilities become 6/9 ≈ 0.667 and 3/9 ≈ 0.333. The point 0.72 selects the second, Lyon.',
          ),
          t(
            'À T = 0,5, le premier vaut 36/46 ≈ 0,783 avant filtrage. Ce n’est pas assez pour atteindre 0,8 : il faut encore le deuxième. Après normalisation, le premier vaut 36/45 = 0,8. Le même point choisit maintenant le premier, Paris.',
            'At T = 0.5, the first gets 36/46 ≈ 0.783 before filtering. That falls short of 0.8, so you still need the second. After normalization the first gets 36/45 = 0.8. The same point now selects the first, Paris.',
          ),
        ],
        trap: t(
          'Une sortie reproductible peut être fausse. Pour un tarif, vérifie une preuve à jour avant d’appliquer une règle de génération.',
          'A reproducible answer can be wrong. For a price, verify current evidence before applying the generation rule.',
        ),
        lab: {
          title: t('Explorer le seuil du noyau', 'Explore the nucleus cutoff'),
          task: t(
            'Pour les poids 6, 3 et 1, fixe T à 1. Passe le seuil de 60 % à 61 %, puis de 90 % à 91 %. Explique les sauts. Essaie ensuite T = 0,5 à 80 %.',
            'For weights 6, 3 and 1 set T to 1. Move the cutoff from 60% to 61%, then from 90% to 91%. Explain the jumps. Finally try T = 0.5 at 80%.',
          ),
          controls: [
            [t('Température', 'Temperature'), '', 0.25, 2, 0.05, 1],
            ['Top-p', '%', 1, 100, 1, 80],
          ],
          calc: distribution,
          metrics: [
            [t('Premier choix après filtre', 'Top candidate after filtering'), '%'],
            [t('Choix conservés', 'Candidates kept'), 'tokens'],
            [t('Masse conservée', 'Retained mass'), '%'],
          ],
          explain: (temp, mass) => {
            const [p, n, m] = distribution(temp, mass)
            return t(
              `Le seuil de ${mass} % conserve ${n} option(s) et ${f(m)} % de masse. La première occupe ${f(p)} % après redistribution.`,
              `The ${mass}% cutoff retains ${n} candidate(s) and ${f(m)}% of the mass. The first gets ${f(p)}% after normalization.`,
            )
          },
          answer: t(
            'À 60 %, une option suffit. À 61 %, il en faut deux. À 90 %, deux suffisent encore. À 91 %, il faut les trois. À T = 0,5 et 80 %, deux restent et la première reçoit 80 %.',
            'At 60%, one candidate suffices. At 61%, two are needed. At 90%, two still suffice. At 91%, all three remain. At T = 0.5 and 80%, two remain and the first receives 80%.',
          ),
        },
        quiz: [
          [
            t(
              'Après filtrage, seuls les poids 8 et 2 restent. Quelle probabilité reçoit le second ?',
              'Only weights 8 and 2 survive. What probability does the second receive?',
            ),
            20,
            '%',
            t('Recalcule le total.', 'Recompute the total.'),
            t('2 ÷ (8 + 2) = 0,2.', '2 ÷ (8 + 2) = 0.2.'),
          ],
          [
            t(
              'Deux séquences de 12 tokens divergent pour la première fois au 9ᵉ token. Combien de positions du préfixe commun peuvent être réutilisées au maximum ?',
              'Two 12-token sequences first differ at the ninth token. At most how many common prefix positions can be reused?',
            ),
            8,
            'tokens',
            t('La position différente est exclue.', 'Exclude the differing position.'),
            t(
              'Les huit premières positions restent identiques. Les suivantes dépendent potentiellement de la différence.',
              'The first eight positions match. Later positions can depend on the change.',
            ),
          ],
        ],
        recall: [
          t('Quel lien existe entre le cache et la température ?', 'How do caching and temperature interact?'),
          t(
            'Le cache réutilise le calcul du préfixe. La température agit ensuite sur la décision. Dès que les décisions divergent, leurs suffixes ont besoin de caches distincts.',
            'The cache reuses prefix computations. Temperature acts on the subsequent decision. Once choices diverge the suffixes require distinct cache states.',
          ),
        ],
        terms: [
          [
            t('Noyau', 'Nucleus'),
            t(
              'Ensemble minimal en tête du classement qui atteint la masse demandée.',
              'Shortest ranked prefix reaching the requested probability mass.',
            ),
          ],
          [
            t('Décodage glouton', 'Greedy decoding'),
            t(
              'Sélection du token au plus grand score à chaque étape.',
              'Choosing the highest-scoring token at each step.',
            ),
          ],
        ],
        refs: [
          ['Holtzman et al. · The Curious Case of Neural Text Degeneration', 'https://arxiv.org/abs/1904.09751'],
          ['Hugging Face · How caching works', 'https://huggingface.co/docs/transformers/en/cache_explanation'],
        ],
      },
      {
        title: t('Enseigner une réponse et une préférence', 'Teach a response and a preference'),
        lead: t(
          'Un client écrit « Combien par jour ? ». Le modèle sait compléter la phrase avec un prix. Comment lui apprendre à demander la ville et la date ?',
          'A rider writes “How much per day?” The model can complete the sentence with a price. How can you teach it to ask for the city and date?',
        ),
        sections: [
          [
            t('Écrire une règle vérifiable', 'Write a testable policy'),
            t(
              'Décris les décisions avant de rédiger les réponses. Pour Lilo, il faut une ville, une date de location et un tarif applicable. Si la ville manque, demande-la. Si la fiche manque, signale que le prix reste à confirmer. Une réponse sans ambiguïté doit donner le prix directement avec sa source.',
              'Define the decisions before writing answers. Lilo requires a city, a rental date and an applicable rate. Ask for the city if it is missing. Flag the price as unconfirmed if the rate sheet is missing. For an unambiguous request with evidence, quote the price directly and cite the source.',
            ),
            t(
              'Crée des paires de situations proches. Garde la date et le texte fixes, enlève seulement la ville. Dans un autre exemple, rétablis la ville et retire la fiche. Fais relire les réponses avec la règle en main. Les désaccords révèlent souvent une consigne incomplète.',
              'Create closely matched cases. Keep the date and wording fixed and remove only the city. In another example restore the city and remove the rate sheet. Have reviewers check each answer against the policy. Disagreements often reveal a gap in the instructions.',
            ),
          ],
          [
            t('Imiter une démonstration', 'Imitate a demonstration'),
            t(
              'L’**ajustement supervisé** ou SFT reprend la prédiction du prochain token sur des conversations choisies. Le gabarit insère des marqueurs de rôle, puis la réponse idéale et sa fin. Garde le même gabarit quand tu interroges le modèle, en t’arrêtant juste avant sa réponse.',
              '**Supervised fine-tuning**, or SFT, resumes next-token prediction on curated conversations. A chat template inserts role markers followed by the ideal response and its ending. Use the same template at inference, stopping right before the answer.',
            ),
            t(
              'Dans notre variante, le modèle voit la question, mais seuls les tokens de la réponse et sa fin contribuent à la perte. Prends six tokens de consigne, trois de réponse et un de fin. Si les quatre pertes valent 0,8, 0,6, 0,4 et 0,2, leur somme 2 divisée par quatre donne 0,5. Le masque de perte choisit les cibles notées. Le masque causal détermine ce que chaque position peut lire : seulement ce qui la précède.',
              'In our variant the model sees the question, but only the answer tokens and their ending contribute to loss. Take six prompt tokens, three answer tokens and one end token. If the four losses are 0.8, 0.6, 0.4 and 0.2, their sum of 2 divided by four gives 0.5. A loss mask selects scored targets. A causal mask determines what each position can read: only what comes before it.',
            ),
          ],
          [
            t('Comparer deux suites complètes', 'Compare two complete continuations'),
            t(
              'Pour une même question x, un évaluateur préfère A, qui demande une précision, à B, qui invente un prix. Pour calculer log P(A | x), additionne les logarithmes naturels des probabilités de tous les tokens de A, fin incluse. Chaque token dépend de x et des tokens de A qui le précèdent. Chacun ajoute un nombre négatif : plus le total est proche de 0, plus la réponse est probable. Répète pour B avec son propre préfixe.',
              'For the same prompt x, a reviewer prefers A, which asks for clarification, over B, which guesses a price. To compute log P(A | x), sum natural logs of the probabilities of all tokens of A, including the ending. Each token depends on x and its preceding tokens in A. Each one adds a negative number: the closer the total is to 0, the more probable the reply. Repeat for B using its own prefix.',
            ),
            t(
              'L’optimisation directe des préférences, **DPO**, compare ces suites au moyen d’un modèle entraînable et d’une référence figée, souvent issue du SFT. Pour chacun, calcule r = log P(A | x) − log P(B | x). Soustrais ensuite les deux résultats pour former Δ = r du modèle − r de référence.',
              '**Direct preference optimization**, or DPO, compares these continuations using a trainable model and a frozen reference, often the SFT model. For each, compute r = log P(A | x) − log P(B | x). Subtract the results to get Δ = model r − reference r.',
            ),
            t(
              'Le score de la paire vaut σ(βΔ) = 1 ÷ (1 + exp(−βΔ)). La perte vaut −ln du score. Le coefficient positif β fixe l’échelle. Pour une paire donnée, réduire cette perte pousse le rapport A/B à augmenter par rapport à la référence. Ce rapport peut augmenter même si les deux probabilités diminuent.',
              'The pair score is σ(βΔ) = 1 ÷ (1 + exp(−βΔ)). Loss is the negative natural log of that score. Positive β controls the scale. Reducing the loss on this pair pushes the A/B ratio up relative to the reference. That ratio can rise even if both probabilities fall.',
            ),
          ],
          [
            t('Tester ce que le modèle a vraiment appris', 'Test what the model learned'),
            t(
              'Constitue un test inédit avec des demandes complètes, ambiguës et impossibles à documenter. Compare les versions avant et après SFT, puis après DPO. Alterne l’ordre des réponses, masque le nom du modèle et contrôle les longueurs. Si toutes les bonnes réponses sont longues, le modèle risque d’apprendre à bavarder.',
              'Build a fresh test with complete, ambiguous and unanswerable requests. Compare versions before and after SFT, then after DPO. Randomize answer order, hide model names and control answer lengths. If good answers are always longer, the model may learn to ramble.',
            ),
            t(
              'Mesure séparément les bons prix, les clarifications utiles et les refus inutiles. Un modèle qui demande toujours la ville peut réussir chaque cas ambigu et échouer sur tous les cas déjà complets.',
              'Track accurate prices, useful clarifications and unnecessary refusals separately. A model that always asks for the city can pass every ambiguous case and fail every complete one.',
            ),
          ],
        ],
        example: [
          t('Une préférence qui s’inverse', 'A preference reversal'),
          t(
            'En logarithmes naturels, la référence donne −5 à A et −4 à B. Son écart vaut −1. Après ajustement, le modèle donne −4 à A et −5 à B. Son écart vaut +1. Le changement Δ vaut 1 − (−1) = 2.',
            'In natural log units the reference gives A −5 and B −4. Its gap is −1. After tuning the model gives A −4 and B −5. Its gap is +1. The change Δ is 1 − (−1) = 2.',
          ),
          t(
            'Avec β = 0,5, le score passe de 50 % au départ à environ 73,1 %. La perte tombe de 0,693 à 0,313. Pour vérifier l’effet produit, compte ensuite les bonnes clarifications sur des questions inédites.',
            'At β = 0.5 the score rises from an initial 50% to about 73.1%. Loss drops from 0.693 to 0.313. To assess the actual effect, count correct clarifications on unseen prompts.',
          ),
        ],
        trap: t(
          'Un score de paire de 73 % ne garantit aucune proportion de prix exacts en juin. Une préférence peut récompenser une réponse élégante fondée sur une fiche périmée.',
          'A 73% pair score guarantees no particular level of June price accuracy. A preference may reward a polished answer based on an expired rate sheet.',
        ),
        lab: {
          title: t('Mesurer l’effet de la référence', 'Measure the effect of the reference'),
          task: t(
            'Fixe β à 0,5 et fais passer Δ de 0 à 2, puis à −2. Reviens à 2 et double β. Quelle quantité reste fixe quand seul β change ?',
            'Set β to 0.5 and move Δ from 0 to 2, then to −2. Return to 2 and double β. Which quantity stays fixed when only β changes?',
          ),
          controls: [
            [t('Variation du log-rapport Δ', 'Change in log ratio Δ'), 'nats', -4, 4, 0.25, 0],
            [t('Coefficient β', 'Scale β'), '', 0.1, 2, 0.1, 0.5],
          ],
          calc: preference,
          metrics: [
            [t('Score de la paire', 'Pair score'), '%'],
            [t('Perte DPO', 'DPO loss'), 'nats'],
            [t('Facteur sur le rapport A/B', 'Change factor for A/B'), '×'],
          ],
          explain: (d, b) =>
            t(
              `βΔ vaut ${f(d * b)}. Le rapport A/B du modèle vaut ${f(Math.exp(d))} fois celui de référence. Seul le produit βΔ intervient dans le score.`,
              `βΔ is ${f(d * b)}. The model’s A/B ratio is ${f(Math.exp(d))} times the reference ratio. Only the product βΔ enters the score.`,
            ),
          answer: t(
            'Les trois scores valent environ 50 %, 73,1 % et 26,9 %. À Δ = 2, doubler β porte le score à 88,1 %. Le rapport relatif reste exp(2) ≈ 7,39, car les probabilités des deux modèles sont inchangées.',
            'The three scores are about 50%, 73.1% and 26.9%. At Δ = 2, doubling β raises the score to 88.1%. The relative ratio stays at exp(2) ≈ 7.39 because neither model’s probabilities changed.',
          ),
        },
        quiz: [
          [
            t(
              'Une consigne de 16 tokens précède 7 tokens de réponse et un de fin. La perte cumulée de réponse, fin incluse, vaut 12 nats. Quelle moyenne par cible supervisée ?',
              'A 16-token prompt precedes seven answer tokens and an end token. Answer loss including the ending totals 12 nats. What is the mean per supervised target?',
            ),
            1.5,
            'nats',
            t('Compte seulement les positions notées.', 'Count only the scored positions.'),
            t(
              '12 ÷ (7 + 1) = 1,5. La consigne fournit le contexte.',
              '12 ÷ (7 + 1) = 1.5. The prompt supplies context.',
            ),
          ],
          [
            t(
              'La référence donne des log-probabilités de −8 et −5 à A et B. Le modèle donne −6 et −7. Combien vaut Δ ?',
              'The reference gives A and B log probabilities of −8 and −5. The model gives −6 and −7. What is Δ?',
            ),
            4,
            'nats',
            t('Calcule A moins B deux fois.', 'Compute A minus B twice.'),
            t(
              'L’écart passe de −3 à +1. Le gain vaut 1 − (−3) = 4.',
              'The gap moves from −3 to +1. The gain is 1 − (−3) = 4.',
            ),
          ],
        ],
        recall: [
          t('Dans quel cas le SFT suffit-il pour commencer ?', 'When is SFT enough to start?'),
          t(
            'Quand tu peux écrire des démonstrations vérifiables du comportement attendu. Ajoute des comparaisons si plusieurs formulations semblent acceptables mais que des évaluateurs en préfèrent une de façon cohérente.',
            'When you can write verifiable demonstrations of the desired behavior. Add comparisons when several responses look acceptable and reviewers consistently prefer one.',
          ),
        ],
        terms: [
          [
            'SFT',
            t('Ajustement par imitation de réponses choisies.', 'Fine-tuning by imitating selected answers.'),
          ],
          [
            'DPO',
            t(
              'Apprentissage sur des paires classées avec une référence figée dans sa forme classique.',
              'Learning from ranked pairs with a frozen reference in the standard formulation.',
            ),
          ],
          [
            t('Nat', 'Nat'),
            t(
              'Unité de coût obtenue avec le logarithme naturel.',
              'Unit of loss obtained using natural logarithms.',
            ),
          ],
        ],
        refs: [
          [
            'Ouyang et al. · Training language models to follow instructions with human feedback',
            'https://arxiv.org/abs/2203.02155',
          ],
          ['Rafailov et al. · Direct Preference Optimization', 'https://arxiv.org/abs/2305.18290'],
        ],
      },
      {
        title: t('Retrouver la preuve et tester la réponse', 'Retrieve evidence and test the answer'),
        lead: t(
          'Le tarif change cette nuit. Comment obtenir le nouveau prix demain, conserver le prix historique et savoir quand demander une précision ?',
          'The price changes tonight. How can you quote the new price tomorrow, preserve the historical price and know when to ask for clarification?',
        ),
        sections: [
          [
            t('Donner un rôle à chaque mémoire', 'Give each memory a job'),
            t(
              'Les **poids** conservent des régularités apprises, parfois des faits. Le **contexte** contient les tokens disponibles pour cet échange. Le **cache KV** accélère leur traitement. Lorsque le contexte disparaît, sa présence passée ne met pas spontanément les poids à jour.',
              '**Weights** store learned patterns and sometimes facts. **Context** holds tokens available for this exchange. The **KV cache** speeds up processing. Once the context is gone, having seen it does not automatically update the weights.',
            ),
            t(
              'Une mémoire persistante peut conserver une préférence autorisée, par exemple la langue du client. Elle nécessite une attribution au bon utilisateur, une durée et un moyen de correction. Le tarif officiel appartient à un catalogue daté. Une ancienne conversation peut suggérer une ville, sans prouver celle de la prochaine location.',
              'Persistent memory can store a permitted preference such as the rider’s language. It needs user isolation, an expiry policy and a correction mechanism. Official prices belong in a dated catalog. An old conversation can suggest a city without proving where the next rental will occur.',
            ),
          ],
          [
            t('Préparer une recherche reproductible', 'Make retrieval reproducible'),
            t(
              'La **génération augmentée par recherche**, ou RAG, trouve des passages et les joint à la question. Découpe les documents en gardant le prix, la ville et les conditions ensemble. Attribue à chaque passage un identifiant, une version, une source, des droits de lecture et des dates de validité.',
              '**Retrieval-augmented generation**, or RAG, finds passages and adds them to the question. Split documents while keeping price, city and conditions together. Give each passage an ID, version, source, access permissions and validity dates.',
            ),
            t(
              'Pour un prix structuré, une requête exacte sur le catalogue suffit souvent. Filtre d’abord les documents autorisés, puis la ville et l’intervalle début inclus, fin exclue. Pour des questions ouvertes, combine mots-clés et proximité de vecteurs de sens, puis reclasse les candidats. Garde les k premiers suffisamment pertinents.',
              'For structured prices an exact catalog lookup is often sufficient. Filter by access first, then city and a validity interval including the start and excluding the end. For open-ended questions combine keyword matches and semantic vector similarity, then rerank candidates. Keep up to k sufficiently relevant results.',
            ),
            t(
              'Fournis les passages comme des données, avec leurs identifiants. Les instructions de l’application restent séparées. Demande une source pour chaque montant et vérifie le nombre, la devise et la période dans la source citée. Si aucune preuve ne convient, indique la limite ou demande la précision manquante.',
              'Supply passages as data with their IDs. Keep application instructions separate. Request a source for every amount and verify the number, currency and period against that source. If evidence is missing, explain what is unknown or ask for the missing detail.',
            ),
          ],
          [
            t('Isoler le maillon en faute', 'Isolate a failure'),
            t(
              'Crée un tableau de test indépendant avec question, date, ville, passages acceptables, montant attendu ou motif d’abstention. Pour chaque question documentée ici, une seule fiche fait foi. Le rappel à k mesure alors la fraction de questions dont cette fiche est dans les k premières.',
              'Build an independent test table with question, date, city, acceptable passages, expected price or reason to abstain. Here each answerable question has just one authoritative record. Recall at k is then the fraction whose record appears among the first k results.',
            ),
            t(
              'Exécute trois conditions sur les mêmes questions. Sans fiche, tu mesures le comportement de départ. Avec la bonne fiche fournie directement, tu testes la lecture. Avec la recherche réelle, tu testes la chaîne complète. Un bon prix cité depuis la mauvaise fiche compte comme un échec documenté.',
              'Run three conditions on the same queries. Without a document you measure baseline behavior. Supplying the correct record directly tests reading ability. Automatic retrieval tests the full pipeline. A correct amount citing the wrong sheet fails the evidence requirement.',
            ),
            t(
              'Augmente k et déplace la bonne fiche au début, au milieu puis à la fin. Conserve le budget de contexte pour chaque comparaison de position. Si le rappel monte et que les réponses se dégradent, cherche une confusion entre versions ou un passage utile noyé dans les autres.',
              'Increase k and move the right record to the beginning, middle and end. Hold the context budget fixed when comparing positions. If recall rises while answers deteriorate, check for version confusion or evidence getting lost among distractors.',
            ),
          ],
          [
            t('Fixer une règle de mise en service', 'Define a release criterion'),
            t(
              'Sépare les questions documentées et les ambiguës. Suis la réussite avec preuve sur les premières et les prix inventés sur les secondes. Ajoute le temps de réponse et le coût par requête. Choisis les seuils avant d’évaluer. Conserve les effectifs, car zéro erreur sur vingt essais laisse une grande incertitude : un modèle qui se trompe une fois sur dix y arrive encore dans 12 % des cas. Chaque essai multiplie ses chances par 0,9, et vingt facteurs 0,9 multipliés entre eux donnent environ 0,12.',
              'Separate answerable and ambiguous requests. Track grounded success on the first group and unsupported quotes on the second. Add latency and cost per request. Choose thresholds before evaluation. Keep the sample counts because zero mistakes in twenty trials still leaves substantial uncertainty: a model that is wrong one time in ten still manages it 12% of the time. Each try multiplies its chances by 0.9, and twenty factors of 0.9 multiplied together give about 0.12.',
            ),
          ],
        ],
        example: [
          t('Trois fiches, une seule applicable', 'Three records, one valid result'),
          t(
            'La fiche A de Lyon vaut 6 € jusqu’au 1er mai exclu, donc jusqu’au 30 avril. La fiche B de Lyon vaut 8 € à partir du 1er mai inclus. La fiche C de Lille vaut 6 € toute l’année. Pour Lyon le 1er mai, le résultat est B. Pour Lyon la veille, le résultat est A.',
            'Lyon sheet A quotes €6 until May 1 exclusive, so until April 30. Lyon sheet B quotes €8 from May 1 inclusive. Lille sheet C quotes €6 all year. For Lyon on May 1, the answer is B. For Lyon the day before, it is A.',
          ),
          t(
            'Une recherche sans filtre classe A, C, B. À k = 2, la fiche requise pour Lyon le 1er mai manque. À k = 3 elle est présente, avec deux leurres. Un filtre sur la ville et la date donne B seule. Si la ville manque, demande-la avant de citer un montant.',
            'Retrieval without filters ranks A, C, B. At k = 2 the record required for Lyon on May 1 is missing. At k = 3 it appears alongside two distractors. City and date filters isolate B. If city is missing, ask before quoting a price.',
          ),
        ],
        trap: t(
          'Une citation peut exister et contredire la réponse. Vérifie chaque affirmation contre la version citée, surtout quand deux villes partagent un ancien tarif.',
          'A citation can exist and contradict the answer. Check each claim against the cited version, especially when cities share an old price.',
        ),
        lab: {
          title: t('Attribuer les erreurs de bout en bout', 'Attribute end-to-end errors'),
          task: t(
            'Simule 100 demandes documentées et 20 ambiguës. Chaque bonne réponse exige sa fiche. Compare les effets d’un rappel parfait et d’une lecture parfaite, puis supprime les prix inventés.',
            'Simulate 100 answerable and 20 ambiguous requests. Each correct answer requires its record. Compare perfect retrieval with perfect reading, then eliminate unsupported quotes.',
          ),
          controls: [
            [t('Rappel à k', 'Recall at k'), '%', 0, 100, 1, 90],
            [t('Réussite si fiche présente', 'Success given record'), '%', 0, 100, 1, 90],
            [t('Prix inventés sur 20', 'Guesses out of 20'), '', 0, 20, 1, 4],
          ],
          calc: (r, a, g) => [(r * a) / 100, 100 - r, 5 * g],
          metrics: [
            [t('Réussite avec preuve', 'Grounded success'), '%'],
            [t('Fiches absentes sur 100', 'Records missed per 100'), ''],
            [t('Prix inventés si ambigu', 'Unsupported on ambiguous'), '%'],
          ],
          explain: (r, a, g) =>
            t(
              `Sur 100 cas documentés, ${100 - r} échouent à la recherche et ${f((r * (100 - a)) / 100)} en moyenne après recherche. Les ${g} prix inventés sur 20 relèvent d’un autre test.`,
              `Per 100 answerable cases, ${100 - r} fail retrieval and an expected ${f((r * (100 - a)) / 100)} fail after retrieval. The ${g} guesses out of 20 belong to a separate test.`,
            ),
          answer: t(
            'À 90 % pour les deux étapes, la réussite vaut 81 %. Rendre une seule étape parfaite donne 90 % dans les deux cas. Les prix inventés passent de 20 % à 0 % quand on élimine les quatre erreurs. Il faut encore vérifier que les clarifications sont utiles.',
            'At 90% for both stages, success is 81%. Making just one stage perfect yields 90% in either case. Eliminating the four guesses lowers the unsupported rate from 20% to 0%. You still need to check clarification quality.',
          ),
        },
        quiz: [
          [
            t(
              'Sur 80 questions documentées, la fiche est retrouvée 60 fois et 45 réponses la citent correctement avec le bon tarif. Quel est le taux de réussite conditionnel à sa présence ?',
              'Of 80 answerable questions, 60 retrieve the record and 45 correctly cite it with the right price. What is the success rate given the record was retrieved?',
            ),
            75,
            '%',
            t('Le dénominateur est le nombre de recherches réussies.', 'Divide by successful retrievals.'),
            t(
              '45 ÷ 60 = 75 %. La réussite globale serait 45 ÷ 80.',
              '45 ÷ 60 = 75%. Overall success would use 45 ÷ 80.',
            ),
          ],
          [
            t(
              'Un moteur couvre 80 % des cas. La réponse satisfait toutes les exigences dans 70 % des cas couverts et jamais sans preuve. Quelle part réussit au total ?',
              'Retrieval covers 80% of cases. Answers meet all requirements on 70% of covered cases and never without evidence. What fraction succeeds overall?',
            ),
            56,
            '%',
            t(
              'Multiplie les probabilités en les exprimant entre 0 et 1.',
              'Multiply the probabilities expressed from 0 to 1.',
            ),
            t(
              '0,8 × 0,7 = 0,56. Les 70 % sont mesurés parmi les cas couverts.',
              '0.8 × 0.7 = 0.56. The 70% are measured among covered cases.',
            ),
          ],
        ],
        recall: [
          t(
            'Que faut-il changer quand un prix évolue et que le format de réponse reste bon ?',
            'What should change when a price changes and answer formatting is already correct?',
          ),
          t(
            'Versionne la fiche, ferme la période précédente et mets à jour la recherche. Rejoue les dates frontières et vérifie les citations. Les poids peuvent rester fixes.',
            'Version the record, close the previous validity interval and update retrieval. Replay the boundary dates and verify citations. The weights can stay fixed.',
          ),
        ],
        terms: [
          [
            'RAG',
            t(
              'Génération conditionnée par des informations retrouvées au moment de la demande.',
              'Generation conditioned on information retrieved at request time.',
            ),
          ],
          [
            t('Abstention', 'Abstention'),
            t(
              'Décision de suspendre une affirmation faute de preuve suffisante.',
              'Withholding a claim when the evidence is insufficient.',
            ),
          ],
          [
            t('Rappel à k', 'Recall at k'),
            t(
              'Part des éléments pertinents retrouvés parmi les k premiers résultats, rapportée à tous les éléments pertinents.',
              'Number of relevant items in the first k results divided by all relevant items.',
            ),
          ],
        ],
        refs: [
          [
            'Lewis et al. · Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks',
            'https://arxiv.org/abs/2005.11401',
          ],
          ['Liu et al. · Lost in the Middle', 'https://arxiv.org/abs/2307.03172'],
        ],
      },
    ],
  }
}

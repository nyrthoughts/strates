import { BookOpen, ExternalLink, Plus } from 'lucide-react'
import type { Lesson } from '@/lib/types'
import { tr } from '@/lib/locale'

type Reading = [source: string, url: string, predict: string, observe: string, transfer: string, reasoning: string]

const readings: Record<string, Reading> = {
  1: [
    'Harvard CS50x 2025 · Lecture 0 · ASCII',
    'https://cs50.harvard.edu/x/2025/notes/0/#ascii',
    tr(
      'Write 65 as eight bits. What would an image viewer need to know to display them?',
      'Écris 65 sur huit bits. Que faudrait-il préciser pour les afficher dans une image ?',
    ),
    tr(
      'Find the example with 72, 73 and 33. Separate the numbers stored from the characters the ASCII table assigns them.',
      'Retrouve l’exemple avec 72, 73 et 33. Distingue les nombres stockés des caractères que leur associe la table ASCII.',
    ),
    tr(
      'A file contains 01000010. Can you infer that the writer meant the letter B?',
      'Un fichier contient 01000010. Peux-tu déduire que son auteur voulait écrire B ?',
    ),
    tr(
      '64 + 2 gives 66. ASCII maps 66 to B. An unsigned grayscale pixel could use the same byte for a brightness level. Check the file format.',
      '64 + 2 donne 66. ASCII associe 66 à B. Un pixel en niveaux de gris non signé peut employer le même octet pour sa luminosité. Vérifie le format du fichier.',
    ),
  ],
  2: [
    'NVIDIA · CUDA C++ Programming Guide 12.6.3 · Figure 9',
    'https://docs.nvidia.com/cuda/archive/12.6.3/cuda-c-programming-guide/index.html#shared-memory',
    tr(
      'Draw a 2 × 2 matrix product. Circle every output that needs the first element of A.',
      'Dessine un produit de deux matrices 2 × 2. Entoure les sorties qui utilisent le premier élément de A.',
    ),
    tr(
      'Trace one tile of A into shared memory. Find which rows of the output block reuse it. Read the diagram before the code.',
      'Suis une tuile de A vers la mémoire partagée. Repère les lignes du bloc de sortie qui la réutilisent. Lis le schéma avant le code.',
    ),
    tr(
      'One block computes four columns of C. How many outputs can reuse A[0,0] in that block if it covers row zero?',
      'Un bloc calcule quatre colonnes de C et comprend la ligne zéro. Combien de sorties du bloc peuvent réutiliser A[0,0] ?',
    ),
    tr(
      'Four. Each output C[0,j] needs A[0,0] times B[0,j]. One shared load can feed four multiplications. Other blocks may still load it again.',
      'Quatre. Chaque sortie C[0,j] utilise A[0,0] multiplié par B[0,j]. Une lecture partagée peut servir quatre multiplications. D’autres blocs peuvent le relire.',
    ),
  ],
  3: [
    'NVIDIA · Matrix Multiplication Background · §2',
    'https://docs.nvidia.com/deeplearning/performance/dl-performance-matrix-multiplication/index.html',
    tr(
      'Predict how reusing a weight across more inputs changes operations per byte.',
      'Prédis comment évolue le nombre d’opérations par octet si davantage d’entrées réutilisent chaque poids.',
    ),
    tr(
      'In Math and Memory Bounds, compare the two products with width 128 and 8192. Underline the simplifying assumptions about reads and peak bandwidth.',
      'Dans Math and Memory Bounds, compare les produits de largeur 128 et 8192. Souligne les hypothèses sur les lectures et le débit maximal.',
    ),
    tr(
      'A chip can compute 100 TFLOP/s and read 2 TB/s. A kernel does 30 FLOP per byte. Which limit comes first?',
      'Une puce atteint 100 TFLOP/s et lit 2 To/s. Un noyau effectue 30 FLOP par octet. Quelle limite arrive en premier ?',
    ),
    tr(
      'Memory caps this kernel at 2 × 30 = 60 TFLOP/s. Doubling peak compute leaves that ceiling unchanged. Measure bytes at the memory boundary you used.',
      'La mémoire plafonne ce noyau à 2 × 30 = 60 TFLOP/s. Doubler le pic de calcul laisse ce plafond intact. Mesure les octets à la frontière mémoire choisie.',
    ),
  ],
  4: [
    'Vaswani et al. · Attention Is All You Need · §3.2.1, Figure 2',
    'https://arxiv.org/pdf/1706.03762#page=4',
    tr(
      'Assign a role to each of Q, K and V before reading the equation.',
      'Attribue un rôle à Q, K et V avant de lire l’équation.',
    ),
    tr(
      'Follow the left diagram from the bottom up. Locate the product that scores keys, then the product that mixes values. Mark the mask before softmax.',
      'Remonte le schéma de gauche. Repère le produit qui note les clés, puis celui qui mélange les valeurs. Place le masque avant softmax.',
    ),
    tr(
      'Two keys tie. Their scalar values are 2 and 8. What changes if you mask the second key?',
      'Deux clés sont à égalité. Leurs valeurs scalaires sont 2 et 8. Que change le masquage de la deuxième clé ?',
    ),
    tr(
      'With both visible, equal weights give 5. With only the first visible its weight becomes 1, so the output is 2. Zeroing the second value after softmax would incorrectly give 1.',
      'Avec deux clés visibles, les poids égaux donnent 5. Si seule la première est visible, son poids devient 1 et la sortie vaut 2. Annuler la seconde valeur après softmax aurait donné 1 à tort.',
    ),
  ],
  5: [
    'Hoffmann et al. · Training Compute-Optimal Large Language Models · §3.2, Figure 3',
    'https://arxiv.org/pdf/2203.15556#page=6',
    tr(
      'If you double parameter count at fixed training compute, what must shrink?',
      'Si tu doubles le nombre de paramètres à budget de calcul fixe, que faut-il réduire ?',
    ),
    tr(
      'Trace one IsoFLOP curve. Find the lowest loss along it before comparing different budgets. Every point on that curve spends about the same compute.',
      'Suis une courbe IsoFLOP. Repère son minimum de perte avant de comparer les budgets. Tous les points de cette courbe dépensent environ le même calcul.',
    ),
    tr(
      'Assume cost ≈ 6 × parameters × tokens. Replace 3 billion parameters and 80 billion tokens with 6 billion parameters. How much text fits?',
      'Suppose un coût ≈ 6 × paramètres × tokens. Passe de 3 milliards de paramètres et 80 milliards de tokens à 6 milliards de paramètres. Combien de texte reste-t-il ?',
    ),
    tr(
      '40 billion tokens preserve the product. Both runs fit the budget. You need a validation measurement to choose between them.',
      '40 milliards de tokens préservent le produit. Les deux entraînements tiennent dans le budget. Seule une mesure de validation permet ici de les départager.',
    ),
  ],
  6: [
    'NVIDIA · NCCL · AllReduce / ReduceScatter',
    'https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/usage/collectives.html#allreduce',
    tr(
      'Draw two GPUs with [1,2] and [3,4]. Predict which GPU gets the sum.',
      'Dessine deux GPU avec [1,2] et [3,4]. Prédis quel GPU reçoit la somme.',
    ),
    tr(
      'Compare the result buffers under AllReduce, Reduce and ReduceScatter. Separate the arithmetic from where the result lives.',
      'Compare les tampons de sortie de AllReduce, Reduce et ReduceScatter. Distingue le calcul de l’endroit où se trouve le résultat.',
    ),
    tr(
      'If each GPU only updates its own half of the parameters, can it stop before AllGather?',
      'Si chaque GPU met à jour sa moitié des paramètres, peut-il s’arrêter avant AllGather ?',
    ),
    tr(
      'For that update, yes. A sum ReduceScatter gives the first GPU [4] and the second [6]. A later operation needing the full vector still requires an exchange.',
      'Pour cette mise à jour, oui. Un ReduceScatter par somme donne [4] au premier GPU et [6] au second. Si la suite exige le vecteur entier, un échange restera nécessaire.',
    ),
  ],
  7: [
    'Kwon et al. · PagedAttention · Figure 6',
    'https://arxiv.org/pdf/2309.06180#page=6',
    tr(
      'Sketch a growing request. Must its next token occupy the next physical memory address?',
      'Dessine une requête qui s’allonge. Son prochain token doit-il occuper l’adresse physique suivante ?',
    ),
    tr(
      'Pick one logical block in the table. Follow its arrow into physical memory. Compare sequence order with physical block order.',
      'Choisis un bloc logique dans la table. Suis sa flèche jusqu’à la mémoire physique. Compare l’ordre de la séquence et celui des blocs physiques.',
    ),
    tr(
      'A request needs nine token slots. Blocks hold four slots and are private. What happens when a tenth token arrives?',
      'Une requête occupe neuf places. Chaque bloc privé contient quatre places. Que se passe-t-il au dixième token ?',
    ),
    tr(
      'Nine slots already need three blocks. The tenth fills another slot in the third block. Two slots remain. The next allocation occurs at token thirteen.',
      'Neuf places exigent déjà trois blocs. Le dixième token remplit une autre place du troisième bloc. Il en reste deux. La prochaine allocation arrive au treizième token.',
    ),
  ],
  8: [
    'Zhao et al. · ACT · Figure 5, §IV-A',
    'https://arxiv.org/pdf/2304.13705#page=4',
    tr(
      'Draw a plan for four future commands. Put a mark where a new observation could change the plan.',
      'Dessine un plan de quatre commandes futures. Marque le moment où une nouvelle observation pourrait modifier le plan.',
    ),
    tr(
      'Trace a single time column through the overlapping predictions. Notice how several plans can propose commands for that same instant.',
      'Suis une colonne de temps à travers les prédictions qui se chevauchent. Plusieurs plans proposent des commandes pour le même instant.',
    ),
    tr(
      'Replan every two steps with a four-step horizon. Which plans predict step 3, starting at zero?',
      'Recalcule le plan tous les deux pas sur un horizon de quatre pas. En partant de zéro, quels plans prédisent le pas 3 ?',
    ),
    tr(
      'The first spans 0–3 and the next spans 2–5. Both include step 3. Combining their predictions can smooth movement, though the older plan used an earlier observation.',
      'Le premier couvre les pas 0 à 3 et le suivant les pas 2 à 5. Les deux incluent le pas 3. Combiner les prédictions peut lisser le geste, mais le premier plan utilise une observation plus ancienne.',
    ),
  ],
  9: [
    'MIT · Computation Structures · §6.5 Power Consumption',
    'https://computationstructures.org/notes/cmos/notes.html',
    tr(
      'Draw one output charging and discharging. Where is its stored energy at the end?',
      'Dessine une sortie qui se charge puis se décharge. Où retrouve-t-on l’énergie stockée à la fin ?',
    ),
    tr(
      'Locate each half of CV² in the inverter example. Mark the ideal assumption of zero current at rest. Real devices also leak.',
      'Retrouve les deux moitiés de CV² dans l’exemple de l’inverseur. Repère l’hypothèse idéale de courant nul au repos. Les composants réels présentent aussi des fuites.',
    ),
    tr(
      'Voltage falls by 10% and switching frequency rises by 10%. What happens to dynamic power at fixed activity and capacitance?',
      'La tension baisse de 10 % et la fréquence monte de 10 %. Comment varie la puissance dynamique à activité et capacité fixes ?',
    ),
    tr(
      'The power ratio is 0.9² × 1.1 = 0.891. Dynamic power falls 10.9%. Timing and leakage still need separate checks.',
      'Le rapport vaut 0,9² × 1,1 = 0,891. La puissance dynamique baisse de 10,9 %. Les délais et les fuites restent à vérifier séparément.',
    ),
  ],
  10: [
    'Dive into Deep Learning · Multilayer Perceptrons · Hidden Layers',
    'https://d2l.ai/chapter_multilayer-perceptrons/mlp.html',
    tr(
      'Try to separate the opposite corners of a square from the other two with one straight line.',
      'Essaie de séparer deux coins opposés d’un carré des deux autres avec une droite.',
    ),
    tr(
      'Find the hidden layer equations. Cover the activation function and substitute the first expression into the second. Count the remaining transformations.',
      'Repère les équations de la couche cachée. Cache la fonction d’activation et remplace la première expression dans la seconde. Compte les transformations restantes.',
    ),
    tr(
      'A layer computes 2x + 1. The next multiplies by 3 and subtracts 4. Can this stack alone bend a decision boundary?',
      'Une couche calcule 2x + 1. La suivante multiplie par 3 et retire 4. Cet empilement suffit-il pour courber une frontière ?',
    ),
    tr(
      '3(2x + 1) − 4 = 6x − 1. The pair reduces to one affine map. A nonlinear activation between layers can introduce bends.',
      '3(2x + 1) − 4 = 6x − 1. Les deux couches se réduisent à une transformation affine. Une activation non linéaire entre les couches peut créer des cassures.',
    ),
  ],
  '1-5': [
    'MIT 6.004 · §13.2.3 Load and Store',
    'https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/pages/c13/c13s2/c13s2v3/',
    tr(
      'Draw two boxes for a register and memory. Predict the arrow direction for each instruction.',
      'Dessine deux cases pour un registre et la mémoire. Prédis le sens de la flèche pour chaque instruction.',
    ),
    tr(
      'Pause the video when the memory path appears. Distinguish the address used to select a location from the data transferred.',
      'Mets la vidéo en pause quand le chemin vers la mémoire apparaît. Distingue l’adresse qui sélectionne une case de la donnée transférée.',
    ),
    tr(
      'A register holds 8 and memory slot 30 holds 2. What changes if you store the register at 30, then clear the register?',
      'Un registre contient 8 et la case mémoire 30 contient 2. Tu copies le registre à l’adresse 30 puis tu le remets à zéro. Que reste-t-il ?',
    ),
    tr(
      'The store writes 8 into slot 30. Clearing the register leaves that memory copy intact. A later load retrieves 8.',
      'Le stockage place 8 dans la case 30. Remettre le registre à zéro laisse cette copie intacte. Une lecture ultérieure récupère 8.',
    ),
  ],
  '11-1': [
    'Sennrich et al. · Neural Machine Translation of Rare Words with Subword Units · Algorithm 1',
    'https://arxiv.org/pdf/1508.07909#page=4',
    tr(
      'Write “ab” twice and “ac” once. Count adjacent pairs without crossing word boundaries.',
      'Écris « ab » deux fois et « ac » une fois. Compte les paires voisines sans traverser les frontières des mots.',
    ),
    tr(
      'Find get_stats and merge_vocab. Trace how a word’s frequency contributes to pair counts. The paper also marks word endings.',
      'Repère get_stats et merge_vocab. Suis le rôle de la fréquence du mot dans le décompte des paires. L’article marque aussi les fins de mots.',
    ),
    tr(
      'Ignore end markers. After merging a and b, how many tokens represent those three words?',
      'Ignore les marques de fin. Après la fusion de a et b, combien de tokens représentent ces trois mots ?',
    ),
    tr(
      'Both “ab” occurrences now take one token each. “ac” still takes two. Six input characters become four tokens under this toy vocabulary.',
      'Les deux occurrences de « ab » prennent désormais un token chacune. « ac » en prend toujours deux. Les six caractères deviennent quatre tokens dans ce vocabulaire fictif.',
    ),
  ],
  '11-2': [
    'Vaswani et al. · Attention Is All You Need · §3.1 Decoder',
    'https://arxiv.org/pdf/1706.03762#page=3',
    tr(
      'Draw inputs A B C above targets B C D. Mark any path that would reveal the right answer.',
      'Écris les entrées A B C au-dessus des cibles B C D. Marque tout chemin qui révélerait la bonne réponse.',
    ),
    tr(
      'Find the one-position shift and the mask. Identify the information each prediction is allowed to use from the target sequence.',
      'Repère le décalage d’une position et le masque. Note les informations de la séquence cible accessibles à chaque prédiction.',
    ),
    tr(
      'Can you train the three positions in parallel while preventing the second from seeing C?',
      'Peut-on entraîner les trois positions en parallèle en empêchant la deuxième de voir C ?',
    ),
    tr(
      'Yes. Apply the triangular mask in each attention layer. The second row sees A and B only. C supplies its training target after the prediction.',
      'Oui. Applique le masque triangulaire à chaque couche d’attention. La deuxième ligne ne voit que A et B. C sert de cible après la prédiction.',
    ),
  ],
  '11-3': [
    'Holtzman et al. · The Curious Case of Neural Text Degeneration · §3.1',
    'https://arxiv.org/pdf/1904.09751#page=4',
    tr(
      'Sort probabilities 0.5, 0.3 and 0.2. Predict how many options cover 75% of the mass.',
      'Trie les probabilités 0,5, 0,3 et 0,2. Prédis combien de choix couvrent 75 % de la masse.',
    ),
    tr(
      'Find the smallest set reaching the threshold. Then follow the normalization step that makes the remaining probabilities sum to one.',
      'Repère le plus petit ensemble qui atteint le seuil. Suis ensuite la normalisation qui ramène la somme des probabilités restantes à un.',
    ),
    tr(
      'At a 0.75 threshold, what probability does the first token receive after filtering?',
      'Au seuil de 0,75, quelle probabilité reçoit le premier token après filtrage ?',
    ),
    tr(
      'The first two tokens cover 0.8. Divide 0.5 by 0.8 to get 62.5%. The threshold selects a set. Its actual mass supplies the denominator.',
      'Les deux premiers tokens couvrent 0,8. Divise 0,5 par 0,8 pour obtenir 62,5 %. Le seuil choisit un ensemble. Sa masse réelle fournit le dénominateur.',
    ),
  ],
  '11-4': [
    'Ouyang et al. · Training language models to follow instructions with human feedback · Figure 2',
    'https://arxiv.org/pdf/2203.02155#page=3',
    tr(
      'Describe what a person supplies when demonstrating a response and when ranking two responses.',
      'Décris ce qu’une personne fournit quand elle rédige une réponse puis quand elle classe deux réponses.',
    ),
    tr(
      'Trace the three stages. Mark the model that predicts preferences and the model that writes text. This paper uses PPO for the final stage.',
      'Suis les trois étapes. Identifie le modèle qui prédit les préférences et celui qui écrit. L’article utilise PPO pour la dernière étape.',
    ),
    tr(
      'If both candidate answers contain the same factual mistake, does choosing the clearer one teach the missing fact?',
      'Si les deux réponses proposées contiennent la même erreur factuelle, choisir la plus claire enseigne-t-il le fait manquant ?',
    ),
    tr(
      'The ranking distinguishes these two answers. It provides no contrast on the shared mistake. Add an accurate alternative and test factuality separately.',
      'Le classement départage ces deux réponses. Il ne fournit aucun contraste sur l’erreur commune. Ajoute une réponse exacte et évalue les faits séparément.',
    ),
  ],
  '11-5': [
    'Lewis et al. · Retrieval-Augmented Generation · Figure 1',
    'https://arxiv.org/pdf/2005.11401#page=2',
    tr(
      'Write a question whose answer changed this year. Identify the passage that would settle it.',
      'Écris une question dont la réponse a changé cette année. Identifie le passage qui permettrait de trancher.',
    ),
    tr(
      'Follow the query into the retriever and the retrieved documents into the generator. Mark the first point where evidence can go missing.',
      'Suis la requête dans le moteur de recherche, puis les documents vers le générateur. Repère la première étape où la preuve peut manquer.',
    ),
    tr(
      'The system gives an outdated answer. Which experiment isolates retrieval from generation?',
      'Le système donne une réponse périmée. Quelle expérience permet d’isoler la recherche de la génération ?',
    ),
    tr(
      'Keep the prompt and model fixed. Substitute a verified current passage. If that repairs the answer, inspect retrieval. If it fails again, examine how the model uses the evidence.',
      'Garde la consigne et le modèle fixes. Fournis un passage récent vérifié. Si cela corrige la réponse, examine la recherche. Sinon, étudie comment le modèle utilise la preuve.',
    ),
  ],
  '12-1': [
    'Dosovitskiy et al. · An Image is Worth 16x16 Words · Figure 1',
    'https://arxiv.org/pdf/2010.11929#page=3',
    tr(
      'Draw a 32 × 32 image and mark 16 × 16 patches. Predict the sequence length.',
      'Dessine une image de 32 × 32 et marque des tuiles de 16 × 16. Prédis la longueur de la séquence.',
    ),
    tr(
      'Follow one patch through projection. Identify the extra classification token and the position information added before the encoder.',
      'Suis une tuile dans la projection. Repère le token de classification supplémentaire et les informations de position ajoutées avant l’encodeur.',
    ),
    tr(
      'With one classification token, how many attention scores per head do 16 × 16 and 8 × 8 patches require?',
      'Avec un token de classification, combien de scores d’attention par tête demandent des tuiles de 16 × 16 puis de 8 × 8 ?',
    ),
    tr(
      'Four patches plus one token give 5² = 25 scores. Sixteen patches plus one give 17² = 289. The extra token matters in small examples.',
      'Quatre tuiles et un token donnent 5² = 25 scores. Seize tuiles et un token donnent 17² = 289. Le token supplémentaire compte dans ces petits exemples.',
    ),
  ],
  '12-2': [
    'Radford et al. · CLIP · Figure 1',
    'https://arxiv.org/pdf/2103.00020#page=2',
    tr(
      'Arrange three pictures and three captions into a grid. Mark the intended pairs.',
      'Dispose trois images et trois légendes en grille. Marque les paires attendues.',
    ),
    tr(
      'Compare the image and text encoders. Follow one row, then one column, of the similarity matrix. Each direction poses a different retrieval task.',
      'Compare les encodeurs d’image et de texte. Suis une ligne puis une colonne de la matrice de similarité. Chaque sens pose un problème de recherche différent.',
    ),
    tr(
      'With three distinct one-to-one matches, how many unmatched entries are in the grid?',
      'Avec trois paires distinctes en correspondance unique, combien de cases restent sans correspondance ?',
    ),
    tr(
      'Nine comparisons minus three matched pairs leave six. An unmatched caption could still describe another picture correctly, creating a misleading training signal.',
      'Neuf comparaisons moins trois paires donnent six cases. Une légende non associée pourrait pourtant décrire correctement une autre image, ce qui brouille le signal d’apprentissage.',
    ),
  ],
  '12-3': [
    'Liu et al. · Visual Instruction Tuning · Figure 1',
    'https://arxiv.org/pdf/2304.08485#page=4',
    tr(
      'List the two dimensions of a visual feature matrix. Which one must match the language model?',
      'Écris les deux dimensions d’une matrice de caractéristiques visuelles. Laquelle doit correspondre au modèle de langage ?',
    ),
    tr(
      'Find the projection between the vision encoder and language model. Distinguish the number of image vectors from the width of each vector.',
      'Repère la projection entre l’encodeur visuel et le modèle de langage. Distingue le nombre de vecteurs de la largeur de chacun.',
    ),
    tr(
      'A projection changes each of 64 vectors from width 512 to 2,048. How many visual positions reach the decoder?',
      'Une projection transforme chacun des 64 vecteurs de largeur 512 en vecteur de largeur 2 048. Combien de positions visuelles arrivent au décodeur ?',
    ),
    tr(
      'Still 64. Multiplying [64, 512] by [512, 2048] gives [64, 2048]. Reducing position count would need another operation such as pooling.',
      'Toujours 64. Le produit de [64, 512] par [512, 2048] donne [64, 2048]. Réduire le nombre de positions demanderait une autre opération, comme une moyenne par groupe.',
    ),
  ],
  '12-4': [
    'Ho et al. · Denoising Diffusion Probabilistic Models · Algorithms 1–2',
    'https://arxiv.org/pdf/2006.11239#page=4',
    tr(
      'Sketch the direction that adds noise, then draw the direction that creates a sample.',
      'Dessine le sens qui ajoute du bruit, puis celui qui génère une image.',
    ),
    tr(
      'Compare where a time step is sampled during training with the loop over time steps during generation. Locate the repeated network call.',
      'Compare le tirage d’un instant pendant l’entraînement à la boucle sur les instants pendant la génération. Repère l’appel répété au réseau.',
    ),
    tr(
      'A sampler calls the network once per step for 50 steps. Each call takes 12 ms. What time can you account for?',
      'Un échantillonneur appelle le réseau une fois par étape sur 50 étapes. Chaque appel prend 12 ms. Quelle durée peux-tu expliquer ?',
    ),
    tr(
      '50 × 12 = 600 ms for sequential calls. Decoding and transfers can add time. Changing the step count also requires checking the images again.',
      '50 × 12 = 600 ms pour les appels successifs. Le décodage et les transferts peuvent ajouter du temps. Si tu modifies le nombre d’étapes, réévalue aussi les images.',
    ),
  ],
}

export function GuidedReading({ lesson }: { lesson: Lesson }) {
  const specific = readings[lesson.id]
  const reading = specific || readings[lesson.i + 1]
  if (!reading) return null
  const [source, url, predict, observe, transfer, reasoning] = reading
  return (
    <details key={lesson.id} className="study-fold">
      <summary>
        <BookOpen size={17} aria-hidden />
        {specific ? tr('Guided reading', 'Lecture guidée') : tr('Module reading', 'Lecture guidée du module')}
        <Plus className="study-plus" size={17} aria-hidden />
      </summary>
      <div>
        <dl>
          <div>
            <dt>{tr('Predict before opening the source', 'Prédis avant d’ouvrir la source')}</dt>
            <dd>{predict}</dd>
          </div>
          <div>
            <dt>{tr('Follow the evidence', 'Retrouve la preuve')}</dt>
            <dd>{observe}</dd>
            <dd>
              <a href={url} target="_blank" rel="noopener noreferrer">
                <span lang="en">{source}</span> <ExternalLink size={14} aria-hidden />
                <small>{tr('English, new tab', 'Anglais, nouvel onglet')}</small>
              </a>
            </dd>
          </div>
        </dl>
        <details>
          <summary>{tr('Close the source and try a new case', 'Ferme la source et essaie un autre cas')}</summary>
          <label className="study-note">
            {transfer}
            <textarea
              rows={2}
              placeholder={tr(
                'Reason it out here. Temporary draft.',
                'Explique ton raisonnement ici. Brouillon temporaire.',
              )}
            />
          </label>
          <details>
            <summary>{tr('Compare your reasoning', 'Compare ton raisonnement')}</summary>
            <p>{reasoning}</p>
          </details>
        </details>
      </div>
    </details>
  )
}

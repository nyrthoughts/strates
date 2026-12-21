import { tr } from '@/lib/locale'

type Introduction = {
  title: string
  story: string
  question: string
  choices: [string, string]
  answer: 0 | 1
  reason: string
}

// Keys are stable lesson IDs. The order of the modules can change independently.
export const introductions: Record<string, Introduction> = {
  '1-1': {
    title: tr('A cue in the dark', 'Un signal dans le noir'),
    story: tr(
      'A stagehand needs to copy your two light switches. You text “one on, one off”.',
      'Un collègue doit reproduire le réglage de tes deux interrupteurs. Tu lui écris « un allumé, un éteint ».',
    ),
    question: tr('Can he tell which one to turn on?', 'Peut-il savoir lequel allumer ?'),
    choices: [
      tr('Yes, he knows how many', 'Oui, il connaît le nombre'),
      tr('He needs the position', 'Il lui manque la position'),
    ],
    answer: 1,
    reason: tr(
      'Write the left switch first. Use 1 for on and 0 for off. Now 10 means just the left light is on, and 01 means just the right one is on.',
      'Note d’abord le bouton de gauche. Écris 1 pour « allumé » et 0 pour « éteint ». Avec 10, tu allumes à gauche. Avec 01, tu allumes à droite.',
    ),
  },
  '1-5': {
    title: tr('Two tickets at the box office', 'Deux billets au guichet'),
    story: tr(
      'The till needs to add €3 and €5. It has read the first price. The second price is still on its way from memory.',
      'La caisse doit additionner 3 € et 5 €. Elle a lu le premier prix. Elle attend encore que la mémoire lui envoie le second.',
    ),
    question: tr('What can the till do with the first price?', 'Que peut faire la caisse avec le premier prix ?'),
    choices: [
      tr('Hold it until the next one arrives', 'Le garder en attendant le second'),
      tr('Calculate the final total', 'Calculer le total définitif'),
    ],
    answer: 0,
    reason: tr(
      'The processor keeps 3 in a small storage slot called a register. Once 5 arrives, it has both numbers for the addition.',
      'Le processeur garde le 3 dans une petite case appelée registre. Quand le 5 arrive, il dispose des deux nombres pour l’addition.',
    ),
  },
  '1-2': {
    title: tr('One trip or ten?', 'Un trajet ou dix ?'),
    story: tr(
      'You need ten crates of stage lights. Your cart holds all ten. Each visit to the storeroom takes a minute to unlock the door.',
      'Tu dois rapporter dix caisses de projecteurs. Ton chariot peut toutes les contenir. À chaque visite, ouvrir la réserve prend une minute.',
    ),
    question: tr(
      'Which plan wastes less time at the door?',
      'Quel choix te fait perdre le moins de temps à la porte ?',
    ),
    choices: [
      tr('One full cart', 'Un chariot plein'),
      tr('Ten trips with one crate each', 'Dix trajets avec une caisse'),
    ],
    answer: 0,
    reason: tr(
      'One trip means one minute unlocking the door instead of ten. A computer can also pay a startup delay each time it asks for data.',
      'Tu passes une minute à ouvrir la porte au lieu de dix. Dans un ordinateur aussi, chaque demande de données peut entraîner un délai de départ.',
    ),
  },
  '1-3': {
    title: tr('Two teams, six baskets', 'Deux équipes, six paniers'),
    story: tr(
      'The red team scores three baskets worth two points each. The blue team scores three worth three points each.',
      'Les rouges marquent trois paniers à deux points. Les bleus marquent trois paniers à trois points.',
    ),
    question: tr('Who is ahead?', 'Qui mène au score ?'),
    choices: [tr('It’s a tie', 'Égalité'), tr('The blue team', 'Les bleus')],
    answer: 1,
    reason: tr(
      'Red scores 3 × 2 = 6. Blue scores 3 × 3 = 9. The value assigned to each basket is its weight. A model uses weights to score clues.',
      'Les rouges ont 3 × 2 = 6 points, les bleus 3 × 3 = 9. Un modèle peut aussi donner plus de points à certains indices. On appelle cette valeur un poids.',
    ),
  },
  '1-4': {
    title: tr('A bag of possible endings', 'Un sac de fins possibles'),
    story: tr(
      'To complete “The sky is…”, draw a slip from a bag. Three say “blue” and one says “grey”. Put the slip back and shake the bag.',
      'Pour compléter « Le ciel est… », pioche dans un sac. Trois papiers disent « bleu » et un dit « gris ». Remets le papier et mélange.',
    ),
    question: tr(
      'If you drew grey, can you draw grey again?',
      'Si tu as tiré « gris », peux-tu le tirer à nouveau ?',
    ),
    choices: [
      tr('Yes, on the very next draw', 'Oui, dès le tirage suivant'),
      tr('Only after drawing blue', 'Seulement après avoir tiré « bleu »'),
    ],
    answer: 0,
    reason: tr(
      'All four slips are back in the bag. Grey still has one chance in four. A model can also draw from several possible endings.',
      'Les quatre papiers sont de nouveau dans le sac. « Gris » garde une chance sur quatre. Un modèle peut aussi tirer une suite parmi plusieurs possibilités.',
    ),
  },
  '2-1': {
    title: tr('Eight cooks, one kitchen', 'Huit personnes en cuisine'),
    story: tr(
      'Eight cooks each have a worktop and a knife. You need eight apples sliced and one cake baked, then iced.',
      'Huit personnes ont chacune une planche et un couteau. Tu dois couper huit pommes et préparer un gâteau à glacer après cuisson.',
    ),
    question: tr('Which tasks can all start together?', 'Quelles tâches peuvent toutes commencer en même temps ?'),
    choices: [
      tr('Baking and icing the cake', 'Cuire et glacer le gâteau'),
      tr('Slicing the eight apples', 'Couper les huit pommes'),
    ],
    answer: 1,
    reason: tr(
      'Each cook can slice an apple independently. The icing has to wait. A graphics processor, or GPU, can run many independent calculations together.',
      'Chacun peut couper sa pomme sans attendre les autres. Le glaçage doit attendre la cuisson. Un processeur graphique, ou GPU, peut effectuer de nombreux calculs indépendants en parallèle.',
    ),
  },
  '2-2': {
    title: tr('Keep the recipe close', 'La recette à portée de main'),
    story: tr(
      'You make twelve batches of the same dough. The recipe lives in a book across the kitchen. There is room for one card by your bowl.',
      'Tu prépares douze fois la même pâte. Le livre de recettes est au fond de la cuisine. Tu as la place pour une fiche près du saladier.',
    ),
    question: tr('How can you cut down on trips?', 'Comment limiter les allers-retours ?'),
    choices: [
      tr('Copy the recipe onto the card', 'Copier la recette sur la fiche'),
      tr('Buy a larger recipe book', 'Prendre un livre plus grand'),
    ],
    answer: 0,
    reason: tr(
      'After the first trip you can read the card. A small, fast memory called a cache keeps frequently used numbers close to the circuits that need them.',
      'Après le premier trajet, la fiche suffit. Une petite mémoire rapide appelée cache garde les nombres réutilisés près des circuits qui en ont besoin.',
    ),
  },
  '2-3': {
    title: tr('One basket, two shops', 'Un panier, deux magasins'),
    story: tr(
      'You want two loaves and three apples. Two shops charge different prices for each item. You compare the totals.',
      'Tu veux acheter deux pains et trois pommes. Deux magasins affichent des prix différents pour chaque article. Tu compares les deux factures.',
    ),
    question: tr('What stays the same when you switch shops?', 'Que gardes-tu en changeant de magasin ?'),
    choices: [
      tr('The price of each item', 'Le prix de chaque article'),
      tr('The quantities in the basket', 'Les quantités du panier'),
    ],
    answer: 1,
    reason: tr(
      'Pair the same quantities with each shop’s prices. Multiply each pair and add. In a matrix product, each total fills one cell of a table.',
      'Associe les mêmes quantités aux prix de chaque magasin. Multiplie chaque quantité par son prix, puis additionne. Dans un produit de matrices, chaque total remplit une case du tableau.',
    ),
  },
  '2-4': {
    title: tr('A small desk', 'Un tout petit bureau'),
    story: tr(
      'You compare four baskets at four shops. Your desk fits two shopping lists and two price sheets. The rest are in a drawer.',
      'Tu compares quatre paniers dans quatre magasins. Ton bureau peut accueillir deux listes de courses et deux tarifs. Le reste est dans un tiroir.',
    ),
    question: tr(
      'Before opening the drawer again, how many totals can you get?',
      'Combien de totaux peux-tu calculer avant de rouvrir le tiroir ?',
    ),
    choices: [
      tr('Two, one per basket', 'Deux, un par panier'),
      tr('Four, two per basket', 'Quatre, deux par panier'),
    ],
    answer: 1,
    reason: tr(
      'Each basket can be priced twice with the sheets on hand. A GPU can reuse a small block of numbers this way before fetching the next block.',
      'Chaque panier peut être chiffré avec chacun des deux tarifs. Le GPU réutilise ainsi un petit bloc de nombres avant de charger le suivant.',
    ),
  },
  '3-1': {
    title: tr('The empty conveyor belt', 'Le tapis roulant vide'),
    story: tr(
      'A conveyor delivers five boxes a minute. The packer can seal ten a minute and often waits for the next box.',
      'Un tapis apporte cinq cartons par minute. La machine peut en fermer dix par minute et attend souvent le prochain carton.',
    ),
    question: tr(
      'Which upgrade would increase output?',
      'Quel changement permettrait de fermer plus de cartons par minute ?',
    ),
    choices: [
      tr('Deliver more boxes each minute', 'Livrer plus de cartons par minute'),
      tr('Seal boxes faster', 'Accélérer la fermeture'),
    ],
    answer: 0,
    reason: tr(
      'The packer already has time to spare. A chip can also wait for numbers to arrive. Whichever rate runs out first sets the speed limit.',
      'La machine a déjà du temps libre. Une puce peut aussi attendre les nombres dont elle a besoin. La vitesse dépend du premier élément qui atteint sa limite.',
    ),
  },
  '3-2': {
    title: tr('Print a run of posters', 'Une série d’affiches'),
    story: tr(
      'Each print job takes a minute to load the design. You can print several copies in one job, each on its own sheet.',
      'À chaque lancement, l’imprimante met une minute à charger le dessin. Tu peux lancer plusieurs copies ensemble, chacune sur sa propre feuille.',
    ),
    question: tr(
      'Which cost do the copies share in a single job?',
      'Que peux-tu partager entre les copies d’une même série ?',
    ),
    choices: [
      tr('The sheet of paper', 'La feuille de papier'),
      tr('The time to load the design', 'Le temps de chargement du dessin'),
    ],
    answer: 1,
    reason: tr(
      'One load can serve the whole run. In a batch, a model can use the same weights for several messages. Each message still needs its own result.',
      'Un chargement suffit pour toute la série. Un modèle peut réutiliser les mêmes poids pour un lot de messages. Chaque message a toujours son propre résultat.',
    ),
  },
  '3-3': {
    title: tr('A ruler with eight marks', 'Une règle à huit graduations'),
    story: tr(
      'On a ruler, the first mark is zero. You can record lengths only at the eight marks. You double the space between marks.',
      'Ta règle a huit traits à partir de zéro. Tu arrondis chaque mesure au trait le plus proche. Tu doubles l’espace entre les traits.',
    ),
    question: tr(
      'What happens to two very similar lengths?',
      'Que se passe-t-il pour deux longueurs très proches ?',
    ),
    choices: [
      tr('They may round to the same mark', 'Elles risquent de finir au même trait'),
      tr('They become easier to tell apart', 'Tu les distingues plus facilement'),
    ],
    answer: 0,
    reason: tr(
      'Wider spacing lets you reach farther but hides small differences. A compressed model faces the same tradeoff when it rounds its weights.',
      'Avec des traits plus espacés, la règle va plus loin mais distingue moins de détails. On fait le même choix quand on arrondit les poids d’un modèle pour gagner de la place.',
    ),
  },
  '3-4': {
    title: tr('A frame at a time', 'Une image à la fois'),
    story: tr(
      'A camera app applies a filter to each frame. It spends nine milliseconds reading the frame and one applying the filter.',
      'Une appli vidéo traite les images une par une. Elle passe neuf millisecondes à lire chaque image et une à appliquer un filtre.',
    ),
    question: tr('Which change would save more time?', 'Quel changement ferait gagner le plus de temps ?'),
    choices: [
      tr('Halve the filtering time', 'Diviser par deux le temps du filtre'),
      tr('Halve the reading time', 'Diviser par deux le temps de lecture'),
    ],
    answer: 1,
    reason: tr(
      'Faster reads save 4.5 milliseconds per frame. A faster filter saves only 0.5. Reading weights from memory can also limit how fast a model writes.',
      'Tu gagnes 4,5 millisecondes sur la lecture ou 0,5 sur le filtre. Quand un modèle écrit, le temps de lecture des poids en mémoire peut aussi limiter sa cadence.',
    ),
  },
  '4-1': {
    title: tr('One word, two meanings', 'Un mot, deux sens'),
    story: tr(
      'Someone says “bat”. You picture an animal. Then you hear the whole sentence, “I hit the ball with my bat.”',
      'On te dit « souris ». Tu imagines un animal. Puis tu entends la phrase entière, « Je branche ma souris sur mon ordinateur. »',
    ),
    question: tr('What helped you change your interpretation?', 'Quel indice te fait changer d’interprétation ?'),
    choices: [
      tr('The surrounding words', 'Les mots autour'),
      tr('The spelling of “bat”', 'L’orthographe de « souris »'),
    ],
    answer: 0,
    reason: tr(
      'The spelling stays the same. A model starts with a list of numbers for a piece of text, then updates it using clues from the other words.',
      'L’orthographe reste la même. Le modèle part d’une liste de nombres pour un morceau de texte. Il la modifie à l’aide des indices fournis par les autres mots.',
    ),
  },
  '4-2': {
    title: tr('Mix two voices', 'Deux voix à la radio'),
    story: tr(
      'A radio host mixes two microphones. Each initially contributes half the sound. She raises the share of the guest’s voice.',
      'Une animatrice mélange le son de deux micros. Chacun contribue pour moitié au départ. Elle augmente la part de la voix de son invité.',
    ),
    question: tr('Whose voice will stand out in the mix?', 'Quelle voix ressortira du mélange ?'),
    choices: [tr('The host’s', 'Celle de l’animatrice'), tr('The guest’s', 'Celle de l’invité')],
    answer: 1,
    reason: tr(
      'The guest contributes a larger share. Attention works like a mixer. It sets how much each visible part of the text contributes to a new result.',
      'La voix de l’invité pèse davantage. L’attention fonctionne comme une table de mixage. Elle règle la contribution de chaque partie visible du texte au nouveau résultat.',
    ),
  },
  '4-3': {
    title: tr('One more guest', 'Une personne de plus'),
    story: tr(
      'At a reception, each new guest gets a name tag and greets everyone who arrived earlier. Ten people are already there.',
      'À une réception, chaque personne qui arrive reçoit un badge et salue tous les gens déjà présents. Il y a déjà dix invités.',
    ),
    question: tr(
      'For the next guest, which takes more individual actions?',
      'Pour la prochaine arrivée, quelle tâche comporte le plus de gestes ?',
    ),
    choices: [
      tr('Giving out a name tag', 'Donner un badge'),
      tr('Greeting the previous guests', 'Saluer les invités précédents'),
    ],
    answer: 1,
    reason: tr(
      'One badge, ten greetings. Adding a piece of text can require one new calculation for that piece and many comparisons with earlier pieces.',
      'Un badge, dix salutations. Ajouter un morceau de texte peut demander un calcul pour ce morceau et de nombreuses comparaisons avec les morceaux précédents.',
    ),
  },
  '4-4': {
    title: tr('A short reply to a long letter', 'Une longue lettre, une réponse courte'),
    story: tr(
      'You ask a colleague to check a report for spelling mistakes. She must read every page, then reply with a single word, “yes” or “no”.',
      'Tu demandes à une collègue si un rapport contient des fautes. Elle doit lire chaque page puis répondre par un seul mot, « oui » ou « non ».',
    ),
    question: tr(
      'Which part takes longer if you add twenty pages?',
      'Quelle partie prend plus de temps si tu ajoutes vingt pages ?',
    ),
    choices: [tr('Reading the request', 'Lire la demande'), tr('Writing a single word', 'Écrire un seul mot')],
    answer: 0,
    reason: tr(
      'She has more to read and still writes one word. A language model also processes the request before producing its first word. A longer input can increase that wait.',
      'Elle a plus de texte à lire et écrit toujours un seul mot. Un modèle de langage traite aussi la demande avant de répondre. Un texte plus long peut augmenter cette attente.',
    ),
  },
  '4-5': {
    title: tr('Four readers, one map', 'Quatre lecteurs, une carte'),
    story: tr(
      'Four friends sit around a map. Each is looking for a different station. Everyone can see the map clearly.',
      'Quatre amis sont autour d’un plan. Chacun cherche une station différente. Tout le monde voit bien le plan.',
    ),
    question: tr(
      'How many copies do they need to answer all four questions?',
      'Combien de plans leur faut-il pour répondre aux quatre questions ?',
    ),
    choices: [tr('Four copies', 'Quatre exemplaires'), tr('One shared copy', 'Un exemplaire partagé')],
    answer: 1,
    reason: tr(
      'The questions differ, but the map is the same. Several attention calculations can consult a shared set of stored numbers, which saves memory.',
      'Les questions diffèrent, mais le plan est le même. Plusieurs calculs d’attention peuvent consulter les mêmes nombres déjà stockés, ce qui économise de la mémoire.',
    ),
  },
  '5-1': {
    title: tr('Tune a guitar by ear', 'Accorder une guitare'),
    story: tr(
      'A guitar string sounds slightly flat. Tightening the string raises its pitch. You want to reach the right note.',
      'Une corde de guitare produit une note légèrement trop grave. La tendre rend le son plus aigu. Tu veux atteindre la note juste.',
    ),
    question: tr(
      'What could go wrong if you turn the peg too far?',
      'Que risques-tu si tu tournes trop la clé pour tendre la corde ?',
    ),
    choices: [
      tr('The note becomes too high', 'La note devient trop aiguë'),
      tr('The note becomes even lower', 'La note devient encore plus grave'),
    ],
    answer: 0,
    reason: tr(
      'You can move in the right direction and overshoot. During training, the learning rate controls how large a correction the model makes.',
      'Même dans le bon sens, tu peux dépasser la cible. Pendant l’entraînement, le taux d’apprentissage règle la taille des corrections du modèle.',
    ),
  },
  '5-2': {
    title: tr('Mark a stack of papers', 'Une pile de copies'),
    story: tr(
      'You have one hour to grade exams. A new checklist doubles the time you spend on each paper.',
      'Tu as une heure pour corriger des copies. Une nouvelle grille double le temps que tu consacres à chaque copie.',
    ),
    question: tr(
      'What happens to the number of papers you can finish?',
      'Combien de copies peux-tu corriger en une heure ?',
    ),
    choices: [tr('About half as many', 'Environ deux fois moins'), tr('The same number', 'Autant qu’avant')],
    answer: 0,
    reason: tr(
      'Twice as much work on each paper leaves room for half as many. At a fixed computing budget, a larger dense model can process less training text.',
      'Chaque copie demande deux fois plus de travail. À budget de calcul fixe, un modèle qui utilise davantage de poids pour chaque mot peut traiter moins de texte à l’entraînement.',
    ),
  },
  '5-3': {
    title: tr('Room for corrections', 'De la place pour les corrections'),
    story: tr(
      'Your desk fits one open notebook. You can read it comfortably. To revise it, you also need a sheet of corrections and a log of earlier changes.',
      'Un cahier ouvert occupe tout ton bureau. Pour le corriger, tu veux poser à côté une feuille de calcul et la liste de tes changements précédents.',
    ),
    question: tr('Can everything stay open at once?', 'Peux-tu tout garder ouvert en même temps ?'),
    choices: [
      tr('Yes, the notebook fits', 'Oui, le cahier tient'),
      tr('You need more space', 'Il faut plus de place'),
    ],
    answer: 1,
    reason: tr(
      'Corrections take up space too. Training a model often means storing its weights, the direction of each correction and a history of past updates.',
      'Les corrections prennent aussi de la place. Pour entraîner un modèle, on garde souvent ses poids, les indications pour les corriger et un historique des ajustements.',
    ),
  },
  '5-4': {
    title: tr('Average a pile of receipts', 'La moyenne des tickets'),
    story: tr(
      'A café wants the average bill. You can read one receipt at a time. You have room to keep two numbers as you go.',
      'Un café cherche le montant moyen de ses additions. Tu lis un ticket à la fois. Tu as la place de garder deux nombres au fil de la lecture.',
    ),
    question: tr(
      'Which two numbers let you find the exact average?',
      'Quels nombres permettent de retrouver la moyenne exacte ?',
    ),
    choices: [
      tr('Running total and receipt count', 'Somme et nombre de tickets'),
      tr('Smallest and largest bills', 'Plus petite et plus grande addition'),
    ],
    answer: 0,
    reason: tr(
      'Divide the total by the count. You can put each receipt away as you go. FlashAttention also updates a compact summary after each block, using a weighted calculation.',
      'Divise la somme par le nombre de tickets. Tu peux ranger les tickets au fur et à mesure. FlashAttention met aussi à jour un résumé par bloc, avec un calcul pondéré.',
    ),
  },
  '6-1': {
    title: tr('Two doors, one audience', 'Deux portes, un public'),
    story: tr(
      'Léa and Max count people at separate entrances to a concert. By showtime they both need the total attendance.',
      'Léa et Max comptent les entrées d’un concert à deux portes différentes. Au début du spectacle, chacun doit connaître l’affluence totale.',
    ),
    question: tr(
      'Which exchange gives them both the total?',
      'Quel échange permet aux deux de connaître le total ?',
    ),
    choices: [
      tr('Only Léa sends her count', 'Seule Léa envoie son chiffre'),
      tr('Each sends their count to the other', 'Chacun envoie son chiffre à l’autre'),
    ],
    answer: 1,
    reason: tr(
      'Each person can now add the two counts. When GPUs split work, they sometimes need to combine their partial results and give every GPU the same total.',
      'Chacun peut alors faire la somme. Quand les GPU se partagent un travail, ils doivent parfois réunir leurs résultats partiels et donner à chacun le même total.',
    ),
  },
  '6-2': {
    title: tr('A book too big for one shelf', 'Un livre trop grand pour une étagère'),
    story: tr(
      'An encyclopedia has six volumes. Each of two shelves holds four volumes. You need every volume within reach.',
      'Une encyclopédie compte six volumes. Chacune de tes deux étagères peut accueillir quatre volumes. Tu veux avoir toute la collection sous la main.',
    ),
    question: tr('Which plan fits?', 'Comment faire tenir la collection ?'),
    choices: [
      tr('Put three volumes on each shelf', 'Ranger trois volumes par étagère'),
      tr('Put a full set on each shelf', 'Ranger une collection complète sur chaque étagère'),
    ],
    answer: 0,
    reason: tr(
      'Splitting the collection keeps each shelf within its limit. To use the combined memory of several GPUs, you have to decide which data each one keeps.',
      'En répartissant les volumes, tu respectes la limite de chaque étagère. Pour utiliser la mémoire de plusieurs GPU, il faut choisir quelles données chacun garde.',
    ),
  },
  '6-3': {
    title: tr('Tea and toast', 'Du thé et des tartines'),
    story: tr(
      'The kettle takes three minutes. The toaster takes two. You start both at the same time.',
      'La bouilloire met trois minutes à chauffer l’eau. Le grille-pain met deux minutes à dorer le pain. Tu les lances ensemble.',
    ),
    question: tr('When will both be ready?', 'Au bout de combien de temps tout sera-t-il prêt ?'),
    choices: [tr('Five minutes', 'Cinq minutes'), tr('Three minutes', 'Trois minutes')],
    answer: 1,
    reason: tr(
      'The toast is ready while the water is still heating. A GPU can sometimes transfer data during a calculation. The shared minutes count only once.',
      'Le pain est prêt pendant que l’eau chauffe encore. Un GPU peut parfois transférer des données pendant un calcul. On ne compte qu’une fois le temps commun.',
    ),
  },
  '6-4': {
    title: tr('The busiest counter', 'Le guichet le plus chargé'),
    story: tr(
      'The station has a counter for tickets and another for refunds. Ten people want refunds and one needs a ticket. Each request takes a minute.',
      'La gare a un guichet pour les billets et un autre pour les remboursements. Dix personnes veulent un remboursement, une veut un billet. Chaque demande prend une minute.',
    ),
    question: tr(
      'What determines when both queues will be empty?',
      'Que faut-il regarder pour savoir quand les deux files seront vides ?',
    ),
    choices: [
      tr('The refund queue', 'La file des remboursements'),
      tr('The average queue length', 'La longueur moyenne des files'),
    ],
    answer: 0,
    reason: tr(
      'Refunds take ten minutes even though the ticket counter is free after one. A model that routes work to specialists can also end up waiting for its busiest expert.',
      'Les remboursements prennent dix minutes même si l’autre guichet finit en une minute. Un modèle qui répartit le travail entre spécialistes peut aussi attendre le plus chargé.',
    ),
  },
  '6-5': {
    title: tr('Where to restart', 'Où reprendre la partie'),
    story: tr(
      'A game pauses briefly every time it saves. After a crash you can restart only from the latest save.',
      'Un jeu se met brièvement en pause à chaque sauvegarde. Après une panne, tu reprends à la dernière sauvegarde.',
    ),
    question: tr('What changes if you save more often?', 'Que se passe-t-il si tu sauvegardes plus souvent ?'),
    choices: [
      tr('Less to replay, more pauses', 'Moins à rejouer, plus de pauses'),
      tr('Less to replay, fewer pauses', 'Moins à rejouer, moins de pauses'),
    ],
    answer: 0,
    reason: tr(
      'A more recent save limits what you lose, but every save takes time. Large training runs face the same choice when they save a copy of their progress.',
      'Une sauvegarde plus récente limite la perte, mais chacune prend du temps. Un long entraînement pose le même dilemme à chaque enregistrement de son état.',
    ),
  },
  '7-1': {
    title: tr('The first line of a live caption', 'Le premier sous-titre en direct'),
    story: tr(
      'Two apps finish transcribing a speech at the same time. One shows words as they arrive. The other waits until the end.',
      'Deux applis finissent de transcrire un discours au même moment. L’une affiche les mots au fur et à mesure. L’autre attend la fin.',
    ),
    question: tr(
      'Which measurement tells you when you can start reading?',
      'Quelle mesure te dit quand tu peux commencer à lire ?',
    ),
    choices: [
      tr('Time to the last word', 'Le délai avant le dernier mot'),
      tr('Time to the first word', 'Le délai avant le premier mot'),
    ],
    answer: 1,
    reason: tr(
      'The finish times match, but the wait for the first word differs. A chat service can measure this wait separately from the pace of the rest of the answer.',
      'Les deux applis finissent ensemble, mais le premier mot apparaît à des moments différents. Une messagerie peut mesurer cette attente séparément du rythme de la suite.',
    ),
  },
  '7-2': {
    title: tr('An extra table', 'Une table de plus'),
    story: tr(
      'A café reserves only whole tables of four. Four friends sit down and a fifth friend joins them.',
      'Un café réserve uniquement des tables entières de quatre places. Quatre amis s’installent, puis un cinquième les rejoint.',
    ),
    question: tr(
      'How many seats are now reserved for the group?',
      'Combien de places sont maintenant réservées au groupe ?',
    ),
    choices: [tr('Eight seats', 'Huit places'), tr('Five seats', 'Cinq places')],
    answer: 0,
    reason: tr(
      'The group occupies two tables with three seats left empty. When a server reserves memory in blocks, a single extra piece of text can also trigger a full new block.',
      'Le groupe occupe deux tables et laisse trois places vides. Quand un serveur réserve la mémoire par blocs, un seul morceau de texte en plus peut exiger un bloc entier.',
    ),
  },
  '7-3': {
    title: tr('The cost of a rough draft', 'Le temps d’un brouillon'),
    story: tr(
      'An assistant drafts the next four words of each sentence. You check them together. If the first word is wrong, you rewrite the whole group.',
      'Un assistant propose les quatre prochains mots de chaque phrase. Tu les vérifies ensemble. Si le premier est faux, tu réécris tout le groupe.',
    ),
    question: tr(
      'When is the draft most likely to save time?',
      'Quand le brouillon a-t-il le plus de chances de te faire gagner du temps ?',
    ),
    choices: [
      tr('When the first word is often wrong', 'Quand le premier mot est souvent faux'),
      tr('When you often keep all four', 'Quand tu gardes souvent les quatre mots'),
    ],
    answer: 1,
    reason: tr(
      'A single check can confirm several words. A language model can also check a draft in one pass. Frequent rejections can erase the time saved.',
      'Une seule vérification peut valider plusieurs mots. Un modèle de langage peut aussi vérifier une proposition en un passage. Des refus fréquents peuvent annuler le gain.',
    ),
  },
  '7-4': {
    title: tr('A quiet hour', 'Une heure creuse'),
    story: tr(
      'You rent a computer by the hour. It delivers 100 useful answers in the morning and only 10 in an equally long afternoon shift.',
      'Tu loues un ordinateur à l’heure. Pendant une heure le matin, il fournit 100 réponses utiles. Pendant une heure l’après-midi, il en fournit 10.',
    ),
    question: tr(
      'When does each useful answer cost more?',
      'À quel moment chaque réponse utile coûte-t-elle le plus cher ?',
    ),
    choices: [tr('The cost is the same', 'Le prix reste identique'), tr('In the afternoon', 'L’après-midi')],
    answer: 1,
    reason: tr(
      'The same bill is split across ten times fewer useful answers. Even an idle rented machine can contribute to the price of each successful request.',
      'Tu répartis la même facture sur dix fois moins de réponses utiles. Même les moments où la machine louée reste inactive pèsent sur le coût de chaque réussite.',
    ),
  },
  '7-5': {
    title: tr('A pile of answers to grade', 'Une pile de réponses à noter'),
    story: tr(
      'Students submit ten answers a minute. One tutor checks four a minute. The class uses only checked answers to learn from mistakes.',
      'Des élèves rendent dix réponses par minute. Une enseignante en corrige quatre par minute. Seules les réponses corrigées servent à apprendre des erreurs.',
    ),
    question: tr(
      'Which change gets more answers checked each minute?',
      'Comment obtenir plus de réponses corrigées chaque minute ?',
    ),
    choices: [
      tr('Add another tutor', 'Ajouter une personne pour corriger'),
      tr('Ask for more answers', 'Demander plus de réponses'),
    ],
    answer: 0,
    reason: tr(
      'The teacher already has a queue. A model that learns from its own attempts also needs time to generate answers, check them and update what it has learned.',
      'Les copies s’accumulent déjà. Pour apprendre de ses essais, un modèle a besoin de temps pour produire des réponses, les faire noter et ajuster ses poids.',
    ),
  },
  '8-1': {
    title: tr('The cube moves between frames', 'Le cube bouge entre deux images'),
    story: tr(
      'A robot sees the table only through its camera. Just after a photo, the cube slides. The motor keeps receiving commands.',
      'Un robot voit la table uniquement par sa caméra. Juste après une photo, le cube glisse. Le moteur continue de recevoir des commandes.',
    ),
    question: tr(
      'What can first reveal the new position?',
      'Qu’est-ce qui peut révéler la nouvelle position du cube ?',
    ),
    choices: [
      tr('A faster motor command', 'Une commande moteur plus rapide'),
      tr('A new camera image', 'Une nouvelle image de la caméra'),
    ],
    answer: 1,
    reason: tr(
      'The old photo still shows the old position. A motor can follow instructions many times between two updates from the camera.',
      'L’ancienne photo montre toujours l’ancienne position. Le moteur peut exécuter plusieurs commandes entre deux mises à jour de la caméra.',
    ),
  },
  '8-2': {
    title: tr('Colour or location?', 'La couleur ou la position ?'),
    story: tr(
      'A robot watches you pick a blue cube instead of a red one. In every demonstration the blue cube was on the left.',
      'Tu montres à un robot comment trier deux cubes. Tu prends toujours le bleu et tu laisses le rouge. Le bleu était toujours à gauche.',
    ),
    question: tr(
      'Which test separates a preference for blue from a preference for the left?',
      'Quel essai permet de distinguer « prendre le bleu » de « prendre à gauche » ?',
    ),
    choices: [
      tr('Swap the two cubes', 'Intervertir les deux cubes'),
      tr('Repeat the same setup', 'Répéter la même disposition'),
    ],
    answer: 0,
    reason: tr(
      'After the swap, the two rules point to different cubes. You can finally see which rule matches the robot’s action in this test.',
      'Après l’échange, les deux règles désignent des cubes différents. Tu peux enfin observer laquelle correspond au geste du robot sur cet essai.',
    ),
  },
  '8-3': {
    title: tr('A slippery cube', 'Un cube glissant'),
    story: tr(
      'The robot lifts a wooden cube every time. A smooth plastic cube of the same size and weight slides out of the gripper.',
      'Le robot soulève toujours le cube en bois. Un cube en plastique lisse de même taille et de même poids lui échappe des pinces.',
    ),
    question: tr(
      'What would you vary first in a simulation?',
      'Quel réglage testerais-tu en premier dans la simulation ?',
    ),
    choices: [
      tr('Friction at the contact points', 'Le frottement au contact de la pince'),
      tr('The height of the table', 'La hauteur de la table'),
    ],
    answer: 0,
    reason: tr(
      'The contact surface changed. Friction resists sliding, so changing it in the simulation tests a possible cause of the failed grip.',
      'La surface de contact a changé. Le frottement s’oppose au glissement. Le faire varier dans la simulation permet de tester cette cause possible.',
    ),
  },
  '8-4': {
    title: tr('A robot after ten minutes', 'Le robot après dix minutes'),
    story: tr(
      'A robot sorts parts quickly at startup. As it warms up, its computer slows down. Each part must still leave the belt on time.',
      'Un robot trie vite les pièces au démarrage. Quand il chauffe, son ordinateur ralentit. Chaque pièce doit toujours quitter le tapis à temps.',
    ),
    question: tr(
      'Which test best predicts performance over a shift?',
      'Quel test renseigne le mieux sur le rythme de travail dans la durée ?',
    ),
    choices: [
      tr('Time the first part only', 'Chronométrer la première pièce'),
      tr('Time many parts as it warms up', 'Chronométrer le tri pendant la chauffe'),
    ],
    answer: 1,
    reason: tr(
      'A quick first result can hide later delays. On a battery-powered robot, track the time per action alongside temperature and energy use.',
      'Une première réussite rapide peut masquer les retards suivants. Sur un robot à batterie, suis la durée des gestes, la température et l’énergie consommée.',
    ),
  },
  '9-1': {
    title: tr('A dimmer signal', 'Un signal moins fort'),
    story: tr(
      'At a rehearsal, you raise a flag to mean “start”. The crew agrees to start whenever the flag is above a red line. It slips a little but stays above the line.',
      'En répétition, tu lèves un drapeau pour donner le départ. Toute l’équipe part si le drapeau dépasse un trait rouge. Il glisse un peu mais reste au-dessus du trait.',
    ),
    question: tr('What should the crew do?', 'Que doit faire l’équipe ?'),
    choices: [
      tr('Wait because the flag moved', 'Attendre car le drapeau a bougé'),
      tr('Start because it is still high enough', 'Partir car il est encore assez haut'),
    ],
    answer: 1,
    reason: tr(
      'The height changed, but it still means “start”. A circuit can also read a whole range of electrical voltages as the same bit.',
      'La hauteur a changé, le signal de départ reste valable. Un circuit peut aussi interpréter toute une plage de tensions électriques comme un même bit.',
    ),
  },
  '9-2': {
    title: tr('The energy of a change', 'L’énergie d’un changement'),
    story: tr(
      'A display flips a little tile between black and white. The motor uses energy only when it flips the tile. It starts on black.',
      'Un panneau retourne une petite plaque noire d’un côté, blanche de l’autre. Le moteur consomme uniquement quand la plaque bascule. Elle démarre sur noir.',
    ),
    question: tr('Which sequence makes the motor work harder?', 'Quelle suite sollicite le plus le moteur ?'),
    choices: [
      tr('White, black, white, black', 'Blanc, noir, blanc, noir'),
      tr('White, white, black, black', 'Blanc, blanc, noir, noir'),
    ],
    answer: 0,
    reason: tr(
      'The first sequence needs four flips. The second needs two. A chip also spends energy changing signals, even when both programs run for the same time.',
      'La première suite exige quatre bascules, la seconde deux. Une puce dépense aussi de l’énergie à changer ses signaux, même si deux programmes durent aussi longtemps.',
    ),
  },
  '9-3': {
    title: tr('A warmer stream of water', 'De l’eau plus chaude à la sortie'),
    story: tr(
      'Two computers receive the same amount of cooling water per second at the same temperature. Water leaves the first one warmer than the second.',
      'Deux ordinateurs reçoivent chaque seconde la même quantité d’eau à la même température. L’eau sort plus chaude du premier ordinateur que du second.',
    ),
    question: tr(
      'Where does the water pick up more heat each second?',
      'Où l’eau emporte-t-elle le plus de chaleur par seconde ?',
    ),
    choices: [
      tr('In the first computer', 'Dans le premier ordinateur'),
      tr('The same in both', 'Autant dans les deux'),
    ],
    answer: 0,
    reason: tr(
      'The same amount of water gained more heat in the first computer. A chip produces heat when it moves data as well as when it calculates.',
      'La même quantité d’eau s’est davantage réchauffée dans le premier. Une puce dégage de la chaleur quand elle déplace des données et quand elle calcule.',
    ),
  },
  '9-4': {
    title: tr('Power for the whole building', 'Alimenter tout le bâtiment'),
    story: tr(
      'A building has a fixed power limit. On a hot day the cooling system draws more power. Everything else outside the server room draws the same as before.',
      'Un bâtiment a une limite de puissance électrique. Un jour de chaleur, la climatisation consomme davantage. Les autres équipements hors serveurs consomment autant que la veille.',
    ),
    question: tr(
      'How much power remains available to servers?',
      'Quelle puissance reste disponible pour les serveurs ?',
    ),
    choices: [tr('The same as before', 'Autant qu’avant'), tr('Less than before', 'Moins qu’avant')],
    answer: 1,
    reason: tr(
      'Cooling and servers share the building’s power budget. Before adding another rack of servers, subtract the power used by the rest of the site.',
      'Le refroidissement et les serveurs partagent la même alimentation. Avant d’ajouter une armoire de serveurs, retire la puissance utilisée par le reste du site.',
    ),
  },
  '10-1': {
    title: tr('Which parcel needs a check?', 'Quel colis contrôler ?'),
    story: tr(
      'A packing line gives two points per tear and one per stain. A parcel gets checked at three points or more.',
      'Sur une chaîne d’emballage, une déchirure vaut deux points et une tache en vaut un. À partir de trois points, le colis passe au contrôle.',
    ),
    question: tr('Which parcel reaches the threshold?', 'Quel colis atteint le seuil de contrôle ?'),
    choices: [tr('Two stains', 'Deux taches'), tr('One tear and one stain', 'Une déchirure et une tache')],
    answer: 1,
    reason: tr(
      'A tear and a stain give 2 + 1 = 3 points. Two stains give 2. A simple artificial neuron can weigh clues, add them and compare the total to a threshold.',
      'Une déchirure et une tache donnent 2 + 1 = 3 points. Deux taches en donnent 2. Un neurone artificiel simple peut pondérer des indices, les additionner et comparer le total à un seuil.',
    ),
  },
  '10-2': {
    title: tr('When two sensors disagree', 'Quand deux capteurs se contredisent'),
    story: tr(
      'Two sensors each say “yes” or “no”. You want an alarm only when they disagree. A first rule sounds the alarm if at least one says “yes”.',
      'Deux capteurs répondent chacun par oui ou non. Tu veux une alarme uniquement en cas de désaccord. Une première règle la déclenche dès qu’il y a au moins un oui.',
    ),
    question: tr(
      'When does this rule sound a false alarm?',
      'Quand cette règle provoque-t-elle une fausse alerte ?',
    ),
    choices: [tr('Both say yes', 'Deux oui'), tr('Only the first says yes', 'Seul le premier dit oui')],
    answer: 0,
    reason: tr(
      'Two yeses mean agreement. A network can first detect “only the first” and “only the second” separately, then combine those signals.',
      'Avec deux oui, les capteurs sont d’accord. Un réseau peut d’abord détecter séparément les cas « seulement le premier » et « seulement le second », puis réunir ces signaux.',
    ),
  },
  '10-3': {
    title: tr('Two volume knobs', 'Deux boutons de volume'),
    story: tr(
      'A microphone feeds two amplifiers in a row. The second one multiplies the incoming signal by three. You raise the first amplifier’s output by one unit.',
      'Le son d’un micro passe par deux amplificateurs successifs. Le second multiplie par trois le signal reçu. Tu augmentes la sortie du premier d’une unité.',
    ),
    question: tr(
      'How much does the final signal increase?',
      'De combien augmente le signal à la sortie du second ?',
    ),
    choices: [tr('One unit', 'Une unité'), tr('Three units', 'Trois unités')],
    answer: 1,
    reason: tr(
      'The extra unit also gets multiplied by three. To trace an error back to an earlier weight, a network accounts for how later steps amplified its effect.',
      'L’unité ajoutée est aussi multipliée par trois. Pour remonter d’une erreur à un poids en amont, un réseau tient compte de l’effet des étapes suivantes.',
    ),
  },
  '10-4': {
    title: tr('On a new route', 'Sur un nouveau trajet'),
    story: tr(
      'A cycling app learned to predict travel time from past rides. It predicts every ride in its log perfectly, including one delayed by a flat tyre.',
      'Une appli estime la durée des trajets à vélo. Elle reproduit exactement tous les temps qui lui ont servi à apprendre, même celui d’un jour de crevaison.',
    ),
    question: tr(
      'Which check gives better evidence for tomorrow’s ride?',
      'Quel test te renseigne le mieux sur sa fiabilité pour demain ?',
    ),
    choices: [
      tr('Try rides it has never seen', 'Essayer des trajets inédits'),
      tr('Replay the same log', 'Rejouer les trajets déjà connus'),
    ],
    answer: 0,
    reason: tr(
      'The app may have memorized a one-off delay. When a model learns accidental details that hurt its predictions on new examples, we call it overfitting.',
      'L’appli a peut-être mémorisé un retard exceptionnel. Si ces détails accidentels nuisent aux prédictions sur de nouveaux exemples, on parle de surapprentissage.',
    ),
  },
  '10-5': {
    title: tr('A stripe anywhere on a label', 'Une rayure sur une étiquette'),
    story: tr(
      'You want a camera to spot a dark stripe between two light spaces. The label can shift left or right on the conveyor.',
      'Tu veux qu’une caméra repère une bande sombre entourée de deux zones claires. L’étiquette peut glisser vers la gauche ou la droite sur le tapis.',
    ),
    question: tr(
      'Which method can spot the stripe after it moves?',
      'Quelle méthode peut suivre la bande malgré le décalage ?',
    ),
    choices: [
      tr('Inspect only the middle three spots', 'Vérifier uniquement les trois points du centre'),
      tr('Slide the same test along the label', 'Déplacer le même test le long de l’étiquette'),
    ],
    answer: 1,
    reason: tr(
      'The pattern stays the same as its position changes. A filter repeats the same calculation in different places to find a local pattern.',
      'La bande change de place et garde sa forme. Un filtre répète le même calcul à différents endroits pour y repérer un motif local.',
    ),
  },
  '11-1': {
    title: tr('A line on every receipt', 'Une phrase sur chaque reçu'),
    story: tr(
      'Lilo rents bikes. You collect one hundred receipts to train its assistant. Each receipt has a different route and the same closing line, “Enjoy your ride!”',
      'Lilo loue des vélos. Tu rassembles cent reçus pour entraîner son assistant. Chaque reçu indique un trajet différent et se termine par « Bonne route ! ».',
    ),
    question: tr(
      'Which text will the assistant see most often?',
      'Quel texte l’assistant verra-t-il le plus souvent ?',
    ),
    choices: [tr('The closing line', 'La formule de fin'), tr('Any one route', 'Un trajet en particulier')],
    answer: 0,
    reason: tr(
      'The closing line appears a hundred times. Each route appears once. Repetition shapes what a model gets to practise before it ever answers a rider.',
      'La formule revient cent fois, chaque trajet une seule fois. Les répétitions dans les textes déterminent ce que le modèle a le plus souvent l’occasion d’apprendre.',
    ),
  },
  '11-2': {
    title: tr('Hide the next word', 'Masquer le prochain mot'),
    story: tr(
      'The training sentence is “The bike is blue”. You want an assistant to practise predicting the word “is” from what came before.',
      'La phrase d’entraînement est « Le vélo est bleu ». Tu veux que l’assistant s’exerce à prédire le mot « est » à partir du début de la phrase.',
    ),
    question: tr(
      'Which part should the assistant see for this prediction?',
      'Quelle partie faut-il lui montrer pour cette prédiction ?',
    ),
    choices: [tr('“The bike is”', '« Le vélo est »'), tr('“The bike”', '« Le vélo »')],
    answer: 1,
    reason: tr(
      'Showing “is” would give away the answer. Keep it hidden, score the prediction, then use “The bike is” to predict “blue”.',
      'Montrer « est » donnerait la solution. Cache ce mot, évalue la prédiction, puis utilise « Le vélo est » pour faire prédire « bleu ».',
    ),
  },
  '11-3': {
    title: tr('The same start, a different ride', 'Même départ, autre trajet'),
    story: tr(
      'Two customers start with “I want to rent a bike in”. One adds “Paris”, the other “Lyon”. The same assistant reads both messages in order, word by word.',
      'Deux clients commencent par « Je veux louer un vélo à ». L’un ajoute « Paris », l’autre « Lyon ». Le même assistant lit chaque message dans l’ordre, mot par mot.',
    ),
    question: tr(
      'Which reading work could the assistant reuse exactly?',
      'Quel travail de lecture l’assistant pourrait-il réutiliser tel quel ?',
    ),
    choices: [
      tr('Reading the shared beginning', 'La lecture du début commun'),
      tr('Reading the whole message', 'La lecture de tout le message'),
    ],
    answer: 0,
    reason: tr(
      'Up to the city, the assistant has seen the same words in the same order. It can reuse stored calculations for this part and handle each city separately.',
      'Jusqu’à la ville, l’assistant a vu les mêmes mots dans le même ordre. Il peut réutiliser les calculs de cette partie et traiter chaque ville séparément.',
    ),
  },
  '11-4': {
    title: tr('Teach the assistant to ask', 'Apprendre à demander une précision'),
    story: tr(
      'A rider gives a rental date but no city. Prices vary by city. You are choosing an example of a helpful reply for the assistant to imitate.',
      'Une cliente donne une date de location sans préciser la ville. Le tarif varie selon la ville. Tu choisis un exemple de réponse que l’assistant apprendra à imiter.',
    ),
    question: tr('Which reply gets the missing information?', 'Quelle réponse permet de compléter la demande ?'),
    choices: [
      tr('“Which city will you ride in?”', '« Dans quelle ville rouleras-tu ? »'),
      tr('“Here is our most common price.”', '« Voici notre tarif le plus fréquent. »'),
    ],
    answer: 0,
    reason: tr(
      'The city determines which price applies. Showing a good reply teaches by example. Ranking it above a guess also gives a signal about which behaviour you prefer.',
      'La ville détermine le tarif applicable. Montrer la bonne réponse sert de démonstration. La préférer à une estimation donne aussi un signal sur le comportement recherché.',
    ),
  },
  '11-5': {
    title: tr('The price on the day of the ride', 'Le prix du jour de la location'),
    story: tr(
      'Lilo raised its price on Monday. A rider asks today what a Sunday rental cost. Both rate sheets are available.',
      'Lilo a augmenté ses prix lundi. Un client te demande aujourd’hui le prix de sa location du dimanche précédent. Tu as conservé les deux grilles tarifaires.',
    ),
    question: tr('Which source should the assistant use?', 'Quelle source l’assistant doit-il utiliser ?'),
    choices: [
      tr('The newest rate sheet', 'La toute dernière grille'),
      tr('The sheet valid on Sunday', 'La grille valable dimanche'),
    ],
    answer: 1,
    reason: tr(
      'The date of the ride decides which price applies. The assistant can look up a dated rate sheet and include it with the question before writing the answer.',
      'La date de location détermine le tarif. L’assistant peut retrouver la bonne fiche datée et la joindre à la question avant de rédiger sa réponse.',
    ),
  },
  '12-1': {
    title: tr('A puzzle without a picture', 'Un puzzle sans modèle'),
    story: tr(
      'You cut a photo of a clock into equal squares. Every square goes into a box. You need to put the hands back in the original positions.',
      'Tu découpes une photo d’horloge en carrés de même taille. Tu mélanges les morceaux. Tu veux retrouver la position exacte des aiguilles.',
    ),
    question: tr(
      'Which labels would tell you where each square belongs?',
      'Quelles étiquettes indiqueraient où placer chaque carré ?',
    ),
    choices: [
      tr('Its original row and column', 'Sa ligne et sa colonne d’origine'),
      tr('Its average brightness', 'Sa luminosité moyenne'),
    ],
    answer: 0,
    reason: tr(
      'Two squares can be equally bright and come from different corners. A vision model can pair each piece of an image with information about its position.',
      'Deux carrés aussi clairs peuvent venir de coins différents. Un modèle de vision peut associer à chaque morceau d’image une indication de sa position.',
    ),
  },
  '12-2': {
    title: tr('Find the right caption', 'Retrouver la bonne légende'),
    story: tr(
      'Two curators use numbered labels for photos and captions. For one curator, 7 means “dog”. For the other, 7 means “train”.',
      'Deux documentalistes utilisent des numéros pour classer photos et légendes. Pour l’un, 7 signifie « chien ». Pour l’autre, 7 signifie « train ».',
    ),
    question: tr('What should happen before matching labels?', 'Que faire avant de rapprocher les étiquettes ?'),
    choices: [
      tr('Match every 7 with a 7', 'Associer chaque 7 à un 7'),
      tr('Agree on what the numbers mean', 'S’accorder sur le sens des numéros'),
    ],
    answer: 1,
    reason: tr(
      'Identical labels can mean different things. A model uses examples of matching photos and captions to learn a common way to represent both with numbers.',
      'Un même numéro peut désigner des choses différentes. Le modèle utilise des paires photo-légende pour apprendre à représenter les deux avec des nombres comparables.',
    ),
  },
  '12-3': {
    title: tr('A photo in a conversation', 'Une photo dans la conversation'),
    story: tr(
      'An assistant has a fixed number of spaces for your question, photos and its reply. A second photo takes up some of those spaces.',
      'Un assistant dispose d’un nombre limité de places pour ta question, les photos et sa réponse. Tu ajoutes une deuxième photo qui prend plusieurs places.',
    ),
    question: tr(
      'If the question stays the same, what changes?',
      'Si ta question reste identique, quel est l’effet sur la réponse ?',
    ),
    choices: [
      tr('Just as much room to reply', 'Autant de place pour répondre'),
      tr('Less room to reply', 'Moins de place pour répondre'),
    ],
    answer: 1,
    reason: tr(
      'This assistant turns each photo into rows of numbers. They take up space alongside the text. Reducing the number of rows can leave room for a longer reply.',
      'Cet assistant transforme chaque photo en lignes de nombres qui prennent de la place aux côtés du texte. Réduire leur nombre peut laisser plus de place pour la réponse.',
    ),
  },
  '12-4': {
    title: tr('Make your own static', 'Fabrique ton propre bruit'),
    story: tr(
      'You add a random pattern of speckles to a clean photo and keep a copy of that pattern. A model tries to predict the speckles you added.',
      'Tu ajoutes des points aléatoires à une photo nette et gardes une copie du motif ajouté. Un modèle essaie de prédire ces points, qu’on appelle du bruit.',
    ),
    question: tr('How could you check the prediction?', 'Comment vérifier sa prédiction ?'),
    choices: [
      tr('Compare it with the saved pattern', 'La comparer au motif conservé'),
      tr('Compare it with fresh random speckles', 'La comparer à un nouveau bruit aléatoire'),
    ],
    answer: 0,
    reason: tr(
      'You know exactly which speckles you added. That gives the model a target during training. When generating a new picture, it uses its predictions to refine an image step by step.',
      'Tu connais le bruit exact que tu as ajouté. Il sert de cible à l’entraînement. Pour créer une image, le modèle utilise ensuite ses prédictions pour la préciser par étapes.',
    ),
  },
}

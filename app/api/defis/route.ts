export const dynamic = 'force-dynamic'

type Problem = {
  question: string
  unit: string
  answer: number
  hint: string
  solution: string
}

function pick(...values: number[]) {
  return values[Math.floor(Math.random() * values.length)]
}

function problem(question: string, unit: string, answer: number, hint: string, solution: string): Problem {
  return { question, unit, answer, hint, solution }
}

// All exercises use hypothetical data. Answers are integers or exact binary fractions.
function challenges(en: boolean): Array<[() => Problem, () => Problem]> {
  const fmt = (n: number) => n.toLocaleString(en ? 'en-US' : 'fr-FR')
  return [
    [
      () => {
        const n = pick(3, 4, 5, 6, 7, 8, 9, 10)
        return problem(
          en
            ? `A sensor sends ${n} bits. How many distinct messages can it encode if every combination is allowed?`
            : `Un capteur envoie ${n} bits. Combien de messages distincts peut-il coder si toutes les combinaisons sont autorisées ?`,
          'messages',
          2 ** n,
          en
            ? 'Each additional bit gives two choices for every existing combination.'
            : 'Chaque bit ajouté offre deux choix pour chaque combinaison existante.',
          en
            ? `Start with one empty message and double the number of possibilities ${n} times. This gives ${fmt(2 ** n)} messages, including the all-zero message.`
            : `Pars d’un message vide et double le nombre de possibilités ${n} fois. Tu obtiens ${fmt(2 ** n)} messages. Le code composé de zéros compte aussi.`,
        )
      },
      () => {
        const x = pick(1, 2, 3, 4),
          y = pick(2, 3, 5),
          w = pick(2, 4, 6)
        return problem(
          en
            ? `A message contains “blocked” ${x} times and “urgent” ${y} times. Each “blocked” is worth ${w} points and each “urgent” 3 points. What is the score?`
            : `Un message contient ${x} fois « bloqué » et ${y} fois « urgent ». Chaque « bloqué » vaut ${w} points et chaque « urgent » vaut 3 points. Quel score obtient-il ?`,
          'points',
          x * w + y * 3,
          en
            ? 'Count points for each word separately and add their contributions.'
            : 'Compte les points du premier mot, puis ceux du second. Ajoute leurs contributions.',
          en
            ? `“Blocked” contributes ${x} × ${w} = ${x * w} points. “Urgent” contributes ${y} × 3 = ${3 * y}. The total is ${x * w + 3 * y} points.`
            : `« Bloqué » apporte ${x} × ${w} = ${x * w} points. « Urgent » en apporte ${y} × 3 = ${3 * y}. Le score vaut ${x * w + 3 * y} points.`,
        )
      },
    ],
    [
      () => {
        const threads = pick(33, 63, 70, 95, 98, 129, 150),
          blocks = pick(2, 3, 5, 8)
        const warps = Math.ceil(threads / 32)
        return problem(
          en
            ? `Each block launches ${threads} threads. How many 32-thread warps do ${blocks} blocks require in total?`
            : `Chaque bloc lance ${threads} threads. Combien de warps de 32 threads faut-il au total pour ${blocks} blocs ?`,
          'warps',
          blocks * warps,
          en
            ? 'Round up the warp count inside each block before counting all the blocks.'
            : 'Arrondis le nombre de warps au supérieur dans chaque bloc avant de compter tous les blocs.',
          en
            ? `Each block fills ${warps - 1} complete ${warps === 2 ? 'warp' : 'warps'}. The remainder after division by 32 is ${threads % 32}. Each block needs one more warp. The total is ${blocks} × ${warps} = ${blocks * warps} warps.`
            : `Chaque bloc remplit ${warps - 1} ${warps === 2 ? 'groupe complet' : 'groupes complets'}. Le reste de la division par 32 vaut ${threads % 32}. Il faut donc un groupe supplémentaire par bloc. Au total, ${blocks} × ${warps} = ${blocks * warps} warps.`,
        )
      },
      () => {
        const m = pick(2, 3, 4, 5),
          k = pick(4, 6, 8, 12),
          n = pick(2, 3, 5)
        return problem(
          en
            ? `You multiply a ${m} × ${k} matrix by a ${k} × ${n} matrix. How many FLOP does this cost if each multiply-accumulate counts as two operations?`
            : `Tu multiplies une matrice ${m} × ${k} par une matrice ${k} × ${n}. Combien de FLOP faut-il en comptant deux opérations par multiplication-accumulation ?`,
          'FLOP',
          2 * m * n * k,
          en
            ? 'The outer dimensions determine the output size. The inner dimension sets the work per entry.'
            : 'Les dimensions extérieures donnent le nombre de cases de sortie. La dimension intérieure donne le travail par case.',
          en
            ? `The output has ${m} × ${n} = ${m * n} entries. Each needs ${k} multiply-accumulates. The total is ${m * n} × ${k} × 2 = ${2 * m * k * n} FLOP.`
            : `La sortie contient ${m} × ${n} = ${m * n} cases. Il faut ${k} multiplications-accumulations par case. Le total atteint ${m * n} × ${k} × 2 = ${2 * m * k * n} FLOP.`,
        )
      },
    ],
    [
      () => {
        const n = pick(7, 13, 19, 25, 33, 49, 65),
          bits = pick(4, 8, 16)
        return problem(
          en
            ? `A model has ${n} billion weights stored at ${bits} bits each. How many decimal GB do the weights alone occupy, excluding scales and alignment?`
            : `Un modèle contient ${n} milliards de poids codés sur ${bits} bits chacun. Quelle place occupent les poids seuls, en Go décimaux, hors échelles et alignement ?`,
          en ? 'GB' : 'Go',
          (n * bits) / 8,
          en
            ? 'One byte contains eight bits. One decimal GB contains one billion bytes.'
            : 'Un octet contient huit bits. Un Go décimal contient un milliard d’octets.',
          en
            ? `The model uses ${n} × ${bits} = ${n * bits} billion bits. Divide by eight to get ${fmt((n * bits) / 8)} billion bytes, or ${fmt((n * bits) / 8)} GB.`
            : `Le modèle occupe ${n} × ${bits} = ${n * bits} milliards de bits. Divise par huit pour obtenir ${fmt((n * bits) / 8)} milliards d’octets, soit ${fmt((n * bits) / 8)} Go.`,
        )
      },
      () => {
        const bandwidth = pick(2, 3, 4, 5),
          ridge = pick(120, 150, 200, 250, 320)
        return problem(
          en
            ? `A GPU advertises ${bandwidth * ridge} TFLOP/s of dense compute and ${bandwidth} TB/s of memory bandwidth. At what arithmetic intensity do its two Roofline ceilings meet?`
            : `Le GPU annonce ${bandwidth * ridge} TFLOP/s de calcul dense et ${bandwidth} To/s de bande passante. À quelle intensité les deux plafonds du Roofline se rejoignent-ils ?`,
          en ? 'FLOP/B' : 'FLOP/o',
          ridge,
          en
            ? 'Find the operations per byte needed to use the advertised compute throughput.'
            : 'Cherche combien de calculs il faut faire par octet pour occuper les circuits au débit annoncé.',
          en
            ? `The tera prefixes and seconds cancel. ${bandwidth * ridge} ÷ ${bandwidth} = ${ridge} FLOP per byte. Below this threshold, memory bandwidth sets the theoretical ceiling.`
            : `Les préfixes téra et les secondes se simplifient. ${bandwidth * ridge} ÷ ${bandwidth} = ${ridge} FLOP par octet. Au-dessous de ce seuil, la mémoire fixe le plafond théorique.`,
        )
      },
    ],
    [
      () => {
        const p = pick(25, 50, 75),
          a = pick(2, 3, 4, 5),
          b = pick(6, 8, 10, 12)
        const result = (p * a + (100 - p) * b) / 100
        return problem(
          en
            ? `An attention head combines two scalar values. It gives ${p}% of the weight to ${a} and the remainder to ${b}. What is the output?`
            : `Une tête d’attention combine deux valeurs scalaires. Elle donne ${p} % du poids à ${a} et le reste à ${b}. Quelle valeur produit-elle ?`,
          en ? 'units' : 'unités',
          result,
          en
            ? 'The second percentage completes the first to 100%. Multiply each value by its share.'
            : 'Le second pourcentage complète le premier jusqu’à 100 %. Multiplie chaque valeur par sa part.',
          en
            ? `The second source gets ${100 - p}%. The mixture is (${p} × ${a} + ${100 - p} × ${b}) ÷ 100 = ${fmt(result)}. It lies between the two values.`
            : `La seconde source reçoit ${100 - p} %. Le mélange vaut (${p} × ${a} + ${100 - p} × ${b}) ÷ 100 = ${fmt(result)}. Il se situe entre les deux valeurs.`,
        )
      },
      () => {
        const h = pick(2, 4, 8),
          d = pick(8, 16, 32),
          layers = pick(2, 3, 4)
        const bytes = 2 * layers * h * d * 2
        return problem(
          en
            ? `For one token in one conversation, every layer stores a key and a value per KV head. With ${layers} layers, ${h} KV heads per layer and ${d} two-byte numbers per vector, how much does the cache grow?`
            : `Pour un token et une conversation, chaque couche conserve une clé et une valeur par tête KV. Avec ${layers} couches, ${h} têtes KV par couche et ${d} nombres de 2 octets par vecteur, de combien grossit le cache ?`,
          en ? 'bytes' : 'octets',
          bytes,
          en
            ? 'Key and value are separate vectors. Count bytes for one head first.'
            : 'La clé et la valeur sont deux vecteurs distincts. Compte les octets pour une tête avant de multiplier.',
          en
            ? `Each head adds 2 × ${d} × 2 = ${4 * d} bytes. Across ${layers} layers the cache grows by ${4 * d} × ${h} × ${layers} = ${fmt(bytes)} bytes before overhead.`
            : `Chaque tête ajoute 2 × ${d} × 2 = ${4 * d} octets. Sur les ${layers} couches, le cache gagne ${4 * d} × ${h} × ${layers} = ${fmt(bytes)} octets hors frais de gestion.`,
        )
      },
    ],
    [
      () => {
        const w = pick(4, 6, 8, 10),
          gradient = pick(1, 2, 3, 4),
          rate = pick(0.25, 0.5)
        const next = w - gradient * rate
        return problem(
          en
            ? `A weight starts at ${w}, its gradient is +${gradient} and the learning rate is ${fmt(rate)}. What is the weight after one ordinary gradient descent step?`
            : `Le poids initial vaut ${w}, son gradient vaut +${gradient} et le taux d’apprentissage vaut ${fmt(rate)}. Quelle valeur obtiens-tu après un pas de descente de gradient simple ?`,
          en ? 'units' : 'unités',
          next,
          en
            ? 'Multiply rate by slope. A positive slope calls for a lower weight.'
            : 'Multiplie le taux par la pente. Une pente positive demande de diminuer le poids.',
          en
            ? `The step size is ${fmt(rate)} × ${gradient} = ${fmt(rate * gradient)}. Subtract it from the initial weight. ${w} − ${fmt(rate * gradient)} = ${fmt(next)}.`
            : `Le déplacement vaut ${fmt(rate)} × ${gradient} = ${fmt(rate * gradient)}. On le retire au poids initial. ${w} − ${fmt(rate * gradient)} = ${fmt(next)}.`,
        )
      },
      () => {
        const n = pick(2, 3, 4, 5, 6, 7, 8),
          extra = pick(3, 5, 7, 9)
        return problem(
          en
            ? `An AdamW configuration uses 16 bytes per weight to train ${n} billion weights. Activations add ${extra} GB. How many decimal GB do these two items require?`
            : `Pour entraîner ${n} milliards de poids, une configuration d’AdamW occupe 16 octets par poids. Les activations ajoutent ${extra} Go. Combien de Go décimaux faut-il pour ces deux postes ?`,
          en ? 'GB' : 'Go',
          n * 16 + extra,
          en
            ? 'First compute the part proportional to parameter count. Add activations only once.'
            : 'Calcule d’abord le volume proportionnel au nombre de poids. Les activations ne s’ajoutent qu’une fois.',
          en
            ? `Parameter state takes ${n} × 16 = ${n * 16} GB. With activations this becomes ${n * 16} + ${extra} = ${n * 16 + extra} GB. Other allocations still need space.`
            : `Les états liés aux poids occupent ${n} × 16 = ${n * 16} Go. Avec les activations, le total atteint ${n * 16} + ${extra} = ${n * 16 + extra} Go. Les autres allocations restent à prévoir.`,
        )
      },
    ],
    [
      () => {
        const compute = pick(6, 8, 10, 12),
          transfer = pick(5, 6, 7, 9),
          overlap = pick(1, 2, 3, 4)
        return problem(
          en
            ? `Computation takes ${compute} ms and a transfer takes ${transfer} ms. They overlap for ${overlap} ms. What is the total elapsed time with no other waits?`
            : `Un calcul prend ${compute} ms et un transfert ${transfer} ms. Ils avancent simultanément pendant ${overlap} ms. Combien de temps s’écoule au total, sans autre attente ?`,
          'ms',
          compute + transfer - overlap,
          en
            ? 'Adding both durations counts their overlap twice.'
            : 'En additionnant les deux durées, tu comptes deux fois la partie commune.',
          en
            ? `Without overlap this would take ${compute + transfer} ms. Subtract the shared interval once. ${compute} + ${transfer} − ${overlap} = ${compute + transfer - overlap} ms.`
            : `Sans recouvrement, il faudrait ${compute + transfer} ms. Retire une seule fois la durée commune. ${compute} + ${transfer} − ${overlap} = ${compute + transfer - overlap} ms.`,
        )
      },
      () => {
        const heavy = pick(6, 8, 10, 12),
          light = pick(2, 3, 4),
          time = pick(2, 3, 4)
        return problem(
          en
            ? `Three experts run in parallel on ${light}, ${heavy} and 5 tokens respectively. Each expert processes tokens sequentially at ${time} ms per token. When does the last expert finish, ignoring communication?`
            : `Trois experts travaillent en parallèle sur ${light}, ${heavy} et 5 tokens respectivement. Chaque expert traite ses tokens en série à raison de ${time} ms chacun. Quand le dernier termine-t-il, hors échanges ?`,
          'ms',
          heavy * time,
          en
            ? 'The group must wait for the busiest expert.'
            : 'Le groupe doit attendre l’expert qui a reçu le plus de travail.',
          en
            ? `The busiest expert receives ${heavy} tokens and finishes in ${heavy} × ${time} = ${heavy * time} ms. The other two finish sooner.`
            : `L’expert le plus chargé reçoit ${heavy} tokens. Il finit en ${heavy} × ${time} = ${heavy * time} ms. Les deux autres terminent avant lui.`,
        )
      },
    ],
    [
      () => {
        const first = pick(120, 180, 240, 350),
          n = pick(6, 9, 11, 16),
          dt = pick(15, 20, 25, 30)
        return problem(
          en
            ? `The first token appears after ${first} ms. Subsequent tokens arrive every ${dt} ms. How long after sending the request do you see the last of ${n} tokens?`
            : `Le premier token apparaît après ${first} ms. Les suivants arrivent toutes les ${dt} ms. À quel instant après l’envoi vois-tu le dernier des ${n} tokens ?`,
          'ms',
          first + (n - 1) * dt,
          en
            ? 'The first token has already arrived. How many intervals remain?'
            : 'Le premier token est déjà arrivé. Combien d’intervalles reste-t-il ?',
          en
            ? `There are ${n - 1} intervals of ${dt} ms, taking ${(n - 1) * dt} ms. Including the initial wait the last token appears after ${first + (n - 1) * dt} ms.`
            : `Il reste ${n - 1} intervalles de ${dt} ms, soit ${(n - 1) * dt} ms. Avec l’attente initiale, le dernier token apparaît à ${first + (n - 1) * dt} ms.`,
        )
      },
      () => {
        const page = pick(4, 8, 16),
          count = pick(2, 3, 4, 5, 6),
          spare = pick(1, 2, 3)
        const n = count * page - spare
        return problem(
          en
            ? `A conversation keeps ${n} positions in a cache with ${page} positions per page. How many slots remain unused in the final page?`
            : `Une conversation conserve ${n} positions dans un cache de pages de ${page} positions. Combien de places inutilisées reste-t-il dans la dernière page ?`,
          en ? 'slots' : 'places',
          spare,
          en
            ? 'Find the smallest multiple of page size covering the conversation.'
            : 'Trouve le premier multiple de la taille de page qui couvre toute la conversation.',
          en
            ? `Reserve ${count} pages of ${page} positions, giving ${count * page} slots. The final page has ${count * page} − ${n} = ${spare} unused slots.`
            : `Tu dois réserver ${count} pages de ${page} positions, soit ${count * page} places. Il reste ${count * page} − ${n} = ${spare} places dans la dernière page.`,
        )
      },
    ],
    [
      () => {
        const hz = pick(5, 10, 20, 25),
          capture = pick(5, 8, 10),
          command = pick(2, 4, 6)
        return problem(
          en
            ? `A simulated robot makes decisions at ${hz} Hz. Capturing a frame takes ${capture} ms and sending a command takes ${command} ms. What is the maximum time left for the model if everything runs sequentially?`
            : `Un robot simulé décide à ${hz} Hz. La capture prend ${capture} ms et l’envoi de la commande ${command} ms. Quel temps maximal reste-t-il au modèle si tout s’exécute en série ?`,
          'ms',
          1000 / hz - capture - command,
          en
            ? 'Divide the 1,000 milliseconds in a second by the frequency. Subtract the two allocated durations.'
            : 'Divise les 1 000 millisecondes d’une seconde par la cadence. Retire ensuite les deux durées déjà engagées.',
          en
            ? `One cycle takes 1,000 ÷ ${hz} = ${1000 / hz} ms. The model has ${1000 / hz} − ${capture} − ${command} = ${1000 / hz - capture - command} ms, with no margin for delays.`
            : `Un tour dure 1 000 ÷ ${hz} = ${1000 / hz} ms. Il reste ${1000 / hz} − ${capture} − ${command} = ${1000 / hz - capture - command} ms au modèle, sans marge pour les imprévus.`,
        )
      },
      () => {
        const watts = pick(20, 30, 40, 60),
          hours = pick(1.5, 2, 2.5, 3, 3.5)
        return problem(
          en
            ? `A battery supplies ${watts * hours} Wh of usable energy. The robot consumes ${watts} W on average. How long can it operate at this constant power?`
            : `Une batterie fournit ${watts * hours} Wh d’énergie utilisable. Un robot consomme en moyenne ${watts} W au total. Quelle autonomie théorique obtiens-tu à cette puissance constante ?`,
          'h',
          hours,
          en
            ? 'One watt-hour is one watt consumed for one hour. Divide usable energy by power.'
            : 'Un wattheure correspond à un watt consommé pendant une heure. Divise l’énergie disponible par la puissance.',
          en
            ? `The robot consumes ${watts} Wh each hour. It can run for ${watts * hours} ÷ ${watts} = ${fmt(hours)} h assuming constant power.`
            : `Le robot consomme ${watts} Wh chaque heure. Il peut fonctionner ${watts * hours} ÷ ${watts} = ${fmt(hours)} h en supposant une consommation constante.`,
        )
      },
    ],
    [
      () => {
        const watts = pick(150, 300, 450, 600),
          flops = pick(100, 200, 300)
        return problem(
          en
            ? `A chip draws ${watts} W and performs ${flops} × 10¹² operations per second. If you attribute all power to those operations, what is the average energy per operation in picojoules?`
            : `Une puce consomme ${watts} W et exécute ${flops} × 10¹² opérations par seconde. Si on attribue toute la puissance à ces opérations, quelle énergie moyenne en picojoules dépense-t-elle par opération ?`,
          'pJ',
          watts / flops,
          en
            ? 'A watt is a joule per second. One joule contains 10¹² picojoules.'
            : 'Un watt vaut un joule par seconde. Un joule contient 10¹² picojoules.',
          en
            ? `Divide power by throughput. The factors of 10¹² cancel. Each operation accounts for ${watts} ÷ ${flops} = ${fmt(watts / flops)} pJ on average, including other chip power costs.`
            : `Divise la puissance par le débit. Les facteurs 10¹² se compensent. Chaque opération représente en moyenne ${watts} ÷ ${flops} = ${fmt(watts / flops)} pJ, autres consommations de la puce incluses.`,
        )
      },
      () => {
        const hz = pick(1, 2, 4),
          cycles = pick(16, 32, 48, 64)
        return problem(
          en
            ? `A clock runs at ${hz} GHz. How many nanoseconds do ${cycles} cycles take at that constant frequency?`
            : `Une horloge tourne à ${hz} GHz. Combien de nanosecondes durent ${cycles} cycles à cette fréquence constante ?`,
          'ns',
          cycles / hz,
          en
            ? 'A frequency of 1 GHz gives one cycle per nanosecond.'
            : 'Une fréquence de 1 GHz donne un cycle par nanoseconde.',
          en
            ? `There are ${hz} cycles per nanosecond. The duration is ${cycles} ÷ ${hz} = ${cycles / hz} ns.`
            : `Il y a ${hz} cycle(s) par nanoseconde. La durée vaut ${cycles} ÷ ${hz} = ${cycles / hz} ns.`,
        )
      },
    ],
    [
      () => {
        const input = pick(2, 4, 8),
          output = pick(3, 6, 9)
        return problem(
          en
            ? `A dense layer transforms ${input} inputs into ${output} outputs, with one bias per output. How many parameters does it learn?`
            : `Une couche dense transforme ${input} entrées en ${output} sorties, avec un biais par sortie. Combien de paramètres apprend-elle ?`,
          en ? 'parameters' : 'paramètres',
          (input + 1) * output,
          en
            ? 'Each output has its own weight vector and bias.'
            : 'Chaque sortie a son propre vecteur de poids et un biais.',
          en
            ? `The matrix holds ${input} × ${output} = ${input * output} weights. Add ${output} biases to get ${(input + 1) * output} parameters.`
            : `La matrice contient ${input} × ${output} = ${input * output} poids. Ajoute ${output} biais pour obtenir ${(input + 1) * output} paramètres.`,
        )
      },
      () => {
        const x = pick(1, 2, 3, 4),
          w = pick(2, 3, 5),
          bias = pick(3, 6, 9, 12)
        return problem(
          en
            ? `A neuron computes ReLU(${w} × x − ${bias}). What is its output for x = ${x}?`
            : `Un neurone calcule ReLU(${w} × x − ${bias}). Que renvoie-t-il pour x = ${x} ?`,
          en ? 'units' : 'unités',
          Math.max(0, x * w - bias),
          en
            ? 'ReLU keeps a positive input and returns zero otherwise.'
            : 'La fonction ReLU garde son entrée si elle est positive et renvoie zéro sinon.',
          en
            ? `Before ReLU, ${w} × ${x} − ${bias} = ${x * w - bias}. The output is the maximum of this value and zero, or ${Math.max(0, x * w - bias)}.`
            : `Avant ReLU, ${w} × ${x} − ${bias} = ${x * w - bias}. La sortie est le maximum entre ce nombre et zéro, soit ${Math.max(0, x * w - bias)}.`,
        )
      },
    ],
    [
      () => {
        const a = pick(1, 2, 3, 4),
          b = pick(2, 3, 4, 5)
        return problem(
          en
            ? `Two target tokens receive probabilities 1/${2 ** a} and 1/${2 ** b}. What is their average cross-entropy in bits per token?`
            : `Deux cibles reçoivent les probabilités 1/${2 ** a} et 1/${2 ** b}. Quelle est leur entropie croisée moyenne en bits par token ?`,
          'bits/token',
          (a + b) / 2,
          en
            ? 'With a base-2 logarithm, a probability of 1/8 costs three bits.'
            : 'Avec un logarithme en base 2, une probabilité de 1/8 coûte trois bits.',
          en
            ? `The costs are ${a} and ${b} bits. Their mean is (${a} + ${b}) ÷ 2 = ${fmt((a + b) / 2)} bits per token.`
            : `Les coûts valent ${a} et ${b} bits. Leur moyenne vaut (${a} + ${b}) ÷ 2 = ${fmt((a + b) / 2)} bits par token.`,
        )
      },
      () => {
        const retrieved = pick(40, 60, 80, 100),
          correct = pick(50, 75, 90)
        return problem(
          en
            ? `Out of 100 questions, ${retrieved} retrieve the correct record. Among those, ${correct}% receive a correct, supported answer. What percentage of all questions succeed if the record is essential?`
            : `Sur 100 questions, la bonne fiche apparaît ${retrieved} fois. Parmi ces cas, ${correct} % donnent une réponse juste et sourcée. Quelle proportion du total réussit si la fiche est indispensable ?`,
          '%',
          (retrieved * correct) / 100,
          en
            ? 'Apply the conditional rate only to questions where the record is available.'
            : 'Applique le taux conditionnel aux seules questions où la fiche est disponible.',
          en
            ? `There are ${retrieved} × ${correct} ÷ 100 = ${(retrieved * correct) / 100} successes out of 100, or ${(retrieved * correct) / 100}%.`
            : `On compte ${retrieved} × ${correct} ÷ 100 = ${(retrieved * correct) / 100} réussites sur 100, soit ${(retrieved * correct) / 100} %.`,
        )
      },
    ],
    [
      () => {
        const pixels = pick(128, 224, 256, 384),
          side = pick(8, 16, 32)
        return problem(
          en
            ? `A ${pixels} × ${pixels} pixel image is split into non-overlapping ${side} × ${side} pixel squares. How many tokens result with one token per square and no special tokens?`
            : `Une image de ${pixels} × ${pixels} pixels est découpée en carrés de ${side} × ${side} pixels sans recouvrement. Combien de tokens obtient-on avec un token par carré et aucun token spécial ?`,
          'tokens',
          (pixels / side) ** 2,
          en
            ? 'Count the squares along an edge, then multiply by the number of rows.'
            : 'Compte les carrés sur un bord, puis multiplie par le nombre de rangées.',
          en
            ? `One edge holds ${pixels} ÷ ${side} = ${pixels / side} squares. The grid yields ${pixels / side} × ${pixels / side} = ${(pixels / side) ** 2} tokens.`
            : `Un bord contient ${pixels} ÷ ${side} = ${pixels / side} carrés. La grille donne ${pixels / side} × ${pixels / side} = ${(pixels / side) ** 2} tokens.`,
        )
      },
      () => {
        const seconds = pick(2, 3, 4, 6),
          rate = pick(2, 4, 8),
          patches = pick(16, 32, 64)
        return problem(
          en
            ? `A ${seconds}-second video provides ${rate} frames per second. After compression each frame yields ${patches} visual tokens. How many visual tokens does this produce with no extra tokens?`
            : `Une vidéo de ${seconds} secondes fournit ${rate} images par seconde. Après compression, chaque image produit ${patches} tokens visuels. Combien de tokens visuels cela représente-t-il sans autre ajout ?`,
          'tokens',
          seconds * rate * patches,
          en
            ? 'Count the retained frames and multiply by the cost per frame.'
            : 'Calcule le nombre d’images retenues, puis applique le coût par image.',
          en
            ? `There are ${seconds} × ${rate} = ${seconds * rate} frames. The total is ${seconds * rate} × ${patches} = ${seconds * rate * patches} visual tokens.`
            : `On retient ${seconds} × ${rate} = ${seconds * rate} images. Le total vaut ${seconds * rate} × ${patches} = ${seconds * rate * patches} tokens visuels.`,
        )
      },
    ],
  ]
}

const english = challenges(true)
const french = challenges(false)

export function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const value = params.get('module')
  const locale = params.get('lang')
  const en = locale === 'en'
  const headers = { 'Cache-Control': 'private, no-store' }
  if (
    !value ||
    !/^(?:[1-9]|1[0-2])$/.test(value) ||
    (locale !== null && locale !== 'fr' && !en) ||
    params.size !== (locale === null ? 1 : 2)
  ) {
    const error = en
      ? 'Choose a single module from 1 to 12 and optionally a language, fr or en.'
      : 'Indique un seul module de 1 à 12 et éventuellement une langue, fr ou en.'
    return Response.json({ error }, { status: 400, headers })
  }
  const modules = en ? english : french
  const generate = modules[Number(value) - 1][pick(0, 1)]
  return Response.json(generate(), { headers })
}

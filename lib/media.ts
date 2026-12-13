import { tr } from '@/lib/locale'
export const sources = [
  'https://commons.wikimedia.org/wiki/File%3AGraficboard_0015.jpg',
  'https://commons.wikimedia.org/wiki/File%3ANvidia%408nm%40Ampere%40GA102%40GeForce_RTX_3090%40S_TW_2032A1_SNNB9W.000_GA102-300-A1_DSCx2%40IR_%2850715462966%29.jpg',
  'https://commons.wikimedia.org/wiki/File:Pleiades_supercomputer_racks_2.jpg',
  'https://commons.wikimedia.org/wiki/File%3AStaeubli_Robots_line.jpg',
]
export const mediaInfo = [
  [
    tr('Under the cooler', 'Sous le refroidisseur'),
    tr('NVIDIA Quadro card with the fan removed', 'Carte NVIDIA Quadro, ventilateur retiré'),
    'Hannes Grobe',
    'CC BY-SA 4.0',
    tr(
      'Find the central package and its neighbors. The board connects distinct components. The silicon die sits inside the package.',
      'Repère le boîtier central et les composants autour. La carte relie des composants distincts. Le modèle 3D isole le processeur et sa mémoire pour montrer les transferts.',
    ),
  ],
  [
    tr('On the silicon surface', 'À la surface du silicium'),
    tr(
      'Infrared image of the NVIDIA GA102 die in a GeForce RTX 3090',
      'Die NVIDIA GA102, GeForce RTX 3090, image infrarouge',
    ),
    'Fritzchens Fritz',
    'CC0 1.0',
    tr(
      'Zoom in on the repeated patterns. Repeating a circuit lets the GPU work on many values at the same time.',
      'Zoome sur les motifs répétés. Le même circuit peut exister à de nombreux endroits pour traiter des données en parallèle. Cette vue ne permet pas de mesurer son taux d’utilisation.',
    ),
  ],
  [
    tr('Inside the machine room', 'Dans la salle de calcul'),
    tr('Racks of the Pleiades supercomputer', 'Baies du supercalculateur Pleiades'),
    'Oleg Alexandrov',
    'CC BY-SA 4.0',
    tr(
      'Trace the paths between racks. Imagine a computation that makes every machine wait for the slowest one.',
      'Observe les baies et les chemins entre elles. Imagine un calcul qui oblige chaque machine à attendre un résultat produit dans une autre baie. Cette photo illustre la disposition physique, indépendamment du réseau simulé.',
    ),
  ],
  [
    tr('On the factory floor', 'Sur la ligne de fabrication'),
    tr('Stäubli industrial robots', 'Robots industriels Stäubli'),
    'Clemenspool',
    'CC0 1.0',
    tr(
      'Trace an arm from its base to the tool. Each joint adds a variable to control. A late prediction can change the motion.',
      'Suis un bras de sa base jusqu’à l’outil. Chaque articulation ajoute une variable à commander. Une photo seule ne dit ni la fréquence des commandes ni le type de modèle utilisé.',
    ),
  ],
]

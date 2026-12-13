import { tr, english } from '@/lib/locale'
import { base as baseEn } from './course/en/base'
import { gpu as gpuEn } from './course/en/gpu'
import { model as modelEn } from './course/en/model'
import { scale as scaleEn } from './course/en/scale'
import { edge as edgeEn } from './course/en/edge'
import { physics } from './course/physics'
import { neural } from './course/neural'
import { language } from './course/language'
import { multimodal } from './course/multimodal'
import { computer } from './course/computer'
import { base } from './course/base'
import { gpu } from './course/gpu'
import { model } from './course/model'
import { scale } from './course/scale'
import { edge } from './course/edge'
import type { Module, Progress, Lesson } from './types'

// Module numbers are stable identifiers in URLs and existing notebooks.
export const order = [0, 8, 1, 2, 9, 3, 4, 10, 11, 5, 6, 7]
const original = english
  ? [...baseEn, ...gpuEn, ...modelEn, ...scaleEn, ...edgeEn]
  : [...base, ...gpu, ...model, ...scale, ...edge]
const data = [
  ...original,
  physics(english),
  neural(english),
  language(english),
  multimodal(english),
] as unknown as Module[]
export const modules = data.map((module, i) => ({
  ...module,
  lessons: (i === 0
    ? [module.lessons[0], computer(english) as unknown as Lesson, ...module.lessons.slice(1)]
    : module.lessons
  ).map((lesson, j) => ({ ...lesson, i, j, id: [i + 1, i === 0 ? [1, 5, 2, 3, 4][j] : j + 1].join('-') })),
}))
export const lessons = order.flatMap((i) => modules[i].lessons)
export const terms = lessons
  .flatMap((l) => l.terms.map(([name, body]) => ({ name, body, l })))
  .sort((a, b) => a.name.localeCompare(b.name, tr('en', 'fr')))
export const done = (l: Lesson, p: Progress) => !!p['done' + l.id] && l.quiz.every((_, j) => p['ok' + l.id + j])
export const byId = (id?: string) => lessons.find((l) => l.id === id) ?? modules[1].lessons[0]
export const norm = (v: string) =>
  v
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
export const nameOf = (l: Lesson) =>
  (
    ({
      '2-1': tr('Assemble a GPU', 'Assembler un GPU'),
      '2-3': tr('Multiply two matrices', 'Multiplier deux matrices'),
      '1-1': tr('Build a byte', 'Construire un octet'),
      '4-2': tr('Explore attention', 'Visualiser l’attention'),
      '5-1': tr('Train a neuron', 'Entraîner un neurone'),
      '6-1': tr('Connect GPUs', 'Relier des GPU'),
      '8-1': tr('Control a robotic arm', 'Piloter un bras robotisé'),
      '4-5': tr('Explore the KV cache', 'Explorer le cache KV'),
      '2-2': tr('Track a weight through memory', 'Suivre un poids en mémoire'),
      '2-4': tr('Tile a matrix', 'Découper une matrice'),
      '7-1': tr('Serve a request', 'Servir une requête'),
    }) as Record<string, string>
  )[l.id] || l.title
export const startingPoints = [
  '2-1',
  '2-3',
  '1-5',
  '11-1',
  '12-1',
  '9-1',
  '10-1',
  '2-2',
  '4-2',
  '6-1',
  '8-1',
  '1-1',
  '5-1',
  '4-5',
  '7-1',
].map(byId)
export const topics = [
  tr('Foundations', 'Fondations'),
  tr('Hardware', 'Matériel'),
  tr('Performance', 'Performances'),
  tr('Transformer', 'Transformer'),
  tr('Training', 'Entraînement'),
  tr('Networking', 'Réseau'),
  tr('Inference', 'Inférence'),
  tr('Robotics', 'Robotique'),
  tr('Electricity', 'Électricité'),
  tr('Neural networks', 'Réseaux de neurones'),
  tr('Language models', 'Modèles de langage'),
  tr('Multimodal', 'Multimodal'),
]

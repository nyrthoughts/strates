import type { Lesson, Progress } from './types'

// The step ID, unlike its translated title or the position in the menu, survives a locale switch.
export type Step = {
  kind: 'guide' | 'intro' | 'reading' | 'example' | 'experiment' | 'measure' | 'problem' | 'recall'
  index: number
}

export function itinerary(l: Lesson, guideCount: number): Step[] {
  const steps: Step[] = []
  const add = (kind: Step['kind'], index = 0) => steps.push({ kind, index })
  if (l.id === '1-1') {
    for (let i = 0; i < guideCount; i++) add('guide', i)
  } else {
    add('intro')
    l.sections.forEach((_, i) => add('reading', i))
  }
  add('experiment')
  add('example')
  add('measure')
  l.quiz.forEach((_, i) => add('problem', i))
  add('recall')
  return steps
}

export const stepKey = (s: Step) => s.kind + '-' + s.index
export const validStep = (v: unknown) =>
  typeof v === 'string' && /^(?:guide|intro|reading|example|experiment|measure|problem|recall)-[0-9]{1,2}$/.test(v)

export function resume(l: Lesson, p: Progress, steps: Step[], guided = 0) {
  const saved = steps.findIndex((s) => stepKey(s) === p['position' + l.id])
  if (saved >= 0) return saved
  const find = (kind: Step['kind'], n = 0) =>
    Math.max(
      0,
      steps.findIndex((s) => s.kind === kind && s.index === n),
    )
  // A legacy learner may have submitted some answers in the old combined practice pane.
  const page = p['p' + l.id]
  if (page === 3) {
    const first = l.quiz.findIndex((_, i) => !p['ok' + l.id + i])
    return first < 0 ? find('recall') : find('problem', first)
  }
  if (page === 2) return find('measure')
  if (l.id === '1-1') return find('guide', guided)
  if (page === 1) {
    const current = p['read' + l.id] ?? 0
    return current === l.sections.length ? find('example') : find('reading', current)
  }
  if (page === 0 || (l.id === '2-1' && p.assembled)) return find('experiment')
  return 0
}

export function positionPatch(l: Lesson, s: Step): Progress {
  const p =
    s.kind === 'recall' || s.kind === 'problem'
      ? 3
      : s.kind === 'measure'
        ? 2
        : s.kind === 'reading' || s.kind === 'example'
          ? 1
          : 0
  return {
    ['position' + l.id]: stepKey(s),
    ['p' + l.id]: p,
    ...(p === 1 ? { ['read' + l.id]: s.kind === 'example' ? l.sections.length : s.index } : {}),
  }
}

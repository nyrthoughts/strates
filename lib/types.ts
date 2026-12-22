export type Progress = Record<string, any>
export type Lesson = {
  id: string
  i: number
  j: number
  title: string
  lead: string
  sections: string[][]
  example: string[]
  trap: string
  lab: {
    title: string
    task: string
    controls: [string, string, number, number, number, number][]
    calc: (...values: number[]) => number[]
    metrics: [string, string][]
    explain: (...values: number[]) => string
    answer: string
  }
  quiz: [string, number, string, string, string][]
  recall: [string, string]
  terms: [string, string][]
  refs: [string, string][]
}
export type Module = {
  title: string
  intro: string
  caseTitle: string
  brief: string
  steps: [string, string, string][]
  lessons: Lesson[]
}
export type SceneState = {
  t: number
  total: number
  playing: boolean
  step: number
  beat: number
  beats: number
  title: string
  caption: string
  description: string
  elapsed: number
  duration: number
  steps: string[]
  hint: string
  message: string
  buttons: { label: string; pressed?: boolean; disabled?: boolean }[]
  webgl: boolean
  // Lesson 2-1 only: installed parts, lanes in use, finished tasks and rounds.
  assembled?: number
  lanes?: number
  finished?: number
  rounds?: number
  // Lessons 1-1 and 2-3: numbers the learner can edit in the scene.
  sample?: number[]
}
export type Tab = 'studio' | 'course' | 'measure' | 'practice'

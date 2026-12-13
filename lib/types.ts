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
  title: string
  description: string
  steps: string[]
  hint: string
  message: string
  buttons: string[]
  webgl: boolean
  assembled: number
  sample?: number[]
  lanes?: number
}
export type Tab = 'studio' | 'course' | 'measure' | 'practice'

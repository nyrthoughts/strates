// Lesson time. Steps contain beats; a beat is one sentence and the movement that shows it.
// Outside this file a position is one number: the step index plus the fraction of that step.
import { clamp, ease } from './math.js'

// Time on screen follows the length of the sentence, so a learner can read it and still watch.
export const beatSeconds = (beat) =>
  beat.seconds ?? clamp(1.8 + beat.say.replaceAll('**', '').length / 15, 3.4, 10)

export function timeline(steps) {
  const plan = steps.map((step) => {
    let at = 0
    const beats = step.beats.map((beat) => {
      const slot = { start: at, seconds: beatSeconds(beat) }
      at += slot.seconds
      return slot
    })
    return { seconds: at, beats }
  })
  const locate = (t) => {
    const step = Math.min(plan.length - 1, Math.floor(t))
    const { seconds, beats } = plan[step]
    const inside = (t - step) * seconds
    let beat = beats.length - 1
    while (beat > 0 && inside < beats[beat].start - 1e-6) beat--
    return { step, inside, beat, k: clamp((inside - beats[beat].start) / beats[beat].seconds) }
  }
  return {
    plan,
    total: plan.length,
    duration: plan.reduce((sum, step) => sum + step.seconds, 0),
    locate,
    // Position of a moment inside a beat. The end of a step stays inside it.
    moment(step, beat = 0, k = 0) {
      const { seconds, beats } = plan[step]
      return step + Math.min(0.99999, (beats[beat].start + beats[beat].seconds * k) / seconds)
    },
    elapsed(t) {
      const { step, inside } = locate(t)
      return plan.slice(0, step).reduce((sum, s) => sum + s.seconds, 0) + inside
    },
  }
}

// What update() receives. c(step, beat) is the eased progress of a beat: 0 before it, 1 after it.
// c(step, beat, 0.2, 0.6) uses only that window of the beat. c.raw() is the same without easing.
export function clockAt(line, t, now = 0) {
  const { step, inside, beat, k } = line.locate(t)
  const raw = (s, b = 0, from = 0, to = 1) => {
    const slot = line.plan[s]?.beats[b]
    if (!slot) throw new Error(`No beat ${b} in step ${s}`)
    if (step !== s) return step > s ? 1 : 0
    // The last fraction of a step is unreachable by design, so round it up to a finished movement.
    const progress = clamp((inside - slot.start - from * slot.seconds) / ((to - from) * slot.seconds))
    return progress > 0.999 ? 1 : progress
  }
  const clock = (s, b, from, to) => ease(raw(s, b, from, to))
  return Object.assign(clock, {
    raw,
    step,
    beat,
    k,
    now,
    seconds: line.elapsed(t),
    // True while the given step, or the given beat, is on screen.
    on: (s, b) => step === s && (b === undefined || beat === b),
    // True once the given beat has started.
    since: (s, b = 0) => step > s || (step === s && beat >= b),
  })
}

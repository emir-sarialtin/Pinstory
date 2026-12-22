// when things happen in the year review film (all times in ms, no react here)

export const TRAVEL = 2600 // the globe turns to the next memory
const STAY = 6400 // the card is open
const LEAVE = 600 // the card goes back to its pin
const STATS = 11500

// how long the first part (moving there) and the whole scene take.
// the last scene has no end, it stays until the user leaves
export function sceneTimes(scene) {
  if (scene.type === 'intro') return { travel: 0, total: 7600 }
  if (scene.type === 'memory') return { travel: TRAVEL, total: TRAVEL + STAY + LEAVE }
  if (scene.type === 'stats') return { travel: 1800, total: STATS }
  return { travel: 2200, total: Infinity }
}

// travel = still moving, stay = we are there, leave = the card is closing
export function phaseAt(scene, time) {
  const { travel, total } = sceneTimes(scene)
  if (time < travel) return 'travel'
  if (scene.type === 'memory' && time > total - LEAVE) return 'leave'
  return 'stay'
}

export function clamp(value, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value))
}

// slow - fast - slow
export function ease(t) {
  return t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2
}

// how much of something is done that starts at `from` and takes `length`
export function part(time, from, length) {
  return clamp((time - from) / length)
}

export function lessMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

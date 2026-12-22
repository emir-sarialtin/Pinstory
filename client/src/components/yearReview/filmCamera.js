import { distance, turn } from '../globe/globeMath.js'
import { clamp, ease } from './timeline.js'

// where the camera of the film is. a view is { lat, lng, altitude, x, y }:
// we look at lat / lng from this height, and that place is at x / y of the screen (0 - 1)

const DEG = Math.PI / 180
const FAR = 0.55 // height over a memory when the next one is far away
const NEAR = 0.02 // about one city

function toVector({ lat, lng }) {
  const c = Math.cos(lat * DEG)
  return [c * Math.cos(lng * DEG), c * Math.sin(lng * DEG), Math.sin(lat * DEG)]
}
function toPlace([x, y, z]) {
  return { lat: Math.atan2(z, Math.hypot(x, y)) / DEG, lng: Math.atan2(y, x) / DEG }
}

// the point between two places on the shortest way over the globe
export function between(a, b, t) {
  const angle = distance(a, b) * DEG
  if (angle < 0.0001) return { lat: a.lat + (b.lat - a.lat) * t, lng: a.lng + turn(a.lng, b.lng) * t }
  const p = toVector(a)
  const q = toVector(b)
  const u = Math.sin((1 - t) * angle) / Math.sin(angle)
  const v = Math.sin(t * angle) / Math.sin(angle)
  return toPlace(p.map((n, i) => n * u + q[i] * v))
}

// the middle of all memories, and how far away the furthest one is (degrees)
export function middleOf(memories) {
  if (memories.length === 0) return { lat: 39, lng: 30, size: 0 }
  const sum = memories.map(toVector).reduce((a, b) => a.map((n, i) => n + b[i]))
  const middle = toPlace(sum)
  return { ...middle, size: Math.max(...memories.map((m) => distance(middle, m))) }
}

// from which height do `degrees` on the ground look about 1/3 of the screen big
function heightFor(degrees) {
  return degrees * 0.05
}

// the last view of a scene. stops: the memories of the journey, index: which one we are at
export function viewFor(scene, stops, index, phone) {
  const all = middleOf(stops)
  if (scene.type === 'memory') {
    const here = stops[index]
    // memories in the same town: go closer, otherwise we would not see that we moved
    const way = [stops[index - 1], stops[index + 1]].filter(Boolean).map((m) => distance(m, here))
    const steps = way.filter((d) => d > 0.0005)
    const altitude = steps.length > 0 ? clamp(heightFor(Math.min(...steps)), NEAR, FAR) : FAR
    return { lat: here.lat, lng: here.lng, altitude, x: phone ? 0.5 : 0.3, y: phone ? 0.2 : 0.5 }
  }
  if (scene.type === 'intro') {
    // only the upper half of the globe is on the screen, so look below the memories
    return { lat: all.lat - 34, lng: all.lng, altitude: 1.7, x: 0.5, y: 1.06 }
  }
  return { lat: all.lat, lng: all.lng, altitude: clamp(heightFor(all.size * 2.4), 0.45, 1.9), x: 0.5, y: 0.5 }
}

// on the way we go up first, so both places are on the screen, and then down again
export function flyBetween(from, to, t) {
  const e = ease(t)
  const low = Math.log(from.altitude) * (1 - e) + Math.log(to.altitude) * e
  const top = Math.log(clamp(heightFor(distance(from, to)), 0.001, 1.5))
  const up = Math.max(0, top - low) * Math.sin(Math.PI * t) ** 2
  return {
    ...between(from, to, e),
    altitude: Math.exp(low + up),
    x: from.x + (to.x - from.x) * e,
    y: from.y + (to.y - from.y) * e,
  }
}

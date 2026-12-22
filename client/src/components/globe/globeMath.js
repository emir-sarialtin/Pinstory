// small math helpers for the globe (no react here)

// half of the camera's view angle (globe.gl uses 50 degrees)
const HALF_FOV = Math.tan((25 * Math.PI) / 180)
const DEG = Math.PI / 180

// below this height the globe fills the screen and shows real map tiles
export const CLOSE_ALTITUDE = 0.35
// as close as we go, about street level
export const MIN_ALTITUDE = 0.002

// how close to look so that all of these memories fit on the screen
export function altitudeForGroup(group) {
  const spread = Math.max(...group.memories.map((m) => distance(group, m)))
  return Math.min(CLOSE_ALTITUDE, Math.max(MIN_ALTITUDE, spread * 0.035))
}

// how big the globe looks (radius in px) from this altitude, and the other way around.
// altitude is in globe radiuses, so 1 = as far as the globe's own radius
export function radiusAt(altitude, height) {
  return height / 2 / HALF_FOV / Math.sqrt((1 + altitude) ** 2 - 1)
}
export function altitudeFor(radius, height) {
  return Math.sqrt((height / 2 / HALF_FOV / radius) ** 2 + 1) - 1
}

// angle between two points, in degrees
export function distance(a, b) {
  const cos =
    Math.sin(a.lat * DEG) * Math.sin(b.lat * DEG) +
    Math.cos(a.lat * DEG) * Math.cos(b.lat * DEG) * Math.cos((a.lng - b.lng) * DEG)
  return Math.acos(Math.min(1, Math.max(-1, cos))) / DEG
}

// longitude difference the short way around (350 -> -10)
export function turn(from, to) {
  return ((((to - from + 180) % 360) + 360) % 360) - 180
}

// memories closer than `gap` degrees share one pin, the first one of the list is on top
export function groupNear(memories, gap) {
  const groups = []
  memories.forEach((m) => {
    const near = groups.find((g) => distance(g, m) < gap)
    if (near) near.memories.push(m)
    else groups.push({ id: m.id, lat: m.lat, lng: m.lng, memories: [m] })
  })
  return groups
}

// same, with the newest memory on top
export function groupMemories(memories, gap) {
  return groupNear([...memories].sort((a, b) => b.date.localeCompare(a.date)), gap)
}

// the thread between pins: goes from memory to memory in time order
export function threadBetween(groups) {
  const steps = groups
    .flatMap((g) => g.memories.map((m) => ({ date: m.date, group: g })))
    .sort((a, b) => a.date.localeCompare(b.date))
  const arcs = new Map()
  for (let i = 1; i < steps.length; i++) {
    const a = steps[i - 1].group
    const b = steps[i].group
    if (a === b) continue
    // going back and forth between two places is still one line
    const key = [a.id, b.id].sort().join('-')
    arcs.set(key, { startLat: a.lat, startLng: a.lng, endLat: b.lat, endLng: b.lng, length: distance(a, b) })
  }
  return [...arcs.values()]
}

// where to look at first: the pin with the most memories
export function mainPlace(memories) {
  if (memories.length === 0) return { lat: 39, lng: 30 }
  const groups = groupNear(memories, 5)
  const biggest = groups.reduce((best, g) => (g.memories.length > best.memories.length ? g : best))
  return { lat: biggest.lat, lng: biggest.lng }
}

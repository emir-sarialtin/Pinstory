// small math helpers for the globe (no react here)

// half of the camera's view angle (globe.gl uses 50 degrees)
const HALF_FOV = Math.tan((25 * Math.PI) / 180)
const DEG = Math.PI / 180

// below this height the globe fills the screen and shows real map tiles
export const CLOSE_ALTITUDE = 0.35
// as close as we go, about street level
export const MIN_ALTITUDE = 0.002

// how big the globe looks (radius in px) from this altitude, and the other way around.
// altitude is in globe radiuses, so 1 = as far as the globe's own radius
export function radiusAt(altitude, height) {
  return height / 2 / HALF_FOV / Math.sqrt((1 + altitude) ** 2 - 1)
}
export function altitudeFor(radius, height) {
  return Math.sqrt((height / 2 / HALF_FOV / radius) ** 2 + 1) - 1
}

// where the globe rests on the home screen and how much sky is left above it (all in px).
// the sky and the capsule in orbit use the same numbers as the globe
export function restingGlobe(width, height) {
  // as wide as the screen allows, but the top always fits.
  // on phones it is wider than the screen, otherwise it would look tiny
  const radius = Math.min(Math.max(width * 0.485, height * 0.6), height * 0.76)
  const centerY = height * 0.96
  const skyHeight = centerY - radius
  // the capsules fly this far above the brass ring, and the question sits above their path
  const orbitGap = Math.min(Math.max(skyHeight * 0.3, 44), 84)
  const textY = Math.min(skyHeight * 0.42, skyHeight - orbitGap - 70)
  return { radius, centerX: width / 2, centerY, skyHeight, orbitGap, textY }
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

// memories closer than `gap` degrees share one pin, the newest one is on top
export function groupMemories(memories, gap) {
  const groups = []
  const newestFirst = [...memories].sort((a, b) => b.date.localeCompare(a.date))
  newestFirst.forEach((m) => {
    const near = groups.find((g) => distance(g, m) < gap)
    if (near) near.memories.push(m)
    else groups.push({ id: m.id, lat: m.lat, lng: m.lng, memories: [m] })
  })
  return groups
}

// the point at share t (0 to 1) of the shortest way from a to b
function pointBetween(a, b, t) {
  const angle = distance(a, b) * DEG
  if (angle < 0.0001) return { lat: a.lat, lng: a.lng }
  const fromA = Math.sin((1 - t) * angle) / Math.sin(angle)
  const fromB = Math.sin(t * angle) / Math.sin(angle)
  // both places as x, y, z on a ball, mixed, and turned back into lat / lng
  const x = fromA * Math.cos(a.lat * DEG) * Math.cos(a.lng * DEG) + fromB * Math.cos(b.lat * DEG) * Math.cos(b.lng * DEG)
  const y = fromA * Math.cos(a.lat * DEG) * Math.sin(a.lng * DEG) + fromB * Math.cos(b.lat * DEG) * Math.sin(b.lng * DEG)
  const z = fromA * Math.sin(a.lat * DEG) + fromB * Math.sin(b.lat * DEG)
  return { lat: Math.atan2(z, Math.hypot(x, y)) / DEG, lng: Math.atan2(y, x) / DEG }
}

const PIECE = 6 // degrees, the longest piece of a line

// globe.gl draws a line as one flat curve, so a long line dives under the globe in the middle
// (that is why the lines were lost over the oceans). we cut it into short pieces that stay on top.
// dash: how long one dash and its gap are together, in degrees
function cutLine(a, b, dash) {
  const length = distance(a, b)
  const count = Math.max(1, Math.ceil(length / PIECE))
  const dashes = Math.max(1, Math.round(length / count / dash))
  const pieces = []
  for (let i = 0; i < count; i++) {
    const from = pointBetween(a, b, i / count)
    const to = pointBetween(a, b, (i + 1) / count)
    pieces.push({
      startLat: from.lat,
      startLng: from.lng,
      endLat: to.lat,
      endLng: to.lng,
      length: length / count,
      // every piece ends with a gap, so the dashes go on evenly over the cuts
      dashLength: 0.55 / dashes,
      dashGap: 0.45 / dashes,
    })
  }
  return pieces
}

// the threads between pins: every emotion has its own thread, it goes through
// the memories of that emotion in time order. a memory that is alone in its emotion,
// or has no emotion, gets no thread
export function threadBetween(groups, dash) {
  const steps = groups
    .flatMap((g) => g.memories.map((m) => ({ date: m.date, emotion: m.emotion, group: g })))
    .filter((step) => step.emotion)
    .sort((a, b) => a.date.localeCompare(b.date))
  const last = {} // the newest pin of each emotion so far
  const lines = new Map()
  steps.forEach(({ emotion, group }) => {
    const before = last[emotion]
    last[emotion] = group
    if (!before || before === group) return
    // going back and forth between two places is still one line
    const key = emotion + '-' + [before.id, group.id].sort().join('-')
    lines.set(key, { emotion, from: before, to: group })
  })
  return [...lines.values()].flatMap((line) =>
    cutLine(line.from, line.to, dash).map((piece) => ({ ...piece, emotion: line.emotion })),
  )
}

// where to look at first: the pin with the most memories
export function mainPlace(memories) {
  if (memories.length === 0) return { lat: 39, lng: 30 }
  const groups = groupMemories(memories, 5)
  const biggest = groups.reduce((best, g) => (g.memories.length > best.memories.length ? g : best))
  return { lat: biggest.lat, lng: biggest.lng }
}

// the math of the nerve line and of the links between memories (no react here)

export function mix(a, b, t) {
  return a + (b - a) * t
}

// small repeatable "random" number between 0 and 1, so the line looks the same every time
export function random(seed) {
  const x = Math.sin(seed * 127.1 + 11.7) * 43758.5
  return x - Math.floor(x)
}

// the two control points between p and q. the line always leaves and arrives straight down
export function bend(p, q) {
  const half = (q.y - p.y) / 2
  return [
    { x: p.x, y: p.y + half },
    { x: q.x, y: q.y - half },
  ]
}

// nodes: [{ x, y }] from top to bottom -> svg path of the long line
export function trunkPath(points) {
  return points
    .map((p, i) => {
      if (i === 0) return 'M' + p.x + ' ' + p.y
      const [a, b] = bend(points[i - 1], p)
      return 'C' + [a.x, a.y, b.x, b.y, p.x, p.y].join(' ')
    })
    .join('')
}

// how far right the line is at this height
export function trunkX(points, y) {
  const next = points.findIndex((p) => p.y > y)
  if (next === -1) return points[points.length - 1].x
  if (next === 0) return points[0].x
  const p = points[next - 1]
  const q = points[next]
  const part = (y - p.y) / (q.y - p.y)
  // find t of the curve for this height by halving
  let low = 0
  let high = 1
  for (let i = 0; i < 12; i++) {
    const t = (low + high) / 2
    const at = 1.5 * t * (1 - t) ** 2 + 1.5 * t ** 2 * (1 - t) + t ** 3
    if (at < part) low = t
    else high = t
  }
  return mix(p.x, q.x, 3 * low ** 2 - 2 * low ** 3)
}

// the short arm from the line to a card, it ends in a small synapse
export function branchPath(node) {
  const dx = node.edge - node.x
  return `M${node.x} ${node.y}C${node.x + dx * 0.35} ${node.y + 2} ${node.x + dx * 0.45} ${node.y + 14} ${node.edge} ${node.y + 12}`
}

// tiny hairs around a cell
export function hairPath(node, seed) {
  let path = ''
  for (let i = 0; i < 5; i++) {
    const angle = ((i + random(seed * 7 + i) * 0.8) / 5) * Math.PI * 2
    const length = 10 + random(seed * 13 + i) * 10
    const turn = angle + 0.5
    path += `M${node.x} ${node.y}Q${node.x + Math.cos(angle) * length * 0.6} ${node.y + Math.sin(angle) * length * 0.6} ${node.x + Math.cos(turn) * length} ${node.y + Math.sin(turn) * length}`
  }
  return path
}

// which other memories share a person, the place or the emotion with this one.
// -> Map of id -> { kind, text }. more things in common and closer in the list come first
export function linksOf(memory, memories, max) {
  const here = memories.indexOf(memory)
  const place = (m) => m.city || m.placeName
  const found = []

  memories.forEach((other, i) => {
    if (other === memory) return
    const people = other.people.filter((p) => memory.people.includes(p))
    const samePlace = place(memory) && place(other) === place(memory)
    const sameEmotion = memory.emotion && other.emotion === memory.emotion
    const score = people.length * 3 + (samePlace ? 2 : 0) + (sameEmotion ? 1 : 0)
    if (score === 0) return
    found.push({
      id: other.id,
      kind: people.length > 0 ? 'person' : samePlace ? 'place' : 'emotion',
      people,
      place: samePlace ? place(other) : '',
      emotion: sameEmotion ? other.emotion : '',
      order: score * 2 - Math.abs(i - here),
    })
  })

  found.sort((a, b) => b.order - a.order)
  return new Map(found.slice(0, max).map((link) => [link.id, link]))
}

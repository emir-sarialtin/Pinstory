import { linksOf, mix, random } from '../memoryList/nerve.js'
import { emotionOf } from './emotions.js'
import { clamp, ease, part } from './timeline.js'

// everything that is drawn over the globe: the red thread, the pins and
// the neurons of the last scene. c is always a 2d canvas context

const TACK = new Image()
TACK.src =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="78" height="102" viewBox="0 0 26 34"><path d="M13 19v14" stroke="#4b5a5f" stroke-width="2" stroke-linecap="round"/><ellipse cx="13" cy="18" rx="8" ry="3.5" fill="#8f231c"/><path d="M8 9h10l1.5 9h-13z" fill="#a92c23"/><ellipse cx="13" cy="8" rx="9" ry="6" fill="#c2352b"/><ellipse cx="10.5" cy="6" rx="3.5" ry="1.8" fill="#ec8a7c"/></svg>',
  )

// points: [{ x, y } or null], null = behind the globe
function trace(c, points) {
  c.beginPath()
  let down = false
  points.forEach((p) => {
    if (p) c[down ? 'lineTo' : 'moveTo'](p.x, p.y)
    down = Boolean(p)
  })
}

// a twisted red thread: dark below, light stitches on top
export function drawThread(c, points, alpha) {
  if (alpha <= 0) return
  c.save()
  c.globalAlpha = alpha
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.save()
  c.translate(1.5, 4)
  trace(c, points)
  c.strokeStyle = '#0b1a1e59'
  c.lineWidth = 4
  c.stroke()
  c.restore()
  trace(c, points)
  c.strokeStyle = '#a3231b'
  c.lineWidth = 4
  c.stroke()
  c.strokeStyle = '#ee6a5c'
  c.lineWidth = 2
  c.setLineDash([5, 6])
  c.stroke()
  c.restore()
}

// a pin falls from above and stops at its place. drop: 0 - 1
export function drawPin(c, p, drop, size, alpha) {
  if (!p || drop <= 0 || alpha <= 0) return
  c.save()
  c.globalAlpha = alpha * clamp(drop * 3)
  c.translate(p.x, p.y)
  c.scale(size, size)
  c.fillStyle = '#0b1a1e55'
  c.beginPath()
  c.ellipse(3, 1, 7 * drop, 2.6 * drop, 0, 0, 7)
  c.fill()
  c.drawImage(TACK, -13, -33 - 60 * (1 - drop) ** 2, 26, 34)
  c.restore()
}

// a ring that runs away from the pin when we arrive
export function drawRing(c, p, t, color) {
  if (!p || t <= 0 || t >= 1) return
  c.save()
  c.globalAlpha = (1 - t) * 0.9
  c.strokeStyle = color
  c.lineWidth = 3
  c.beginPath()
  c.ellipse(p.x, p.y, 8 + 70 * t, (8 + 70 * t) * 0.6, 0, 0, 7)
  c.stroke()
  c.restore()
}

// one glowing dot per color, painted once and copied
const dots = new Map()
function glow(color) {
  if (dots.has(color)) return dots.get(color)
  const dot = document.createElement('canvas')
  dot.width = dot.height = 128
  const d = dot.getContext('2d')
  const shine = d.createRadialGradient(64, 64, 0, 64, 64, 64)
  shine.addColorStop(0, '#fffcf3')
  shine.addColorStop(0.1, '#fffcf3')
  shine.addColorStop(0.2, color)
  shine.addColorStop(0.42, color + '55')
  shine.addColorStop(1, color + '00')
  d.fillStyle = shine
  d.fillRect(0, 0, 128, 128)
  dots.set(color, dot)
  return dot
}

const MAX_NEURONS = 60

// the memories of the year as a network. place: 0 - 1 inside of an oval, january in the middle.
// links: memories that share a person, a place or an emotion, and always the next one in time
export function makeNetwork(memories) {
  // too many: keep them evenly over the year
  const step = Math.max(1, memories.length / MAX_NEURONS)
  const chosen = memories.filter((m, i) => Math.floor(i / step) !== Math.floor((i - 1) / step))
  const nodes = chosen.map((memory, i) => {
    const far = Math.sqrt((i + 0.35) / chosen.length)
    const angle = i * 2.39996 + 0.6 + (random(i + 3) - 0.5) * 0.35
    return {
      memory,
      x: Math.cos(angle) * far,
      y: Math.sin(angle) * far,
      size: 0.8 + random(i + 9) * 0.5,
      color: emotionOf(memory.emotion).color,
    }
  })

  const links = new Map()
  function link(a, b, strong) {
    const key = Math.min(a, b) + '-' + Math.max(a, b)
    if (a !== b && !links.has(key)) links.set(key, { a: Math.min(a, b), b: Math.max(a, b), strong })
  }
  nodes.forEach((node, i) => {
    if (i > 0) link(i - 1, i, false)
    linksOf(node.memory, chosen, 3).forEach((found) => link(i, nodes.findIndex((n) => n.memory.id === found.id), true))
  })
  return { nodes, links: [...links.values()] }
}

// the last scene. pinAt(memory): where it is on the globe now, the neurons start there
export function drawNetwork(c, { nodes, links }, time, w, h, pinAt) {
  const phone = w < 640
  const middle = { x: w / 2, y: h * (phone ? 0.36 : 0.37) }
  const wide = w * (phone ? 0.4 : 0.36)
  const high = h * (phone ? 0.25 : 0.26)

  const at = nodes.map((n, i) => {
    const t = ease(part(time, 900 + (i / nodes.length) * 700, 1700))
    const from = pinAt(n.memory) || middle
    // they never stand completely still
    const swim = part(time, 2600, 1500) * 5
    return {
      x: mix(from.x, middle.x + n.x * wide, t) + Math.sin(time / 1700 + i * 2) * swim,
      y: mix(from.y, middle.y + n.y * high, t) + Math.cos(time / 1900 + i * 3) * swim,
    }
  })

  c.save()
  // a wave of light from the middle when everything is connected
  const wave = (time - 5600) / 1500
  const lit = (p) => {
    const d = Math.hypot((p.x - middle.x) / wide, (p.y - middle.y) / high)
    return Math.max(0, 1 - Math.abs(wave - d) * 2.5)
  }

  links.forEach(({ a, b, strong }, i) => {
    const grown = ease(part(time, 2500 + (i / links.length) * 2300, 900))
    if (grown <= 0) return
    const p = at[a]
    const q = at[b]
    const side = (random(i + 21) - 0.5) * 0.45
    const k = { x: (p.x + q.x) / 2 - (q.y - p.y) * side, y: (p.y + q.y) / 2 + (q.x - p.x) * side }
    // only the first `grown` part of the curve
    const m = { x: mix(p.x, k.x, grown), y: mix(p.y, k.y, grown) }
    const n = { x: mix(k.x, q.x, grown), y: mix(k.y, q.y, grown) }
    const end = { x: mix(m.x, n.x, grown), y: mix(m.y, n.y, grown) }
    c.beginPath()
    c.moveTo(p.x, p.y)
    c.quadraticCurveTo(m.x, m.y, end.x, end.y)
    c.strokeStyle = '#bfd8d1'
    c.lineWidth = strong ? 1.8 : 1.1
    c.globalAlpha = clamp((strong ? 0.5 : 0.28) + lit(k) * 0.5)
    c.stroke()

    // a spark: at the tip while it grows, later it runs along the link
    const t = grown < 1 ? 1 : (time / 2600 + random(i)) % 1
    const u = 1 - t
    const s = grown < 1 ? end : { x: u * u * p.x + 2 * u * t * k.x + t * t * q.x, y: u * u * p.y + 2 * u * t * k.y + t * t * q.y }
    c.globalAlpha = grown < 1 ? 1 : Math.sin(t * Math.PI) * 0.9
    c.drawImage(glow('#f6d56b'), s.x - 9, s.y - 9, 18, 18)
  })

  const born = part(time, 300, 900)
  nodes.forEach((n, i) => {
    const p = at[i]
    const beat = 1 + Math.sin(time / 600 + i * 1.7) * 0.06 + lit(p) * 0.7
    const size = (phone ? 38 : 58) * n.size * born * beat
    c.globalAlpha = 1
    c.drawImage(glow(n.color), p.x - size, p.y - size, size * 2, size * 2)
  })

  // the names, only if there is room for them
  if (nodes.length <= (phone ? 7 : 16)) {
    c.font = `400 ${phone ? 14 : 17}px Kalam, cursive`
    c.textAlign = 'center'
    c.fillStyle = '#f1ead6'
    nodes.forEach((n, i) => {
      c.globalAlpha = part(time, 4600 + i * 90, 900) * 0.92
      const { title } = n.memory
      const text = title.length > 24 ? title.slice(0, 23).trim() + '…' : title
      const half = c.measureText(text).width / 2 + 10
      c.fillText(text, clamp(at[i].x, half, w - half), at[i].y + (phone ? 30 : 42))
    })
  }
  c.restore()
}

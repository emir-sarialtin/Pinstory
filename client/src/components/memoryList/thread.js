// drawing for the two flights between the globe and the list (ThreadFlight, ThreadReturn):
// real pushpins on the red thread. no react here
import { bend, mix } from './nerve.js'

export const MAX_PINS = 24

export function ease(t) {
  return t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2
}
// 0 before `from`, 1 after `from + length`
export function part(time, from, length) {
  return Math.min(1, Math.max(0, (time - from) / length))
}

// a canvas as big as the window
export function fitCanvas(canvas) {
  const scale = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = window.innerWidth * scale
  canvas.height = window.innerHeight * scale
  const c = canvas.getContext('2d')
  c.scale(scale, scale)
  c.lineCap = 'round'
  return c
}

// the same pin as on the globe (TACK in globeNote.js), painted once and copied for every memory
export function paintPin() {
  const pin = document.createElement('canvas')
  pin.width = 26 * 3
  pin.height = 34 * 3
  const c = pin.getContext('2d')
  c.scale(3, 3)
  function oval(x, y, rx, ry, color) {
    c.fillStyle = color
    c.beginPath()
    c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
    c.fill()
  }
  c.strokeStyle = '#4b5a5f'
  c.lineWidth = 2
  c.lineCap = 'round'
  c.beginPath()
  c.moveTo(13, 19)
  c.lineTo(13, 33)
  c.stroke()
  oval(13, 18, 8, 3.5, '#8f231c')
  c.fillStyle = '#a92c23'
  c.beginPath()
  c.moveTo(8, 9)
  c.lineTo(18, 9)
  c.lineTo(19.5, 18)
  c.lineTo(6.5, 18)
  c.fill()
  oval(13, 8, 9, 6, '#c2352b')
  oval(10.5, 6, 3.5, 1.8, '#ec8a7c')
  return pin
}

// one pin with the tip of its needle on p. size 1 = like on the globe, lean = radians
export function drawPin(c, pin, p, size, lean) {
  if (size <= 0.02) return
  c.save()
  c.translate(p.x, p.y)
  c.rotate(lean)
  c.scale(size, size)
  c.drawImage(pin, -13, -33, 26, 34)
  c.restore()
}

// the thread through all points.
// slack: 1 = hangs loose between the pins, 0 = pulled tight, below 0 = it swings back up.
// nerve: 0 = red thread, 1 = the shape and the color of the nerve line of the list
export function drawThread(c, points, slack, nerve) {
  c.lineWidth = mix(2.6, 2, nerve)
  c.strokeStyle = `rgb(${mix(194, 191, nerve)} ${mix(53, 216, nerve)} ${mix(43, 209, nerve)} / ${mix(0.95, 0.5, nerve)})`
  c.beginPath()
  for (let i = 1; i < points.length; i++) {
    const p = points[i - 1]
    const q = points[i]
    if (!p || !q) continue
    const hang = slack * Math.min(110, Math.hypot(q.x - p.x, q.y - p.y) * 0.35)
    const [a, b] = bend(p, q)
    c.moveTo(p.x, p.y)
    c.bezierCurveTo(
      mix(mix(p.x, q.x, 0.3), a.x, nerve),
      mix(mix(p.y, q.y, 0.3) + hang, a.y, nerve),
      mix(mix(p.x, q.x, 0.7), b.x, nerve),
      mix(mix(p.y, q.y, 0.7) + hang, b.y, nerve),
      q.x,
      q.y,
    )
  }
  c.stroke()
}

// between the globe and the list the pins hang in a row on the thread, like beads, all on the screen.
// nodes: where the cells of the list are on the screen -> the place of every pin in that row
export function rowOnThread(nodes) {
  const top = Math.max(nodes[0].y, 150)
  const bottom = window.innerHeight - 90
  const gap = Math.min(64, (bottom - top) / Math.max(1, nodes.length - 1))
  const middle = (nodes[0].x + (nodes[1] || nodes[0]).x) / 2
  // a little left and right, so the thread is a soft zigzag and not a ruler
  return nodes.map((n, i) => ({ x: middle + (i % 2 ? 1 : -1) * 16, y: top + i * gap }))
}

// a pin leans against the way it moves, like something hanging on a string
export function leanOf(now, before) {
  if (!before) return 0
  return Math.max(-0.6, Math.min(0.6, (before.x - now.x) * 0.035))
}

// where the pins of the globe are on the screen right now: Map of memory id -> { x, y }.
// a pin behind the globe is hidden, so it has no size and is left out
export function pinsOnScreen(stage) {
  const pins = new Map()
  stage.querySelectorAll('.gn-spot').forEach((spot) => {
    const pin = spot.querySelector('.gn-pin')?.getBoundingClientRect()
    if (!pin?.width || !spot.memories) return
    spot.memories.forEach((m) => pins.set(m.id, { x: pin.left + 13, y: pin.top + 33 }))
  })
  return pins
}

// a frozen copy of the list, and where its cells are on the screen.
// the globe page uses it: there the pins fly back to their places (ThreadReturn)
export function takeListPicture(list) {
  if (!list || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null
  const height = window.innerHeight
  const nodes = [...list.querySelectorAll('.nl-item')]
    .map((item) => {
      const cell = item.querySelector('.nl-node').getBoundingClientRect()
      return { id: Number(item.dataset.memory), x: cell.left, y: cell.top }
    })
    // from what the user was looking at downwards. the ones below the screen come up along the thread
    .filter((n) => n.y > -200)
    .slice(0, MAX_PINS)
  if (nodes.length === 0 || nodes[0].y > height) return null

  const box = list.getBoundingClientRect()
  const picture = list.cloneNode(true)
  picture.classList.add('nl-list-ghost')
  Object.assign(picture.style, { position: 'absolute', left: box.left + 'px', top: box.top + 'px', width: box.width + 'px' })
  return { picture, nodes }
}

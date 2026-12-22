import { useEffect, useRef } from 'react'
import { bend, mix, random } from './nerve.js'

const FLY_AT = 260 // ms, first the pins turn into dots
const FLY_FOR = 800
const LAND_AT = 1260 // the cards start to grow here
const END_AT = 1700
const MAX_DOTS = 24

function ease(t) {
  return t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2
}
function part(time, from, length) {
  return Math.min(1, Math.max(0, (time - from) / length))
}

// the way from the globe to the list: pins become glowing dots, the red thread between them
// stretches like a synapse, and every dot flies to its own place on the nerve line.
// globe: { picture, pins } from AtlasGlobe.takePicture, nodes: same as in NerveLine
function SynapseFlight({ globe, nodes, listRef, onLand, onEnd }) {
  const layer = useRef()
  const canvas = useRef()
  // the list can move while we fly (scroll, fonts), so always aim at the newest places
  const nodesRef = useRef(nodes)
  useEffect(() => {
    nodesRef.current = nodes
  }, [nodes])

  useEffect(() => {
    const holder = layer.current
    holder.prepend(globe.picture)
    const c = canvas.current.getContext('2d')
    const scale = Math.min(window.devicePixelRatio || 1, 2)
    const w = window.innerWidth
    const h = window.innerHeight
    canvas.current.width = w * scale
    canvas.current.height = h * scale
    c.scale(scale, scale)

    // one glowing dot, painted once and copied for every memory
    const dot = document.createElement('canvas')
    dot.width = dot.height = 96
    const d = dot.getContext('2d')
    const shine = d.createRadialGradient(48, 48, 0, 48, 48, 48)
    shine.addColorStop(0, '#fffcf3')
    shine.addColorStop(0.14, '#fff3c4')
    shine.addColorStop(0.3, '#f6d56b88')
    shine.addColorStop(1, '#f6d56b00')
    d.fillStyle = shine
    d.fillRect(0, 0, 96, 96)

    // a memory on the back of the globe has no pin on the screen, it grows out of the one before it
    let from = globe.pins.values().next().value || { x: w / 2, y: h * 0.6 }
    const starts = nodesRef.current.slice(0, MAX_DOTS).map((n) => (from = globe.pins.get(n.id) || from))

    let frame = 0
    let last = 0
    let time = 0
    let landed = false

    function draw() {
      c.clearRect(0, 0, w, h)
      const box = listRef.current.getBoundingClientRect()
      const fade = 1 - part(time, LAND_AT + 100, END_AT - LAND_AT - 100)
      const go = ease(part(time, FLY_AT, FLY_FOR + 200))

      const dots = starts.map((start, i) => {
        const node = nodesRef.current[i]
        if (!node) return null
        const t = ease(part(time, FLY_AT + i * 14, FLY_FOR))
        const swing = Math.sin(t * Math.PI) * (random(i + 5) - 0.5) * 160
        return { x: mix(start.x, box.left + node.x, t) + swing, y: mix(start.y, box.top + node.y, t) }
      })

      // the thread: red like on the globe, then the color of the nerve
      c.lineWidth = mix(2.5, 2, go)
      c.strokeStyle = `rgb(${mix(220, 191, go)} ${mix(74, 216, go)} ${mix(60, 209, go)} / ${mix(0.9, 0.55, go)})`
      c.globalAlpha = fade * part(time, 60, 200)
      for (let i = 1; i < dots.length; i++) {
        const p = dots[i - 1]
        const q = dots[i]
        if (!p || !q) continue
        const lift = Math.min(90, Math.hypot(q.x - p.x, q.y - p.y) * 0.25)
        const [a, b] = bend(p, q)
        const ax = mix(mix(p.x, q.x, 0.3), a.x, go)
        const ay = mix(mix(p.y, q.y, 0.3) - lift, a.y, go)
        const bx = mix(mix(p.x, q.x, 0.7), b.x, go)
        const by = mix(mix(p.y, q.y, 0.7) - lift, b.y, go)
        c.beginPath()
        c.moveTo(p.x, p.y)
        c.bezierCurveTo(ax, ay, bx, by, q.x, q.y)
        c.stroke()

        // a spark runs along it
        const t = (time / 520 + random(i)) % 1
        const u = 1 - t
        const x = u ** 3 * p.x + 3 * u * u * t * ax + 3 * u * t * t * bx + t ** 3 * q.x
        const y = u ** 3 * p.y + 3 * u * u * t * ay + 3 * u * t * t * by + t ** 3 * q.y
        c.drawImage(dot, x - 11, y - 11, 22, 22)
      }
      const size = mix(20, 64, part(time, 0, 300)) * mix(1, 0.7, part(time, FLY_AT + FLY_FOR, 300))
      dots.forEach((p) => p && c.drawImage(dot, p.x - size / 2, p.y - size / 2, size, size))
      c.globalAlpha = 1
    }

    function step(now) {
      // count at most two frames at once, so a slow start does not skip the animation
      time += last ? Math.min(now - last, 34) : 0
      last = now
      draw()
      if (!landed && time >= LAND_AT) {
        landed = true
        onLand()
      }
      if (time >= END_AT) onEnd()
      else frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)

    return () => {
      cancelAnimationFrame(frame)
      globe.picture.remove()
    }
  }, [globe, listRef, onLand, onEnd])

  return (
    <div ref={layer} className="nl-flight" aria-hidden="true" inert>
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
    </div>
  )
}

export default SynapseFlight

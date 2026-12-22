import { useEffect, useRef } from 'react'
import { mix, random } from './nerve.js'
import { MAX_PINS, drawPin, drawThread, ease, fitCanvas, leanOf, paintPin, part, rowOnThread } from './thread.js'

const FLY_AT = 240 // ms, first the pins come off the globe
const FLY_FOR = 700
const ONE_BY_ONE = 12 // every pin leaves a bit after the one before it
const TIGHT_FOR = 380 // the thread is pulled tight and swings out
const SLIDE_FOR = 450 // the pins slide to their memories, the thread turns into the nerve line
const FADE_FOR = 300

// the way from the globe to the list: the pins come off the globe and line up on the red thread,
// the thread is pulled tight, then every pin slides to its own memory and the thread becomes the nerve line.
// globe: { picture, pins } from AtlasGlobe.takePicture, nodes: same as in NerveLine
function ThreadFlight({ globe, nodes, listRef, onLand, onEnd }) {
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
    const c = fitCanvas(canvas.current)
    const pin = paintPin()
    const w = window.innerWidth
    const h = window.innerHeight

    // a memory on the back of the globe has no pin on the screen, it comes out of the one before it
    let from = globe.pins.values().next().value || { x: w / 2, y: h * 0.6 }
    const starts = nodesRef.current.slice(0, MAX_PINS).map((n) => (from = globe.pins.get(n.id) || from))

    const tightAt = FLY_AT + FLY_FOR + starts.length * ONE_BY_ONE - 100
    const slideAt = tightAt + TIGHT_FOR - 140
    const endAt = slideAt + SLIDE_FOR + FADE_FOR

    let frame = 0
    let last = 0
    let time = 0
    let landed = false
    let before = []

    function draw() {
      c.clearRect(0, 0, w, h)
      const box = listRef.current.getBoundingClientRect()

      // where the cells of the list are on the screen now, and the row the pins wait in before that
      const cells = nodesRef.current.slice(0, starts.length).map((n) => ({ x: box.left + n.x, y: box.top + n.y }))
      if (cells.length === 0) return
      const row = rowOnThread(cells)
      const slide = ease(part(time, slideAt, SLIDE_FOR))

      const points = cells.map((cell, i) => {
        const t = ease(part(time, FLY_AT + i * ONE_BY_ONE, FLY_FOR))
        // not all on the same straight way
        const swing = Math.sin(t * Math.PI) * (random(i + 5) - 0.5) * 140
        const x = mix(starts[i].x, row[i].x, t) + swing
        const y = mix(starts[i].y, row[i].y, t)
        return { x: mix(x, cell.x, slide), y: mix(y, cell.y, slide) }
      })

      // loose while the pins travel. pulled tight it swings a few times, smaller every time
      const pull = (time - tightAt) / TIGHT_FOR
      const loose = mix(0.3, 1, part(time, FLY_AT, 350))
      const slack = pull < 0 ? loose : Math.exp(-5 * pull) * Math.cos(pull * 13)
      const nerve = slide

      // the pins are there from the first moment (the ones on the picture are hidden), the thread comes in
      const fade = 1 - part(time, endAt - FADE_FOR, FADE_FOR)
      c.globalAlpha = part(time, 40, 180) * fade
      drawThread(c, points, slack, nerve)
      c.globalAlpha = fade
      // a small jump when they come off the globe, and they become the cells of the nerve at the end
      const size = (1 + Math.sin(part(time, 0, FLY_AT) * Math.PI) * 0.3) * (1 - nerve)
      points.forEach((p, i) => drawPin(c, pin, p, size, leanOf(p, before[i])))
      c.globalAlpha = 1
      before = points
    }

    function step(now) {
      // count at most two frames at once, so a slow start does not skip the animation
      time += last ? Math.min(now - last, 34) : 0
      last = now
      draw()
      if (!landed && time >= slideAt + 120) {
        landed = true
        onLand()
      }
      if (time >= endAt) onEnd()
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

export default ThreadFlight

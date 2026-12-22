import { useEffect, useRef } from 'react'
import { mix, random } from './nerve.js'
import { drawPin, drawThread, ease, fitCanvas, leanOf, paintPin, part, pinsOnScreen, rowOnThread } from './thread.js'
import './memoryList.css'

const GATHER_FOR = 420 // ms, first the nerve turns back into the red thread and the pins come together on it
const LOOSE_AT = 260
const WAIT_MIN = 620 // the pins never leave before this
const WAIT_MAX = 3500 // the globe did not show its pins (slow server), give up
const FLY_FOR = 760
const ONE_BY_ONE = 12
const FADE_FOR = 260

// the way back from the list to the globe, ThreadFlight the other way around:
// the nerve line turns into the red thread, the pins line up on it, the thread goes loose
// and the pins are pushed back into their places on the globe.
// list: { picture, nodes } from takeListPicture in thread.js
function ThreadReturn({ list, onEnd }) {
  const layer = useRef()
  const canvas = useRef()

  useEffect(() => {
    const holder = layer.current
    const root = document.documentElement
    holder.prepend(list.picture)
    // the real pins stay hidden until ours arrive (memoryList.css)
    root.classList.add('nl-returning')
    const c = fitCanvas(canvas.current)
    const pin = paintPin()
    const w = window.innerWidth
    const h = window.innerHeight
    const nodes = list.nodes
    const row = rowOnThread(nodes)

    let frame = 0
    let last = 0
    let time = 0
    let flyAt = null // when the pins leave the list
    let endAt = WAIT_MAX + FADE_FOR
    let shown = false
    let before = []

    function showRealPins() {
      if (shown) return
      shown = true
      root.classList.remove('nl-returning')
      root.classList.add('nl-returned')
    }

    function draw() {
      c.clearRect(0, 0, w, h)
      const stage = document.querySelector('.globe-stage')
      const pins = stage ? pinsOnScreen(stage) : new Map()
      if (flyAt === null && time >= WAIT_MIN && pins.size > 0) {
        flyAt = time
        endAt = flyAt + FLY_FOR + nodes.length * ONE_BY_ONE + FADE_FOR
      }

      // a memory on the back of the globe has no pin there, it goes into the one before it.
      // the globe can still turn a little, so we aim at the newest places on every frame
      const gather = ease(part(time, 0, GATHER_FOR))
      let to = pins.values().next().value
      const points = nodes.map((node, i) => {
        const waiting = { x: mix(node.x, row[i].x, gather), y: mix(node.y, row[i].y, gather) }
        to = pins.get(node.id) || to
        if (flyAt === null || !to) return waiting
        const t = ease(part(time, flyAt + i * ONE_BY_ONE, FLY_FOR))
        const swing = Math.sin(t * Math.PI) * (random(i + 5) - 0.5) * 140
        return { x: mix(waiting.x, to.x, t) + swing, y: mix(waiting.y, to.y, t) }
      })

      const nerve = 1 - gather
      // it goes loose, and is a little tighter again when the pins are in the globe
      const arrived = flyAt === null ? 0 : part(time, endAt - FADE_FOR - 200, 200)
      const slack = ease(part(time, LOOSE_AT, 380)) * mix(1, 0.3, arrived)
      // a small push when a pin goes into the map
      const size = part(time, 0, 260) * (1 + Math.sin(arrived * Math.PI) * 0.3)

      c.globalAlpha = 1 - part(time, endAt - FADE_FOR, FADE_FOR)
      drawThread(c, points, slack, nerve)
      points.forEach((p, i) => drawPin(c, pin, p, size, leanOf(p, before[i])))
      c.globalAlpha = 1
      before = points
    }

    function step(now) {
      // count at most two frames at once, so a slow start does not skip the animation
      time += last ? Math.min(now - last, 34) : 0
      last = now
      draw()
      if (time >= endAt - FADE_FOR) showRealPins()
      if (time >= endAt) onEnd()
      else frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    // the notes grow out of their pins, after that the globe is like always
    const tidy = () => root.classList.remove('nl-returned')

    return () => {
      cancelAnimationFrame(frame)
      list.picture.remove()
      root.classList.remove('nl-returning')
      setTimeout(tidy, 500)
    }
  }, [list, onEnd])

  return (
    <div ref={layer} className="nl-flight nl-return" aria-hidden="true" inert>
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
    </div>
  )
}

export default ThreadReturn

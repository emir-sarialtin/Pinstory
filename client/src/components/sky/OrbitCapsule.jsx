import { useEffect, useRef, useState } from 'react'
import CapsuleShape from '../capsule/CapsuleShape.jsx'
import { capsuleKind, countdown, isReady } from '../capsule/capsuleText.js'
import '../capsule/capsule.css'
import './sky.css'

const DEG = Math.PI / 180
const SLOWEST = 2.2 // degrees per second, every capsule gets its own speed between these two
const FASTEST = 6
const HIDDEN_SPEED = 70 // under the edge of the screen, so we do not wait long for it
const LEAN = 14 // degrees, they lean a little into the direction they fly
const FALL_TIME = 1100 // ms, from the orbit down to the globe
const BURST_TIME = 800 // ms, the sparks before the envelope comes
const FIRST_FALL = 1800 // ms after the page opened, so the capsule is seen in orbit first
const FELL = 'capsules-fell' // sessionStorage: the capsules that already fell by themselves in this visit

function lessMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// a number between 0 and 1 that is always the same for the same capsule
function chance(id, salt) {
  const x = Math.sin(Number(id) * 12.9898 + salt * 78.233) * 43758.5453
  return x - Math.floor(x)
}

function alreadyFell() {
  try {
    return JSON.parse(sessionStorage.getItem(FELL)) || []
  } catch {
    return []
  }
}

// the closed time capsules as satellites of the globe. every capsule is one satellite with its own design
// and its own speed, all on the same circle a little outside the brass ring.
// a capsule whose time has come falls onto the globe and bursts, then its envelope opens (onOpen).
// centerX, centerY, globeRadius: where the globe is right now (px), orbitRadius: how far out they fly
function OrbitCapsule({ centerX, centerY, globeRadius, orbitRadius, width, height, capsules, onOpen }) {
  const spots = useRef(new Map()) // capsule id -> its element
  const angles = useRef(new Map()) // capsule id -> degrees: 0 = right of the globe, 90 = over the top, 180 = left
  const held = useRef(null) // the mouse is on this one: it waits, so it is easy to click
  const fall = useRef(null) // the capsule that is falling: { id, from, to, start }
  const [burst, setBurst] = useState(null) // where a capsule hit the globe: { id, x, y }
  const opened = useRef(onOpen)
  opened.current = onOpen
  const click = useRef(null) // what a click on a capsule does, it needs the numbers of the effect below

  // bigger on a big globe, never too small for a finger, and never so long that it touches the ring
  const room = orbitRadius - globeRadius
  const length = Math.min(Math.max(globeRadius * 0.1, 54), 84, Math.max(room * 2 - 14, 44))
  // with an "r" for the ones that are ready, so a capsule whose time comes while the page is open falls too
  const ids = capsules.map((c) => c.id + (isReady(c) ? 'r' : '')).join()

  useEffect(() => {
    const list = capsules
    // the part of the circle that is on the screen, in degrees from the right
    const sideways = Math.min(1, (width / 2 + length) / orbitRadius)
    const down = Math.max(-1, Math.min(1, (centerY - height - length) / orbitRadius))
    const edge = Math.max(Math.acos(sideways), Math.asin(down)) / DEG
    const calm = lessMotion()
    // the first capsule that is ready falls by itself, once per visit of the site.
    // it starts up on the left, so it is seen flying for a moment and comes down from the open sky
    const fell = alreadyFell()
    let auto = calm ? null : list.find((c) => isReady(c) && !fell.includes(c.id))
    const fallFrom = Math.min(180 - edge - 12, 124)
    if (auto && !angles.current.has(auto.id)) angles.current.set(auto.id, Math.max(fallFrom - 4, 90))

    list.forEach((c, i) => {
      // people who turned animations off get them standing next to each other over the globe
      if (calm) angles.current.set(c.id, 90 + (i - (list.length - 1) / 2) * Math.min(9, (180 - 2 * edge) / list.length))
      else if (!angles.current.has(c.id)) angles.current.set(c.id, edge + chance(c.id, 1) * (180 - 2 * edge))
    })

    function point(degrees) {
      return {
        x: centerX + orbitRadius * Math.cos(degrees * DEG),
        y: centerY - orbitRadius * Math.sin(degrees * DEG),
      }
    }
    function isHidden({ x, y }) {
      return x < -length || x > width + length || y > height + length
    }
    function draw(c, x, y, turn, size) {
      const spot = spots.current.get(c.id)
      if (!spot) return
      spot.style.transform = `translate(${x}px, ${y}px)`
      spot.firstChild.style.transform = `rotate(${turn}deg) scale(${size})`
    }
    // on the circle they stand with their feet to the globe
    function place(c) {
      const degrees = angles.current.get(c.id)
      const at = point(degrees)
      draw(c, at.x, at.y, 90 - degrees + LEAN, 1)
      return at
    }

    // the capsule leaves the circle and comes down on the part of the globe that we can see
    // byItself: nobody clicked it, it fell because its time has come
    function startFall(c, now, byItself = false) {
      const from = point(angles.current.get(c.id))
      const x = centerX + (from.x - centerX) * 0.5
      const y = centerY - globeRadius * 0.74 + (x - centerX) ** 2 / (2 * globeRadius)
      fall.current = { id: c.id, from, to: { x, y: Math.min(y, height - 70) }, start: now, byItself }
      spots.current.get(c.id)?.classList.add('is-falling')
    }
    // a capsule that is ready comes down first, the others show their countdown right away
    click.current = (c) => {
      if (fall.current) return
      if (isReady(c) && !calm) startFall(c, performance.now())
      else opened.current(c)
    }

    if (calm) {
      list.forEach(place)
      return
    }

    const mounted = performance.now()
    let frame = 0
    let last = mounted
    let timer = 0

    function step(now) {
      const seconds = Math.min(now - last, 100) / 1000
      last = now
      for (const c of list) {
        if (fall.current?.id === c.id) continue
        const hidden = isHidden(place(c))
        if (held.current === c.id) continue
        const speed = hidden ? HIDDEN_SPEED : SLOWEST + chance(c.id, 2) * (FASTEST - SLOWEST)
        // the angle gets smaller: up on the left, over the top, down on the right
        angles.current.set(c.id, (angles.current.get(c.id) - speed * seconds + 360) % 360)
        // wait until it is high over the globe and nothing else is open
        const degrees = angles.current.get(c.id)
        if (
          c === auto &&
          !fall.current &&
          now - mounted > FIRST_FALL &&
          degrees > 180 - fallFrom &&
          degrees < fallFrom &&
          !document.querySelector('dialog[open]')
        ) {
          auto = null
          sessionStorage.setItem(FELL, JSON.stringify([...fell, c.id]))
          startFall(c, now, true)
        }
      }

      const f = fall.current
      const falling = f && list.find((c) => c.id === f.id)
      if (falling && !f.landed) {
        const t = Math.min((now - f.start) / FALL_TIME, 1)
        // sideways at one speed, down faster and faster, like something that really falls
        const x = f.from.x + (f.to.x - f.from.x) * t
        const y = f.from.y + (f.to.y - f.from.y) * t * t
        draw(falling, x, y, 90 - angles.current.get(f.id) + LEAN + t * 300, 1 - t * 0.5)
        if (t === 1) {
          f.landed = true
          setBurst({ id: f.id, ...f.to })
          timer = setTimeout(() => {
            fall.current = null
            setBurst(null)
            spots.current.get(falling.id)?.classList.remove('is-falling')
            // the user opened something else while it fell by itself: it goes back to the circle and waits for a click
            if (f.byItself && document.querySelector('dialog[open]')) return
            opened.current(falling)
          }, BURST_TIME)
        }
      }
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(timer)
      // the globe was moved while it fell: it goes back to the circle
      if (fall.current) spots.current.get(fall.current.id)?.classList.remove('is-falling')
      fall.current = null
      setBurst(null)
    }
    // ids instead of capsules: the list is a new array on every render, only a new, removed or newly ready capsule matters
  }, [centerX, centerY, globeRadius, orbitRadius, width, height, length, ids])

  return (
    <>
      {capsules.map((c) => {
        const ready = isReady(c)
        const text = countdown(c)
        return (
          <div
            key={c.id}
            ref={(el) => {
              if (el) spots.current.set(c.id, el)
              else spots.current.delete(c.id)
            }}
            className={'ob-spot' + (ready ? ' is-ready' : '') + (burst?.id === c.id ? ' is-gone' : '')}
          >
            <button
              type="button"
              onClick={() => click.current?.(c)}
              className="ob-capsule"
              style={{ width: length * 0.56, height: length }}
              aria-label={'Zaman kapsülü, ' + text}
              onPointerEnter={() => (held.current = c.id)}
              onPointerLeave={() => (held.current = null)}
              onFocus={() => (held.current = c.id)}
              onBlur={() => (held.current = null)}
            >
              <CapsuleShape kind={capsuleKind(c)} className="ob-drawing" />
            </button>
            <span className={'ob-note' + (ready ? ' ob-note-ready' : '')} style={{ top: length * 0.5 + 8 }}>
              {text}
            </span>
          </div>
        )
      })}
      {burst && (
        <div className="ob-burst" style={{ left: burst.x, top: burst.y }} aria-hidden="true">
          {Array.from({ length: 14 }, (_, i) => (
            <span key={i} style={{ '--turn': i * (360 / 14) + 'deg', '--far': 90 + (i % 3) * 40 + 'px' }} />
          ))}
        </div>
      )}
    </>
  )
}

export default OrbitCapsule

import { useEffect, useRef } from 'react'
import { isReady } from '../capsule/capsuleText.js'
import './sky.css'

const DEG = Math.PI / 180
// the orbit is a circle around the globe that is turned a bit away from us:
// on the left it goes behind the globe, on the right it comes in front of it
const TURN_COS = 0.8
const TURN_SIN = 0.6
const SLOW = 3.5 // degrees per second while we can see the capsule
const FAST = 70 // behind the globe or outside the screen, so we do not wait long for it
const START = 128 // just out from behind the globe, on the way up
const REST = 76 // where it stays for people who turned animations off

function lessMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// the small copy of the glass capsule of the profile page: brass, with a window in the middle
function CapsuleDrawing({ letters }) {
  return (
    <svg viewBox="0 0 48 92" className="ob-drawing" aria-hidden="true">
      <defs>
        <linearGradient id="ob-brass" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#7d6129" />
          <stop offset="0.22" stopColor="#e6cc86" />
          <stop offset="0.5" stopColor="#c9a65a" />
          <stop offset="0.85" stopColor="#8f7132" />
          <stop offset="1" stopColor="#6b5222" />
        </linearGradient>
        <linearGradient id="ob-cap" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#5f4a1f" />
          <stop offset="0.25" stopColor="#cfb36c" />
          <stop offset="0.55" stopColor="#a98a44" />
          <stop offset="1" stopColor="#57431b" />
        </linearGradient>
        <radialGradient id="ob-glow" cx="0.5" cy="0.6" r="0.6">
          <stop offset="0" stopColor="#fff1b8" />
          <stop offset="1" stopColor="#e9a93a" />
        </radialGradient>
        <clipPath id="ob-window">
          <rect x="13" y="29" width="22" height="36" rx="11" />
        </clipPath>
      </defs>
      {/* the ring on top, then the cylinder with its two round ends */}
      <path d="M19 7a5 5 0 0 1 10 0" fill="none" stroke="#6b5222" strokeWidth="2.4" strokeLinecap="round" />
      <rect x="8" y="6" width="32" height="82" rx="16" fill="url(#ob-brass)" />
      <path d="M8 22a16 16 0 0 1 32 0v2H8z" fill="url(#ob-cap)" />
      <path d="M8 72a16 16 0 0 0 32 0v-2H8z" fill="url(#ob-cap)" />
      <rect x="7" y="22" width="34" height="3.4" rx="1" fill="#6b5222" />
      <rect x="7" y="68.6" width="34" height="3.4" rx="1" fill="#6b5222" />
      {/* behind the glass */}
      <rect x="13" y="29" width="22" height="36" rx="11" fill="#17343a" />
      <rect className="ob-glow" x="13" y="29" width="22" height="36" rx="11" fill="url(#ob-glow)" />
      <g clipPath="url(#ob-window)">
        {letters > 1 && (
          <g transform="translate(25 46) rotate(16)">
            <rect x="-8" y="-5" width="16" height="10" rx="0.8" fill="#fbf3df" stroke="#b79c62" strokeWidth="0.7" />
            <circle cy="1" r="2" fill="#c2352b" />
          </g>
        )}
        <g transform="translate(23.5 57) rotate(-12)">
          <rect x="-8" y="-5" width="16" height="10" rx="0.8" fill="#fbf3df" stroke="#b79c62" strokeWidth="0.7" />
          <path d="M-8-5 0 1l8-6" fill="none" stroke="#b79c62" strokeWidth="0.7" />
          <circle cy="1" r="2" fill="#c2352b" />
        </g>
        <path d="M17 29h5l-5 36h-5z" fill="#fff" opacity="0.22" />
      </g>
      <rect x="13" y="29" width="22" height="36" rx="11" fill="none" stroke="#5f4a1f" strokeWidth="2" />
      <rect x="13" y="29" width="22" height="36" rx="11" fill="none" stroke="#e6cc86" strokeWidth="0.6" />
    </svg>
  )
}

// the time capsule as a satellite of the globe. all closed capsules are in it, a click opens them.
// centerX, centerY, globeRadius: where the globe is right now (px), orbitRadius: how far out the capsule flies
function OrbitCapsule({ centerX, centerY, globeRadius, orbitRadius, width, height, capsules, onOpen }) {
  const spot = useRef()
  const body = useRef()
  const angle = useRef(START) // degrees: 0 = right of the globe, 90 = over the top, 180 = left
  const held = useRef(false) // the mouse is on it: it waits, so it is easy to click

  const ready = capsules.some(isReady)
  // bigger on a big globe, but never too small for a finger
  const length = Math.min(Math.max(globeRadius * 0.1, 58), 90)

  useEffect(() => {
    let frame = 0
    let last = performance.now()

    // put the capsule where this angle is. returns true if nobody can see it there
    function place(degrees) {
      const cos = Math.cos(degrees * DEG)
      const sin = Math.sin(degrees * DEG)
      const x = centerX + orbitRadius * cos * TURN_COS
      const y = centerY - orbitRadius * sin
      const depth = cos * TURN_SIN // above 0 = on our side of the globe
      const fromCenter = Math.hypot(x - centerX, y - centerY)
      // on the far side and already touching the globe. up in the open sky it can still be clicked
      const behind = depth < 0 && fromCenter < globeRadius + length * 0.3
      // it flies nose first: the drawing stands upright, so add a quarter turn to its direction
      const heading = Math.atan2(orbitRadius * cos, orbitRadius * sin * TURN_COS) / DEG + 90
      spot.current.style.transform = `translate(${x}px, ${y}px)`
      // under the globe when it is behind it. the globe is drawn over everything below zero
      spot.current.style.zIndex = behind ? -1 : 'auto'
      spot.current.classList.toggle('is-behind', behind)
      body.current.style.transform = `rotate(${heading}deg) scale(${1 + depth * 0.25})`

      const covered = behind && fromCenter < globeRadius - length
      const outside = x < -length || x > width + length || y > height + length
      return covered || outside
    }

    if (lessMotion()) {
      place(REST)
      return
    }
    function step(now) {
      if (!spot.current) return // the capsule was taken away between two frames
      const seconds = Math.min(now - last, 100) / 1000
      last = now
      const hidden = place(angle.current)
      // the angle gets smaller: up on the left, over the top, down on the right
      if (!held.current) angle.current = (angle.current - (hidden ? FAST : SLOW) * seconds + 360) % 360
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [centerX, centerY, globeRadius, orbitRadius, width, height, length])

  const count = capsules.length
  const label = count === 1 ? 'Zaman kapsülü' : count + ' zaman kapsülü'

  return (
    <div ref={spot} className={'ob-spot' + (ready ? ' is-ready' : '')}>
      <button
        ref={body}
        type="button"
        className="ob-capsule"
        style={{ width: length * 0.62, height: length }}
        aria-label={ready ? label + ', açılmaya hazır' : label}
        onClick={onOpen}
        onPointerEnter={() => (held.current = true)}
        onPointerLeave={() => (held.current = false)}
        onFocus={() => (held.current = true)}
        onBlur={() => (held.current = false)}
      >
        <CapsuleDrawing letters={count} />
      </button>
      <span className={'ob-note' + (ready ? ' ob-note-ready' : '')} style={{ top: length * 0.5 + 6 }}>
        {ready ? 'Açılmaya hazır kapsülün var' : label}
      </span>
    </div>
  )
}

export default OrbitCapsule

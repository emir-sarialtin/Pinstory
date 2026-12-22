import { useEffect, useMemo, useRef } from 'react'
import { branchPath, hairPath, random, trunkPath, trunkX } from './nerve.js'

const TAIL = 220 // px of bright line behind the light

function lessMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// the nerve behind the cards, and the light that runs along it while scrolling.
// nodes: [{ id, el, x, y, edge }], one for every memory from top to bottom.
// years: [{ x, y }], the line also goes through the year titles.
// the light wakes the cards it reaches. that happens on every frame,
// so it writes data-awake on the elements itself instead of using state.
// onRest(id): the light stopped, id is the last memory it reached
function NerveLine({ nodes, years, width, height, running, onRest }) {
  const svg = useRef()
  const light = useRef()
  const glow = useRef()
  const y = useRef(0)

  // the line starts under the page title and ends a bit after the last memory
  const points = useMemo(() => {
    const stops = [...years, ...nodes].sort((a, b) => a.y - b.y)
    const { x } = years[0]
    return [{ x, y: 0 }, ...stops, { x, y: height }]
  }, [nodes, years, height])
  const trunk = useMemo(() => trunkPath(points), [points])

  useEffect(() => {
    if (!running) return
    const start = nodes[0].y + 24 // the newest memory is always awake
    const end = nodes[nodes.length - 1].y + 40
    let frame = 0
    let last = 0

    function draw() {
      const at = y.current
      light.current.setAttribute('transform', `translate(${trunkX(points, at)} ${at})`)
      glow.current.setAttribute('y1', at - TAIL)
      glow.current.setAttribute('y2', at)
      nodes.forEach((n) => {
        const awake = n.y <= at + 4 ? 'yes' : 'no'
        if (n.el.dataset.awake !== awake) n.el.dataset.awake = awake
      })
    }

    // further down the page the light also gets lower on the screen, so it reaches the last memory
    function goal() {
      const top = svg.current.getBoundingClientRect().top
      const room = document.documentElement.scrollHeight - window.innerHeight
      const part = room > 8 ? Math.min(1, window.scrollY / room) : 1
      return Math.max(start, Math.min(end, window.innerHeight * (0.58 + 0.42 * part) - top))
    }

    function step(now) {
      const time = Math.min(now - last, 50)
      last = now
      const left = goal() - y.current
      y.current += left * (1 - Math.exp(-time / 260))
      if (Math.abs(left) < 0.5) {
        frame = 0
        const reached = nodes.filter((n) => n.y <= y.current + 4)
        onRest(reached[reached.length - 1]?.id ?? null)
      } else {
        frame = requestAnimationFrame(step)
      }
      draw()
    }

    function wake() {
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(step)
    }

    if (lessMotion()) {
      // no travelling light, everything is awake
      y.current = end
      draw()
      return
    }
    draw()
    wake()
    window.addEventListener('scroll', wake, { passive: true })
    window.addEventListener('resize', wake)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', wake)
      window.removeEventListener('resize', wake)
    }
  }, [nodes, points, running, onRest])

  return (
    <svg ref={svg} className="nl-nerve" width={width} height={height} aria-hidden="true">
      <defs>
        <linearGradient id="nl-lit" ref={glow} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="-1" y2="0">
          <stop offset="0" stopColor="#f6d56b" stopOpacity="0.55" />
          <stop offset="0.99" stopColor="#fff3c4" />
          <stop offset="1" stopColor="#f6d56b" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="nl-glow">
          <stop offset="0" stopColor="#fff3c4" stopOpacity="0.9" />
          <stop offset="0.3" stopColor="#f6d56b" stopOpacity="0.45" />
          <stop offset="1" stopColor="#f6d56b" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d={trunk} className="nl-trunk" />
      <path d={trunk} className="nl-trunk-lit" stroke="url(#nl-lit)" />
      {nodes.map((n) => (
        <g key={n.id} className="nl-cell">
          <path d={branchPath(n)} className="nl-branch" />
          <path d={hairPath(n, Number(n.id) || 1)} className="nl-hair" />
          <circle cx={n.x} cy={n.y} r={5 + random(Number(n.id) || 1) * 2} />
          <circle cx={n.edge} cy={n.y + 12} r="3.5" />
        </g>
      ))}
      <g ref={light} className="nl-light">
        <circle r="34" fill="url(#nl-glow)" />
        <circle r="5" fill="#fffcf3" />
      </g>
    </svg>
  )
}

export default NerveLine

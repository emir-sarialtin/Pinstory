import { random } from './nerve.js'

// thin synapses from one memory to the ones that share something with it.
// links: Map from linksOf(), it is drawn over the cards but can not be clicked
function MemoryLinks({ from, links, nodes, width, height }) {
  const start = nodes.find((n) => n.id === from)
  if (!start) return null

  return (
    <svg className="nl-links" width={width} height={height} aria-hidden="true">
      {nodes
        .filter((n) => links.has(n.id))
        .map((end) => {
          const dy = end.y - start.y
          const side = random(Number(end.id) + 3) < 0.5 ? -1 : 1
          const out = side * (24 + Math.min(46, Math.abs(dy) * 0.05)) * (width < 700 ? 0.4 : 1) // less room on phones
          const path = `M${start.x} ${start.y}C${start.x + out} ${start.y + dy * 0.3} ${end.x + out} ${end.y - dy * 0.3} ${end.x} ${end.y}`
          return (
            <g key={from + '-' + end.id} className={'nl-link nl-' + links.get(end.id).kind}>
              <path d={path} pathLength="1" className="nl-link-line" />
              <path d={path} pathLength="1" className="nl-link-spark" />
              <circle cx={end.x} cy={end.y} r="7" />
            </g>
          )
        })}
      <circle cx={start.x} cy={start.y} r="9" className="nl-link-start" />
    </svg>
  )
}

export default MemoryLinks

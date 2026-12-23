import { useMemo } from 'react'
import { restingGlobe } from '../globe/globeMath.js'
import { backgroundStars, figuresFor, memoryStars } from './skyData.js'
import './sky.css'

// a four pointed star, 12 px wide, drawn around 0,0
const STAR = 'M0-6 1.3-1.3 6 0 1.3 1.3 0 6-1.3 1.3-6 0-1.3-1.3z'

const DRIFT = [5, 9] // px in a second, the far layer and the closer one

// one layer of small stars that slides to the left for ever.
// the stars are drawn twice next to each other: when the first copy has left the screen
// the animation starts again and nobody sees the jump
function DriftLayer({ stars, width, height, speed }) {
  return (
    <svg
      className="sky-drift"
      width={width * 2}
      height={height}
      style={{ animationDuration: width / speed + 's' }}
      aria-hidden="true"
    >
      {[0, width].map((shift) =>
        stars.map((s, i) => (
          <circle
            key={shift + '-' + i}
            className={s.blinks ? 'sky-small sky-blink' : 'sky-small'}
            cx={s.x + shift}
            cy={s.y}
            r={s.size}
            style={{ animationDelay: s.wait + 's' }}
          />
        )),
      )}
    </svg>
  )
}

// the old sky atlas behind the globe: pale figures, small stars that drift to the left
// (so the globe seems to travel through space), and one bright star for every memory.
// the globe is drawn over it, so zooming in hides the sky.
// width, height: the same box as the globe. the question is not here, see SkyQuestion.jsx
function NightSky({ width, height, memories }) {
  const sky = useMemo(() => ({ ...restingGlobe(width, height), width, height }), [width, height])
  const far = useMemo(() => backgroundStars(sky, 0), [sky])
  const near = useMemo(() => backgroundStars(sky, 1), [sky])
  const figures = useMemo(() => figuresFor(sky), [sky])
  const stars = useMemo(() => memoryStars(memories, sky), [memories, sky])
  return (
    <div className="sky">
      <DriftLayer stars={far} width={width} height={height} speed={DRIFT[0]} />
      <DriftLayer stars={near} width={width} height={height} speed={DRIFT[1]} />
      <svg className="sky-fixed" width={width} height={height} aria-hidden="true">
        <defs>
          <radialGradient id="sky-halo">
            <stop offset="0" stopColor="#f6d56b" stopOpacity="0.55" />
            <stop offset="1" stopColor="#f6d56b" stopOpacity="0" />
          </radialGradient>
        </defs>

        {figures.map((f) => (
          <g key={f.key} className="sky-figure">
            {f.lines.map(([a, b], i) => (
              <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
            ))}
            {f.stars.map((s, i) => (
              <circle key={i} cx={s.x} cy={s.y} r="2.2" />
            ))}
            <text x={f.nameX} y={f.nameY}>
              {f.name}
            </text>
          </g>
        ))}

        {stars.map((s) => (
          <g key={s.id} transform={`translate(${s.x} ${s.y}) scale(${s.size})`}>
            {/* lights up once, then keeps blinking slowly */}
            <g className="sky-star" style={{ animationDelay: s.wait + 's, ' + (s.wait + 1) + 's', animationDuration: '1s, ' + s.blink + 's' }}>
              <circle r="11" fill="url(#sky-halo)" />
              <path d={STAR} />
            </g>
          </g>
        ))}
      </svg>

    </div>
  )
}

export default NightSky

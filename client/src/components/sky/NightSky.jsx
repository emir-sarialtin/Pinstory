import { useMemo, useState } from 'react'
import { restingGlobe } from '../globe/globeMath.js'
import { backgroundStars, figuresFor, memoryStars, questionFor } from './skyData.js'
import './sky.css'

// a four pointed star, 12 px wide, drawn around 0,0
const STAR = 'M0-6 1.3-1.3 6 0 1.3 1.3 0 6-1.3 1.3-6 0-1.3-1.3z'

// the old sky atlas behind the globe: pale figures, small stars,
// and one bright star for every memory. the globe is drawn over it, so zooming in hides the sky.
// width, height: the same box as the globe. name: first name for the question, question: false hides it
function NightSky({ width, height, memories, name, question = true }) {
  // start with a different question on every visit
  const [turn, setTurn] = useState(() => Math.floor(Math.random() * 100))

  const sky = useMemo(() => ({ ...restingGlobe(width, height), width, height }), [width, height])
  const small = useMemo(() => backgroundStars(sky), [sky])
  const figures = useMemo(() => figuresFor(sky), [sky])
  const stars = useMemo(() => memoryStars(memories, sky), [memories, sky])
  // on a very low screen there is no room for a sentence
  const hasText = question && sky.skyHeight > 105

  return (
    <div className="sky">
      <svg width={width} height={height} aria-hidden="true">
        <defs>
          <radialGradient id="sky-halo">
            <stop offset="0" stopColor="#f6d56b" stopOpacity="0.55" />
            <stop offset="1" stopColor="#f6d56b" stopOpacity="0" />
          </radialGradient>
        </defs>

        {small.map((s, i) => (
          <circle
            key={i}
            className={s.blinks ? 'sky-small sky-blink' : 'sky-small'}
            cx={s.x}
            cy={s.y}
            r={s.size}
            style={{ animationDelay: s.wait + 's' }}
          />
        ))}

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

      {hasText && (
        // the key starts the fade again for the next question
        <p key={turn} className="sky-question" style={{ top: sky.textY }} onAnimationEnd={() => setTurn(turn + 1)}>
          {questionFor(turn, name)}
        </p>
      )}
    </div>
  )
}

export default NightSky

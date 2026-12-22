import { useState } from 'react'
import { Tack } from '../layout/Logo.jsx'

const SEA = '#2c6a70'
const INK = '#20323a'
const RED = '#c2352b'

// a small pushpin inside a drawing
function SmallTack({ x, y }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 6v12" stroke="#4b5a5f" strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="0" cy="0" rx="9" ry="6" fill={RED} />
      <ellipse cx="-2.5" cy="-2" rx="3.5" ry="1.8" fill="#ec8a7c" />
    </g>
  )
}

// where the runaway pin can sit on the 404 drawing (percent of the drawing)
const SPOTS = [
  [52, 30],
  [14, 18],
  [78, 12],
  [30, 62],
  [88, 40],
  [8, 50],
]

// 404: an empty piece of sea, the route ends in a question mark and a sea monster looks at us.
// the pin runs away when you try to catch it
function LostPin() {
  const [tries, setTries] = useState(0)
  const [left, top] = SPOTS[tries % SPOTS.length]

  let said = ''
  if (tries >= 3) said = 'İnatçı bir iğne bu.'
  if (tries >= 7) said = 'Boşuna uğraşma, bu iğne haritadan kaçmış.'
  if (tries >= 12) said = 'Tamam, sen kazandın. Ama iğne yine de bizde.'

  return (
    <div className="er-drawing">
      <svg viewBox="0 0 240 150" aria-hidden="true">
        <rect x="3" y="3" width="234" height="144" rx="6" fill="#bfd8d1" />
        <g stroke={SEA} strokeOpacity="0.22" fill="none">
          <path d="M3 50h234M3 100h234M60 3v144M120 3v144M180 3v144" />
        </g>
        <path d="M16 126C52 112 64 66 112 72" stroke={RED} strokeWidth="2.5" strokeDasharray="3 8" strokeLinecap="round" fill="none" />
        <text x="122" y="84" fontSize="30" fill={INK} style={{ fontFamily: 'var(--font-display)' }}>
          ?
        </text>
        <g className="er-monster">
          <g stroke={SEA} strokeWidth="10" strokeLinecap="round" fill="none">
            <path d="M138 128q11-26 22 0" />
            <path d="M166 128q9-20 18 0" />
            <path d="M192 128c0-24 6-38 20-38" />
          </g>
          <ellipse cx="215" cy="90" rx="10" ry="8" fill={SEA} />
          <circle cx="217" cy="87" r="3" fill="#fffcf3" />
          <circle cx="218" cy="87" r="1.4" fill={INK} />
          <path d="M224 92l6 2-6 2" stroke={RED} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
        <g stroke="#fffcf3" strokeWidth="2.5" strokeLinecap="round" fill="none">
          <path d="M126 132q6-5 12 0t12 0M176 134q6-5 12 0t12 0t12 0M40 138q6-5 12 0t12 0" />
        </g>
      </svg>
      <button
        type="button"
        className="er-runaway"
        style={{ left: left + '%', top: top + '%' }}
        aria-label="Kaçak iğne, yakalamayı dene"
        // the mouse only has to come close, a finger has to tap
        onPointerEnter={(e) => e.pointerType === 'mouse' && setTries(tries + 1)}
        onClick={() => setTries(tries + 1)}
      >
        <Tack className="h-9 w-7" />
      </button>
      <p className="er-said" aria-live="polite">
        {said}
      </p>
    </div>
  )
}

// server: the globe fell asleep
function SleepingGlobe() {
  return (
    <div className="er-drawing">
      <svg viewBox="0 0 240 150" aria-hidden="true">
        <path d="M78 132h84" stroke="#c9a65a" strokeWidth="6" strokeLinecap="round" />
        <path d="M120 118v14" stroke="#c9a65a" strokeWidth="6" />
        <g className="er-breath">
          <circle cx="120" cy="72" r="48" fill="#bfd8d1" stroke={SEA} strokeWidth="3" />
          <g fill="#f1ead6" stroke={SEA} strokeOpacity="0.5">
            <path d="M84 48c10-8 22-4 24 4s-8 10-14 16-16-2-18-8 2-8 8-12z" />
            <path d="M138 84c8-4 18 0 20 8s-6 14-14 14-14-16-6-22z" />
            <path d="M146 36c6 0 12 4 14 10l-10 4z" />
          </g>
          <g stroke={INK} strokeWidth="2.5" strokeLinecap="round" fill="none">
            <path d="M98 74q7 6 14 0M128 74q7 6 14 0" />
            <path d="M114 90q6 4 12 0" />
          </g>
        </g>
        <g fill={SEA} style={{ fontFamily: 'var(--font-hand)', fontWeight: 700 }}>
          <text className="er-z" x="172" y="44" fontSize="16">
            z
          </text>
          <text className="er-z er-z2" x="186" y="30" fontSize="21">
            z
          </text>
          <text className="er-z er-z3" x="202" y="16" fontSize="27">
            z
          </text>
        </g>
      </svg>
    </div>
  )
}

// no internet: the red thread between two pins is cut
function CutThread() {
  return (
    <div className="er-drawing">
      <svg viewBox="0 0 240 150" aria-hidden="true">
        <g stroke={RED} strokeWidth="3" strokeLinecap="round" fill="none">
          <g className="er-swing" style={{ transformOrigin: '44px 34px' }}>
            <path d="M44 34C50 86 78 108 104 92" />
            <path d="M104 92l7-7M104 92l9 0M104 92l6 6" strokeWidth="1.8" />
          </g>
          <g className="er-swing er-swing2" style={{ transformOrigin: '196px 34px' }}>
            <path d="M196 34C192 92 164 116 138 100" />
            <path d="M138 100l-7-6M138 100l-9 1M138 100l-5 7" strokeWidth="1.8" />
          </g>
        </g>
        <g stroke={INK} strokeWidth="2" strokeLinecap="round">
          <path d="M121 70v-12M112 76l-9-8M130 76l9-8" />
        </g>
        <SmallTack x={44} y={28} />
        <SmallTack x={196} y={28} />
      </svg>
    </div>
  )
}

// no permission: an envelope with a wax seal
function SealedEnvelope() {
  return (
    <div className="er-drawing">
      <svg viewBox="0 0 240 150" aria-hidden="true">
        <g transform="rotate(-4 120 78)">
          <rect x="42" y="28" width="156" height="100" rx="5" fill="#f1ead6" stroke="#7f7a62" strokeWidth="2.5" />
          <path d="M42 34l78 52 78-52M42 124l58-48M198 124l-58-48" stroke="#7f7a62" strokeWidth="2.5" fill="none" strokeLinejoin="round" />
          <g className="er-seal" style={{ transformOrigin: '120px 86px' }}>
            <path
              d="M120 64c5 0 7 4 12 5s9 5 8 10 3 8 1 13-7 5-10 9-7 6-12 5-8 1-12-3-8-4-9-9-3-9-1-13 2-8 6-11 8-1 12-4 3-2 5-2z"
              fill={RED}
            />
            <circle cx="120" cy="84" r="12" fill="#a32a22" />
            <circle cx="120" cy="81" r="3.6" fill="#f1ead6" />
            <path d="M118 82h4l1.6 9h-7.2z" fill="#f1ead6" />
          </g>
        </g>
      </svg>
    </div>
  )
}

// crash: the ink bottle fell over
function InkSpill() {
  return (
    <div className="er-drawing">
      <svg viewBox="0 0 240 150" aria-hidden="true">
        <g stroke={SEA} strokeOpacity="0.25" strokeWidth="2">
          <path d="M20 40h200M20 66h200M20 92h200" />
        </g>
        <path
          className="er-ink"
          d="M96 104c18-12 34 2 54-4s40-2 52 10 8 26-14 28-38-6-58-2-46 4-54-8 6-16 20-24z"
          fill={INK}
        />
        <circle className="er-drop" cx="214" cy="96" r="4" fill={INK} />
        <circle className="er-drop er-drop2" cx="196" cy="84" r="2.6" fill={INK} />
        <g transform="rotate(-78 70 96)">
          <rect x="48" y="66" width="44" height="50" rx="7" fill="#bfd8d1" stroke={SEA} strokeWidth="3" />
          <rect x="60" y="50" width="20" height="18" fill="#bfd8d1" stroke={SEA} strokeWidth="3" />
          <rect x="54" y="80" width="32" height="20" rx="2" fill="#fffcf3" stroke={SEA} strokeWidth="1.5" />
        </g>
      </svg>
    </div>
  )
}

const DRAWINGS = {
  notFound: LostPin,
  server: SleepingGlobe,
  offline: CutThread,
  forbidden: SealedEnvelope,
  crash: InkSpill,
}

// the little picture on top of an error note
function ErrorDrawing({ kind }) {
  const Drawing = DRAWINGS[kind]
  return <Drawing />
}

export default ErrorDrawing

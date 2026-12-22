import { isReady } from '../capsule/capsuleText.js'

// where the letters lie behind the glass: [x, y, turn]. the first ones are at the bottom
const SPOTS = [
  [79, 197, -12],
  [84, 174, 14],
  [76, 152, -8],
  [85, 131, 20],
  [78, 112, -22],
]

// one small sealed letter
function Letter({ x, y, turn }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(1.3)`}>
      <rect x="-19" y="-12" width="38" height="24" rx="1.5" fill="#fbf3df" stroke="#b79c62" strokeWidth="1" />
      <path d="M-19-12 0 3l19-15" fill="none" stroke="#b79c62" strokeWidth="1" />
      <circle cy="3" r="4.5" fill="#c2352b" />
    </g>
  )
}

// the time capsule on the profile: a brass cylinder with a glass window in the middle.
// capsules: the closed ones, soonest first. empty glass when there is none,
// letters behind the glass when there are some, and it shakes when one can be opened
function GlassCapsule({ capsules, onOpen }) {
  const count = capsules.length
  const ready = capsules.filter(isReady).length
  const text =
    count === 0
      ? 'Kapsülün boş'
      : ready > 0
        ? ready === 1
          ? 'Bir mektubun açılmaya hazır'
          : ready + ' mektubun açılmaya hazır'
        : count + ' mühürlü mektup'

  const drawing = (
    <svg viewBox="0 0 160 300" className="pf-capsule-svg" aria-hidden="true">
      <defs>
        {/* light from the left makes the flat shape look round */}
        <linearGradient id="pf-brass" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#7d6129" />
          <stop offset="0.22" stopColor="#e6cc86" />
          <stop offset="0.5" stopColor="#c9a65a" />
          <stop offset="0.85" stopColor="#8f7132" />
          <stop offset="1" stopColor="#6b5222" />
        </linearGradient>
        <linearGradient id="pf-cap" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#5f4a1f" />
          <stop offset="0.25" stopColor="#cfb36c" />
          <stop offset="0.55" stopColor="#a98a44" />
          <stop offset="1" stopColor="#57431b" />
        </linearGradient>
        <radialGradient id="pf-glow" cx="0.5" cy="0.6" r="0.6">
          <stop offset="0" stopColor="#fff1b8" />
          <stop offset="1" stopColor="#e9a93a" />
        </radialGradient>
        <clipPath id="pf-window">
          <rect x="44" y="90" width="72" height="128" rx="36" />
        </clipPath>
      </defs>

      <ellipse cx="80" cy="289" rx="50" ry="7" fill="#20323a" opacity="0.18" />

      {/* the cylinder with its two round ends */}
      <rect x="32" y="22" width="96" height="262" rx="46" fill="url(#pf-brass)" />
      <path d="M32 68a48 46 0 0 1 96 0v6H32z" fill="url(#pf-cap)" />
      <path d="M32 238a48 46 0 0 0 96 0v-6H32z" fill="url(#pf-cap)" />
      <rect x="30" y="70" width="100" height="9" rx="2" fill="#6b5222" />
      <rect x="30" y="229" width="100" height="9" rx="2" fill="#6b5222" />
      {[42, 61, 80, 99, 118].map((x) => (
        <g key={x} fill="#e6cc86">
          <circle cx={x} cy="74.5" r="1.8" />
          <circle cx={x} cy="233.5" r="1.8" />
        </g>
      ))}
      {/* the ring it is pulled out of the ground with */}
      <path d="M68 23a12 12 0 0 1 24 0" fill="none" stroke="#6b5222" strokeWidth="5" strokeLinecap="round" />

      {/* behind the glass */}
      <rect x="44" y="90" width="72" height="128" rx="36" fill="#17343a" />
      <rect className="pf-capsule-glow" x="44" y="90" width="72" height="128" rx="36" fill="url(#pf-glow)" />
      <g clipPath="url(#pf-window)" className="pf-capsule-letters">
        {SPOTS.slice(0, count).map(([x, y, turn]) => (
          <Letter key={y} x={x} y={y} turn={turn} />
        ))}
      </g>
      {/* the glass itself: a light stripe and a brass frame */}
      <g clipPath="url(#pf-window)">
        <path d="M56 90h14l-14 128H42z" fill="#fff" opacity="0.2" />
        <path d="M96 90h6l-14 128h-6z" fill="#fff" opacity="0.12" />
      </g>
      <rect x="44" y="90" width="72" height="128" rx="36" fill="none" stroke="#5f4a1f" strokeWidth="5" />
      <rect x="44" y="90" width="72" height="128" rx="36" fill="none" stroke="#e6cc86" strokeWidth="1.2" />
    </svg>
  )

  const state = count === 0 ? ' is-empty' : ready > 0 ? ' is-ready' : ''

  return (
    <section className={'pf-capsule' + state} aria-label="Zaman kapsülü">
      {count > 0 ? (
        <button type="button" className="pf-capsule-button" onClick={onOpen}>
          {drawing}
          <span className="sr-only">Kapsülü aç: </span>
          <span className="pf-capsule-text">{text}</span>
        </button>
      ) : (
        <div className="pf-capsule-button">
          {drawing}
          <span className="pf-capsule-text">{text}</span>
        </div>
      )}
      <p className="pf-capsule-hint">
        {count === 0
          ? 'Anı eklerken “Zaman kapsülü yap” dersen mektubun burada bekler.'
          : ready > 0
            ? 'Dokun, mührü kır.'
            : 'Günü gelince kapsül titremeye başlar.'}
      </p>
    </section>
  )
}

export default GlassCapsule

// the five time capsule designs. every capsule is one of them (capsuleKind in capsuleText.js).
// all are drawn standing up in the same 100 x 180 box, so the orbit and the profile can use any of them.
// the part with the class cs-glow lights up when the capsule can be opened (capsule.css)

export const KIND_NAMES = ['Pirinç tüp', 'Cam şişe', 'Fener', 'Uydu', 'Kum saati']

// one small sealed letter, most designs carry it
function Letter({ x, y, turn = 0, size = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
      <rect x="-15" y="-10" width="30" height="20" rx="1.5" fill="#fbf3df" stroke="#b79c62" strokeWidth="1.2" />
      <path d="M-15-10 0 2l15-12" fill="none" stroke="#b79c62" strokeWidth="1.2" />
      <circle cy="2" r="3.8" fill="#c2352b" />
    </g>
  )
}

// colours that more than one design uses
function Paints() {
  return (
    <defs>
      {/* light from the left makes the flat shapes look round */}
      <linearGradient id="cs-brass" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="#7d6129" />
        <stop offset="0.22" stopColor="#e6cc86" />
        <stop offset="0.5" stopColor="#c9a65a" />
        <stop offset="0.85" stopColor="#8f7132" />
        <stop offset="1" stopColor="#6b5222" />
      </linearGradient>
      <linearGradient id="cs-dark-brass" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="#5f4a1f" />
        <stop offset="0.25" stopColor="#cfb36c" />
        <stop offset="0.55" stopColor="#a98a44" />
        <stop offset="1" stopColor="#57431b" />
      </linearGradient>
      <linearGradient id="cs-copper" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="#6e3520" />
        <stop offset="0.25" stopColor="#e2a07a" />
        <stop offset="0.55" stopColor="#b5673f" />
        <stop offset="1" stopColor="#5e2c1a" />
      </linearGradient>
      <linearGradient id="cs-iron" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="#2a4d54" />
        <stop offset="0.3" stopColor="#8cb4b8" />
        <stop offset="0.6" stopColor="#4b7279" />
        <stop offset="1" stopColor="#24434a" />
      </linearGradient>
      <radialGradient id="cs-light" cx="0.5" cy="0.55" r="0.6">
        <stop offset="0" stopColor="#fff1b8" />
        <stop offset="1" stopColor="#e9a93a" />
      </radialGradient>
      <radialGradient id="cs-ball" cx="0.34" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#fffcf3" />
        <stop offset="0.45" stopColor="#e3d9bd" />
        <stop offset="1" stopColor="#8d8468" />
      </radialGradient>
    </defs>
  )
}

// 0: a brass tube with a round glass window in the middle
function Tube() {
  return (
    <>
      <path d="M40 15a10 10 0 0 1 20 0" fill="none" stroke="#6b5222" strokeWidth="4.5" strokeLinecap="round" />
      <rect x="19" y="13" width="62" height="158" rx="31" fill="url(#cs-brass)" />
      <path d="M19 44a31 31 0 0 1 62 0v4H19z" fill="url(#cs-dark-brass)" />
      <path d="M19 140a31 31 0 0 0 62 0v-4H19z" fill="url(#cs-dark-brass)" />
      <rect x="17" y="44" width="66" height="6.5" rx="2" fill="#6b5222" />
      <rect x="17" y="133.5" width="66" height="6.5" rx="2" fill="#6b5222" />
      <rect x="29" y="58" width="42" height="68" rx="21" fill="#17343a" />
      <rect className="cs-glow" x="29" y="58" width="42" height="68" rx="21" fill="url(#cs-light)" />
      <Letter x="49" y="103" turn={-12} />
      <path d="M37 60h9l-9 64h-8z" fill="#fff" opacity="0.22" />
      <rect x="29" y="58" width="42" height="68" rx="21" fill="none" stroke="#5f4a1f" strokeWidth="4" />
      <rect x="29" y="58" width="42" height="68" rx="21" fill="none" stroke="#e6cc86" strokeWidth="1.2" />
    </>
  )
}

// 1: a letter in a bottle, closed with a cork and red wax
function Bottle() {
  const glass = 'M40 34v24c0 12-19 18-19 40v56c0 10 7 17 17 17h24c10 0 17-7 17-17V98c0-22-19-28-19-40V34z'
  return (
    <>
      {/* the cork and the wax that runs down from it */}
      <rect x="40" y="8" width="20" height="20" rx="4" fill="#b98a55" />
      <path d="M40 14h20M40 20h20" stroke="#8f6335" strokeWidth="1.5" />
      <path d="M37 24h26v9q-3 5-6 0-3 8-7 1-3 5-6-1-4 4-7-1z" fill="#c2352b" />
      <path d={glass} fill="#17343a" opacity="0.55" />
      <path className="cs-glow" d={glass} fill="url(#cs-light)" />
      <path d={glass} fill="#bfd8d1" opacity="0.38" />
      {/* the rolled letter with its ribbon */}
      <g transform="rotate(-14 50 125)">
        <rect x="38" y="92" width="24" height="64" rx="10" fill="#fbf3df" stroke="#b79c62" strokeWidth="1.4" />
        <path d="M44 96q6 5 12 0" fill="none" stroke="#b79c62" strokeWidth="1.2" />
        <rect x="37" y="119" width="26" height="7" fill="#c2352b" />
        <circle cx="50" cy="122.5" r="5.5" fill="#a92c23" />
      </g>
      <path d={glass} fill="none" stroke="#8cc4bf" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M30 104q-2 24 0 48" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.5" />
      <path d="M45 38v16" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity="0.45" />
    </>
  )
}

// 2: an old lantern, the letter stands where the flame would be
function Lantern() {
  return (
    <>
      <circle cx="50" cy="16" r="9" fill="none" stroke="#2f565d" strokeWidth="4.5" />
      <path d="M50 26 20 50h60z" fill="url(#cs-iron)" />
      <rect x="15" y="48" width="70" height="9" rx="3" fill="#2f565d" />
      <rect x="22" y="57" width="56" height="88" fill="#17343a" />
      <rect className="cs-glow" x="22" y="57" width="56" height="88" fill="url(#cs-light)" />
      <Letter x="50" y="108" turn={8} size={1.25} />
      <path d="M28 57h12l-10 88h-8z" fill="#fff" opacity="0.2" />
      {/* the bars in front of the glass */}
      <path d="M22 57v88M78 57v88M50 57v88" stroke="#2f565d" strokeWidth="5" />
      <path d="M22 57v88" stroke="#8cb4b8" strokeWidth="1.5" />
      <rect x="13" y="143" width="74" height="11" rx="3" fill="url(#cs-iron)" />
      <path d="M24 154h52l-6 16H30z" fill="#2f565d" />
      <circle cx="50" cy="148.5" r="3" fill="#c9a65a" />
    </>
  )
}

// 3: a small satellite ball with a round window and four long antennas
function Satellite() {
  return (
    <>
      <g stroke="#a98a44" strokeWidth="3.2" strokeLinecap="round">
        <path d="M30 82 9 170M43 96 34 176M57 96 66 176M70 82 91 170" />
      </g>
      <g fill="#c2352b">
        <circle cx="9" cy="170" r="4" />
        <circle cx="34" cy="176" r="4" />
        <circle cx="66" cy="176" r="4" />
        <circle cx="91" cy="170" r="4" />
      </g>
      <circle cx="50" cy="52" r="44" fill="url(#cs-ball)" />
      {/* the belt it was closed with */}
      <path d="M7 62q43 20 86 0" fill="none" stroke="#a98a44" strokeWidth="6" />
      <path d="M7 62q43 20 86 0" fill="none" stroke="#e6cc86" strokeWidth="1.5" />
      <circle cx="50" cy="44" r="22" fill="#17343a" />
      <circle className="cs-glow" cx="50" cy="44" r="22" fill="url(#cs-light)" />
      <Letter x="50" y="46" turn={-10} />
      <path d="M36 28q-8 12-4 28" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.3" />
      <circle cx="50" cy="44" r="22" fill="none" stroke="#7d6129" strokeWidth="5" />
      <circle cx="50" cy="44" r="22" fill="none" stroke="#e6cc86" strokeWidth="1.3" />
      {[0, 60, 120, 180, 240, 300].map((turn) => (
        <circle key={turn} cx="50" cy="22" r="1.6" fill="#57431b" transform={`rotate(${turn} 50 44)`} />
      ))}
    </>
  )
}

// 4: an hourglass in a copper frame, the sand is still running
function Hourglass() {
  const glass = 'M24 28h52c0 34-20 44-20 62s20 28 20 62H24c0-34 20-44 20-62S24 62 24 28z'
  return (
    <>
      <path d={glass} fill="#17343a" opacity="0.6" />
      <path className="cs-glow" d={glass} fill="url(#cs-light)" />
      <path d={glass} fill="#bfd8d1" opacity="0.3" />
      {/* the sand: a little left on top, a hill below */}
      <path d="M33 56h34q-6 18-14 28h-6q-8-10-14-28z" fill="#e9c46a" />
      <path d="M50 84v52" stroke="#e9c46a" strokeWidth="2.5" strokeDasharray="5 4" />
      <path d="M26 150q4-26 24-30 20 4 24 30z" fill="#e9c46a" />
      <path d="M26 150q4-26 24-30" fill="none" stroke="#f6e3a6" strokeWidth="2" />
      <path d={glass} fill="none" stroke="#8cc4bf" strokeWidth="3" strokeLinejoin="round" />
      <path d="M32 36q2 20 10 30" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" opacity="0.45" />
      {/* the frame */}
      <rect x="10" y="12" width="80" height="17" rx="5" fill="url(#cs-copper)" />
      <rect x="10" y="151" width="80" height="17" rx="5" fill="url(#cs-copper)" />
      <rect x="15" y="29" width="6" height="122" fill="url(#cs-copper)" />
      <rect x="79" y="29" width="6" height="122" fill="url(#cs-copper)" />
      <circle cx="50" cy="20.5" r="4" fill="#c2352b" />
      <circle cx="50" cy="159.5" r="4" fill="#c2352b" />
    </>
  )
}

const SHAPES = [Tube, Bottle, Lantern, Satellite, Hourglass]

// kind: 0 to 4
function CapsuleShape({ kind, className }) {
  const Shape = SHAPES[kind] || Tube
  return (
    <svg viewBox="0 0 100 180" className={className} aria-hidden="true">
      <Paints />
      <Shape />
    </svg>
  )
}

export default CapsuleShape

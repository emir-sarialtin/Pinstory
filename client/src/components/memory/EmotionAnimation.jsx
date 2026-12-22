import { useEffect, useMemo, useState } from 'react'

// one short effect per emotion, played over the card when a memory is opened (issue #3):
// nostalji = sepia that fades, mutluluk = confetti, huzun = rain, ask = hearts,
// heyecan = sparkles, huzur = drifting leaves. CSS only, see memory.css.
export const EMOTION_EFFECTS = {
  nostalji: { count: 18, symbol: '' },
  mutluluk: { count: 34, symbol: '' },
  huzun: { count: 40, symbol: '' },
  ask: { count: 16, symbol: '❤' },
  heyecan: { count: 16, symbol: '✦' },
  huzur: { count: 12, symbol: '🍃' },
}

const DURATION_MS = 3200
const CONFETTI = ['#c2352b', '#f6d56b', '#2c6a70', '#e8743b', '#7aa37a', '#d9546e']

// small repeatable "random" so a replay looks the same and render stays pure
function rand(seed) {
  const x = Math.sin(seed * 9301 + 49297) * 233280
  return x - Math.floor(x)
}

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

// emotion: key from emotions.js. playKey: change it to play again.
function EmotionAnimation({ emotion, playKey }) {
  const effect = EMOTION_EFFECTS[emotion]
  const [playing, setPlaying] = useState(true)

  useEffect(() => {
    setPlaying(true)
    const timer = setTimeout(() => setPlaying(false), DURATION_MS)
    return () => clearTimeout(timer)
  }, [emotion, playKey])

  const particles = useMemo(() => {
    if (!effect) return []
    return Array.from({ length: effect.count }, (_, i) => {
      const r1 = rand(i + 1)
      const r2 = rand(i + 101)
      const r3 = rand(i + 201)
      return {
        id: i,
        style: {
          '--x': (r1 * 100).toFixed(1) + '%',
          '--delay': (r2 * (emotion === 'heyecan' ? 0.5 : 1.4)).toFixed(2) + 's',
          '--size': (0.6 + r3 * 0.8).toFixed(2),
          '--angle': (i * (360 / effect.count)).toFixed(0) + 'deg',
          '--drift': ((r3 - 0.5) * 80).toFixed(0) + 'px',
          '--color': CONFETTI[i % CONFETTI.length],
        },
      }
    })
  }, [effect, emotion])

  if (!effect || !playing || prefersReducedMotion()) return null

  return (
    <div className={'em-layer em-' + emotion} aria-hidden="true" data-testid="emotion-animation">
      {emotion === 'nostalji' && <span className="em-sepia" />}
      {particles.map((p) => (
        <span key={p.id} className="em-particle" style={p.style}>
          {effect.symbol}
        </span>
      ))}
    </div>
  )
}

export default EmotionAnimation

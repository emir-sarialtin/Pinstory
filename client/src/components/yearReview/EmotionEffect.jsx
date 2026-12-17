import { useMemo } from 'react'
import { emotionOf } from './emotions.js'

// a few emojis falling over the screen, chosen by the memory's emotion
function EmotionEffect({ emotion, sceneKey }) {
  const particles = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => ({
        id: sceneKey + '-' + i,
        left: Math.random() * 100,
        delay: Math.random() * 2.5,
        duration: 4 + Math.random() * 3,
        size: 14 + Math.random() * 14,
      })),
    [sceneKey]
  )

  if (!emotion) return null
  const symbol = emotionOf(emotion).particle

  return (
    <div className="yr-effect" aria-hidden="true">
      {particles.map((p) => (
        <span
          key={p.id}
          style={{
            left: p.left + '%',
            animationDelay: p.delay + 's',
            animationDuration: p.duration + 's',
            fontSize: p.size + 'px',
          }}
        >
          {symbol}
        </span>
      ))}
    </div>
  )
}

export default EmotionEffect

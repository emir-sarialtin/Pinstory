import { useState } from 'react'
import { EMOTIONS, emotionOf } from '../yearReview/emotions.js'
import EmotionAnimation from './EmotionAnimation.jsx'
import { formatDate } from './memoryUtils.js'

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// choose the emotion of a memory and watch its animation on a small sample card.
// the animations are temporary, the real ones only have to replace EmotionAnimation.jsx
function EmotionPicker({ name, value, onChange, title, date, photo }) {
  const [playKey, setPlayKey] = useState(0)
  const options = [['', { label: 'Yok', color: '#7f7a62' }], ...Object.entries(EMOTIONS)]

  return (
    <div className="grid gap-3 sm:grid-cols-[1fr_190px]">
      <div className="grid grid-cols-2 content-start gap-2">
        {options.map(([key, e]) => (
          <label key={key} className="mp-emotion" style={{ '--pin-color': e.color }}>
            <input
              type="radio"
              className="sr-only"
              name={name}
              value={key}
              checked={value === key}
              onChange={() => onChange(key)}
            />
            <span className="mp-emotion-dot" aria-hidden="true" />
            {e.label}
          </label>
        ))}
      </div>

      <div className="mp-stage" style={{ '--pin-color': emotionOf(value).color }}>
        <div className={'mp-sample' + (photo ? ' has-photo' : '')} aria-hidden="true">
          <span className="mc-tack" />
          {photo && (
            // the key restarts the sepia effect of "nostalji"
            <span key={value + playKey} className={'mp-sample-photo mc-photo-' + value}>
              <img src={photo} alt="" />
            </span>
          )}
          <span className="mp-sample-title">{title.trim() || 'Anının başlığı'}</span>
          <span className="mp-sample-date">{date ? formatDate(date) : 'Tarih'}</span>
        </div>
        {value && <EmotionAnimation key={value + playKey} emotion={value} />}
        <div className="mp-stage-foot">
          {!value ? (
            'Bir duygu seç, burada oynasın'
          ) : reducedMotion() ? (
            'Cihazında animasyonlar kapalı'
          ) : (
            <button type="button" onClick={() => setPlayKey(playKey + 1)}>
              Tekrar oynat
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default EmotionPicker

import SongPlayer from '../memory/SongPlayer.jsx'
import '../memory/memory.css'
import { emotionOf } from '../yearReview/emotions.js'

function formatDate(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })
}

// small polaroid shown when a pin is clicked.
// Emir's memory card (issue #3) will replace the inside of this panel.
function MemoryPreview({ memory, onClose }) {
  const emotion = emotionOf(memory.emotion)
  // "Malatya, Battalgazi, Malatya" -> "Malatya, Battalgazi"
  const place = [...new Set([memory.placeName, memory.district, memory.city].filter(Boolean))].join(', ')

  return (
    <article className="mm-card" style={{ '--pin-color': emotion.color }}>
      <span className="mm-tack" aria-hidden="true" />
      <button className="mm-close" onClick={onClose} aria-label="Kapat">
        ✕
      </button>
      <div className="mm-photo">
        {memory.photoUrl ? <img src={memory.photoUrl} alt={memory.title} /> : <span>{emotion.particle}</span>}
      </div>
      <h2 className="mm-title">{memory.title}</h2>
      <p className="mm-meta">
        {formatDate(memory.date)}
        {place && ' · ' + place}
      </p>
      {memory.note && <p className="mm-note">{memory.note}</p>}
      {memory.people.length > 0 && <p className="mm-meta">ile: {memory.people.join(', ')}</p>}
      {emotion.label && <span className="mm-emotion">{emotion.label}</span>}
      {/* the key starts the song again when another memory is opened */}
      {memory.musicUrl && (
        <div className="mt-3">
          <SongPlayer key={memory.id} url={memory.musicUrl} autoPlay />
        </div>
      )}
    </article>
  )
}

export default MemoryPreview

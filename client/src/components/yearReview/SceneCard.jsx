import { emotionOf } from './emotions.js'

function formatDate(isoDate) {
  // 'YYYY-MM-DD' -> '14 Şubat 2026' (built by hand so the timezone can not shift the day)
  const [y, m, d] = isoDate.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })
}

function IntroScene({ scene }) {
  return (
    <div className="yr-center yr-fade-in">
      <p className="yr-kicker">Yıl Özeti</p>
      <h1 className="yr-year">{scene.year}</h1>
      <p className="yr-caption">{scene.caption}</p>
    </div>
  )
}

function MemoryScene({ scene }) {
  const m = scene.memory
  const emotion = emotionOf(m.emotion)
  const place = [m.placeName, m.city].filter(Boolean).join(', ')

  return (
    <div className="yr-memory">
      {scene.monthLabel && <p className="yr-month yr-fade-in">{scene.monthLabel}</p>}

      <article className="yr-polaroid yr-drop-in" style={{ '--pin-color': emotion.color }}>
        <span className="yr-tack" aria-hidden="true" />
        <div className="yr-photo">
          {m.photoUrl ? (
            <img src={m.photoUrl} alt={m.title} />
          ) : (
            <span className="yr-photo-empty">{emotion.particle}</span>
          )}
        </div>
        <h2 className="yr-title">{m.title}</h2>
        <p className="yr-meta">
          {formatDate(m.date)}
          {place && ' · ' + place}
        </p>
        {m.people.length > 0 && <p className="yr-people">ile: {m.people.join(', ')}</p>}
        {emotion.label && <span className="yr-emotion">{emotion.label}</span>}
      </article>

      <p className="yr-caption yr-caption-memory yr-fade-in-late">{scene.caption}</p>
    </div>
  )
}

function StatsScene({ scene }) {
  return (
    <div className="yr-center">
      <div className="yr-note yr-drop-in">
        <span className="yr-tack" aria-hidden="true" />
        <h2 className="yr-note-title">Yılın özeti</h2>
        <ul>
          {scene.lines.map((line, i) => (
            <li key={line} className="yr-stat" style={{ animationDelay: 0.6 + i * 0.7 + 's' }}>
              {line}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function OutroScene({ scene, onReplay }) {
  return (
    <div className="yr-center yr-center-low yr-fade-in">
      <p className="yr-caption">{scene.caption}</p>
      <button className="yr-button" onClick={onReplay}>
        Baştan izle
      </button>
    </div>
  )
}

// shows the text / card for the current scene on top of the globe
function SceneCard({ scene, onReplay }) {
  if (scene.type === 'intro') return <IntroScene scene={scene} />
  if (scene.type === 'memory') return <MemoryScene scene={scene} />
  if (scene.type === 'stats') return <StatsScene scene={scene} />
  return <OutroScene scene={scene} onReplay={onReplay} />
}

export default SceneCard

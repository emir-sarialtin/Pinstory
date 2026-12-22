import { useState } from 'react'
import { emotionOf } from '../yearReview/emotions.js'
import { spotifyPath, youtubeId } from '../yearReview/music.js'
import EmotionAnimation from './EmotionAnimation.jsx'
import { PRIVACY, formatDate, placeOf, tagLabel } from './memoryUtils.js'

function MusicEmbed({ url }) {
  const yt = youtubeId(url)
  if (yt) {
    return (
      <iframe
        className="mc-music mc-music-yt"
        src={'https://www.youtube-nocookie.com/embed/' + yt}
        title="Anının şarkısı"
        allow="encrypted-media; picture-in-picture"
        loading="lazy"
      />
    )
  }
  const sp = spotifyPath(url)
  if (sp) {
    return (
      <iframe
        className="mc-music mc-music-sp"
        src={'https://open.spotify.com/embed/' + sp}
        title="Anının şarkısı"
        allow="encrypted-media"
        loading="lazy"
      />
    )
  }
  return (
    <a className="mc-link" href={url} target="_blank" rel="noreferrer noopener">
      ♪ Şarkıyı aç
    </a>
  )
}

// the polaroid / sticky-note card of one memory (issue #3).
// Used in the map panel, the detail page and anywhere a memory is opened.
// onEdit / onDelete are only given for the owner's own memories.
function MemoryCard({ memory, onClose, onEdit, onDelete, extra, compactMusic = false }) {
  const emotion = emotionOf(memory.emotion)
  const place = placeOf(memory)
  const [playKey, setPlayKey] = useState(0)
  const [confirming, setConfirming] = useState(false)
  const [showMusic, setShowMusic] = useState(!compactMusic)
  const tags = memory.tags || []
  const people = memory.people || []

  return (
    <article className="mc-card" style={{ '--pin-color': emotion.color }} data-emotion={memory.emotion || ''}>
      <span className="mc-tack" aria-hidden="true" />
      {onClose && (
        <button type="button" className="mc-close" onClick={onClose} aria-label="Kapat">
          ✕
        </button>
      )}

      <div
        className={'mc-photo' + (memory.emotion === 'nostalji' ? ' mc-photo-nostalji' : '')}
        key={'p' + playKey}
      >
        {memory.photoUrl ? <img src={memory.photoUrl} alt={memory.title} /> : <span>{emotion.particle}</span>}
      </div>
      <EmotionAnimation emotion={memory.emotion} playKey={playKey} />

      <h2 className="mc-title">{memory.title}</h2>
      <p className="mc-meta">
        <time dateTime={memory.date}>{formatDate(memory.date)}</time>
        {place && ' · ' + place}
      </p>
      {memory.ownerName && onEdit == null && <p className="mc-meta">{memory.ownerName} anısı</p>}

      {memory.note && <p className="mc-note">{memory.note}</p>}

      {people.length > 0 && (
        <p className="mc-meta">
          <span aria-hidden="true">👥 </span>
          {people.join(', ')}
        </p>
      )}

      {tags.length > 0 && (
        <ul className="mc-tags" aria-label="Etiketler">
          {tags.map((t) => (
            <li key={t}>{tagLabel(t)}</li>
          ))}
        </ul>
      )}

      {memory.musicUrl &&
        (showMusic ? (
          <MusicEmbed url={memory.musicUrl} />
        ) : (
          <button type="button" className="mc-link" onClick={() => setShowMusic(true)}>
            ♪ Anının şarkısını göster
          </button>
        ))}

      <div className="mc-footer">
        {emotion.label && (
          <button
            type="button"
            className="mc-emotion"
            onClick={() => setPlayKey((k) => k + 1)}
            title="Animasyonu tekrar oynat"
          >
            {emotion.particle} {emotion.label}
          </button>
        )}
        {onEdit && memory.privacy && <span className="mc-privacy">{PRIVACY[memory.privacy]}</span>}
      </div>

      {extra}

      {(onEdit || onDelete) && (
        <div className="mc-actions">
          {onEdit && (
            <button type="button" className="mc-button" onClick={onEdit}>
              Düzenle
            </button>
          )}
          {onDelete &&
            (confirming ? (
              <span className="mc-confirm">
                Silinsin mi?
                <button type="button" className="mc-danger" onClick={onDelete}>
                  Evet, sil
                </button>
                <button type="button" className="mc-link" onClick={() => setConfirming(false)}>
                  Vazgeç
                </button>
              </span>
            ) : (
              <button type="button" className="mc-link" onClick={() => setConfirming(true)}>
                Sil
              </button>
            ))}
        </div>
      )}
    </article>
  )
}

export default MemoryCard

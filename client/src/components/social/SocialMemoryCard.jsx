import { useState } from 'react'
import { emotionOf } from '../yearReview/emotions.js'
import { formatDate } from './privacy.js'
import { addContribution, requestSharedMemory, setWasThere } from '../../services/socialApi.js'

const SHARED_TEXT = {
  pending: 'Ortak anı isteği gönderildi, onay bekleniyor.',
  approved: 'Bu artık ortak anınız.',
  rejected: 'Ortak anı isteği kabul edilmedi.',
}

// a memory seen on someone else's map (or a shared one), with the social actions:
// "Ben de oradaydım", "Ortak anı yap" and the stacked "X'in hatırladığı" notes
function SocialMemoryCard({ memory, viewerId, onChange, onClose }) {
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const myNote = memory.contributions.find((c) => c.userId === viewerId)
  const [note, setNote] = useState(myNote?.note || '')

  const emotion = emotionOf(memory.emotion)
  const isParticipant = memory.isOwner || memory.sharedWith.some((u) => u.id === viewerId)

  function run(action) {
    setBusy(true)
    setError('')
    action()
      .then(onChange)
      .catch((err) => setError(err.message))
      .finally(() => setBusy(false))
  }

  return (
    <article className="sc-card" style={{ '--pin-color': emotion.color }}>
      <span className="sc-tack" aria-hidden="true" />
      {onClose && (
        <button className="sc-close" onClick={onClose} aria-label="Kapat">
          ✕
        </button>
      )}

      <div className="sc-photo">
        {memory.photoUrl ? <img src={memory.photoUrl} alt={memory.title} /> : <span>{emotion.particle}</span>}
      </div>
      <h2 className="sc-title">{memory.title}</h2>
      <p className="sc-meta">
        {formatDate(memory.date)}
        {memory.placeName && ' · ' + memory.placeName}
      </p>
      <p className="sc-meta">
        {memory.isOwner ? 'Senin anın' : memory.owner.name + ' anısı'}
        {memory.sharedWith.length > 0 && ' · ortak: ' + memory.sharedWith.map((u) => u.name).join(', ')}
      </p>

      {memory.note && <p>{memory.note}</p>}
      {/* "Emir'in hatırladığı / Ali'nin hatırladığı": one note paper per person */}
      {memory.contributions.length > 0 && (
        <div className="sc-notes">
          {memory.contributions.map((c, i) => (
            <div key={c.id} className="sc-note-paper" style={{ '--tilt': (i % 2 ? 1.5 : -1.5) + 'deg' }}>
              <p className="sc-note-who">
                {c.userId === viewerId ? 'Senin hatırladığın' : c.user.name + ' hatırlıyor'}
              </p>
              <p>{c.note}</p>
              {c.photoUrl && <img src={c.photoUrl} alt="Ortak anı fotoğrafı" />}
            </div>
          ))}
        </div>
      )}

      {!memory.isOwner && memory.isFriend && (
        <div className="sc-actions">
          <button
            type="button"
            className={'sc-chip' + (memory.wasThere ? ' is-on' : '')}
            disabled={busy}
            onClick={() => run(() => setWasThere(memory, !memory.wasThere))}
            aria-pressed={memory.wasThere}
          >
            {memory.wasThere ? '✓ Oradaydım' : 'Ben de oradaydım'}
          </button>
          {(!memory.sharedStatus || memory.sharedStatus === 'rejected') && (
            <button
              type="button"
              className="sc-chip"
              disabled={busy}
              onClick={() => run(() => requestSharedMemory(memory.id))}
            >
              {memory.sharedStatus === 'rejected' ? 'Tekrar iste' : 'Ortak anı yap'}
            </button>
          )}
        </div>
      )}
      {memory.sharedStatus && <p className="sc-hint">{SHARED_TEXT[memory.sharedStatus]}</p>}
      {!memory.isOwner && memory.wasThere && (
        <p className="sc-hint">Bu anı “Orada olduklarım” listende. Listeyi sadece sen görürsün.</p>
      )}

      {isParticipant && memory.sharedWith.length > 0 && (
        <form
          className="sc-note-form"
          onSubmit={(e) => {
            e.preventDefault()
            run(() => addContribution(memory, note, file))
          }}
        >
          <label>
            {myNote ? 'Notunu düzenle' : 'Senin hatırladığın'}
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={500} />
          </label>
          <label>
            Fotoğraf ekle
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setFile(e.target.files[0])}
            />
          </label>
          <button className="sc-button" disabled={busy || (!note.trim() && !file)}>
            Notu kaydet
          </button>
        </form>
      )}

      {error && <p className="sc-error">{error}</p>}
    </article>
  )
}

export default SocialMemoryCard

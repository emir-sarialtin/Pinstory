import { useState } from 'react'
import { EMOTIONS } from '../yearReview/emotions.js'

function today() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
}

// minimal "new memory" form opened after clicking the map.
// The full form (photo, music, tags, privacy) is Emir's issue #3, it will take this place.
function NewMemoryForm({ demo, saving, location, onSave, onCancel }) {
  const [file, setFile] = useState(null)
  const [privacy, setPrivacy] = useState('private')
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(today())
  const [emotion, setEmotion] = useState('')
  const [people, setPeople] = useState('')
  const [note, setNote] = useState('')

  function submit(e) {
    e.preventDefault()
    if (!title.trim()) return
    onSave({
      title: title.trim(),
      file,
      privacy,
      date,
      emotion: emotion || null,
      people: people
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean),
      note: note.trim() || null,
      lat: location.lat,
      lng: location.lng,
    })
  }

  return (
    <form className="mm-card mm-form" onSubmit={submit}>
      <span className="mm-tack" aria-hidden="true" />
      <button type="button" className="mm-close" onClick={onCancel} aria-label="Vazgeç">
        ✕
      </button>
      <h2 className="mm-title">Yeni anı</h2>
      <p className="mm-meta">
        📍 {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
      </p>

      <label>
        Başlık
        <input value={title} onChange={(e) => setTitle(e.target.value)} required autoFocus maxLength={120} />
      </label>
      <label>
        Tarih
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
      </label>
      <label>
        Duygu
        <select value={emotion} onChange={(e) => setEmotion(e.target.value)}>
          <option value="">Seçme</option>
          {Object.entries(EMOTIONS).map(([key, e]) => (
            <option key={key} value={key}>
              {e.particle} {e.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Kimlerle? (virgülle ayır)
        <input value={people} onChange={(e) => setPeople(e.target.value)} placeholder="Deniz, Emir" />
      </label>
      <label>
        Not
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} />
      </label>

      {!demo && (
        <>
          <label>
            Fotoğraf (en fazla 5 MB)
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setFile(e.target.files[0])}
            />
          </label>
          <label>
            Gizlilik
            <select value={privacy} onChange={(e) => setPrivacy(e.target.value)}>
              <option value="private">Sadece ben</option>
              <option value="friends">Arkadaşlar</option>
              <option value="public">Herkese açık</option>
            </select>
          </label>
          <small>Profilindeki harita gizliliği de geçerlidir.</small>
        </>
      )}
      <button disabled={saving} className="mm-button" type="submit">
        Haritaya iğnele
      </button>
    </form>
  )
}

export default NewMemoryForm

import { useEffect, useId, useState } from 'react'
import { EMOTIONS, emotionOf } from '../yearReview/emotions.js'
import { spotifyPath, youtubeId } from '../yearReview/music.js'
import ChipInput from './ChipInput.jsx'
import LocationPicker from './LocationPicker.jsx'
import { PRIVACY, SUGGESTED_TAGS, normalizeTag, tagLabel, today } from './memoryUtils.js'

const MAX_PHOTO = 5 * 1024 * 1024

function musicKind(url) {
  if (!url) return null
  if (youtubeId(url)) return 'YouTube'
  if (spotifyPath(url)) return 'Spotify'
  return 'invalid'
}

// create / edit form for one memory (issue #3).
// memory: the memory to edit, or null for a new one.
// location: where the user clicked on the map; without it the form shows a small map to pick a place.
// onSave(fields, { file, removePhoto }) gets the API fields (see README "Backend contract").
function MemoryForm({ memory, location, demo, saving, error, onSave, onCancel, showPicker = !location }) {
  const uid = useId()
  const editing = Boolean(memory)
  const [title, setTitle] = useState(memory?.title || '')
  const [date, setDate] = useState(memory?.date || today())
  const [note, setNote] = useState(memory?.note || '')
  const [emotion, setEmotion] = useState(memory?.emotion || '')
  const [people, setPeople] = useState(memory?.people || [])
  const [tags, setTags] = useState(memory?.tags || [])
  const [placeName, setPlaceName] = useState(memory?.placeName || '')
  const [musicUrl, setMusicUrl] = useState(memory?.musicUrl || '')
  const [privacy, setPrivacy] = useState(memory?.privacy || 'private')
  const [hidePhoto, setHidePhoto] = useState(Boolean(memory?.hidePhoto))
  const [place, setPlace] = useState(location || (memory ? { lat: memory.lat, lng: memory.lng } : null))
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [removePhoto, setRemovePhoto] = useState(false)
  const [problem, setProblem] = useState('')

  // a click on the big map while the form is open moves the new pin
  useEffect(() => {
    if (location) setPlace(location)
  }, [location])

  // show the chosen file before it is uploaded
  useEffect(() => {
    if (!file) {
      setPreview(null)
      return
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const music = musicKind(musicUrl.trim())
  const currentPhoto = preview || (!removePhoto && memory?.photoUrl) || null

  function pickFile(e) {
    const chosen = e.target.files[0]
    setProblem('')
    if (!chosen) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(chosen.type)) {
      setProblem('JPEG, PNG veya WebP seç.')
      e.target.value = ''
      return
    }
    if (chosen.size > MAX_PHOTO) {
      setProblem('Fotoğraf en fazla 5 MB olabilir.')
      e.target.value = ''
      return
    }
    setFile(chosen)
    setRemovePhoto(false)
  }

  function submit(e) {
    e.preventDefault()
    setProblem('')
    if (!title.trim()) return setProblem('Bir başlık yaz.')
    if (!place) return setProblem('Haritada anının yerini seç.')
    if (date > today()) return setProblem('Anı tarihi gelecekte olamaz. (Zaman kapsülleri ayrı gelecek.)')
    if (music === 'invalid') return setProblem('Şarkı için bir YouTube ya da Spotify bağlantısı yapıştır.')

    onSave(
      {
        title: title.trim(),
        date,
        note: note.trim() || null,
        emotion: emotion || null,
        people,
        tags,
        placeName: placeName.trim() || null,
        musicUrl: musicUrl.trim() || null,
        privacy,
        hidePhoto: currentPhoto ? hidePhoto : false,
        lat: place.lat,
        lng: place.lng,
      },
      { file, removePhoto: removePhoto && !file },
    )
  }

  const field = (name) => uid + '-' + name

  return (
    <form
      className="mc-card mc-form"
      onSubmit={submit}
      noValidate
      style={{ '--pin-color': emotionOf(emotion).color }}
    >
      <span className="mc-tack" aria-hidden="true" />
      {onCancel && (
        <button type="button" className="mc-close" onClick={onCancel} aria-label="Vazgeç">
          ✕
        </button>
      )}
      <h2 className="mc-title">{editing ? 'Anıyı düzenle' : 'Yeni anı'}</h2>

      {showPicker ? (
        <LocationPicker value={place} onChange={setPlace} emotion={emotion} />
      ) : (
        place && (
          <p className="mc-hint">
            📍 {place.lat.toFixed(4)}, {place.lng.toFixed(4)}
            {!editing && ' · yeri değiştirmek için haritaya tıkla'}
          </p>
        )
      )}

      <label htmlFor={field('title')}>Başlık</label>
      <input
        id={field('title')}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        required
        autoFocus
        maxLength={120}
      />

      <div className="mc-two">
        <div>
          <label htmlFor={field('date')}>Tarih</label>
          <input
            id={field('date')}
            type="date"
            value={date}
            max={today()}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>
        <div>
          <label htmlFor={field('place')}>Yer adı</label>
          <input
            id={field('place')}
            value={placeName}
            onChange={(e) => setPlaceName(e.target.value)}
            placeholder="Kordon"
            maxLength={120}
          />
        </div>
      </div>

      <fieldset className="mc-emotions">
        <legend>Duygu</legend>
        <p className="mc-hint">Anı açıldığında bu duygunun animasyonu oynar.</p>
        <div className="mc-emotion-grid">
          {Object.entries(EMOTIONS).map(([key, e]) => (
            <label
              key={key}
              className={'mc-emotion-option' + (emotion === key ? ' is-on' : '')}
              style={{ '--pin-color': e.color }}
            >
              <input
                type="radio"
                name={field('emotion')}
                value={key}
                checked={emotion === key}
                onChange={() => setEmotion(key)}
              />
              <span aria-hidden="true">{e.particle}</span> {e.label}
            </label>
          ))}
        </div>
        {emotion && (
          <button type="button" className="mc-link" onClick={() => setEmotion('')}>
            Duyguyu kaldır
          </button>
        )}
      </fieldset>

      <label htmlFor={field('note')}>Not</label>
      <textarea
        id={field('note')}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        rows={4}
        maxLength={5000}
        placeholder="O gün neler oldu?"
      />

      <label htmlFor={field('people')}>Kimlerle?</label>
      <ChipInput
        id={field('people')}
        values={people}
        onChange={setPeople}
        placeholder="İsim yaz, Enter'a bas"
        max={50}
      />

      <label htmlFor={field('tags')}>Etiketler</label>
      <ChipInput
        id={field('tags')}
        values={tags}
        onChange={setTags}
        placeholder="gezi, okul…"
        suggestions={SUGGESTED_TAGS}
        normalize={normalizeTag}
        format={tagLabel}
        max={50}
      />

      <label htmlFor={field('music')}>Şarkı (YouTube ya da Spotify bağlantısı)</label>
      <input
        id={field('music')}
        type="url"
        inputMode="url"
        value={musicUrl}
        onChange={(e) => setMusicUrl(e.target.value)}
        placeholder="https://open.spotify.com/track/…"
        aria-invalid={music === 'invalid'}
      />
      {music && (
        <p className={music === 'invalid' ? 'mc-error' : 'mc-hint'}>
          {music === 'invalid' ? 'Bu bağlantı tanınmadı.' : '✓ ' + music + ' şarkısı eklenecek'}
        </p>
      )}

      <span className="mc-label">Fotoğraf</span>
      {demo ? (
        <p className="mc-hint">Fotoğraf eklemek için giriş yapmalısın.</p>
      ) : (
        <div className="mc-photo-field">
          {currentPhoto && <img src={currentPhoto} alt="" className="mc-photo-preview" />}
          <div className="mc-photo-controls">
            <label className="mc-file">
              {currentPhoto ? 'Fotoğrafı değiştir' : 'Fotoğraf seç'}
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={pickFile} />
            </label>
            {currentPhoto && (
              <button
                type="button"
                className="mc-link"
                onClick={() => {
                  setFile(null)
                  setRemovePhoto(true)
                }}
              >
                Fotoğrafı kaldır
              </button>
            )}
            <span className="mc-hint">JPEG, PNG ya da WebP, en fazla 5 MB.</span>
          </div>
        </div>
      )}

      {!demo && (
        <>
          <label htmlFor={field('privacy')}>Kimler görebilir?</label>
          <select id={field('privacy')} value={privacy} onChange={(e) => setPrivacy(e.target.value)}>
            {Object.entries(PRIVACY).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          {currentPhoto && privacy !== 'private' && (
            <label className="mc-check">
              <input type="checkbox" checked={hidePhoto} onChange={(e) => setHidePhoto(e.target.checked)} />
              Fotoğrafı sadece ben göreyim
            </label>
          )}
          <p className="mc-hint">Profilindeki harita gizliliği de geçerlidir.</p>
        </>
      )}

      {demo && (
        <p className="mc-hint">Örnek modda anı sadece bu sayfada kalır. Kalıcı olması için giriş yap.</p>
      )}
      {(problem || error) && (
        <p className="mc-error" role="alert">
          {problem || error}
        </p>
      )}

      <div className="mc-actions">
        <button disabled={saving} className="mc-button" type="submit">
          {saving ? 'Kaydediliyor…' : editing ? 'Kaydet' : 'Haritaya iğnele'}
        </button>
        {onCancel && (
          <button type="button" className="mc-link" onClick={onCancel}>
            Vazgeç
          </button>
        )}
      </div>
    </form>
  )
}

export default MemoryForm

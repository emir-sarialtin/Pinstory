import { useEffect, useId, useState } from 'react'
import CapsuleFields, { CapsuleShortcuts } from '../capsule/CapsuleFields.jsx'
import '../capsule/capsule.css'
import ChipInput from './ChipInput.jsx'
import EmotionPicker from './EmotionPicker.jsx'
import LocationPicker from './LocationPicker.jsx'
import SongPicker from './SongPicker.jsx'
import {
  NOTE_MAX,
  PRIVACY,
  SUGGESTED_TAGS,
  fullLink,
  musicKind,
  normalizeTag,
  oldestDay,
  tagLabel,
  today,
} from './memoryUtils.js'
import { VIDEO_HINT, isVideoFile, readVideo } from './videoFile.js'

const MAX_PHOTO = 5 * 1024 * 1024

function Label({ htmlFor, required, children }) {
  return (
    <label htmlFor={htmlFor} className="font-semibold">
      {children}
      {required && <span className="font-normal text-muted"> (zorunlu)</span>}
    </label>
  )
}

function Problem({ id, children }) {
  if (!children) return null
  return (
    <p id={id} className="text-sm font-medium text-pin">
      {children}
    </p>
  )
}

// what each choice of "Kimler görebilir?" means
const PRIVACY_HINTS = {
  private: 'Bu anıyı yalnızca sen görürsün, kimseye bildirim gitmez.',
  friends: 'Arkadaşların haritanda görür ve bildirim alır. Haritan kapalıysa göremezler.',
  public: 'Giriş yapan herkes haritanda görebilir, arkadaşların bildirim alır. Haritan kapalıysa göremezler.',
}
const PRIVACY_HINTS_CAPSULE = {
  private: 'Kapsül açıldıktan sonra da anıyı yalnızca sen görürsün.',
  friends: 'Kapsülü sen açana kadar kimse göremez. Açınca arkadaşların görür ve bildirim alır.',
  public: 'Kapsülü sen açana kadar kimse göremez. Açınca herkes görebilir, arkadaşların bildirim alır.',
}

// create / edit form for one memory (issue #3). title, date and place are required.
// the same form makes a time capsule: then the date is the day it opens (never in the past,
// a memory is never in the future), and it can go to a friend. everything else is the same.
// memory: the memory to edit, or null for a new one.
// capsule: the form is making a time capsule, onCapsule(true / false) switches (only for a new one).
// location: where the user clicked on the map, so the pin is already there.
// a memory has a photo or a short video, both are chosen with the same button.
// onSave(fields, { file, video, removePhoto }) gets the API fields (see README "Backend contract").
function MemoryForm({ memory, capsule, onCapsule, location, demo, saving, error, onSave, onDirty, onCancel }) {
  const uid = useId()
  const [title, setTitle] = useState(memory?.title || '')
  // a memory: the day it happened. a capsule: the day it opens
  const [date, setDate] = useState(memory?.date || '')
  const [time, setTime] = useState(memory?.time || '') // optional hour, for both
  const [note, setNote] = useState(memory?.note || '')
  const [emotion, setEmotion] = useState(memory?.emotion || '')
  const [people, setPeople] = useState(memory?.people || [])
  const [tags, setTags] = useState(memory?.tags || [])
  const [placeName, setPlaceName] = useState(memory?.placeName || '')
  const [musicUrl, setMusicUrl] = useState(memory?.musicUrl || '')
  const [privacy, setPrivacy] = useState(memory?.privacy || 'private')
  const [hidePhoto, setHidePhoto] = useState(Boolean(memory?.hidePhoto))
  const [place, setPlace] = useState(location || (memory ? { lat: memory.lat, lng: memory.lng } : null))
  const [recipientId, setRecipientId] = useState(null) // the friend a capsule goes to
  const [file, setFile] = useState(null)
  const [video, setVideo] = useState(null) // a new video: { file, poster }
  const [reading, setReading] = useState(false) // the chosen video is being checked
  const [preview, setPreview] = useState(null)
  const [removePhoto, setRemovePhoto] = useState(false)
  const [problems, setProblems] = useState({}) // field name -> what is wrong

  // show the chosen file before it is uploaded
  // (for a video: its still picture)
  useEffect(() => {
    const shown = video?.poster || file
    if (!shown) {
      setPreview(null)
      return
    }
    const url = URL.createObjectURL(shown)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file, video])

  const music = musicKind(fullLink(musicUrl))
  const currentPhoto = preview || (!removePhoto && memory?.photoUrl) || null
  // what is on the memory right now is a video
  const isVideo = currentPhoto && (video ? true : !file && Boolean(memory?.videoUrl))
  const field = (name) => uid + '-' + name

  // the message under a field goes away as soon as the user fixes it
  function clear(name) {
    setProblems((old) => ({ ...old, [name]: '' }))
  }

  function movePlace(p) {
    setPlace(p)
    clear('place')
    onDirty?.()
  }

  // the two kinds have opposite rules for the date, so it starts empty again
  function switchKind(toCapsule) {
    if (toCapsule === capsule) return
    setDate('')
    setTime('')
    clear('date')
    onCapsule(toCapsule)
  }

  function pickFile(e) {
    const chosen = e.target.files[0]
    e.target.value = '' // so the same file can be chosen again
    if (!chosen) return
    if (isVideoFile(chosen)) {
      setReading(true)
      readVideo(chosen)
        .then((ready) => {
          clear('photo')
          setVideo(ready)
          setFile(null)
          setRemovePhoto(false)
        })
        .catch((err) => setProblems((old) => ({ ...old, photo: err.message })))
        .finally(() => setReading(false))
      return
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(chosen.type)) {
      return setProblems((old) => ({ ...old, photo: 'JPEG, PNG, WebP fotoğraf ya da bir video seç.' }))
    }
    if (chosen.size > MAX_PHOTO) {
      return setProblems((old) => ({ ...old, photo: 'Fotoğraf en fazla 5 MB olabilir.' }))
    }
    clear('photo')
    setFile(chosen)
    setVideo(null)
    setRemovePhoto(false)
  }

  function submit(e) {
    e.preventDefault()
    const found = {}
    if (!title.trim()) found.title = 'Anına bir başlık ver.'
    if (capsule) {
      if (!date) found.date = 'Kapsülün açılacağı tarihi seç.'
      else if (date < today()) found.date = 'Açılış tarihi geçmişte olamaz.'
    } else if (date !== memory?.date) {
      if (!date) found.date = 'Anının tarihini seç.'
      else if (date > today()) found.date = 'Anı tarihi gelecekte olamaz.'
      else if (date < oldestDay()) found.date = 'Anı en fazla 100 yıl öncesine ait olabilir.'
    }
    if (note.trim().length > NOTE_MAX && note !== memory?.note)
      found.note = 'Metin en fazla ' + NOTE_MAX + ' karakter olabilir.'
    if (!place) found.place = 'Haritada anının yerini seç.'
    if (music === 'invalid') found.music = 'Bul’a basıp listeden bir şarkı seç ya da kutuyu boşalt.'
    setProblems(found)

    const first = ['title', 'date', 'place', 'note', 'music'].find((name) => found[name])
    if (first) {
      document.getElementById(field(first)).focus()
      return
    }

    onSave(
      {
        title: title.trim(),
        // a capsule is written today and opens on the chosen day
        ...(capsule
          ? { date: today(), time: null, opensOn: date, opensTime: time || null, recipientId }
          : { date, time: time || null }),
        note: note.trim() || null,
        emotion: emotion || null,
        people,
        tags,
        placeName: placeName.trim() || null,
        musicUrl: fullLink(musicUrl) || null,
        // a capsule for a friend is only between the two
        privacy: capsule && recipientId ? 'private' : privacy,
        hidePhoto: currentPhoto ? hidePhoto : false,
        lat: place.lat,
        lng: place.lng,
      },
      { file, video, removePhoto: removePhoto && !file && !video },
    )
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-col font-sans text-ink">
      <div className="grid min-h-0 gap-6 overflow-y-auto px-5 py-5">
        {/* only when it is new: a memory that is already on the map can not be sealed */}
        {!memory && !demo && (
          <div className="mp-privacy mp-kind" role="radiogroup" aria-label="Ne ekliyorsun?">
            {[
              [false, 'Anı'],
              [true, 'Zaman kapsülü'],
            ].map(([value, label]) => (
              <label key={label}>
                <input
                  type="radio"
                  name={field('kind')}
                  checked={capsule === value}
                  onChange={() => switchKind(value)}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        )}

        <div className="grid content-start gap-1">
          <Label htmlFor={field('title')} required>
            Başlık
          </Label>
          <input
            id={field('title')}
            className="field"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value)
              clear('title')
            }}
            autoFocus
            maxLength={120}
            aria-required="true"
            aria-invalid={Boolean(problems.title)}
            aria-describedby={field('title-problem')}
          />
          <Problem id={field('title-problem')}>{problems.title}</Problem>
        </div>

        <div className="grid gap-1">
          <div className="grid grid-cols-[1fr_130px] gap-x-4 gap-y-1">
            <Label htmlFor={field('date')} required>
              {capsule ? 'Ne zaman açılsın?' : 'Tarih'}
            </Label>
            <label htmlFor={field('time')} className="font-semibold">
              Saat
            </label>
            <input
              id={field('date')}
              className="field"
              type="date"
              value={date}
              // a memory is never in the future, a capsule never opens in the past
              min={capsule ? today() : oldestDay()}
              max={capsule ? undefined : today()}
              onChange={(e) => {
                setDate(e.target.value)
                clear('date')
              }}
              aria-required="true"
              aria-invalid={Boolean(problems.date)}
              aria-describedby={field('date-problem')}
            />
            <input
              id={field('time')}
              className="field"
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              aria-describedby={field('time-hint')}
            />
          </div>
          <Problem id={field('date-problem')}>{problems.date}</Problem>
          {capsule && (
            <CapsuleShortcuts
              onPick={(day) => {
                setDate(day)
                clear('date')
                onDirty?.()
              }}
            />
          )}
          <p id={field('time-hint')} className="text-sm text-muted">
            {capsule
              ? 'Saat isteğe bağlı. Boş bırakırsan kapsül o gün gece yarısı açılır.'
              : 'Saat isteğe bağlı, hatırlıyorsan yaz.'}
          </p>
        </div>

        {capsule && (
          <CapsuleFields
            id={field('to')}
            recipientId={recipientId}
            onRecipient={(value) => {
              setRecipientId(value)
              onDirty?.()
            }}
          />
        )}

        <div className="grid gap-1">
          <Label htmlFor={field('place')} required>
            Yer
          </Label>
          <LocationPicker
            id={field('place')}
            value={place}
            onChange={movePlace}
            name={placeName}
            onNameChange={setPlaceName}
            emotion={emotion}
            invalid={Boolean(problems.place)}
          />
          <Problem>{problems.place}</Problem>
        </div>

        <div className="grid gap-1">
          <Label htmlFor={field('note')}>Metin</Label>
          <textarea
            id={field('note')}
            className="field"
            value={note}
            onChange={(e) => {
              setNote(e.target.value)
              clear('note')
            }}
            rows={4}
            // a longer text from before the limit can still be shortened
            maxLength={Math.max(NOTE_MAX, memory?.note?.length || 0)}
            placeholder={capsule ? 'Açıldığı gün ne okumak istersin?' : 'O gün neler oldu?'}
            aria-invalid={Boolean(problems.note)}
            aria-describedby={field('note-count')}
          />
          <p id={field('note-count')} className={'text-right text-sm ' + (note.length > NOTE_MAX ? 'text-pin' : 'text-muted')}>
            {note.length} / {NOTE_MAX}
          </p>
          <Problem>{problems.note}</Problem>
        </div>

        <div className="grid gap-1">
          <span className="font-semibold">Fotoğraf ya da video</span>
          {demo ? (
            <p className="text-sm text-muted">Fotoğraf ya da video eklemek için giriş yapmalısın.</p>
          ) : (
            <div className="flex items-center gap-4">
              {currentPhoto && (
                <span className={'mp-media' + (isVideo ? ' is-video' : '')}>
                  <img src={currentPhoto} alt={isVideo ? 'Seçtiğin videodan bir kare' : 'Seçtiğin fotoğraf'} className="mp-photo" />
                </span>
              )}
              <div className="grid justify-items-start gap-1">
                <label className="btn btn-card btn-line mp-file">
                  {reading ? 'Video hazırlanıyor…' : currentPhoto ? 'Değiştir' : 'Fotoğraf ya da video seç'}
                  <input
                    type="file"
                    className="sr-only"
                    accept="image/jpeg,image/png,image/webp,video/*"
                    disabled={reading}
                    onChange={pickFile}
                  />
                </label>
                {currentPhoto ? (
                  <button
                    type="button"
                    className="min-h-11 cursor-pointer text-sea underline underline-offset-4"
                    onClick={() => {
                      setFile(null)
                      setVideo(null)
                      setRemovePhoto(true)
                    }}
                  >
                    {isVideo ? 'Videoyu kaldır' : 'Fotoğrafı kaldır'}
                  </button>
                ) : (
                  <span className="text-sm text-muted">
                    Fotoğraf en fazla 5 MB, video {VIDEO_HINT}. İkisinden biri eklenir.
                  </span>
                )}
              </div>
            </div>
          )}
          <Problem>{problems.photo}</Problem>
        </div>

        <div className="grid gap-1">
          <Label htmlFor={field('music')}>Müzik</Label>
          <SongPicker
            id={field('music')}
            value={musicUrl}
            onChange={(text) => {
              setMusicUrl(text)
              clear('music')
              onDirty?.()
            }}
            kind={music}
            invalid={Boolean(problems.music)}
          />
          <Problem>{problems.music}</Problem>
        </div>

        <fieldset className="grid gap-1">
          <legend className="mb-1 font-semibold">Duygu animasyonu</legend>
          <EmotionPicker
            name={field('emotion')}
            value={emotion}
            onChange={setEmotion}
            title={title}
            date={date}
            photo={currentPhoto}
          />
        </fieldset>

        {/* a capsule for a friend is only between the two, so there is nothing to choose */}
        {!demo && !(capsule && recipientId) && (
          <fieldset className="grid gap-1">
            <legend className="mb-1 font-semibold">Kimler görebilir?</legend>
            <div className="mp-privacy">
              {Object.entries(PRIVACY).map(([value, label]) => (
                <label key={value}>
                  <input
                    type="radio"
                    name={field('privacy')}
                    value={value}
                    checked={privacy === value}
                    onChange={() => setPrivacy(value)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
            <p className="text-sm text-muted">{capsule ? PRIVACY_HINTS_CAPSULE[privacy] : PRIVACY_HINTS[privacy]}</p>
            {currentPhoto && privacy !== 'private' && (
              <label className="flex min-h-11 items-center gap-2">
                <input type="checkbox" checked={hidePhoto} onChange={(e) => setHidePhoto(e.target.checked)} />
                {isVideo ? 'Videoyu' : 'Fotoğrafı'} sadece ben göreyim
              </label>
            )}
          </fieldset>
        )}

        <details className="mp-more">
          <summary>Kişiler ve etiketler</summary>
          <div className="grid gap-4 pt-3">
            <div className="grid gap-1">
              <Label htmlFor={field('people')}>Kimlerleydin?</Label>
              <ChipInput
                id={field('people')}
                values={people}
                onChange={setPeople}
                placeholder="İsim yaz, Enter’a bas"
                max={50}
              />
            </div>
            <div className="grid gap-1">
              <Label htmlFor={field('tags')}>Etiketler</Label>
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
            </div>
          </div>
        </details>
      </div>

      <footer className="grid gap-2 border-t border-shallow px-5 py-3">
        {demo && <p className="text-sm text-muted">Örnek modda anı kaydedilmez, sayfayı yenileyince silinir.</p>}
        {error && (
          <p role="alert" className="text-sm font-medium text-pin">
            {error}
          </p>
        )}
        <button disabled={saving || reading} className="btn btn-pin" type="submit">
          {saving ? (video ? 'Video yükleniyor…' : 'Kaydediliyor…') : memory ? 'Kaydet' : capsule ? 'Kapsülü mühürle' : 'Haritaya iğnele'}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-card btn-line" onClick={onCancel}>
            Vazgeç
          </button>
        )}
      </footer>
    </form>
  )
}

export default MemoryForm

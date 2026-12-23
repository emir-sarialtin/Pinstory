import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import EmotionPicker from '../memory/EmotionPicker.jsx'
import SongPicker from '../memory/SongPicker.jsx'
import { NOTE_MAX, formatDate, fullLink, musicKind, placeOf } from '../memory/memoryUtils.js'
import { VIDEO_HINT, isVideoFile, readVideo } from '../memory/videoFile.js'
import '../memory/memory.css'

const MAX_PHOTO = 5 * 1024 * 1024

// the small window where a friend tells a shared memory in their own words:
// their text, photo or short video, song and emotion. title, place and date stay the same for both.
// view: what they wrote before (or nothing). onSave(part, { file, video, removePhoto })
function PartForm({ memory, view, saveText, saving, error, onSave, onClose }) {
  const dialog = useRef()
  const uid = useId()
  const [note, setNote] = useState(view?.note || '')
  const [emotion, setEmotion] = useState(view?.emotion || '')
  const [musicUrl, setMusicUrl] = useState(view?.musicUrl || '')
  const [file, setFile] = useState(null)
  const [video, setVideo] = useState(null) // a new video: { file, poster }
  const [reading, setReading] = useState(false) // the chosen video is being checked
  const [preview, setPreview] = useState(null)
  const [removePhoto, setRemovePhoto] = useState(false)
  const [problems, setProblems] = useState({})

  // showModal keeps the keyboard focus inside and puts the window above the memory card
  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal()
  }, [])

  // show the chosen file before it is uploaded (for a video: its still picture)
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
  const currentPhoto = preview || (!removePhoto && view?.photoUrl) || null
  // what is on this side right now is a video
  const isVideo = currentPhoto && (video ? true : !file && Boolean(view?.videoUrl))

  function pickFile(e) {
    const chosen = e.target.files[0]
    e.target.value = '' // so the same file can be chosen again
    if (!chosen) return
    if (isVideoFile(chosen)) {
      setReading(true)
      readVideo(chosen)
        .then((ready) => {
          setProblems((old) => ({ ...old, photo: '' }))
          setVideo(ready)
          setFile(null)
          setRemovePhoto(false)
        })
        .catch((err) => setProblems((old) => ({ ...old, photo: err.message })))
        .finally(() => setReading(false))
      return
    }
    let problem = ''
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(chosen.type)) problem = 'JPEG, PNG, WebP fotoğraf ya da bir video seç.'
    else if (chosen.size > MAX_PHOTO) problem = 'Fotoğraf en fazla 5 MB olabilir.'
    setProblems((old) => ({ ...old, photo: problem }))
    if (problem) return
    setFile(chosen)
    setVideo(null)
    setRemovePhoto(false)
  }

  function submit(e) {
    e.preventDefault()
    const found = {}
    // an empty side would be the same as the "same view"
    if (!note.trim() && !currentPhoto) found.note = 'Bir şeyler yaz ya da bir fotoğraf ya da video ekle.'
    else if (note.trim().length > NOTE_MAX && note !== view?.note)
      found.note = 'Metin en fazla ' + NOTE_MAX + ' karakter olabilir.'
    if (music === 'invalid') found.music = 'Bul’a basıp listeden bir şarkı seç ya da kutuyu boşalt.'
    setProblems(found)
    if (found.note) return document.getElementById(uid + '-note').focus()
    if (found.music) return document.getElementById(uid + '-music').focus()
    onSave(
      { note: note.trim() || null, emotion: emotion || null, musicUrl: fullLink(musicUrl) || null },
      { file, video, removePhoto: removePhoto && !file && !video },
    )
  }

  // drawn outside the memory card, so the card's emotion colours do not reach the form
  return createPortal(
    <dialog
      ref={dialog}
      className="mp-dialog mc-scope"
      aria-labelledby={uid + '-title'}
      onCancel={(e) => {
        if (e.target !== dialog.current) return // the file chooser sends "cancel" too
        e.preventDefault()
        if (!saving) onClose()
      }}
      // the memory card behind closes on a click next to it, this click is not for the card
      onClick={(e) => e.stopPropagation()}
    >
      <form onSubmit={submit} noValidate className="mp-box font-sans text-ink">
        <header className="flex items-center justify-between border-b border-shallow py-2 pr-2 pl-5">
          <h2 id={uid + '-title'} className="font-display text-2xl">
            {view ? 'Kendi kısmını düzenle' : 'Kendi gözünden anlat'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Kapat"
            className="h-11 w-11 cursor-pointer text-xl text-muted hover:text-ink"
          >
            ✕
          </button>
        </header>

        <div className="grid min-h-0 gap-6 overflow-y-auto px-5 py-5">
          <p className="sh-about">
            <b className="font-semibold">“{memory.title}”</b>
            <span className="block text-sm text-muted">
              {[formatDate(memory.date), placeOf(memory)].filter(Boolean).join(', ')}. Başlık, yer ve tarih ikinizde
              aynı kalır. Yazı, fotoğraf ya da video, şarkı ve duygu senin.
            </span>
          </p>

          <div className="grid gap-1">
            <label htmlFor={uid + '-note'} className="font-semibold">
              Senin hatırladığın
            </label>
            <textarea
              id={uid + '-note'}
              className="field"
              value={note}
              onChange={(e) => {
                setNote(e.target.value)
                setProblems((old) => ({ ...old, note: '' }))
              }}
              rows={4}
              // the same limit as a memory. a longer text from before the limit can still be shortened
              maxLength={Math.max(NOTE_MAX, view?.note?.length || 0)}
              autoFocus
              placeholder="O gün senin için nasıldı?"
              aria-invalid={Boolean(problems.note)}
            />
            {problems.note && <p className="text-sm font-medium text-pin">{problems.note}</p>}
          </div>

          <div className="grid gap-1">
            <span className="font-semibold">Fotoğraf ya da video</span>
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
            {problems.photo && <p className="text-sm font-medium text-pin">{problems.photo}</p>}
          </div>

          <div className="grid gap-1">
            <label htmlFor={uid + '-music'} className="font-semibold">
              Müzik
            </label>
            <SongPicker
              id={uid + '-music'}
              value={musicUrl}
              onChange={(text) => {
                setMusicUrl(text)
                setProblems((old) => ({ ...old, music: '' }))
              }}
              kind={music}
              invalid={Boolean(problems.music)}
            />
            {problems.music && <p className="text-sm font-medium text-pin">{problems.music}</p>}
          </div>

          <fieldset className="grid gap-1">
            <legend className="mb-1 font-semibold">Duygu animasyonu</legend>
            <EmotionPicker
              name={uid + '-emotion'}
              value={emotion}
              onChange={setEmotion}
              title={memory.title}
              date={memory.date}
              photo={currentPhoto}
            />
          </fieldset>
        </div>

        <footer className="grid gap-2 border-t border-shallow px-5 py-3">
          {error && (
            <p role="alert" className="text-sm font-medium text-pin">
              {error}
            </p>
          )}
          <button disabled={saving || reading} className="btn btn-pin" type="submit">
            {saving ? (video ? 'Video yükleniyor…' : 'Kaydediliyor…') : saveText}
          </button>
          <button type="button" className="btn btn-card btn-line" onClick={onClose} disabled={saving}>
            Vazgeç
          </button>
        </footer>
      </form>
    </dialog>,
    document.body,
  )
}

export default PartForm

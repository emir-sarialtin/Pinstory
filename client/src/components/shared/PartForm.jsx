import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import EmotionPicker from '../memory/EmotionPicker.jsx'
import SongPicker from '../memory/SongPicker.jsx'
import { formatDate, fullLink, musicKind, placeOf } from '../memory/memoryUtils.js'
import '../memory/memory.css'

const MAX_PHOTO = 5 * 1024 * 1024

// the small window where a friend tells a shared memory in their own words:
// their text, photo, song and emotion. title, place and date stay the same for both.
// view: what they wrote before (or nothing). onSave(part, { file, removePhoto })
function PartForm({ memory, view, saveText, saving, error, onSave, onClose }) {
  const dialog = useRef()
  const uid = useId()
  const [note, setNote] = useState(view?.note || '')
  const [emotion, setEmotion] = useState(view?.emotion || '')
  const [musicUrl, setMusicUrl] = useState(view?.musicUrl || '')
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [removePhoto, setRemovePhoto] = useState(false)
  const [problems, setProblems] = useState({})

  // showModal keeps the keyboard focus inside and puts the window above the memory card
  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal()
  }, [])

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

  const music = musicKind(fullLink(musicUrl))
  const currentPhoto = preview || (!removePhoto && view?.photoUrl) || null

  function pickFile(e) {
    const chosen = e.target.files[0]
    e.target.value = '' // so the same file can be chosen again
    if (!chosen) return
    let problem = ''
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(chosen.type)) problem = 'JPEG, PNG veya WebP seç.'
    else if (chosen.size > MAX_PHOTO) problem = 'Fotoğraf en fazla 5 MB olabilir.'
    setProblems((old) => ({ ...old, photo: problem }))
    if (problem) return
    setFile(chosen)
    setRemovePhoto(false)
  }

  function submit(e) {
    e.preventDefault()
    const found = {}
    // an empty side would be the same as the "same view"
    if (!note.trim() && !currentPhoto) found.note = 'Bir şeyler yaz ya da bir fotoğraf ekle.'
    if (music === 'invalid') found.music = 'Bul’a basıp listeden bir şarkı seç ya da kutuyu boşalt.'
    setProblems(found)
    if (found.note) return document.getElementById(uid + '-note').focus()
    if (found.music) return document.getElementById(uid + '-music').focus()
    onSave(
      { note: note.trim() || null, emotion: emotion || null, musicUrl: fullLink(musicUrl) || null },
      { file, removePhoto: removePhoto && !file },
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
              aynı kalır. Yazı, fotoğraf, şarkı ve duygu senin.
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
              maxLength={5000}
              autoFocus
              placeholder="O gün senin için nasıldı?"
              aria-invalid={Boolean(problems.note)}
            />
            {problems.note && <p className="text-sm font-medium text-pin">{problems.note}</p>}
          </div>

          <div className="grid gap-1">
            <span className="font-semibold">Fotoğraf</span>
            <div className="flex items-center gap-4">
              {currentPhoto && <img src={currentPhoto} alt="Seçtiğin fotoğraf" className="mp-photo" />}
              <div className="grid justify-items-start gap-1">
                <label className="btn btn-card btn-line mp-file">
                  {currentPhoto ? 'Fotoğrafı değiştir' : 'Fotoğraf seç'}
                  <input type="file" className="sr-only" accept="image/jpeg,image/png,image/webp" onChange={pickFile} />
                </label>
                {currentPhoto ? (
                  <button
                    type="button"
                    className="min-h-11 cursor-pointer text-sea underline underline-offset-4"
                    onClick={() => {
                      setFile(null)
                      setRemovePhoto(true)
                    }}
                  >
                    Fotoğrafı kaldır
                  </button>
                ) : (
                  <span className="text-sm text-muted">JPEG, PNG ya da WebP, en fazla 5 MB</span>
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
          <button disabled={saving} className="btn btn-pin" type="submit">
            {saving ? 'Kaydediliyor…' : saveText}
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

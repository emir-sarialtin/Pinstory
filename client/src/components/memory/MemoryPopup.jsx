import { useEffect, useRef, useState } from 'react'
import MemoryForm from './MemoryForm.jsx'
import './memory.css'

// the small window over the current screen where a memory is written.
// takes the same props as MemoryForm; onCancel closes it.
// asCapsule: it opens as a time capsule (the "Yeni kapsül" button of the profile)
function MemoryPopup({ onCancel, saving, asCapsule = false, ...form }) {
  const dialog = useRef()
  const [dirty, setDirty] = useState(false)
  const [shown, setShown] = useState(false)
  const [asking, setAsking] = useState(false)
  const [capsule, setCapsule] = useState(asCapsule && !form.memory)

  const question = form.memory ? 'Değişikliklerin silinsin mi?' : 'Yazdıkların silinsin mi?'

  // showModal keeps the keyboard focus inside and puts the window above everything
  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal()
    setShown(true)
  }, [])

  // do not lose a half written memory because of one wrong click
  function tryClose() {
    if (saving) return
    if (dirty) setAsking(true)
    else onCancel()
  }

  return (
    <dialog
      ref={dialog}
      className="mp-dialog mc-scope"
      aria-labelledby="mp-title"
      onCancel={(e) => {
        if (e.target !== dialog.current) return // the file chooser sends "cancel" too
        e.preventDefault()
        tryClose()
      }}
      onClose={onCancel}
      onMouseDown={(e) => e.target === dialog.current && tryClose()}
    >
      <div className="mp-box" onInput={() => setDirty(true)}>
        <header className="flex items-center justify-between border-b border-shallow py-2 pr-2 pl-5">
          <h2 id="mp-title" className="font-display text-2xl">
            {form.memory ? 'Anıyı düzenle' : capsule ? 'Yeni zaman kapsülü' : 'Yeni anı'}
          </h2>
          <button
            type="button"
            onClick={tryClose}
            aria-label="Kapat"
            className="h-11 w-11 cursor-pointer text-xl text-muted hover:text-ink"
          >
            ✕
          </button>
        </header>

        {/* only after the window is visible, otherwise leaflet measures the map as 0 px wide */}
        {shown && (
          <MemoryForm
            {...form}
            capsule={capsule}
            onCapsule={setCapsule}
            saving={saving}
            onDirty={() => setDirty(true)}
          />
        )}

        {asking && (
          <div role="alertdialog" aria-label={question} className="mp-ask">
            <p className="font-semibold">{question}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" autoFocus className="btn btn-card btn-line" onClick={() => setAsking(false)}>
                Yazmaya devam et
              </button>
              <button type="button" className="btn btn-card btn-line" onClick={onCancel}>
                Sil ve kapat
              </button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  )
}

export default MemoryPopup

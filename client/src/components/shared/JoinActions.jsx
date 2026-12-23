import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { currentUserId } from '../memory/memoryUtils.js'
import { requestShare, endShare } from '../../services/shares.js'
import { firstName, ownerForm } from '../visit/turkish.js'
import PartForm from './PartForm.jsx'
import './shared.css'

// the two ways to join, in a small window over the memory
function JoinChoice({ owner, busy, error, onPick, onClose }) {
  const dialog = useRef()

  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal()
  }, [])

  return createPortal(
    <dialog
      ref={dialog}
      className="mp-dialog sh-choice"
      aria-labelledby="sh-choice-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      // a click next to the window closes only this window, not the memory behind it
      onClick={(e) => {
        e.stopPropagation()
        if (e.target === dialog.current) onClose()
      }}
    >
      <div className="grid gap-3 p-5 font-sans text-ink">
        <h2 id="sh-choice-title" className="font-display text-2xl">
          Bu anıya nasıl ortak olmak istersin?
        </h2>
        <button type="button" className="sh-option" disabled={busy} onClick={() => onPick(false)}>
          <b>Aynı görünüm</b>
          <span>Anı senin haritanda da aynı kartla durur, altında ortakların adı yazar.</span>
        </button>
        <button type="button" className="sh-option" disabled={busy} onClick={() => onPick(true)}>
          <b>Kendi gözümden</b>
          <span>
            Kendi yazını, fotoğrafını ya da videonu, şarkını ve duygunu eklersin. Anı açılınca herkesin kendi kısmı olur:{' '}
            {ownerForm(owner)} gözünden ve senin gözünden.
          </span>
        </button>
        <p className="text-sm text-muted">{owner} onaylayınca anı senin haritanda da görünür.</p>
        {error && (
          <p role="alert" className="text-sm font-medium text-pin">
            {error}
          </p>
        )}
        <button type="button" className="btn btn-card btn-line" onClick={onClose} disabled={busy}>
          Vazgeç
        </button>
      </div>
    </dialog>,
    document.body,
  )
}

// under a friend's memory: "Ortak ol", or the request that waits for the owner.
// no likes and no comments, this is not a feed
function JoinActions({ memory }) {
  const [step, setStep] = useState(null) // null | 'choice' | 'form'
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const owner = firstName(memory.ownerName)

  function run(action) {
    setBusy(true)
    setError('')
    action()
      .then(() => setStep(null))
      .catch((err) => setError(err.message))
      .finally(() => setBusy(false))
  }

  if (memory.joinStatus === 'pending') {
    return (
      <div className="vs-actions">
        <p className="vs-hint" role="status">
          {error || 'Ortak olma isteğin gönderildi. ' + owner + ' onaylayınca haritanda görünür.'}
        </p>
        <button
          type="button"
          className="vs-button"
          disabled={busy}
          onClick={() => run(() => endShare(memory.id, currentUserId()))}
        >
          İsteği geri al
        </button>
      </div>
    )
  }
  if (!memory.canJoin) return null

  return (
    <div className="vs-actions">
      <button
        type="button"
        className="vs-button sh-join"
        onClick={() => {
          setError('')
          setStep('choice')
        }}
      >
        Ortak ol
      </button>
      {step === 'choice' && (
        <JoinChoice
          owner={owner}
          busy={busy}
          error={error}
          onPick={(ownView) => (ownView ? setStep('form') : run(() => requestShare(memory.id, null)))}
          onClose={() => setStep(null)}
        />
      )}
      {step === 'form' && (
        <PartForm
          memory={memory}
          saveText="İsteği gönder"
          saving={busy}
          error={error}
          onSave={(part, photo) => run(() => requestShare(memory.id, part, photo))}
          onClose={() => setStep(null)}
        />
      )}
    </div>
  )
}

export default JoinActions

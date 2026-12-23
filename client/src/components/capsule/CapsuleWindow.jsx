import { useLayoutEffect, useRef, useState } from 'react'
import { openCapsule } from '../../services/memories.js'
import OwnerActions from '../memory/OwnerActions.jsx'
import { formatDay } from '../memory/memoryUtils.js'
import { capsuleFriend, isReady } from './capsuleText.js'
import Envelope from './Envelope.jsx'
import '../memory/memoryCard.css'
import './capsule.css'

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// a closed time capsule in the middle of the screen, with its countdown.
// when its day has come, a click breaks the seal and the letter comes out.
// fresh: it was sealed just now. onOpened(memory) gets what was inside, onDeleted(id) after a delete.
// children: the previous / next buttons, they sit right under the card
function CapsuleWindow({ capsule, fresh, onClose, onOpened, onDeleted, children }) {
  const dialog = useRef()
  const [memory, setMemory] = useState(null) // what the server gave us after opening
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const ready = isReady(capsule)
  const friend = capsuleFriend(capsule)

  useLayoutEffect(() => {
    const box = dialog.current
    box.showModal()
    return () => box.close()
  }, [])

  // the content is only on the server until now, so ask for it before the animation starts
  function breakSeal() {
    if (!ready || busy) return
    setBusy(true)
    setError('')
    openCapsule(capsule.id)
      .then((opened) => (reducedMotion() ? onOpened(opened) : setMemory(opened)))
      .catch((err) => {
        setError(err.message)
        setBusy(false)
      })
  }

  // while it opens, closing the window goes straight to the memory
  function close() {
    if (memory) onOpened(memory)
    else onClose()
  }

  const envelope = (
    <Envelope
      state={memory ? 'opening' : ready ? 'ready' : 'closed'}
      fresh={fresh}
      onOpened={() => memory && onOpened(memory)}
    />
  )

  return (
    <dialog
      ref={dialog}
      className="oc-dialog"
      aria-labelledby="cp-title"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => !e.target.closest('.cp-box') && close()}
    >
      <button type="button" className="oc-close" onClick={close} aria-label="Kapat">
        ✕
      </button>

      <div className="cp-stage">
        <div className={'cp-box' + (memory ? ' is-opening' : '')}>
          {ready ? (
            <button type="button" className="cp-open" onClick={breakSeal} aria-label="Mührü kır">
              {envelope}
            </button>
          ) : (
            envelope
          )}

          <div className="cp-info">
            <h2 id="cp-title" className="cp-title">
              {ready ? (
                'Kapsülün açılma zamanı geldi'
              ) : capsule.daysLeft === 0 ? (
                'Bugün ' + capsule.opensTime + '’de açılıyor'
              ) : (
                <>
                  <span className="cp-days">{capsule.daysLeft}</span> gün kaldı
                </>
              )}
            </h2>
            <p>
              {fresh && !ready && 'Kapsül mühürlendi. '}
              Açılış: {formatDay(capsule.opensOn, capsule.opensTime)}
            </p>
            {!ready && <p className="cp-sealed">Mühürlü: o zamana kadar açılamaz ve değiştirilemez.</p>}
            {friend && <p>{friend}</p>}
            {ready && (
              <button type="button" className="btn btn-pin cp-break" onClick={breakSeal} disabled={busy}>
                {busy ? 'Açılıyor…' : 'Mührü kır'}
              </button>
            )}
            {error && (
              <p role="alert" className="cp-error">
                {error}
              </p>
            )}
            <div className={busy ? 'cp-hidden' : ''}>
              <OwnerActions memory={capsule} onDeleted={onDeleted} />
            </div>
          </div>
          {children && !busy && <div className="cp-pager">{children}</div>}
        </div>
      </div>
    </dialog>
  )
}

export default CapsuleWindow

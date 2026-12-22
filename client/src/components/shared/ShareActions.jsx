import { useState } from 'react'
import { currentUserId } from '../memory/memoryUtils.js'
import { endShare, saveMyView } from '../../services/shares.js'
import PartForm from './PartForm.jsx'
import { otherName } from './sharedUtils.js'

// the buttons of a shared memory on its card.
// partner: "Kendi gözümden anlat" (or edit their side) and "Ortaklıktan ayrıl".
// owner: "Ortaklığı bitir". ending asks once more, like delete does
function ShareActions({ memory }) {
  const [asking, setAsking] = useState(false)
  const [writing, setWriting] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const me = currentUserId()
  const { shared } = memory
  const partner = shared.partnerId === me
  const other = otherName(memory, me)
  const myView = shared.views?.find((v) => v.userId === me)

  function run(action) {
    setBusy(true)
    setError('')
    action()
      .then(() => {
        setWriting(false)
        setAsking(false)
      })
      .catch((err) => setError(err.message))
      .finally(() => setBusy(false))
  }

  let question = other + ' bu anıdan çıkarılsın mı?'
  if (partner) question = 'Ortaklıktan ayrılırsan bu anı haritandan kalkar.'
  if (shared.ownView)
    question += partner
      ? ' Kendi yazdığın kısım sende normal bir anı olarak kalır.'
      : ' Kendi yazdığı kısım onda normal bir anı olarak kalır.'

  return (
    <>
      <div className="oc-actions">
        {asking ? (
          <>
            <p className="oc-ask">{question}</p>
            <button type="button" autoFocus onClick={() => setAsking(false)} disabled={busy}>
              Vazgeç
            </button>
            <button
              type="button"
              className="oc-delete"
              disabled={busy}
              onClick={() => run(() => endShare(memory.id, shared.partnerId))}
            >
              {partner ? 'Evet, ayrıl' : 'Evet, bitir'}
            </button>
          </>
        ) : (
          <>
            {partner && (
              <button type="button" onClick={() => setWriting(true)}>
                {shared.ownView ? 'Kendi kısmımı düzenle' : 'Kendi gözümden anlat'}
              </button>
            )}
            <button type="button" onClick={() => setAsking(true)}>
              {partner ? 'Ortaklıktan ayrıl' : 'Ortaklığı bitir'}
            </button>
          </>
        )}
        {error && !writing && (
          <p role="alert" className="oc-ask">
            {error}
          </p>
        )}
      </div>
      {/* outside the row, so the button styles of the card do not reach into the form */}
      {writing && (
        <PartForm
          memory={memory}
          view={myView}
          saveText="Kaydet"
          saving={busy}
          error={error}
          onSave={(part, photo) => run(() => saveMyView(memory, part, photo))}
          onClose={() => setWriting(false)}
        />
      )}
    </>
  )
}

export default ShareActions

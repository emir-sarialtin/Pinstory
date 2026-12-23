import { useState } from 'react'
import { currentUserId } from '../memory/memoryUtils.js'
import { endShare, saveMyView } from '../../services/shares.js'
import { firstName } from '../visit/turkish.js'
import PartForm from './PartForm.jsx'
import { partnersOf } from './sharedUtils.js'

// the buttons of a shared memory on its card.
// partner: "Kendi gözümden anlat" (or edit their side) and "Ortaklıktan ayrıl".
// owner: "Ortaklığı bitir", with more than one partner the owner picks who goes.
// ending asks once more, like delete does
function ShareActions({ memory }) {
  const [asking, setAsking] = useState(null) // the partner who is about to go: { id, name, ownView }
  const [picking, setPicking] = useState(false)
  const [writing, setWriting] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const me = currentUserId()
  const partners = partnersOf(memory)
  const mine = partners.find((p) => p.id === me)
  const myView = memory.shared.views?.find((v) => v.userId === me)

  function run(action) {
    setBusy(true)
    setError('')
    action()
      .then(() => {
        setWriting(false)
        setAsking(null)
        setPicking(false)
      })
      .catch((err) => setError(err.message))
      .finally(() => setBusy(false))
  }

  let question = ''
  if (asking) {
    question = mine
      ? 'Ortaklıktan ayrılırsan bu anı haritandan kalkar.'
      : firstName(asking.name) + ' bu anıdan çıkarılsın mı?'
    if (asking.ownView)
      question += mine
        ? ' Kendi yazdığın kısım sende normal bir anı olarak kalır.'
        : ' Kendi yazdığı kısım onda normal bir anı olarak kalır.'
  }

  return (
    <>
      <div className="oc-actions">
        {asking ? (
          <>
            <p className="oc-ask">{question}</p>
            <button type="button" autoFocus onClick={() => setAsking(null)} disabled={busy}>
              Vazgeç
            </button>
            <button
              type="button"
              className="oc-delete"
              disabled={busy}
              onClick={() => run(() => endShare(memory.id, asking.id))}
            >
              {mine ? 'Evet, ayrıl' : 'Evet, çıkar'}
            </button>
          </>
        ) : picking ? (
          <>
            <p className="oc-ask">Kim bu anıdan çıkarılsın?</p>
            {partners.map((p) => (
              <button key={p.id} type="button" onClick={() => setAsking(p)}>
                {firstName(p.name)}
              </button>
            ))}
            <button type="button" autoFocus onClick={() => setPicking(false)}>
              Vazgeç
            </button>
          </>
        ) : (
          <>
            {mine && (
              <button type="button" onClick={() => setWriting(true)}>
                {mine.ownView ? 'Kendi kısmımı düzenle' : 'Kendi gözümden anlat'}
              </button>
            )}
            {mine ? (
              <button type="button" onClick={() => setAsking(mine)}>
                Ortaklıktan ayrıl
              </button>
            ) : partners.length === 1 ? (
              <button type="button" onClick={() => setAsking(partners[0])}>
                Ortaklığı bitir
              </button>
            ) : (
              <button type="button" onClick={() => setPicking(true)}>
                Bir ortağı çıkar
              </button>
            )}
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

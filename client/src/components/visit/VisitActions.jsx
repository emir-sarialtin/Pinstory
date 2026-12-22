import { useState } from 'react'
import { requestSharedMemory, setWasThere } from '../../services/socialApi.js'

// under a friend's memory: "Ben de oradaydım" and the shared memory request.
// no likes and no comments, this is not a feed.
// onChange: something was saved, the page loads the map again
function VisitActions({ memory, onChange }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  function run(action) {
    setBusy(true)
    setError('')
    action()
      .then(onChange)
      .catch((err) => setError(err.message))
      .finally(() => setBusy(false))
  }

  let hint = ''
  if (memory.sharedStatus === 'approved') hint = 'Bu artık ortak anınız.'
  else if (memory.sharedStatus === 'pending') hint = 'Ortak anı isteği gönderildi, onay bekleniyor.'
  else if (memory.wasThere) hint = '“Orada olduklarım” listende. Listeyi sadece sen görürsün.'

  return (
    <div className="vs-actions">
      {(error || hint) && (
        <p className="vs-hint" role="status">
          {error || hint}
        </p>
      )}
      <button
        type="button"
        className={'vs-button' + (memory.wasThere ? ' vs-on' : '')}
        aria-pressed={memory.wasThere}
        disabled={busy}
        onClick={() => run(() => setWasThere(memory, !memory.wasThere))}
      >
        {memory.wasThere ? '✓ Oradaydım' : 'Ben de oradaydım'}
      </button>
      {!memory.sharedStatus && (
        <button
          type="button"
          className="vs-button"
          disabled={busy}
          onClick={() => run(() => requestSharedMemory(memory.id))}
        >
          Ortak anı yap
        </button>
      )}
    </div>
  )
}

export default VisitActions

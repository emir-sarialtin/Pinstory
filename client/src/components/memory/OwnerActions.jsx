import { useState } from 'react'
import { deleteMemory } from '../../services/memories.js'

// edit and delete buttons on the user's own memory. delete asks once more
function OwnerActions({ memory, onEdit, onDeleted }) {
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  function remove() {
    setBusy(true)
    setError('')
    deleteMemory(memory.id)
      .then(() => onDeleted(memory.id))
      .catch((err) => {
        setError(err.message)
        setBusy(false)
      })
  }

  return (
    <div className="oc-actions">
      {asking ? (
        <>
          <p className="oc-ask">Bu anı silinsin mi? Geri getiremezsin.</p>
          <button type="button" autoFocus onClick={() => setAsking(false)} disabled={busy}>
            Vazgeç
          </button>
          <button type="button" className="oc-delete" onClick={remove} disabled={busy}>
            {busy ? 'Siliniyor…' : 'Evet, sil'}
          </button>
        </>
      ) : (
        <>
          <button type="button" onClick={onEdit}>
            Düzenle
          </button>
          <button type="button" onClick={() => setAsking(true)}>
            Sil
          </button>
        </>
      )}
      {error && (
        <p role="alert" className="oc-ask">
          {error}
        </p>
      )}
    </div>
  )
}

export default OwnerActions

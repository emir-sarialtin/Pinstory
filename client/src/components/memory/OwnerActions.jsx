import { useState } from 'react'
import { deleteMemory } from '../../services/memories.js'
import { isOwnMemory } from './memoryUtils.js'

// edit and delete buttons on the user's own memory. delete asks once more.
// without onEdit there is only delete (a closed time capsule can not be edited).
// a capsule that came from a friend is only taken off the user's map, the friend keeps it
function OwnerActions({ memory, onEdit, onDeleted }) {
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const own = isOwnMemory(memory)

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
          <p className="oc-ask">{own ? 'Silinsin mi? Geri getiremezsin.' : 'Haritandan kaldırılsın mı? Geri getiremezsin.'}</p>
          <button type="button" autoFocus onClick={() => setAsking(false)} disabled={busy}>
            Vazgeç
          </button>
          <button type="button" className="oc-delete" onClick={remove} disabled={busy}>
            {busy ? 'Siliniyor…' : own ? 'Evet, sil' : 'Evet, kaldır'}
          </button>
        </>
      ) : (
        <>
          {onEdit && (
            <button type="button" onClick={onEdit}>
              Düzenle
            </button>
          )}
          <button type="button" onClick={() => setAsking(true)}>
            {own ? 'Sil' : 'Haritamdan kaldır'}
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

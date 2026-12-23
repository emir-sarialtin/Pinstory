import { useState } from 'react'
import { createMemory } from '../../services/memories.js'
import { CAPSULE_MAX } from '../capsule/capsuleText.js'
import MemoryPopup from './MemoryPopup.jsx'

// what the "Anı ekle" button opens (/add). the screen behind it stays as it is
// place: a spot that was clicked on the globe, so the pin is already there.
// asCapsule: it starts as a time capsule
function AddMemory({ place, asCapsule, onClose, onSaved }) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function save(fields, photo) {
    setSaving(true)
    setError('')
    createMemory(fields, photo)
      .then(onSaved)
      .catch((err) => {
        // 409 here can only be the capsule limit
        setError(
          err.status === 409
            ? 'En fazla ' + CAPSULE_MAX + ' kapalı kapsülün olabilir. Biri açılınca ya da silinince yenisini mühürleyebilirsin.'
            : err.status === 403 && fields.recipientId
              ? 'Bu arkadaşın kapsül almıyor ya da artık arkadaş değilsiniz. Kapsül gönderilmedi.'
              : err.message,
        )
        setSaving(false)
      })
  }

  return <MemoryPopup location={place} asCapsule={asCapsule} saving={saving} error={error} onSave={save} onCancel={onClose} />
}

export default AddMemory

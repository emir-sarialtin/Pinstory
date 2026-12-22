import { useState } from 'react'
import { createMemory } from '../../services/memories.js'
import MemoryPopup from './MemoryPopup.jsx'

// what the "Anı ekle" button opens (/add). the screen behind it stays as it is
// place: a spot that was clicked on the globe, so the pin is already there
function AddMemory({ place, onClose, onSaved }) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function save(fields, photo) {
    setSaving(true)
    setError('')
    createMemory(fields, photo)
      .then(onSaved)
      .catch((err) => {
        setError(err.message)
        setSaving(false)
      })
  }

  return <MemoryPopup location={place} saving={saving} error={error} onSave={save} onCancel={onClose} />
}

export default AddMemory

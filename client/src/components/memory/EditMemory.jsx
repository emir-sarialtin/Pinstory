import { useState } from 'react'
import { updateMemory } from '../../services/memories.js'
import MemoryPopup from './MemoryPopup.jsx'

// the "Yeni anı" window again, but filled with a memory that already exists.
// onSaved gets the memory as the server saved it
function EditMemory({ memory, onClose, onSaved }) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function save(fields, photo) {
    setSaving(true)
    setError('')
    updateMemory(memory.id, fields, photo)
      .then(onSaved)
      .catch((err) => {
        setError(err.message)
        setSaving(false)
      })
  }

  return <MemoryPopup memory={memory} saving={saving} error={error} onSave={save} onCancel={onClose} />
}

export default EditMemory

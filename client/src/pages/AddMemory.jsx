import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import MemoryTopbar from '../components/memory/MemoryTopbar.jsx'
import MemoryForm from '../components/memory/MemoryForm.jsx'
import { createMemory } from '../services/memories.js'
import '../components/memory/memory.css'

// "Anı ekle" page: the full form with a small map to pick the place (issue #3).
// After saving, the new memory opens as a card and its emotion animation plays.
function AddMemory() {
  const navigate = useNavigate()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function save(fields, photo) {
    setSaving(true)
    setError('')
    try {
      const memory = await createMemory(fields, photo)
      navigate('/memories/' + memory.id, { replace: true, state: { justCreated: true } })
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  return (
    <div className="mc-page mc-scope">
      <MemoryTopbar />
      <main className="mc-main mc-main-narrow">
        <MemoryForm saving={saving} error={error} onSave={save} onCancel={() => navigate(-1)} />
      </main>
    </div>
  )
}

export default AddMemory

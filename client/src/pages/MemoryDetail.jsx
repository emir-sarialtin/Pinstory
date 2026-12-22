import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import MemoryTopbar from '../components/memory/MemoryTopbar.jsx'
import MemoryCard from '../components/memory/MemoryCard.jsx'
import MemoryForm from '../components/memory/MemoryForm.jsx'
import { isOwnMemory } from '../components/memory/memoryUtils.js'
import { deleteMemory, getMemory, updateMemory } from '../services/memories.js'
import '../components/memory/memory.css'

// one memory on its own page: opened from the timeline or right after it is created (issue #3)
function MemoryDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const justCreated = useLocation().state?.justCreated
  const [memory, setMemory] = useState(null)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  useEffect(() => {
    let ignore = false
    setMemory(null)
    setError('')
    getMemory(id)
      .then((m) => !ignore && setMemory(m))
      .catch((err) => !ignore && setError(err.message))
    return () => {
      ignore = true
    }
  }, [id])

  async function save(fields, photo) {
    setSaving(true)
    setSaveError('')
    try {
      setMemory(await updateMemory(memory.id, fields, photo))
      setEditing(false)
    } catch (err) {
      setSaveError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    try {
      await deleteMemory(memory.id)
      navigate('/memories', { replace: true })
    } catch (err) {
      setError(err.message)
    }
  }

  const own = memory && isOwnMemory(memory)

  return (
    <div className="mc-page mc-scope">
      <MemoryTopbar />
      <main className="mc-main mc-main-narrow">
        <p>
          <Link to="/memories">← Anılarım</Link>
        </p>
        {justCreated && !editing && memory && <p className="mc-banner">Anın haritaya iğnelendi.</p>}
        {error && <p className="mc-error">{error}</p>}
        {!memory && !error && <p className="mc-empty">Yükleniyor…</p>}

        {memory && memory.locked && (
          <p className="mc-empty">Bu bir zaman kapsülü. {memory.opensOn} tarihinde açılacak.</p>
        )}

        {memory &&
          !memory.locked &&
          (editing ? (
            <MemoryForm
              memory={memory}
              saving={saving}
              error={saveError}
              onSave={save}
              onCancel={() => setEditing(false)}
              showPicker
            />
          ) : (
            <MemoryCard
              memory={memory}
              onEdit={own ? () => setEditing(true) : undefined}
              onDelete={own ? remove : undefined}
              extra={
                <Link
                  className="mc-link"
                  to="/map"
                  state={{ center: [memory.lat, memory.lng], zoom: 15, selectId: memory.id }}
                >
                  Haritada gör
                </Link>
              }
            />
          ))}
      </main>
    </div>
  )
}

export default MemoryDetail

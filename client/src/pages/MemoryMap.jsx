import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import MarkerClusterGroup from 'react-leaflet-cluster'
import 'leaflet/dist/leaflet.css'
import 'react-leaflet-cluster/dist/assets/MarkerCluster.css'
import KeepSelectedVisible from '../components/memoryMap/KeepSelectedVisible.jsx'
import { getMemories } from '../services/api.js'
import { createMemory, deleteMemory, updateMemory } from '../services/memories.js'
import { pinIcon, clusterIcon } from '../components/memoryMap/pinIcon.js'
import { EMPTY_FILTERS, filterMemories, getFilterOptions } from '../components/memoryMap/memoryFilters.js'
import MemoryFilters from '../components/memoryMap/MemoryFilters.jsx'
import MemoryCard from '../components/memory/MemoryCard.jsx'
import MemoryForm from '../components/memory/MemoryForm.jsx'
import { isOwnMemory } from '../components/memory/memoryUtils.js'
import '../components/memory/memory.css'
import '../components/memoryMap/memoryMap.css'

const IZMIR = [38.42, 27.14]

// clicking on empty map puts a temporary pin there
function ClickToPlace({ onPlace }) {
  useMapEvents({
    click(e) {
      onPlace({ lat: e.latlng.lat, lng: e.latlng.lng })
    },
  })
  return null
}

// zoom so every visible memory fits; runs when the data or the filters change
function FitToMemories({ memories, fitKey }) {
  const map = useMap()

  useEffect(() => {
    if (memories.length === 0) return
    if (memories.length === 1) {
      map.flyTo([memories[0].lat, memories[0].lng], 13, { duration: 0.8 })
      return
    }
    map.flyToBounds(
      memories.map((m) => [m.lat, m.lng]),
      { padding: [60, 60], maxZoom: 13, duration: 0.8 },
    )
    // only refit when fitKey changes, not when a memory is added
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, map])

  return null
}

// "Haritada gör" from a memory page: open that memory once the pins are loaded.
// Declared after FitToMemories so its move wins over the fit.
function FocusMemory({ memory, loading }) {
  const map = useMap()
  const done = useRef(false)

  useEffect(() => {
    if (loading || !memory || done.current) return
    done.current = true
    map.flyTo([memory.lat, memory.lng], 15, { duration: 0.8 })
  }, [memory, loading, map])

  return null
}

// the main map screen: the user's memories as pushpins
function MemoryMap() {
  const token = localStorage.getItem('token')
  const [demo, setDemo] = useState(!token)

  const [memories, setMemories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filters, setFilters] = useState(EMPTY_FILTERS)

  const [selectedId, setSelectedId] = useState(null)
  const [draft, setDraft] = useState(null) // { lat, lng } of a clicked spot
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(false) // editing the selected memory in the panel
  const [formError, setFormError] = useState('')
  const focusId = useLocation().state?.selectId

  useEffect(() => {
    // if the checkbox is toggled again before the answer comes, ignore the old answer
    let ignore = false
    setLoading(true)
    setError('')
    setSelectedId(null)
    getMemories({ demo, token })
      .then((list) => {
        if (ignore) return
        setMemories(list.filter((m) => !m.locked))
        if (!demo && focusId != null) setSelectedId(focusId)
      })
      .catch(() => {
        if (ignore) return
        setMemories([]) // do not keep showing the previous (e.g. demo) pins under an error
        setError(demo ? 'Anılar yüklenemedi. Sunucu çalışıyor mu?' : 'Anıların yüklenemedi.')
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })
    return () => {
      ignore = true
    }
  }, [demo, token]) // eslint-disable-line react-hooks/exhaustive-deps

  const options = useMemo(() => getFilterOptions(memories), [memories])
  const visible = useMemo(() => filterMemories(memories, filters), [memories, filters])
  const selected = memories.find((m) => m.id === selectedId) || null

  function placeDraft(location) {
    if (formOpen) {
      // while the new-memory form is open, a click only moves its pin
      setDraft(location)
      return
    }
    setSelectedId(null)
    setEditing(false)
    setDraft(location)
  }

  function cancelDraft() {
    setDraft(null)
    setFormOpen(false)
    setFormError('')
  }

  const [saving, setSaving] = useState(false)

  // new memory from the map (demo: only kept in the page)
  async function saveMemory(fields, photo) {
    if (saving) return
    setSaving(true)
    setFormError('')
    try {
      const memory = demo
        ? { id: 'local-' + Date.now(), district: null, city: null, photoUrl: null, ...fields }
        : await createMemory(fields, photo)
      setMemories((list) => [...list, memory])
      // clear the filters only if they would hide the new pin
      if (filterMemories([memory], filters).length === 0) setFilters(EMPTY_FILTERS)
      cancelDraft()
      setSelectedId(memory.id)
    } catch (err) {
      setFormError(err.message || 'Anı kaydedilemedi. Giriş yaptığından emin ol.')
    } finally {
      setSaving(false)
    }
  }

  async function saveEdit(fields, photo) {
    setSaving(true)
    setFormError('')
    try {
      const updated = await updateMemory(selected.id, fields, photo)
      setMemories((list) => list.map((m) => (m.id === updated.id ? updated : m)))
      setEditing(false)
    } catch (err) {
      setFormError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function removeSelected() {
    try {
      await deleteMemory(selected.id)
      setMemories((list) => list.filter((m) => m.id !== selected.id))
      setSelectedId(null)
    } catch (err) {
      setError(err.message)
    }
  }

  const canChange = selected && !demo && isOwnMemory(selected)
  const panelOpen = formOpen || selected

  return (
    <main className="mm-page">
      <header className="mm-header">
        <Link to="/" className="mm-logo">
          Pinstory
        </Link>
        <MemoryFilters
          options={options}
          filters={filters}
          onChange={(f) => {
            setFilters(f)
            setSelectedId(null)
          }}
          shown={visible.length}
          total={memories.length}
        />
        <label className="mm-demo">
          <input
            type="checkbox"
            disabled={saving || !token}
            checked={demo}
            onChange={(e) => setDemo(e.target.checked)}
          />
          Örnek anılar
        </label>
      </header>

      <div className="mm-body">
        <MapContainer center={IZMIR} zoom={11} className="mm-map" zoomControl={false}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
            url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
            subdomains="abcd"
            maxZoom={19}
          />
          <ClickToPlace onPlace={placeDraft} />
          <KeepSelectedVisible memory={selected} />
          <FitToMemories memories={visible} fitKey={JSON.stringify(filters) + '|' + demo + '|' + loading} />
          <FocusMemory memory={memories.find((m) => m.id === focusId)} loading={loading} />

          <MarkerClusterGroup
            iconCreateFunction={clusterIcon}
            showCoverageOnHover={false}
            maxClusterRadius={45}
          >
            {visible.map((m) => (
              <Marker
                key={m.id}
                position={[m.lat, m.lng]}
                icon={pinIcon(m.emotion, { active: m.id === selectedId })}
                title={m.title}
                eventHandlers={{
                  click: () => {
                    cancelDraft()
                    setEditing(false)
                    setSelectedId(m.id)
                  },
                }}
              />
            ))}
          </MarkerClusterGroup>

          {draft && (
            <Marker
              position={[draft.lat, draft.lng]}
              icon={pinIcon(null, { draft: true })}
              eventHandlers={{ add: (e) => e.target.openPopup() }}
            >
              <Popup closeButton={false} autoClose={false} closeOnClick={false}>
                <div className="mm-popup">
                  <button className="mm-button" onClick={() => setFormOpen(true)}>
                    Buraya anı ekle
                  </button>
                  <button className="mm-link" onClick={cancelDraft}>
                    Vazgeç
                  </button>
                </div>
              </Popup>
            </Marker>
          )}
        </MapContainer>

        {loading && <p className="mm-status">Anılar yükleniyor…</p>}
        {error && <p className="mm-status mm-error">{error}</p>}
        {!loading && !error && memories.length === 0 && (
          <p className="mm-status">Henüz anın yok. Haritada bir yere tıklayıp ilk anını ekle!</p>
        )}
        {!loading && memories.length > 0 && visible.length === 0 && (
          <p className="mm-status">Bu filtrelere uyan anı yok.</p>
        )}

        {panelOpen && (
          <aside className="mm-panel">
            {formOpen && draft ? (
              <MemoryForm
                key="new"
                demo={demo}
                saving={saving}
                error={formError}
                location={draft}
                onSave={saveMemory}
                onCancel={cancelDraft}
              />
            ) : editing && canChange ? (
              <MemoryForm
                key={'edit-' + selected.id}
                memory={selected}
                saving={saving}
                error={formError}
                onSave={saveEdit}
                onCancel={() => {
                  setEditing(false)
                  setFormError('')
                }}
                showPicker
              />
            ) : (
              <MemoryCard
                key={selected.id}
                memory={selected}
                compactMusic
                onClose={() => setSelectedId(null)}
                onEdit={canChange ? () => setEditing(true) : undefined}
                onDelete={canChange ? removeSelected : undefined}
                extra={
                  !demo && (
                    <Link className="mc-link" to={'/memories/' + selected.id}>
                      Anı sayfasını aç
                    </Link>
                  )
                }
              />
            )}
          </aside>
        )}
      </div>
    </main>
  )
}

export default MemoryMap

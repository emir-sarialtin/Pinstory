import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import MarkerClusterGroup from 'react-leaflet-cluster'
import 'leaflet/dist/leaflet.css'
import 'react-leaflet-cluster/dist/assets/MarkerCluster.css'
import KeepSelectedVisible from '../components/memoryMap/KeepSelectedVisible.jsx'
import { getMemories } from '../services/api.js'
import { createMemory } from '../services/memories.js'
import { pinIcon, clusterIcon } from '../components/memoryMap/pinIcon.js'
import { EMPTY_FILTERS, filterMemories, getFilterOptions } from '../components/memoryMap/memoryFilters.js'
import MemoryFilters from '../components/memoryMap/MemoryFilters.jsx'
import MemoryPreview from '../components/memoryMap/MemoryPreview.jsx'
import MemoryPopup from '../components/memory/MemoryPopup.jsx'
import Navbar from '../components/layout/Navbar.jsx'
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

// zoom so every visible memory fits; runs when the data or the filters change.
// skipFirst: we came from the globe and already look at the right place
function FitToMemories({ memories, fitKey, skipFirst }) {
  const map = useMap()
  const skip = useRef(skipFirst)

  useEffect(() => {
    if (memories.length === 0) return
    if (skip.current) {
      skip.current = false
      return
    }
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

// the main map screen: the user's memories as pushpins
function MemoryMap() {
  const token = localStorage.getItem('token')
  // the globe on the home page sends { center, zoom, demo } when it is zoomed in
  const start = useLocation().state
  const [demo, setDemo] = useState(!token || Boolean(start?.demo))

  const [memories, setMemories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filters, setFilters] = useState(EMPTY_FILTERS)

  const [selectedId, setSelectedId] = useState(null)
  const [draft, setDraft] = useState(null) // { lat, lng } of a clicked spot
  const [formOpen, setFormOpen] = useState(false)
  const [formError, setFormError] = useState('')

  useEffect(() => {
    // if the checkbox is toggled again before the answer comes, ignore the old answer
    let ignore = false
    setLoading(true)
    setError('')
    setSelectedId(null)
    getMemories({ demo, token })
      .then((list) => {
        if (!ignore) setMemories(list.filter((m) => !m.locked))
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
  }, [demo, token])

  const options = useMemo(() => getFilterOptions(memories), [memories])
  const visible = useMemo(() => filterMemories(memories, filters), [memories, filters])
  const selected = memories.find((m) => m.id === selectedId) || null

  function placeDraft(location) {
    setSelectedId(null)
    setFormOpen(false)
    setDraft(location)
  }

  function cancelDraft() {
    setDraft(null)
    setFormOpen(false)
    setFormError('')
  }

  // show a new pin and open its card
  function addToMap(memory) {
    setMemories((list) => [...list, memory])
    // clear the filters only if they would hide the new pin
    setFilters((f) => (filterMemories([memory], f).length === 0 ? EMPTY_FILTERS : f))
    setSelectedId(memory.id)
  }

  // a memory was saved with the "Anı ekle" button in the menu
  useEffect(() => {
    function onAdded(e) {
      setDemo(false)
      addToMap(e.detail)
    }
    window.addEventListener('memory-added', onAdded)
    return () => window.removeEventListener('memory-added', onAdded)
  }, [])

  const [saving, setSaving] = useState(false)
  // new memory from a click on the map (demo: only kept in the page)
  async function saveMemory(fields, photo) {
    if (saving) return
    setSaving(true)
    setFormError('')
    try {
      const memory = demo
        ? { id: 'local-' + Date.now(), district: null, city: null, photoUrl: null, ...fields }
        : await createMemory(fields, photo)
      cancelDraft()
      addToMap(memory)
    } catch (err) {
      setFormError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="mm-page">
      <Navbar />
      <header className="mm-header">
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
        <MapContainer
          center={start?.center || IZMIR}
          zoom={start?.zoom || 11}
          className="mm-map"
          zoomControl={false}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
            url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
            subdomains="abcd"
            maxZoom={19}
          />
          <ClickToPlace onPlace={placeDraft} />
          <KeepSelectedVisible memory={selected} />
          <FitToMemories
            memories={visible}
            fitKey={JSON.stringify(filters) + '|' + demo + '|' + loading}
            skipFirst={Boolean(start?.center)}
          />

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

        {token && (
          <Link to="/" className="mm-back">
            Küreye dön
          </Link>
        )}

        {loading && <p className="mm-status">Anılar yükleniyor…</p>}
        {error && <p className="mm-status mm-error">{error}</p>}
        {!loading && !error && memories.length === 0 && (
          <p className="mm-status">Henüz anın yok. Haritada bir yere tıklayıp ilk anını ekle!</p>
        )}
        {!loading && memories.length > 0 && visible.length === 0 && (
          <p className="mm-status">Bu filtrelere uyan anı yok.</p>
        )}

        {selected && (
          <aside className="mm-panel">
            <MemoryPreview memory={selected} onClose={() => setSelectedId(null)} />
          </aside>
        )}
      </div>

      {formOpen && draft && (
        <MemoryPopup
          demo={demo}
          location={draft}
          saving={saving}
          error={formError}
          onSave={saveMemory}
          onCancel={cancelDraft}
        />
      )}
    </main>
  )
}

export default MemoryMap

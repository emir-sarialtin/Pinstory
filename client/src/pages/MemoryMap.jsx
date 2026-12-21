import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import MarkerClusterGroup from 'react-leaflet-cluster'
import 'leaflet/dist/leaflet.css'
import 'react-leaflet-cluster/dist/assets/MarkerCluster.css'
import { api, getMemories } from '../services/api.js'
import { pinIcon, clusterIcon } from '../components/memoryMap/pinIcon.js'
import { EMPTY_FILTERS, filterMemories, getFilterOptions } from '../components/memoryMap/memoryFilters.js'
import MemoryFilters from '../components/memoryMap/MemoryFilters.jsx'
import MemoryPreview from '../components/memoryMap/MemoryPreview.jsx'
import NewMemoryForm from '../components/memoryMap/NewMemoryForm.jsx'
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
      { padding: [60, 60], maxZoom: 13, duration: 0.8 }
    )
    // only refit when fitKey changes, not when a memory is added
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, map])

  return null
}

// move the map so the selected pin is not hidden behind the card
// (card is on the right on desktop, at the bottom on phones)
function KeepSelectedVisible({ memory }) {
  const map = useMap()

  useEffect(() => {
    if (!memory) return
    const size = map.getSize()
    const narrow = size.x < 640
    const pin = map.latLngToContainerPoint([memory.lat, memory.lng])
    const target = narrow ? { x: size.x / 2, y: size.y * 0.22 } : { x: (size.x - 340) / 2, y: size.y / 2 }
    // only move if the pin is under the card
    const hidden = narrow ? pin.y > size.y * 0.4 : pin.x > size.x - 360
    if (hidden) map.panBy([pin.x - target.x, pin.y - target.y], { duration: 0.5 })
  }, [memory, map])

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

  useEffect(() => {
    // if the checkbox is toggled again before the answer comes, ignore the old answer
    let ignore = false
    setLoading(true)
    setError('')
    setSelectedId(null)
    getMemories({ demo, token })
      .then((list) => {
        if (!ignore) setMemories(list.filter(m=>!m.locked))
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
  }

  const [saving,setSaving]=useState(false)
  async function saveMemory(data) {
    if (saving) return
    setSaving(true)
    setError('')
    try {
      const memory = !demo ? await api("memories","POST",data) : {
        id: 'local-' + Date.now(),
        placeName: null,
        district: null,
        city: null,
        photoUrl: null,
        tags: [],
        ...data,
      }
      setMemories((list) => [...list, memory])
      // clear the filters only if they would hide the new pin
      if (filterMemories([memory], filters).length === 0) setFilters(EMPTY_FILTERS)
      cancelDraft()
      setSelectedId(memory.id)
    } catch {
      setError("Anı kaydedilemedi. Giriş yaptığından emin ol.")
    } finally { setSaving(false) }
  }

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
          <input type="checkbox" disabled={saving || !token} checked={demo} onChange={(e) => setDemo(e.target.checked)} />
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

          <MarkerClusterGroup iconCreateFunction={clusterIcon} showCoverageOnHover={false} maxClusterRadius={45}>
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
              <NewMemoryForm location={draft} onSave={saveMemory} onCancel={cancelDraft} />
            ) : (
              <MemoryPreview memory={selected} onClose={() => setSelectedId(null)} />
            )}
          </aside>
        )}
      </div>
    </main>
  )
}

export default MemoryMap

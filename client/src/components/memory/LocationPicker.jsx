import { useEffect, useState } from 'react'
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { searchPlaces } from '../../services/places.js'
import { pinIcon } from '../memoryMap/pinIcon.js'
import '../memoryMap/memoryMap.css' // the pin is drawn there

const IZMIR = [38.42, 27.14]

function ClickToMove({ onChange }) {
  useMapEvents({
    click(e) {
      onChange({ lat: e.latlng.lat, lng: e.latlng.lng })
    },
  })
  return null
}

// go to the place picked from the search results
function FlyTo({ target }) {
  const map = useMap()
  useEffect(() => {
    if (target) map.setView([target.lat, target.lng], 14)
  }, [target, map])
  return null
}

// the place of a memory: a name to search (or just to keep) + a small map with the pin.
// value: { lat, lng } or null. name: what the user calls this place
function LocationPicker({ id, value, onChange, name, onNameChange, emotion, invalid }) {
  const [results, setResults] = useState(null) // null = no search yet
  const [status, setStatus] = useState('')
  const [target, setTarget] = useState(null)

  function search() {
    if (!name.trim()) return setStatus('Önce bir yer adı yaz.')
    setStatus('Aranıyor…')
    setResults(null)
    searchPlaces(name.trim())
      .then((list) => {
        setResults(list)
        setStatus(list.length ? '' : 'Bu adla bir yer bulunamadı. Haritada tıklayarak seçebilirsin.')
      })
      .catch(() => setStatus('Arama şu an çalışmıyor. Haritada tıklayarak seçebilirsin.'))
  }

  function pick(place) {
    onNameChange(place.name.slice(0, 120))
    onChange({ lat: place.lat, lng: place.lng })
    setTarget(place)
    setResults(null)
    setStatus('')
  }

  return (
    <div className="grid gap-2">
      <div className="flex gap-2">
        <input
          id={id}
          className="field"
          value={name}
          onChange={(e) => {
            onNameChange(e.target.value)
            setStatus('')
          }}
          onKeyDown={(e) => {
            // enter searches the place, it should not send the whole form
            if (e.key === 'Enter') {
              e.preventDefault()
              search()
            }
          }}
          placeholder="Kordon, İzmir"
          maxLength={120}
          autoComplete="off"
          aria-invalid={invalid}
          aria-describedby={id + '-hint'}
        />
        <button type="button" className="btn btn-card btn-line" onClick={search}>
          Bul
        </button>
      </div>

      {results?.length > 0 && (
        <ul className="overflow-hidden rounded-md border border-edge">
          {results.map((p) => (
            <li key={p.id} className="border-b border-shallow last:border-0">
              <button
                type="button"
                className="min-h-11 w-full cursor-pointer px-3 py-2 text-left hover:bg-shallow"
                onClick={() => pick(p)}
              >
                <span className="block font-semibold">{p.name}</span>
                <span className="block truncate text-sm text-muted">{p.address}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <MapContainer
        center={value ? [value.lat, value.lng] : IZMIR}
        zoom={value ? 13 : 10}
        className={'mp-map' + (invalid ? ' is-invalid' : '')}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
          subdomains="abcd"
          maxZoom={19}
        />
        <ClickToMove onChange={onChange} />
        <FlyTo target={target} />
        {value && (
          <Marker
            position={[value.lat, value.lng]}
            icon={pinIcon(emotion || null, { active: true })}
            draggable
            eventHandlers={{
              dragend: (e) => {
                const p = e.target.getLatLng()
                onChange({ lat: p.lat, lng: p.lng })
              },
            }}
          />
        )}
      </MapContainer>

      <p id={id + '-hint'} role="status" className="text-sm text-muted">
        {status ||
          (value
            ? 'Raptiye takıldı. Yerini sürükleyerek düzeltebilirsin.'
            : 'Yer adını yazıp Bul’a bas ya da haritada tıkla.')}
      </p>
    </div>
  )
}

export default LocationPicker

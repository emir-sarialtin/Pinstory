import { MapContainer, Marker, TileLayer, useMapEvents } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { pinIcon } from '../memoryMap/pinIcon.js'

function ClickToMove({ onChange }) {
  useMapEvents({
    click(e) {
      onChange({ lat: e.latlng.lat, lng: e.latlng.lng })
    },
  })
  return null
}

// small map inside the form: click (or drag the pin) to choose where the memory happened
function LocationPicker({ value, onChange, emotion }) {
  return (
    <div className="mc-picker">
      <MapContainer
        center={value ? [value.lat, value.lng] : [38.42, 27.14]}
        zoom={value ? 13 : 10}
        className="mc-picker-map"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
          subdomains="abcd"
          maxZoom={19}
        />
        <ClickToMove onChange={onChange} />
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
      <p className="mc-hint">
        {value
          ? '📍 ' +
            value.lat.toFixed(4) +
            ', ' +
            value.lng.toFixed(4) +
            ' · iğneyi sürükleyerek düzeltebilirsin'
          : 'Haritada anının yerine tıkla.'}
      </p>
    </div>
  )
}

export default LocationPicker

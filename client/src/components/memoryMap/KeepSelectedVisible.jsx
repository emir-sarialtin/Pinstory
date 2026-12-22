import { useEffect } from 'react'
import { useMap } from 'react-leaflet'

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

export default KeepSelectedVisible

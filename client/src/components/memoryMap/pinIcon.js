import L from 'leaflet'
import { emotionOf } from '../yearReview/emotions.js'

// pushpin marker drawn with css (see memoryMap.css), colored by emotion.
// icons are cached so leaflet does not rebuild them on every render
const cache = new Map()

export function pinIcon(emotion, { active = false, draft = false } = {}) {
  const key = emotion + '|' + active + '|' + draft
  if (!cache.has(key)) {
    const color = draft ? '#3b2a1e' : emotionOf(emotion).color
    cache.set(
      key,
      L.divIcon({
        className: 'mm-pin' + (active ? ' is-active' : '') + (draft ? ' is-draft' : ''),
        html: '<span class="mm-pin-head" style="--pin-color:' + color + '"></span><span class="mm-pin-needle"></span>',
        iconSize: [28, 40],
        iconAnchor: [14, 38], // tip of the needle sits on the location
        popupAnchor: [0, -36],
      })
    )
  }
  return cache.get(key)
}

// the circle shown instead of many pins when zoomed out
export function clusterIcon(cluster) {
  const count = cluster.getChildCount()
  const size = count < 10 ? 38 : count < 50 ? 46 : 54
  return L.divIcon({
    className: 'mm-cluster',
    html: '<span>' + count + '</span>',
    iconSize: [size, size],
  })
}

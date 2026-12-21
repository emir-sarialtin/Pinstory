// Finds district (ilçe) and city from lat/lng with OpenStreetMap's free
// Nominatim service. Call it when a memory is created or moved, and save
// the result in memories.district / memories.city.
// Nominatim rules: max 1 request per second and a real User-Agent.

let nextRequest = 0
const cache = new Map()

function reverseGeocode(lat, lng) {
  // ~100 m precision is enough for a district, and makes the cache useful
  const key = lat.toFixed(3) + ',' + lng.toFixed(3)
  if (cache.has(key)) return Promise.resolve(cache.get(key))

  const url =
    'https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=12&accept-language=tr' +
    '&lat=' +
    lat +
    '&lon=' +
    lng

  if (process.env.GEOCODE === 'off' || Date.now() < nextRequest) return Promise.resolve({})
  nextRequest = Date.now() + 1050
  return (
    fetch(url, {
      signal: AbortSignal.timeout(3500),
      headers: { 'User-Agent': 'Pinstory student project (SE 3355)' },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then(function (data) {
        const a = (data && data.address) || {}
        const result = {
          district: a.town || a.city_district || a.district || a.county || a.suburb || null,
          city: a.province || a.city || a.state || null,
        }
        cache.set(key, result)
        return result
      })
      // geocoding is a nice extra, a memory must still save if it fails
      .catch(() => ({ district: null, city: null }))
  )
}

module.exports = { reverseGeocode }

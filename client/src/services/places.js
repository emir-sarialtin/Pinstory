// find a place by name with OpenStreetMap's free search (Nominatim).
// their rule: no search while typing, so we only call this when the user asks for it
export function searchPlaces(text) {
  const url =
    'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=4&accept-language=tr&q=' +
    encodeURIComponent(text)

  return fetch(url).then((res) => {
    if (!res.ok) throw new Error('place search failed: ' + res.status)
    return res.json().then((list) =>
      list.map((p) => ({
        id: p.place_id,
        name: p.name || p.display_name.split(',')[0],
        address: p.display_name,
        lat: Number(p.lat),
        lng: Number(p.lon),
      })),
    )
  })
}

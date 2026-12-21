const demoMemories = require('../data/demoMemories')

// database row -> what the frontend gets (same shape for demo and real data)
function toMemoryJson(row) {
  return {
    id: row.id,
    title: row.title,
    note: row.note,
    date: row.memory_date,
    lat: row.lat,
    lng: row.lng,
    placeName: row.place_name,
    district: row.district,
    city: row.city,
    emotion: row.emotion,
    tags: row.tags || [],
    people: row.people || [],
    photoUrl: row.photo_url,
    musicUrl: row.music_url || null,
    privacy: row.privacy || 'private',
  }
}

// GET /api/memories/demo -> sample memories for the map, no login or database needed
function getDemoMemories(req, res) {
  res.json(demoMemories.map(toMemoryJson))
}

module.exports = { getDemoMemories, toMemoryJson }

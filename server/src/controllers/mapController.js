const maps = require('../models/mapModel')
const { id, mapPrivacy, found } = require('../utils')

// GET /api/maps -> maps of the logged in user
async function getMaps(req, res) {
  res.json(await maps.getMaps(req.user.id))
}

// PATCH /api/maps/:id { privacy } -> 'public' (everyone) or 'friends' (only friends) can see the map and the profile
async function updateMap(req, res) {
  const map = await maps.setPrivacy(req.user.id, id(req.params.id), mapPrivacy(req.body?.privacy))
  res.json(found(map))
}

module.exports = { getMaps, updateMap }

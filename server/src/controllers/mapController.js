const maps = require('../models/mapModel')
const { id, privacy, found } = require('../utils')

// GET /api/maps -> maps of the logged in user
async function getMaps(req, res) {
  res.json(await maps.getMaps(req.user.id))
}

// PATCH /api/maps/:id { privacy } -> who can see the whole map
async function updateMap(req, res) {
  const map = await maps.setPrivacy(req.user.id, id(req.params.id), privacy(req.body?.privacy))
  res.json(found(map))
}

module.exports = { getMaps, updateMap }

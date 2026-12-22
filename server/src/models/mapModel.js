const db = require('../config/db')

function getMaps(ownerId) {
  return db
    .query('SELECT id,title,privacy FROM maps WHERE owner_id=$1 ORDER BY id', [ownerId])
    .then((result) => result.rows)
}

function setPrivacy(ownerId, mapId, privacy) {
  return db
    .query('UPDATE maps SET privacy=$3 WHERE owner_id=$1 AND id=$2 RETURNING id,title,privacy', [
      ownerId,
      mapId,
      privacy,
    ])
    .then((result) => result.rows[0])
}

// the map a memory goes on: the given one if it belongs to the user, or their first map
function getMapId(ownerId, mapId) {
  return db
    .query('SELECT id FROM maps WHERE owner_id=$1 AND ($2::int IS NULL OR id=$2) ORDER BY id LIMIT 1', [
      ownerId,
      mapId,
    ])
    .then((result) => result.rows[0]?.id)
}

module.exports = { getMaps, setPrivacy, getMapId }

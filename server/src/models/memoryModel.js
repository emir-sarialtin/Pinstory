const photos = require('../services/photos')
const db = require('../config/db')
const { TODAY } = require('../utils')

// time capsules that are still closed must not show up anywhere in the review
const NOT_SEALED = `(m.opens_on IS NULL OR (m.opens_on <= ${TODAY} AND m.owner_opened))`

// all memories of one user in one year, with tagged people as an array of names
function getMemoriesOfYear(userId, year) {
  const sql = `
    SELECT m.id, m.title, m.note, m.memory_date, m.lat, m.lng,
           m.place_name, m.district, m.city, m.emotion, m.tags, m.photo_url, m.music_url,
           COALESCE(
             array_agg(p.name ORDER BY p.name) FILTER (WHERE p.id IS NOT NULL),
             '{}'
           ) AS people
    FROM memories m
    LEFT JOIN memory_people mp ON mp.memory_id = m.id
    LEFT JOIN people p ON p.id = mp.person_id
    WHERE m.owner_id = $1
      AND ${NOT_SEALED}
      AND m.memory_date >= make_date($2, 1, 1)
      AND m.memory_date <  make_date($2 + 1, 1, 1)
    GROUP BY m.id
    ORDER BY m.memory_date`

  return db
    .query(sql, [userId, year])
    .then((result) =>
      Promise.all(
        result.rows.map(async (row) => ({ ...row, photo_url: await photos.sign(row.photo_url) })),
      ),
    )
}

// the years this user has memories in, newest first: [{ year, count }]
function getYears(userId) {
  const sql = `
    SELECT EXTRACT(YEAR FROM m.memory_date)::int AS year, COUNT(*)::int AS count
    FROM memories m
    WHERE m.owner_id = $1 AND ${NOT_SEALED}
    GROUP BY 1
    ORDER BY 1 DESC`

  return db.query(sql, [userId]).then((result) => result.rows)
}

// every memory the viewer is allowed to see. $1 is always the viewer.
// Sharing never overrides either privacy setting.
// locked: a time capsule that this viewer has not opened yet, also when its day has come.
// A capsule sent to a friend (recipient_id) is visible to that friend, and to others only after the owner opened it.
const VISIBLE = `SELECT m.*, COALESCE(author.display_name,author.username) AS owner_name,f.accepted AS is_friend,
 (SELECT COALESCE(display_name,username) FROM users WHERE id=m.recipient_id) AS recipient_name,
 (m.opens_on IS NOT NULL AND (m.opens_on>${TODAY} OR NOT CASE WHEN m.recipient_id=$1 THEN m.recipient_opened ELSE m.owner_opened END)) AS locked,
 m.opens_on-${TODAY} AS days_left,
 ARRAY(SELECT name FROM people p JOIN memory_people mp ON mp.person_id=p.id WHERE mp.memory_id=m.id ORDER BY name) AS people
 FROM memories m JOIN users author ON author.id=m.owner_id JOIN maps a ON a.id=m.map_id AND a.owner_id=m.owner_id
 LEFT JOIN friendships f ON f.accepted AND ((f.sender=$1 AND f.recipient=m.owner_id) OR (f.recipient=$1 AND f.sender=m.owner_id))
 WHERE (m.owner_id=$1 OR (m.recipient_id=$1 AND f.accepted) OR (
 (m.opens_on IS NULL OR (m.opens_on<=${TODAY} AND m.owner_opened))
 AND (a.privacy='public' OR (a.privacy='friends' AND f.accepted))
 AND (m.privacy='public' OR (m.privacy='friends' AND f.accepted))))`

// the map of one user, as far as the viewer may see it
function getMemoriesOfMap(viewerId, ownerId) {
  // capsules from friends belong to the viewer's own map
  return db
    .query(
      VISIBLE +
        ' AND CASE WHEN m.recipient_id=$1 THEN $1 ELSE m.owner_id END=$2 ORDER BY m.memory_date DESC,m.id DESC',
      [viewerId, ownerId],
    )
    .then((result) => result.rows)
}

// one memory, or nothing if the viewer may not see it.
// who narrows it down: 'owner' = only the viewer's own, 'friend' = only of a friend, 'ownerOrFriend' = both
const WHO = {
  anyone: '',
  owner: 'AND m.owner_id=$1',
  friend: 'AND f.accepted',
  ownerOrFriend: 'AND (m.owner_id=$1 OR f.accepted)',
}
function getMemory(viewerId, memoryId, who = 'anyone', client = db) {
  return client
    .query(VISIBLE + ' AND m.id=$2 ' + WHO[who], [viewerId, memoryId])
    .then((result) => result.rows[0])
}

// insert (memoryId is null) or update a memory, then set its people again.
// fields = { column: value }. gives the saved memory back, or nothing if there was no memory to update
function saveMemory(userId, memoryId, fields, people) {
  return db.transaction(async (client) => {
    const keys = Object.keys(fields)
    const params = keys.map((_, i) => '$' + (i + 2))
    // a closed capsule can not be changed
    const sql = memoryId
      ? `UPDATE memories SET (${keys})=ROW(${params}) WHERE owner_id=$1 AND id=$${keys.length + 2} AND (opens_on IS NULL OR opens_on<=${TODAY}) RETURNING id`
      : `INSERT INTO memories(owner_id,${keys}) VALUES($1,${params}) RETURNING id`
    const values = [userId, ...Object.values(fields)]
    if (memoryId) values.push(memoryId)
    const saved = (await client.query(sql, values)).rows[0]
    if (!saved) return undefined

    await client.query('DELETE FROM memory_people WHERE memory_id=$1', [saved.id])
    for (const name of people)
      await client.query(
        `WITH person AS (INSERT INTO people(owner_id,name) VALUES($1,$2) ON CONFLICT(owner_id,name) DO UPDATE SET name=excluded.name RETURNING id)
 INSERT INTO memory_people(memory_id,person_id) SELECT $3,id FROM person`,
        [userId, name, saved.id],
      )
    return getMemory(userId, saved.id, 'anyone', client)
  })
}

// a capsule has two seals: one for the owner and one for the friend who got it
function openCapsule(memoryId, forRecipient) {
  const side = forRecipient ? 'recipient_opened' : 'owner_opened'
  return db.query(`UPDATE memories SET ${side}=true WHERE id=$1`, [memoryId])
}

// a friend who got this capsule only takes it off their own map
function removeGift(memoryId, recipientId) {
  return db
    .query('UPDATE memories SET recipient_id=NULL WHERE id=$1 AND recipient_id=$2 RETURNING id', [
      memoryId,
      recipientId,
    ])
    .then((result) => result.rows[0])
}

function deleteMemory(memoryId, ownerId) {
  return db
    .query('DELETE FROM memories WHERE id=$1 AND owner_id=$2 RETURNING id', [memoryId, ownerId])
    .then((result) => result.rows[0])
}

module.exports = {
  VISIBLE,
  getMemoriesOfYear,
  getYears,
  getMemoriesOfMap,
  getMemory,
  saveMemory,
  openCapsule,
  removeGift,
  deleteMemory,
}

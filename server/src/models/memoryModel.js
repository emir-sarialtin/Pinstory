const photos = require('../services/photos')
const videos = require('../services/videos')
const db = require('../config/db')
const { TODAY, DUE } = require('../utils')

// time capsules that are still closed must not show up anywhere in the review
const NOT_SEALED = `(m.opens_on IS NULL OR (${DUE} AND m.owner_opened))`

// shared memories of a friend that this user ($1) joined are part of their year too.
// if they told it in their own words, the review uses their text, photo, song and emotion
const MY_SHARE = `LEFT JOIN participation s ON s.memory_id = m.id AND s.kind = 'shared' AND s.approved
      AND s.user_id = $1 AND s.user_id <> m.owner_id`
const mine = (column) => `CASE WHEN s.own_view THEN s.${column} ELSE m.${column} END AS ${column}`

// all memories of one user in one year, with tagged people as an array of names
function getMemoriesOfYear(userId, year) {
  const sql = `
    SELECT m.id, m.title, m.memory_date, m.lat, m.lng, m.place_name, m.district, m.city, m.tags,
           ${mine('note')}, ${mine('emotion')}, ${mine('photo_url')}, ${mine('music_url')},
           COALESCE(
             array_agg(p.name ORDER BY p.name) FILTER (WHERE p.id IS NOT NULL),
             '{}'
           ) AS people
    FROM memories m
    LEFT JOIN memory_people mp ON mp.memory_id = m.id
    LEFT JOIN people p ON p.id = mp.person_id
    ${MY_SHARE}
    WHERE (m.owner_id = $1 OR s.user_id IS NOT NULL)
      AND ${NOT_SEALED}
      AND m.memory_date >= make_date($2, 1, 1)
      AND m.memory_date <  make_date($2 + 1, 1, 1)
    GROUP BY m.id, s.own_view, s.note, s.emotion, s.photo_url, s.music_url
    ORDER BY m.memory_date`

  return db
    .query(sql, [userId, year])
    .then((result) =>
      Promise.all(
        result.rows.map(async (row) => ({
          ...row,
          photo_url: await photos.sign(row.photo_url),
          video_url: await videos.sign(row.photo_url),
        })),
      ),
    )
}

// the years this user has memories in, newest first: [{ year, count }]
function getYears(userId) {
  const sql = `
    SELECT EXTRACT(YEAR FROM m.memory_date)::int AS year, COUNT(*)::int AS count
    FROM memories m
    ${MY_SHARE}
    WHERE (m.owner_id = $1 OR s.user_id IS NOT NULL) AND ${NOT_SEALED}
    GROUP BY 1
    ORDER BY 1 DESC`

  return db.query(sql, [userId]).then((result) => result.rows)
}

// every memory the viewer is allowed to see. $1 is always the viewer.
// Sharing never overrides either privacy setting.
// locked: a time capsule that this viewer has not opened yet, also when its day has come (due).
// A capsule sent to a friend (recipient_id) is visible to that friend, and to others only after the owner opened it.
// s holds the partners of a shared memory: the friends who joined it and were approved, in the order they joined.
// each one has { id, name, ownView, note, photo, music, emotion }, the last four are their own side.
// A partner always sees the memory, everyone else only if the owner's own settings let them.
// my_share: the viewer asked to join this memory (false = waits for the owner, true = approved)
const IS_PARTNER = (user) =>
  `EXISTS (SELECT 1 FROM participation WHERE memory_id=m.id AND kind='shared' AND approved AND user_id=${user} AND user_id<>m.owner_id)`
const VISIBLE = `SELECT m.*, COALESCE(author.display_name,author.username) AS owner_name,f.accepted AS is_friend,
 author.allow_sharing AS owner_allows,COALESCE(s.partners,'[]') AS partners,
 (SELECT approved FROM participation WHERE memory_id=m.id AND kind='shared' AND user_id=$1 AND user_id<>m.owner_id) AS my_share,
 (SELECT COALESCE(display_name,username) FROM users WHERE id=m.recipient_id) AS recipient_name,
 (m.opens_on IS NOT NULL AND (NOT ${DUE} OR NOT CASE WHEN m.recipient_id=$1 THEN m.recipient_opened ELSE m.owner_opened END)) AS locked,
 m.opens_on-${TODAY} AS days_left, ${DUE} AS due,
 ARRAY(SELECT name FROM people p JOIN memory_people mp ON mp.person_id=p.id WHERE mp.memory_id=m.id ORDER BY name) AS people
 FROM memories m JOIN users author ON author.id=m.owner_id JOIN maps a ON a.id=m.map_id AND a.owner_id=m.owner_id
 LEFT JOIN friendships f ON f.accepted AND ((f.sender=$1 AND f.recipient=m.owner_id) OR (f.recipient=$1 AND f.sender=m.owner_id))
 LEFT JOIN LATERAL (SELECT json_agg(json_build_object('id',p.user_id,'name',COALESCE(u.display_name,u.username),'ownView',p.own_view,
   'note',p.note,'photo',p.photo_url,'music',p.music_url,'emotion',p.emotion) ORDER BY p.created_at,p.user_id) AS partners
  FROM participation p JOIN users u ON u.id=p.user_id
  WHERE p.memory_id=m.id AND p.kind='shared' AND p.approved AND p.user_id<>m.owner_id) s ON true
 WHERE (m.owner_id=$1 OR (m.recipient_id=$1 AND f.accepted) OR ${IS_PARTNER('$1')} OR (
 (m.opens_on IS NULL OR (${DUE} AND m.owner_opened))
 AND (a.privacy='public' OR (a.privacy='friends' AND f.accepted))
 AND (m.privacy='public' OR (m.privacy='friends' AND f.accepted))))`

// the map of one user, as far as the viewer may see it
// a shared memory is on the map of every partner too. there it is shown to the people who may see
// that map AND the memory itself (VISIBLE), so joining never opens a memory to more people
const MAY_SEE_MAP = `($1=$2 OR EXISTS (SELECT 1 FROM maps WHERE owner_id=$2 AND privacy='public')
 OR (EXISTS (SELECT 1 FROM maps WHERE owner_id=$2 AND privacy='friends') AND EXISTS (SELECT 1 FROM friendships WHERE accepted AND ((sender=$1 AND recipient=$2) OR (sender=$2 AND recipient=$1)))))`
function getMemoriesOfMap(viewerId, ownerId) {
  // capsules from friends belong to the viewer's own map
  return db
    .query(
      VISIBLE +
        ` AND (CASE WHEN m.recipient_id=$1 THEN $1 ELSE m.owner_id END=$2 OR (${IS_PARTNER('$2')} AND ${MAY_SEE_MAP}))
 ORDER BY m.memory_date DESC,m.id DESC`,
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
      ? `UPDATE memories m SET (${keys})=ROW(${params}) WHERE owner_id=$1 AND id=$${keys.length + 2} AND (opens_on IS NULL OR ${DUE}) RETURNING id`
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

// the hour of a memory and of a capsule is kept in two columns that were added later.
// on a database that does not have them yet the hour is just not saved
let timeColumns = false
async function hasTimeColumns() {
  if (!timeColumns)
    timeColumns = await db.query('SELECT memory_time, opens_time FROM memories WHERE false').then(
      () => true,
      () => false,
    )
  return timeColumns
}

// closed capsules this user made, the ones in orbit
function countCapsules(ownerId) {
  return db
    .query('SELECT count(*)::int AS count FROM memories WHERE owner_id=$1 AND opens_on IS NOT NULL AND NOT owner_opened', [ownerId])
    .then((result) => result.rows[0].count)
}

// memories of this user that have a video instead of a photo,
// and the videos on their own side of a shared memory
function countVideos(ownerId) {
  return db
    .query(
      `SELECT (SELECT count(*) FROM memories WHERE owner_id=$1 AND photo_url ~ '[.](mp4|webm)$')::int
            + (SELECT count(*) FROM participation WHERE user_id=$1 AND kind='shared' AND photo_url ~ '[.](mp4|webm)$')::int AS count`,
      [ownerId],
    )
    .then((result) => result.rows[0].count)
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
    .query('DELETE FROM memories WHERE id=$1 AND owner_id=$2 RETURNING id, photo_url', [memoryId, ownerId])
    .then((result) => result.rows[0])
}

module.exports = {
  VISIBLE,
  getMemoriesOfYear,
  getYears,
  getMemoriesOfMap,
  getMemory,
  saveMemory,
  hasTimeColumns,
  countCapsules,
  countVideos,
  openCapsule,
  removeGift,
  deleteMemory,
}

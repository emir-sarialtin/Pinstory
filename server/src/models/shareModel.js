const db = require('../config/db')
const { DUE } = require('../utils')

// a shared memory ("ortak anı") is a row in the participation table with kind 'shared':
// user_id is the friend who joined, the owner of the memory has to approve it first.
// own_view = false: both see the same memory. own_view = true: the friend tells it in their own words,
// note / photo_url / music_url / emotion of the row are their side of the memory.
// (kind 'there' is the old "I was there too" mark, nothing reads it any more)

const USER = 'u.id, u.username, COALESCE(u.display_name, u.username) AS name, u.avatar_url AS "avatarKey"'

// a friend asks to join. part = their own view, or null for the same view.
// asking again while the first request waits only changes the request
function request(memoryId, userId, part) {
  return db.query(
    `INSERT INTO participation(memory_id,user_id,kind,approved,answer_seen,own_view,note,photo_url,music_url,emotion)
     VALUES($1,$2,'shared',false,false,$3,$4,$5,$6,$7)
     ON CONFLICT(memory_id,user_id,kind) DO UPDATE SET own_view=excluded.own_view,note=excluded.note,
       photo_url=excluded.photo_url,music_url=excluded.music_url,emotion=excluded.emotion
     WHERE NOT participation.approved`,
    [memoryId, userId, Boolean(part), part?.note, part?.photoKey, part?.musicUrl, part?.emotion],
  )
}

// how many friends can join one memory. with the owner that is six people on one card
const MAX_PARTNERS = 5

// only the owner can approve. the memory is locked for a moment, so two approvals
// at the same time can not go over the limit
function approve(ownerId, memoryId, userId) {
  return db.transaction(async (client) => {
    await client.query('SELECT id FROM memories WHERE id=$1 AND owner_id=$2 FOR UPDATE', [memoryId, ownerId])
    const result = await client.query(
      `UPDATE participation p SET approved=true, answer_seen=false, created_at=now() FROM memories m
       WHERE p.memory_id=m.id AND m.owner_id=$1 AND m.id=$2 AND p.user_id=$3 AND p.kind='shared' AND NOT p.approved
         AND p.user_id<>m.owner_id AND (m.opens_on IS NULL OR ${DUE})
         AND (SELECT count(*) FROM participation o WHERE o.memory_id=m.id AND o.kind='shared' AND o.approved AND o.user_id<>m.owner_id) < $4
       RETURNING p.user_id`,
      [ownerId, memoryId, userId, MAX_PARTNERS],
    )
    // the memory is full now: the friends who still wait can not join it any more, so their requests go away
    if (result.rows[0])
      await client.query(
        `DELETE FROM participation p WHERE p.memory_id=$1 AND p.kind='shared' AND NOT p.approved
           AND (SELECT count(*) FROM participation o WHERE o.memory_id=$1 AND o.kind='shared' AND o.approved
                AND o.user_id<>(SELECT owner_id FROM memories WHERE id=$1)) >= $2`,
        [memoryId, MAX_PARTNERS],
      )
    return result.rows[0]
  })
}

// a partner writes (or changes) their own side. this also turns their "same view" into a view of their own
function savePart(memoryId, userId, part) {
  return db
    .query(
      `UPDATE participation p SET own_view=true,note=$3,photo_url=$4,music_url=$5,emotion=$6 FROM memories m
       WHERE m.id=p.memory_id AND p.memory_id=$1 AND p.user_id=$2 AND p.kind='shared' AND p.user_id<>m.owner_id
       RETURNING p.user_id`,
      [memoryId, userId, part.note, part.photoKey, part.musicUrl, part.emotion],
    )
    .then((result) => result.rows[0])
}

// who owns the memory of this request / shared memory
function getShare(memoryId, userId) {
  return db
    .query(
      `SELECT m.owner_id, p.user_id, p.approved, p.note, p.photo_url FROM participation p JOIN memories m ON m.id=p.memory_id
       WHERE p.memory_id=$1 AND p.user_id=$2 AND p.kind='shared' AND p.user_id<>m.owner_id`,
      [memoryId, userId],
    )
    .then((result) => result.rows[0])
}

// ends shared memories (and open requests). m = memory, p = the partner's row.
// a partner who told the memory in their own words keeps that side: it becomes a normal memory
// on their own map, only for them, with the same title, place and date.
// gives the rows that ended: { user_id, photo_url, kept }. kept = it lives on as that memory
async function end(where, params, client) {
  await client.query(
    `INSERT INTO memories(map_id,owner_id,title,note,memory_date,lat,lng,place_name,district,city,emotion,photo_url,music_url,privacy)
     SELECT (SELECT id FROM maps WHERE owner_id=p.user_id ORDER BY id LIMIT 1),p.user_id,m.title,p.note,m.memory_date,
            m.lat,m.lng,m.place_name,m.district,m.city,p.emotion,p.photo_url,p.music_url,'private'
     FROM participation p JOIN memories m ON m.id=p.memory_id
     WHERE p.kind='shared' AND p.approved AND p.own_view AND p.user_id<>m.owner_id AND ${where}`,
    params,
  )
  const result = await client.query(
    `DELETE FROM participation p USING memories m WHERE m.id=p.memory_id AND p.kind='shared' AND ${where}
     RETURNING p.user_id, p.photo_url, (p.approved AND p.own_view) AS kept`,
    params,
  )
  return result.rows
}

// one partner leaves, or the owner sends them away (also: a request is taken back or declined)
function endOne(memoryId, userId) {
  return db.transaction((client) => end('m.id=$1 AND p.user_id=$2', [memoryId, userId], client))
}

// the owner deletes the memory
function endOfMemory(memoryId, ownerId) {
  return db.transaction((client) => end('m.id=$1 AND m.owner_id=$2', [memoryId, ownerId], client))
}

// two people are not friends any more
function endBetween(userId, otherId) {
  return db.transaction((client) =>
    end(
      '((m.owner_id=$1 AND p.user_id=$2) OR (m.owner_id=$2 AND p.user_id=$1))',
      [userId, otherId],
      client,
    ),
  )
}

// an account is deleted: everything shared on its memories. client = the transaction that deletes the user
function endOfOwner(ownerId, client) {
  return end('m.owner_id=$1', [ownerId], client)
}

// for the notification box of the owner: friends who wait for an answer
function getRequests(ownerId) {
  return db
    .query(
      `SELECT m.id AS "memoryId", m.title, p.own_view AS "ownView", ${USER}
       FROM participation p JOIN memories m ON m.id=p.memory_id JOIN users u ON u.id=p.user_id
       WHERE m.owner_id=$1 AND p.kind='shared' AND NOT p.approved AND p.user_id<>m.owner_id
       ORDER BY p.created_at, u.username`,
      [ownerId],
    )
    .then((result) => result.rows)
}

// for the notification box of the friend: requests the owner said yes to, the last 10
function getAnswers(userId) {
  return db
    .query(
      `SELECT m.id AS "memoryId", m.title, p.answer_seen AS seen, ${USER}
       FROM participation p JOIN memories m ON m.id=p.memory_id JOIN users u ON u.id=m.owner_id
       WHERE p.user_id=$1 AND p.kind='shared' AND p.approved AND m.owner_id<>$1
       ORDER BY p.answer_seen, p.created_at DESC LIMIT 10`,
      [userId],
    )
    .then((result) => result.rows)
}

function markAnswersSeen(userId) {
  return db.query(
    "UPDATE participation SET answer_seen=true WHERE user_id=$1 AND kind='shared' AND approved AND NOT answer_seen",
    [userId],
  )
}

module.exports = {
  MAX_PARTNERS,
  request,
  approve,
  savePart,
  getShare,
  endOne,
  endOfMemory,
  endBetween,
  endOfOwner,
  getRequests,
  getAnswers,
  markAnswersSeen,
}

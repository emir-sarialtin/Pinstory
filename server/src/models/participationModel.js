const db = require('../config/db')
const { TODAY } = require('../utils')
const { VISIBLE } = require('./memoryModel')

// kind 'there'  = "I was there too", a private mark on a friend's memory
// kind 'shared' = shared memory, the owner has to approve it first

// everything the user takes part in: own marks, and shared memories from both sides
function getParticipation(userId) {
  return db
    .query(
      `SELECT v.*,p.user_id,p.kind,p.approved,p.note AS extra,p.photo_url AS extra_photo,u.username,COALESCE(u.display_name,u.username) AS participant_name
 FROM (${VISIBLE}) v JOIN participation p ON p.memory_id=v.id JOIN users u ON u.id=p.user_id
 WHERE NOT v.locked AND (
  (p.kind='there' AND p.user_id=$1 AND v.is_friend)
  OR (p.kind='shared' AND (
     v.owner_id=$1 OR (v.is_friend AND (p.user_id=$1 OR
      (p.approved AND EXISTS (SELECT 1 FROM participation mine WHERE mine.memory_id=v.id AND mine.kind='shared' AND mine.user_id=$1 AND mine.approved))))
  )))`,
      [userId],
    )
    .then((result) => result.rows)
}

// asking for a shared memory also marks "I was there". 'there' needs no approval
function join(memoryId, userId, kind) {
  return db.query(
    `INSERT INTO participation(memory_id,user_id,kind,approved)
 SELECT $1,$2,kind,kind='there' FROM unnest($3::text[]) AS k(kind)
 ON CONFLICT DO NOTHING`,
    [memoryId, userId, kind === 'shared' ? ['there', 'shared'] : ['there']],
  )
}

// only the owner of the memory can approve
function approve(ownerId, memoryId, kind, userId) {
  return db
    .query(
      `UPDATE participation p SET approved=true FROM memories m WHERE p.memory_id=m.id AND m.owner_id=$1 AND m.id=$2 AND p.kind=$3 AND p.user_id=$4 AND (m.opens_on IS NULL OR m.opens_on<=${TODAY}) RETURNING p.user_id`,
      [ownerId, memoryId, kind, userId],
    )
    .then((result) => result.rows[0])
}

// the owner's own note and photo on a shared memory. works only if somebody else is approved on it
function saveOwnerPart(memoryId, ownerId, note, photoKey) {
  return db
    .query(
      `INSERT INTO participation(memory_id,user_id,kind,approved,note,photo_url)
 SELECT $1,$2,'shared',true,$3,$4 WHERE EXISTS (SELECT 1 FROM participation WHERE memory_id=$1 AND user_id<>$2 AND kind='shared' AND approved)
 ON CONFLICT(memory_id,user_id,kind) DO UPDATE SET note=excluded.note,photo_url=excluded.photo_url RETURNING user_id`,
      [memoryId, ownerId, note, photoKey],
    )
    .then((result) => result.rows[0])
}

// a friend's note and photo on a shared memory, after the owner approved
function saveFriendPart(memoryId, userId, note, photoKey) {
  return db
    .query(
      "UPDATE participation SET note=$3,photo_url=$4 WHERE user_id=$1 AND memory_id=$2 AND kind='shared' AND approved RETURNING user_id",
      [userId, memoryId, note, photoKey],
    )
    .then((result) => result.rows[0])
}

// the owner can remove anyone, the others only themselves
function remove(viewerId, memoryId, kind, userId) {
  return db
    .query(
      `DELETE FROM participation p USING memories m WHERE p.memory_id=m.id AND (m.owner_id=$1 OR p.user_id=$1) AND m.id=$2 AND p.kind=$3 AND p.user_id=$4 RETURNING p.user_id`,
      [viewerId, memoryId, kind, userId],
    )
    .then((result) => result.rows[0])
}

module.exports = { getParticipation, join, approve, saveOwnerPart, saveFriendPart, remove }

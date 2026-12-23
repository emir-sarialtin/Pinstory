const db = require('../config/db')
const { DUE } = require('../utils')

const USER = 'u.id, u.username, COALESCE(u.display_name, u.username) AS name, u.avatar_url AS "avatarKey"'

// m = memory, a = its map, f = friendship with the owner.
// used for writing AND for reading, so a memory that is hidden later also leaves the box.
// closed time capsules never count
const FRIENDS_CAN_SEE = `f.accepted AND a.privacy <> 'private' AND m.privacy <> 'private'
  AND (m.opens_on IS NULL OR (${DUE} AND m.owner_opened))`

// one notification for every friend of the owner. the same memory is never announced twice
function addForFriends(memoryId) {
  return db.query(
    `INSERT INTO notifications (user_id, memory_id)
     SELECT CASE WHEN f.sender = m.owner_id THEN f.recipient ELSE f.sender END, m.id
     FROM memories m
     JOIN maps a ON a.id = m.map_id
     JOIN friendships f ON m.owner_id IN (f.sender, f.recipient)
     WHERE m.id = $1 AND ${FRIENDS_CAN_SEE}
     ON CONFLICT DO NOTHING`,
    [memoryId],
  )
}

// a time capsule was sent to a friend: that friend gets one notification about it
function addForRecipient(memoryId) {
  return db.query(
    `INSERT INTO notifications (user_id, memory_id)
     SELECT recipient_id, id FROM memories WHERE id = $1 AND recipient_id IS NOT NULL
     ON CONFLICT DO NOTHING`,
    [memoryId],
  )
}

// capsules that friends sent to this user, newest first. only who sent it and when it opens,
// never what is inside. it leaves the box when the friendship ends or the user takes the capsule off their map
function getCapsuleNews(userId) {
  return db
    .query(
      `SELECT n.id AS "newsId", n.seen, n.created_at AS "createdAt", m.id AS "memoryId", m.opens_on AS "opensOn", ${USER}
       FROM notifications n
       JOIN memories m ON m.id = n.memory_id AND m.recipient_id = n.user_id
       JOIN users u ON u.id = m.owner_id
       JOIN friendships f ON f.accepted AND ((f.sender = n.user_id AND f.recipient = m.owner_id)
                                          OR (f.recipient = n.user_id AND f.sender = m.owner_id))
       WHERE n.user_id = $1
       ORDER BY n.id DESC
       LIMIT 20`,
      [userId],
    )
    .then((result) => result.rows)
}

// newest first, only the last 20. a capsule that was sent to the user has its own list above
function getMemoryNews(userId) {
  return db
    .query(
      `SELECT n.id AS "newsId", n.seen, n.created_at AS "createdAt", m.id AS "memoryId", m.title, ${USER}
       FROM notifications n
       JOIN memories m ON m.id = n.memory_id
       JOIN maps a ON a.id = m.map_id
       JOIN users u ON u.id = m.owner_id
       JOIN friendships f ON (f.sender = n.user_id AND f.recipient = m.owner_id)
                          OR (f.recipient = n.user_id AND f.sender = m.owner_id)
       WHERE n.user_id = $1 AND m.recipient_id IS DISTINCT FROM n.user_id AND ${FRIENDS_CAN_SEE}
       ORDER BY n.id DESC
       LIMIT 20`,
      [userId],
    )
    .then((result) => result.rows)
}

// people who wait for an answer. they stay in the box until the user accepts or declines
function getFriendRequests(userId) {
  return db
    .query(
      `SELECT ${USER} FROM friendships f JOIN users u ON u.id = f.sender
       WHERE f.recipient = $1 AND NOT f.accepted ORDER BY u.username`,
      [userId],
    )
    .then((result) => result.rows)
}

// only up to the newest one the user saw, something newer may have arrived since
function markSeen(userId, lastId) {
  return db.query('UPDATE notifications SET seen = true WHERE user_id = $1 AND id <= $2', [userId, lastId])
}

module.exports = { addForFriends, addForRecipient, getCapsuleNews, getMemoryNews, getFriendRequests, markSeen }

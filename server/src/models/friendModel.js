const db = require('../config/db')
const { PROFILE, TAKES_CAPSULES } = require('./userModel')

// friends and open requests of a user. outgoing = the user sent the request.
// takesCapsules: the form does not offer a friend who switched capsules off
function getFriends(userId) {
  return db
    .query(
      `SELECT ${PROFILE},accepted,sender=$1 AS outgoing,${TAKES_CAPSULES} AS "takesCapsules"
       FROM friendships JOIN users ON id IN(sender,recipient) WHERE $1 IN(sender,recipient) AND id<>$1`,
      [userId],
    )
    .then((result) => result.rows)
}

function addRequest(senderId, recipientId) {
  return db.query('INSERT INTO friendships(sender,recipient) VALUES($1,$2)', [senderId, recipientId])
}

// only the one who got the request can accept it
function acceptRequest(recipientId, senderId) {
  return db
    .query('UPDATE friendships SET accepted=true WHERE recipient=$1 AND sender=$2 RETURNING sender', [
      recipientId,
      senderId,
    ])
    .then((result) => result.rows[0])
}

// removes a friend, a request that was sent or a request that came in
function removeFriend(userId, otherId) {
  return db.query(
    'DELETE FROM friendships WHERE (sender=$1 AND recipient=$2) OR (sender=$2 AND recipient=$1)',
    [userId, otherId],
  )
}

function areFriends(userId, otherId) {
  return db
    .query(
      'SELECT 1 FROM friendships WHERE accepted AND ((sender=$1 AND recipient=$2) OR (sender=$2 AND recipient=$1))',
      [userId, otherId],
    )
    .then((result) => result.rows.length > 0)
}

module.exports = { getFriends, addRequest, acceptRequest, removeFriend, areFriends }

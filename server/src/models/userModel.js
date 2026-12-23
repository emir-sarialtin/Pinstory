const db = require('../config/db')
const { DUE } = require('../utils')
const shares = require('./shareModel')

// the columns of a user that other people may see
const PROFILE = 'id,username,COALESCE(display_name,username) AS name,bio,avatar_url AS "avatarKey"'

// only for the user themselves: the background colour of the site and the switches of the settings
const OWN = 'profile_color AS color,allow_sharing AS "allowSharing"'

// may friends send this user a time capsule? the column was added later (updateSchema.js),
// to_jsonb lets the query also work on a database that does not have it yet. then everyone takes capsules
const TAKES_CAPSULES = "COALESCE((to_jsonb(users)->>'allow_capsules')::boolean, true)"

// the first (and only) map of a user decides who can see the profile and the map
const MAP_PRIVACY = '(SELECT privacy FROM maps WHERE owner_id=users.id ORDER BY id LIMIT 1) AS "mapPrivacy"'

// "Işıl", "ışıl" and "isil" should all find the same person
const plain = (sql) => `lower(translate(${sql}, 'ıIİğĞşŞçÇöÖüÜ', 'iiiggssccoouu'))`

// $1 is the viewer: are they an accepted friend of this user?
const IS_FRIEND = `EXISTS(SELECT 1 FROM friendships f WHERE f.accepted
  AND ((f.sender=$1 AND f.recipient=users.id) OR (f.recipient=$1 AND f.sender=users.id)))`
// a private profile is only for friends, a public one for everyone
const CAN_SEE = `(users.id=$1 OR ${IS_FRIEND}
  OR EXISTS(SELECT 1 FROM maps WHERE owner_id=users.id AND privacy='public'))`

// search by username or name, names that start with the text come first.
// everyone can be found, but the bio of a private profile is only sent to friends
function searchUsers(userId, text) {
  return db
    .query(
      `SELECT id, username, COALESCE(display_name, username) AS name, avatar_url AS "avatarKey",
              CASE WHEN ${CAN_SEE} THEN bio END AS bio
       FROM users
       WHERE id <> $1
         AND (strpos(${plain('username')}, ${plain('$2::text')}) > 0
           OR strpos(${plain('display_name')}, ${plain('$2::text')}) > 0)
       ORDER BY NOT (starts_with(${plain('username')}, ${plain('$2::text')})
                  OR starts_with(${plain("COALESCE(display_name, '')")}, ${plain('$2::text')})), username
       LIMIT 30`,
      [userId, text],
    )
    .then((result) => result.rows)
}

// a new user and their first map are saved together, or not at all
function createUser({ username, email, passwordHash, name, bio }) {
  return db.transaction(async (client) => {
    const result = await client.query(
      'INSERT INTO users(username,email,password_hash,display_name,bio) VALUES($1,lower($2),$3,$4,$5) RETURNING id,username,role',
      [username, email, passwordHash, name, bio],
    )
    const user = result.rows[0]
    // the map is open to friends, but every memory starts as private until its owner shares it
    await client.query("INSERT INTO maps(owner_id,title,privacy) VALUES($1,'Anılarım','friends')", [
      user.id,
    ])
    return user
  })
}

// for the login and the "forgot password" mail
function getUserByEmail(email) {
  return db
    .query(
      'SELECT id,username,role,password_hash,email,COALESCE(display_name,username) AS name FROM users WHERE lower(email)=lower($1)',
      [email],
    )
    .then((result) => result.rows[0])
}

// allowSharing: friends may ask to join the memories of this user ("ortak anı")
function getProfile(userId) {
  return db
    .query(
      `SELECT ${PROFILE},${OWN},${TAKES_CAPSULES} AS "allowCapsules",${MAP_PRIVACY} FROM users WHERE id=$1`,
      [userId],
    )
    .then((result) => result.rows[0])
}

// the numbers under the profile photo. time capsules that are still closed do not count.
// topEmotions: the most felt emotion, more than one when they are tied
function getStats(userId) {
  const mine = `FROM memories m WHERE owner_id=$1 AND (opens_on IS NULL OR (${DUE} AND owner_opened))`
  return db
    .query(
      `SELECT
         (SELECT count(*)::int ${mine}) AS "memoryCount",
         (SELECT count(DISTINCT city)::int ${mine}) AS "cityCount",
         (SELECT COALESCE(array_agg(emotion ORDER BY emotion), '{}') FROM (
            SELECT emotion, rank() OVER (ORDER BY count(*) DESC) AS place ${mine} AND emotion IS NOT NULL GROUP BY emotion
          ) counted WHERE place=1) AS "topEmotions",
         (SELECT count(*)::int FROM friendships WHERE accepted AND $1 IN (sender,recipient)) AS "friendCount"`,
      [userId],
    )
    .then((result) => result.rows[0])
}

// name, username and allowSharing stay as they are when they are null
function updateProfile(userId, { bio, avatarKey, name, username, color, allowSharing }) {
  return db
    .query(
      `UPDATE users SET bio=$2,avatar_url=$3,display_name=COALESCE($4,display_name),
         username=COALESCE($5,username),profile_color=$6,allow_sharing=COALESCE($7,allow_sharing)
       WHERE id=$1 RETURNING ${PROFILE},${OWN},${TAKES_CAPSULES} AS "allowCapsules"`,
      [userId, bio, avatarKey, name, username, color, allowSharing],
    )
    .then((result) => result.rows[0])
}

// is the allow_capsules column there? (the database user of the live site may not be allowed to add it)
let capsuleColumn = false
async function hasCapsuleColumn() {
  if (!capsuleColumn)
    capsuleColumn = await db.query('SELECT allow_capsules FROM users WHERE false').then(
      () => true,
      () => false,
    )
  return capsuleColumn
}

function setAllowCapsules(userId, allowed) {
  return db.query('UPDATE users SET allow_capsules=$2 WHERE id=$1', [userId, allowed])
}

// a capsule can only go to someone who did not switch them off
function takesCapsules(userId) {
  return db
    .query(`SELECT ${TAKES_CAPSULES} AS takes FROM users WHERE id=$1`, [userId])
    .then((result) => Boolean(result.rows[0]?.takes))
}

// the password hash is only read to compare it with what the user typed
function getPasswordHash(userId) {
  return db
    .query('SELECT password_hash FROM users WHERE id=$1', [userId])
    .then((result) => result.rows[0]?.password_hash)
}

function setPasswordHash(userId, passwordHash) {
  return db.query('UPDATE users SET password_hash=$2 WHERE id=$1', [userId, passwordHash])
}

// the user deletes their own account. the database deletes the rest with it (ON DELETE CASCADE):
// their map, memories, the capsules they sent, friendships and notifications.
// a capsule that a friend sent to them goes back to that friend (recipient_id becomes null)
// before that, friends who wrote their own side of a shared memory get it as a memory of their own
function deleteAccount(userId) {
  return db.transaction(async (client) => {
    await shares.endOfOwner(userId, client)
    await client.query('DELETE FROM users WHERE id=$1', [userId])
  })
}

// profile of someone else. $1 is the viewer, isFriend and mapPrivacy say what they may see
function getUserFor(viewerId, userId) {
  return db
    .query(
      `SELECT ${PROFILE},${MAP_PRIVACY},${IS_FRIEND} AS "isFriend" FROM users WHERE $1::int IS NOT NULL AND id=$2`,
      [viewerId, userId],
    )
    .then((result) => result.rows[0])
}

// admin: everyone, with how many memories they have. only the number, never what is inside
function getAllUsers() {
  return db
    .query(
      `SELECT id,username,COALESCE(display_name,username) AS name,email,role,avatar_url AS "avatarKey",
              created_at AS "createdAt",
              (SELECT count(*)::int FROM memories WHERE owner_id=users.id) AS "memoryCount"
       FROM users ORDER BY id`,
    )
    .then((result) => result.rows)
}

// admin: the numbers on top of the admin page
function getCounts() {
  return db
    .query(
      `SELECT
         (SELECT count(*)::int FROM users) AS "userCount",
         (SELECT count(*)::int FROM users WHERE created_at > now() - interval '7 days') AS "newUserCount",
         (SELECT count(*)::int FROM memories) AS "memoryCount",
         (SELECT count(*)::int FROM friendships WHERE accepted) AS "friendshipCount"`,
    )
    .then((result) => result.rows[0])
}

// admin: an admin can not be deleted here
function deleteUser(userId) {
  return db.transaction(async (client) => {
    const found = await client.query("SELECT id FROM users WHERE id=$1 AND role='user'", [userId])
    if (!found.rows[0]) return undefined
    await shares.endOfOwner(userId, client)
    await client.query('DELETE FROM users WHERE id=$1', [userId])
    return found.rows[0]
  })
}

module.exports = {
  PROFILE,
  TAKES_CAPSULES,
  searchUsers,
  createUser,
  getUserByEmail,
  getProfile,
  getStats,
  updateProfile,
  hasCapsuleColumn,
  setAllowCapsules,
  takesCapsules,
  getPasswordHash,
  setPasswordHash,
  deleteAccount,
  getUserFor,
  getAllUsers,
  getCounts,
  deleteUser,
}

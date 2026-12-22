const db = require('../config/db')

// the columns of a user that other people may see
const PROFILE = 'id,username,COALESCE(display_name,username) AS name,bio,avatar_url AS "avatarKey"'

// "Işıl", "ışıl" and "isil" should all find the same person
const plain = (sql) => `lower(translate(${sql}, 'ıIİğĞşŞçÇöÖüÜ', 'iiiggssccoouu'))`

// search by username or name, names that start with the text come first
function searchUsers(userId, text) {
  return db
    .query(
      `SELECT id, username, COALESCE(display_name, username) AS name, bio, avatar_url AS "avatarKey"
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

// for the login, this is the only query that reads the password hash
function getUserByEmail(email) {
  return db
    .query('SELECT id,username,role,password_hash FROM users WHERE lower(email)=lower($1)', [email])
    .then((result) => result.rows[0])
}

function getProfile(userId) {
  return db
    .query('SELECT ' + PROFILE + ' FROM users WHERE id=$1', [userId])
    .then((result) => result.rows[0])
}

// name stays as it is when it is null
function updateProfile(userId, { bio, avatarKey, name }) {
  return db
    .query(
      'UPDATE users SET bio=$2,avatar_url=$3,display_name=COALESCE($4,display_name) WHERE id=$1 RETURNING ' +
        PROFILE,
      [userId, bio, avatarKey, name],
    )
    .then((result) => result.rows[0])
}

// profile of someone else, with the privacy of their map
function getUserWithMapPrivacy(userId) {
  return db
    .query(
      'SELECT ' +
        PROFILE +
        ',(SELECT privacy FROM maps WHERE owner_id=users.id ORDER BY id LIMIT 1) AS "mapPrivacy" FROM users WHERE id=$1',
      [userId],
    )
    .then((result) => result.rows[0])
}

// admin: everyone
function getAllUsers() {
  return db.query('SELECT id,username,email,role FROM users ORDER BY id').then((result) => result.rows)
}

// admin: an admin can not be deleted here
function deleteUser(userId) {
  return db
    .query("DELETE FROM users WHERE id=$1 AND role='user' RETURNING id", [userId])
    .then((result) => result.rows[0])
}

module.exports = {
  PROFILE,
  searchUsers,
  createUser,
  getUserByEmail,
  getProfile,
  updateProfile,
  getUserWithMapPrivacy,
  getAllUsers,
  deleteUser,
}

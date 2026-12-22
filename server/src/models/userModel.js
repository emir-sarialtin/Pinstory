const db = require('../config/db')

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

module.exports = { searchUsers }

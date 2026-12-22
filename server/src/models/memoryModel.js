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

module.exports = { getMemoriesOfYear, getYears }

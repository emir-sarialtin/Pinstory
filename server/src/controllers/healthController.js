const db = require('../config/db')

// GET /api/health -> tells us if server (and db) are up
function getHealth(req, res) {
  // if there is no db url yet, just say server is ok
  if (!process.env.DATABASE_URL) {
    return res.json({ status: 'ok', db: db.embedded ? 'local' : 'not configured' })
  }

  db.query('SELECT 1', function (err) {
    if (err) {
      console.error('Database health check failed', err.code || err.name)
      return res.json({ status: 'ok', db: 'error' })
    }
    res.json({ status: 'ok', db: 'connected' })
  })
}

module.exports = { getHealth }

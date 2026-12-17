const { Pool, types } = require('pg')

// give DATE columns back as plain 'YYYY-MM-DD' strings instead of js Dates,
// otherwise the server's timezone can shift a memory to the day before
types.setTypeParser(1082, (value) => value)

// one pool for the whole app, supabase needs ssl
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
})

module.exports = pool

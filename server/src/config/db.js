const { Pool } = require('pg')

// one pool for the whole app, supabase needs ssl
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
})

module.exports = pool

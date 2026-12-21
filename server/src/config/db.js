const { Pool, types } = require('pg')
types.setTypeParser(1082, (value) => value)
const db = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl:
    process.env.PG_LOCAL === 'true'
      ? false
      : { rejectUnauthorized: true, ca: process.env.PG_CA?.replace(/\\n/g, '\n') },
  connectionTimeoutMillis: 5000,
})
db.transaction = async (work) => {
  const client = await db.connect()
  try {
    await client.query('BEGIN')
    const result = await work(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}
module.exports = db

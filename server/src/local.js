// Standalone localhost development without cloud credentials.
const { PGlite } = require('@electric-sql/pglite')
const { readFileSync } = require('node:fs')
const { randomBytes } = require('node:crypto')
const db = require('./config/db')
async function start() {
  const engine = new PGlite('./.local-data')
  await engine.exec(readFileSync('db/schema.sql', 'utf8'))
  const adapter = (client) => ({
    query: (sql, args) => client.query(sql, args, { parsers: { 1082: (v) => v } }),
  })
  db.embedded = true
  db.query = adapter(engine).query
  db.transaction = (fn) => engine.transaction((tx) => fn(adapter(tx)))
  process.env.JWT_SECRET = randomBytes(32).toString('hex')
  process.env.GEOCODE = 'off'
  process.env.MAIL = 'print'
  const app = require('./index')
  process.env.DATABASE_URL = ''
  process.env.SUPABASE_SERVICE_ROLE_KEY = ''
  app.listen(5000, '127.0.0.1', () => console.log('Local API at http://localhost:5000'))
}
start().catch((err) => {
  console.error(err)
  process.exitCode = 1
})

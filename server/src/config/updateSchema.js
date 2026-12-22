const db = require('./db')

// columns that were added after the first deploy. "IF NOT EXISTS" makes it safe to run on every start,
// so nobody has to run them by hand. the full schema is in db/schema.sql
const UPDATES = [
  // time capsules
  'ALTER TABLE memories ADD COLUMN IF NOT EXISTS recipient_id int REFERENCES users ON DELETE SET NULL',
  'ALTER TABLE memories ADD COLUMN IF NOT EXISTS owner_opened boolean NOT NULL DEFAULT false',
  'ALTER TABLE memories ADD COLUMN IF NOT EXISTS recipient_opened boolean NOT NULL DEFAULT false',
]

async function updateSchema() {
  for (const sql of UPDATES) await db.query(sql)
}

module.exports = updateSchema

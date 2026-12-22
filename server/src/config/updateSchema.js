const db = require('./db')

// tables and columns that were added after the first deploy. "IF NOT EXISTS" makes it safe to run on every start,
// so nobody has to run them by hand. the full schema is in db/schema.sql
const UPDATES = [
  // time capsules
  'ALTER TABLE memories ADD COLUMN IF NOT EXISTS recipient_id int REFERENCES users ON DELETE SET NULL',
  'ALTER TABLE memories ADD COLUMN IF NOT EXISTS owner_opened boolean NOT NULL DEFAULT false',
  'ALTER TABLE memories ADD COLUMN IF NOT EXISTS recipient_opened boolean NOT NULL DEFAULT false',
  // notification box
  `CREATE TABLE IF NOT EXISTS notifications (
    id serial PRIMARY KEY,
    user_id int REFERENCES users ON DELETE CASCADE NOT NULL,
    memory_id int REFERENCES memories ON DELETE CASCADE NOT NULL,
    seen boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE(user_id,memory_id)
  )`,
  'ALTER TABLE notifications ENABLE ROW LEVEL SECURITY',
]

async function updateSchema() {
  for (const sql of UPDATES) await db.query(sql)
}

module.exports = updateSchema

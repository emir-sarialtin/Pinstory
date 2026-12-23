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
  // profile page: background colour of the profile
  'ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_color varchar(20)',
  // Keep existing private maps private. Only new maps default to friends.
  "ALTER TABLE maps ALTER COLUMN privacy SET DEFAULT 'friends'",
  // shared memories: the account setting, and the partner's own side of the memory.
  // answer_seen is true for the old rows, so nobody gets a notification about something old
  'ALTER TABLE users ADD COLUMN IF NOT EXISTS allow_sharing boolean NOT NULL DEFAULT true',
  'ALTER TABLE participation ADD COLUMN IF NOT EXISTS own_view boolean NOT NULL DEFAULT false',
  'ALTER TABLE participation ADD COLUMN IF NOT EXISTS music_url text',
  'ALTER TABLE participation ADD COLUMN IF NOT EXISTS emotion varchar(20)',
  'ALTER TABLE participation ADD COLUMN IF NOT EXISTS answer_seen boolean NOT NULL DEFAULT true',
  'ALTER TABLE participation ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now()',
  // a note or photo on an old shared memory is that friend's own view now
  "UPDATE participation SET own_view = true WHERE kind = 'shared' AND NOT own_view AND (note IS NOT NULL OR photo_url IS NOT NULL)",
]

// the optional hour of a memory and of a capsule, and the "no capsules from others" switch.
// the server also runs without these columns (the hour and the switch are not saved then),
// so a database user that may not change tables does not stop the start
const LATE_COLUMNS = [
  'ALTER TABLE memories ADD COLUMN IF NOT EXISTS memory_time time',
  'ALTER TABLE memories ADD COLUMN IF NOT EXISTS opens_time time',
  'ALTER TABLE users ADD COLUMN IF NOT EXISTS allow_capsules boolean NOT NULL DEFAULT true',
]
async function addLateColumns() {
  for (const sql of LATE_COLUMNS) {
    try {
      await db.query(sql)
    } catch (err) {
      console.error('could not run "' + sql + '":', err.message)
    }
  }
}

async function updateSchema() {
  await updateTables()
  await addLateColumns()
}

async function updateTables() {
  // Production runs with DML privileges only. Check required fields without reading rows.
  try {
    await db.query(`SELECT m.recipient_id,m.owner_opened,m.recipient_opened,
      u.profile_color,u.allow_sharing,n.id,n.user_id,n.memory_id,n.seen,n.created_at,
      p.own_view,p.music_url,p.emotion,p.answer_seen,p.created_at
      FROM memories m, users u, notifications n, participation p WHERE false`)
    return
  } catch (err) {
    if (!['42703', '42P01'].includes(err.code)) throw err
  }
  await db.transaction(async (client) => {
    for (const sql of UPDATES) await client.query(sql)
  })
}

module.exports = updateSchema

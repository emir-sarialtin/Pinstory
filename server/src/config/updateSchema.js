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
  // a map is public or only for friends now. old "private" maps become "friends",
  // their memories keep their own privacy, so nothing new is shown
  "UPDATE maps SET privacy = 'friends' WHERE privacy = 'private'",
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

async function updateSchema() {
  for (const sql of UPDATES) await db.query(sql)
}

module.exports = updateSchema

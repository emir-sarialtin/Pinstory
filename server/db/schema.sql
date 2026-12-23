BEGIN;

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  username      VARCHAR(40)  UNIQUE NOT NULL,
  email         VARCHAR(120) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role          VARCHAR(10)  NOT NULL DEFAULT 'user', -- 'user' | 'admin'
  avatar_url    TEXT,
  bio           TEXT,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS maps (
  id         SERIAL PRIMARY KEY,
  owner_id   INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title      VARCHAR(80) NOT NULL,
  privacy    VARCHAR(10) NOT NULL DEFAULT 'private', -- 'public' | 'friends' (changed at the end of this file)
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS memories (
  id          SERIAL PRIMARY KEY,
  map_id      INT NOT NULL REFERENCES maps(id) ON DELETE CASCADE,
  owner_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title       VARCHAR(120) NOT NULL,
  note        TEXT,
  memory_date DATE NOT NULL,
  lat         DOUBLE PRECISION NOT NULL,
  lng         DOUBLE PRECISION NOT NULL,
  place_name  VARCHAR(120),            -- what the user typed ("Kordon")
  district    VARCHAR(80),             -- filled automatically from lat/lng ("Konak")
  city        VARCHAR(80),             -- filled automatically from lat/lng ("İzmir")
  emotion     VARCHAR(20),             -- nostalji | mutluluk | huzun | ask | heyecan | huzur | gurur | korku
  tags        TEXT[] NOT NULL DEFAULT '{}', -- e.g. {mezuniyet, dogum-gunu}
  photo_url   TEXT,
  music_url   TEXT,                    -- spotify / youtube link
  privacy     VARCHAR(10) NOT NULL DEFAULT 'private',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS memories_owner_date_idx ON memories (owner_id, memory_date);

-- "rehber": people you tag in memories.
-- A person can be a friend who uses Pinstory (friend_user_id) or just a name.
CREATE TABLE IF NOT EXISTS people (
  id             SERIAL PRIMARY KEY,
  owner_id       INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name           VARCHAR(80) NOT NULL,
  friend_user_id INT REFERENCES users(id) ON DELETE SET NULL,
  UNIQUE (owner_id, name)
);

CREATE TABLE IF NOT EXISTS memory_people (
  memory_id INT NOT NULL REFERENCES memories(id) ON DELETE CASCADE,
  person_id INT NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  PRIMARY KEY (memory_id, person_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS users_email_ci ON users(lower(email));
CREATE UNIQUE INDEX IF NOT EXISTS users_name_ci ON users(lower(username));
ALTER TABLE memories ADD COLUMN IF NOT EXISTS hide_photo boolean NOT NULL DEFAULT false;
ALTER TABLE memories ADD COLUMN IF NOT EXISTS opens_on date;
CREATE TABLE IF NOT EXISTS friendships (
 sender int REFERENCES users ON DELETE CASCADE NOT NULL,
 recipient int REFERENCES users ON DELETE CASCADE NOT NULL,
 accepted boolean NOT NULL DEFAULT false,
 CHECK(sender <> recipient), PRIMARY KEY(sender,recipient)
);
CREATE UNIQUE INDEX IF NOT EXISTS friendship_pair ON friendships(least(sender,recipient),greatest(sender,recipient));
CREATE TABLE IF NOT EXISTS participation (
 memory_id int REFERENCES memories ON DELETE CASCADE,
 user_id int REFERENCES users ON DELETE CASCADE,
 kind text CHECK(kind IN ('there','shared')),
 approved boolean NOT NULL DEFAULT false,
 note text, photo_url text,
 PRIMARY KEY(memory_id,user_id,kind)
);
-- Only the backend database owner accesses these tables. No anonymous REST policies.
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE maps ENABLE ROW LEVEL SECURITY;
ALTER TABLE memories ENABLE ROW LEVEL SECURITY;
ALTER TABLE people ENABLE ROW LEVEL SECURITY;
ALTER TABLE memory_people ENABLE ROW LEVEL SECURITY;
ALTER TABLE friendships ENABLE ROW LEVEL SECURITY;
ALTER TABLE participation ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ADD COLUMN IF NOT EXISTS display_name varchar(40);
-- time capsules: who it was sent to (null = for the owner), and who has opened it already
ALTER TABLE memories ADD COLUMN IF NOT EXISTS recipient_id int REFERENCES users ON DELETE SET NULL;
ALTER TABLE memories ADD COLUMN IF NOT EXISTS owner_opened boolean NOT NULL DEFAULT false;
ALTER TABLE memories ADD COLUMN IF NOT EXISTS recipient_opened boolean NOT NULL DEFAULT false;
-- notification box: user_id is told about a friend's new memory. friend requests come from friendships
CREATE TABLE IF NOT EXISTS notifications (
 id serial PRIMARY KEY,
 user_id int REFERENCES users ON DELETE CASCADE NOT NULL,
 memory_id int REFERENCES memories ON DELETE CASCADE NOT NULL,
 seen boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(user_id,memory_id)
);
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
-- profile page: background colour, and maps are only 'public' or 'friends' now
ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_color varchar(20);
ALTER TABLE maps ALTER COLUMN privacy SET DEFAULT 'friends';
-- shared memories ("ortak anı"): kind 'shared' rows of participation. own_view = the friend tells it in their own words
-- (note, photo_url, music_url, emotion are their side). allow_sharing: friends may ask to join this user's memories
ALTER TABLE users ADD COLUMN IF NOT EXISTS allow_sharing boolean NOT NULL DEFAULT true;
ALTER TABLE participation ADD COLUMN IF NOT EXISTS own_view boolean NOT NULL DEFAULT false;
ALTER TABLE participation ADD COLUMN IF NOT EXISTS music_url text;
ALTER TABLE participation ADD COLUMN IF NOT EXISTS emotion varchar(20);
ALTER TABLE participation ADD COLUMN IF NOT EXISTS answer_seen boolean NOT NULL DEFAULT true;
ALTER TABLE participation ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();
-- optional hour of the memory, and the hour a time capsule opens (without it: midnight in Turkey)
ALTER TABLE memories ADD COLUMN IF NOT EXISTS memory_time time;
ALTER TABLE memories ADD COLUMN IF NOT EXISTS opens_time time;
-- settings: false = friends can not send this user a time capsule
ALTER TABLE users ADD COLUMN IF NOT EXISTS allow_capsules boolean NOT NULL DEFAULT true;
COMMIT;

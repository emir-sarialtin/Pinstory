const express = require('express')
const { getDemoMemories } = require('../controllers/memoryController')

const router = express.Router()

router.get('/demo', getDemoMemories)

const db = require('../config/db')
const { check, id, str, privacy, found, today, TODAY } = require('../utils')
const { toMemoryJson } = require('../controllers/memoryController')
const { tellFriends } = require('../controllers/notificationController')
const photos = require('../services/photos')
const geo = require('../services/geocode')
router.use(require('../middleware/auth'))

// $1 is always the viewer. Sharing never overrides either privacy setting.
// locked: a time capsule that this viewer has not opened yet, also when its day has come.
// A capsule sent to a friend (recipient_id) is visible to that friend, and to others only after the owner opened it.
const visible = `SELECT m.*, COALESCE(author.display_name,author.username) AS owner_name,f.accepted AS is_friend,
 (SELECT COALESCE(display_name,username) FROM users WHERE id=m.recipient_id) AS recipient_name,
 (m.opens_on IS NOT NULL AND (m.opens_on>${TODAY} OR NOT CASE WHEN m.recipient_id=$1 THEN m.recipient_opened ELSE m.owner_opened END)) AS locked,
 m.opens_on-${TODAY} AS days_left,
 ARRAY(SELECT name FROM people p JOIN memory_people mp ON mp.person_id=p.id WHERE mp.memory_id=m.id ORDER BY name) AS people
 FROM memories m JOIN users author ON author.id=m.owner_id JOIN maps a ON a.id=m.map_id AND a.owner_id=m.owner_id
 LEFT JOIN friendships f ON f.accepted AND ((f.sender=$1 AND f.recipient=m.owner_id) OR (f.recipient=$1 AND f.sender=m.owner_id))
 WHERE (m.owner_id=$1 OR (m.recipient_id=$1 AND f.accepted) OR (
 (m.opens_on IS NULL OR (m.opens_on<=${TODAY} AND m.owner_opened))
 AND (a.privacy='public' OR (a.privacy='friends' AND f.accepted))
 AND (m.privacy='public' OR (m.privacy='friends' AND f.accepted))))`
async function present(m, viewer) {
  const capsule = {
    ownerId: m.owner_id,
    ownerName: m.owner_name,
    recipientId: m.recipient_id,
    recipientName: m.recipient_name,
    opensOn: m.opens_on,
  }
  // what is inside a closed capsule (and its place) never leaves the server
  if (m.locked) return { id: m.id, locked: true, ...capsule, daysLeft: Math.max(0, m.days_left) }
  const own = m.owner_id === viewer
  const photo = own || m.recipient_id === viewer || !m.hide_photo ? m.photo_url : null
  return {
    ...toMemoryJson(m),
    ...capsule,
    isFriend: !!m.is_friend,
    mapId: m.map_id,
    locked: false,
    hidePhoto: m.hide_photo,
    photoUrl: await photos.sign(photo),
    ...(own ? { photoKey: photo } : {}),
  }
}
async function one(viewer, mid, extra = '', client = db) {
  return found((await client.query(visible + ' AND m.id=$2 ' + extra, [viewer, mid])).rows[0])
}
router.get('/', async (req, res) => {
  const uid = req.user.id
  // capsules from friends belong to the viewer's own map
  const { rows } = await db.query(
    visible +
      ' AND CASE WHEN m.recipient_id=$1 THEN $1 ELSE m.owner_id END=$2 ORDER BY m.memory_date DESC,m.id DESC',
    [uid, id(req.query.ownerId ?? uid)],
  )
  res.json(await Promise.all(rows.map((m) => present(m, uid))))
})
function date(s) {
  check(
    typeof s === 'string' &&
      /^\d{4}-\d\d-\d\d$/.test(s) &&
      Number.isFinite(Date.parse(s)) &&
      new Date(s).toISOString().startsWith(s),
  )
  return s
}
function names(arr) {
  check(Array.isArray(arr) && arr.length <= 50)
  return [...new Set(arr.map((v) => str(v, 80, true)))]
}
async function save(req, res) {
  const uid = req.user.id,
    mid = req.params.id ? id(req.params.id) : null
  const old = mid ? await one(uid, mid, 'AND m.owner_id=$1') : {}
  check(!old.locked, 423, 'Locked')
  const {
    title = old.title,
    note = old.note,
    date: day = old.memory_date,
    lat = old.lat,
    lng = old.lng,
    placeName = old.place_name,
    emotion = old.emotion,
    tags = old.tags || [],
    people = old.people || [],
    photoKey = old.photo_url,
    musicUrl = old.music_url,
    privacy: access = old.privacy || 'private',
    hidePhoto = old.hide_photo ?? false,
    opensOn = old.opens_on,
    mapId = old.map_id,
  } = req.body || {}
  check(
    Number.isFinite(lat) &&
      Math.abs(lat) <= 90 &&
      Number.isFinite(lng) &&
      Math.abs(lng) <= 180 &&
      typeof hidePhoto === 'boolean',
  )
  check(!musicUrl || /^https:\/\//i.test(musicUrl))
  const persons = names(people)
  const fields = {
    title: str(title, 120, true),
    note: str(note, 5000),
    memory_date: date(day),
    lat,
    lng,
    place_name: str(placeName, 120),
    emotion: str(emotion, 20),
    tags: names(tags),
    photo_url: photos.key(photoKey, uid),
    music_url: str(musicUrl, 2048),
    privacy: privacy(access),
    hide_photo: hidePhoto,
    opens_on: opensOn == null ? null : date(opensOn),
  }
  if (fields.opens_on && fields.opens_on !== old.opens_on) {
    // a new capsule, or an opened memory that is closed again
    check(fields.opens_on >= today())
    fields.owner_opened = false
    fields.recipient_opened = false
  }
  // only a new capsule can be sent to someone, and only to a friend
  if (!mid && req.body?.recipientId != null) {
    check(fields.opens_on)
    fields.recipient_id = id(req.body.recipientId)
    const friend = await db.query(
      'SELECT 1 FROM friendships WHERE accepted AND ((sender=$1 AND recipient=$2) OR (sender=$2 AND recipient=$1))',
      [uid, fields.recipient_id],
    )
    check(friend.rows[0], 403, 'Friends only')
  }
  const location = lat === old.lat && lng === old.lng ? old : await geo.reverseGeocode(lat, lng)
  fields.district = location.district?.slice(0, 80) || null
  fields.city = location.city?.slice(0, 80) || null
  const saved = await db.transaction(async (c) => {
    fields.map_id = found(
      (
        await c.query(
          'SELECT id FROM maps WHERE owner_id=$1 AND ($2::int IS NULL OR id=$2) ORDER BY id LIMIT 1',
          [uid, mapId == null ? null : id(mapId)],
        )
      ).rows[0],
    ).id
    const keys = Object.keys(fields),
      params = keys.map((_, i) => '$' + (i + 2))
    const sql = mid
      ? `UPDATE memories SET (${keys})=ROW(${params}) WHERE owner_id=$1 AND id=$${keys.length + 2} AND (opens_on IS NULL OR opens_on<=${TODAY}) RETURNING id`
      : `INSERT INTO memories(owner_id,${keys}) VALUES($1,${params}) RETURNING id`
    const savedId = found(
      (await c.query(sql, [uid, ...Object.values(fields), ...(mid ? [mid] : [])])).rows[0],
    ).id
    await c.query('DELETE FROM memory_people WHERE memory_id=$1', [savedId])
    for (const name of persons)
      await c.query(
        `WITH person AS (INSERT INTO people(owner_id,name) VALUES($1,$2) ON CONFLICT(owner_id,name) DO UPDATE SET name=excluded.name RETURNING id)
 INSERT INTO memory_people(memory_id,person_id) SELECT $3,id FROM person`,
        [uid, name, savedId],
      )
    return one(uid, savedId, '', c)
  })
  // new for the friends: a new memory, or one that was only for the owner until now
  if (!mid || old.privacy === 'private') await tellFriends(saved.id)
  res.status(mid ? 200 : 201).json(await present(saved, uid))
}
router.post('/', save)
router.put('/:id', save)
router.patch('/:id', save)
// the day has come: the owner or the friend breaks the seal, each for themselves
router.post('/:id/open', async (req, res) => {
  const uid = req.user.id,
    mid = id(req.params.id)
  const memory = await one(uid, mid)
  if (memory.locked) {
    check(memory.days_left <= 0, 423, 'Locked')
    const side = memory.recipient_id === uid ? 'recipient_opened' : 'owner_opened'
    await db.query(`UPDATE memories SET ${side}=true WHERE id=$1`, [mid])
    // an opened capsule is a normal memory now, friends hear about it if it is shared with them
    if (side === 'owner_opened') await tellFriends(mid)
  }
  res.json(await present(await one(uid, mid), uid))
})
router.delete('/:id', async (req, res) => {
  // a friend who got this capsule only takes it off their own map
  const gift = await db.query(
    'UPDATE memories SET recipient_id=NULL WHERE id=$1 AND recipient_id=$2 RETURNING id',
    [id(req.params.id), req.user.id],
  )
  if (gift.rows[0]) return res.sendStatus(204)
  found(
    (
      await db.query('DELETE FROM memories WHERE id=$1 AND owner_id=$2 RETURNING id', [
        id(req.params.id),
        req.user.id,
      ])
    ).rows[0],
  )
  res.sendStatus(204)
})

router.get('/participation', async (req, res) => {
  const uid = req.user.id
  const { rows } = await db.query(
    `SELECT v.*,p.user_id,p.kind,p.approved,p.note AS extra,p.photo_url AS extra_photo,u.username,COALESCE(u.display_name,u.username) AS participant_name
 FROM (${visible}) v JOIN participation p ON p.memory_id=v.id JOIN users u ON u.id=p.user_id
 WHERE NOT v.locked AND (
  (p.kind='there' AND p.user_id=$1 AND v.is_friend)
  OR (p.kind='shared' AND (
     v.owner_id=$1 OR (v.is_friend AND (p.user_id=$1 OR
      (p.approved AND EXISTS (SELECT 1 FROM participation mine WHERE mine.memory_id=v.id AND mine.kind='shared' AND mine.user_id=$1 AND mine.approved))))
  )))`,
    [uid],
  )
  res.json(
    await Promise.all(
      rows.map(async (m) => ({
        memory: await present(m, uid),
        userId: m.user_id,
        username: m.username,
        name: m.participant_name,
        kind: m.kind,
        approved: m.approved,
        note: m.extra,
        photoUrl: await photos.sign(m.extra_photo),
        ...(m.user_id === uid ? { photoKey: m.extra_photo } : {}),
      })),
    ),
  )
})
router.get('/:id', async (req, res) =>
  res.json(await present(await one(req.user.id, id(req.params.id)), req.user.id)),
)
router.param('kind', (req, res, next, kind) => {
  check(['shared', 'there'].includes(kind))
  next()
})
router.post('/:id/participation/:kind', async (req, res) => {
  const uid = req.user.id,
    mid = id(req.params.id)
  const memory = await one(uid, mid, 'AND f.accepted')
  check(!memory.locked, 423, 'Locked')
  await db.query(
    `INSERT INTO participation(memory_id,user_id,kind,approved)
 SELECT $1,$2,kind,kind='there' FROM unnest($3::text[]) AS k(kind)
 ON CONFLICT DO NOTHING`,
    [mid, uid, req.params.kind === 'shared' ? ['there', 'shared'] : ['there']],
  )
  res.sendStatus(201)
})
router.patch('/:id/participation/:kind/:userId', async (req, res) => {
  found(
    (
      await db.query(
        `UPDATE participation p SET approved=true FROM memories m WHERE p.memory_id=m.id AND m.owner_id=$1 AND m.id=$2 AND p.kind=$3 AND p.user_id=$4 AND (m.opens_on IS NULL OR m.opens_on<=${TODAY}) RETURNING p.user_id`,
        [req.user.id, id(req.params.id), req.params.kind, id(req.params.userId)],
      )
    ).rows[0],
  )
  res.sendStatus(204)
})
router.put('/:id/participation/shared/me', async (req, res) => {
  const uid = req.user.id,
    mid = id(req.params.id)
  const memory = await one(uid, mid, 'AND (m.owner_id=$1 OR f.accepted)')
  if (memory.locked) return res.sendStatus(423)
  if (memory.owner_id === uid) {
    found(
      (
        await db.query(
          `INSERT INTO participation(memory_id,user_id,kind,approved,note,photo_url)
 SELECT $1,$2,'shared',true,$3,$4 WHERE EXISTS (SELECT 1 FROM participation WHERE memory_id=$1 AND user_id<>$2 AND kind='shared' AND approved)
 ON CONFLICT(memory_id,user_id,kind) DO UPDATE SET note=excluded.note,photo_url=excluded.photo_url RETURNING user_id`,
          [mid, uid, str(req.body?.note, 500), photos.key(req.body?.photoKey, uid)],
        )
      ).rows[0],
    )
    return res.sendStatus(204)
  }
  found(
    (
      await db.query(
        "UPDATE participation SET note=$3,photo_url=$4 WHERE user_id=$1 AND memory_id=$2 AND kind='shared' AND approved RETURNING user_id",
        [uid, mid, str(req.body?.note, 5000), photos.key(req.body?.photoKey, uid)],
      )
    ).rows[0],
  )
  res.sendStatus(204)
})
router.delete('/:id/participation/:kind/:userId', async (req, res) => {
  found(
    (
      await db.query(
        `DELETE FROM participation p USING memories m WHERE p.memory_id=m.id AND (m.owner_id=$1 OR p.user_id=$1) AND m.id=$2 AND p.kind=$3 AND p.user_id=$4 RETURNING p.user_id`,
        [req.user.id, id(req.params.id), req.params.kind, id(req.params.userId)],
      )
    ).rows[0],
  )
  res.sendStatus(204)
})
module.exports = router

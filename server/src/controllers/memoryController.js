const demoMemories = require('../data/demoMemories')
const memories = require('../models/memoryModel')
const maps = require('../models/mapModel')
const friends = require('../models/friendModel')
const photos = require('../services/photos')
const geo = require('../services/geocode')
const { tellFriends } = require('./notificationController')
const { check, id, str, privacy, found, today } = require('../utils')

// database row -> what the frontend gets (same shape for demo and real data)
function toMemoryJson(row) {
  return {
    id: row.id,
    title: row.title,
    note: row.note,
    date: row.memory_date,
    lat: row.lat,
    lng: row.lng,
    placeName: row.place_name,
    district: row.district,
    city: row.city,
    emotion: row.emotion,
    tags: row.tags || [],
    people: row.people || [],
    photoUrl: row.photo_url,
    musicUrl: row.music_url || null,
    privacy: row.privacy || 'private',
  }
}

// GET /api/memories/demo -> sample memories for the map, no login or database needed
function getDemoMemories(req, res) {
  res.json(demoMemories.map(toMemoryJson))
}

// a memory row -> what this viewer gets. the answer depends on who is looking
async function toViewerJson(m, viewerId) {
  const capsule = {
    ownerId: m.owner_id,
    ownerName: m.owner_name,
    recipientId: m.recipient_id,
    recipientName: m.recipient_name,
    opensOn: m.opens_on,
  }
  // what is inside a closed capsule (and its place) never leaves the server
  if (m.locked) return { id: m.id, locked: true, ...capsule, daysLeft: Math.max(0, m.days_left) }
  const own = m.owner_id === viewerId
  const photo = own || m.recipient_id === viewerId || !m.hide_photo ? m.photo_url : null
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

// a real day as YYYY-MM-DD
function date(s) {
  check(
    typeof s === 'string' &&
      /^\d{4}-\d\d-\d\d$/.test(s) &&
      Number.isFinite(Date.parse(s)) &&
      new Date(s).toISOString().startsWith(s),
  )
  return s
}

// tags or people: a list of short texts, each one only once
function names(arr) {
  check(Array.isArray(arr) && arr.length <= 50)
  return [...new Set(arr.map((v) => str(v, 80, true)))]
}

// GET /api/memories?ownerId=5 -> the map of a user, without ownerId the viewer's own
async function getMemories(req, res) {
  const rows = await memories.getMemoriesOfMap(req.user.id, id(req.query.ownerId ?? req.user.id))
  res.json(await Promise.all(rows.map((m) => toViewerJson(m, req.user.id))))
}

// GET /api/memories/:id
async function getMemory(req, res) {
  const memory = found(await memories.getMemory(req.user.id, id(req.params.id)))
  res.json(await toViewerJson(memory, req.user.id))
}

// POST /api/memories       -> new memory
// PUT or PATCH /api/memories/:id -> change one, fields that are not sent keep their old value
async function saveMemory(req, res) {
  const uid = req.user.id
  const mid = req.params.id ? id(req.params.id) : null
  const old = mid ? found(await memories.getMemory(uid, mid, 'owner')) : {}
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
  // the keys are the column names of the memories table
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
    check(await friends.areFriends(uid, fields.recipient_id), 403, 'Friends only')
  }
  // ask for the district and city only when the pin moved
  const location = lat === old.lat && lng === old.lng ? old : await geo.reverseGeocode(lat, lng)
  fields.district = location.district?.slice(0, 80) || null
  fields.city = location.city?.slice(0, 80) || null
  fields.map_id = found(await maps.getMapId(uid, mapId == null ? null : id(mapId)))

  const saved = found(await memories.saveMemory(uid, mid, fields, persons))
  // new for the friends: a new memory, or one that was only for the owner until now
  if (!mid || old.privacy === 'private') await tellFriends(saved.id)
  res.status(mid ? 200 : 201).json(await toViewerJson(saved, uid))
}

// POST /api/memories/:id/open
// the day has come: the owner or the friend breaks the seal, each for themselves
async function openMemory(req, res) {
  const uid = req.user.id
  const mid = id(req.params.id)
  const memory = found(await memories.getMemory(uid, mid))
  if (memory.locked) {
    check(memory.days_left <= 0, 423, 'Locked')
    const forRecipient = memory.recipient_id === uid
    await memories.openCapsule(mid, forRecipient)
    // an opened capsule is a normal memory now, friends hear about it if it is shared with them
    if (!forRecipient) await tellFriends(mid)
  }
  res.json(await toViewerJson(found(await memories.getMemory(uid, mid)), uid))
}

// DELETE /api/memories/:id
async function deleteMemory(req, res) {
  const mid = id(req.params.id)
  // a friend who got this capsule only takes it off their own map
  const gift = await memories.removeGift(mid, req.user.id)
  if (!gift) found(await memories.deleteMemory(mid, req.user.id))
  res.sendStatus(204)
}

module.exports = {
  toMemoryJson,
  toViewerJson,
  getDemoMemories,
  getMemories,
  getMemory,
  saveMemory,
  openMemory,
  deleteMemory,
}

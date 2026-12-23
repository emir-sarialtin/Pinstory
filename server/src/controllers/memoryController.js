const demoMemories = require('../data/demoMemories')
const memories = require('../models/memoryModel')
const maps = require('../models/mapModel')
const friends = require('../models/friendModel')
const shares = require('../models/shareModel')
const photos = require('../services/photos')
const videos = require('../services/videos')
const geo = require('../services/geocode')
const users = require('../models/userModel')
const { tellFriends, tellRecipient } = require('./notificationController')
const { check, id, str, privacy, found, today } = require('../utils')

const NOTE_MAX = 500 // letters in the text of a memory, more does not fit on the card
const CAPSULE_MAX = 20 // closed capsules one user can have in orbit
const OLDEST_YEARS = 100 // a memory can not be older than this

// database row -> what the frontend gets (same shape for demo and real data)
function toMemoryJson(row) {
  return {
    id: row.id,
    title: row.title,
    note: row.note,
    date: row.memory_date,
    time: hour(row.memory_time),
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
    opensTime: hour(m.opens_time),
  }
  // what is inside a closed capsule (and its place) never leaves the server.
  // ready: its day (and hour) has come, the seal can be broken
  if (m.locked) return { id: m.id, locked: true, ...capsule, daysLeft: Math.max(0, m.days_left), ready: m.due }
  const own = m.owner_id === viewerId
  const partner = m.partners.some((p) => p.id === viewerId)
  const photo = own || partner || m.recipient_id === viewerId || !m.hide_photo ? m.photo_url : null
  return {
    ...toMemoryJson(m),
    ...capsule,
    shared: await toSharedJson(m, photo, viewerId),
    // "Ortak ol" is shown to a friend, if the owner allows it and there is still room
    canJoin: Boolean(
      !own &&
        m.is_friend &&
        m.owner_allows &&
        m.partners.length < shares.MAX_PARTNERS &&
        m.recipient_id == null &&
        m.my_share == null,
    ),
    joinStatus: !partner && m.my_share === false ? 'pending' : null,
    isFriend: !!m.is_friend,
    mapId: m.map_id,
    locked: false,
    hidePhoto: m.hide_photo,
    // a memory with a video: photoUrl is a still picture of it, videoUrl the video itself
    photoUrl: await photos.sign(photo),
    videoUrl: await videos.sign(photo),
    ...(own ? { photoKey: photo } : {}),
  }
}

// the shared part of a memory, or null if nobody joined it.
// partners: the friends who joined, in the order they joined.
// views: the owner's side first, then one side for every partner who told it in their own words.
// null if nobody did, then everyone sees the same card
async function toSharedJson(m, ownerPhoto, viewerId) {
  if (m.partners.length === 0) return null
  const tellers = m.partners.filter((p) => p.ownView)
  const shared = {
    partners: m.partners.map((p) => ({ id: p.id, name: p.name, ownView: p.ownView })),
    // the first partner, for a page that was loaded before more people could join
    partnerId: m.partners[0].id,
    partnerName: m.partners[0].name,
    ownView: tellers.length > 0,
    views: null,
  }
  if (tellers.length > 0) {
    shared.views = [
      {
        userId: m.owner_id,
        name: m.owner_name,
        note: m.note,
        photoUrl: await photos.sign(ownerPhoto),
        videoUrl: await videos.sign(ownerPhoto),
        musicUrl: m.music_url || null,
        emotion: m.emotion,
      },
    ]
    for (const p of tellers)
      shared.views.push({
        userId: p.id,
        name: p.name,
        note: p.note,
        photoUrl: await photos.sign(p.photo),
        musicUrl: p.music || null,
        emotion: p.emotion,
      })
    // a partner needs the key of their photo to keep it when they edit their side
    const mine = tellers.find((p) => p.id === viewerId)
    if (mine) shared.myPhotoKey = mine.photo
  }
  return shared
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

// "18:30:00" from the database -> "18:30"
function hour(value) {
  return value ? value.slice(0, 5) : null
}

// an hour of the day as HH:MM, or nothing
function time(s) {
  if (s == null || s === '') return null
  check(typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s))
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
    time: clock = hour(old.memory_time),
    opensOn = old.opens_on,
    opensTime = hour(old.opens_time),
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
    // an older, longer text can stay as it is
    note: note === old.note ? old.note : str(note, NOTE_MAX),
    memory_date: date(day),
    lat,
    lng,
    place_name: str(placeName, 120),
    emotion: str(emotion, 20),
    tags: names(tags),
    photo_url: videos.isVideo(photoKey) ? videos.key(photoKey, uid) : photos.key(photoKey, uid),
    music_url: str(musicUrl, 2048),
    privacy: privacy(access),
    hide_photo: hidePhoto,
    opens_on: opensOn == null ? null : date(opensOn),
  }
  // not in the future and not too long ago. one day of room, the user can be in another time zone
  if (fields.memory_date !== old.memory_date) {
    const oldest = Number(today().slice(0, 4)) - OLDEST_YEARS + today().slice(4)
    check(fields.memory_date <= today(1) && fields.memory_date >= oldest)
  }
  if (await memories.hasTimeColumns()) {
    fields.memory_time = time(clock)
    fields.opens_time = fields.opens_on ? time(opensTime) : null
  }
  if (fields.opens_on && fields.opens_on !== old.opens_on) {
    // a new capsule, or an opened memory that is closed again
    check(fields.opens_on >= today())
    check((await memories.countCapsules(uid)) < CAPSULE_MAX, 409, 'Capsule limit reached')
    // a shared memory belongs to more than one person, its owner can not lock it away
    check(!old.partners?.length, 400, 'A shared memory can not be sealed')
    fields.owner_opened = false
    fields.recipient_opened = false
  }
  // only a new capsule can be sent to someone, and only to a friend
  if (!mid && req.body?.recipientId != null) {
    check(fields.opens_on)
    fields.recipient_id = id(req.body.recipientId)
    check(await friends.areFriends(uid, fields.recipient_id), 403, 'Friends only')
    // the friend can switch capsules from others off in the settings
    check(await users.takesCapsules(fields.recipient_id), 403, 'This user does not take capsules')
  }
  // ask for the district and city only when the pin moved
  const location = lat === old.lat && lng === old.lng ? old : await geo.reverseGeocode(lat, lng)
  fields.district = location.district?.slice(0, 80) || null
  fields.city = location.city?.slice(0, 80) || null
  fields.map_id = found(await maps.getMapId(uid, mapId == null ? null : id(mapId)))

  const saved = found(await memories.saveMemory(uid, mid, fields, persons))
  // the old video is not on any memory now
  if (old.photo_url !== fields.photo_url) await videos.remove(old.photo_url)
  // new for the friends: a new memory, or one that was only for the owner until now
  if (!mid || old.privacy === 'private') await tellFriends(saved.id)
  // the friend who gets a capsule hears about it right away, not what is inside
  if (fields.recipient_id) await tellRecipient(saved.id)
  res.status(mid ? 200 : 201).json(await toViewerJson(saved, uid))
}

// POST /api/memories/:id/open
// the day has come: the owner or the friend breaks the seal, each for themselves
async function openMemory(req, res) {
  const uid = req.user.id
  const mid = id(req.params.id)
  const memory = found(await memories.getMemory(uid, mid))
  if (memory.locked) {
    check(memory.due, 423, 'Locked')
    const forRecipient = memory.recipient_id === uid
    await memories.openCapsule(mid, forRecipient)
    // an opened capsule is a normal memory now, friends hear about it if it is shared with them
    if (!forRecipient) await tellFriends(mid)
  }
  res.json(await toViewerJson(found(await memories.getMemory(uid, mid)), uid))
}

// runs before a video is uploaded (POST /api/videos): the free storage is small,
// so a user can have a video on only a few memories
async function videoLimit(req, res, next) {
  check((await memories.countVideos(req.user.id)) < videos.MAX_PER_USER, 409, 'Video limit reached')
  next()
}

// DELETE /api/memories/:id
async function deleteMemory(req, res) {
  const mid = id(req.params.id)
  // a friend who got this capsule only takes it off their own map
  const gift = await memories.removeGift(mid, req.user.id)
  if (!gift) {
    // a partner who wrote their own side keeps it as a memory of their own
    await shares.endOfMemory(mid, req.user.id)
    const gone = found(await memories.deleteMemory(mid, req.user.id))
    await videos.remove(gone.photo_url)
  }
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
  videoLimit,
}

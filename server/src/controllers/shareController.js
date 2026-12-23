const shares = require('../models/shareModel')
const memories = require('../models/memoryModel')
const photos = require('../services/photos')
const videos = require('../services/videos')
const { NOTE_MAX, check, id, str, found } = require('../utils')

// the partner's own side of a shared memory: text, photo or short video, song and emotion.
// place, date and title belong to the memory itself and stay the same for both
// oldNote: what they wrote before. a text from before the limit can stay as it is
function readPart(body, userId, oldNote) {
  const { note, photoKey, musicUrl, emotion } = body || {}
  check(!musicUrl || /^https:\/\//i.test(musicUrl))
  const part = {
    note: note === oldNote ? oldNote : str(note, NOTE_MAX),
    // a video is kept like on a memory: its key is saved in the place of the photo (see videos.js)
    photoKey: videos.isVideo(photoKey) ? videos.key(photoKey, userId) : photos.key(photoKey, userId),
    musicUrl: str(musicUrl, 2048),
    emotion: str(emotion, 20),
  }
  // an empty side would be the same as the "same view"
  check(part.note || part.photoKey, 400, 'Write a note, or add a photo or a video')
  return part
}

// POST /api/memories/:id/share { ownView, note, photoKey, musicUrl, emotion }
// "Ortak ol" on a memory of a friend. the owner has to approve it
async function requestShare(req, res) {
  const uid = req.user.id
  const mid = id(req.params.id)
  const memory = found(await memories.getMemory(uid, mid, 'friend'))
  check(!memory.locked, 423, 'Locked')
  // the owner closed sharing, the memory is full, this friend is in it already, or it is a capsule for someone
  const partners = memory.partners
  check(
    memory.owner_allows &&
      partners.length < shares.MAX_PARTNERS &&
      !partners.some((p) => p.id === uid) &&
      memory.recipient_id == null,
    403,
    'Not open for sharing',
  )
  await shares.request(mid, uid, req.body?.ownView === true ? readPart(req.body, uid) : null)
  res.sendStatus(201)
}

// PUT /api/memories/:id/share { note, photoKey, musicUrl, emotion }
// the partner tells the memory in their own words ("Kendi gözümden anlat"), or changes what they wrote
async function saveMyView(req, res) {
  const mid = id(req.params.id)
  const share = found(await shares.getShare(mid, req.user.id))
  const part = readPart(req.body, req.user.id, share.note)
  found(await shares.savePart(mid, req.user.id, part))
  // the old video is not on any side now
  if (share.photo_url !== part.photoKey) await videos.remove(share.photo_url)
  res.sendStatus(204)
}

// PATCH /api/memories/:id/share/:userId -> the owner says yes
async function approveShare(req, res) {
  found(await shares.approve(req.user.id, id(req.params.id), id(req.params.userId)))
  res.sendStatus(204)
}

// DELETE /api/memories/:id/share/:userId
// the owner declines or ends it, or the partner takes the request back or leaves
async function endShare(req, res) {
  const mid = id(req.params.id)
  const userId = id(req.params.userId)
  const share = found(await shares.getShare(mid, userId))
  check(share.owner_id === req.user.id || userId === req.user.id, 404, 'Not found')
  await videos.removeUnused(await shares.endOne(mid, userId))
  res.sendStatus(204)
}

module.exports = { requestShare, saveMyView, approveShare, endShare }

const participation = require('../models/participationModel')
const memories = require('../models/memoryModel')
const photos = require('../services/photos')
const { toViewerJson } = require('./memoryController')
const { check, id, str, found } = require('../utils')

// used by the routes for every :kind in the URL
function checkKind(req, res, next, kind) {
  check(['shared', 'there'].includes(kind))
  next()
}

// GET /api/memories/participation -> "I was there" marks and shared memories of the viewer
async function getParticipation(req, res) {
  const uid = req.user.id
  const rows = await participation.getParticipation(uid)
  res.json(
    await Promise.all(
      rows.map(async (row) => ({
        memory: await toViewerJson(row, uid),
        userId: row.user_id,
        username: row.username,
        name: row.participant_name,
        kind: row.kind,
        approved: row.approved,
        note: row.extra,
        photoUrl: await photos.sign(row.extra_photo),
        ...(row.user_id === uid ? { photoKey: row.extra_photo } : {}),
      })),
    ),
  )
}

// POST /api/memories/:id/participation/:kind -> only on a memory of a friend
async function joinMemory(req, res) {
  const mid = id(req.params.id)
  const memory = found(await memories.getMemory(req.user.id, mid, 'friend'))
  check(!memory.locked, 423, 'Locked')
  await participation.join(mid, req.user.id, req.params.kind)
  res.sendStatus(201)
}

// PATCH /api/memories/:id/participation/:kind/:userId -> the owner approves
async function approveParticipation(req, res) {
  found(
    await participation.approve(
      req.user.id,
      id(req.params.id),
      req.params.kind,
      id(req.params.userId),
    ),
  )
  res.sendStatus(204)
}

// PUT /api/memories/:id/participation/shared/me { note, photoKey }
// the viewer's own note and photo on a shared memory
async function saveMyPart(req, res) {
  const uid = req.user.id
  const mid = id(req.params.id)
  const memory = found(await memories.getMemory(uid, mid, 'ownerOrFriend'))
  if (memory.locked) return res.sendStatus(423)
  const photoKey = photos.key(req.body?.photoKey, uid)
  if (memory.owner_id === uid)
    found(await participation.saveOwnerPart(mid, uid, str(req.body?.note, 500), photoKey))
  else found(await participation.saveFriendPart(mid, uid, str(req.body?.note, 5000), photoKey))
  res.sendStatus(204)
}

// DELETE /api/memories/:id/participation/:kind/:userId
async function removeParticipation(req, res) {
  found(
    await participation.remove(
      req.user.id,
      id(req.params.id),
      req.params.kind,
      id(req.params.userId),
    ),
  )
  res.sendStatus(204)
}

module.exports = {
  checkKind,
  getParticipation,
  joinMemory,
  approveParticipation,
  saveMyPart,
  removeParticipation,
}

const users = require('../models/userModel')
const photos = require('../services/photos')
const { id, str, found } = require('../utils')

// database row -> what the frontend gets, with a link to the photo instead of its key
async function toUserJson({ avatarKey, ...user }) {
  return { ...user, avatarUrl: await photos.sign(avatarKey) }
}

// GET /api/users?q=den
async function findUsers(req, res) {
  const rows = await users.searchUsers(req.user.id, str(req.query.q, 40, true))
  res.json(await Promise.all(rows.map(toUserJson)))
}

// GET /api/profile -> the logged in user
async function getProfile(req, res) {
  const profile = found(await users.getProfile(req.user.id))
  res.json(await toUserJson({ ...req.user, ...profile }))
}

// PATCH /api/profile { bio, avatarKey, name } -> what is not sent stays as it is
async function updateProfile(req, res) {
  const { bio = req.user.bio, avatarKey = req.user.avatarKey, name } = req.body || {}
  const profile = await users.updateProfile(req.user.id, {
    bio: str(bio, 500),
    avatarKey: photos.key(avatarKey, req.user.id),
    name: name === undefined ? null : str(name, 40, true),
  })
  res.json(await toUserJson(profile))
}

// GET /api/users/:id -> profile of someone else
async function getUser(req, res) {
  const user = found(await users.getUserWithMapPrivacy(id(req.params.id)))
  res.json(await toUserJson(user))
}

// GET /api/admin/users (admin only)
async function getAllUsers(req, res) {
  res.json(await users.getAllUsers())
}

// DELETE /api/admin/users/:id (admin only)
async function deleteUser(req, res) {
  found(await users.deleteUser(id(req.params.id)))
  res.sendStatus(204)
}

module.exports = {
  toUserJson,
  findUsers,
  getProfile,
  updateProfile,
  getUser,
  getAllUsers,
  deleteUser,
}

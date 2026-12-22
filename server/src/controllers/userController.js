const { searchUsers } = require('../models/userModel')
const photos = require('../services/photos')
const { str } = require('../utils')

// database row -> what the frontend gets, with a link to the photo instead of its key
async function toUserJson({ avatarKey, ...user }) {
  return { ...user, avatarUrl: await photos.sign(avatarKey) }
}

// GET /api/users?q=den
async function findUsers(req, res) {
  const rows = await searchUsers(req.user.id, str(req.query.q, 40, true))
  res.json(await Promise.all(rows.map(toUserJson)))
}

module.exports = { findUsers, toUserJson }

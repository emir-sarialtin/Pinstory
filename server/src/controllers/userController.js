const bcrypt = require('bcryptjs')
const users = require('../models/userModel')
const photos = require('../services/photos')
const videos = require('../services/videos')
const { check, id, str, username: validName, password: validPassword, found } = require('../utils')

// the background colours of the site. the frontend has the same names (components/profile/colors.js).
// the second row are the old profile colours, an account may still have one of them saved
const COLORS = [
  'petrol', 'lacivert', 'murdum', 'orman', 'kahve',
  'kagit', 'deniz', 'kum', 'gul', 'adacayi', 'gece',
]

// database row -> what the frontend gets, with a link to the photo instead of its key
async function toUserJson({ avatarKey, ...user }) {
  return { ...user, avatarUrl: await photos.sign(avatarKey) }
}

// GET /api/users?q=den
async function findUsers(req, res) {
  const rows = await users.searchUsers(req.user.id, str(req.query.q, 40, true))
  res.json(await Promise.all(rows.map(toUserJson)))
}

// GET /api/profile -> the logged in user, with the numbers of the profile page
async function getProfile(req, res) {
  const profile = found(await users.getProfile(req.user.id))
  const stats = await users.getStats(req.user.id)
  res.json(await toUserJson({ ...req.user, ...profile, ...stats }))
}

// PATCH /api/profile { bio, avatarKey, name, username, color, allowSharing, allowCapsules }
// -> what is not sent stays as it is. everything here changes only the account of the logged in user
async function updateProfile(req, res) {
  const old = found(await users.getProfile(req.user.id))
  const { bio = old.bio, avatarKey = old.avatarKey, name, username, color = old.color, allowSharing, allowCapsules } =
    req.body || {}
  check(color === null || COLORS.includes(color))
  check(allowSharing === undefined || typeof allowSharing === 'boolean')
  check(allowCapsules === undefined || typeof allowCapsules === 'boolean')
  if (allowCapsules !== undefined) {
    // without the column the switch can not be kept, better to say so than to pretend
    check(await users.hasCapsuleColumn(), 503, 'This setting can not be saved yet')
    await users.setAllowCapsules(req.user.id, allowCapsules)
  }
  const profile = await users
    .updateProfile(req.user.id, {
      bio: str(bio, 500),
      avatarKey: photos.key(avatarKey, req.user.id),
      name: name === undefined ? null : str(name, 40, true),
      username: username === undefined ? null : validName(username),
      color,
      allowSharing: allowSharing ?? null,
    })
    .catch((err) => {
      // tell the form that the username is taken
      if (err.code === '23505') err.field = 'username'
      throw err
    })
  res.json(await toUserJson(profile))
}

// the current password has to be typed again before the password changes or the account is deleted.
// 403 and not 401, because 401 means "not logged in" to the frontend
async function checkPassword(userId, typed) {
  check(typeof typed === 'string' && Buffer.byteLength(typed) <= 72)
  check(await bcrypt.compare(typed, await users.getPasswordHash(userId)), 403, 'Wrong password')
}

// PUT /api/profile/password { oldPassword, newPassword }
async function changePassword(req, res) {
  const { oldPassword, newPassword } = req.body || {}
  validPassword(newPassword)
  await checkPassword(req.user.id, oldPassword)
  await users.setPasswordHash(req.user.id, await bcrypt.hash(newPassword, 12))
  res.sendStatus(204)
}

// DELETE /api/profile { password } -> the user deletes their own account, for good
async function deleteAccount(req, res) {
  await checkPassword(req.user.id, req.body?.password)
  await users.deleteAccount(req.user.id)
  await photos.removeAll(req.user.id)
  await videos.removeAll(req.user.id)
  res.sendStatus(204)
}

// GET /api/users/:id -> profile of someone else.
// a private profile only shows its name and photo to people who are not friends
async function getUser(req, res) {
  const user = found(await users.getUserFor(req.user.id, id(req.params.id)))
  const open = user.id === req.user.id || user.isFriend || user.mapPrivacy === 'public'
  if (!open) {
    const { id: userId, username, name, avatarKey, mapPrivacy } = user
    return res.json(await toUserJson({ id: userId, username, name, avatarKey, mapPrivacy, isFriend: false, locked: true }))
  }
  res.json(await toUserJson({ ...user, ...(await users.getStats(user.id)), locked: false }))
}

// GET /api/admin/users (admin only)
async function getAllUsers(req, res) {
  const rows = await users.getAllUsers()
  res.json(await Promise.all(rows.map(toUserJson)))
}

// GET /api/admin/stats (admin only) -> how many users, memories and friendships there are
async function getAdminStats(req, res) {
  res.json(await users.getCounts())
}

// DELETE /api/admin/users/:id (admin only)
async function deleteUser(req, res) {
  const userId = id(req.params.id)
  found(await users.deleteUser(userId))
  await photos.removeAll(userId)
  await videos.removeAll(userId)
  res.sendStatus(204)
}

module.exports = {
  toUserJson,
  findUsers,
  getProfile,
  updateProfile,
  changePassword,
  deleteAccount,
  getUser,
  getAllUsers,
  getAdminStats,
  deleteUser,
}

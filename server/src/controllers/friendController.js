const friends = require('../models/friendModel')
const shares = require('../models/shareModel')
const videos = require('../services/videos')
const { toUserJson } = require('./userController')
const { check, id, found } = require('../utils')

// GET /api/friends -> friends and open requests
async function getFriends(req, res) {
  const rows = await friends.getFriends(req.user.id)
  res.json(await Promise.all(rows.map(toUserJson)))
}

// POST /api/friends/:id -> send a request
async function addFriend(req, res) {
  const otherId = id(req.params.id)
  check(req.user.id !== otherId)
  await friends.addRequest(req.user.id, otherId)
  res.sendStatus(201)
}

// PATCH /api/friends/:id -> accept the request of this user
async function acceptFriend(req, res) {
  found(await friends.acceptRequest(req.user.id, id(req.params.id)))
  res.sendStatus(204)
}

// DELETE /api/friends/:id -> remove a friend, or say no to a request
async function removeFriend(req, res) {
  const otherId = id(req.params.id)
  // shared memories are only between friends, so they end with the friendship
  await videos.removeUnused(await shares.endBetween(req.user.id, otherId))
  await friends.removeFriend(req.user.id, otherId)
  res.sendStatus(204)
}

module.exports = { getFriends, addFriend, acceptFriend, removeFriend }

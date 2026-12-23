const notifications = require('../models/notificationModel')
const shares = require('../models/shareModel')
const { toUserJson } = require('./userController')
const { id } = require('../utils')

// a row about a shared memory -> { memoryId, title, ..., user }
async function toShareJson({ memoryId, title, ownView, seen, ...user }) {
  return { memoryId, title, ownView, seen, user: await toUserJson(user) }
}

// GET /api/notifications -> friend requests to answer + new memories of friends + capsules friends sent us
// + shared memories: friends who want to join one of ours, and our own requests that were approved
async function getNotifications(req, res) {
  const [requests, news, capsules, shareRequests, shareAnswers] = await Promise.all([
    notifications.getFriendRequests(req.user.id),
    notifications.getMemoryNews(req.user.id),
    notifications.getCapsuleNews(req.user.id),
    shares.getRequests(req.user.id),
    shares.getAnswers(req.user.id),
  ])
  res.json({
    requests: await Promise.all(requests.map(toUserJson)),
    shareRequests: await Promise.all(shareRequests.map(toShareJson)),
    shareAnswers: await Promise.all(shareAnswers.map(toShareJson)),
    capsules: await Promise.all(
      capsules.map(async ({ newsId, seen, createdAt, memoryId, opensOn, ...user }) => ({
        id: newsId,
        seen,
        createdAt,
        memoryId,
        opensOn,
        sender: await toUserJson(user),
      })),
    ),
    memories: await Promise.all(
      news.map(async ({ newsId, seen, createdAt, memoryId, title, ...user }) => ({
        id: newsId,
        seen,
        createdAt,
        memoryId,
        title,
        owner: await toUserJson(user),
      })),
    ),
  })
}

// PATCH /api/notifications/seen { lastId }
async function seeNotifications(req, res) {
  await notifications.markSeen(req.user.id, id(req.body?.lastId))
  res.sendStatus(204)
}

// PATCH /api/notifications/shares-seen -> the user saw that their requests were approved
async function seeShareAnswers(req, res) {
  await shares.markAnswersSeen(req.user.id)
  res.sendStatus(204)
}

// called after a memory is saved. the memory is already safe, so a problem here is only logged
function tellFriends(memoryId) {
  return notifications
    .addForFriends(memoryId)
    .catch((err) => console.error('could not notify friends:', err.message))
}

// called after a capsule for a friend is sealed
function tellRecipient(memoryId) {
  return notifications
    .addForRecipient(memoryId)
    .catch((err) => console.error('could not notify the friend:', err.message))
}

module.exports = { getNotifications, seeNotifications, seeShareAnswers, tellFriends, tellRecipient }

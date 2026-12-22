const notifications = require('../models/notificationModel')
const { toUserJson } = require('./userController')
const { id } = require('../utils')

// GET /api/notifications -> friend requests to answer + new memories of friends
async function getNotifications(req, res) {
  const [requests, news] = await Promise.all([
    notifications.getFriendRequests(req.user.id),
    notifications.getMemoryNews(req.user.id),
  ])
  res.json({
    requests: await Promise.all(requests.map(toUserJson)),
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

// called after a memory is saved. the memory is already safe, so a problem here is only logged
function tellFriends(memoryId) {
  return notifications
    .addForFriends(memoryId)
    .catch((err) => console.error('could not notify friends:', err.message))
}

module.exports = { getNotifications, seeNotifications, tellFriends }

import { api } from './api.js'

const CHECK_EVERY = 60000 // one minute is enough, this is not a chat

// { requests: people who want to be friends, memories: new memories of friends,
//   capsules: time capsules that friends sent us,
//   shareRequests: friends who want to join one of our memories, shareAnswers: our requests that were approved }
export const getNotifications = () => api('notifications')

// everything up to this notification was seen
export const markSeen = (lastId) => api('notifications/seen', 'PATCH', { lastId })

// the user saw that their requests to join were approved
export const markSharesSeen = () => api('notifications/shares-seen', 'PATCH')

// what still waits for an answer. it stays in the number until the user answers
export function countWaiting({ requests, shareRequests }) {
  return requests.length + shareRequests.length
}

export function countNew(news) {
  const told = [...news.memories, ...(news.capsules || []), ...news.shareAnswers]
  return countWaiting(news) + told.filter((n) => !n.seen).length
}

// calls check() every minute, but only while the user looks at the page.
// also when they come back to the tab and when a friendship or a shared memory changes. returns a stop function
export function watchNotifications(check) {
  function checkIfVisible() {
    if (document.visibilityState === 'visible') check()
  }
  const timer = setInterval(checkIfVisible, CHECK_EVERY)
  document.addEventListener('visibilitychange', checkIfVisible)
  window.addEventListener('friends-changed', check)
  window.addEventListener('shares-changed', check)
  return () => {
    window.removeEventListener('shares-changed', check)
    clearInterval(timer)
    document.removeEventListener('visibilitychange', checkIfVisible)
    window.removeEventListener('friends-changed', check)
  }
}

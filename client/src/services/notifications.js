import { api } from './api.js'

const CHECK_EVERY = 60000 // one minute is enough, this is not a chat

// { requests: people who want to be friends, memories: new memories of friends }
export const getNotifications = () => api('notifications')

// everything up to this notification was seen
export const markSeen = (lastId) => api('notifications/seen', 'PATCH', { lastId })

export function countNew({ requests, memories }) {
  return requests.length + memories.filter((n) => !n.seen).length
}

// calls check() every minute, but only while the user looks at the page.
// also when they come back to the tab and when a friendship changes. returns a stop function
export function watchNotifications(check) {
  function checkIfVisible() {
    if (document.visibilityState === 'visible') check()
  }
  const timer = setInterval(checkIfVisible, CHECK_EVERY)
  document.addEventListener('visibilitychange', checkIfVisible)
  window.addEventListener('friends-changed', check)
  return () => {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', checkIfVisible)
    window.removeEventListener('friends-changed', check)
  }
}

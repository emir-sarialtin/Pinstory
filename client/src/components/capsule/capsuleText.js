// small texts about time capsules, used on the globe and in the capsule window
import { currentUserId } from '../memory/memoryUtils.js'

// closed, but its day has come
export function isReady(capsule) {
  return capsule.daysLeft === 0
}

export function countdown(capsule) {
  return isReady(capsule) ? 'Açılmaya hazır' : capsule.daysLeft + ' gün kaldı'
}

// null for a capsule the user made for themselves
export function capsuleFriend(memory) {
  if (memory.recipientId == null) return null
  return memory.recipientId === currentUserId() ? 'Gönderen: ' + memory.ownerName : 'Kime: ' + memory.recipientName
}

// the ones that can be opened come first, then the one that opens next
export function soonestFirst(capsules) {
  return [...capsules].sort((a, b) => a.daysLeft - b.daysLeft)
}

// small helpers for time capsules
import { currentUserId } from '../memory/memoryUtils.js'

// closed, but its day has come
export function isReady(capsule) {
  return capsule.daysLeft === 0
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

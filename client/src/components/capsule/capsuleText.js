// small helpers for time capsules
import { currentUserId } from '../memory/memoryUtils.js'

// closed capsules one user can have at the same time (the server checks the same number)
export const CAPSULE_MAX = 20

// closed, but its day (and hour) has come
export function isReady(capsule) {
  return capsule.ready ?? capsule.daysLeft === 0
}

// there are five capsule designs. which one a capsule gets comes from its id,
// so it looks random but never changes
export const KINDS = 5
export function capsuleKind(capsule) {
  return (Number(capsule.id) * 7 + 3) % KINDS
}

// "124 gün kaldı", "Yarın açılıyor", "Bugün 18:00’de açılıyor", "Açılmaya hazır"
export function countdown(capsule) {
  if (isReady(capsule)) return 'Açılmaya hazır'
  if (capsule.daysLeft === 0) return 'Bugün ' + capsule.opensTime + '’de açılıyor'
  if (capsule.daysLeft === 1) return 'Yarın açılıyor'
  return capsule.daysLeft + ' gün kaldı'
}

// null for a capsule the user made for themselves
export function capsuleFriend(memory) {
  if (memory.recipientId == null) return null
  return memory.recipientId === currentUserId() ? 'Gönderen: ' + memory.ownerName : 'Kime: ' + memory.recipientName
}

// the ones that can be opened come first, then the one that opens next
export function soonestFirst(capsules) {
  return [...capsules].sort(
    (a, b) => isReady(b) - isReady(a) || a.daysLeft - b.daysLeft || (a.opensTime || '').localeCompare(b.opensTime || ''),
  )
}

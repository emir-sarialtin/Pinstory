// In-browser stand-in for the social API until the backend exists (issue #8).
// Data lives in localStorage, so the flows (friend request -> accept, shared memory
// request -> approve) survive a refresh and can be tried as two different users
// with the "Demo kullanıcı" switcher.
//
// The privacy rules here are the ones the real API must apply on the server.

const STORAGE_KEY = 'pinstory-demo-social-v1'
const USER_KEY = 'pinstory-demo-user'

// small svg "photos" so photo hiding can be tried without real uploads
function photo(from, to, emoji) {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs>` +
    `<rect width="400" height="300" fill="url(#g)"/><text x="200" y="185" font-size="110" text-anchor="middle">${emoji}</text></svg>`
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}

function seed() {
  return {
    nextId: 100,
    users: [
      { id: 1, username: 'burcu', name: 'Burcu', bio: 'Haritası anı dolu.', avatarUrl: null, mapPrivacy: 'friends' },
      { id: 2, username: 'deniz', name: 'Deniz', bio: 'Kahve, kod ve uzun yürüyüşler.', avatarUrl: null, mapPrivacy: 'friends' },
      { id: 3, username: 'emir', name: 'Emir', bio: 'Her şeyi çizerim.', avatarUrl: null, mapPrivacy: 'public' },
      { id: 4, username: 'ece', name: 'Ece', bio: '', avatarUrl: null, mapPrivacy: 'private' },
    ],
    // status: 'pending' (fromId asked toId) | 'accepted'
    friendships: [
      { id: 1, fromId: 1, toId: 2, status: 'accepted' },
      { id: 2, fromId: 3, toId: 1, status: 'pending' },
    ],
    memories: [
      m(11, 1, 'Kordon’da gün batımı', '2026-02-14', 38.4326, 27.1385, 'Kordon', 'ask', 'friends', photo('#f6c28b', '#d9546e', '🌅')),
      m(12, 1, 'Proje gecesi', '2026-03-21', 38.4532, 27.2289, 'Kampüs', 'heyecan', 'public', null),
      m(13, 1, 'Dedemin evi', '2026-03-02', 38.3209, 26.3046, 'Çeşme', 'nostalji', 'private', null),
      m(21, 2, 'Kapadokya balonları', '2026-05-03', 38.6431, 34.8289, 'Göreme', 'heyecan', 'friends', photo('#fbd38d', '#e8743b', '🎈')),
      m(22, 2, 'Kemeraltı’nda kahve', '2026-05-11', 38.4189, 27.1287, 'Kemeraltı', 'huzur', 'public', photo('#e9d8b8', '#7aa37a', '☕'), true),
      m(23, 2, 'Roma', '2026-08-08', 41.9009, 12.4833, 'Trevi Çeşmesi', 'heyecan', 'friends', null),
      m(24, 2, 'Gizli günlük', '2026-09-01', 38.46, 27.21, 'Bornova', 'huzun', 'private', null),
      m(31, 3, 'Mezuniyet provası', '2026-06-20', 38.4532, 27.2289, 'Kampüs', 'mutluluk', 'public', photo('#fff1b8', '#f2b134', '🎓')),
      m(32, 3, 'Alaçatı rüzgârı', '2026-07-30', 38.2814, 26.3734, 'Alaçatı', 'huzur', 'friends', null),
      m(41, 4, 'Bozcaada', '2026-07-14', 39.8352, 26.0717, 'Bozcaada', 'huzur', 'friends', null),
    ],
    wasThere: [], // { userId, memoryId } - only that user ever sees their list
    sharedRequests: [], // { id, memoryId, requesterId, status: 'pending' | 'approved' | 'rejected' }
    contributions: [], // { id, memoryId, userId, note, createdAt } - "X'in hatırladığı"
  }
}

function m(id, ownerId, title, date, lat, lng, placeName, emotion, privacy, photoUrl, photoHidden = false) {
  return { id, ownerId, title, date, lat, lng, placeName, emotion, privacy, photoUrl, photoHidden, note: null, people: [] }
}

// ---------- storage ----------

let state = null

function load() {
  if (state) return state
  try {
    state = JSON.parse(localStorage.getItem(STORAGE_KEY)) || seed()
  } catch {
    state = seed()
  }
  return state
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

export function resetDemo() {
  state = seed()
  save()
}

export function currentUserId() {
  return Number(localStorage.getItem(USER_KEY)) || 1
}

export function setCurrentUserId(id) {
  localStorage.setItem(USER_KEY, String(id))
}

function newId() {
  const s = load()
  s.nextId += 1
  return s.nextId
}

// ---------- helpers ----------

export function findUser(id) {
  return load().users.find((u) => u.id === id) || null
}

export function publicUser(u) {
  return { id: u.id, username: u.username, name: u.name, bio: u.bio, avatarUrl: u.avatarUrl }
}

export function friendship(a, b) {
  return load().friendships.find((f) => (f.fromId === a && f.toId === b) || (f.fromId === b && f.toId === a)) || null
}

export function areFriends(a, b) {
  const f = friendship(a, b)
  return Boolean(f && f.status === 'accepted')
}

// 'none' | 'friends' | 'sent' (I asked them) | 'received' (they asked me) | 'self'
export function relation(viewerId, userId) {
  if (viewerId === userId) return 'self'
  const f = friendship(viewerId, userId)
  if (!f) return 'none'
  if (f.status === 'accepted') return 'friends'
  return f.fromId === viewerId ? 'sent' : 'received'
}

export function sharedRequest(memoryId, userId) {
  return load().sharedRequests.find((r) => r.memoryId === memoryId && r.requesterId === userId) || null
}

// people who share this memory with its owner (approved requests)
export function sharedWith(memoryId) {
  return load()
    .sharedRequests.filter((r) => r.memoryId === memoryId && r.status === 'approved')
    .map((r) => r.requesterId)
}

// ---------- the privacy rules ----------
// The owner always sees everything. People on a shared memory always see that memory.
// Everyone else: the map privacy must allow them, then the memory privacy must allow them.
export function canSeeMap(owner, viewerId) {
  if (owner.id === viewerId) return true
  if (owner.mapPrivacy === 'public') return true
  if (owner.mapPrivacy === 'friends') return areFriends(owner.id, viewerId)
  return false
}

export function canSeeMemory(memory, viewerId) {
  if (memory.ownerId === viewerId) return true
  if (sharedWith(memory.id).includes(viewerId)) return true
  const owner = findUser(memory.ownerId)
  if (!canSeeMap(owner, viewerId)) return false
  if (memory.privacy === 'public') return true
  if (memory.privacy === 'friends') return areFriends(memory.ownerId, viewerId)
  return false
}

// what a viewer gets for one memory: hidden photos are removed, not just flagged
export function memoryFor(memory, viewerId) {
  const isOwner = memory.ownerId === viewerId
  const s = load()
  const request = sharedRequest(memory.id, viewerId)
  return {
    ...memory,
    photoUrl: isOwner || !memory.photoHidden ? memory.photoUrl : null,
    photoHidden: isOwner ? memory.photoHidden : undefined,
    owner: publicUser(findUser(memory.ownerId)),
    isOwner,
    wasThere: s.wasThere.some((w) => w.userId === viewerId && w.memoryId === memory.id),
    sharedStatus: request ? request.status : null, // my request on someone else's memory
    sharedWith: sharedWith(memory.id).map((id) => publicUser(findUser(id))),
    contributions: s.contributions
      .filter((c) => c.memoryId === memory.id)
      .map((c) => ({ ...c, user: publicUser(findUser(c.userId)) })),
  }
}

export function getState() {
  return load()
}

export function commit() {
  save()
}

export { newId }

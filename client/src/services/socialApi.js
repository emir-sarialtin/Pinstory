// Profile, friends, privacy, "I was there" and shared memories.
//
// The backend for these comes with issue #8. Until then every function here runs on
// the in-browser demo store (services/demo/socialStore.js). Each function names the
// REST endpoint it will call; docs/social-api.md lists them with their JSON.
// When the API exists, only this file changes, the pages stay the same.

import * as store from './demo/socialStore.js'

// fake network delay so loading states are visible while testing
function reply(fn) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        const result = fn()
        store.commit()
        resolve(result)
      } catch (err) {
        reject(err)
      }
    }, 150)
  })
}

function fail(message) {
  throw new Error(message)
}

const me = () => store.currentUserId()

// ---------- demo only ----------

export const isDemo = true

export function listDemoUsers() {
  return store.getState().users.map(store.publicUser)
}

export function getDemoUserId() {
  return store.currentUserId()
}

export function switchDemoUser(id) {
  store.setCurrentUserId(id)
}

export function resetDemoData() {
  store.resetDemo()
}

// ---------- profile ----------

// GET /api/profile/me
export function getMyProfile() {
  return reply(() => {
    const u = store.findUser(me())
    return { ...store.publicUser(u), mapPrivacy: u.mapPrivacy }
  })
}

// PUT /api/profile/me  { name, bio, avatarUrl, mapPrivacy }
export function updateMyProfile(changes) {
  return reply(() => {
    const u = store.findUser(me())
    const name = (changes.name ?? u.name).trim()
    if (!name) fail('İsim boş olamaz.')
    if (changes.mapPrivacy && !['public', 'friends', 'private'].includes(changes.mapPrivacy)) fail('Geçersiz gizlilik.')
    Object.assign(u, {
      name,
      bio: (changes.bio ?? u.bio).trim(),
      avatarUrl: changes.avatarUrl === undefined ? u.avatarUrl : changes.avatarUrl || null,
      mapPrivacy: changes.mapPrivacy || u.mapPrivacy,
    })
    return { ...store.publicUser(u), mapPrivacy: u.mapPrivacy }
  })
}

// ---------- friends ----------

function withRelation(u) {
  return { ...store.publicUser(u), relation: store.relation(me(), u.id) }
}

// GET /api/users/search?q=...
export function searchUsers(query) {
  return reply(() => {
    const q = query.trim().toLocaleLowerCase('tr')
    if (!q) return []
    return store
      .getState()
      .users.filter((u) => u.id !== me())
      .filter((u) => u.name.toLocaleLowerCase('tr').includes(q) || u.username.includes(q))
      .map(withRelation)
  })
}

// GET /api/friends  -> { friends, incoming, outgoing }
export function getFriends() {
  return reply(() => {
    const s = store.getState()
    const mine = s.friendships.filter((f) => f.fromId === me() || f.toId === me())
    const other = (f) => store.findUser(f.fromId === me() ? f.toId : f.fromId)
    return {
      friends: mine.filter((f) => f.status === 'accepted').map((f) => withRelation(other(f))),
      incoming: mine.filter((f) => f.status === 'pending' && f.toId === me()).map((f) => withRelation(other(f))),
      outgoing: mine.filter((f) => f.status === 'pending' && f.fromId === me()).map((f) => withRelation(other(f))),
    }
  })
}

// POST /api/friends/requests  { userId }
export function sendFriendRequest(userId) {
  return reply(() => {
    if (userId === me()) fail('Kendine istek gönderemezsin.')
    if (!store.findUser(userId)) fail('Kullanıcı bulunamadı.')
    const existing = store.friendship(me(), userId)
    if (existing) {
      // they had already asked me: sending back means accepting
      if (existing.status === 'pending' && existing.toId === me()) existing.status = 'accepted'
      return store.relation(me(), userId)
    }
    store.getState().friendships.push({ id: store.newId(), fromId: me(), toId: userId, status: 'pending' })
    return 'sent'
  })
}

// POST /api/friends/requests/:userId/accept
export function acceptFriendRequest(userId) {
  return reply(() => {
    const f = store.friendship(me(), userId)
    if (!f || f.status !== 'pending' || f.toId !== me()) fail('Böyle bir istek yok.')
    f.status = 'accepted'
    return 'friends'
  })
}

// DELETE /api/friends/:userId  (also declines / cancels a pending request)
export function removeFriend(userId) {
  return reply(() => {
    const s = store.getState()
    const f = store.friendship(me(), userId)
    if (f) s.friendships = s.friendships.filter((x) => x !== f)
    return 'none'
  })
}

// ---------- maps ----------

// GET /api/users/:id/map -> { user, relation, canSee, memories }
// only memories the viewer may see; hidden photos come without photoUrl
export function getUserMap(userId) {
  return reply(() => {
    const owner = store.findUser(userId)
    if (!owner) fail('Kullanıcı bulunamadı.')
    const memories = store
      .getState()
      .memories.filter((x) => x.ownerId === userId || store.sharedWith(x.id).includes(userId))
      .filter((x) => store.canSeeMemory(x, me()))
      .map((x) => store.memoryFor(x, me()))
    return {
      user: store.publicUser(owner),
      relation: store.relation(me(), userId),
      canSee: store.canSeeMap(owner, me()),
      memories,
    }
  })
}

// GET /api/memories (own, with privacy fields)
export function getMyMemories() {
  return reply(() =>
    store
      .getState()
      .memories.filter((x) => x.ownerId === me())
      .map((x) => store.memoryFor(x, me()))
  )
}

// PATCH /api/memories/:id/privacy  { privacy, photoHidden }
export function updateMemoryPrivacy(memoryId, changes) {
  return reply(() => {
    const x = store.getState().memories.find((y) => y.id === memoryId)
    if (!x || x.ownerId !== me()) fail('Bu anıyı değiştiremezsin.')
    if (changes.privacy && !['public', 'friends', 'private'].includes(changes.privacy)) fail('Geçersiz gizlilik.')
    if (changes.privacy) x.privacy = changes.privacy
    if (changes.photoHidden !== undefined) x.photoHidden = Boolean(changes.photoHidden)
    return store.memoryFor(x, me())
  })
}

// ---------- "I was there" ----------

function visibleMemory(memoryId) {
  const x = store.getState().memories.find((y) => y.id === memoryId)
  if (!x || !store.canSeeMemory(x, me())) fail('Anı bulunamadı.')
  return x
}

// PUT /api/memories/:id/was-there   and   DELETE /api/memories/:id/was-there
export function setWasThere(memoryId, value) {
  return reply(() => {
    const x = visibleMemory(memoryId)
    if (x.ownerId === me()) fail('Kendi anın için gerekmez.')
    const s = store.getState()
    s.wasThere = s.wasThere.filter((w) => !(w.userId === me() && w.memoryId === memoryId))
    if (value) s.wasThere.push({ userId: me(), memoryId })
    return store.memoryFor(x, me())
  })
}

// GET /api/me/was-there  -> only the logged in user ever gets this list
export function getMyWasThere() {
  return reply(() => {
    const s = store.getState()
    return s.wasThere
      .filter((w) => w.userId === me())
      .map((w) => s.memories.find((x) => x.id === w.memoryId))
      .filter((x) => x && store.canSeeMemory(x, me())) // a memory made private later drops out
      .map((x) => store.memoryFor(x, me()))
  })
}

// ---------- shared memories ----------

// POST /api/memories/:id/share-requests
export function requestSharedMemory(memoryId) {
  return reply(() => {
    const x = visibleMemory(memoryId)
    if (x.ownerId === me()) fail('Bu zaten senin anın.')
    const s = store.getState()
    const existing = store.sharedRequest(memoryId, me())
    if (existing && existing.status !== 'rejected') return store.memoryFor(x, me())
    if (existing) existing.status = 'pending'
    else s.sharedRequests.push({ id: store.newId(), memoryId, requesterId: me(), status: 'pending' })
    // asking to share also means "I was there"
    if (!s.wasThere.some((w) => w.userId === me() && w.memoryId === memoryId)) s.wasThere.push({ userId: me(), memoryId })
    return store.memoryFor(x, me())
  })
}

// GET /api/me/share-requests  -> requests on my memories waiting for me
export function getIncomingSharedRequests() {
  return reply(() => {
    const s = store.getState()
    return s.sharedRequests
      .filter((r) => r.status === 'pending')
      .map((r) => ({ ...r, memory: s.memories.find((x) => x.id === r.memoryId) }))
      .filter((r) => r.memory && r.memory.ownerId === me())
      .map((r) => ({
        id: r.id,
        requester: store.publicUser(store.findUser(r.requesterId)),
        memory: store.memoryFor(r.memory, me()),
      }))
  })
}

// POST /api/share-requests/:id/approve   and   POST /api/share-requests/:id/reject
export function answerSharedRequest(requestId, approve) {
  return reply(() => {
    const s = store.getState()
    const r = s.sharedRequests.find((x) => x.id === requestId)
    const x = r && s.memories.find((y) => y.id === r.memoryId)
    if (!r || !x || x.ownerId !== me() || r.status !== 'pending') fail('Böyle bir istek yok.')
    r.status = approve ? 'approved' : 'rejected'
    return r.status
  })
}

// GET /api/me/shared-memories -> memories I own or joined that have more than one person
export function getMySharedMemories() {
  return reply(() =>
    store
      .getState()
      .memories.filter((x) => {
        const people = store.sharedWith(x.id)
        return people.length > 0 && (x.ownerId === me() || people.includes(me()))
      })
      .map((x) => store.memoryFor(x, me()))
  )
}

// POST /api/memories/:id/contributions  { note }  (owner or an approved person)
export function addContribution(memoryId, note) {
  return reply(() => {
    const x = store.getState().memories.find((y) => y.id === memoryId)
    const allowed = x && (x.ownerId === me() || store.sharedWith(memoryId).includes(me()))
    if (!allowed) fail('Bu anıya not ekleyemezsin.')
    const text = note.trim()
    if (!text) fail('Not boş olamaz.')
    const s = store.getState()
    // one note per person: writing again replaces it
    s.contributions = s.contributions.filter((c) => !(c.memoryId === memoryId && c.userId === me()))
    s.contributions.push({ id: store.newId(), memoryId, userId: me(), note: text.slice(0, 500), createdAt: new Date().toISOString() })
    return store.memoryFor(x, me())
  })
}

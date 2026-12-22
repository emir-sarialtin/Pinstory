import { api, uploadPhoto } from './api.js'

function relation(friend) {
  return !friend ? 'none' : friend.accepted ? 'friends' : friend.outgoing ? 'sent' : 'received'
}
export async function getFriends() {
  const rows = (await api('friends')).map((f) => ({ ...f, relation: relation(f) }))
  return {
    friends: rows.filter((f) => f.accepted),
    incoming: rows.filter((f) => f.relation === 'received'),
    outgoing: rows.filter((f) => f.relation === 'sent'),
  }
}
export async function searchUsers(q) {
  // "@burcu" is the same as "burcu"
  const text = q.trim().replace(/^@+/, '')
  if (!text) return []
  const [users, friends] = await Promise.all([api('users?q=' + encodeURIComponent(text)), api('friends')])
  return users.map((u) => ({ ...u, relation: relation(friends.find((f) => f.id === u.id)) }))
}
// friendships change in the navbar and on the pages, so whoever shows them listens to this
function changeFriendship(id, method) {
  return api('friends/' + id, method).then(() =>
    window.dispatchEvent(new CustomEvent('friends-changed', { detail: id })),
  )
}
export const sendFriendRequest = (id) => changeFriendship(id, 'POST')
export const removeFriend = (id) => changeFriendship(id, 'DELETE')
export const acceptFriendRequest = (id) => changeFriendship(id, 'PATCH')
export async function updateMyProfile({ name, bio, file, mapPrivacy }) {
  if (mapPrivacy) {
    const [map] = await api('maps')
    return api('maps/' + map.id, 'PATCH', { privacy: mapPrivacy })
  }
  return api('profile', 'PATCH', { name, bio, avatarKey: file ? await uploadPhoto(file) : undefined })
}
export const updateMemoryPrivacy = (id, { privacy, photoHidden }) =>
  api('memories/' + id, 'PATCH', { privacy, hidePhoto: photoHidden })
const participation = (id, kind) => 'memories/' + id + '/participation/' + kind
export const setWasThere = (m, value) =>
  api(participation(m.id, 'there') + (value ? '' : '/' + m.viewerId), value ? 'POST' : 'DELETE')
export const requestSharedMemory = (id) => api(participation(id, 'shared'), 'POST')
export const answerSharedRequest = (path, approve) => api(path, approve ? 'PATCH' : 'DELETE')
export async function addContribution(memory, note, file) {
  return api(participation(memory.id, 'shared/me'), 'PUT', {
    note,
    photoKey: file ? await uploadPhoto(file) : memory.myPhotoKey,
  })
}
function card(memory, rows, viewerId) {
  const linked = rows.filter((r) => r.memory.id === memory.id)
  const shared = linked.filter((r) => r.kind === 'shared' && r.approved)
  const mine = linked.find((r) => r.kind === 'shared' && r.userId === viewerId)
  const person = (r) => ({ id: r.userId, name: r.name, username: r.username })
  return {
    ...memory,
    viewerId,
    isOwner: viewerId === memory.ownerId,
    owner: { name: memory.ownerName },
    photoHidden: memory.hidePhoto,
    myPhotoKey: mine?.photoKey,
    sharedWith: shared.filter((r) => r.userId !== memory.ownerId).map(person),
    sharedStatus: memory.ownerId !== viewerId && mine ? (mine.approved ? 'approved' : 'pending') : null,
    wasThere: linked.some((r) => r.kind === 'there' && r.userId === viewerId),
    contributions: shared
      .filter((r) => r.note || r.photoUrl)
      .map((r) => ({ ...r, id: r.userId, user: person(r) })),
  }
}
function joined(rows, viewerId) {
  const unique = new Map()
  for (const row of rows) {
    if (
      row.kind === 'shared' &&
      row.approved &&
      row.userId !== row.memory.ownerId &&
      (row.userId === viewerId || row.memory.ownerId === viewerId)
    )
      unique.set(row.memory.id, row.memory)
  }
  return [...unique.values()]
}
export async function profileData() {
  const [profile, [map], own, rows] = await Promise.all([
    api('profile'),
    api('maps'),
    api('memories'),
    api('memories/participation'),
  ])
  const decorate = (m) => card(m, rows, profile.id)
  return {
    profile: { ...profile, mapPrivacy: map.privacy },
    // capsules from friends are on the own map too, but their privacy is not ours to change
    memories: own.filter((m) => !m.locked && m.ownerId === profile.id).map(decorate),
    // closed time capsules, the ones that open first come first
    capsules: own.filter((m) => m.locked).sort((a, b) => a.daysLeft - b.daysLeft),
    requests: rows
      .filter((r) => r.kind === 'shared' && !r.approved && r.memory.ownerId === profile.id)
      .map((r) => ({
        id: participation(r.memory.id, 'shared/' + r.userId),
        requester: { name: r.name, username: r.username },
        memory: r.memory,
      })),
    shared: joined(rows, profile.id).map(decorate),
    wasThere: rows
      .filter((r) => r.kind === 'there' && r.userId === profile.id)
      .map((r) => decorate(r.memory)),
  }
}
export async function getUserMap(userId) {
  const [me, user, friends, memories, rows] = await Promise.all([
    api('profile'),
    api('users/' + userId),
    api('friends'),
    api('memories?ownerId=' + userId),
    api('memories/participation'),
  ])
  const self = me.id === userId
  const status = self ? 'self' : relation(friends.find((f) => f.id === userId))
  // the server only sends the memories we may see anyway, this is for the text on the page
  const canSee =
    self ||
    (!user.locked && (user.mapPrivacy === 'public' || (user.mapPrivacy === 'friends' && status === 'friends')))
  if (self) memories.push(...joined(rows, me.id).filter((m) => m.ownerId !== me.id))
  return {
    user,
    relation: status,
    viewerId: me.id,
    canSee,
    memories: memories.filter((m) => !m.locked).map((m) => card(m, rows, me.id)),
  }
}

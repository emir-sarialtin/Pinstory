import { soonestFirst } from '../components/capsule/capsuleText.js'
import { sharedWith } from '../components/shared/sharedUtils.js'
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
export async function profileData() {
  const [profile, [map], own] = await Promise.all([api('profile'), api('maps'), api('memories')])
  return {
    profile: { ...profile, mapPrivacy: map.privacy },
    // closed time capsules, the ones that open first come first
    capsules: soonestFirst(own.filter((m) => m.locked)),
    // shared memories from both sides: our own that a friend joined, and the ones we joined
    shared: own.filter((m) => !m.locked && m.shared),
  }
}
// the shared memories we have together with this user. they are all on our own map already,
// so nothing new is asked from the server and nobody sees a memory they could not see before
export async function sharedWithUser(userId) {
  const own = await api('memories')
  return own.filter((m) => !m.locked && sharedWith(m, userId))
}
export async function getUserMap(userId) {
  const [me, user, friends, memories] = await Promise.all([
    api('profile'),
    api('users/' + userId),
    api('friends'),
    api('memories?ownerId=' + userId),
  ])
  const self = me.id === userId
  const status = self ? 'self' : relation(friends.find((f) => f.id === userId))
  // the server only sends the memories we may see anyway, this is for the text on the page
  const canSee =
    self ||
    (!user.locked && (user.mapPrivacy === 'public' || (user.mapPrivacy === 'friends' && status === 'friends')))
  return {
    user,
    relation: status,
    viewerId: me.id,
    canSee,
    memories: memories.filter((m) => !m.locked),
  }
}

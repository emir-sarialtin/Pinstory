// the profile page and its settings
import { api, uploadPhoto } from './api.js'
import { forgetSiteColor } from '../components/profile/colors.js'

// the signed-in user, with the numbers under the photo
export function getMyProfile() {
  return api('profile')
}

// someone else. a private profile only gives name and photo to people who are not friends (locked: true)
export function getUserProfile(id) {
  return api('users/' + encodeURIComponent(id))
}

// changes: any of { name, username, bio, color, avatarKey, allowSharing }. what is not sent stays as it is
export function saveProfile(changes) {
  return api('profile', 'PATCH', changes)
}

// blob: the square that was cut out of the chosen photo. null takes the photo away
export async function savePhoto(blob) {
  const avatarKey = blob ? await uploadPhoto(new File([blob], 'profile.jpg', { type: 'image/jpeg' })) : null
  return saveProfile({ avatarKey })
}

// true = everyone who searches can see the profile and the map, false = only friends
export async function setPublic(isPublic) {
  const [map] = await api('maps')
  return api('maps/' + map.id, 'PATCH', { privacy: isPublic ? 'public' : 'friends' })
}

export function changePassword(oldPassword, newPassword) {
  return api('profile/password', 'PUT', { oldPassword, newPassword })
}

// deletes the account for good and signs out
export function deleteAccount(password) {
  return api('profile', 'DELETE', { password }).then(signOut)
}

export function signOut() {
  localStorage.removeItem('token')
  forgetSiteColor()
  window.location.replace('/')
}

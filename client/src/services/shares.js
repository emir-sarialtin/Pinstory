// shared memories ("ortak anı"): a friend joins a memory, its owner approves.
// same view = both see the same card. own view = the friend adds their own text, photo or video, song and emotion,
// and the card has two sides ("Ali'nin gözünden / Ayşe'nin gözünden")
import { api, uploadPhoto, uploadVideo } from './api.js'

const path = (memoryId) => 'memories/' + encodeURIComponent(memoryId) + '/share'

// the map, the list and the notification box listen to this and load their data again
function changed() {
  window.dispatchEvent(new CustomEvent('shares-changed'))
}

// part: { note, musicUrl, emotion } from PartForm. photo: { file, video, removePhoto },
// video is a new video instead of a photo ({ file, poster }).
// oldKey: the photo or video the user already has on their side
async function withPhoto(part, { file, video, removePhoto } = {}, oldKey = null) {
  let photoKey = oldKey
  if (video) photoKey = await uploadVideo(video)
  else if (file) photoKey = await uploadPhoto(file)
  else if (removePhoto) photoKey = null
  return { ...part, photoKey }
}

// "Ortak ol". part is null for the same view
export async function requestShare(memoryId, part, photo) {
  const body = part ? { ownView: true, ...(await withPhoto(part, photo)) } : { ownView: false }
  return api(path(memoryId), 'POST', body).then(changed)
}

// the partner writes their own side, or changes it
export async function saveMyView(memory, part, photo) {
  return api(path(memory.id), 'PUT', await withPhoto(part, photo, memory.shared?.myPhotoKey)).then(changed)
}

// the owner says yes to a request
export function approveShare(memoryId, userId) {
  return api(path(memoryId) + '/' + userId, 'PATCH').then(changed)
}

// the owner declines or ends it, the friend takes the request back or leaves
export function endShare(memoryId, userId) {
  return api(path(memoryId) + '/' + userId, 'DELETE').then(changed)
}

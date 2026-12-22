// shared memories ("ortak anı"): a friend joins a memory, its owner approves.
// same view = both see the same card. own view = the friend adds their own text, photo, song and emotion,
// and the card has two sides ("Ali'nin gözünden / Ayşe'nin gözünden")
import { api, uploadPhoto } from './api.js'

const path = (memoryId) => 'memories/' + encodeURIComponent(memoryId) + '/share'

// the map, the list and the notification box listen to this and load their data again
function changed() {
  window.dispatchEvent(new CustomEvent('shares-changed'))
}

// part: { note, musicUrl, emotion } from PartForm. photo: { file, removePhoto }.
// oldKey: the photo the user already has on their side
async function withPhoto(part, { file, removePhoto } = {}, oldKey = null) {
  return { ...part, photoKey: file ? await uploadPhoto(file) : removePhoto ? null : oldKey }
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

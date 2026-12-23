// one memory: list, read, create, edit, delete (issue #3). Needs a signed-in user.
import { api, getMemories, uploadPhoto, uploadVideo } from './api.js'

// own memories (and approved shared ones), newest first.
// Time capsules that are still closed are left out here, the globe shows them.
export function newestFirst(memories) {
  return [...memories].sort((a, b) => b.date.localeCompare(a.date) || Number(b.id) - Number(a.id))
}

export function listMemories() {
  return getMemories({ demo: false, token: localStorage.getItem('token') }).then((list) =>
    newestFirst(list.filter((m) => !m.locked)),
  )
}

export function getMemory(id) {
  return api('memories/' + encodeURIComponent(id))
}

// fields: what MemoryForm gives. file: a new photo, video: a new video instead of it ({ file, poster }),
// removePhoto: drop the old one
async function withPhoto(fields, { file, video, removePhoto } = {}) {
  const data = { ...fields }
  if (video) data.photoKey = await uploadVideo(video)
  else if (file) data.photoKey = await uploadPhoto(file)
  else if (removePhoto) data.photoKey = null
  return data
}

export async function createMemory(fields, photo) {
  return api('memories', 'POST', await withPhoto(fields, photo))
}

export async function updateMemory(id, fields, photo) {
  return api('memories/' + encodeURIComponent(id), 'PATCH', await withPhoto(fields, photo))
}

// break the seal of a time capsule whose day has come. gives the memory that was inside
export function openCapsule(id) {
  return api('memories/' + encodeURIComponent(id) + '/open', 'POST')
}

export function deleteMemory(id) {
  return api('memories/' + encodeURIComponent(id), 'DELETE')
}

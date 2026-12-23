import { firstName, ownerForm } from '../visit/turkish.js'

// the sides of a memory: one for a normal memory or a "same view" shared memory,
// two when the partner told it in their own words. the owner's side is always the first
export function viewsOf(memory) {
  if (memory.shared?.views) return memory.shared.views
  return [
    {
      userId: memory.ownerId,
      name: memory.ownerName,
      note: memory.note,
      photoUrl: memory.photoUrl,
      videoUrl: memory.videoUrl,
      musicUrl: memory.musicUrl,
      emotion: memory.emotion,
    },
  ]
}

// the memory as it looks on the map or in the list of this user:
// the partner's own text, photo, song and emotion instead of the owner's
export function faceOf(memory, userId) {
  const view = memory.shared?.views?.find((v) => v.userId === userId)
  if (!view || view.userId === memory.ownerId) return memory
  const { note, photoUrl, musicUrl, emotion } = view
  return { ...memory, note, photoUrl, videoUrl: view.videoUrl || null, musicUrl, emotion }
}

// "Ali ve Ayşe’nin ortak anısı"
export function sharedTitle(memory) {
  if (!memory.shared || !memory.ownerName) return ''
  return firstName(memory.ownerName) + ' ve ' + ownerForm(firstName(memory.shared.partnerName)) + ' ortak anısı'
}

// "Ali’nin gözünden", or "Senin gözünden" for the signed-in user
export function viewTitle(view, me) {
  return (view.userId === me ? 'Senin' : ownerForm(firstName(view.name))) + ' gözünden'
}

// the other person of a shared memory, seen from this user
export function otherName(memory, me) {
  return firstName(memory.ownerId === me ? memory.shared.partnerName : memory.ownerName)
}

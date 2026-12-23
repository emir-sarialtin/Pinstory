import { firstName, ownerForm } from '../visit/turkish.js'

// the friends who joined a shared memory, in the order they joined: [{ id, name, ownView }]
export function partnersOf(memory) {
  const { shared } = memory
  if (!shared) return []
  // an answer from before more than one friend could join only has the one partner
  return shared.partners || [{ id: shared.partnerId, name: shared.partnerName, ownView: shared.ownView }]
}

// everyone of a shared memory, the owner first
function everyone(memory) {
  return [{ id: memory.ownerId, name: memory.ownerName }, ...partnersOf(memory)]
}

// is this user the owner or one of the partners of this shared memory
export function sharedWith(memory, userId) {
  return Boolean(memory.shared) && everyone(memory).some((person) => person.id === userId)
}

// the sides of a memory: one for a normal memory or a "same view" shared memory,
// one more for every partner who told it in their own words. the owner's side is always the first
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

// ["Ali", "Ayşe", "Can"] -> "Ali, Ayşe ve Can"
function listNames(names) {
  if (names.length < 2) return names.join('')
  return names.slice(0, -1).join(', ') + ' ve ' + names.at(-1)
}

// "Ali ve Ayşe’nin ortak anısı", "Ali, Ayşe ve Can’ın ortak anısı"
export function sharedTitle(memory) {
  if (!memory.shared || !memory.ownerName) return ''
  const names = everyone(memory).map((person) => firstName(person.name))
  return listNames([...names.slice(0, -1), ownerForm(names.at(-1))]) + ' ortak anısı'
}

// "Ali’nin gözünden", or "Senin gözünden" for the signed-in user
export function viewTitle(view, me) {
  return (view.userId === me ? 'Senin' : ownerForm(firstName(view.name))) + ' gözünden'
}

// the other people of a shared memory, seen from this user: "Burcu", "Burcu ve Can"
export function otherNames(memory, me) {
  return listNames(
    everyone(memory)
      .filter((person) => person.id !== me)
      .map((person) => firstName(person.name)),
  )
}

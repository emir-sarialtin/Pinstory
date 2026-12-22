// what the globe leaves behind for the list page, so the pins can turn into the list,
// and what the list leaves behind for the globe, so they can go back.
// normal variables are enough: the two pages are never open at the same time
let last = null
let lastList = null

// from: { memories, globe } (globe = what AtlasGlobe.takePicture gives)
export function leaveGlobe(from) {
  last = { ...from, at: Date.now() }
}

// only right after leaving the globe, an old one would start from the wrong place
export function arriveFromGlobe() {
  return last && Date.now() - last.at < 3000 ? last : null
}

// picture: { picture, nodes } from takeListPicture in thread.js, or null
export function leaveList(picture) {
  lastList = picture && { ...picture, at: Date.now() }
}

// only when the globe opens right after the list
export function arriveFromList() {
  return lastList && Date.now() - lastList.at < 1000 ? lastList : null
}

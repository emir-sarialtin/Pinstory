// what the globe leaves behind for the list page, so the pins can turn into the list.
// a normal variable is enough: the two pages are never open at the same time
let last = null

// from: { memories, globe } (globe = what AtlasGlobe.takePicture gives)
export function leaveGlobe(from) {
  last = { ...from, at: Date.now() }
}

// only right after leaving the globe, an old one would start from the wrong place
export function arriveFromGlobe() {
  return last && Date.now() - last.at < 3000 ? last : null
}

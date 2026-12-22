// turns a youtube / spotify link into an embeddable player url

export function youtubeId(url) {
  const match = String(url).match(/(?:youtu\.be\/|v=|\/embed\/|\/shorts\/)([\w-]{11})/)
  return match ? match[1] : null
}

export function spotifyPath(url) {
  // open.spotify.com/track/ID  (also album / playlist)
  const match = String(url).match(/open\.spotify\.com\/(?:intl-\w+\/)?(track|album|playlist)\/(\w+)/)
  return match ? match[1] + '/' + match[2] : null
}

// a song picked from the iTunes search: music.apple.com/tr/album/name/ALBUM?i=SONG
// (also music.apple.com/tr/song/name/SONG)
export function appleSong(url) {
  const link = String(url)
  const store = link.match(/^https:\/\/(?:music|itunes)\.apple\.com\/([a-z]{2})\//)
  const id = link.match(/[?&]i=(\d+)/) || link.match(/\/song\/(?:[^/?]+\/)?(\d+)/)
  return store && id ? { id: id[1], country: store[1] } : null
}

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

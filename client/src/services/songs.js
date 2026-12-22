// find songs by name with Apple's free iTunes Search API (no key, about 20 searches per minute).
// every song comes with a cover and a ~30 second preview. rules we follow: only stream the preview,
// show a store link next to it and say that it comes from iTunes.

let counter = 0

// apple's guide says to call the api with a script tag, because it is on another domain.
// the script calls our function with the answer
function callItunes(path, params) {
  return new Promise((resolve, reject) => {
    const name = 'itunesAnswer' + ++counter
    const script = document.createElement('script')
    const timer = setTimeout(() => finish(reject, new Error('itunes timeout')), 8000)

    function finish(done, value) {
      clearTimeout(timer)
      script.remove()
      // a late answer after the timeout should not crash
      window[name] = () => delete window[name]
      done(value)
    }

    window[name] = (data) => finish(resolve, data.results || [])
    script.onerror = () => finish(reject, new Error('itunes failed'))
    script.src =
      'https://itunes.apple.com/' + path + '?' + new URLSearchParams({ ...params, callback: name })
    document.head.append(script)
  })
}

function toSong(r) {
  return {
    id: r.trackId,
    title: r.trackName,
    artist: r.artistName,
    cover: r.artworkUrl100,
    previewUrl: r.previewUrl,
    url: r.trackViewUrl, // this is what we save as musicUrl
  }
}

export function searchSongs(text) {
  return callItunes('search', { term: text, country: 'TR', media: 'music', entity: 'song', limit: 6 }).then(
    (list) => list.filter((r) => r.previewUrl && r.trackViewUrl).map(toSong),
  )
}

// the saved link has no preview in it, so we ask for the song again when a memory is opened
export function getSong({ id, country }) {
  return callItunes('lookup', { id, country }).then((list) => {
    const song = list.find((r) => String(r.trackId) === id)
    if (!song) throw new Error('song not found')
    return toSong(song)
  })
}

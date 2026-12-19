import { spotifyPath, youtubeId } from './music.js'

// background song for the review. YouTube can autoplay after the user clicks "play",
// Spotify does not allow autoplay, so its small player stays visible.
function MusicPlayer({ url, playing }) {
  if (!url) return null

  const yt = youtubeId(url)
  if (yt) {
    if (!playing) return null
    return (
      <iframe
        className="yr-music-hidden"
        src={'https://www.youtube.com/embed/' + yt + '?autoplay=1&loop=1&playlist=' + yt}
        allow="autoplay"
        title="Yıl özeti müziği"
      />
    )
  }

  const sp = spotifyPath(url)
  if (sp) {
    return (
      <iframe
        className="yr-music-spotify"
        src={'https://open.spotify.com/embed/' + sp + '?theme=0'}
        allow="autoplay; encrypted-media"
        title="Yıl özeti müziği"
      />
    )
  }

  return null
}

export default MusicPlayer

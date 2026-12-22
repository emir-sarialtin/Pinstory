import { useEffect, useState } from 'react'
import { getSong } from '../../services/songs.js'
import { appleSong, spotifyPath, youtubeId } from '../yearReview/music.js'
import SongRow from './SongRow.jsx'

// the song of a memory. songs from the search play with our own small player,
// pasted YouTube / Spotify links open in their own player.
// autoPlay: start by itself (spotify does not allow it, there the user has to press play).
// children: extra buttons next to the song
function SongPlayer({ url, autoPlay, children }) {
  const apple = appleSong(url)
  const [song, setSong] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const wanted = appleSong(url)
    if (!wanted) return
    let ignore = false
    setSong(null)
    setFailed(false)
    getSong(wanted)
      .then((s) => !ignore && setSong(s))
      .catch(() => !ignore && setFailed(true))
    return () => {
      ignore = true
    }
  }, [url])

  if (apple && song) {
    return (
      <div className="grid grid-cols-1 gap-1">
        <SongRow song={song} autoPlay={autoPlay}>
          {children}
        </SongRow>
        <p className="font-sans text-xs text-muted">Önizleme iTunes tarafından sağlanır.</p>
      </div>
    )
  }
  if (apple && !failed) return <p className="font-sans text-sm text-muted">Şarkı yükleniyor…</p>

  const yt = youtubeId(url)
  const sp = spotifyPath(url)
  if (yt || sp) {
    return (
      <iframe
        className={'mc-music ' + (yt ? 'mc-music-yt' : 'mc-music-sp')}
        src={yt ? 'https://www.youtube-nocookie.com/embed/' + yt + (autoPlay ? '?autoplay=1' : '') : 'https://open.spotify.com/embed/' + sp}
        title="Anının şarkısı"
        allow="autoplay; encrypted-media; picture-in-picture"
        loading="lazy"
      />
    )
  }

  return (
    <div className="flex items-center justify-between gap-3 font-sans">
      <a className="text-sea underline underline-offset-4" href={url} target="_blank" rel="noreferrer noopener">
        Şarkıyı aç
      </a>
      {children}
    </div>
  )
}

export default SongPlayer

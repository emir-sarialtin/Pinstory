import { useEffect, useRef, useState } from 'react'
import { getSong } from '../../services/songs.js'
import { appleSong, youtubeId } from './music.js'

const LOUD = 0.8

// a song is asked for once, a bit before it is needed
const songs = new Map()
export function loadSong(url) {
  const apple = appleSong(url)
  if (!apple) return Promise.reject(new Error('no apple song'))
  if (!songs.has(url)) {
    const song = getSong(apple)
    song.catch(() => songs.delete(url)) // so it can be tried again
    songs.set(url, song)
  }
  return songs.get(url)
}

// move the volume slowly, returns a function that stops it
function fade(audio, to, done) {
  const timer = setInterval(() => {
    const left = to - audio.volume
    if (Math.abs(left) < 0.05) {
      audio.volume = to
      clearInterval(timer)
      done?.()
    } else {
      audio.volume += Math.sign(left) * 0.05
    }
  }, 35)
  return () => clearInterval(timer)
}

// a pasted youtube link plays in its own small player
function YoutubePlayer({ id, playing, muted }) {
  const frame = useRef()
  function send(command) {
    frame.current.contentWindow.postMessage(
      JSON.stringify({ event: 'command', func: command, args: '' }),
      'https://www.youtube-nocookie.com',
    )
  }
  function update() {
    send(muted ? 'mute' : 'unMute')
    send(playing ? 'playVideo' : 'pauseVideo')
  }
  useEffect(update)

  return (
    <iframe
      ref={frame}
      className="fm-youtube"
      src={`https://www.youtube-nocookie.com/embed/${id}?enablejsapi=1&autoplay=1&playsinline=1`}
      allow="autoplay; encrypted-media"
      title="Anının şarkısı"
      onLoad={update}
    />
  )
}

// the music of the film. url: song of the scene (null = quiet).
// audio: ONE <audio> element that was started by the user's click on the year. phones only
// let that element play by itself later. spotify can not start by itself, so it stays quiet.
function FilmMusic({ audio, url, playing, muted }) {
  const [song, setSong] = useState(null)
  const playingRef = useRef(playing)
  const youtube = url && youtubeId(url)

  useEffect(() => {
    playingRef.current = playing
    if (!audio.current.dataset.song) return
    if (playing) audio.current.play().catch(() => {})
    else audio.current.pause()
  }, [audio, playing])

  useEffect(() => {
    audio.current.muted = muted
  }, [audio, muted])

  useEffect(() => {
    if (!url || !appleSong(url)) return
    const player = audio.current
    let ignore = false
    let stopFade = () => {}

    loadSong(url)
      .then((found) => {
        if (ignore) return
        setSong(found)
        player.src = found.previewUrl
        player.dataset.song = url
        player.volume = 0
        if (playingRef.current) player.play().catch(() => {})
        stopFade = fade(player, LOUD)
      })
      .catch(() => {}) // the film goes on without this song

    return () => {
      ignore = true
      stopFade()
      setSong(null)
      if (player.dataset.song !== url) return
      delete player.dataset.song
      // a new song can start before this ends, then it is not ours anymore
      const source = player.src
      const stop = fade(player, 0, () => player.src === source && !player.dataset.song && player.pause())
      player.addEventListener('emptied', stop, { once: true })
    }
  }, [audio, url])

  if (youtube) return <YoutubePlayer key={youtube} id={youtube} playing={playing} muted={muted} />
  if (!song) return null
  return (
    <div className="fm-song">
      {song.cover && <img src={song.cover} alt="" />}
      <div>
        <p className="fm-song-name">
          {song.title}, {song.artist}
        </p>
        <p className="fm-song-store">
          <a href={song.url} target="_blank" rel="noreferrer noopener">
            iTunes’da aç
          </a>
          <span> Önizleme iTunes tarafından sağlanır.</span>
        </p>
      </div>
    </div>
  )
}

export default FilmMusic

import { useEffect, useRef, useState } from 'react'

// the video of a memory, in the place of the photo on the polaroid.
// it plays by itself without sound and starts again at the end, like a photo that moves.
// the sound is switched on with the button; then the song of the memory waits (onSound tells the card).
// a browser that can not play the file (an old one, or a rare phone format) shows the still picture.
// active: false on the back side of a shared memory, there it only shows the still picture
function MemoryVideo({ src, poster, title, active = true, sound = false, onSound }) {
  const video = useRef()
  const [paused, setPaused] = useState(false)
  const [broken, setBroken] = useState(false)
  // people who asked for less motion start it themselves
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  useEffect(() => {
    const player = video.current
    if (!player) return
    if (active && !calm) player.play()?.catch(() => {})
    else player.pause()
  }, [active, calm, broken])

  // a song that starts takes the sound back, only one of them is heard
  useEffect(() => {
    if (!sound) return
    function songStarted(e) {
      if (e.target.tagName === 'AUDIO') onSound(false)
    }
    document.addEventListener('play', songStarted, true)
    return () => document.removeEventListener('play', songStarted, true)
  }, [sound])

  function toggle() {
    const player = video.current
    if (player.paused) player.play()?.catch(() => {})
    else player.pause()
  }

  if (broken) {
    return (
      <div className="oc-video">
        {poster && <img className="oc-photo" src={poster} alt={title} />}
        <p className="oc-video-note">Bu video bu tarayıcıda oynatılamıyor.</p>
      </div>
    )
  }

  return (
    <div className="oc-video">
      <video
        ref={video}
        className="oc-photo"
        src={src}
        poster={poster}
        muted={!sound}
        loop
        playsInline
        preload="metadata"
        aria-label={title + ' videosu'}
        onClick={toggle}
        onError={() => {
          setBroken(true)
          if (sound) onSound(false)
        }}
        onPlay={() => setPaused(false)}
        onPause={() => setPaused(true)}
      />
      {paused && active && (
        <button type="button" className="oc-video-play" onClick={toggle} aria-label="Videoyu oynat">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M7 4l13 8-13 8z" />
          </svg>
        </button>
      )}
      {active && (
        <button
          type="button"
          className="oc-video-sound"
          onClick={() => {
            onSound(!sound)
            if (!sound && video.current.paused) video.current.play()?.catch(() => {})
          }}
          aria-pressed={sound}
        >
          {sound ? 'Sesi kapat' : 'Sesi aç'}
        </button>
      )}
    </div>
  )
}

export default MemoryVideo

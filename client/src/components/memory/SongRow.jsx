import { useEffect, useRef, useState } from 'react'

// one song: cover with a play button, name, artist and the store link.
// children: extra buttons on the right (choose, remove)
function SongRow({ song, autoPlay = false, children }) {
  const audio = useRef()
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const player = audio.current
    // browsers may block this if the user did not click anything yet, then the play button is enough
    if (autoPlay) player.play()?.catch(() => {})
    return () => player.pause()
  }, [autoPlay])

  // only one song plays at a time on the whole page
  function started(e) {
    document.querySelectorAll('audio').forEach((a) => a !== e.target && a.pause())
    setPlaying(true)
  }

  function toggle() {
    if (playing) audio.current.pause()
    else audio.current.play().catch(() => setPlaying(false))
  }

  return (
    <div className="flex items-center gap-3 font-sans text-ink">
      <audio
        ref={audio}
        src={song.previewUrl}
        preload="none"
        onPlay={started}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={song.title + (playing ? ' şarkısını durdur' : ' şarkısını çal')}
        className="relative h-14 w-14 flex-none cursor-pointer overflow-hidden rounded-md bg-shallow"
      >
        {song.cover && <img src={song.cover} alt="" className="h-full w-full object-cover" />}
        <span className="absolute inset-0 m-auto grid h-8 w-8 place-items-center rounded-full bg-card text-ink">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
            <path d={playing ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 4l13 8-13 8z'} />
          </svg>
        </span>
      </button>
      <div className="min-w-0 flex-1 leading-snug">
        <p className="truncate font-semibold">{song.title}</p>
        <p className="truncate text-sm text-muted">{song.artist}</p>
        <a
          href={song.url}
          target="_blank"
          rel="noreferrer noopener"
          className="text-sm text-sea underline underline-offset-2"
        >
          iTunes’da aç
        </a>
      </div>
      {children}
    </div>
  )
}

export default SongRow

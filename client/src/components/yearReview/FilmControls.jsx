const ICONS = {
  play: <path d="M7 4l13 8-13 8z" fill="currentColor" />,
  pause: <path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor" />,
  skip: <path d="M4 4l11 8-11 8zM17 4h3v16h-3z" fill="currentColor" />,
  sound: (
    <>
      <path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7M18 5.5a9 9 0 0 1 0 13" />
    </>
  ),
  quiet: (
    <>
      <path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor" />
      <path d="M16 9l5 6M21 9l-5 6" />
    </>
  ),
  close: <path d="M5 5l14 14M19 5L5 19" />,
}

function IconButton({ icon, label, onClick, disabled }) {
  return (
    <button type="button" className="fm-control" onClick={onClick} disabled={disabled} aria-label={label} title={label}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        {ICONS[icon]}
      </svg>
    </button>
  )
}

// the bar at the bottom of the film: one line per scene, pause, skip, sound and close.
// barRef: the film fills the line of the current scene itself, on every frame
function FilmControls({ scenes, index, barRef, playing, muted, onPlay, onSkip, onMute, onGo, onClose }) {
  const last = index === scenes.length - 1
  return (
    <div className="fm-controls">
      <div className="fm-progress">
        {scenes.map((scene, i) => (
          <button
            key={i}
            type="button"
            className={'fm-step' + (i < index || (last && i === index) ? ' is-done' : '')}
            onClick={() => onGo(i)}
            aria-label={'Sahne ' + (i + 1) + ' / ' + scenes.length}
            aria-current={i === index ? 'step' : undefined}
          >
            {/* a new element for the running line, so no old width stays on it */}
            <span key={i === index ? 'now' : 'rest'} ref={i === index ? barRef : undefined} />
          </button>
        ))}
      </div>
      <div className="fm-control-row">
        <IconButton icon={playing ? 'pause' : 'play'} label={playing ? 'Durdur' : 'Devam et'} onClick={onPlay} disabled={last} />
        <IconButton icon="skip" label="Sonraki sahneye atla" onClick={onSkip} disabled={last} />
        <IconButton icon={muted ? 'quiet' : 'sound'} label={muted ? 'Sesi aç' : 'Sesi kapat'} onClick={onMute} />
        <span className="fm-control-gap" />
        <IconButton icon="close" label="Filmi kapat" onClick={onClose} />
      </div>
    </div>
  )
}

export default FilmControls

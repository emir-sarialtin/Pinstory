import { useCallback, useEffect, useRef, useState } from 'react'
import { MAP_TILES } from '../../services/mapTiles.js'
import { useWindowSize } from '../layout/useWindowSize.js'
import FilmControls from './FilmControls.jsx'
import FilmGlobe from './FilmGlobe.jsx'
import FilmMusic, { loadSong } from './FilmMusic.jsx'
import { IntroScene, MemoryScene, OutroScene, StatsScene } from './FilmScenes.jsx'
import { phaseAt, sceneTimes } from './timeline.js'

// the year review as a film: opening, the journey over the globe, the numbers, the neurons.
// one clock runs the whole thing (clock.current), the globe and the texts both follow it.
// review: what the server gives. audio: the <audio> element that the click on the year started
function Film({ review, audio, onYears, onHome }) {
  const { scenes } = review
  const { width, height } = useWindowSize()
  const globe = useRef()
  const bar = useRef()
  const clock = useRef({ index: 0, time: 0, phase: 'travel' })
  const [ready, setReady] = useState(false)
  const [index, setIndex] = useState(0)
  const [phase, setPhase] = useState('travel')
  const [playing, setPlaying] = useState(true)
  const [muted, setMuted] = useState(false)
  const playingRef = useRef(playing)
  useEffect(() => {
    playingRef.current = playing
  }, [playing])

  const scene = scenes[index]
  const last = index === scenes.length - 1

  const goTo = useCallback(
    (next) => {
      const c = clock.current
      c.index = Math.min(Math.max(next, 0), scenes.length - 1)
      c.time = 0
      setIndex(c.index)
      setPlaying(true)
    },
    [scenes.length],
  )

  // the clock. it also runs while the film is paused, then the time just does not move
  useEffect(() => {
    if (!ready) return
    let frame = 0
    let before = performance.now()

    function step(now) {
      const c = clock.current
      // a slow frame (or coming back to the tab) should not skip a part of the film
      const passed = Math.min(now - before, 50)
      before = now
      if (playingRef.current) c.time += passed
      let { total } = sceneTimes(scenes[c.index])
      if (c.time >= total) {
        c.index += 1
        c.time = 0
        setIndex(c.index)
        total = sceneTimes(scenes[c.index]).total
      }
      const nowPhase = phaseAt(scenes[c.index], c.time)
      if (nowPhase !== c.phase) {
        c.phase = nowPhase
        setPhase(nowPhase)
      }
      globe.current.draw(c.index, c.time)
      if (bar.current) bar.current.style.width = Math.min(1, c.time / total) * 100 + '%'
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [ready, scenes])

  // ask for the song a bit early, so it can start together with the card
  useEffect(() => {
    ;[scenes[index], scenes[index + 1]].forEach((s) => {
      if (s?.memory?.musicUrl) loadSong(s.memory.musicUrl).catch(() => {})
    })
  }, [scenes, index])

  // keyboard: space = pause, right = skip, left = back, m = sound, esc = close
  useEffect(() => {
    function onKey(e) {
      if (e.target.closest('button, a') && e.key === ' ') return // space presses the focused button
      if (e.key === ' ') {
        e.preventDefault()
        setPlaying((p) => !p)
      }
      if (e.key === 'ArrowRight') goTo(clock.current.index + 1)
      if (e.key === 'ArrowLeft') goTo(clock.current.index - 1)
      if (e.key === 'm' || e.key === 'M') setMuted((m) => !m)
      if (e.key === 'Escape') onYears()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [goTo, onYears])

  const song = scene.type === 'memory' && phase !== 'travel' ? scene.memory.musicUrl : null

  return (
    <div className={'fm-film' + (playing ? '' : ' is-paused')}>
      <FilmGlobe ref={globe} scenes={scenes} width={width} height={height} onReady={() => setReady(true)} />

      {!ready && <p className="fm-wait">Film hazırlanıyor…</p>}
      {ready && (
        // the key starts the texts of every scene from the beginning
        <div className="fm-stage" key={index}>
          {scene.type === 'intro' && <IntroScene scene={scene} />}
          {scene.type === 'memory' && <MemoryScene scene={scene} phase={phase} />}
          {scene.type === 'stats' && <StatsScene scene={scene} />}
          {scene.type === 'outro' && (
            <OutroScene scene={scene} onReplay={() => goTo(0)} onYears={onYears} onHome={onHome} />
          )}
        </div>
      )}

      {scene.type === 'memory' && (
        // the map pictures need their source next to them. our own constant text, nothing from the user
        <p className="fm-source" dangerouslySetInnerHTML={{ __html: MAP_TILES.attribution }} />
      )}
      <FilmMusic audio={audio} url={song} playing={playing} muted={muted} />
      {!playing && !last && <p className="fm-paused">Durduruldu</p>}
      <FilmControls
        scenes={scenes}
        index={index}
        barRef={bar}
        playing={playing}
        muted={muted}
        onPlay={() => setPlaying(!playing)}
        onSkip={() => goTo(index + 1)}
        onMute={() => setMuted(!muted)}
        onGo={goTo}
        onClose={onYears}
      />
    </div>
  )
}

export default Film

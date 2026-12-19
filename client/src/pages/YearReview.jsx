import { useEffect, useMemo, useState } from 'react'
import { getYearReview } from '../services/api.js'
import ReviewGlobe from '../components/yearReview/ReviewGlobe.jsx'
import SceneCard from '../components/yearReview/SceneCard.jsx'
import EmotionEffect from '../components/yearReview/EmotionEffect.jsx'
import MusicPlayer from '../components/yearReview/MusicPlayer.jsx'
import '../components/yearReview/yearReview.css'

// how long each kind of scene stays on screen (ms)
const DURATIONS = { intro: 4500, memory: 6000, stats: 8000, outro: 0 }

function useWindowSize() {
  const [size, setSize] = useState({ width: window.innerWidth, height: window.innerHeight })
  useEffect(() => {
    const onResize = () => setSize({ width: window.innerWidth, height: window.innerHeight })
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  return size
}

// "Yıl özeti": pick a year (and a song), then the globe travels through that year's memories
function YearReview() {
  const thisYear = new Date().getFullYear()
  // login is not built yet; when it is, the token will be in localStorage
  const token = localStorage.getItem('token')

  const [year, setYear] = useState(thisYear)
  const [demo, setDemo] = useState(!token)
  const [musicUrl, setMusicUrl] = useState('')

  const [review, setReview] = useState(null)
  const [error, setError] = useState('')
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)

  const { width, height } = useWindowSize()

  const scenes = review ? review.scenes : []
  const scene = scenes[index]

  // memories in the order they appear, for the globe
  const memories = useMemo(
    () => scenes.filter((s) => s.type === 'memory').map((s) => s.memory),
    [scenes]
  )
  const activeIndex = scene && scene.type === 'memory' ? memories.indexOf(scene.memory) : -1

  // auto-advance to the next scene
  useEffect(() => {
    if (!playing || !scene || !DURATIONS[scene.type]) return
    const timer = setTimeout(() => setIndex((i) => Math.min(i + 1, scenes.length - 1)), DURATIONS[scene.type])
    return () => clearTimeout(timer)
  }, [playing, scene, scenes.length])

  // keyboard: space = pause, arrows = prev / next
  useEffect(() => {
    if (!review) return
    function onKey(e) {
      if (e.key === ' ') {
        e.preventDefault()
        setPlaying((p) => !p)
      }
      if (e.key === 'ArrowRight') setIndex((i) => Math.min(i + 1, scenes.length - 1))
      if (e.key === 'ArrowLeft') setIndex((i) => Math.max(i - 1, 0))
      if (e.key === 'Escape') setReview(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [review, scenes.length])

  function start(e) {
    e.preventDefault()
    setError('')
    getYearReview(year, { demo, token })
      .then((data) => {
        setReview(data)
        setIndex(0)
        setPlaying(true)
      })
      .catch(() => setError('Yıl özeti yüklenemedi. Sunucu çalışıyor mu?'))
  }

  if (!review) {
    return (
      <main className="yr-page yr-setup">
        <form className="yr-note yr-setup-card" onSubmit={start}>
          <span className="yr-tack" aria-hidden="true" />
          <h1 className="yr-note-title">Yıl Özeti</h1>
          <p className="yr-setup-text">Bir yıl seç, istersen bir şarkı ekle. Haritan o yılın anılarını sana anlatsın.</p>

          <label>
            Yıl
            <select value={year} onChange={(e) => setYear(Number(e.target.value))}>
              {[0, 1, 2, 3, 4].map((back) => (
                <option key={back} value={thisYear - back}>
                  {thisYear - back}
                </option>
              ))}
            </select>
          </label>

          <label>
            Şarkı (YouTube ya da Spotify linki, isteğe bağlı)
            <input
              type="url"
              placeholder="https://www.youtube.com/watch?v=..."
              value={musicUrl}
              onChange={(e) => setMusicUrl(e.target.value)}
            />
          </label>

          <label className="yr-check">
            <input type="checkbox" checked={demo} onChange={(e) => setDemo(e.target.checked)} />
            Örnek anılarla dene
          </label>

          {error && <p className="yr-error">{error}</p>}
          <button className="yr-button" type="submit">
            ▶ Başlat
          </button>
        </form>
      </main>
    )
  }

  return (
    <main className="yr-page">
      <ReviewGlobe
        memories={memories}
        activeIndex={activeIndex}
        mode={scene.type}
        width={width}
        height={height}
      />

      {/* story-style progress bars */}
      <div className="yr-progress">
        {scenes.map((s, i) => (
          <button
            key={i}
            className={'yr-progress-bar' + (i < index ? ' is-done' : '') + (i === index ? ' is-current' : '')}
            style={{ '--duration': (DURATIONS[s.type] || 1) + 'ms', '--state': playing ? 'running' : 'paused' }}
            onClick={() => setIndex(i)}
            aria-label={'Sahne ' + (i + 1)}
          >
            <span />
          </button>
        ))}
      </div>

      {scene.type === 'memory' && <EmotionEffect emotion={scene.memory.emotion} sceneKey={index} />}

      <div className="yr-stage" key={index}>
        <SceneCard
          scene={scene}
          onReplay={() => {
            setIndex(0)
            setPlaying(true)
          }}
        />
      </div>

      <div className="yr-controls">
        <button onClick={() => setIndex((i) => Math.max(i - 1, 0))} aria-label="Önceki">
          ‹
        </button>
        <button onClick={() => setPlaying((p) => !p)} aria-label={playing ? 'Duraklat' : 'Oynat'}>
          {playing ? '❚❚' : '▶'}
        </button>
        <button onClick={() => setIndex((i) => Math.min(i + 1, scenes.length - 1))} aria-label="Sonraki">
          ›
        </button>
        <button onClick={() => setReview(null)} aria-label="Kapat">
          ✕
        </button>
      </div>

      <MusicPlayer url={musicUrl} playing={playing} />
    </main>
  )
}

export default YearReview

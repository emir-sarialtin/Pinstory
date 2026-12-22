import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getYearReview, getYears } from '../services/api.js'
import Film from '../components/yearReview/Film.jsx'
import '../components/yearReview/film.css'

// a very short piece of silence. playing it inside the click on a year lets the
// browser play the songs of the memories later without another click
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='

// "Yıl özeti": pick a year, then the film of that year plays.
// without login it shows the sample memories of the server
function YearReview() {
  const token = localStorage.getItem('token')
  const navigate = useNavigate()
  const audio = useRef()
  const [demo, setDemo] = useState(!token)
  const [years, setYears] = useState(null) // [{ year, count }], null = still loading
  const [review, setReview] = useState(null)
  const [loadingYear, setLoadingYear] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false
    setYears(null)
    setError('')
    getYears({ demo, token })
      .then((list) => !ignore && setYears(list))
      .catch(() => !ignore && setError('Yılların yüklenemedi. Sayfayı yenileyip tekrar dene.'))
    return () => {
      ignore = true
    }
  }, [demo, token])

  function start(year) {
    audio.current.src = SILENCE
    audio.current.play().catch(() => {})
    setError('')
    setLoadingYear(year)
    getYearReview(year, { demo, token })
      .then(setReview)
      .catch(() => setError('Yıl özeti yüklenemedi. Tekrar dene.'))
      .finally(() => setLoadingYear(null))
  }

  const backToYears = useCallback(() => setReview(null), [])

  return (
    <main className="fm-page">
      <audio ref={audio} preload="auto" />
      {review ? (
        <Film key={review.year} review={review} audio={audio} onYears={backToYears} onHome={() => navigate('/')} />
      ) : (
        <div className="fm-picker">
          <h1 className="fm-picker-title">Yıl özeti</h1>
          <p className="fm-picker-text">
            {demo ? 'Örnek anılarla hazırlanmış bir yıl. ' : ''}Hangi yılı izlemek istersin?
          </p>

          {error && (
            <p role="alert" className="fm-picker-error">
              {error}
            </p>
          )}
          {!years && !error && <p className="fm-picker-text">Yükleniyor…</p>}

          {years?.length > 0 && (
            <ul className="fm-strip">
              {years.map(({ year, count }) => (
                <li key={year}>
                  <button type="button" className="fm-frame" onClick={() => start(year)} disabled={loadingYear !== null}>
                    <span className="fm-frame-year">{year}</span>
                    <span className="fm-frame-count">{loadingYear === year ? 'Açılıyor…' : count + ' anı'}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {years?.length === 0 && (
            <div className="fm-picker-empty">
              <p>Henüz bir yılı dolduracak anın yok. İlk anını ekleyince filmin burada olacak.</p>
              <button type="button" className="btn btn-card" onClick={() => setDemo(true)}>
                Örnek anılarla izle
              </button>
            </div>
          )}

          <Link to="/" className="fm-picker-back">
            Haritama dön
          </Link>
        </div>
      )}
    </main>
  )
}

export default YearReview

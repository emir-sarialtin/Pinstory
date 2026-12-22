import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthForm from '../components/auth/AuthForm.jsx'
import Logo from '../components/layout/Logo.jsx'
import Navbar from '../components/layout/Navbar.jsx'
import { useWindowSize } from '../components/layout/useWindowSize.js'
import { getMemories } from '../services/api.js'

// three.js is big, so the page shows up first and the globe comes right after
const AtlasGlobe = lazy(() => import('../components/globe/AtlasGlobe.jsx'))

// what is in front of the globe before login
function Welcome({ onSignedIn }) {
  const [form, setForm] = useState(null) // null | 'login' | 'register'

  return (
    <main className="absolute inset-x-0 top-0 flex flex-col items-center gap-6 px-4 pt-[9vh] text-center text-paper">
      <h1 className="text-6xl sm:text-8xl">
        <Logo />
      </h1>
      {form ? (
        <AuthForm
          key={form}
          mode={form}
          onModeChange={setForm}
          onSignedIn={onSignedIn}
          onClose={() => setForm(null)}
        />
      ) : (
        <div className="flex gap-3">
          <button className="btn btn-pin" onClick={() => setForm('login')}>
            Giriş yap
          </button>
          <button className="btn btn-card" onClick={() => setForm('register')}>
            Kayıt ol
          </button>
        </div>
      )}
    </main>
  )
}

// "/" : landing page before login, the user's memory globe after it.
// both use the same globe, so logging in feels like the globe stops at your memories
function Home() {
  const [signedIn, setSignedIn] = useState(Boolean(localStorage.getItem('token')))
  const [demo, setDemo] = useState(false)
  const [memories, setMemories] = useState([])
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [leaving, setLeaving] = useState(false)
  const globe = useRef()
  const navigate = useNavigate()
  const location = useLocation()
  const { width, height } = useWindowSize()
  // the globe starts under the navbar
  const top = signedIn ? (width < 640 ? 56 : 64) : 0

  useEffect(() => {
    if (!signedIn) return
    let ignore = false
    setStatus('loading')
    getMemories({ demo, token: localStorage.getItem('token') })
      .then((list) => {
        if (ignore) return
        // closed time capsules have no place yet
        setMemories(list.filter((m) => !m.locked && m.lat != null && m.lng != null))
        setStatus('ready')
      })
      .catch(() => !ignore && setStatus('error'))
    return () => {
      ignore = true
    }
  }, [signedIn, demo])

  // a memory was saved in the "Anı ekle" window
  useEffect(() => {
    function onAdded(e) {
      setDemo(false)
      setMemories((list) => [...list, e.detail])
    }
    window.addEventListener('memory-added', onAdded)
    return () => window.removeEventListener('memory-added', onAdded)
  }, [])

  // fade the globe out, then show the flat map at the same place
  const openMap = useCallback(
    (start) => {
      setLeaving(true)
      setTimeout(() => navigate('/map', { state: { ...start, demo } }), 350)
    },
    [navigate, demo]
  )

  return (
    <div className="fixed inset-0 overflow-hidden bg-deep font-sans">
      <div className="absolute inset-x-0 bottom-0" style={{ top }}>
        <Suspense fallback={null}>
          <AtlasGlobe
            ref={globe}
            width={width}
            height={height - top}
            spinning={!signedIn}
            memories={memories}
            onOpenMap={openMap}
            leaving={leaving}
          />
        </Suspense>
      </div>

      {!signedIn && <Welcome onSignedIn={() => setSignedIn(true)} />}

      {signedIn && (
        <>
          <Navbar />
          <h1 className="sr-only">Anı haritam</h1>

          {status === 'error' && (
            <p role="alert" className="absolute inset-x-4 top-20 mx-auto max-w-md rounded-md bg-card p-4 text-center">
              Anıların yüklenemedi. Sayfayı yenileyip tekrar dene.
            </p>
          )}

          {status === 'ready' && memories.length === 0 && (
            <div className="absolute inset-x-4 top-1/2 mx-auto grid max-w-sm gap-4 rounded-md bg-card p-6 text-center shadow-xl">
              <p className="font-display text-2xl">Haritan seni bekliyor</p>
              <p className="text-muted">İlk anını ekle, raptiyesi burada belirsin.</p>
              <Link to="/add" state={{ behind: location }} className="btn btn-card btn-line">
                İlk anımı ekle
              </Link>
              <button
                className="min-h-11 cursor-pointer text-sea underline underline-offset-4"
                onClick={() => setDemo(true)}
              >
                Örnek anılarla göster
              </button>
            </div>
          )}

          <div className="pointer-events-none absolute inset-x-4 bottom-20 flex items-end justify-between sm:inset-x-6 sm:bottom-6">
            <div className="pointer-events-auto flex flex-wrap gap-2">
              <Link to="/year-review" className="btn btn-card">
                Yıl özeti
              </Link>
              {demo && (
                <button className="btn btn-card" onClick={() => setDemo(false)}>
                  Örnekleri kapat
                </button>
              )}
            </div>
            <div className="pointer-events-auto grid overflow-hidden rounded-md">
              <button
                className="h-11 w-11 cursor-pointer bg-card text-2xl hover:bg-shallow"
                aria-label="Yaklaş"
                onClick={() => globe.current?.zoomIn()}
              >
                +
              </button>
              <button
                className="h-11 w-11 cursor-pointer border-t border-shallow bg-card text-2xl hover:bg-shallow"
                aria-label="Uzaklaş"
                onClick={() => globe.current?.zoomOut()}
              >
                −
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default Home

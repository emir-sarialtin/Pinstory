import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthForm from '../components/auth/AuthForm.jsx'
import Logo from '../components/layout/Logo.jsx'
import Navbar from '../components/layout/Navbar.jsx'
import { useWindowSize } from '../components/layout/useWindowSize.js'
import {
  EMPTY_FILTERS,
  filterMemories,
  getFilterOptions,
  hasActiveFilter,
} from '../components/memoryMap/memoryFilters.js'
import MemoryFilters from '../components/memoryMap/MemoryFilters.jsx'
import MemoryPreview from '../components/memoryMap/MemoryPreview.jsx'
import { mainPlace } from '../components/globe/globeMath.js'
import { leaveGlobe } from '../components/memoryList/handoff.js'
import { getMemories } from '../services/api.js'
import '../components/memoryMap/memoryMap.css'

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
        <AuthForm key={form} mode={form} onModeChange={setForm} onSignedIn={onSignedIn} onClose={() => setForm(null)} />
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
  const [start, setStart] = useState(null) // where the globe looks first
  const [opened, setOpened] = useState([]) // memories of the clicked pin, the first one is shown
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const globe = useRef()
  const navigate = useNavigate()
  const location = useLocation()
  const { width, height } = useWindowSize()
  // the globe starts under the navbar
  const phone = width < 640
  const top = signedIn ? (phone ? 56 : 64) : 0

  const options = useMemo(() => getFilterOptions(memories), [memories])
  const visible = useMemo(() => filterMemories(memories, filters), [memories, filters])
  const closeMemory = useCallback(() => setOpened([]), [])

  useEffect(() => {
    if (!signedIn) return
    let ignore = false
    setStatus('loading')
    setOpened([])
    getMemories({ demo, token: localStorage.getItem('token') })
      .then((list) => {
        if (ignore) return
        // closed time capsules have no place yet
        const placed = list.filter((m) => !m.locked && m.lat != null && m.lng != null)
        setMemories(placed)
        setStart(mainPlace(placed))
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
      setFilters((f) => (filterMemories([e.detail], f).length === 0 ? EMPTY_FILTERS : f))
      setOpened([e.detail])
      globe.current?.clearDraft()
      globe.current?.flyTo(e.detail, 0.3)
    }
    window.addEventListener('memory-added', onAdded)
    return () => window.removeEventListener('memory-added', onAdded)
  }, [])

  // the "Yeni anı" window opens over the globe, with the clicked spot already filled in
  const addHere = useCallback((place) => navigate('/add', { state: { behind: location, place } }), [navigate, location])

  // the pins on the screen turn into the list, so the list page needs to know where they are
  function openList() {
    if (status === 'ready') leaveGlobe({ memories, globe: globe.current?.takePicture() })
  }

  // the open memory covers the right side (phone: the lower half), so the globe moves aside
  const shift = useMemo(() => {
    if (opened.length === 0) return [0, 0]
    return phone ? [0, -height * 0.2] : [-170, 0]
  }, [opened.length, phone, height])

  // next / previous memory of the same pin
  function show(step) {
    setOpened(([...list]) => {
      if (step > 0) list.push(list.shift())
      else list.unshift(list.pop())
      return list
    })
  }

  return (
    <div className="fixed inset-0 overflow-hidden bg-deep font-sans">
      <div className="absolute inset-x-0 bottom-0" style={{ top }}>
        <Suspense fallback={null}>
          <AtlasGlobe
            ref={globe}
            width={width}
            height={height - top}
            spinning={!signedIn}
            start={start}
            memories={visible}
            shift={shift}
            onOpen={setOpened}
            onAdd={addHere}
            onClose={closeMemory}
          />
        </Suspense>
      </div>

      {!signedIn && <Welcome onSignedIn={() => setSignedIn(true)} />}

      {signedIn && (
        <>
          <Navbar onList={openList} />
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
              {filtersOpen && (
                <div className="mm-vars basis-full rounded-md bg-card p-3 shadow-lg">
                  <MemoryFilters
                    options={options}
                    filters={filters}
                    onChange={(f) => {
                      setFilters(f)
                      closeMemory()
                    }}
                    shown={visible.length}
                    total={memories.length}
                  />
                </div>
              )}
              <Link to="/year-review" className="btn btn-card">
                Yıl özeti
              </Link>
              {memories.length > 0 && (
                <button
                  className="btn btn-card"
                  aria-expanded={filtersOpen}
                  onClick={() => setFiltersOpen(!filtersOpen)}
                >
                  Filtrele{hasActiveFilter(filters) && ' (açık)'}
                </button>
              )}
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

          {opened.length > 0 && (
            <div className="pointer-events-none absolute inset-x-0 bottom-16 sm:bottom-0" style={{ top }}>
              <aside className="mm-panel mm-vars pointer-events-auto" aria-label="Açık anı">
                <MemoryPreview key={opened[0].id} memory={opened[0]} onClose={closeMemory} />
                {opened.length > 1 && (
                  <div className="mt-4 flex items-center justify-between rounded-md bg-card font-sans shadow-lg">
                    <button className="h-11 cursor-pointer px-4 font-semibold" onClick={() => show(-1)}>
                      Önceki
                    </button>
                    <span className="text-sm text-muted">Burada {opened.length} anı var</span>
                    <button className="h-11 cursor-pointer px-4 font-semibold" onClick={() => show(1)}>
                      Sonraki
                    </button>
                  </div>
                )}
              </aside>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default Home

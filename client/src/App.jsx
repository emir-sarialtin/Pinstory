import { lazy, Suspense, useEffect, useState } from 'react'
import { Routes, Route, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import Home from './pages/Home.jsx'
import MemoriesList from './pages/MemoriesList.jsx'
import ErrorPage from './pages/ErrorPage.jsx'
import ErrorNote from './components/errors/ErrorNote.jsx'
import { useOnline } from './components/errors/useOnline.js'
import { formatDay } from './components/memory/memoryUtils.js'
import { usePageTurn } from './components/transitions/usePageTurn.js'

// the year review pulls in three.js (big), so it is only downloaded when opened
const loadYearReview = () => import('./pages/YearReview.jsx')
const loadFriends = () => import('./pages/Friends.jsx')
const loadProfile = () => import('./pages/Profile.jsx')
const loadAdmin = () => import('./pages/Admin.jsx')
const YearReview = lazy(loadYearReview)
const Friends = lazy(loadFriends)
const Profile = lazy(loadProfile)
const Admin = lazy(loadAdmin)
// the "Anı ekle" window
const AddMemory = lazy(() => import('./components/memory/AddMemory.jsx'))

// the page turn waits until the code of the next page is here, otherwise it would turn to an empty sheet
function loadPage(path) {
  if (path.startsWith('/friends')) return loadFriends()
  if (path.startsWith('/profile')) return loadProfile()
  if (path.startsWith('/year-review')) return loadYearReview()
  if (path.startsWith('/admin')) return loadAdmin()
  return Promise.resolve()
}

// what is behind the "Anı ekle" window when it was opened with its own address
const HOME = { pathname: '/', search: '', hash: '', state: null, key: 'home' }

// all pages are listed here
function SignedIn() {
  return localStorage.getItem('token') ? <Outlet /> : <Navigate to="/" replace />
}
function App() {
  const location = useLocation()
  const navigate = useNavigate()
  const [savedText, setSavedText] = useState('')
  const online = useOnline()
  const [offlineClosed, setOfflineClosed] = useState(false) // the user put the "no internet" note away

  // /add is a small window, so the page the user came from stays open behind it.
  // the links to /add send that page as state.behind
  const adding = location.pathname === '/add' && Boolean(localStorage.getItem('token'))
  const behind = location.state?.behind

  // the page that is on the screen. it changes a moment after the address, while the sheet turns
  const page = usePageTurn(adding ? behind || HOME : location, loadPage)

  function closeAdd() {
    if (behind) navigate(-1)
    else navigate('/', { replace: true })
  }

  function memorySaved(memory) {
    // the page behind listens to this and shows the new pin
    window.dispatchEvent(new CustomEvent('memory-added', { detail: memory }))
    setSavedText(
      memory.locked
        ? 'Kapsül mühürlendi. Açılış: ' + formatDay(memory.opensOn, memory.opensTime)
        : '“' + memory.title + '” haritana iğnelendi.',
    )
    closeAdd()
  }

  // the next time the internet goes away the note comes back
  useEffect(() => {
    if (online) setOfflineClosed(false)
  }, [online])

  // the "saved" message goes away by itself
  useEffect(() => {
    if (!savedText) return
    const timer = setTimeout(() => setSavedText(''), 4000)
    return () => clearTimeout(timer)
  }, [savedText])

  return (
    <Suspense fallback={null}>
      <Routes location={page}>
        <Route path="/" element={<Home />} />
        {/* the map of someone else is the same globe with other pins, so it is the same page */}
        <Route path="/u/:userId" element={<Home />} />
        {/* the link in the "Şifremi unuttum" mail, the new password form opens in front of the globe */}
        <Route path="/reset-password" element={<Home />} />
        {/* the globe is our only map now, old links still work */}
        <Route path="/map" element={<Navigate to="/" replace />} />
        <Route element={<SignedIn />}>
          <Route path="/admin" element={<Admin />} />
          <Route path="/memories" element={<MemoriesList />} />
          <Route path="/friends" element={<Friends />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/profile/:userId" element={<Profile />} />
        </Route>
        <Route path="/add" element={<Navigate to="/" replace />} />
        <Route path="/year-review" element={<YearReview />} />
        {/* every address we do not know */}
        <Route path="*" element={<ErrorPage kind="notFound" />} />
      </Routes>

      {adding && (
        <Suspense fallback={null}>
          <AddMemory place={location.state?.place} asCapsule={location.state?.capsule} onClose={closeAdd} onSaved={memorySaved} />
        </Suspense>
      )}
      {/* without internet nothing on the site works, so the note covers it. it leaves by itself when the internet is back */}
      {!online && !offlineClosed && (
        <div className="er-over is-site">
          <ErrorNote kind="offline" onClose={() => setOfflineClosed(true)} />
        </div>
      )}
      <p
        role="status"
        className={
          'fixed inset-x-4 top-20 z-[1200] mx-auto w-fit max-w-[calc(100%-2rem)] rounded-md bg-ink px-4 py-3 font-sans text-paper shadow-lg' +
          (savedText ? '' : ' sr-only')
        }
      >
        {savedText}
      </p>
    </Suspense>
  )
}

export default App

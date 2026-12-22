import { lazy, Suspense, useEffect, useState } from 'react'
import { Routes, Route, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import Home from './pages/Home.jsx'
import MemoriesList from './pages/MemoriesList.jsx'
import { formatDate } from './components/memory/memoryUtils.js'

// the year review pulls in three.js (big), so it is only downloaded when opened
const YearReview = lazy(() => import('./pages/YearReview.jsx'))
const Friends = lazy(() => import('./pages/Friends.jsx'))
const Profile = lazy(() => import('./pages/Profile.jsx'))
const Admin = lazy(() => import('./pages/Admin.jsx'))
// the "Anı ekle" window
const AddMemory = lazy(() => import('./components/memory/AddMemory.jsx'))

// all pages are listed here
function SignedIn() {
  return localStorage.getItem('token') ? <Outlet /> : <Navigate to="/" replace />
}
function App() {
  const location = useLocation()
  const navigate = useNavigate()
  const [savedText, setSavedText] = useState('')

  // /add is a small window, so the page the user came from stays open behind it.
  // the links to /add send that page as state.behind
  const adding = location.pathname === '/add' && Boolean(localStorage.getItem('token'))
  const behind = location.state?.behind

  function closeAdd() {
    if (behind) navigate(-1)
    else navigate('/', { replace: true })
  }

  function memorySaved(memory) {
    // the page behind listens to this and shows the new pin
    window.dispatchEvent(new CustomEvent('memory-added', { detail: memory }))
    setSavedText(
      memory.locked
        ? 'Kapsül mühürlendi. Açılış: ' + formatDate(memory.opensOn)
        : '“' + memory.title + '” haritana iğnelendi.',
    )
    closeAdd()
  }

  // the "saved" message goes away by itself
  useEffect(() => {
    if (!savedText) return
    const timer = setTimeout(() => setSavedText(''), 4000)
    return () => clearTimeout(timer)
  }, [savedText])

  return (
    <Suspense fallback={null}>
      <Routes location={adding ? behind || '/' : location}>
        <Route path="/" element={<Home />} />
        {/* the map of someone else is the same globe with other pins, so it is the same page */}
        <Route path="/u/:userId" element={<Home />} />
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
      </Routes>

      {adding && (
        <Suspense fallback={null}>
          <AddMemory place={location.state?.place} onClose={closeAdd} onSaved={memorySaved} />
        </Suspense>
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

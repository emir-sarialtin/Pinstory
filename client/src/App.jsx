import { Admin } from './pages/Account.jsx'
import { lazy, Suspense, useEffect, useState } from 'react'
import { Routes, Route, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import Home from './pages/Home.jsx'
import ComingSoon from './pages/ComingSoon.jsx'

// the year review pulls in three.js (big), so it is only downloaded when opened
const YearReview = lazy(() => import('./pages/YearReview.jsx'))
const FriendMap = lazy(() => import('./pages/FriendMap.jsx'))
const Friends = lazy(() => import('./pages/Friends.jsx'))
const Profile = lazy(() => import('./pages/Profile.jsx'))
// the "Anı ekle" window
const AddMemory = lazy(() => import('./components/memory/AddMemory.jsx'))

// all pages are listed here
function SignedIn() {
  return localStorage.getItem('token') ? <Outlet /> : <Navigate to="/" replace />
}
function App() {
  const location = useLocation()
  const navigate = useNavigate()
  const [savedTitle, setSavedTitle] = useState('')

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
    setSavedTitle(memory.title)
    closeAdd()
  }

  // the "saved" message goes away by itself
  useEffect(() => {
    if (!savedTitle) return
    const timer = setTimeout(() => setSavedTitle(''), 4000)
    return () => clearTimeout(timer)
  }, [savedTitle])

  return (
    <Suspense fallback={null}>
      <Routes location={adding ? behind || '/' : location}>
        <Route path="/" element={<Home />} />
        {/* the globe is our only map now, old links still work */}
        <Route path="/map" element={<Navigate to="/" replace />} />
        <Route element={<SignedIn />}>
          <Route path="/admin" element={<Admin />} />
          <Route
            path="/memories"
            element={<ComingSoon title="Anılarım" text="Anılarının listesi burada olacak. Şimdilik hepsini haritada görebilirsin." />}
          />
          <Route path="/friends" element={<Friends />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/u/:userId" element={<FriendMap />} />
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
          (savedTitle ? '' : ' sr-only')
        }
      >
        {savedTitle && '“' + savedTitle + '” haritana iğnelendi.'}
      </p>
    </Suspense>
  )
}

export default App

import { Admin } from './pages/Account.jsx'
import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate, Outlet } from 'react-router-dom'
import Home from './pages/Home.jsx'
import ComingSoon from './pages/ComingSoon.jsx'

// the year review pulls in three.js (big), so it is only downloaded when opened
const YearReview = lazy(() => import('./pages/YearReview.jsx'))
// leaflet is only needed on the map page
const MemoryMap = lazy(() => import('./pages/MemoryMap.jsx'))
const FriendMap = lazy(() => import('./pages/FriendMap.jsx'))
const Friends = lazy(() => import('./pages/Friends.jsx'))
const Profile = lazy(() => import('./pages/Profile.jsx'))

// all pages are listed here
function SignedIn() {
  return localStorage.getItem('token') ? <Outlet /> : <Navigate to="/" replace />
}
function App() {
  return (
    <Suspense fallback={null}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/map" element={<MemoryMap />} />
        <Route element={<SignedIn />}>
          <Route path="/admin" element={<Admin />} />
          <Route
            path="/memories"
            element={<ComingSoon title="Anılarım" text="Anılarının listesi burada olacak. Şimdilik hepsini haritada görebilirsin." />}
          />
          <Route
            path="/add"
            element={<ComingSoon title="Anı ekle" text="Anı formu burada olacak. Şimdilik haritada bir yere tıklayarak anı ekleyebilirsin." />}
          />
          <Route path="/friends" element={<Friends />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/u/:userId" element={<FriendMap />} />
        </Route>
        <Route path="/year-review" element={<YearReview />} />
      </Routes>
    </Suspense>
  )
}

export default App

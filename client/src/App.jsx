import { Admin } from './pages/Account.jsx'
import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import Home from './pages/Home.jsx'

// the year review pulls in three.js (big), so it is only downloaded when opened
const YearReview = lazy(() => import('./pages/YearReview.jsx'))
// leaflet is only needed on the map page
const MemoryMap = lazy(() => import('./pages/MemoryMap.jsx'))

// all pages are listed here
function App() {
  return (
    <Suspense fallback={null}>
      <Routes>
        <Route path="/admin" element={<Admin />} />
        <Route path="/" element={<Home />} />
        <Route path="/map" element={<MemoryMap />} />
        <Route path="/year-review" element={<YearReview />} />
      </Routes>
    </Suspense>
  )
}

export default App

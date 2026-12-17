import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import Home from './pages/Home.jsx'

// the year review pulls in three.js (big), so it is only downloaded when opened
const YearReview = lazy(() => import('./pages/YearReview.jsx'))

// all pages are listed here
function App() {
  return (
    <Suspense fallback={null}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/year-review" element={<YearReview />} />
      </Routes>
    </Suspense>
  )
}

export default App

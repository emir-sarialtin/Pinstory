import { Routes, Route } from 'react-router-dom'
import Home from './pages/Home.jsx'

// all pages are listed here
function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
    </Routes>
  )
}

export default App

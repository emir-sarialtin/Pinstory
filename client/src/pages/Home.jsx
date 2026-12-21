import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { checkHealth } from '../services/api.js'

// blank home page for now, just checks if server is alive
function Home() {
  const [status, setStatus] = useState('checking...')

  useEffect(() => {
    checkHealth()
      .then((data) => setStatus(data.status))
      .catch(() => setStatus('server not reachable'))
  }, [])

  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-2">
      <h1 className="text-4xl font-bold">Pinstory</h1>
      <p className="text-gray-500">server: {status}</p>
      <Link to="/map" className="underline">Anı Haritası (demo)</Link>
      <Link to="/year-review" className="underline">Yıl Özeti (demo)</Link>
      <Link to="/friends" className="underline">Arkadaşlar (demo)</Link>
      <Link to="/profile" className="underline">Profil (demo)</Link>
    </main>
  )
}

export default Home

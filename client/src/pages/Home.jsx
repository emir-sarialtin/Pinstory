import Account from './Account.jsx'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { checkHealth } from '../services/api.js'

function Home() {
  const [status, setStatus] = useState('checking...')

  useEffect(() => {
    checkHealth()
      .then((data) => setStatus(data.status))
      .catch(() => setStatus('server not reachable'))
  }, [])

  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-2 bg-amber-50 text-stone-800">
      <h1 className="text-4xl font-bold">Pinstory</h1>
      <p className="text-gray-500">server: {status}</p>
      <Account />
      <Link to="/map" className="underline">Anı Haritası</Link>
      <Link to="/year-review" className="underline">Yıl Özeti</Link>
    </main>
  )
}

export default Home

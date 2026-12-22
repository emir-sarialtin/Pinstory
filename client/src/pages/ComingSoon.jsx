import { Link } from 'react-router-dom'
import Navbar from '../components/layout/Navbar.jsx'

// empty page for the parts we did not build yet, so the menu links work
function ComingSoon({ title, text }) {
  return (
    <div className="min-h-screen bg-paper font-sans">
      <Navbar />
      <main className="mx-auto grid max-w-xl justify-items-start gap-4 px-4 py-16">
        <h1 className="font-display text-4xl">{title}</h1>
        <p className="text-muted">{text}</p>
        <Link to="/map" className="btn btn-card border-edge">
          Haritayı aç
        </Link>
      </main>
    </div>
  )
}

export default ComingSoon

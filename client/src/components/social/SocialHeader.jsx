import { NavLink, Link } from 'react-router-dom'
export default function SocialHeader() {
  return (
    <header className="sc-header">
      <Link to="/" className="sc-logo">
        Pinstory
      </Link>
      <nav className="sc-nav">
        <NavLink to="/map">Harita</NavLink>
        <NavLink to="/friends">Arkadaşlar</NavLink>
        <NavLink to="/profile">Profil</NavLink>
      </nav>
      <button
        className="sc-link"
        onClick={() => {
          localStorage.removeItem('token')
          window.location.replace('/')
        }}
      >
        Çıkış
      </button>
    </header>
  )
}

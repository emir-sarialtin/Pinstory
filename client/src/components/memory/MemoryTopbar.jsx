import { NavLink, Link } from 'react-router-dom'

// simple top bar for the memory pages. Emir's navbar (issue #2) replaces it when it lands.
function MemoryTopbar() {
  return (
    <header className="mc-topbar">
      <Link to="/" className="mc-brand">
        Pinstory
      </Link>
      <NavLink to="/map">Harita</NavLink>
      <NavLink to="/memories" end>
        Anılarım
      </NavLink>
      <NavLink to="/add">Anı ekle</NavLink>
    </header>
  )
}

export default MemoryTopbar

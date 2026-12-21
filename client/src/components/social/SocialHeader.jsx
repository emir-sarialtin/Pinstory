import { NavLink, Link } from 'react-router-dom'
import { isDemo, listDemoUsers, getDemoUserId, switchDemoUser, resetDemoData } from '../../services/socialApi.js'

// top bar of the social pages. Emir's navbar (issue #2) will replace it.
// In demo mode it also lets you act as another user, to try both sides of a request.
function SocialHeader({ onUserChange }) {
  function change(e) {
    switchDemoUser(Number(e.target.value))
    onUserChange()
  }

  function reset() {
    if (!window.confirm('Örnek veriler baştan yüklensin mi? Yaptığın değişiklikler silinir.')) return
    resetDemoData()
    onUserChange()
  }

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
      {isDemo && (
        <div className="sc-demo">
          <label>
            Demo kullanıcı
            <select value={getDemoUserId()} onChange={change}>
              {listDemoUsers().map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="sc-link" onClick={reset}>
            Sıfırla
          </button>
        </div>
      )}
    </header>
  )
}

export default SocialHeader

import { Link, NavLink, useLocation } from 'react-router-dom'
import NavTools from '../friends/NavTools.jsx'
import Logo from './Logo.jsx'

// small line icons, only shown on the phone bar
const ICONS = {
  map: 'M9 4 3 6.5v13L9 17l6 2.5 6-2.5v-13L15 6.5 9 4zM9 4v13M15 6.5v13',
  list: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
  friends:
    'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.5c2.2.8 3.5 2.8 3.5 5.5',
  profile: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c0-4 3.3-6.5 7.5-6.5s7.5 2.5 7.5 6.5',
  add: 'M12 5v14M5 12h14',
}

function Icon({ name }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-6 w-6 sm:hidden"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={ICONS[name]} />
    </svg>
  )
}

function Item({ to, icon, onClick, children }) {
  return (
    <NavLink
      to={to}
      end
      onClick={onClick}
      className={({ isActive }) =>
        'flex flex-1 flex-col items-center justify-center gap-0.5 border-b-2 text-xs font-medium sm:flex-none sm:py-2.5 sm:text-base ' +
        // the phone bar is light, the top bar is dark, so the colors change at sm
        (isActive
          ? 'border-pin text-ink sm:border-note sm:text-card'
          : 'border-transparent text-muted hover:text-ink sm:text-shallow sm:hover:text-card')
      }
    >
      <Icon name={icon} />
      {children}
    </NavLink>
  )
}

// thin dark bar on top, the logo is made for this color. on phones the links move to the bottom, where the thumb is.
// the friend search stands at the very left of the links, the bell at the very right
// onList: called right before the list page opens
function Navbar({ onList }) {
  const location = useLocation()
  const signedIn = Boolean(localStorage.getItem('token'))

  return (
    <header className="nav-bar relative z-[1100] flex h-14 shrink-0 items-center justify-between bg-deep px-4 font-sans text-ink shadow-md sm:h-16 sm:px-6">
      <Link to="/" className="text-2xl" aria-label="Pinstory ana sayfa">
        <Logo on="dark" />
      </Link>

      {signedIn ? (
        <NavTools>
          <nav
            aria-label="Ana menü"
            className="nav-links fixed inset-x-0 bottom-0 flex h-16 bg-card shadow-[0_-2px_10px_#20323a26] sm:static sm:h-auto sm:items-center sm:gap-4 sm:bg-transparent sm:shadow-none md:gap-7"
          >
            <Item to="/" icon="map">
              Harita
            </Item>
            <Item to="/memories" icon="list" onClick={onList}>
              Liste
            </Item>
            <Link
              to="/add"
              state={{ behind: location }}
              className="flex flex-1 flex-col items-center justify-center gap-0.5 bg-pin text-xs font-semibold text-card hover:bg-pin-dark sm:order-last sm:min-h-11 sm:flex-none sm:rounded-md sm:px-4 sm:text-base"
            >
              <Icon name="add" />
              Anı ekle
            </Link>
            <Item to="/friends" icon="friends">
              Arkadaşlar
            </Item>
            <Item to="/profile" icon="profile">
              Profil
            </Item>
          </nav>
        </NavTools>
      ) : (
        <Link to="/" className="font-semibold text-note underline underline-offset-4">
          Giriş yap
        </Link>
      )}
    </header>
  )
}

export default Navbar

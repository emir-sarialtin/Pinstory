import { Link } from 'react-router-dom'
import { Tack } from '../layout/Logo.jsx'

// one person as a pinned polaroid: photo (or the first letter of the name) and
// the name written on the white edge. a click opens the profile.
// note: small yellow paper on the corner. children: the buttons under the photo
function PersonCard({ user, note, children }) {
  return (
    <li className="fp-person">
      <div className="fp-holder">
        <Tack className="fp-tack" />
        <Link to={'/profile/' + user.id} className="fp-polaroid">
          <span className="fp-photo">
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt="" />
            ) : (
              <span className="fp-letter" aria-hidden="true">
                {user.name.slice(0, 1).toLocaleUpperCase('tr')}
              </span>
            )}
          </span>
          <span className="fp-name">{user.name}</span>
        </Link>
        {note && <span className="fp-note">{note}</span>}
      </div>
      <p className="fp-username">@{user.username}</p>
      <div className="fp-actions">{children}</div>
    </li>
  )
}

export default PersonCard

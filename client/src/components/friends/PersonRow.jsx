import { Link } from 'react-router-dom'
import Avatar from '../social/Avatar.jsx'

// one person in the search results or in the notification box.
// children: the buttons on the right
function PersonRow({ user, text, children }) {
  return (
    <li className="fr-row">
      <Avatar user={user} />
      <div className="min-w-0 flex-1">
        <Link to={'/u/' + user.id} className="block truncate font-semibold hover:underline">
          {user.name}
        </Link>
        <p className="truncate text-sm text-muted">{text || '@' + user.username}</p>
      </div>
      {children}
    </li>
  )
}

export default PersonRow

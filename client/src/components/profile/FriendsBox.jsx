import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Avatar from '../social/Avatar.jsx'
import { getFriends, removeFriend } from '../../services/socialApi.js'
import Box from './Box.jsx'

// the window that opens from "arkadaş" on the profile: all friends, each one can be removed.
// onChanged(count) tells the page how many are left
function FriendsBox({ onClose, onChanged }) {
  const [friends, setFriends] = useState(null)
  const [asking, setAsking] = useState(null) // id of the friend we ask "are you sure" for
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    getFriends()
      .then((result) => setFriends(result.friends))
      .catch((err) => setError(err.message))
  }, [])

  function remove(friend) {
    setBusy(true)
    setError('')
    removeFriend(friend.id)
      .then(() => {
        const left = friends.filter((f) => f.id !== friend.id)
        setFriends(left)
        onChanged(left.length)
      })
      .catch((err) => setError(err.message))
      .finally(() => {
        setBusy(false)
        setAsking(null)
      })
  }

  return (
    <Box title="Arkadaşlar" onClose={onClose}>
      {error && (
        <p role="alert" className="pf-problem">
          {error}
        </p>
      )}
      {!friends && !error && <p className="text-muted">Yükleniyor…</p>}
      {friends?.length === 0 && (
        <p className="text-muted">Henüz arkadaşın yok. Üstteki büyüteçle arkadaşlarını bulabilirsin.</p>
      )}
      <ul className="pf-friends">
        {friends?.map((friend) => (
          <li key={friend.id} className="pf-friend">
            <Avatar user={friend} />
            <div className="min-w-0 flex-1">
              <Link to={'/profile/' + friend.id} className="block truncate font-semibold hover:underline">
                {friend.name}
              </Link>
              <p className="truncate text-sm text-muted">@{friend.username}</p>
            </div>
            {asking === friend.id ? (
              <div className="pf-friend-ask">
                <span className="text-sm">Çıkarılsın mı?</span>
                <button type="button" className="pf-quiet" autoFocus onClick={() => setAsking(null)} disabled={busy}>
                  Vazgeç
                </button>
                <button type="button" className="pf-quiet pf-danger" onClick={() => remove(friend)} disabled={busy}>
                  Evet, çıkar
                </button>
              </div>
            ) : (
              <button type="button" className="pf-quiet" onClick={() => setAsking(friend.id)}>
                Arkadaşlıktan çıkar
              </button>
            )}
          </li>
        ))}
      </ul>
    </Box>
  )
}

export default FriendsBox

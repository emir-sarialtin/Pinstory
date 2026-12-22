import { useState } from 'react'
import { Link } from 'react-router-dom'
import Avatar from '../social/Avatar.jsx'
import { acceptFriendRequest, removeFriend } from '../../services/socialApi.js'
import PersonRow from './PersonRow.jsx'
import { timeAgo } from './timeAgo.js'

// the panel under the bell: friend requests wait on top, new memories of friends are below
function NotificationBox({ news, failed }) {
  const [accepted, setAccepted] = useState([]) // people accepted just now, to show their map
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // the request itself leaves the list when the navbar loads the notifications again
  function answer(user, accept) {
    setBusy(true)
    setError('')
    const action = accept ? acceptFriendRequest : removeFriend
    action(user.id)
      .then(() => accept && setAccepted((list) => [user, ...list]))
      .catch((err) => setError(err.message))
      .finally(() => setBusy(false))
  }

  const requests = news ? news.requests.filter((u) => !accepted.some((a) => a.id === u.id)) : []
  const empty = news && requests.length + accepted.length + news.memories.length === 0

  return (
    <section className="fr-panel" aria-label="Bildirimler">
      <h2 className="font-display text-xl">Bildirimler</h2>

      {!news && !failed && <p className="pt-3 text-muted">Yükleniyor…</p>}
      {(error || (failed && !news)) && (
        <p role="alert" className="pt-3 text-sm font-medium text-pin">
          {error || 'Bildirimler yüklenemedi. Biraz sonra tekrar dene.'}
        </p>
      )}
      {empty && <p className="pt-3 text-muted">Yeni bir şey yok. Arkadaşların bir anı paylaşınca burada görürsün.</p>}

      <ul className="fr-list">
        {accepted.map((user) => (
          <PersonRow key={'a' + user.id} user={user} text="Artık arkadaşsınız">
            <Link className="fr-button" to={'/u/' + user.id}>
              Haritasına git
            </Link>
          </PersonRow>
        ))}
        {requests.map((user) => (
          <PersonRow key={'r' + user.id} user={user} text="Arkadaşlık isteği">
            <div className="fr-answers">
              <button type="button" className="fr-button" disabled={busy} onClick={() => answer(user, true)}>
                Kabul et
              </button>
              <button
                type="button"
                className="fr-button fr-button-quiet"
                disabled={busy}
                onClick={() => answer(user, false)}
              >
                Reddet
              </button>
            </div>
          </PersonRow>
        ))}
        {news?.memories.map((n) => (
          <li key={n.id}>
            <Link to={'/u/' + n.owner.id + '?memory=' + n.memoryId} className="fr-row fr-memory">
              <Avatar user={n.owner} />
              <span className="min-w-0 flex-1">
                <span className="block">
                  <b className="font-semibold">{n.owner.name}</b> yeni bir anı paylaştı
                </span>
                <span className="block truncate text-muted">“{n.title}”</span>
                <span className="block text-sm text-muted">{timeAgo(n.createdAt)}</span>
              </span>
              {!n.seen && <span className="fr-new">Yeni</span>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default NotificationBox

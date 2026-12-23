import { useState } from 'react'
import { Link } from 'react-router-dom'
import Avatar from '../social/Avatar.jsx'
import { acceptFriendRequest, removeFriend } from '../../services/socialApi.js'
import { approveShare, endShare } from '../../services/shares.js'
import PersonRow from './PersonRow.jsx'
import { formatDate } from '../memory/memoryUtils.js'
import { timeAgo } from './timeAgo.js'

// the panel under the bell: friend requests and requests to join a memory wait on top,
// approved requests and new memories of friends are below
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

  // a friend wants to join one of our memories. the row leaves the list when the navbar loads again
  function answerShare(request, approve) {
    setBusy(true)
    setError('')
    const action = approve ? approveShare : endShare
    action(request.memoryId, request.user.id)
      .catch((err) => setError(err.message))
      .finally(() => setBusy(false))
  }

  const requests = news ? news.requests.filter((u) => !accepted.some((a) => a.id === u.id)) : []
  const shareRequests = news?.shareRequests || []
  const shareAnswers = news?.shareAnswers || []
  const capsules = news?.capsules || []
  const empty =
    news &&
    requests.length +
      accepted.length +
      news.memories.length +
      capsules.length +
      shareRequests.length +
      shareAnswers.length ===
      0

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
        {shareRequests.map((r) => (
          <li key={'s' + r.memoryId + '-' + r.user.id} className="fr-row fr-share">
            <Avatar user={r.user} />
            <div className="min-w-0 flex-1">
              <p>
                <b className="font-semibold">{r.user.name}</b>{' '}
                {r.ownView ? 'bu anını kendi gözünden de anlatmak istiyor' : 'bu anına ortak olmak istiyor'}
              </p>
              <Link to={'/?memory=' + r.memoryId} className="block truncate text-muted hover:underline">
                “{r.title}”
              </Link>
              <div className="fr-answers pt-1">
                <button type="button" className="fr-button" disabled={busy} onClick={() => answerShare(r, true)}>
                  Onayla
                </button>
                <button
                  type="button"
                  className="fr-button fr-button-quiet"
                  disabled={busy}
                  onClick={() => answerShare(r, false)}
                >
                  Reddet
                </button>
              </div>
            </div>
          </li>
        ))}
        {shareAnswers.map((n) => (
          <li key={'o' + n.memoryId}>
            <Link to={'/?memory=' + n.memoryId} className="fr-row fr-memory">
              <Avatar user={n.user} />
              <span className="min-w-0 flex-1">
                <span className="block">
                  <b className="font-semibold">{n.user.name}</b> ortak olma isteğini onayladı
                </span>
                <span className="block truncate text-muted">“{n.title}” artık ortak anınız</span>
              </span>
              {!n.seen && <span className="fr-new">Yeni</span>}
            </Link>
          </li>
        ))}
        {/* a capsule from a friend: it turns around our own globe, so the link goes home */}
        {capsules.map((n) => (
          <li key={'c' + n.id}>
            <Link to="/" className="fr-row fr-memory">
              <Avatar user={n.sender} />
              <span className="min-w-0 flex-1">
                <span className="block">
                  <b className="font-semibold">{n.sender.name}</b> sana bir zaman kapsülü gönderdi
                </span>
                <span className="block text-muted">{formatDate(n.opensOn)} tarihinde açılacak</span>
                <span className="block text-sm text-muted">{timeAgo(n.createdAt)}</span>
              </span>
              {!n.seen && <span className="fr-new">Yeni</span>}
            </Link>
          </li>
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

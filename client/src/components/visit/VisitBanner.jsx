import { useState } from 'react'
import { Link } from 'react-router-dom'
import Avatar from '../social/Avatar.jsx'
import { acceptFriendRequest, sendFriendRequest } from '../../services/socialApi.js'
import { firstName, ownerForm } from './turkish.js'
import './visit.css'

// why the map is closed, depending on how we are related
const LOCKED_TEXT = {
  none: 'Bu harita sadece arkadaşlarına açık.',
  sent: 'Arkadaşlık isteğin kabul edilince haritasını görebilirsin.',
  received: 'Sana arkadaşlık isteği göndermiş. Kabul edersen haritasını görebilirsin.',
  friends: 'Haritasını şu an kimseye açmamış.',
}

// "Arkadaş ekle" for a stranger, "İsteği kabul et" if they already asked us
function FriendButton({ visit, className }) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const { relation, user } = visit

  if (relation === 'sent') return <span className="text-sm text-muted">İstek gönderildi</span>
  if (relation !== 'none' && relation !== 'received') return null

  // the page loads the map again by itself when the friendship changes
  function send() {
    setBusy(true)
    setFailed(false)
    const action = relation === 'received' ? acceptFriendRequest : sendFriendRequest
    action(user.id)
      .catch(() => setFailed(true))
      .finally(() => setBusy(false))
  }

  return (
    <button type="button" className={className} disabled={busy} onClick={send}>
      {failed ? 'Olmadı, tekrar dene' : relation === 'received' ? 'İsteği kabul et' : 'Arkadaş ekle'}
    </button>
  )
}

// the strip on top of a friend's globe: whose mind this is, and the way back
export function VisitBanner({ visit }) {
  const { user } = visit
  return (
    <section className="vs-banner" aria-label="Ziyaret ettiğin harita">
      <Avatar user={user} size={44} />
      <div className="min-w-0 flex-1">
        <h1 className="vs-title">{ownerForm(firstName(user.name))} zihnindesin</h1>
        <p className="truncate text-sm text-muted">{user.bio || '@' + user.username}</p>
      </div>
      <div className="vs-buttons">
        {/* on a closed map the same button is in the note in the middle */}
        {visit.canSee && <FriendButton visit={visit} className="fr-button" />}
        <Link to="/" className="btn btn-card btn-line">
          Kendi haritama dön
        </Link>
      </div>
    </section>
  )
}

// the note in the middle when there is nothing to show
export function VisitNote({ visit }) {
  const { user, relation, canSee, memories } = visit
  if (canSee && memories.length > 0) return null
  return (
    <div className="vs-note" role="status">
      <p className="font-display text-2xl">{canSee ? 'Burada henüz anı yok' : 'Bu zihin kapalı'}</p>
      <p className="text-muted">
        {canSee
          ? firstName(user.name) + ' seninle paylaştığı bir anı olunca raptiyesi burada belirir.'
          : LOCKED_TEXT[relation] || LOCKED_TEXT.none}
      </p>
      {!canSee && <FriendButton visit={visit} className="btn btn-card btn-line" />}
    </div>
  )
}

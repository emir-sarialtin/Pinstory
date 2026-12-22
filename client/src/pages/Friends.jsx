import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import SocialHeader from '../components/social/SocialHeader.jsx'
import Avatar from '../components/social/Avatar.jsx'
import {
  acceptFriendRequest,
  getFriends,
  removeFriend,
  searchUsers,
  sendFriendRequest,
} from '../services/socialApi.js'
import '../components/social/social.css'

// buttons for one person, depending on how we are related
function RelationButtons({ user, onAction, busy }) {
  if (user.relation === 'friends') {
    return (
      <>
        <Link className="sc-button" to={'/u/' + user.id}>
          Haritası
        </Link>
        <button
          className="sc-link"
          disabled={busy}
          onClick={() =>
            window.confirm(user.name + ' arkadaşlarından çıkarılsın mı?') &&
            onAction(() => removeFriend(user.id))
          }
        >
          Çıkar
        </button>
      </>
    )
  }
  if (user.relation === 'received') {
    return (
      <>
        <button
          className="sc-button"
          disabled={busy}
          onClick={() => onAction(() => acceptFriendRequest(user.id))}
        >
          Kabul et
        </button>
        <button className="sc-link" disabled={busy} onClick={() => onAction(() => removeFriend(user.id))}>
          Reddet
        </button>
      </>
    )
  }
  if (user.relation === 'sent') {
    return (
      <>
        <span className="sc-hint">İstek gönderildi</span>
        <button className="sc-link" disabled={busy} onClick={() => onAction(() => removeFriend(user.id))}>
          Geri al
        </button>
      </>
    )
  }
  return (
    <button className="sc-button" disabled={busy} onClick={() => onAction(() => sendFriendRequest(user.id))}>
      Arkadaş ekle
    </button>
  )
}

function PersonRow({ user, onAction, busy }) {
  return (
    <li className="sc-person">
      <Avatar user={user} />
      <div className="sc-person-text">
        <Link to={'/u/' + user.id} className="sc-person-name">
          {user.name}
        </Link>
        <span className="sc-meta">@{user.username}</span>
      </div>
      <div className="sc-person-actions">
        <RelationButtons user={user} onAction={onAction} busy={busy} />
      </div>
    </li>
  )
}

// friends page: search people, answer requests, see friends.
// No follower counts on purpose: friendship is mutual and that is all.
function Friends() {
  const [lists, setLists] = useState(null)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0) // bump to reload everything

  // after our own buttons, and after the ones in the navbar
  useEffect(() => {
    const reload = () => setVersion((v) => v + 1)
    window.addEventListener('friends-changed', reload)
    return () => window.removeEventListener('friends-changed', reload)
  }, [])

  useEffect(() => {
    getFriends()
      .then(setLists)
      .catch((err) => setError(err.message))
  }, [version])

  // search while typing, a little after the last key
  useEffect(() => {
    if (!query.trim()) {
      setResults(null)
      return
    }
    let ignore = false
    const timer = setTimeout(() => {
      searchUsers(query)
        .then((r) => !ignore && setResults(r))
        .catch((err) => !ignore && setError(err.message))
    }, 250)
    return () => {
      ignore = true
      clearTimeout(timer)
    }
  }, [query, version])

  function onAction(action) {
    setBusy(true)
    setError('')
    action()
      .catch((err) => setError(err.message))
      .finally(() => setBusy(false))
  }

  return (
    <div className="sc-page">
      <SocialHeader />
      <main className="sc-main">
        <h1 className="sc-h1">Arkadaşlar</h1>

        <section className="sc-paper">
          <label className="sc-search">
            <span>Kişi ara</span>
            <input
              type="search"
              placeholder="İsim ya da kullanıcı adı"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          {results && results.length === 0 && <p className="sc-hint">Kimse bulunamadı.</p>}
          {results && results.length > 0 && (
            <ul className="sc-people">
              {results.map((u) => (
                <PersonRow key={u.id} user={u} onAction={onAction} busy={busy} />
              ))}
            </ul>
          )}
        </section>

        {error && <p className="sc-error">{error}</p>}
        {!lists && !error && <p className="sc-hint">Yükleniyor…</p>}

        {lists && lists.incoming.length > 0 && (
          <section className="sc-paper">
            <h2 className="sc-h2">Gelen istekler</h2>
            <ul className="sc-people">
              {lists.incoming.map((u) => (
                <PersonRow key={u.id} user={u} onAction={onAction} busy={busy} />
              ))}
            </ul>
          </section>
        )}

        {lists && (
          <section className="sc-paper">
            <h2 className="sc-h2">Arkadaşların</h2>
            {lists.friends.length === 0 ? (
              <p className="sc-hint">Henüz arkadaşın yok. Yukarıdan birini arayıp ekleyebilirsin.</p>
            ) : (
              <ul className="sc-people">
                {lists.friends.map((u) => (
                  <PersonRow key={u.id} user={u} onAction={onAction} busy={busy} />
                ))}
              </ul>
            )}
          </section>
        )}

        {lists && lists.outgoing.length > 0 && (
          <section className="sc-paper">
            <h2 className="sc-h2">Gönderdiğin istekler</h2>
            <ul className="sc-people">
              {lists.outgoing.map((u) => (
                <PersonRow key={u.id} user={u} onAction={onAction} busy={busy} />
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  )
}

export default Friends

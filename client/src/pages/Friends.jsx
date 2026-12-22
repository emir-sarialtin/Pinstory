import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/layout/Navbar.jsx'
import PersonCard from '../components/friends/PersonCard.jsx'
import {
  acceptFriendRequest,
  getFriends,
  removeFriend,
  searchUsers,
  sendFriendRequest,
} from '../services/socialApi.js'
import '../components/friends/friendsPage.css'

// the buttons under one person, depending on how we are related
function RelationButtons({ user, busy, asking, onAsk, onAction }) {
  if (user.relation === 'friends') {
    // removing a friend asks once more, right under the photo
    if (asking) {
      return (
        <>
          <span className="fp-hint">Arkadaşlıktan çıkarılsın mı?</span>
          <button type="button" className="fp-quiet" autoFocus disabled={busy} onClick={() => onAsk(null)}>
            Vazgeç
          </button>
          <button
            type="button"
            className="fp-quiet is-danger"
            disabled={busy}
            onClick={() => onAction(() => removeFriend(user.id))}
          >
            Evet, çıkar
          </button>
        </>
      )
    }
    return (
      <>
        <Link className="fp-button" to={'/u/' + user.id}>
          Haritasını aç
        </Link>
        <button type="button" className="fp-quiet" onClick={() => onAsk(user.id)}>
          Çıkar
        </button>
      </>
    )
  }
  if (user.relation === 'received') {
    return (
      <>
        <button
          type="button"
          className="fp-button is-full"
          disabled={busy}
          onClick={() => onAction(() => acceptFriendRequest(user.id))}
        >
          Kabul et
        </button>
        <button type="button" className="fp-quiet" disabled={busy} onClick={() => onAction(() => removeFriend(user.id))}>
          Reddet
        </button>
      </>
    )
  }
  if (user.relation === 'sent') {
    return (
      <>
        <span className="fp-hint">İstek gönderildi</span>
        <button type="button" className="fp-quiet" disabled={busy} onClick={() => onAction(() => removeFriend(user.id))}>
          Geri al
        </button>
      </>
    )
  }
  return (
    <button
      type="button"
      className="fp-button is-full"
      disabled={busy}
      onClick={() => onAction(() => sendFriendRequest(user.id))}
    >
      Arkadaş ekle
    </button>
  )
}

// a title and the people under it, pinned next to each other
function People({ title, users, note, children, ...buttons }) {
  return (
    <section>
      <h2 className="fp-h2">
        {title}
        {users.length > 0 && <span className="fp-count">{users.length}</span>}
      </h2>
      {children}
      <ul className="fp-grid">
        {users.map((user) => (
          <PersonCard key={user.id} user={user} note={user.relation === 'received' ? note : null}>
            <RelationButtons user={user} {...buttons} asking={buttons.asking === user.id} />
          </PersonCard>
        ))}
      </ul>
    </section>
  )
}

// friends page: search people, answer requests, see friends.
// No follower counts on purpose: friendship is mutual and that is all.
function Friends() {
  const [lists, setLists] = useState(null)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState(null)
  const [busy, setBusy] = useState(false)
  const [asking, setAsking] = useState(null) // id of the friend we ask "are you sure" for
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
      .finally(() => {
        setBusy(false)
        setAsking(null)
      })
  }

  const buttons = { busy, asking, onAsk: setAsking, onAction }

  return (
    <div className="fp-page">
      <Navbar />
      <main className="fp-main">
        <header>
          <h1 className="fp-h1">Arkadaşlar</h1>
          <p className="fp-lead">Zihnine girebildiğin ve seninkine girebilen insanlar.</p>
        </header>

        <label className="fp-search">
          <span>Kişi ara</span>
          <input
            type="search"
            className="field"
            placeholder="İsim ya da kullanıcı adı"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>

        {error && (
          <p role="alert" className="fp-problem">
            {error}
          </p>
        )}

        {results && (
          <People title="Arama sonuçları" users={results} {...buttons}>
            {results.length === 0 && <p className="fp-empty">Bu isimle kimse bulunamadı.</p>}
          </People>
        )}

        {!lists && !error && <p className="fp-empty">Yükleniyor…</p>}

        {/* requests come first, somebody is waiting for an answer */}
        {lists && lists.incoming.length > 0 && (
          <People title="Gelen istekler" users={lists.incoming} note="Arkadaş olalım mı?" {...buttons} />
        )}

        {lists && (
          <People title="Arkadaşların" users={lists.friends} {...buttons}>
            {lists.friends.length === 0 && (
              <p className="fp-empty">Henüz arkadaşın yok. Yukarıdan birini arayıp ekleyebilirsin.</p>
            )}
          </People>
        )}

        {lists && lists.outgoing.length > 0 && (
          <People title="Gönderdiğin istekler" users={lists.outgoing} {...buttons} />
        )}
      </main>
    </div>
  )
}

export default Friends

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { acceptFriendRequest, searchUsers, sendFriendRequest } from '../../services/socialApi.js'
import PersonRow from './PersonRow.jsx'

// what can be done with this person
function PersonAction({ user, busy, onAdd, onAccept }) {
  if (user.relation === 'friends') {
    return (
      <Link className="fr-button" to={'/u/' + user.id}>
        Haritasına git
      </Link>
    )
  }
  if (user.relation === 'sent') return <span className="text-sm text-muted">İstek gönderildi</span>
  const received = user.relation === 'received'
  return (
    <button type="button" className="fr-button" disabled={busy} onClick={received ? onAccept : onAdd}>
      {received ? 'Kabul et' : 'Arkadaş ekle'}
    </button>
  )
}

// the panel under the magnifier
function FriendSearch() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const text = query.trim()

  // search while typing, a little after the last key
  useEffect(() => {
    setError('')
    if (!text) {
      setResults(null)
      return
    }
    let ignore = false
    const timer = setTimeout(() => {
      searchUsers(text)
        .then((users) => !ignore && setResults(users))
        .catch((err) => !ignore && setError(err.message))
    }, 250)
    return () => {
      ignore = true
      clearTimeout(timer)
    }
  }, [text])

  function change(user, action, relation) {
    setBusy(true)
    setError('')
    action(user.id)
      .then(() => setResults((list) => list?.map((u) => (u.id === user.id ? { ...u, relation } : u))))
      .catch((err) => setError(err.message))
      .finally(() => setBusy(false))
  }

  return (
    <section className="fr-panel" aria-label="Arkadaş ara">
      <label className="grid gap-1 font-semibold">
        Arkadaş ara
        <input
          type="search"
          className="field font-normal"
          placeholder="İsim ya da kullanıcı adı"
          maxLength={40}
          autoComplete="off"
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      {error && (
        <p role="alert" className="pt-3 text-sm font-medium text-pin">
          {error}
        </p>
      )}
      <div aria-live="polite">{results?.length === 0 && <p className="pt-3 text-muted">Bu isimde kimse yok.</p>}</div>
      {results?.length > 0 && (
        <ul className="fr-list">
          {results.map((user) => (
            <PersonRow key={user.id} user={user}>
              <PersonAction
                user={user}
                busy={busy}
                onAdd={() => change(user, sendFriendRequest, 'sent')}
                onAccept={() => change(user, acceptFriendRequest, 'friends')}
              />
            </PersonRow>
          ))}
        </ul>
      )}
    </section>
  )
}

export default FriendSearch

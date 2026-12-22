import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/layout/Navbar.jsx'
import { deleteUser, getAdminStats, getAdminUsers } from '../services/admin.js'
import '../components/admin/admin.css'

// "Işıl", "ışıl" and "isil" should all find the same person
function plain(text) {
  return text
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function joinDate(isoDate) {
  return new Date(isoDate).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' })
}

function Stat({ value, label }) {
  return (
    <li className="ad-stat">
      <b className="ad-number">{value}</b>
      <span className="ad-label">{label}</span>
    </li>
  )
}

// one account. an admin can not be deleted, a user is asked about once more
function UserRow({ user, asking, busy, onAsk, onDelete }) {
  return (
    <li className="ad-user">
      <div className="ad-who">
        <span className="ad-photo" aria-hidden="true">
          {user.avatarUrl ? <img src={user.avatarUrl} alt="" /> : user.name.slice(0, 1).toLocaleUpperCase('tr')}
        </span>
        <div className="min-w-0">
          <p className="ad-name">
            {user.name} <span className="ad-mail">@{user.username}</span>
          </p>
          <p className="ad-mail">{user.email}</p>
        </div>
      </div>
      <span className="ad-cell">{joinDate(user.createdAt)}</span>
      <span className="ad-cell">{user.memoryCount} anı</span>
      <div className={'ad-action' + (asking ? ' is-asking' : '')}>
        {user.role === 'admin' ? (
          <span className="ad-role">Yönetici</span>
        ) : asking ? (
          <>
            <span className="text-sm">Hesap ve tüm anıları silinsin mi?</span>
            <button type="button" className="ad-quiet" autoFocus disabled={busy} onClick={() => onAsk(null)}>
              Vazgeç
            </button>
            <button type="button" className="ad-quiet is-danger" disabled={busy} onClick={() => onDelete(user)}>
              Evet, sil
            </button>
          </>
        ) : (
          <button type="button" className="ad-quiet is-danger" onClick={() => onAsk(user.id)}>
            Hesabı sil
          </button>
        )}
      </div>
    </li>
  )
}

// admin page: a few numbers, all accounts with a search, and deleting an account.
// the admin never sees what is inside a memory, only how many there are
function Admin() {
  const [stats, setStats] = useState(null)
  const [users, setUsers] = useState(null)
  const [query, setQuery] = useState('')
  const [asking, setAsking] = useState(null) // id of the user we ask "are you sure" for
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [forbidden, setForbidden] = useState(false)
  const [version, setVersion] = useState(0) // bump to load the numbers again

  useEffect(() => {
    Promise.all([getAdminStats(), getAdminUsers()])
      .then(([counts, list]) => {
        setStats(counts)
        setUsers(list)
      })
      .catch((err) => {
        // the server says 403 to everyone who is not an admin
        if (err.status === 403) setForbidden(true)
        else setError(err.message)
      })
  }, [version])

  function remove(user) {
    setBusy(true)
    setError('')
    deleteUser(user.id)
      .then(() => setVersion((v) => v + 1))
      .catch(() => setError(user.name + ' silinemedi. Tekrar dene.'))
      .finally(() => {
        setBusy(false)
        setAsking(null)
      })
  }

  if (forbidden) {
    return (
      <div className="ad-page">
        <Navbar />
        <main className="ad-main">
          <h1 className="ad-h1">Bu sayfa sadece yöneticilere açık</h1>
          <p className="ad-lead">Hesabının yönetici yetkisi yok.</p>
          <Link to="/" className="ad-link">
            Haritana dön
          </Link>
        </main>
      </div>
    )
  }

  const text = plain(query.trim().replace(/^@+/, ''))
  const found = users?.filter((u) => plain(u.name + ' ' + u.username + ' ' + u.email).includes(text))

  return (
    <div className="ad-page">
      <Navbar />
      <main className="ad-main">
        <header>
          <h1 className="ad-h1">Yönetim</h1>
          <p className="ad-lead">
            Hesaplar ve sayılar. Anıların içi burada görünmez, sadece kaç tane olduğu görünür.
          </p>
        </header>

        {error && (
          <p role="alert" className="ad-problem">
            {error}
          </p>
        )}
        {!users && !error && <p className="ad-lead">Yükleniyor…</p>}

        {stats && (
          <ul className="ad-stats">
            <Stat value={stats.userCount} label="kullanıcı" />
            <Stat value={stats.newUserCount} label="bu hafta katılan" />
            <Stat value={stats.memoryCount} label="anı" />
            <Stat value={stats.friendshipCount} label="arkadaşlık" />
          </ul>
        )}

        {users && (
          <>
            <div className="ad-tools">
              <label className="ad-search">
                <span>Kullanıcı ara</span>
                <input
                  type="search"
                  className="field"
                  placeholder="İsim, kullanıcı adı ya da e-posta"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              <p className="ad-found" role="status">
                {text ? users.length + ' hesaptan ' + found.length + ' tanesi' : users.length + ' hesap'}
              </p>
            </div>

            <ul className="ad-list">
              {found.map((user) => (
                <UserRow
                  key={user.id}
                  user={user}
                  asking={asking === user.id}
                  busy={busy}
                  onAsk={setAsking}
                  onDelete={remove}
                />
              ))}
              {found.length === 0 && <li className="ad-empty">Bu aramaya uyan hesap yok.</li>}
            </ul>
          </>
        )}
      </main>
    </div>
  )
}

export default Admin

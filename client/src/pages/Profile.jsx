import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import SocialHeader from '../components/social/SocialHeader.jsx'
import Avatar from '../components/social/Avatar.jsx'
import SocialMemoryCard from '../components/social/SocialMemoryCard.jsx'
import { PRIVACY_OPTIONS, formatDate } from '../components/social/privacy.js'
import {
  answerSharedRequest,
  profileData,
  updateMemoryPrivacy,
  updateMyProfile,
} from '../services/socialApi.js'
import '../components/social/social.css'

const TABS = [
  { key: 'privacy', label: 'Gizlilik' },
  { key: 'shared', label: 'Ortak anılar' },
  { key: 'was-there', label: 'Orada olduklarım' },
]

function ProfileForm({ profile, onSaved }) {
  const [form, setForm] = useState({ name: profile.name, bio: profile.bio || '', file: null })
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState('')

  function submit(e) {
    e.preventDefault()
    setError('')
    updateMyProfile(form)
      .then(() => {
        setEditing(false)
        onSaved()
      })
      .catch((err) => setError(err.message))
  }

  if (!editing) {
    return (
      <section className="sc-paper sc-profile">
        <Avatar user={profile} size={84} />
        <div className="sc-profile-text">
          <h1 className="sc-h1">{profile.name}</h1>
          <p className="sc-meta">@{profile.username}</p>
          <p>{profile.bio || <span className="sc-hint">Henüz biyografi yok.</span>}</p>
        </div>
        <div className="sc-profile-actions">
          <button className="sc-button" onClick={() => setEditing(true)}>
            Profili düzenle
          </button>
          <Link className="sc-link" to={'/u/' + profile.id}>
            Haritamı aç
          </Link>
          {profile.role === 'admin' && (
            <Link className="sc-link" to="/admin">
              Yönetim
            </Link>
          )}
          <button
            className="sc-link"
            onClick={() => {
              localStorage.removeItem('token')
              window.location.replace('/')
            }}
          >
            Çıkış yap
          </button>
        </div>
      </section>
    )
  }

  return (
    <form className="sc-paper sc-form" onSubmit={submit}>
      <h2 className="sc-h2">Profili düzenle</h2>
      <label>
        İsim
        <input
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
          maxLength={40}
        />
      </label>
      <label>
        Biyografi
        <textarea
          value={form.bio}
          onChange={(e) => setForm({ ...form, bio: e.target.value })}
          rows={3}
          maxLength={200}
        />
      </label>
      <label>
        Profil fotoğrafı (en fazla 5 MB)
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => setForm({ ...form, file: e.target.files[0] })}
        />
      </label>
      {error && <p className="sc-error">{error}</p>}
      <div className="sc-row">
        <button className="sc-button">Kaydet</button>
        <button type="button" className="sc-link" onClick={() => setEditing(false)}>
          Vazgeç
        </button>
      </div>
    </form>
  )
}

function PrivacyTab({ profile, memories, onChange }) {
  const [error, setError] = useState('')

  function run(action) {
    setError('')
    action()
      .then(onChange)
      .catch((err) => setError(err.message))
  }

  return (
    <>
      <section className="sc-paper">
        <h2 className="sc-h2">Haritamı kimler görebilir?</h2>
        <select
          className="sc-select"
          value={profile.mapPrivacy}
          onChange={(e) => run(() => updateMyProfile({ mapPrivacy: e.target.value }))}
        >
          {PRIVACY_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <p className="sc-hint">
          Harita kapalıysa tek tek açık olan anılar da görünmez. Bu ayar ortak anılar için de geçerlidir.
        </p>
      </section>

      <section className="sc-paper">
        <h2 className="sc-h2">Anılarım</h2>
        <ul className="sc-privacy-list">
          {memories.map((m) => (
            <li key={m.id}>
              <div>
                <p className="sc-person-name">{m.title}</p>
                <p className="sc-meta">{formatDate(m.date)}</p>
              </div>
              <select
                value={m.privacy}
                onChange={(e) => run(() => updateMemoryPrivacy(m.id, { privacy: e.target.value }))}
                aria-label={m.title + ' gizliliği'}
              >
                {PRIVACY_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              {m.photoUrl ? (
                <label className="sc-check">
                  <input
                    type="checkbox"
                    checked={m.photoHidden}
                    onChange={(e) => run(() => updateMemoryPrivacy(m.id, { photoHidden: e.target.checked }))}
                  />
                  Fotoğrafı gizle
                </label>
              ) : (
                <span className="sc-hint sc-check">Fotoğraf yok</span>
              )}
            </li>
          ))}
        </ul>
        {error && <p className="sc-error">{error}</p>}
      </section>
    </>
  )
}

function SharedTab({ requests, shared, viewerId, onChange }) {
  const [error, setError] = useState('')

  function answer(id, approve) {
    setError('')
    answerSharedRequest(id, approve)
      .then(onChange)
      .catch((err) => setError(err.message))
  }

  return (
    <>
      {requests.length > 0 && (
        <section className="sc-paper">
          <h2 className="sc-h2">Bekleyen istekler</h2>
          <ul className="sc-people">
            {requests.map((r) => (
              <li key={r.id} className="sc-person">
                <Avatar user={r.requester} />
                <div className="sc-person-text">
                  <span>
                    <b>{r.requester.name}</b> “{r.memory.title}” anısında seninle olduğunu söylüyor.
                  </span>
                  <span className="sc-meta">
                    Onaylarsan anı iki haritada da görünür, ikiniz de kendi notunuzu eklersiniz.
                  </span>
                </div>
                <div className="sc-person-actions">
                  <button className="sc-button" onClick={() => answer(r.id, true)}>
                    Onayla
                  </button>
                  <button className="sc-link" onClick={() => answer(r.id, false)}>
                    Reddet
                  </button>
                </div>
              </li>
            ))}
          </ul>
          {error && <p className="sc-error">{error}</p>}
        </section>
      )}

      {shared.length === 0 ? (
        <p className="sc-hint sc-empty">
          Henüz ortak anın yok. Bir arkadaşının haritasında “Ortak anı yap” diyerek başlayabilirsin.
        </p>
      ) : (
        <div className="sc-grid">
          {shared.map((m) => (
            <SocialMemoryCard key={m.id} memory={m} viewerId={viewerId} onChange={onChange} />
          ))}
        </div>
      )}
    </>
  )
}

function WasThereTab({ memories, viewerId, onChange }) {
  return (
    <>
      <p className="sc-hint sc-empty">🔒 Bu listeyi sadece sen görürsün.</p>
      {memories.length === 0 ? (
        <p className="sc-hint sc-empty">
          Arkadaşlarının anılarında “Ben de oradaydım” dediklerin burada toplanır.
        </p>
      ) : (
        <div className="sc-grid">
          {memories.map((m) => (
            <SocialMemoryCard key={m.id} memory={m} viewerId={viewerId} onChange={onChange} />
          ))}
        </div>
      )}
    </>
  )
}

// own profile: photo + bio, privacy controls, shared memories and the private "was there" list
function Profile() {
  const [tab, setTab] = useState('privacy')
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  const reload = useCallback(() => setVersion((v) => v + 1), [])

  useEffect(() => {
    let ignore = false
    setError('')
    profileData()
      .then((result) => {
        if (!ignore) setData(result)
      })
      .catch((err) => !ignore && setError(err.message))
    return () => {
      ignore = true
    }
  }, [version])

  const viewerId = data?.profile.id

  return (
    <div className="sc-page">
      <SocialHeader onUserChange={reload} />
      <main className="sc-main">
        {error && <p className="sc-error">{error}</p>}
        {!data && !error && <p className="sc-hint">Yükleniyor…</p>}

        {data && (
          <>
            <ProfileForm key={data.profile.id + '-' + version} profile={data.profile} onSaved={reload} />

            <div className="sc-tabs" role="tablist">
              {TABS.map((t) => (
                <button
                  key={t.key}
                  role="tab"
                  aria-selected={tab === t.key}
                  className={tab === t.key ? 'is-active' : ''}
                  onClick={() => setTab(t.key)}
                >
                  {t.label}
                  {t.key === 'shared' && data.requests.length > 0 && (
                    <span className="sc-badge">{data.requests.length}</span>
                  )}
                </button>
              ))}
            </div>

            {tab === 'privacy' && (
              <PrivacyTab profile={data.profile} memories={data.memories} onChange={reload} />
            )}
            {tab === 'shared' && (
              <SharedTab
                requests={data.requests}
                shared={data.shared}
                viewerId={viewerId}
                onChange={reload}
              />
            )}
            {tab === 'was-there' && (
              <WasThereTab memories={data.wasThere} viewerId={viewerId} onChange={reload} />
            )}
          </>
        )}
      </main>
    </div>
  )
}

export default Profile

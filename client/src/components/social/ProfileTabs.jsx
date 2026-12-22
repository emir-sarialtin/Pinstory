import { useState } from 'react'
import Avatar from './Avatar.jsx'
import SocialMemoryCard from './SocialMemoryCard.jsx'
import { PRIVACY_OPTIONS, formatDate } from './privacy.js'
import { answerSharedRequest, updateMemoryPrivacy } from '../../services/socialApi.js'
import './social.css'

const TABS = [
  { key: 'privacy', label: 'Anı gizliliği' },
  { key: 'shared', label: 'Ortak anılar' },
  { key: 'was-there', label: 'Orada olduklarım' },
]

function PrivacyTab({ memories, onChange }) {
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
        <h2 className="sc-h2">Anılarımı kimler görebilir?</h2>
        {memories.length === 0 && <p className="sc-hint">Henüz anın yok.</p>}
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

// the lower part of the own profile: privacy of each memory, shared memories and the private "was there" list.
// data: what profileData() gives, onChange: load it again
function ProfileTabs({ data, onChange }) {
  const [tab, setTab] = useState('privacy')
  const viewerId = data.profile.id

  return (
    <div className="sc-page pf-tabs">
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

      {tab === 'privacy' && <PrivacyTab memories={data.memories} onChange={onChange} />}
      {tab === 'shared' && (
        <SharedTab requests={data.requests} shared={data.shared} viewerId={viewerId} onChange={onChange} />
      )}
      {tab === 'was-there' && <WasThereTab memories={data.wasThere} viewerId={viewerId} onChange={onChange} />}
    </div>
  )
}

export default ProfileTabs

import { Tack } from '../layout/Logo.jsx'

// the top of a profile: pinned polaroid, handwritten name and bio. on a computer this is the left column.
// onPhoto: the polaroid becomes a button (own profile). a private profile of a stranger has no bio
function ProfileCard({ profile, onPhoto }) {
  const photo = profile.avatarUrl ? (
    <img src={profile.avatarUrl} alt={onPhoto ? '' : profile.name + ' profil fotoğrafı'} />
  ) : (
    <span className="pf-letter" aria-hidden="true">
      {profile.name.slice(0, 1).toLocaleUpperCase('tr')}
    </span>
  )

  return (
    <section className="pf-card">
      <div className="pf-polaroid-holder">
        <Tack className="pf-tack" />
        {onPhoto ? (
          <button type="button" className="pf-polaroid is-button" onClick={onPhoto}>
            <span className="pf-photo">{photo}</span>
            <span className="pf-photo-change">{profile.avatarUrl ? 'Fotoğrafı değiştir' : 'Fotoğraf ekle'}</span>
          </button>
        ) : (
          <div className="pf-polaroid">
            <span className="pf-photo">{photo}</span>
          </div>
        )}
      </div>

      <h1 className="pf-name">{profile.name}</h1>
      <p className="pf-username">@{profile.username}</p>
      {profile.bio && <p className="pf-bio">{profile.bio}</p>}
      {!profile.bio && onPhoto && <p className="pf-bio is-empty">Henüz biyografin yok. Ayarlardan ekleyebilirsin.</p>}

    </section>
  )
}

export default ProfileCard

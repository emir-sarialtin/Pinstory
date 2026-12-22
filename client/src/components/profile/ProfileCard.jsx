import { Tack } from '../layout/Logo.jsx'
import { emotionOf } from '../yearReview/emotions.js'

function Stat({ value, label, onClick }) {
  const inside = (
    <>
      <b className="pf-number">{value}</b>
      <span className="pf-number-label">{label}</span>
    </>
  )
  return onClick ? (
    <li>
      <button type="button" className="pf-stat is-button" onClick={onClick}>
        {inside}
      </button>
    </li>
  ) : (
    <li className="pf-stat">{inside}</li>
  )
}

// the top of a profile: pinned polaroid, handwritten name and bio, and the numbers.
// onPhoto: the polaroid becomes a button (own profile). onFriends: the friend count opens the list.
// a private profile of a stranger has no bio and no numbers
function ProfileCard({ profile, onPhoto, onFriends, children }) {
  const photo = profile.avatarUrl ? (
    <img src={profile.avatarUrl} alt={onPhoto ? '' : profile.name + ' profil fotoğrafı'} />
  ) : (
    <span className="pf-letter" aria-hidden="true">
      {profile.name.slice(0, 1).toLocaleUpperCase('tr')}
    </span>
  )
  const emotion = profile.topEmotion && emotionOf(profile.topEmotion)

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

      {!profile.locked && (
        <ul className="pf-stats">
          <Stat value={profile.memoryCount} label="anı" />
          <Stat value={profile.cityCount} label="şehir" />
          {emotion && <Stat value={emotion.label} label="en çok hissedilen" />}
          <Stat value={profile.friendCount} label="arkadaş" onClick={onFriends} />
        </ul>
      )}
      {children}
    </section>
  )
}

export default ProfileCard

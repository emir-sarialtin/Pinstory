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

// the most felt emotion as text. two tied emotions are both written, with three or more nobody wins
function topEmotionText(keys) {
  if (keys.length > 2) return 'Karmakarışık'
  return keys.map((key) => emotionOf(key).label).join(' ve ')
}

// the numbers of a profile. onFriends: the friend count opens the list (own profile)
function ProfileStats({ profile, onFriends }) {
  const emotion = topEmotionText(profile.topEmotions || [])

  return (
    <ul className="pf-stats">
      <Stat value={profile.memoryCount} label="anı" />
      <Stat value={profile.cityCount} label="şehir" />
      {emotion && <Stat value={emotion} label="en çok hissedilen" />}
      <Stat value={profile.friendCount} label="arkadaş" onClick={onFriends} />
    </ul>
  )
}

export default ProfileStats

import { Link } from 'react-router-dom'
import '../capsule/capsule.css'

// the small film reel next to the "Kapsüller" envelope on the home screen, it opens the year review
function ReelButton() {
  return (
    <Link to="/year-review" className="cp-button">
      <span className="cp-button-envelope">
        <svg viewBox="0 0 60 40" aria-hidden="true">
          {/* the piece of film that hangs out of the reel */}
          <path d="M33 34h24a2 2 0 0 1 2 2v2H40z" fill="#20323a" />
          <path d="M44 36h2M49 36h2M54 36h2" stroke="#f1ead6" strokeWidth="1.4" />
          <circle cx="24" cy="20" r="19" fill="#20323a" />
          <circle cx="24" cy="20" r="16.5" fill="#fbf3df" stroke="#b79c62" strokeWidth="1.5" />
          {[0, 72, 144, 216, 288].map((turn) => (
            <circle key={turn} cx="24" cy="9.5" r="4.6" fill="#20323a" transform={`rotate(${turn} 24 20)`} />
          ))}
          <circle cx="24" cy="20" r="2.6" fill="#c2352b" />
        </svg>
      </span>
      <span className="cp-button-name">Yıl özeti</span>
    </Link>
  )
}

export default ReelButton

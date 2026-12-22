import { isReady } from './capsuleText.js'
import './capsule.css'

// the envelope at the bottom of the home screen, all closed capsules are behind it.
// capsules: soonest first, so the first one tells if something can be opened
function CapsuleButton({ capsules, onClick }) {
  const ready = isReady(capsules[0])

  return (
    <button type="button" className={'cp-button' + (ready ? ' is-ready' : '')} onClick={onClick}>
      {ready && <span className="cp-button-note">Açılmaya hazır kapsülün var</span>}
      <span className="cp-button-envelope">
        <svg viewBox="0 0 60 40" aria-hidden="true">
          <rect x=".75" y=".75" width="58.5" height="38.5" rx="2" fill="#fbf3df" stroke="#b79c62" strokeWidth="1.5" />
          <path d="M1 39 25 19M59 39 35 19" stroke="#cdb67f" strokeWidth="1.2" />
          <path d="M1 1h58L33 23q-3 2.4-6 0z" fill="#f3e6c6" stroke="#b79c62" strokeWidth="1.2" />
          <circle cx="30" cy="23" r="7.5" fill="#a92c23" />
          <circle cx="30" cy="23" r="5" fill="#c2352b" />
        </svg>
        {capsules.length > 1 && <span className="cp-button-count">{capsules.length}</span>}
      </span>
      <span className="cp-button-name">Kapsüller</span>
    </button>
  )
}

export default CapsuleButton

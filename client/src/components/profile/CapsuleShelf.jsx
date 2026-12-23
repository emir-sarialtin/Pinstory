import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import CapsuleShape from '../capsule/CapsuleShape.jsx'
import { CAPSULE_MAX, capsuleFriend, capsuleKind, countdown, isReady } from '../capsule/capsuleText.js'
import { formatDay } from '../memory/memoryUtils.js'
import '../capsule/capsule.css'

function Arrow({ step, onStep }) {
  return (
    <button
      type="button"
      className="pf-shelf-arrow"
      onClick={() => onStep(step)}
      aria-label={step < 0 ? 'Önceki kapsül' : 'Sonraki kapsül'}
    >
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d={step < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
      </svg>
    </button>
  )
}

// the time capsules on the profile: one capsule at a time, the arrows go to the next one.
// capsules: the closed ones, soonest first. onOpen(capsule): the one on the shelf was clicked.
// the button under it seals a new capsule, the same form as "Anı ekle" opens as a capsule
function CapsuleShelf({ capsules, onOpen }) {
  const [index, setIndex] = useState(0)
  const [from, setFrom] = useState(1) // which side the next capsule slides in from
  const location = useLocation()
  const count = capsules.length
  const capsule = capsules[Math.min(index, count - 1)] // the last one may just have been opened or deleted
  const full = count >= CAPSULE_MAX

  function step(by) {
    setFrom(by)
    setIndex((Math.min(index, count - 1) + by + count) % count)
  }

  return (
    <section
      className={'pf-capsule' + (count === 0 ? ' is-empty' : isReady(capsule) ? ' is-ready' : '')}
      aria-label="Zaman kapsülleri"
    >
      <div className="pf-shelf">
        {count > 1 && <Arrow step={-1} onStep={step} />}
        {capsule ? (
          <button
            key={capsule.id}
            type="button"
            className={'pf-capsule-button ' + (from < 0 ? 'pf-from-left' : 'pf-from-right')}
            onClick={() => onOpen(capsule)}
          >
            <CapsuleShape kind={capsuleKind(capsule)} className="pf-capsule-svg" />
            <span className="sr-only">Kapsülü aç: </span>
            <span className="pf-capsule-text">{countdown(capsule)}</span>
          </button>
        ) : (
          <div className="pf-capsule-button">
            <CapsuleShape kind={0} className="pf-capsule-svg" />
            <span className="pf-capsule-text">Henüz kapsülün yok</span>
          </div>
        )}
        {count > 1 && <Arrow step={1} onStep={step} />}
      </div>

      {capsule && (
        <p className="pf-capsule-hint" aria-live="polite">
          {count > 1 && <>{Math.min(index, count - 1) + 1} / {count} · </>}
          Açılış: {formatDay(capsule.opensOn, capsule.opensTime)}
          {capsuleFriend(capsule) && ' · ' + capsuleFriend(capsule)}
        </p>
      )}

      {full ? (
        <p className="pf-capsule-hint">En fazla {CAPSULE_MAX} kapalı kapsülün olabilir.</p>
      ) : (
        <Link to="/add" state={{ behind: location, capsule: true }} className="btn btn-card btn-line pf-capsule-new">
          {count === 0 ? 'İlk kapsülünü mühürle' : 'Yeni kapsül mühürle'}
        </Link>
      )}
      <p className="pf-capsule-hint pf-capsule-rule">
        Mühürlenen kapsül açılış zamanına kadar açılmaz ve değiştirilemez. Zamanı gelince dünyana düşer.
      </p>
    </section>
  )
}

export default CapsuleShelf

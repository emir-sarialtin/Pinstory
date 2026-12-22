// one half of the wax seal is drawn twice (left + right), so it can break in the middle
function SealHalf({ side }) {
  return (
    <svg className={'cp-seal-half cp-seal-' + side} viewBox="0 0 80 80" aria-hidden="true">
      <path
        d="M40 4c9-2 13 5 20 8s14 6 14 15-1 11 2 18-3 14-10 18-12 12-22 12-15-1-22-6-14-9-16-17 2-12 1-20 4-14 11-18 13-8 22-10z"
        fill="#a92c23"
      />
      <circle cx="40" cy="40" r="24" fill="#c2352b" />
      <circle cx="40" cy="40" r="24" fill="none" stroke="#8f231c" strokeWidth="2.5" />
      {/* a map pin pressed into the wax */}
      <path d="M40 26a10 10 0 0 1 10 10c0 7-10 18-10 18S30 43 30 36a10 10 0 0 1 10-10z" fill="#8f231c" />
      <circle cx="40" cy="36" r="4" fill="#c2352b" />
      <path d="M20 26q7-11 19-12" fill="none" stroke="#ec8a7c" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

// the big envelope in the capsule window. state: closed | ready | opening
// onOpened runs when the letter is out
function Envelope({ state, fresh, onOpened }) {
  return (
    <div className={'cp-envelope is-' + state + (fresh ? ' is-fresh' : '')} aria-hidden="true">
      <div className="cp-back" />
      <div className="cp-letter" onAnimationEnd={onOpened}>
        <span />
        <span />
        <span />
      </div>
      <svg className="cp-front" viewBox="0 0 300 200" preserveAspectRatio="none">
        <path d="M0 0 150 112 0 200z" fill="#f3e8cd" />
        <path d="M300 0 150 112 300 200z" fill="#f3e8cd" />
        <path d="M0 200 132 98q18-13 36 0l132 102z" fill="#fbf3df" stroke="#d9c79c" strokeWidth="1.2" />
      </svg>
      <div className="cp-flap">
        <svg viewBox="0 0 300 124" preserveAspectRatio="none">
          <path d="M0 0h300L166 116q-16 13-32 0z" fill="#f7edd4" stroke="#d3bf90" strokeWidth="1.2" />
        </svg>
      </div>
      <div className="cp-seal">
        <SealHalf side="left" />
        <SealHalf side="right" />
      </div>
    </div>
  )
}

export default Envelope

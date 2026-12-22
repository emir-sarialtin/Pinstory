import { useEffect, useRef, useState } from 'react'
import { viewTitle } from './sharedUtils.js'
import './shared.css'

// a shared memory with two sides. a red thread with a pin stands next to the card:
// pull it across and the other side comes out from under it, let go and it snaps to the nearer side.
// the names above the card and the arrow keys on the pin do the same.
// views: the two sides, side: the one that is shown (0 or 1), renderSide(view, index): one paper
function TwoViews({ views, side, onSide, me, renderSide }) {
  const stage = useRef()
  const moved = useRef(false)
  const [pull, setPull] = useState(null) // 0..1 while the thread is being pulled, 1 = all of the first side
  // the card opens with the thread in the middle for a moment, so both sides are seen once
  const [intro, setIntro] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    const timer = setTimeout(() => setIntro(false), 900)
    return () => clearTimeout(timer)
  }, [])

  const shown = pull ?? (intro ? 0.5 : side === 0 ? 1 : 0)

  function place(e) {
    const box = stage.current.getBoundingClientRect()
    return Math.min(1, Math.max(0, (e.clientX - box.left) / box.width))
  }
  function down(e) {
    setIntro(false)
    e.currentTarget.setPointerCapture(e.pointerId)
    moved.current = false
    setPull(shown)
  }
  function move(e) {
    if (pull == null) return
    moved.current = true
    setPull(place(e))
  }
  function up() {
    if (pull == null) return
    // a click without pulling just turns the card over
    if (!moved.current) onSide(side === 0 ? 1 : 0)
    else onSide(pull > 0.5 ? 0 : 1)
    setPull(null)
  }
  function key(e) {
    if (e.key === 'ArrowLeft') onSide(1)
    else if (e.key === 'ArrowRight') onSide(0)
    else if (e.key === 'Enter' || e.key === ' ') onSide(side === 0 ? 1 : 0)
    else return
    e.preventDefault()
  }

  return (
    <div className={'sh-two' + (pull == null ? '' : ' is-pulling')} style={{ '--shown': shown }}>
      <div className="sh-names" role="tablist" aria-label="Kimin gözünden">
        {views.map((view, i) => (
          <button
            key={view.userId}
            type="button"
            role="tab"
            aria-selected={side === i}
            className="sh-name"
            onClick={() => onSide(i)}
          >
            {viewTitle(view, me)}
          </button>
        ))}
      </div>

      <div ref={stage} className="sh-stage">
        {views.map((view, i) => (
          // the hidden side can not be clicked or reached with the keyboard
          <div key={view.userId} className={'sh-side sh-side-' + i} inert={pull == null && !intro && side !== i}>
            {renderSide(view, i)}
          </div>
        ))}
        <div className="sh-thread" aria-hidden="true" />
        <button
          type="button"
          className="sh-pin"
          role="slider"
          aria-label="İpliği çekerek diğer gözden bak"
          aria-valuemin={0}
          aria-valuemax={1}
          aria-valuenow={side}
          aria-valuetext={viewTitle(views[side], me)}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={() => setPull(null)}
          onKeyDown={key}
        />
      </div>
    </div>
  )
}

export default TwoViews

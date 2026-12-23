import { useEffect, useRef, useState } from 'react'
import { firstName } from '../visit/turkish.js'
import { viewTitle } from './sharedUtils.js'
import './shared.css'

// a shared memory with more than one side. a red thread with a pin stands next to the card:
// pull it across and the next person's side comes out from under it, let go and it snaps to the nearer edge.
// with more than two people every pull brings the next one, after the last one comes the first again.
// the names above the card and the arrow keys on the pin do the same.
// views: the sides, side: the one that is shown, renderSide(view, index): one paper
function ViewThread({ views, side, onSide, me, renderSide }) {
  const stage = useRef()
  const moved = useRef(false)
  const count = views.length
  // two papers lie on top of each other: the left one is seen when the thread rests on the right (edge 0),
  // the right one when it rests on the left (edge 1). the paper that is not seen waits with the next side
  const [edge, setEdge] = useState(side % 2)
  const [papers, setPapers] = useState(() => {
    const next = (side + 1) % count
    return side % 2 ? [next, side] : [side, next]
  })
  const [pull, setPull] = useState(null) // 0..1 while the thread is being pulled, 1 = all of the left paper
  // the card opens with the thread in the middle for a moment, so two sides are seen once
  const [intro, setIntro] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    const timer = setTimeout(() => setIntro(false), 900)
    return () => clearTimeout(timer)
  }, [])

  const rest = edge === 0 ? 1 : 0
  const shown = pull ?? (intro ? 0.5 : rest)
  const next = (side + 1) % count

  // puts this side on the paper that is not seen
  function wait(index) {
    setPapers((old) => (edge === 0 ? [old[0], index] : [index, old[1]]))
  }
  // the thread goes to the other edge and shows that side
  function go(index) {
    setIntro(false)
    if (index === side) return
    wait(index)
    setEdge(1 - edge)
    onSide(index)
  }

  function place(e) {
    const box = stage.current.getBoundingClientRect()
    return Math.min(1, Math.max(0, (e.clientX - box.left) / box.width))
  }
  function down(e) {
    setIntro(false)
    e.currentTarget.setPointerCapture(e.pointerId)
    moved.current = false
    wait(next)
    setPull(shown)
  }
  function move(e) {
    if (pull == null) return
    moved.current = true
    setPull(place(e))
  }
  function up() {
    if (pull == null) return
    // a click without pulling just brings the next side. a pull has to pass the middle
    if (!moved.current || Math.abs(pull - rest) > 0.5) go(next)
    setPull(null)
  }
  function key(e) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') go(next)
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') go((side + count - 1) % count)
    else return
    e.preventDefault()
  }

  return (
    <div className={'sh-two' + (pull == null ? '' : ' is-pulling')} style={{ '--shown': shown }}>
      <div className={'sh-names' + (count > 2 ? ' sh-many' : '')} role="tablist" aria-label="Kimin gözünden">
        {views.map((view, i) => (
          <button
            key={view.userId}
            type="button"
            role="tab"
            aria-selected={side === i}
            aria-label={viewTitle(view, me)}
            className="sh-name"
            onClick={() => go(i)}
          >
            {/* three names and more do not fit next to each other with "gözünden" */}
            {count > 2 ? (view.userId === me ? 'Sen' : firstName(view.name)) : viewTitle(view, me)}
          </button>
        ))}
      </div>

      <div ref={stage} className="sh-stage">
        {papers.map((index, paper) => (
          // the paper that is not seen can not be clicked or reached with the keyboard
          <div
            key={paper}
            className={'sh-side sh-side-' + paper}
            inert={pull == null && !intro && paper !== edge}
          >
            {renderSide(views[index], index)}
          </div>
        ))}
        <div className="sh-thread" aria-hidden="true" />
        <button
          type="button"
          className="sh-pin"
          role="slider"
          aria-label="İpliği çekerek sıradaki kişinin gözünden bak"
          aria-valuemin={1}
          aria-valuemax={count}
          aria-valuenow={side + 1}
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

export default ViewThread

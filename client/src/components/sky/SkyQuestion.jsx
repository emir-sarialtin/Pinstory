import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { restingGlobe } from '../globe/globeMath.js'
import { QUESTIONS, questionFor, visitQuestion } from './skyData.js'
import './sky.css'

// the handwritten question in the sky above the globe. one question for a visit, it does not change.
// the small "i" next to it opens a note with all the questions, as examples of what can be added.
// width, height: the same box as the globe. name: first name for the question
function SkyQuestion({ width, height, name }) {
  const [index] = useState(visitQuestion)
  const [open, setOpen] = useState(false)
  const box = useRef()
  const location = useLocation()
  const sky = restingGlobe(width, height)

  // Escape or a click somewhere else closes the note
  useEffect(() => {
    if (!open) return
    function onKey(e) {
      if (e.key === 'Escape') setOpen(false)
    }
    function onDown(e) {
      if (!box.current.contains(e.target)) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onDown, true)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onDown, true)
    }
  }, [open])

  // on a very low screen there is no room for a sentence
  if (sky.skyHeight <= 105) return null

  return (
    <div ref={box} className="sky-ask" style={{ top: sky.textY }}>
      <p className="sky-question">
        {questionFor(index, name)}{' '}
        <button
          type="button"
          className="sky-info"
          aria-label="Nasıl anılar ekleyebilirim?"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          i
        </button>
      </p>

      {open && (
        <div className="sky-examples">
          <p className="font-display text-xl">Ne ekleyebilirim?</p>
          <p className="text-muted">Bir yer, bir gün ya da bir his yeter. Şu sorulardan biri aklına bir anı getirebilir:</p>
          <ul>
            {QUESTIONS.map((q, i) => (
              <li key={q}>{questionFor(i, '')}</li>
            ))}
          </ul>
          <Link to="/add" state={{ behind: location }} className="btn btn-card btn-line" onClick={() => setOpen(false)}>
            Anı ekle
          </Link>
        </div>
      )}
    </div>
  )
}

export default SkyQuestion

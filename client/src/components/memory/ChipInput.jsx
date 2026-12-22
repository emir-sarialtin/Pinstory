import { useState } from 'react'

// text box that turns entries into removable chips (people, tags).
// Enter or comma adds, Backspace on an empty box removes the last one.
function ChipInput({
  id,
  values,
  onChange,
  placeholder,
  suggestions = [],
  normalize = (v) => v.trim(),
  format = (v) => v,
  max = 20,
}) {
  const [text, setText] = useState('')

  function add(raw) {
    const value = normalize(raw)
    if (!value || values.includes(value) || values.length >= max) return
    onChange([...values, value])
  }

  function onKeyDown(e) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      add(text)
      setText('')
    } else if (e.key === 'Backspace' && !text && values.length) {
      onChange(values.slice(0, -1))
    }
  }

  const unused = suggestions.filter((s) => !values.includes(s))

  return (
    <div className="mc-chips-field">
      <div className="mc-chips">
        {values.map((v) => (
          <span key={v} className="mc-chip">
            {format(v)}
            <button
              type="button"
              onClick={() => onChange(values.filter((x) => x !== v))}
              aria-label={format(v) + ' kaldır'}
            >
              ✕
            </button>
          </span>
        ))}
        <input
          id={id}
          value={text}
          placeholder={values.length ? '' : placeholder}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          // a half-typed entry is not lost when the user clicks elsewhere
          onBlur={() => {
            if (text.trim()) {
              add(text)
              setText('')
            }
          }}
        />
      </div>
      {unused.length > 0 && (
        <div className="mc-suggest">
          {unused.map((s) => (
            <button key={s} type="button" onClick={() => add(s)}>
              + {format(s)}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default ChipInput

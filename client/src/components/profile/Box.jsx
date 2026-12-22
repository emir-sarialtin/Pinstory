import { useEffect, useRef } from 'react'

// a small window over the page (friends list, settings, photo). Esc or a click next to it closes it
function Box({ title, onClose, wide, children }) {
  const dialog = useRef()

  // showModal keeps the keyboard focus inside the window
  useEffect(() => {
    const box = dialog.current
    if (!box.open) box.showModal()
    return () => box.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      className={'pf-dialog' + (wide ? ' is-wide' : '')}
      aria-labelledby="pf-box-title"
      onCancel={(e) => {
        if (e.target !== dialog.current) return // the file chooser sends "cancel" too
        e.preventDefault()
        onClose()
      }}
      onMouseDown={(e) => e.target === dialog.current && onClose()}
    >
      <header className="pf-dialog-head">
        <h2 id="pf-box-title" className="font-display text-xl">
          {title}
        </h2>
        <button type="button" className="pf-dialog-close" onClick={onClose} aria-label="Kapat">
          ✕
        </button>
      </header>
      <div className="pf-dialog-body">{children}</div>
    </dialog>
  )
}

export default Box

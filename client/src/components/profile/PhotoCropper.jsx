import { useEffect, useRef, useState } from 'react'
import Box from './Box.jsx'

const FRAME = 260 // px, the square the user sees
const SAVED = 600 // px, the square we upload

// the chosen photo in a square frame: drag to move it, slider (or wheel) to zoom.
// onSave(blob) gets the square as a JPEG
function PhotoCropper({ file, busy, error, onSave, onClose }) {
  const [url] = useState(() => URL.createObjectURL(file))
  const [size, setSize] = useState(null) // real size of the photo
  const [zoom, setZoom] = useState(1)
  const [move, setMove] = useState({ x: 0, y: 0 }) // how far the middle of the photo is from the middle of the frame
  const image = useRef()
  const drag = useRef(null)

  useEffect(() => () => URL.revokeObjectURL(url), [url])

  // at zoom 1 the short side fills the frame
  const scale = size ? (FRAME / Math.min(size.w, size.h)) * zoom : 1

  // the photo must always cover the whole frame
  function keepInside({ x, y }, s = scale) {
    const maxX = Math.max(0, (size.w * s - FRAME) / 2)
    const maxY = Math.max(0, (size.h * s - FRAME) / 2)
    return { x: Math.min(maxX, Math.max(-maxX, x)), y: Math.min(maxY, Math.max(-maxY, y)) }
  }

  function changeZoom(value) {
    const next = Math.min(3, Math.max(1, value))
    setZoom(next)
    setMove((old) => keepInside(old, (FRAME / Math.min(size.w, size.h)) * next))
  }

  function pointerDown(e) {
    if (!size) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX - move.x, y: e.clientY - move.y }
  }
  function pointerMove(e) {
    if (!drag.current) return
    setMove(keepInside({ x: e.clientX - drag.current.x, y: e.clientY - drag.current.y }))
  }

  // arrow keys move the photo too
  function keyDown(e) {
    const steps = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }
    const step = steps[e.key]
    if (!step || !size) return
    e.preventDefault()
    setMove((old) => keepInside({ x: old.x + step[0], y: old.y + step[1] }))
  }

  // draw the part inside the frame on a canvas and give it back as a file
  function save() {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = SAVED
    const side = FRAME / scale // the frame, measured in pixels of the photo
    const left = size.w / 2 - move.x / scale - side / 2
    const top = size.h / 2 - move.y / scale - side / 2
    canvas.getContext('2d').drawImage(image.current, left, top, side, side, 0, 0, SAVED, SAVED)
    canvas.toBlob(onSave, 'image/jpeg', 0.9)
  }

  return (
    <Box title="Fotoğrafını yerleştir" onClose={onClose}>
      <div
        className="pf-crop"
        style={{ width: FRAME, height: FRAME }}
        tabIndex={0}
        role="group"
        aria-label="Fotoğrafı sürükleyerek ya da ok tuşlarıyla kaydır"
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        onWheel={(e) => size && changeZoom(zoom - e.deltaY * 0.002)}
        onKeyDown={keyDown}
      >
        <img
          ref={image}
          src={url}
          alt=""
          draggable={false}
          onLoad={(e) => setSize({ w: e.target.naturalWidth, h: e.target.naturalHeight })}
          style={{
            transform: `translate(-50%, -50%) translate(${move.x}px, ${move.y}px) scale(${scale})`,
            visibility: size ? 'visible' : 'hidden',
          }}
        />
      </div>
      <label className="pf-zoom">
        Yakınlaştır
        <input
          type="range"
          min="1"
          max="3"
          step="0.01"
          value={zoom}
          disabled={!size}
          onChange={(e) => changeZoom(Number(e.target.value))}
        />
      </label>
      <p className="text-center text-sm text-muted">Sürükleyerek kaydır, kaydırıcıyla yakınlaştır.</p>
      {error && (
        <p role="alert" className="pf-problem">
          {error}
        </p>
      )}
      <div className="pf-buttons">
        <button type="button" className="btn btn-card btn-line" onClick={onClose} disabled={busy}>
          Vazgeç
        </button>
        <button type="button" className="btn pf-save" onClick={save} disabled={busy || !size}>
          {busy ? 'Kaydediliyor…' : 'Kaydet'}
        </button>
      </div>
    </Box>
  )
}

export default PhotoCropper

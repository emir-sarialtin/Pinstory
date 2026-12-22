import { useLayoutEffect, useRef, useState } from 'react'
import { capsuleFriend } from '../capsule/capsuleText.js'
import { emotionOf } from '../yearReview/emotions.js'
import EditMemory from './EditMemory.jsx'
import EmotionAnimation from './EmotionAnimation.jsx'
import OwnerActions from './OwnerActions.jsx'
import SongPlayer from './SongPlayer.jsx'
import { useCrumple } from '../transitions/useCrumple.js'
import { currentUserId, formatDate, isOwnMemory, placeOf, tagLabel } from './memoryUtils.js'
import './memory.css'
import './memoryCard.css'

// an opened memory: a pinned polaroid in the middle of the screen (note paper if it has no photo).
// its emotion animation plays around it and its song starts by itself.
// onChanged(memory) after an edit, onDeleted(id) after a delete.
// fromCapsule: it just came out of its envelope.
// guest: we are on the map of someone else, so there is nothing to change.
// children: extra buttons under the card (previous / next)
function MemoryCard({ memory, fromCapsule, guest, onClose, onChanged, onDeleted, children }) {
  const dialog = useRef()
  const [playKey, setPlayKey] = useState(0)
  const [editing, setEditing] = useState(false)
  // after a delete the paper is crumpled first, then onDeleted runs
  const [crumpled, crumple] = useCrumple(onDeleted)
  const emotion = emotionOf(memory.emotion)
  const place = placeOf(memory)
  const own = isOwnMemory(memory)
  // the sample memories have no owner, they can not be changed
  const canChange = own && memory.ownerId != null && !guest
  const friend = capsuleFriend(memory)
  const received = !own && friend !== null && !guest
  // on a shared memory everyone can leave their own note
  const remembered = memory.contributions || []

  // showModal keeps the keyboard inside the card, close gives the focus back to the pin
  useLayoutEffect(() => {
    const box = dialog.current
    box.showModal()
    return () => box.close()
  }, [])

  // a click next to the card closes it
  function clickedOutside(e) {
    if (!e.target.closest('.oc-paper, .oc-bar')) onClose()
  }

  return (
    <>
      <dialog
        ref={dialog}
        className={'oc-dialog' + (fromCapsule ? ' oc-from-capsule' : '') + (crumpled ? ' crumpled' : '')}
        aria-labelledby="oc-title"
        onCancel={(e) => {
          e.preventDefault()
          onClose()
        }}
        onClick={clickedOutside}
      >
        <button type="button" className="oc-close" onClick={onClose} aria-label="Kapat">
          ✕
        </button>

        <EmotionAnimation emotion={memory.emotion} playKey={playKey}>
          <article className={'oc-paper' + (memory.photoUrl ? ' oc-polaroid' : ' oc-note')}>
            <span className="mc-tack" style={{ '--pin-color': emotion.color }} aria-hidden="true" />
            {memory.photoUrl && <img className="oc-photo" src={memory.photoUrl} alt={memory.title} />}

            <h2 id="oc-title" className="oc-title">
              {memory.title}
            </h2>
            {memory.note && <p className="oc-text">{memory.note}</p>}

            {memory.people.length > 0 && <p className="oc-small">Birlikte: {memory.people.join(', ')}</p>}
            {memory.tags.length > 0 && <p className="oc-small">{memory.tags.map(tagLabel).join('  ')}</p>}
            {friend && <p className="oc-small">Zaman kapsülü. {friend}</p>}
            {!own && !received && !guest && memory.ownerName && (
              <p className="oc-small">{memory.ownerName} ile ortak anı</p>
            )}
            {remembered.map((part) => (
              <div key={part.userId} className="oc-small oc-remembered">
                {part.userId === currentUserId() ? 'Senin hatırladığın' : part.name + ' hatırlıyor'}
                {part.note && ': ' + part.note}
                {part.photoUrl && <img src={part.photoUrl} alt="Ortak anı fotoğrafı" />}
              </div>
            ))}

            <div className="oc-foot">
              <span className="oc-place">{place}</span>
              <time className="oc-date" dateTime={memory.date}>
                {formatDate(memory.date)}
              </time>
            </div>

            {/* the key starts the song again when another memory is opened */}
            {memory.musicUrl && (
              <div className="oc-song">
                <SongPlayer key={memory.id} url={memory.musicUrl} autoPlay />
              </div>
            )}
            {(canChange || received) && (
              <OwnerActions
                memory={memory}
                onEdit={canChange ? () => setEditing(true) : undefined}
                onDeleted={crumple}
              />
            )}
          </article>
        </EmotionAnimation>

        {(emotion.label || children) && (
          <div className="oc-bar">
            {children}
            {emotion.label && (
              <button type="button" className="oc-replay" onClick={() => setPlayKey(playKey + 1)}>
                {emotion.label} animasyonunu tekrar oynat
              </button>
            )}
          </div>
        )}
      </dialog>
      {editing && (
        <EditMemory
          memory={memory}
          onClose={() => setEditing(false)}
          onSaved={(saved) => {
            setEditing(false)
            onChanged(saved)
          }}
        />
      )}
    </>
  )
}

export default MemoryCard
